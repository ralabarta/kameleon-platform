/**
 * Project Management Module - Seed Data
 *
 * Creates default methodologies, workflows, and work item types
 * for the Project Management Module.
 *
 * Run with: npx ts-node prisma/seed-projects.ts
 */

import { PrismaClient, WorkItemStateCategory } from '@prisma/client';
import { createHash } from 'crypto';

const prisma = new PrismaClient();

// Generate a deterministic UUID v5-like from a name (for consistent seeding)
function seedUuid(name: string): string {
  const hash = createHash('sha256').update(name).digest('hex');
  // Format as UUID: 8-4-4-4-12
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-${hash.slice(12, 16)}-${hash.slice(16, 20)}-${hash.slice(20, 32)}`;
}

// Colors for work item types
const TYPE_COLORS = {
  epic: '#8B5CF6', // Purple
  story: '#3B82F6', // Blue
  task: '#22C55E', // Green
  bug: '#EF4444', // Red
  improvement: '#F59E0B', // Amber
  spike: '#6B7280', // Gray
};

// State colors
const STATE_COLORS = {
  backlog: '#64748B',
  todo: '#3B82F6',
  inProgress: '#F59E0B',
  review: '#8B5CF6',
  done: '#22C55E',
  cancelled: '#9CA3AF',
};

async function main() {
  console.log('🌱 Seeding Project Management data...');

  // ========================================
  // 1. Create Agile Workflow (System)
  // ========================================
  console.log('📋 Creating Agile workflow...');

  const agileWorkflowId = seedUuid('system-workflow-agile');
  const agileWorkflow = await prisma.workflow.upsert({
    where: { id: agileWorkflowId },
    update: {},
    create: {
      id: agileWorkflowId,
      name: 'Agile Workflow',
      description: 'Standard Agile workflow with Backlog, In Progress, Review, and Done states',
      isSystem: true,
      // tenantId is null for system workflows
    },
  });

  // Agile States
  const agileStates = [
    {
      name: 'Backlog',
      category: 'open' as WorkItemStateCategory,
      orderIndex: 0,
      isInitial: true,
      color: STATE_COLORS.backlog,
    },
    {
      name: 'To Do',
      category: 'open' as WorkItemStateCategory,
      orderIndex: 1,
      isInitial: false,
      color: STATE_COLORS.todo,
    },
    {
      name: 'In Progress',
      category: 'in_progress' as WorkItemStateCategory,
      orderIndex: 2,
      color: STATE_COLORS.inProgress,
    },
    {
      name: 'In Review',
      category: 'in_progress' as WorkItemStateCategory,
      orderIndex: 3,
      color: STATE_COLORS.review,
    },
    {
      name: 'Done',
      category: 'done' as WorkItemStateCategory,
      orderIndex: 4,
      isTerminal: true,
      color: STATE_COLORS.done,
    },
    {
      name: 'Cancelled',
      category: 'cancelled' as WorkItemStateCategory,
      orderIndex: 5,
      isTerminal: true,
      color: STATE_COLORS.cancelled,
    },
  ];

  const createdStates: Record<string, string> = {};

  for (const state of agileStates) {
    const id = seedUuid(`agile-state-${state.name.toLowerCase().replace(/\s+/g, '-')}`);
    const created = await prisma.workflowState.upsert({
      where: { id },
      update: state,
      create: {
        id,
        workflowId: agileWorkflow.id,
        ...state,
      },
    });
    createdStates[state.name] = created.id;
  }

  // Agile Transitions (allow common flows)
  const agileTransitions = [
    { from: 'Backlog', to: 'To Do', name: 'Schedule' },
    { from: 'To Do', to: 'In Progress', name: 'Start Work' },
    { from: 'In Progress', to: 'In Review', name: 'Submit for Review' },
    { from: 'In Review', to: 'Done', name: 'Approve' },
    { from: 'In Review', to: 'In Progress', name: 'Request Changes' },
    { from: 'To Do', to: 'Backlog', name: 'Unschedule' },
    { from: 'In Progress', to: 'To Do', name: 'Block' },
    { from: 'Backlog', to: 'Cancelled', name: 'Cancel' },
    { from: 'To Do', to: 'Cancelled', name: 'Cancel' },
  ];

  for (const transition of agileTransitions) {
    const id = seedUuid(
      `agile-transition-${transition.from.toLowerCase().replace(/\s+/g, '-')}-to-${transition.to.toLowerCase().replace(/\s+/g, '-')}`
    );
    await prisma.workflowTransition.upsert({
      where: { id },
      update: {},
      create: {
        id,
        workflowId: agileWorkflow.id,
        fromStateId: createdStates[transition.from],
        toStateId: createdStates[transition.to],
        name: transition.name,
      },
    });
  }

  // ========================================
  // 2. Create Simple Workflow (System)
  // ========================================
  console.log('📋 Creating Simple workflow...');

  const simpleWorkflowId = seedUuid('system-workflow-simple');
  const simpleWorkflow = await prisma.workflow.upsert({
    where: { id: simpleWorkflowId },
    update: {},
    create: {
      id: simpleWorkflowId,
      name: 'Simple Workflow',
      description: 'Basic To Do / In Progress / Done workflow',
      isSystem: true,
    },
  });

  const simpleStates = [
    {
      name: 'To Do',
      category: 'open' as WorkItemStateCategory,
      orderIndex: 0,
      isInitial: true,
      color: STATE_COLORS.todo,
    },
    {
      name: 'In Progress',
      category: 'in_progress' as WorkItemStateCategory,
      orderIndex: 1,
      color: STATE_COLORS.inProgress,
    },
    {
      name: 'Done',
      category: 'done' as WorkItemStateCategory,
      orderIndex: 2,
      isTerminal: true,
      color: STATE_COLORS.done,
    },
  ];

  const simpleStateIds: Record<string, string> = {};
  for (const state of simpleStates) {
    const id = seedUuid(`simple-state-${state.name.toLowerCase().replace(/\s+/g, '-')}`);
    const created = await prisma.workflowState.upsert({
      where: { id },
      update: state,
      create: {
        id,
        workflowId: simpleWorkflow.id,
        ...state,
      },
    });
    simpleStateIds[state.name] = created.id;
  }

  // Simple transitions
  const simpleT1Id = seedUuid('simple-t1');
  await prisma.workflowTransition.upsert({
    where: { id: simpleT1Id },
    update: {},
    create: {
      id: simpleT1Id,
      workflowId: simpleWorkflow.id,
      fromStateId: simpleStateIds['To Do'],
      toStateId: simpleStateIds['In Progress'],
      name: 'Start',
    },
  });
  const simpleT2Id = seedUuid('simple-t2');
  await prisma.workflowTransition.upsert({
    where: { id: simpleT2Id },
    update: {},
    create: {
      id: simpleT2Id,
      workflowId: simpleWorkflow.id,
      fromStateId: simpleStateIds['In Progress'],
      toStateId: simpleStateIds['Done'],
      name: 'Complete',
    },
  });
  const simpleT3Id = seedUuid('simple-t3');
  await prisma.workflowTransition.upsert({
    where: { id: simpleT3Id },
    update: {},
    create: {
      id: simpleT3Id,
      workflowId: simpleWorkflow.id,
      fromStateId: simpleStateIds['In Progress'],
      toStateId: simpleStateIds['To Do'],
      name: 'Stop',
    },
  });

  // ========================================
  // 3. Create Work Item Types (System)
  // ========================================
  console.log('🏷️ Creating work item types...');

  const workItemTypes = [
    { name: 'Epic', icon: '🎯', color: TYPE_COLORS.epic, workflowId: agileWorkflow.id },
    { name: 'Story', icon: '📖', color: TYPE_COLORS.story, workflowId: agileWorkflow.id },
    { name: 'Task', icon: '✅', color: TYPE_COLORS.task, workflowId: simpleWorkflow.id },
    { name: 'Bug', icon: '🐛', color: TYPE_COLORS.bug, workflowId: agileWorkflow.id },
    {
      name: 'Improvement',
      icon: '💡',
      color: TYPE_COLORS.improvement,
      workflowId: agileWorkflow.id,
    },
    { name: 'Spike', icon: '🔬', color: TYPE_COLORS.spike, workflowId: simpleWorkflow.id },
  ];

  for (const type of workItemTypes) {
    const id = seedUuid(`system-type-${type.name.toLowerCase()}`);
    await prisma.workItemType.upsert({
      where: { id },
      update: type,
      create: {
        id,
        isSystem: true,
        ...type,
      },
    });
  }

  // ========================================
  // 4. Create Agile Methodology (System)
  // ========================================
  console.log('📚 Creating Agile methodology...');

  const agileMethId = seedUuid('system-methodology-agile');
  const agileMeth = await prisma.methodology.upsert({
    where: { id: agileMethId },
    update: {},
    create: {
      id: agileMethId,
      name: 'Agile / Scrum',
      description: 'Standard Agile/Scrum methodology with sprints, stories, and tasks',
      isSystem: true,
      defaultWorkflowId: agileWorkflow.id,
    },
  });

  // Link work item types to methodology
  await prisma.methodologyWorkItemType.deleteMany({
    where: { methodologyId: agileMeth.id },
  });
  for (const typeName of ['Story', 'Task', 'Bug', 'Improvement']) {
    await prisma.methodologyWorkItemType.create({
      data: {
        methodologyId: agileMeth.id,
        workItemTypeId: seedUuid(`system-type-${typeName.toLowerCase()}`),
      },
    });
  }

  // Link container types
  await prisma.methodologyContainerType.deleteMany({
    where: { methodologyId: agileMeth.id },
  });
  for (const containerType of ['sprint', 'epic', 'milestone']) {
    await prisma.methodologyContainerType.create({
      data: {
        methodologyId: agileMeth.id,
        containerType: containerType as 'sprint' | 'epic' | 'milestone',
      },
    });
  }

  // ========================================
  // 5. Create Kanban Methodology (System)
  // ========================================
  console.log('📚 Creating Kanban methodology...');

  const kanbanMethId = seedUuid('system-methodology-kanban');
  const kanbanMeth = await prisma.methodology.upsert({
    where: { id: kanbanMethId },
    update: {},
    create: {
      id: kanbanMethId,
      name: 'Kanban',
      description: 'Continuous flow methodology with board columns and WIP limits',
      isSystem: true,
      defaultWorkflowId: agileWorkflow.id,
    },
  });

  // Link work item types to kanban
  await prisma.methodologyWorkItemType.deleteMany({
    where: { methodologyId: kanbanMeth.id },
  });
  for (const typeName of ['Task', 'Bug', 'Improvement', 'Spike']) {
    await prisma.methodologyWorkItemType.create({
      data: {
        methodologyId: kanbanMeth.id,
        workItemTypeId: seedUuid(`system-type-${typeName.toLowerCase()}`),
      },
    });
  }

  // ========================================
  // 6. Create Financial Categories (System)
  // ========================================
  console.log('💰 Creating financial categories...');

  const categories = [
    { name: 'Labor', code: 'LABOR', direction: 'expense' as const },
    { name: 'Software & Tools', code: 'SOFTWARE', direction: 'expense' as const },
    { name: 'Hardware', code: 'HARDWARE', direction: 'expense' as const },
    { name: 'Travel', code: 'TRAVEL', direction: 'expense' as const },
    { name: 'Consulting', code: 'CONSULTING', direction: 'expense' as const },
    { name: 'Other Expenses', code: 'OTHER_EXP', direction: 'expense' as const },
    { name: 'Client Payment', code: 'CLIENT', direction: 'revenue' as const },
    { name: 'Grant', code: 'GRANT', direction: 'revenue' as const },
    { name: 'Other Revenue', code: 'OTHER_REV', direction: 'revenue' as const },
  ];

  for (const cat of categories) {
    const id = seedUuid(`system-cat-${cat.code.toLowerCase()}`);
    await prisma.financialCategory.upsert({
      where: { id },
      update: cat,
      create: {
        id,
        isSystem: true,
        isActive: true,
        ...cat,
      },
    });
  }

  console.log('✅ Project Management seed data created!');
  console.log('');
  console.log('Created:');
  console.log('  - 2 Workflows (Agile, Simple)');
  console.log('  - 9 Workflow States');
  console.log('  - 12 Workflow Transitions');
  console.log('  - 6 Work Item Types');
  console.log('  - 2 Methodologies (Agile/Scrum, Kanban)');
  console.log('  - 9 Financial Categories');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
