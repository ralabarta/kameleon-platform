/**
 * Permission Catalog
 *
 * Central registry of all permissions in the platform.
 * Format: {module}.{resource}.{action}.{scope}
 */

export const PLATFORM_PERMISSIONS = {
  // User management
  USER_INVITE: 'platform.user.invite',
  USER_MANAGE: 'platform.user.manage',

  // Role management
  ROLE_CREATE: 'platform.role.create',
  ROLE_MANAGE: 'platform.role.manage',
  ROLE_DELETE: 'platform.role.delete',

  // Module management
  MODULE_MANAGE: 'platform.module.manage',

  // Audit logs
  AUDIT_VIEW: 'platform.audit.view',

  // Subscription management
  SUBSCRIPTION_VIEW: 'platform.subscription.view',
  SUBSCRIPTION_MANAGE: 'platform.subscription.manage',

  // Tenant Settings (NEW)
  TENANT_SETTINGS_VIEW: 'platform.tenant.settings.view',
  TENANT_SETTINGS_EDIT: 'platform.tenant.settings.edit',

  // User Groups (NEW)
  GROUP_CREATE: 'platform.group.create',
  GROUP_EDIT: 'platform.group.edit',
  GROUP_DELETE: 'platform.group.delete',
  GROUP_VIEW: 'platform.group.view',
  GROUP_ASSIGN_USERS: 'platform.group.assign_users',
  GROUP_ASSIGN_ROLES: 'platform.group.assign_roles',

  // Contacts Module
  CONTACT_CREATE: 'contacts.contact.create',
  CONTACT_VIEW: 'contacts.contact.view',
  CONTACT_EDIT: 'contacts.contact.edit',
  CONTACT_DELETE: 'contacts.contact.delete',
  CONTACT_EXPORT: 'contacts.contact.export',
  CONTACT_TAG_MANAGE: 'contacts.tag.manage',

  // Project Management Module
  // Projects
  PROJECT_CREATE: 'projects.project.create',
  PROJECT_VIEW: 'projects.project.view',
  PROJECT_EDIT: 'projects.project.edit',
  PROJECT_ARCHIVE: 'projects.project.archive',
  PROJECT_DELETE: 'projects.project.delete',
  PROJECT_MEMBERS_MANAGE: 'projects.members.manage',

  // Containers (Phases, Sprints, Epics)
  CONTAINER_CREATE: 'projects.container.create',
  CONTAINER_EDIT: 'projects.container.edit',
  CONTAINER_DELETE: 'projects.container.delete',

  // Work Items (Tickets, Tasks, Bugs)
  WORKITEM_CREATE: 'projects.workitem.create',
  WORKITEM_VIEW: 'projects.workitem.view',
  WORKITEM_EDIT: 'projects.workitem.edit',
  WORKITEM_TRANSITION: 'projects.workitem.transition',
  WORKITEM_ARCHIVE: 'projects.workitem.archive',
  WORKITEM_DELETE: 'projects.workitem.delete',

  // Time Entries
  TIMEENTRY_CREATE: 'projects.timeentry.create',
  TIMEENTRY_VIEW: 'projects.timeentry.view',
  TIMEENTRY_EDIT: 'projects.timeentry.edit',
  TIMEENTRY_SUBMIT: 'projects.timeentry.submit',
  TIMEENTRY_APPROVE: 'projects.timeentry.approve',

  // Financial Entries
  FINANCIAL_CREATE: 'projects.financial.create',
  FINANCIAL_VIEW: 'projects.financial.view',
  FINANCIAL_EDIT: 'projects.financial.edit',
  FINANCIAL_APPROVE: 'projects.financial.approve',

  // Admin
  WORKFLOW_MANAGE: 'projects.workflow.manage',
  METHODOLOGY_MANAGE: 'projects.methodology.manage',
} as const;

/**
 * SuperAdmin Permission Catalog
 *
 * Global platform administration permissions (no tenant context required)
 * Format: superadmin.{resource}.{action}
 */
export const SUPERADMIN_PERMISSIONS = {
  // Platform Management
  PLATFORM_SETTINGS_VIEW: 'superadmin.platform.settings.view',
  PLATFORM_SETTINGS_EDIT: 'superadmin.platform.settings.edit',

  // Tenant Management
  TENANT_CREATE: 'superadmin.tenant.create',
  TENANT_VIEW_ALL: 'superadmin.tenant.view_all',
  TENANT_EDIT_ANY: 'superadmin.tenant.edit_any',
  TENANT_DELETE_ANY: 'superadmin.tenant.delete_any',

  // Subscription Plans
  PLAN_CREATE: 'superadmin.plan.create',
  PLAN_EDIT: 'superadmin.plan.edit',
  PLAN_DELETE: 'superadmin.plan.delete',
  PLAN_VIEW_ALL: 'superadmin.plan.view_all',
} as const;

export type PlatformPermission = (typeof PLATFORM_PERMISSIONS)[keyof typeof PLATFORM_PERMISSIONS];

export type SuperAdminPermission =
  (typeof SUPERADMIN_PERMISSIONS)[keyof typeof SUPERADMIN_PERMISSIONS];

/**
 * Permission definition
 */
export interface PermissionDefinition {
  key: string;
  description: string;
  module: string;
  scopeSupport: PermissionScope[];
}

/**
 * Permission scope
 */
export type PermissionScope = 'all' | 'own' | 'team';

/**
 * All platform permission definitions
 */
export const PLATFORM_PERMISSION_DEFINITIONS: PermissionDefinition[] = [
  {
    key: PLATFORM_PERMISSIONS.USER_INVITE,
    description: 'Invite new users to the tenant',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.USER_MANAGE,
    description: 'Manage user memberships and status',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.ROLE_CREATE,
    description: 'Create new roles',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.ROLE_MANAGE,
    description: 'Manage roles and assign permissions',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.ROLE_DELETE,
    description: 'Delete custom roles',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.MODULE_MANAGE,
    description: 'Enable or disable modules for tenant',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.AUDIT_VIEW,
    description: 'View audit logs',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.SUBSCRIPTION_VIEW,
    description: 'View subscription and plan details',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.SUBSCRIPTION_MANAGE,
    description: 'Change subscription plan',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.TENANT_SETTINGS_VIEW,
    description: 'View tenant settings',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.TENANT_SETTINGS_EDIT,
    description: 'Edit tenant settings (branding, timezone, etc.)',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.GROUP_CREATE,
    description: 'Create new user groups',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.GROUP_EDIT,
    description: 'Edit user groups',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.GROUP_DELETE,
    description: 'Delete user groups',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.GROUP_VIEW,
    description: 'View user groups',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.GROUP_ASSIGN_USERS,
    description: 'Add or remove users from groups',
    module: 'platform',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.GROUP_ASSIGN_ROLES,
    description: 'Assign or remove roles from groups',
    module: 'platform',
    scopeSupport: ['all'],
  },
  // Contacts Module permissions
  {
    key: PLATFORM_PERMISSIONS.CONTACT_CREATE,
    description: 'Create new contacts',
    module: 'contacts',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.CONTACT_VIEW,
    description: 'View contacts',
    module: 'contacts',
    scopeSupport: ['all', 'own', 'team'],
  },
  {
    key: PLATFORM_PERMISSIONS.CONTACT_EDIT,
    description: 'Edit contacts',
    module: 'contacts',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.CONTACT_DELETE,
    description: 'Delete contacts',
    module: 'contacts',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.CONTACT_EXPORT,
    description: 'Export contacts to CSV/Excel',
    module: 'contacts',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.CONTACT_TAG_MANAGE,
    description: 'Create, edit, and delete contact tags',
    module: 'contacts',
    scopeSupport: ['all'],
  },
  // Project Management Module permissions
  {
    key: PLATFORM_PERMISSIONS.PROJECT_CREATE,
    description: 'Create new projects',
    module: 'projects',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.PROJECT_VIEW,
    description: 'View projects',
    module: 'projects',
    scopeSupport: ['all', 'own', 'team'],
  },
  {
    key: PLATFORM_PERMISSIONS.PROJECT_EDIT,
    description: 'Edit projects',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.PROJECT_ARCHIVE,
    description: 'Archive projects',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.PROJECT_DELETE,
    description: 'Delete projects permanently',
    module: 'projects',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.PROJECT_MEMBERS_MANAGE,
    description: 'Add and remove project members',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.CONTAINER_CREATE,
    description: 'Create containers (phases, sprints, epics)',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.CONTAINER_EDIT,
    description: 'Edit containers',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.CONTAINER_DELETE,
    description: 'Delete containers',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.WORKITEM_CREATE,
    description: 'Create work items (tickets, tasks, bugs)',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.WORKITEM_VIEW,
    description: 'View work items',
    module: 'projects',
    scopeSupport: ['all', 'own', 'team'],
  },
  {
    key: PLATFORM_PERMISSIONS.WORKITEM_EDIT,
    description: 'Edit work items',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.WORKITEM_TRANSITION,
    description: 'Change work item status',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.WORKITEM_ARCHIVE,
    description: 'Archive work items',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.WORKITEM_DELETE,
    description: 'Delete work items permanently',
    module: 'projects',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.TIMEENTRY_CREATE,
    description: 'Create time entries',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.TIMEENTRY_VIEW,
    description: 'View time entries',
    module: 'projects',
    scopeSupport: ['all', 'own', 'team'],
  },
  {
    key: PLATFORM_PERMISSIONS.TIMEENTRY_EDIT,
    description: 'Edit time entries',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.TIMEENTRY_SUBMIT,
    description: 'Submit time entries for approval',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.TIMEENTRY_APPROVE,
    description: 'Approve or reject time entries',
    module: 'projects',
    scopeSupport: ['all', 'team'],
  },
  {
    key: PLATFORM_PERMISSIONS.FINANCIAL_CREATE,
    description: 'Create financial entries',
    module: 'projects',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.FINANCIAL_VIEW,
    description: 'View financial entries',
    module: 'projects',
    scopeSupport: ['all', 'own', 'team'],
  },
  {
    key: PLATFORM_PERMISSIONS.FINANCIAL_EDIT,
    description: 'Edit financial entries',
    module: 'projects',
    scopeSupport: ['all', 'own'],
  },
  {
    key: PLATFORM_PERMISSIONS.FINANCIAL_APPROVE,
    description: 'Approve financial entries',
    module: 'projects',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.WORKFLOW_MANAGE,
    description: 'Manage workflows and states',
    module: 'projects',
    scopeSupport: ['all'],
  },
  {
    key: PLATFORM_PERMISSIONS.METHODOLOGY_MANAGE,
    description: 'Manage project methodologies',
    module: 'projects',
    scopeSupport: ['all'],
  },
];
