/**
 * tRPC Client Configuration
 *
 * Setup for tRPC client with React Query integration.
 */

import { createTRPCReact } from '@trpc/react-query';
import { inferRouterInputs, inferRouterOutputs } from '@trpc/server';
import type { AppRouter } from './api-types';

/**
 * tRPC client hook
 *
 * NOTE: AppRouter type should be imported from the API package.
 * In production, publish @kameleon/api types or use a shared types package.
 */
export const trpc = createTRPCReact<AppRouter>();

/**
 * Type helpers for inferring input/output types from router procedures
 *
 * Usage:
 *   type Plans = RouterOutputs['superadmin']['getSubscriptionPlans'];
 *   type CreateTenantInput = RouterInputs['superadmin']['createTenant'];
 */
export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;
