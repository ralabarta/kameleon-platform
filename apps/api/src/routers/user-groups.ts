/**
 * User Groups Router
 *
 * tRPC procedures for managing user groups within a tenant.
 */

import { z } from 'zod';
import { router, authedProcedure as _authedProcedure, permissionProcedure } from '../trpc';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import * as userGroupsService from '../services/user-groups.service';
import { TRPCError } from '@trpc/server';

/**
 * Zod schemas for input validation
 */

const getGroupSchema = z.object({
  groupId: z.string().uuid(),
});

const createGroupSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

const updateGroupSchema = z.object({
  groupId: z.string().uuid(),
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

const deleteGroupSchema = z.object({
  groupId: z.string().uuid(),
});

const addUsersToGroupSchema = z.object({
  groupId: z.string().uuid(),
  userIds: z.array(z.string().uuid()).min(1),
});

const removeUsersFromGroupSchema = z.object({
  groupId: z.string().uuid(),
  userIds: z.array(z.string().uuid()).min(1),
});

const assignRolesToGroupSchema = z.object({
  groupId: z.string().uuid(),
  roleIds: z.array(z.string().uuid()).min(1),
});

const removeRolesFromGroupSchema = z.object({
  groupId: z.string().uuid(),
  roleIds: z.array(z.string().uuid()).min(1),
});

/**
 * User Groups Router
 */
export const userGroupsRouter = router({
  /**
   * List all groups in the current tenant
   *
   * Requires: platform.group.view permission
   */
  listGroups: permissionProcedure(PLATFORM_PERMISSIONS.GROUP_VIEW).query(
    async ({ ctx }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      return await userGroupsService.listGroups(ctx.tenant.tenantId);
    }
  ),

  /**
   * Get a specific group with members and roles
   *
   * Requires: platform.group.view permission
   */
  getGroup: permissionProcedure(PLATFORM_PERMISSIONS.GROUP_VIEW)
    .input(getGroupSchema)
    .query(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      return await userGroupsService.getGroup(
        input.groupId,
        ctx.tenant.tenantId
      );
    }),

  /**
   * Create a new group
   *
   * Requires: platform.group.create permission
   */
  createGroup: permissionProcedure(PLATFORM_PERMISSIONS.GROUP_CREATE)
    .input(createGroupSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      return await userGroupsService.createGroup(ctx.tenant.tenantId, input);
    }),

  /**
   * Update a group
   *
   * Requires: platform.group.edit permission
   */
  updateGroup: permissionProcedure(PLATFORM_PERMISSIONS.GROUP_EDIT)
    .input(updateGroupSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      const { groupId, ...data } = input;
      return await userGroupsService.updateGroup(
        groupId,
        ctx.tenant.tenantId,
        data
      );
    }),

  /**
   * Delete a group
   *
   * Requires: platform.group.delete permission
   */
  deleteGroup: permissionProcedure(PLATFORM_PERMISSIONS.GROUP_DELETE)
    .input(deleteGroupSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      return await userGroupsService.deleteGroup(
        input.groupId,
        ctx.tenant.tenantId
      );
    }),

  /**
   * Add users to a group
   *
   * Requires: platform.group.assign_users permission
   */
  addUsersToGroup: permissionProcedure(PLATFORM_PERMISSIONS.GROUP_ASSIGN_USERS)
    .input(addUsersToGroupSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      return await userGroupsService.addUsersToGroup(
        input.groupId,
        ctx.tenant.tenantId,
        input.userIds
      );
    }),

  /**
   * Remove users from a group
   *
   * Requires: platform.group.assign_users permission
   */
  removeUsersFromGroup: permissionProcedure(
    PLATFORM_PERMISSIONS.GROUP_ASSIGN_USERS
  )
    .input(removeUsersFromGroupSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      return await userGroupsService.removeUsersFromGroup(
        input.groupId,
        ctx.tenant.tenantId,
        input.userIds
      );
    }),

  /**
   * Assign roles to a group
   *
   * Requires: platform.group.assign_roles permission
   */
  assignRolesToGroup: permissionProcedure(
    PLATFORM_PERMISSIONS.GROUP_ASSIGN_ROLES
  )
    .input(assignRolesToGroupSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      return await userGroupsService.assignRolesToGroup(
        input.groupId,
        ctx.tenant.tenantId,
        input.roleIds
      );
    }),

  /**
   * Remove roles from a group
   *
   * Requires: platform.group.assign_roles permission
   */
  removeRolesFromGroup: permissionProcedure(
    PLATFORM_PERMISSIONS.GROUP_ASSIGN_ROLES
  )
    .input(removeRolesFromGroupSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      return await userGroupsService.removeRolesFromGroup(
        input.groupId,
        ctx.tenant.tenantId,
        input.roleIds
      );
    }),
});
