/**
 * MFA/TOTP Service
 *
 * Multi-factor authentication using Time-based One-Time Passwords (TOTP).
 * Compatible with Google Authenticator, Authy, etc.
 */

import { authenticator } from 'otplib';
import { prisma } from '@kameleon/db';
import { createHash, randomBytes } from 'crypto';
import { TRPCError } from '@trpc/server';
import QRCode from 'qrcode';

/**
 * MFA configuration
 */
const MFA_CONFIG = {
  /** App name shown in authenticator */
  appName: 'Kameleon',
  /** TOTP step (seconds) */
  step: 30,
  /** Number of backup codes */
  backupCodeCount: 10,
  /** Backup code length */
  backupCodeLength: 8,
};

/**
 * Hash backup code for storage
 *
 * Note: We use SHA256 for backup codes (not bcrypt) for these reasons:
 * 1. Backup codes are one-time use only (deleted after verification)
 * 2. They are randomly generated (8-char hex = 32 bits entropy)
 * 3. Not subject to brute force attacks (single use, not guessable)
 * 4. SHA256 is sufficient for this use case and faster than bcrypt
 *
 * This is different from passwords which MUST use bcrypt due to:
 * - Being reusable
 * - User-chosen (potentially weak)
 * - Subject to rainbow table attacks
 */
function hashBackupCode(code: string): string {
  return createHash('sha256').update(code).digest('hex');
}

/**
 * Generate backup codes
 */
function generateBackupCodes(): { plain: string[]; hashed: string[] } {
  const plain: string[] = [];
  const hashed: string[] = [];

  for (let i = 0; i < MFA_CONFIG.backupCodeCount; i++) {
    const code = randomBytes(MFA_CONFIG.backupCodeLength / 2).toString('hex');
    plain.push(code);
    hashed.push(hashBackupCode(code));
  }

  return { plain, hashed };
}

/**
 * MFA Service
 */
export class MFAService {
  constructor() {
    // Configure TOTP
    authenticator.options = {
      step: MFA_CONFIG.step,
      window: 1, // Allow 1 step variance
    };
  }

  /**
   * Generate MFA setup data
   */
  async generateSetup(userId: string, email: string): Promise<{
    secret: string;
    otpauthUrl: string;
    qrCodeDataUrl: string;
  }> {
    // Generate secret
    const secret = authenticator.generateSecret();

    // Store pending secret (not activated yet)
    await prisma.mfaSetup.upsert({
      where: { userId },
      create: {
        userId,
        secret,
        verified: false,
      },
      update: {
        secret,
        verified: false,
      },
    });

    // Generate OTPAuth URL for QR code
    const otpauthUrl = authenticator.keyuri(email, MFA_CONFIG.appName, secret);

    // Generate QR code locally as data URL
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl, {
      errorCorrectionLevel: 'H',
      margin: 1,
      width: 300,
    });

    return {
      secret,
      otpauthUrl,
      qrCodeDataUrl,
    };
  }

  /**
   * Verify TOTP and activate MFA
   */
  async verifyAndActivate(userId: string, token: string): Promise<{
    success: boolean;
    backupCodes?: string[];
  }> {
    // Get pending setup
    const setup = await prisma.mfaSetup.findUnique({
      where: { userId },
    });

    if (!setup || setup.verified) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'No pending MFA setup found',
      });
    }

    // Verify token
    const isValid = authenticator.verify({ token, secret: setup.secret });
    if (!isValid) {
      return { success: false };
    }

    // Generate backup codes
    const { plain, hashed } = generateBackupCodes();

    // Activate MFA
    await prisma.$transaction([
      prisma.mfaSetup.update({
        where: { userId },
        data: { verified: true },
      }),
      prisma.user.update({
        where: { id: userId },
        data: {
          mfaEnabled: true,
          mfaSecret: setup.secret,
          mfaBackupCodes: JSON.stringify(hashed),
        },
      }),
    ]);

    return {
      success: true,
      backupCodes: plain, // Only returned once!
    };
  }

  /**
   * Verify TOTP token for login
   */
  async verifyToken(userId: string, token: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { mfaEnabled: true, mfaSecret: true },
    });

    if (!user?.mfaEnabled || !user.mfaSecret) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'MFA not enabled for this user',
      });
    }

    return authenticator.verify({ token, secret: user.mfaSecret });
  }

  /**
   * Verify backup code
   */
  async verifyBackupCode(userId: string, code: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { mfaBackupCodes: true },
    });

    if (!user?.mfaBackupCodes) {
      return false;
    }

    const hashedCodes: string[] = JSON.parse(user.mfaBackupCodes);
    const hashedInput = hashBackupCode(code);
    const index = hashedCodes.indexOf(hashedInput);

    if (index === -1) {
      return false;
    }

    // Remove used backup code
    hashedCodes.splice(index, 1);
    await prisma.user.update({
      where: { id: userId },
      data: { mfaBackupCodes: JSON.stringify(hashedCodes) },
    });

    return true;
  }

  /**
   * Disable MFA
   */
  async disable(userId: string, token: string): Promise<boolean> {
    // Verify token first
    const isValid = await this.verifyToken(userId, token);
    if (!isValid) {
      return false;
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          mfaEnabled: false,
          mfaSecret: null,
          mfaBackupCodes: null,
        },
      }),
      prisma.mfaSetup.deleteMany({
        where: { userId },
      }),
    ]);

    return true;
  }

  /**
   * Regenerate backup codes
   */
  async regenerateBackupCodes(userId: string, token: string): Promise<string[] | null> {
    // Verify token first
    const isValid = await this.verifyToken(userId, token);
    if (!isValid) {
      return null;
    }

    const { plain, hashed } = generateBackupCodes();

    await prisma.user.update({
      where: { id: userId },
      data: { mfaBackupCodes: JSON.stringify(hashed) },
    });

    return plain;
  }

  /**
   * Check if user has MFA enabled
   */
  async isEnabled(userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { mfaEnabled: true },
    });
    return user?.mfaEnabled ?? false;
  }
}

// Singleton
export const mfaService = new MFAService();

export default mfaService;
