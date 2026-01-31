'use client';

/**
 * Projects Page
 *
 * Enhanced projects page with grid/list views, filters, and project management.
 * For Tenant Admin users.
 */

import { AppShell } from '@/components/layout/app-shell';
import { ProjectsAdvancedView } from '@/components/projects/projects-advanced-view';

export default function ProjectsPage() {
  return (
    <AppShell>
      <ProjectsAdvancedView />
    </AppShell>
  );
}
