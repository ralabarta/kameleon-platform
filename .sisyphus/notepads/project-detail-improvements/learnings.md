# Learnings - Project Detail Improvements

## Codebase Structure

- Project detail page: `apps/web/src/app/projects/[id]/page.tsx`
- Board component: `apps/web/src/components/projects/work-item-board.tsx`
- Time entries: `apps/web/src/components/projects/time-entry-list.tsx`
- Budget chart: `apps/web/src/components/projects/budget-chart.tsx`
- Time entries router: `apps/api/src/routers/time-entries.ts`

## Key Findings

- WorkflowState model has: id, workflowId, name, category, orderIndex, isInitial, isTerminal, color
- Categories: open, in_progress, done, cancelled
- Drag & drop already partially implemented in work-item-board.tsx (lines 76-114)
- budget-chart.tsx has TODO comment - financials.summary not implemented
- time-entry-list uses trpc.timeEntries.list({projectId})
