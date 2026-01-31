/**
 * User Preferences Service
 *
 * Business logic for user-specific UI and notification preferences.
 */

import { prisma } from '@kameleon/db';

/**
 * Get user preferences
 */
export async function getUserPreferences(userId: string) {
  const preferences = await prisma.userPreferences.findUnique({
    where: { userId },
  });

  // If preferences don't exist, create default preferences
  if (!preferences) {
    return await prisma.userPreferences.create({
      data: {
        userId,
        // Defaults are set by schema
      },
    });
  }

  return preferences;
}

/**
 * Update user preferences
 */
export async function updateUserPreferences(
  userId: string,
  data: {
    theme?: string;
    locale?: string;
    emailNotifications?: boolean;
    pushNotifications?: boolean;
    compactMode?: boolean;
    sidebarOpen?: boolean;
    customPrefs?: object;
  }
) {
  // Upsert preferences
  const preferences = await prisma.userPreferences.upsert({
    where: { userId },
    update: data,
    create: {
      userId,
      ...data,
    },
  });

  return preferences;
}
