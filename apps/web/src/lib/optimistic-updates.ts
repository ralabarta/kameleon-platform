/**
 * Optimistic Update Utilities
 *
 * Helpers for implementing optimistic updates with React Query and tRPC.
 */

import { trpc } from './trpc';

/**
 * Hook for optimistic module toggles
 *
 * Provides instant UI feedback when enabling/disabling modules.
 */
export function useOptimisticModuleToggle() {
  const utils = trpc.useUtils();

  const enableMutation = trpc.modules.enable.useMutation({
    onMutate: async (variables) => {
      // Cancel outgoing refetches
      await utils.modules.listAvailable.cancel();

      // Snapshot previous state
      const previousModules = utils.modules.listAvailable.getData();

      // Optimistically update
      utils.modules.listAvailable.setData(undefined, (old) => {
        if (!old) return old;
        return old.map((m) => (m.key === variables.moduleKey ? { ...m, isEnabled: true } : m));
      });

      return { previousModules };
    },
    onError: (_err, _variables, context) => {
      // Rollback on error
      if (context?.previousModules) {
        utils.modules.listAvailable.setData(undefined, context.previousModules);
      }
    },
    onSettled: () => {
      // Refetch after mutation
      utils.modules.listAvailable.invalidate();
    },
  });

  const disableMutation = trpc.modules.disable.useMutation({
    onMutate: async (variables) => {
      await utils.modules.listAvailable.cancel();
      const previousModules = utils.modules.listAvailable.getData();

      utils.modules.listAvailable.setData(undefined, (old) => {
        if (!old) return old;
        return old.map((m) => (m.key === variables.moduleKey ? { ...m, isEnabled: false } : m));
      });

      return { previousModules };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousModules) {
        utils.modules.listAvailable.setData(undefined, context.previousModules);
      }
    },
    onSettled: () => {
      utils.modules.listAvailable.invalidate();
    },
  });

  return {
    enable: enableMutation,
    disable: disableMutation,
  };
}

/**
 * Hook for optimistic role updates
 */
export function useOptimisticRoleUpdate() {
  const utils = trpc.useUtils();

  const updateMutation = trpc.rbac.updateRole.useMutation({
    onMutate: async (variables) => {
      await utils.rbac.listRoles.cancel();
      const previousRoles = utils.rbac.listRoles.getData();

      utils.rbac.listRoles.setData(undefined, (old) => {
        if (!old) return old;
        return old.map((r) =>
          r.id === variables.roleId
            ? {
                ...r,
                name: variables.name || r.name,
                description: variables.description ?? r.description,
              }
            : r
        );
      });

      return { previousRoles };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousRoles) {
        utils.rbac.listRoles.setData(undefined, context.previousRoles);
      }
    },
    onSettled: () => {
      utils.rbac.listRoles.invalidate();
    },
  });

  const deleteMutation = trpc.rbac.deleteRole.useMutation({
    onMutate: async (variables) => {
      await utils.rbac.listRoles.cancel();
      const previousRoles = utils.rbac.listRoles.getData();

      utils.rbac.listRoles.setData(undefined, (old) => {
        if (!old) return old;
        return old.filter((r) => r.id !== variables.roleId);
      });

      return { previousRoles };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousRoles) {
        utils.rbac.listRoles.setData(undefined, context.previousRoles);
      }
    },
    onSettled: () => {
      utils.rbac.listRoles.invalidate();
    },
  });

  return {
    update: updateMutation,
    delete: deleteMutation,
  };
}

/**
 * Hook for optimistic membership updates
 */
export function useOptimisticMembershipUpdate() {
  const utils = trpc.useUtils();

  const updateStatusMutation = trpc.membership.updateStatus.useMutation({
    onMutate: async (variables) => {
      await utils.membership.list.cancel();
      const previousData = utils.membership.list.getData({ limit: 50, offset: 0 });

      utils.membership.list.setData({ limit: 50, offset: 0 }, (old) => {
        if (!old) return old;
        return {
          ...old,
          memberships: old.memberships.map((m) =>
            m.id === variables.membershipId ? { ...m, status: variables.status } : m
          ),
        };
      });

      return { previousData };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousData) {
        utils.membership.list.setData({ limit: 50, offset: 0 }, context.previousData);
      }
    },
    onSettled: () => {
      utils.membership.list.invalidate();
    },
  });

  const assignRoleMutation = trpc.membership.assignRole.useMutation({
    onMutate: async (_variables) => {
      await utils.membership.list.cancel();
      const previousData = utils.membership.list.getData({ limit: 50, offset: 0 });

      // Optimistic role assignment - we'd need role details, so just show loading state
      return { previousData };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousData) {
        utils.membership.list.setData({ limit: 50, offset: 0 }, context.previousData);
      }
    },
    onSettled: () => {
      utils.membership.list.invalidate();
    },
  });

  return {
    updateStatus: updateStatusMutation,
    assignRole: assignRoleMutation,
  };
}

/**
 * Generic optimistic update helper
 */
export function createOptimisticMutation<TInput, _TOutput, TContext>(options: {
  onMutate: (input: TInput) => Promise<TContext>;
  onError: (error: unknown, input: TInput, context: TContext | undefined) => void;
  onSettled: () => void;
}) {
  return options;
}
