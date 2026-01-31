import { Client } from 'pg';

const DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://postgres.okvlixiigidvjbjjmwjw:Kameleon123!@aws-1-eu-central-1.pooler.supabase.com:5432/postgres';

async function main() {
  console.log('🔍 Checking WorkItemTypes and Workflows...\n');

  const client = new Client({ connectionString: DATABASE_URL });
  await client.connect();

  try {
    // Check WorkItemTypes without workflow
    const typesWithoutWorkflow = await client.query(`
      SELECT wit.id, wit.name, wit.tenant_id, wit.workflow_id
      FROM work_item_types wit
      WHERE wit.workflow_id IS NULL
      ORDER BY wit.name
    `);

    console.log('❌ WorkItemTypes WITHOUT workflow:');
    for (const row of typesWithoutWorkflow.rows) {
      console.log(`   - ${row.name} (tenant: ${row.tenant_id || 'global'})`);
    }

    // Check workflows and their initial states
    const workflows = await client.query(`
      SELECT w.id, w.name, w.tenant_id,
        (SELECT COUNT(*) FROM workflow_states ws WHERE ws.workflow_id = w.id) as state_count,
        (SELECT COUNT(*) FROM workflow_states ws WHERE ws.workflow_id = w.id AND ws.is_initial = true) as initial_count
      FROM workflows w
      ORDER BY w.tenant_id NULLS FIRST, w.name
    `);

    console.log('\n📊 Workflows and their states:');
    for (const row of workflows.rows) {
      const status = row.initial_count > 0 ? '✓' : '⚠️ NO INITIAL';
      console.log(
        `   ${status} ${row.name} (${row.state_count} states, ${row.initial_count} initial) [tenant: ${row.tenant_id || 'global'}]`
      );
    }

    // Get global default workflow
    const defaultWorkflow = await client.query(`
      SELECT id, name FROM workflows 
      WHERE tenant_id IS NULL AND name = 'Default Kanban'
      LIMIT 1
    `);

    if (defaultWorkflow.rows.length > 0) {
      console.log(
        `\n✅ Default global workflow found: ${defaultWorkflow.rows[0].name} (${defaultWorkflow.rows[0].id})`
      );

      // Assign workflow to types that don't have one
      if (typesWithoutWorkflow.rows.length > 0) {
        console.log('\n🔧 Assigning Default Kanban workflow to types without workflow...');
        const updateResult = await client.query(
          `
          UPDATE work_item_types 
          SET workflow_id = $1 
          WHERE workflow_id IS NULL
          RETURNING id, name
        `,
          [defaultWorkflow.rows[0].id]
        );

        for (const row of updateResult.rows) {
          console.log(`   ✓ Updated: ${row.name}`);
        }
      }
    } else {
      console.log('\n⚠️ No Default Kanban workflow found!');
    }
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error('❌ Failed:', e);
  process.exit(1);
});
