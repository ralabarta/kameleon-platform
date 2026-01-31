/**
 * Platform Settings Service
 *
 * Manages global platform configuration with encryption for secrets.
 * Provides caching to avoid frequent DB reads.
 */

import { prisma } from '@kameleon/db';
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';
import { logger } from '../lib/logger';

// Encryption configuration
const ALGORITHM = 'aes-256-gcm';
const ENCRYPTION_KEY = process.env.SETTINGS_ENCRYPTION_KEY || 'kameleon-platform-default-key-32!'; // Must be 32 chars
const KEY = scryptSync(ENCRYPTION_KEY, 'salt', 32);

// In-memory cache
interface CacheEntry {
  value: string;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Encrypt a value
 */
function encrypt(text: string): string {
  const iv = randomBytes(16);
  const cipher = createCipheriv(ALGORITHM, KEY, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  // Format: iv:authTag:encrypted
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypt a value
 */
function decrypt(encrypted: string): string {
  try {
    const [ivHex, authTagHex, encryptedText] = encrypted.split(':');
    
    if (!ivHex || !authTagHex || !encryptedText) {
      // Not encrypted or invalid format, return as-is
      return encrypted;
    }
    
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const decipher = createDecipheriv(ALGORITHM, KEY, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    logger.warn({ error }, 'Failed to decrypt setting, returning raw value');
    return encrypted;
  }
}

/**
 * Mask a secret for display (show first 4 and last 4 chars)
 */
function maskSecret(value: string): string {
  if (!value || value.length < 12) {
    return '••••••••';
  }
  return `${value.substring(0, 7)}...${value.substring(value.length - 4)}`;
}

class PlatformSettingsService {
  /**
   * Get a single setting
   */
  async get(key: string, decrypt_value = true): Promise<string | null> {
    // Check cache first
    const cached = cache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const setting = await prisma.platformSettings.findUnique({
      where: { key },
    });

    if (!setting) {
      return null;
    }

    let value = setting.value;
    if (setting.isSecret && decrypt_value) {
      value = decrypt(value);
    }

    // Update cache
    cache.set(key, {
      value,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return value;
  }

  /**
   * Get multiple settings by category
   */
  async getByCategory(category: string, includeSecrets = false): Promise<Record<string, string>> {
    const settings = await prisma.platformSettings.findMany({
      where: { category },
    });

    const result: Record<string, string> = {};
    
    for (const setting of settings) {
      if (setting.isSecret) {
        if (includeSecrets) {
          result[setting.key] = decrypt(setting.value);
        } else {
          result[setting.key] = maskSecret(decrypt(setting.value));
        }
      } else {
        result[setting.key] = setting.value;
      }
    }

    return result;
  }

  /**
   * Set a setting value
   */
  async set(
    key: string,
    value: string,
    options: { isSecret?: boolean; category?: string; updatedBy?: string } = {}
  ): Promise<void> {
    const { isSecret = false, category = 'general', updatedBy } = options;

    const storedValue = isSecret ? encrypt(value) : value;

    await prisma.platformSettings.upsert({
      where: { key },
      create: {
        key,
        value: storedValue,
        isSecret,
        category,
        updatedBy,
      },
      update: {
        value: storedValue,
        isSecret,
        category,
        updatedBy,
      },
    });

    // Invalidate cache
    cache.delete(key);
    
    logger.info({ key, category, isSecret }, 'Platform setting updated');
  }

  /**
   * Set multiple settings at once
   */
  async setMultiple(
    settings: Array<{ key: string; value: string; isSecret?: boolean }>,
    category: string,
    updatedBy?: string
  ): Promise<void> {
    for (const setting of settings) {
      await this.set(setting.key, setting.value, {
        isSecret: setting.isSecret,
        category,
        updatedBy,
      });
    }
  }

  /**
   * Get Stripe configuration
   */
  async getStripeConfig(): Promise<{
    enabled: boolean;
    mode: 'test' | 'live';
    secretKey: string | null;
    publishableKey: string | null;
    webhookSecret: string | null;
  }> {
    const settings = await prisma.platformSettings.findMany({
      where: { category: 'stripe' },
    });

    const config: Record<string, string> = {};
    for (const setting of settings) {
      config[setting.key] = setting.isSecret ? decrypt(setting.value) : setting.value;
    }

    const secretKey = config['stripe_secret_key'] || null;
    const mode = secretKey?.startsWith('sk_live_') ? 'live' : 'test';

    return {
      enabled: !!secretKey,
      mode,
      secretKey,
      publishableKey: config['stripe_publishable_key'] || null,
      webhookSecret: config['stripe_webhook_secret'] || null,
    };
  }

  /**
   * Get Stripe settings for display (masked secrets)
   */
  async getStripeSettingsForDisplay(): Promise<{
    enabled: boolean;
    mode: 'test' | 'live';
    secretKey: string;
    publishableKey: string;
    webhookSecret: string;
  }> {
    const config = await this.getStripeConfig();

    return {
      enabled: config.enabled,
      mode: config.mode,
      secretKey: config.secretKey ? maskSecret(config.secretKey) : '',
      publishableKey: config.publishableKey || '',
      webhookSecret: config.webhookSecret ? maskSecret(config.webhookSecret) : '',
    };
  }

  /**
   * Clear all caches
   */
  clearCache(): void {
    cache.clear();
    logger.info('Platform settings cache cleared');
  }
}

export const platformSettingsService = new PlatformSettingsService();
export default platformSettingsService;
