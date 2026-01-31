/**
 * Membership Router
 *
 * tRPC procedures for managing tenant memberships (invitations, roles, status).
 */

import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, tenantProcedure } from '../trpc';
import { MembershipStatus } from '@kameleon/platform-types';
import { queueInvitationEmail } from '../lib/queue';
import { subscriptionService } from '../services/subscription.service';
import { auditMembership, AuditContext } from '../helpers/audit.helper';
import { Context } from '../trpc';

function getAuditContext(ctx: Context): AuditContext {
  if (!ctx.tenant) {
    throw new Error('Missing tenant context for audit');
  }
  return {
    tenantId: ctx.tenant.tenantId,
    userId: ctx.auth?.user?.id || null,
    requestId: ctx.requestId,
    ipAddress: ctx.request.ip,
    userAgent: ctx.request.userAgent,
  };
}

/**
 * Membership router
 */
export const membershipRouter = router({
  /**
   * Invite a user to the tenant
   *
   * Creates a membership with 'invited' status.
   * Queues an invitation email to be sent by the worker.
   */
  invite: tenantProcedure
    .input(
      z.object({
        email: z.string().email(),
        name: z.string().min(1).max(255),
        roleId: z.string().uuid().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // TODO: Check permission 'platform.user.invite'

      // T138: Check plan user limit before inviting
      const limitCheck = await subscriptionService.checkUserLimit(ctx.tenant.tenantId);
      if (!limitCheck.allowed) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: limitCheck.reason || 'User limit reached. Please upgrade your plan.',
        });
      }

      // Check if user already exists
      let user = await ctx.prisma.user.findUnique({
        where: { email: input.email },
      });

      // If user doesn't exist, create them
      if (!user) {
        // Generate a temporary password (will be reset on first login)
        const crypto = await import('crypto');
        const bcrypt = await import('bcrypt');
        const tempPassword = crypto.randomBytes(32).toString('hex');
        const hashedPassword = await bcrypt.hash(tempPassword, 10);

        user = await ctx.prisma.user.create({
          data: {
            email: input.email,
            name: input.name,
            hashedPassword,
          },
        });
      }

      // Check if membership already exists
      const existingMembership = await ctx.prisma.membership.findUnique({
        where: {
          tenantId_userId: {
            tenantId: ctx.tenant.tenantId,
            userId: user.id,
          },
        },
      });

      if (existingMembership) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'User is already a member of this tenant.',
        });
      }

      // Validate role belongs to this tenant if provided
      if (input.roleId) {
        const role = await ctx.prisma.role.findFirst({
          where: {
            id: input.roleId,
            tenantId: ctx.tenant.tenantId,
          },
        });

        if (!role) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Invalid role ID or role does not belong to this tenant.',
          });
        }
      }

      // Create membership with invitation token
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiration

      const membership = await ctx.prisma.membership.create({
        data: {
          tenantId: ctx.tenant.tenantId,
          userId: user.id,
          roleId: input.roleId || null,
          status: MembershipStatus.INVITED,
          invitationToken: {
            create: {
              expiresAt,
            },
          },
        },
        include: {
          user: true,
          role: true,
          invitationToken: { select: { token: true } },
        },
      });

      // Emit audit event
      await auditMembership.invited(
        getAuditContext(ctx),
        { id: membership.id, email: user.email, roleId: input.roleId || null }
      );

      // Get tenant info for email
      const tenant = await ctx.prisma.tenant.findUnique({
        where: { id: ctx.tenant.tenantId },
        select: { name: true, slug: true },
      });

      // Queue invitation email job
      await queueInvitationEmail({
        userId: user.id,
        tenantId: ctx.tenant.tenantId,
        inviterName: ctx.auth?.user?.name || 'Platform Admin',
        inviterEmail: ctx.auth?.user?.email || 'admin@kameleon.dev',
        tenantName: tenant?.name || ctx.tenant.tenantSlug,
        tenantSlug: ctx.tenant.tenantSlug,
        invitationToken: membership.invitationToken!.token,
      });

      return {
        id: membership.id,
        user: {
          id: membership.user.id,
          email: membership.user.email,
          name: membership.user.name,
        },
        role: membership.role
          ? {
              id: membership.role.id,
              name: membership.role.name,
            }
          : null,
        status: membership.status,
        createdAt: membership.createdAt,
      };
    }),

  /**
   * List tenant members
   *
   * Returns all memberships for the current tenant.
   */
  list: tenantProcedure
    .input(
      z.object({
        status: z.nativeEnum(MembershipStatus).optional(),
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      const where: any = {
        tenantId: ctx.tenant.tenantId,
      };

      if (input.status) {
        where.status = input.status;
      }

      const [memberships, total] = await Promise.all([
        ctx.prisma.membership.findMany({
          where,
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
            role: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: input.limit,
          skip: input.offset,
        }),
        ctx.prisma.membership.count({ where }),
      ]);

      return {
        memberships: memberships.map((m) => ({
          id: m.id,
          user: m.user,
          role: m.role,
          status: m.status,
          createdAt: m.createdAt,
          updatedAt: m.updatedAt,
        })),
        total,
        limit: input.limit,
        offset: input.offset,
      };
    }),

  /**
   * Update membership status
   *
   * Activate, suspend, or reactivate a membership.
   */
  updateStatus: tenantProcedure
    .input(
      z.object({
        membershipId: z.string().uuid(),
        status: z.nativeEnum(MembershipStatus),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // TODO: Check permission 'platform.user.manage'

      // Verify membership belongs to current tenant
      const membership = await ctx.prisma.membership.findFirst({
        where: {
          id: input.membershipId,
          tenantId: ctx.tenant.tenantId,
        },
      });

      if (!membership) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Membership not found.',
        });
      }

      // Update status
      const updated = await ctx.prisma.membership.update({
        where: { id: input.membershipId },
        data: { status: input.status },
        include: {
          user: true,
          role: true,
        },
      });

      // Emit audit event
      if (input.status === MembershipStatus.ACTIVE) {
        await auditMembership.activated(getAuditContext(ctx), updated.id);
      } else if (input.status === MembershipStatus.SUSPENDED) {
        await auditMembership.suspended(getAuditContext(ctx), updated.id);
      }

      return {
        id: updated.id,
        user: {
          id: updated.user.id,
          email: updated.user.email,
          name: updated.user.name,
        },
        role: updated.role
          ? {
              id: updated.role.id,
              name: updated.role.name,
            }
          : null,
        status: updated.status,
        updatedAt: updated.updatedAt,
      };
    }),

  /**
   * Assign role to membership
   *
   * Updates the role assigned to a membership.
   */
  assignRole: tenantProcedure
    .input(
      z.object({
        membershipId: z.string().uuid(),
        roleId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // TODO: Check permission 'platform.user.manage'

      // Verify membership belongs to current tenant
      const membership = await ctx.prisma.membership.findFirst({
        where: {
          id: input.membershipId,
          tenantId: ctx.tenant.tenantId,
        },
      });

      if (!membership) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Membership not found.',
        });
      }

      // Verify role belongs to current tenant
      const role = await ctx.prisma.role.findFirst({
        where: {
          id: input.roleId,
          tenantId: ctx.tenant.tenantId,
        },
      });

      if (!role) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invalid role ID or role does not belong to this tenant.',
        });
      }

      // Update membership
      const updated = await ctx.prisma.membership.update({
        where: { id: input.membershipId },
        data: { roleId: input.roleId },
        include: {
          user: true,
          role: true,
        },
      });

      // Emit audit event
      await auditMembership.roleChanged(
        getAuditContext(ctx),
        updated.id,
        membership.roleId,
        updated.role!.id
      );

      return {
        id: updated.id,
        user: {
          id: updated.user.id,
          email: updated.user.email,
          name: updated.user.name,
        },
        role: {
          id: updated.role!.id,
          name: updated.role!.name,
        },
        status: updated.status,
        updatedAt: updated.updatedAt,
      };
    }),
});
