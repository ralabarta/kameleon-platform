/**
 * Main tRPC Router
 *
 * Combines all feature routers into a single app router.
 */

import { router } from './trpc';
import { tenantRouter } from './routers/tenant';
import { membershipRouter } from './routers/membership';
import { authRouter } from './routers/auth';
import { oauthRouter } from './routers/oauth';
import { rbacRouter } from './routers/rbac';
import { modulesRouter } from './routers/modules';
import { auditRouter } from './routers/audit';
import { healthRouter } from './routers/health';
import { jobsRouter } from './routers/jobs';
import { passwordResetRouter } from './routers/password-reset';
import { mfaRouter } from './routers/mfa';
// TODO: Enable storage router after fixing package resolution
// The @kameleon/storage package exists but tsx can't resolve it during dev
// Options: 1) Build storage package first, 2) Use relative imports, 3) Configure tsx module resolution
// import { storageRouter } from './routers/storage';
import { billingRouter } from './routers/billing';
import { superadminRouter } from './routers/superadmin';
import { tenantSettingsRouter } from './routers/tenant-settings';
import { userGroupsRouter } from './routers/user-groups';
import { userPreferencesRouter } from './routers/user-preferences';
import { contactsRouter } from './routers/contacts';
import { masterdataRouter } from './routers/masterdata';
import { backupRouter } from './routers/backup';
import { profileRouter } from './routers/profile';

// Project Management Module
import { projectsRouter } from './routers/projects';
import { workItemsRouter } from './routers/work-items';
import { timeEntriesRouter } from './routers/time-entries';
import { financialsRouter } from './routers/financials';
import { workflowsRouter } from './routers/workflows';

import { adminBillingRouter } from './routers/admin-billing';

/**
 * App Router
 *
 * This is the main tRPC router that combines all feature routers.
 */
export const appRouter = router({
  tenant: tenantRouter,
  membership: membershipRouter,
  auth: authRouter,
  oauth: oauthRouter,          // Google OAuth authentication
  rbac: rbacRouter,            // Phase 4 - US3
  modules: modulesRouter,      // Phase 5 - US4
  audit: auditRouter,          // Phase 6 - US5
  health: healthRouter,        // Health checks
  jobs: jobsRouter,            // Job status & queue management
  passwordReset: passwordResetRouter, // Password reset flow
  mfa: mfaRouter,              // Multi-factor authentication
  // storage: storageRouter,   // TODO: Enable after fixing package resolution
  billing: billingRouter,      // Billing (Stripe)
  adminBilling: adminBillingRouter, // Admin Plan Management
  superadmin: superadminRouter,          // SuperAdmin platform management
  tenantSettings: tenantSettingsRouter,  // Tenant branding & configuration
  userGroups: userGroupsRouter,          // User groups & role assignments
  userPreferences: userPreferencesRouter, // User UI preferences
  contacts: contactsRouter,              // Contacts management (Odoo-style)
  masterdata: masterdataRouter,          // Master data (countries, currencies)
  backup: backupRouter,                  // Database backup management
  profile: profileRouter,                // User profile management

  // Project Management Module
  projects: projectsRouter,              // Projects, containers, members
  workItems: workItemsRouter,            // Tickets, tasks, dependencies
  timeEntries: timeEntriesRouter,        // Time tracking & approval
  financials: financialsRouter,          // Budget, expenses, revenue
  workflows: workflowsRouter,            // Workflow & methodology management
});

/**
 * Export type for use in client
 */
export type AppRouter = typeof appRouter;
