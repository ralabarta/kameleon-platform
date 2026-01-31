/**
 * User Groups Service
 *
 * Business logic for managing user groups within a tenant.
 * Groups allow bulk assignment of roles to multiple users.
 */

import { prisma } from '@kameleon/db';
import { TRPCError } from '@trpc/server';

/**
 * List all groups in a tenant
 */
export async function listGroups(tenantId: string) {
  const groups = await prisma.userGroup.findMany({
    where: { tenantId },
    include: {
      _count: {
        select: {
          members: true,
          roleAssignments: true,
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  return groups;
}

/**
 * Get a specific group with details
 */
export async function getGroup(groupId: string, tenantId: string) {
  const group = await prisma.userGroup.findFirst({
    where: {
      id: groupId,
      tenantId,
    },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
        },
      },
      roleAssignments: {
        include: {
          role: {
            select: {
              id: true,
              name: true,
              description: true,
              isSystem: true,
            },
          },
        },
      },
    },
  });

  if (!group) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Group not found',
    });
  }

  return group;
}

/**
 * Create a new group
 */
export async function createGroup(
  tenantId: string,
  data: {
    name: string;
    description?: string;
    color?: string;
  }
) {
  // Check if group name already exists in this tenant
  const existing = await prisma.userGroup.findFirst({
    where: {
      tenantId,
      name: data.name,
    },
  });

  if (existing) {
    throw new TRPCError({
      code: 'CONFLICT',
      message: `Group with name '${data.name}' already exists in this tenant`,
    });
  }

  const group = await prisma.userGroup.create({
    data: {
      tenantId,
      name: data.name,
      description: data.description,
      color: data.color,
    },
    include: {
      _count: {
        select: {
          members: true,
          roleAssignments: true,
        },
      },
    },
  });

  return group;
}

/**
 * Update a group
 */
export async function updateGroup(
  groupId: string,
  tenantId: string,
  data: {
    name?: string;
    description?: string;
    color?: string;
  }
) {
  // Verify group belongs to tenant
  const group = await prisma.userGroup.findFirst({
    where: {
      id: groupId,
      tenantId,
    },
  });

  if (!group) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Group not found',
    });
  }

  // If name is being changed, check for conflicts
  if (data.name && data.name !== group.name) {
    const existing = await prisma.userGroup.findFirst({
      where: {
        tenantId,
        name: data.name,
        NOT: { id: groupId },
      },
    });

    if (existing) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: `Group with name '${data.name}' already exists in this tenant`,
      });
    }
  }

  const updated = await prisma.userGroup.update({
    where: { id: groupId },
    data,
    include: {
      _count: {
        select: {
          members: true,
          roleAssignments: true,
        },
      },
    },
  });

  return updated;
}

/**
 * Delete a group
 */
export async function deleteGroup(groupId: string, tenantId: string) {
  // Verify group belongs to tenant
  const group = await prisma.userGroup.findFirst({
    where: {
      id: groupId,
      tenantId,
    },
  });

  if (!group) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Group not found',
    });
  }

  // Delete will cascade to memberships and role assignments
  await prisma.userGroup.delete({
    where: { id: groupId },
  });

  return { success: true };
}

/**
 * Add users to a group
 */
export async function addUsersToGroup(
  groupId: string,
  tenantId: string,
  userIds: string[]
) {
  // Verify group belongs to tenant
  const group = await prisma.userGroup.findFirst({
    where: {
      id: groupId,
      tenantId,
    },
  });

  if (!group) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Group not found',
    });
  }

  // Verify all users are members of this tenant
  const memberships = await prisma.membership.findMany({
    where: {
      tenantId,
      userId: { in: userIds },
    },
  });

  if (memberships.length !== userIds.length) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'One or more users are not members of this tenant',
    });
  }

  // Create group memberships (ignore duplicates with createMany + skipDuplicates)
  const result = await prisma.userGroupMembership.createMany({
    data: userIds.map((userId) => ({
      groupId,
      userId,
    })),
    skipDuplicates: true,
  });

  return {
    added: result.count,
    groupId,
  };
}

/**
 * Remove users from a group
 */
export async function removeUsersFromGroup(
  groupId: string,
  tenantId: string,
  userIds: string[]
) {
  // Verify group belongs to tenant
  const group = await prisma.userGroup.findFirst({
    where: {
      id: groupId,
      tenantId,
    },
  });

  if (!group) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Group not found',
    });
  }

  const result = await prisma.userGroupMembership.deleteMany({
    where: {
      groupId,
      userId: { in: userIds },
    },
  });

  return {
    removed: result.count,
    groupId,
  };
}

/**
 * Assign roles to a group
 */
export async function assignRolesToGroup(
  groupId: string,
  tenantId: string,
  roleIds: string[]
) {
  // Verify group belongs to tenant
  const group = await prisma.userGroup.findFirst({
    where: {
      id: groupId,
      tenantId,
    },
  });

  if (!group) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Group not found',
    });
  }

  // Verify all roles belong to this tenant
  const roles = await prisma.role.findMany({
    where: {
      tenantId,
      id: { in: roleIds },
    },
  });

  if (roles.length !== roleIds.length) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'One or more roles do not belong to this tenant',
    });
  }

  // Create role assignments (ignore duplicates)
  const result = await prisma.groupRoleAssignment.createMany({
    data: roleIds.map((roleId) => ({
      groupId,
      roleId,
    })),
    skipDuplicates: true,
  });

  return {
    assigned: result.count,
    groupId,
  };
}

/**
 * Remove roles from a group
 */
export async function removeRolesFromGroup(
  groupId: string,
  tenantId: string,
  roleIds: string[]
) {
  // Verify group belongs to tenant
  const group = await prisma.userGroup.findFirst({
    where: {
      id: groupId,
      tenantId,
    },
  });

  if (!group) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Group not found',
    });
  }

  const result = await prisma.groupRoleAssignment.deleteMany({
    where: {
      groupId,
      roleId: { in: roleIds },
    },
  });

  return {
    removed: result.count,
    groupId,
  };
}
