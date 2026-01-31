/**
 * Module Registry
 *
 * Central registry for dynamic module management:
 * - Module registration
 * - Route discovery
 * - Permission catalog
 */

import { z } from 'zod';

/**
 * Module manifest schema
 */
export const ModuleManifestSchema = z.object({
  /** Unique module key */
  key: z.string().regex(/^[a-z][a-z0-9-]*$/),
  /** Display name */
  name: z.string(),
  /** Description */
  description: z.string(),
  /** Icon name (lucide-react) */
  icon: z.string(),
  /** Minimum plan required */
  minPlan: z.enum(['free', 'starter', 'professional', 'enterprise']),
  /** Module version */
  version: z.string(),
  /** Routes provided by module */
  routes: z.array(
    z.object({
      path: z.string(),
      name: z.string(),
      icon: z.string().optional(),
    })
  ),
  /** Permissions provided by module */
  permissions: z.array(
    z.object({
      key: z.string(),
      name: z.string(),
      description: z.string(),
    })
  ),
  /** Dependencies on other modules */
  dependencies: z.array(z.string()).optional(),
  /** Whether module is beta/preview */
  status: z.enum(['stable', 'beta', 'preview']).default('stable'),
});

export type ModuleManifest = z.infer<typeof ModuleManifestSchema>;

/**
 * Registered modules store
 */
const moduleRegistry = new Map<string, ModuleManifest>();

/**
 * Register a module
 */
export function registerModule(manifest: ModuleManifest): void {
  const validated = ModuleManifestSchema.parse(manifest);
  
  if (moduleRegistry.has(validated.key)) {
    console.warn(`[ModuleRegistry] Module ${validated.key} already registered, overwriting`);
  }

  moduleRegistry.set(validated.key, validated);
  console.log(`[ModuleRegistry] Registered module: ${validated.key}`);
}

/**
 * Get all registered modules
 */
export function getRegisteredModules(): ModuleManifest[] {
  return Array.from(moduleRegistry.values());
}

/**
 * Get module by key
 */
export function getModule(key: string): ModuleManifest | undefined {
  return moduleRegistry.get(key);
}

/**
 * Check if module is registered
 */
export function isModuleRegistered(key: string): boolean {
  return moduleRegistry.has(key);
}

/**
 * Get all routes from enabled modules
 */
export function getModuleRoutes(enabledModules: string[]): Array<{
  moduleKey: string;
  path: string;
  name: string;
  icon?: string;
}> {
  const routes: Array<{
    moduleKey: string;
    path: string;
    name: string;
    icon?: string;
  }> = [];

  for (const moduleKey of enabledModules) {
    const module = moduleRegistry.get(moduleKey);
    if (!module) continue;

    for (const route of module.routes) {
      routes.push({
        moduleKey,
        ...route,
      });
    }
  }

  return routes;
}

/**
 * Get all permissions from registered modules
 */
export function getAllModulePermissions(): Array<{
  moduleKey: string;
  key: string;
  name: string;
  description: string;
}> {
  const permissions: Array<{
    moduleKey: string;
    key: string;
    name: string;
    description: string;
  }> = [];

  for (const [moduleKey, module] of moduleRegistry) {
    for (const perm of module.permissions) {
      permissions.push({
        moduleKey,
        ...perm,
      });
    }
  }

  return permissions;
}

/**
 * Check module dependencies
 */
export function checkDependencies(
  moduleKey: string,
  enabledModules: Set<string>
): { satisfied: boolean; missing: string[] } {
  const module = moduleRegistry.get(moduleKey);
  if (!module) {
    return { satisfied: false, missing: [`Module ${moduleKey} not found`] };
  }

  const missing: string[] = [];
  for (const dep of module.dependencies || []) {
    if (!enabledModules.has(dep)) {
      missing.push(dep);
    }
  }

  return {
    satisfied: missing.length === 0,
    missing,
  };
}

/**
 * Built-in modules
 */
export const BUILTIN_MODULES: ModuleManifest[] = [
  {
    key: 'projects',
    name: 'Projects',
    description: 'Project management with work items, time tracking, and financials',
    icon: 'FolderKanban',
    minPlan: 'starter',
    version: '2.0.0',
    status: 'stable',
    routes: [
      { path: '/projects', name: 'Projects', icon: 'FolderKanban' },
      { path: '/projects/[id]', name: 'Project Details', icon: 'FolderOpen' },
    ],
    permissions: [
      // Projects
      { key: 'projects.project.create', name: 'Create Projects', description: 'Create new projects' },
      { key: 'projects.project.view', name: 'View Projects', description: 'View project details' },
      { key: 'projects.project.edit', name: 'Edit Projects', description: 'Edit project settings' },
      { key: 'projects.project.archive', name: 'Archive Projects', description: 'Archive and restore projects' },
      { key: 'projects.project.delete', name: 'Delete Projects', description: 'Delete projects' },
      { key: 'projects.members.manage', name: 'Manage Members', description: 'Add and remove project members' },
      // Containers
      { key: 'projects.container.create', name: 'Create Containers', description: 'Create phases, sprints, epics' },
      { key: 'projects.container.edit', name: 'Edit Containers', description: 'Edit container settings' },
      { key: 'projects.container.delete', name: 'Delete Containers', description: 'Delete containers' },
      // Work Items
      { key: 'projects.workitem.create', name: 'Create Work Items', description: 'Create tickets, tasks, bugs' },
      { key: 'projects.workitem.view', name: 'View Work Items', description: 'View work item details' },
      { key: 'projects.workitem.edit', name: 'Edit Work Items', description: 'Edit work items' },
      { key: 'projects.workitem.transition', name: 'Transition Work Items', description: 'Change work item state' },
      { key: 'projects.workitem.archive', name: 'Archive Work Items', description: 'Archive work items' },
      { key: 'projects.workitem.delete', name: 'Delete Work Items', description: 'Delete work items' },
      // Time Entries
      { key: 'projects.timeentry.create', name: 'Log Time', description: 'Create time entries' },
      { key: 'projects.timeentry.view', name: 'View Time', description: 'View time entries' },
      { key: 'projects.timeentry.edit', name: 'Edit Time', description: 'Edit time entries' },
      { key: 'projects.timeentry.submit', name: 'Submit Time', description: 'Submit time for approval' },
      { key: 'projects.timeentry.approve', name: 'Approve Time', description: 'Approve/reject time entries' },
      // Financials
      { key: 'projects.financial.create', name: 'Create Financials', description: 'Add financial entries' },
      { key: 'projects.financial.view', name: 'View Financials', description: 'View project financials' },
      { key: 'projects.financial.edit', name: 'Edit Financials', description: 'Edit financial entries' },
      { key: 'projects.financial.approve', name: 'Approve Financials', description: 'Approve financial entries' },
      // Admin
      { key: 'projects.workflow.manage', name: 'Manage Workflows', description: 'Configure workflows' },
      { key: 'projects.methodology.manage', name: 'Manage Methodologies', description: 'Configure methodologies' },
    ],
  },
  {
    key: 'reports',
    name: 'Reports',
    description: 'Advanced analytics, dashboards, and data exports',
    icon: 'BarChart3',
    minPlan: 'professional',
    version: '1.0.0',
    status: 'stable',
    routes: [
      { path: '/reports', name: 'Reports', icon: 'BarChart3' },
      { path: '/reports/builder', name: 'Report Builder', icon: 'Wrench' },
    ],
    permissions: [
      { key: 'reports.report.view', name: 'View Reports', description: 'View pre-built reports' },
      { key: 'reports.report.create', name: 'Create Reports', description: 'Create custom reports' },
      { key: 'reports.dashboard.manage', name: 'Manage Dashboards', description: 'Create and edit dashboards' },
      { key: 'reports.export', name: 'Export Data', description: 'Export report data' },
    ],
  },
  {
    key: 'api',
    name: 'API Access',
    description: 'REST API access with API key management',
    icon: 'Code',
    minPlan: 'professional',
    version: '1.0.0',
    status: 'stable',
    routes: [
      { path: '/settings/api', name: 'API Settings', icon: 'Code' },
    ],
    permissions: [
      { key: 'api.keys.view', name: 'View API Keys', description: 'View existing API keys' },
      { key: 'api.keys.manage', name: 'Manage API Keys', description: 'Create and revoke API keys' },
    ],
  },
  {
    key: 'automations',
    name: 'Automations',
    description: 'Workflow automation with triggers and actions',
    icon: 'Workflow',
    minPlan: 'enterprise',
    version: '1.0.0',
    status: 'beta',
    routes: [
      { path: '/automations', name: 'Automations', icon: 'Workflow' },
      { path: '/automations/builder', name: 'Automation Builder', icon: 'Boxes' },
    ],
    permissions: [
      { key: 'automations.automation.view', name: 'View Automations', description: 'View automation workflows' },
      { key: 'automations.automation.manage', name: 'Manage Automations', description: 'Create and edit automations' },
      { key: 'automations.logs.view', name: 'View Logs', description: 'View automation execution logs' },
    ],
    dependencies: ['projects'],
  },
  {
    key: 'contacts',
    name: 'Contacts',
    description: 'Customer and partner management with companies, individuals, tags, and notes',
    icon: 'Contact',
    minPlan: 'starter',
    version: '1.0.0',
    status: 'stable',
    routes: [
      { path: '/contacts', name: 'Contacts', icon: 'Contact' },
      { path: '/contacts/[id]', name: 'Contact Details', icon: 'User' },
    ],
    permissions: [
      { key: 'contacts.contact.create', name: 'Create Contacts', description: 'Create new contacts' },
      { key: 'contacts.contact.view', name: 'View Contacts', description: 'View contact details' },
      { key: 'contacts.contact.edit', name: 'Edit Contacts', description: 'Edit existing contacts' },
      { key: 'contacts.contact.delete', name: 'Delete Contacts', description: 'Archive and delete contacts' },
      { key: 'contacts.contact.export', name: 'Export Contacts', description: 'Export contact data' },
      { key: 'contacts.tag.manage', name: 'Manage Tags', description: 'Create and manage contact tags' },
    ],
  },
];

/**
 * Initialize registry with built-in modules
 */
export function initializeModuleRegistry(): void {
  for (const module of BUILTIN_MODULES) {
    registerModule(module);
  }
  console.log(`[ModuleRegistry] Initialized with ${BUILTIN_MODULES.length} built-in modules`);
}

// Auto-initialize on import
initializeModuleRegistry();

export default {
  registerModule,
  getRegisteredModules,
  getModule,
  isModuleRegistered,
  getModuleRoutes,
  getAllModulePermissions,
  checkDependencies,
  BUILTIN_MODULES,
};
