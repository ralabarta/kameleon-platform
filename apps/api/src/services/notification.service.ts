/**
 * Notification Service
 *
 * Manages user notifications for project management events.
 */

import { prisma, Prisma } from '@kameleon/db';

// ================================
// Types
// ================================

export interface CreateNotificationInput {
  tenantId: string;
  userId: string;
  eventType: string;
  entityType: string;
  entityId: string;
  title: string;
  payload?: Record<string, unknown>;
}

export interface ListNotificationsInput {
  tenantId: string;
  userId: string;
  unreadOnly?: boolean;
  limit?: number;
  offset?: number;
}

// ================================
// Service
// ================================

export const notificationService = {
  /**
   * Create a notification
   */
  async create(input: CreateNotificationInput) {
    return prisma.notification.create({
      data: {
        tenantId: input.tenantId,
        userId: input.userId,
        eventType: input.eventType,
        entityType: input.entityType,
        entityId: input.entityId,
        title: input.title,
        payload: (input.payload || {}) as Prisma.InputJsonValue,
      },
    });
  },

  /**
   * Create notifications for multiple users
   */
  async createBulk(
    tenantId: string,
    userIds: string[],
    eventType: string,
    entityType: string,
    entityId: string,
    title: string,
    payload?: Record<string, unknown>
  ) {
    const data = userIds.map((userId) => ({
      tenantId,
      userId,
      eventType,
      entityType,
      entityId,
      title,
      payload: (payload || {}) as Prisma.InputJsonValue,
    }));

    await prisma.notification.createMany({ data });
  },

  /**
   * List notifications for a user
   */
  async list(input: ListNotificationsInput) {
    const where = {
      tenantId: input.tenantId,
      userId: input.userId,
      ...(input.unreadOnly && { readAt: null }),
    };

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: input.limit || 20,
        skip: input.offset || 0,
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({
        where: { ...where, readAt: null },
      }),
    ]);

    return { notifications, total, unreadCount };
  },

  /**
   * Mark notification as read
   */
  async markRead(notificationId: string, userId: string) {
    return prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { readAt: new Date() },
    });
  },

  /**
   * Mark all notifications as read for a user
   */
  async markAllRead(tenantId: string, userId: string) {
    return prisma.notification.updateMany({
      where: { tenantId, userId, readAt: null },
      data: { readAt: new Date() },
    });
  },

  /**
   * Get unread count for a user
   */
  async getUnreadCount(tenantId: string, userId: string): Promise<number> {
    return prisma.notification.count({
      where: { tenantId, userId, readAt: null },
    });
  },

  /**
   * Delete old notifications (cleanup)
   */
  async deleteOld(tenantId: string, daysOld: number = 90): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await prisma.notification.deleteMany({
      where: {
        tenantId,
        createdAt: { lt: cutoffDate },
        readAt: { not: null }, // Only delete read notifications
      },
    });

    return result.count;
  },

  // ================================
  // Event-based Notification Helpers
  // ================================

  /**
   * Notify work item watchers
   */
  async notifyWorkItemWatchers(
    tenantId: string,
    workItemId: string,
    eventType: string,
    title: string,
    excludeUserId?: string
  ) {
    const watchers = await prisma.workItemWatcher.findMany({
      where: { workItemId },
      select: { userId: true },
    });

    const userIds = watchers
      .map((w) => w.userId)
      .filter((id) => id !== excludeUserId);

    if (userIds.length > 0) {
      await this.createBulk(
        tenantId,
        userIds,
        eventType,
        'work_item',
        workItemId,
        title
      );
    }
  },

  /**
   * Notify project members
   */
  async notifyProjectMembers(
    tenantId: string,
    projectId: string,
    eventType: string,
    title: string,
    excludeUserId?: string
  ) {
    const members = await prisma.projectMember.findMany({
      where: { projectId },
      select: { userId: true },
    });

    const userIds = members
      .map((m) => m.userId)
      .filter((id) => id !== excludeUserId);

    if (userIds.length > 0) {
      await this.createBulk(
        tenantId,
        userIds,
        eventType,
        'project',
        projectId,
        title
      );
    }
  },
};
