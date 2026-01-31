/**
 * Direct PostgreSQL seed script (bypasses Prisma client caching issues)
 * Run: npx tsx prisma/seed-workflows-direct.ts
 */
import { Client } from 'pg';

const DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://postgres.okvlixiigidvjbjjmwjw:Kameleon123!@aws-1-eu-central-1.pooler.supabase.com:5432/postgres';

async function main() {
  console.log('🌱 Starting workflow seed (direct pg)...');

  const client = new Client({ connectionString: DATABASE_URL });
  await client.connect();
  console.log('✓ Connected to database');

  try {
    // 1. Create Global Default Workflow
    console.log('Creating global default workflow...');
    await client.query(`
      INSERT INTO workflows (id, tenant_id, name, description, is_system, created_at, updated_at)
      VALUES (
        '00000000-0000-0000-0000-000000000001',
        NULL,
        'Default Kanban',
        'Standard workflow with To Do, In Progress, Review, Done states',
        true,
        NOW(),
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        updated_at = NOW()
    `);
    console.log('✓ Workflow created');

    // 2. Create Workflow States
    console.log('Creating workflow states...');
    await client.query(`
      INSERT INTO workflow_states (id, workflow_id, name, category, order_index, is_initial, is_terminal, color)
      VALUES
        ('00000000-0000-0000-0001-000000000001', '00000000-0000-0000-0000-000000000001', 'To Do', 'open', 0, true, false, '#6b7280'),
        ('00000000-0000-0000-0001-000000000002', '00000000-0000-0000-0000-000000000001', 'In Progress', 'in_progress', 1, false, false, '#3b82f6'),
        ('00000000-0000-0000-0001-000000000003', '00000000-0000-0000-0000-000000000001', 'Review', 'in_progress', 2, false, false, '#f59e0b'),
        ('00000000-0000-0000-0001-000000000004', '00000000-0000-0000-0000-000000000001', 'Done', 'done', 3, false, true, '#22c55e')
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        order_index = EXCLUDED.order_index,
        is_initial = EXCLUDED.is_initial,
        is_terminal = EXCLUDED.is_terminal,
        color = EXCLUDED.color
    `);
    console.log('✓ States created');

    // 3. Create Bidirectional Transitions
    console.log('Creating workflow transitions...');
    const stateIds = [
      '00000000-0000-0000-0001-000000000001',
      '00000000-0000-0000-0001-000000000002',
      '00000000-0000-0000-0001-000000000003',
      '00000000-0000-0000-0001-000000000004',
    ];
    const stateNames = ['To Do', 'In Progress', 'Review', 'Done'];
    const workflowId = '00000000-0000-0000-0000-000000000001';

    let transitionCount = 0;
    for (let i = 0; i < stateIds.length; i++) {
      for (let j = 0; j < stateIds.length; j++) {
        if (i !== j) {
          await client.query(
            `
            INSERT INTO workflow_transitions (id, workflow_id, from_state_id, to_state_id, name)
            VALUES (gen_random_uuid(), $1, $2, $3, $4)
            ON CONFLICT (workflow_id, from_state_id, to_state_id) DO NOTHING
          `,
            [workflowId, stateIds[i], stateIds[j], `${stateNames[i]} → ${stateNames[j]}`]
          );
          transitionCount++;
        }
      }
    }
    console.log(`✓ Transitions created (${transitionCount})`);

    // 4. Create Global WorkItemTypes
    console.log('Creating global work item types...');
    await client.query(`
      INSERT INTO work_item_types (id, tenant_id, name, icon, color, workflow_id, is_system, created_at)
      VALUES
        ('00000000-0000-0000-0002-000000000001', NULL, 'Task', 'CheckSquare', '#3b82f6', '00000000-0000-0000-0000-000000000001', true, NOW()),
        ('00000000-0000-0000-0002-000000000002', NULL, 'Bug', 'Bug', '#ef4444', '00000000-0000-0000-0000-000000000001', true, NOW()),
        ('00000000-0000-0000-0002-000000000003', NULL, 'Story', 'BookOpen', '#22c55e', '00000000-0000-0000-0000-000000000001', true, NOW()),
        ('00000000-0000-0000-0002-000000000004', NULL, 'Epic', 'Zap', '#8b5cf6', '00000000-0000-0000-0000-000000000001', true, NOW())
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        icon = EXCLUDED.icon,
        color = EXCLUDED.color,
        workflow_id = EXCLUDED.workflow_id
    `);
    console.log('✓ WorkItemTypes created');

    // Verify
    const workflows = await client.query(`SELECT COUNT(*) FROM workflows WHERE tenant_id IS NULL`);
    const states = await client.query(
      `SELECT COUNT(*) FROM workflow_states WHERE workflow_id = '00000000-0000-0000-0000-000000000001'`
    );
    const transitions = await client.query(
      `SELECT COUNT(*) FROM workflow_transitions WHERE workflow_id = '00000000-0000-0000-0000-000000000001'`
    );
    const types = await client.query(
      `SELECT COUNT(*) FROM work_item_types WHERE tenant_id IS NULL`
    );

    console.log('');
    console.log('✅ Workflow seed completed successfully!');
    console.log('');
    console.log('📋 Created:');
    console.log(`   - ${workflows.rows[0].count} Global Workflow(s)`);
    console.log(`   - ${states.rows[0].count} Workflow States`);
    console.log(`   - ${transitions.rows[0].count} Workflow Transitions`);
    console.log(`   - ${types.rows[0].count} Work Item Types`);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error('❌ Seed failed:', e);
  process.exit(1);
});
