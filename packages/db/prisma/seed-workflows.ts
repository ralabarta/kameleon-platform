/**
 * Seed Script for Workflows and WorkItemTypes ONLY
 * Run with: npx tsx prisma/seed-workflows.ts
 */

import { PrismaClient } from '@prisma/client';

// Use direct URL for seeding (bypasses pgbouncer pooler issues)
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || process.env.DIRECT_URL,
    },
  },
});

async function main() {
  console.log('🌱 Starting workflow seed...');

  // Fixed UUIDs for global workflow entities (ensures idempotent seeding)
  const WORKFLOW_ID = '00000000-0000-0000-0000-000000000001';
  const STATE_TODO_ID = '00000000-0000-0000-0001-000000000001';
  const STATE_IN_PROGRESS_ID = '00000000-0000-0000-0001-000000000002';
  const STATE_REVIEW_ID = '00000000-0000-0000-0001-000000000003';
  const STATE_DONE_ID = '00000000-0000-0000-0001-000000000004';

  // Create Global Default Workflow (tenantId = null means global/system)
  console.log('Creating global default workflow...');
  const defaultWorkflow = await prisma.workflow.upsert({
    where: { id: WORKFLOW_ID },
    update: {
      name: 'Default Kanban',
      description: 'Standard workflow with To Do, In Progress, Review, Done states',
    },
    create: {
      id: WORKFLOW_ID,
      tenantId: null, // Global workflow
      name: 'Default Kanban',
      description: 'Standard workflow with To Do, In Progress, Review, Done states',
      isSystem: true,
    },
  });
  console.log(`✓ Global workflow created: ${defaultWorkflow.name}`);

  // Create Workflow States
  console.log('Creating workflow states...');
  const workflowStates = [
    {
      id: STATE_TODO_ID,
      workflowId: WORKFLOW_ID,
      name: 'To Do',
      category: 'open' as const,
      orderIndex: 0,
      isInitial: true,
      isTerminal: false,
      color: '#6b7280', // gray
    },
    {
      id: STATE_IN_PROGRESS_ID,
      workflowId: WORKFLOW_ID,
      name: 'In Progress',
      category: 'in_progress' as const,
      orderIndex: 1,
      isInitial: false,
      isTerminal: false,
      color: '#3b82f6', // blue
    },
    {
      id: STATE_REVIEW_ID,
      workflowId: WORKFLOW_ID,
      name: 'Review',
      category: 'in_progress' as const,
      orderIndex: 2,
      isInitial: false,
      isTerminal: false,
      color: '#f59e0b', // amber
    },
    {
      id: STATE_DONE_ID,
      workflowId: WORKFLOW_ID,
      name: 'Done',
      category: 'done' as const,
      orderIndex: 3,
      isInitial: false,
      isTerminal: true,
      color: '#22c55e', // green
    },
  ];

  for (const state of workflowStates) {
    await prisma.workflowState.upsert({
      where: { id: state.id },
      update: {
        name: state.name,
        category: state.category,
        orderIndex: state.orderIndex,
        isInitial: state.isInitial,
        isTerminal: state.isTerminal,
        color: state.color,
      },
      create: state,
    });
  }
  console.log(`✓ Created ${workflowStates.length} workflow states`);

  // Create bidirectional transitions between all states
  console.log('Creating workflow transitions...');
  const stateIds = [STATE_TODO_ID, STATE_IN_PROGRESS_ID, STATE_REVIEW_ID, STATE_DONE_ID];
  let transitionCount = 0;

  for (const fromStateId of stateIds) {
    for (const toStateId of stateIds) {
      if (fromStateId !== toStateId) {
        const fromState = workflowStates.find((s) => s.id === fromStateId);
        const toState = workflowStates.find((s) => s.id === toStateId);

        await prisma.workflowTransition.upsert({
          where: {
            workflowId_fromStateId_toStateId: {
              workflowId: WORKFLOW_ID,
              fromStateId,
              toStateId,
            },
          },
          update: {},
          create: {
            workflowId: WORKFLOW_ID,
            fromStateId,
            toStateId,
            name: `${fromState?.name} → ${toState?.name}`,
          },
        });
        transitionCount++;
      }
    }
  }
  console.log(`✓ Created ${transitionCount} workflow transitions`);

  // Create Global WorkItemTypes
  console.log('Creating global work item types...');

  const WORK_ITEM_TYPE_TASK_ID = '00000000-0000-0000-0002-000000000001';
  const WORK_ITEM_TYPE_BUG_ID = '00000000-0000-0000-0002-000000000002';
  const WORK_ITEM_TYPE_STORY_ID = '00000000-0000-0000-0002-000000000003';
  const WORK_ITEM_TYPE_EPIC_ID = '00000000-0000-0000-0002-000000000004';

  const workItemTypes = [
    {
      id: WORK_ITEM_TYPE_TASK_ID,
      tenantId: null as string | null,
      name: 'Task',
      icon: 'CheckSquare',
      color: '#3b82f6',
      workflowId: WORKFLOW_ID,
      isSystem: true,
    },
    {
      id: WORK_ITEM_TYPE_BUG_ID,
      tenantId: null as string | null,
      name: 'Bug',
      icon: 'Bug',
      color: '#ef4444',
      workflowId: WORKFLOW_ID,
      isSystem: true,
    },
    {
      id: WORK_ITEM_TYPE_STORY_ID,
      tenantId: null as string | null,
      name: 'Story',
      icon: 'BookOpen',
      color: '#22c55e',
      workflowId: WORKFLOW_ID,
      isSystem: true,
    },
    {
      id: WORK_ITEM_TYPE_EPIC_ID,
      tenantId: null as string | null,
      name: 'Epic',
      icon: 'Zap',
      color: '#8b5cf6',
      workflowId: WORKFLOW_ID,
      isSystem: true,
    },
  ];

  for (const itemType of workItemTypes) {
    await prisma.workItemType.upsert({
      where: { id: itemType.id },
      update: {
        name: itemType.name,
        icon: itemType.icon,
        color: itemType.color,
        workflowId: itemType.workflowId,
      },
      create: itemType,
    });
  }
  console.log(`✓ Created ${workItemTypes.length} global work item types`);

  console.log('');
  console.log('✅ Workflow seed completed successfully!');
  console.log('');
  console.log('📋 Created:');
  console.log('   - 1 Global Default Kanban Workflow');
  console.log('   - 4 Workflow States (To Do, In Progress, Review, Done)');
  console.log('   - 12 Bidirectional Transitions');
  console.log('   - 4 Work Item Types (Task, Bug, Story, Epic)');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:');
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
