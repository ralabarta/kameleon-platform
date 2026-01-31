/**
 * Module Manifest
 *
 * Defines the structure and metadata for platform modules.
 * Modules are feature sets that can be enabled/disabled per tenant.
 */

import type { PermissionScope } from './permissions';

/**
 * Module status
 */
export type ModuleStatus = 'active' | 'beta' | 'deprecated' | 'coming_soon';

/**
 * Permission category
 */
export type PermissionCategory = 'action' | 'field' | 'ui';

/**
 * Module permission definition
 *
 * Each module can declare its permissions here.
 * They will be synced to the database on startup.
 */
export interface ModulePermissionDefinition {
  /**
   * Permission key (e.g., 'projects.task.create', 'field.task.cost_rate.read')
   */
  key: string;

  /**
   * Human-readable description
   */
  description: string;

  /**
   * Permission category: action, field, or ui
   */
  category: PermissionCategory;

  /**
   * For field permissions: entity type (task, invoice, employee)
   */
  resourceType?: string;

  /**
   * Supported scopes for this permission
   */
  scopeSupport: PermissionScope[];

  /**
   * Auto-assign to these system roles when synced
   */
  defaultRoles?: string[];
}

/**
 * Module manifest - describes a module in the platform
 */
export interface ModuleManifest {
  /**
   * Unique module key (e.g., 'project-management', 'ai-features')
   */
  key: string;

  /**
   * Display name
   */
  name: string;

  /**
   * Short description
   */
  description: string;

  /**
   * Module status
   */
  status: ModuleStatus;

  /**
   * Icon name (from lucide-react or similar)
   */
  icon: string;

  /**
   * Navigation route when module is enabled
   */
  route?: string;

  /**
   * Permissions required to access this module (legacy, use permissions[] for new modules)
   */
  requiredPermissions?: string[];

  /**
   * Full permission definitions for this module
   * New modules should define all their permissions here
   */
  permissions?: ModulePermissionDefinition[];

  /**
   * Whether module is core (cannot be disabled)
   */
  isCore: boolean;

  /**
   * Sort order in module list
   */
  sortOrder: number;
}

/**
 * Platform modules catalog
 *
 * Registry of all available modules in the platform.
 * This is the single source of truth for module definitions.
 */
export const PLATFORM_MODULES: ModuleManifest[] = [
  // Core module - always enabled
  {
    key: 'core',
    name: 'Core Platform',
    description:
      'Essential platform features including tenant management, authentication, and RBAC',
    status: 'active',
    icon: 'Shield',
    isCore: true,
    sortOrder: 0,
  },

  // Project Management module
  {
    key: 'project-management',
    name: 'Proyectos',
    description: 'Create and manage projects, tasks, and team collaboration',
    status: 'active',
    icon: 'FolderKanban',
    route: '/projects',
    requiredPermissions: ['projects.project.view'],
    isCore: false,
    sortOrder: 10,
  },

  // Time Tracking module
  {
    key: 'time-tracking',
    name: 'Time Tracking',
    description: 'Track time spent on tasks and projects with reports',
    status: 'active',
    icon: 'Clock',
    route: '/timetracking',
    requiredPermissions: ['projects.timeentry.view'],
    isCore: false,
    sortOrder: 20,
  },

  // Invoicing module
  {
    key: 'invoicing',
    name: 'Invoicing',
    description: 'Create invoices, manage billing, and track payments',
    status: 'active',
    icon: 'Receipt',
    route: '/invoices',
    requiredPermissions: ['invoice.view'],
    isCore: false,
    sortOrder: 30,
  },

  // Contacts module
  {
    key: 'contacts',
    name: 'Contacts',
    description: 'Centralized contact management for customers, suppliers, and partners',
    status: 'active',
    icon: 'Contact',
    route: '/contacts',
    requiredPermissions: ['contacts.contact.view'],
    isCore: false,
    sortOrder: 35,
  },

  // CRM module
  {
    key: 'crm',
    name: 'Customer Relations',
    description: 'Manage customers, leads, and sales pipeline',
    status: 'active',
    icon: 'Users',
    route: '/crm',
    requiredPermissions: ['crm.view'],
    isCore: false,
    sortOrder: 40,
  },

  // Document Management module
  {
    key: 'documents',
    name: 'Document Management',
    description: 'Store, organize, and share documents securely',
    status: 'active',
    icon: 'FileText',
    route: '/documents',
    requiredPermissions: ['document.view'],
    isCore: false,
    sortOrder: 50,
  },

  // AI Features module
  {
    key: 'ai-features',
    name: 'AI Features',
    description: 'AI-powered automation, suggestions, and analytics',
    status: 'beta',
    icon: 'Sparkles',
    route: '/ai',
    requiredPermissions: ['ai.view'],
    isCore: false,
    sortOrder: 60,
  },

  // Reporting & Analytics module
  {
    key: 'analytics',
    name: 'Advanced Analytics',
    description: 'Custom reports, dashboards, and data visualization',
    status: 'active',
    icon: 'BarChart3',
    route: '/analytics',
    requiredPermissions: ['analytics.view'],
    isCore: false,
    sortOrder: 70,
  },
];

/**
 * Get module by key
 */
export function getModuleByKey(key: string): ModuleManifest | undefined {
  return PLATFORM_MODULES.find((m) => m.key === key);
}

/**
 * Get all non-core modules (those that can be toggled)
 */
export function getToggleableModules(): ModuleManifest[] {
  return PLATFORM_MODULES.filter((m) => !m.isCore);
}

/**
 * Get modules available for a given plan
 */
export function getModulesForPlan(allowedModuleKeys: string[]): ModuleManifest[] {
  // Core modules are always included
  const coreModules = PLATFORM_MODULES.filter((m) => m.isCore);
  const allowedModules = PLATFORM_MODULES.filter(
    (m) => !m.isCore && allowedModuleKeys.includes(m.key)
  );
  return [...coreModules, ...allowedModules].sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Check if a module is available in a plan
 */
export function isModuleInPlan(moduleKey: string, allowedModuleKeys: string[]): boolean {
  const module = getModuleByKey(moduleKey);
  if (!module) return false;
  if (module.isCore) return true;
  return allowedModuleKeys.includes(moduleKey);
}

/**
 * Plan definitions
 */
export interface PlanDefinition {
  key: string;
  name: string;
  description: string;
  maxUsers: number;
  maxProjects: number;
  allowedModules: string[];
  monthlyPrice: number;
  isDefault: boolean;
}

/**
 * Platform plans
 */
export const PLATFORM_PLANS: PlanDefinition[] = [
  {
    key: 'starter',
    name: 'Starter',
    description: 'Perfect for small teams getting started',
    maxUsers: 5,
    maxProjects: 10,
    allowedModules: ['project-management', 'documents', 'contacts'],
    monthlyPrice: 0,
    isDefault: true,
  },
  {
    key: 'professional',
    name: 'Professional',
    description: 'For growing teams that need more features',
    maxUsers: 25,
    maxProjects: 50,
    allowedModules: [
      'project-management',
      'time-tracking',
      'invoicing',
      'contacts',
      'documents',
      'analytics',
    ],
    monthlyPrice: 29,
    isDefault: false,
  },
  {
    key: 'enterprise',
    name: 'Enterprise',
    description: 'Full access for large organizations',
    maxUsers: 999,
    maxProjects: 999,
    allowedModules: [
      'project-management',
      'time-tracking',
      'invoicing',
      'contacts',
      'crm',
      'documents',
      'ai-features',
      'analytics',
    ],
    monthlyPrice: 99,
    isDefault: false,
  },
];

/**
 * Get plan by key
 */
export function getPlanByKey(key: string): PlanDefinition | undefined {
  return PLATFORM_PLANS.find((p) => p.key === key);
}

/**
 * Get default plan
 */
export function getDefaultPlan(): PlanDefinition {
  return PLATFORM_PLANS.find((p) => p.isDefault) || PLATFORM_PLANS[0];
}
