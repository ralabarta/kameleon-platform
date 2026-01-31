/**
 * Workflows Router
 *
 * tRPC router for workflow and work item type management.
 */

import { z } from 'zod';
import { router, tenantProcedure } from '../trpc';
import { workflowService } from '../services/workflow.service';
import { methodologyService } from '../services/methodology.service';
import { TRPCError } from '@trpc/server';

// ================================
// Schemas
// ================================

const stateInputSchema = z.object({
  workflowId: z.string().uuid(),
  name: z.string().min(1).max(100),
  category: z.enum(['open', 'in_progress', 'done', 'cancelled']),
  orderIndex: z.number().int().optional(),
  isInitial: z.boolean().optional(),
  isTerminal: z.boolean().optional(),
  color: z.string().max(7).optional(),
});

const transitionInputSchema = z.object({
  workflowId: z.string().uuid(),
  fromStateId: z.string().uuid(),
  toStateId: z.string().uuid(),
  name: z.string().max(100).optional(),
  conditions: z.record(z.unknown()).optional(),
  hooks: z.record(z.unknown()).optional(),
  permissionKey: z.string().max(100).optional(),
});

// ================================
// Router
// ================================

export const workflowsRouter = router({
  // ================================
  // Workflows
  // ================================

  /**
   * List workflows
   */
  list: tenantProcedure
    .input(z.object({ includeSystem: z.boolean().optional() }).optional())
    .query(async ({ ctx }) => {
      return workflowService.list(ctx.tenant.tenantId);
    }),

  /**
   * Get workflow by ID
   */
  getById: tenantProcedure.input(z.object({ id: z.string().uuid() })).query(async ({ input }) => {
    const workflow = await workflowService.getById(input.id);
    if (!workflow) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' });
    }
    return workflow;
  }),

  /**
   * Create workflow
   */
  create: tenantProcedure
    .input(
      z.object({
        name: z.string().min(1).max(100),
        description: z.string().max(500).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return workflowService.create({
        tenantId: ctx.tenant.tenantId,
        name: input.name,
        description: input.description,
      });
    }),

  /**
   * Update workflow
   */
  update: tenantProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().min(1).max(100).optional(),
        description: z.string().max(500).nullish(),
      })
    )
    .mutation(async ({ input }) => {
      return workflowService.update({
        workflowId: input.id,
        name: input.name,
        description: input.description,
      });
    }),

  /**
   * Delete workflow
   */
  delete: tenantProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ input }) => {
    await workflowService.delete(input.id);
    return { success: true };
  }),

  /**
   * Duplicate workflow
   */
  duplicate: tenantProcedure
    .input(
      z.object({
        workflowId: z.string().uuid(),
        newName: z.string().min(1).max(100),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return workflowService.duplicate(input.workflowId, ctx.tenant.tenantId, input.newName);
    }),

  // ================================
  // States
  // ================================

  /**
   * Add state to workflow
   */
  addState: tenantProcedure.input(stateInputSchema).mutation(async ({ input }) => {
    return workflowService.addState(input);
  }),

  /**
   * Update state
   */
  updateState: tenantProcedure
    .input(
      z.object({
        stateId: z.string().uuid(),
        name: z.string().min(1).max(100).optional(),
        category: z.enum(['open', 'in_progress', 'done', 'cancelled']).optional(),
        orderIndex: z.number().int().optional(),
        isInitial: z.boolean().optional(),
        isTerminal: z.boolean().optional(),
        color: z.string().max(7).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { stateId, ...updateData } = input;
      return workflowService.updateState(stateId, updateData);
    }),

  /**
   * Delete state
   */
  deleteState: tenantProcedure
    .input(z.object({ stateId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      await workflowService.deleteState(input.stateId);
      return { success: true };
    }),

  // ================================
  // Transitions
  // ================================

  /**
   * Add transition
   */
  addTransition: tenantProcedure.input(transitionInputSchema).mutation(async ({ input }) => {
    return workflowService.addTransition(input);
  }),

  /**
   * Delete transition
   */
  deleteTransition: tenantProcedure
    .input(z.object({ transitionId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      await workflowService.deleteTransition(input.transitionId);
      return { success: true };
    }),

  generateAllTransitions: tenantProcedure
    .input(z.object({ workflowId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      return workflowService.generateAllTransitions(input.workflowId);
    }),

  syncTransitions: tenantProcedure
    .input(z.object({ workflowId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      return workflowService.syncTransitionsWithStates(input.workflowId);
    }),

  reorderStates: tenantProcedure
    .input(
      z.object({
        workflowId: z.string().uuid(),
        stateIds: z.array(z.string().uuid()),
      })
    )
    .mutation(async ({ input }) => {
      return workflowService.reorderStates(input.workflowId, input.stateIds);
    }),

  // ================================
  // Methodologies (bundled here for convenience)
  // ================================

  /**
   * List methodologies
   */
  listMethodologies: tenantProcedure.query(async ({ ctx }) => {
    return methodologyService.list(ctx.tenant.tenantId);
  }),

  /**
   * Get methodology by ID
   */
  getMethodology: tenantProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input }) => {
      const methodology = await methodologyService.getById(input.id);
      if (!methodology) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Methodology not found' });
      }
      return methodology;
    }),

  /**
   * Duplicate methodology for tenant customization
   */
  duplicateMethodology: tenantProcedure
    .input(
      z.object({
        methodologyId: z.string().uuid(),
        newName: z.string().min(1).max(100),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return methodologyService.duplicate(input.methodologyId, ctx.tenant.tenantId, input.newName);
    }),

  // ================================
  // Work Item Types
  // ================================

  /**
   * List work item types
   */
  listWorkItemTypes: tenantProcedure.query(async ({ ctx }) => {
    return workflowService.listWorkItemTypes(ctx.tenant.tenantId);
  }),

  /**
   * Create work item type
   */
  createWorkItemType: tenantProcedure
    .input(
      z.object({
        name: z.string().min(1).max(100),
        icon: z.string().max(50).optional(),
        color: z.string().max(7).optional(),
        workflowId: z.string().uuid().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return workflowService.createWorkItemType({
        tenantId: ctx.tenant.tenantId,
        name: input.name,
        icon: input.icon,
        color: input.color,
        workflowId: input.workflowId,
      });
    }),
});
