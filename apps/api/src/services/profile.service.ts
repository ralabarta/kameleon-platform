/**
 * Profile Service
 *
 * Service for managing user profile data.
 */

import { prisma } from '@kameleon/db';

/**
 * Profile data that can be updated by users
 */
export interface ProfileUpdateInput {
  name?: string;
  avatarUrl?: string;
  bio?: string;
  phone?: string;
  mobile?: string;
  jobTitle?: string;
  department?: string;
  company?: string;
  location?: string;
  city?: string;
  country?: string;
  timezone?: string;
  birthDate?: Date | null;
  gender?: string;
  languages?: string[];
  skills?: string[];
  linkedinUrl?: string;
  twitterUrl?: string;
  githubUrl?: string;
  websiteUrl?: string;
}

/**
 * Get user profile by ID
 */
export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      updatedAt: true,
      // Profile fields
      avatarUrl: true,
      bio: true,
      phone: true,
      mobile: true,
      jobTitle: true,
      department: true,
      company: true,
      location: true,
      city: true,
      country: true,
      timezone: true,
      birthDate: true,
      gender: true,
      languages: true,
      skills: true,
      linkedinUrl: true,
      twitterUrl: true,
      githubUrl: true,
      websiteUrl: true,
    },
  });

  return user;
}

/**
 * Update user profile
 */
export async function updateProfile(userId: string, data: ProfileUpdateInput) {
  // Clean up empty strings to nulls for optional fields
  const cleanData: Record<string, unknown> = {};
  
  for (const [key, value] of Object.entries(data)) {
    if (value === '') {
      cleanData[key] = null;
    } else if (value !== undefined) {
      cleanData[key] = value;
    }
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: cleanData,
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      updatedAt: true,
      avatarUrl: true,
      bio: true,
      phone: true,
      mobile: true,
      jobTitle: true,
      department: true,
      company: true,
      location: true,
      city: true,
      country: true,
      timezone: true,
      birthDate: true,
      gender: true,
      languages: true,
      skills: true,
      linkedinUrl: true,
      twitterUrl: true,
      githubUrl: true,
      websiteUrl: true,
    },
  });

  return updatedUser;
}

/**
 * Update user avatar URL
 */
export async function updateAvatar(userId: string, avatarUrl: string | null) {
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { avatarUrl },
    select: {
      id: true,
      avatarUrl: true,
    },
  });

  return updatedUser;
}
