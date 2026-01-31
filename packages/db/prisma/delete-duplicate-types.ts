import { Client } from 'pg';

const DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://postgres.okvlixiigidvjbjjmwjw:Kameleon123!@aws-1-eu-central-1.pooler.supabase.com:5432/postgres';

async function main() {
  console.log('🗑️  Deleting duplicate global WorkItemTypes...');

  const client = new Client({ connectionString: DATABASE_URL });
  await client.connect();

  try {
    const duplicateIds = [
      '00000000-0000-0000-0002-000000000001',
      '00000000-0000-0000-0002-000000000002',
      '00000000-0000-0000-0002-000000000003',
      '00000000-0000-0000-0002-000000000004',
    ];

    const result = await client.query(
      `
      DELETE FROM work_item_types 
      WHERE id = ANY($1::uuid[])
      RETURNING id, name
    `,
      [duplicateIds]
    );

    console.log(`✓ Deleted ${result.rowCount} duplicate WorkItemTypes:`);
    for (const row of result.rows) {
      console.log(`   - ${row.name} (${row.id})`);
    }

    const remaining = await client.query(`
      SELECT COUNT(*) as count FROM work_item_types WHERE tenant_id IS NULL
    `);
    console.log(`\n📊 Remaining global WorkItemTypes: ${remaining.rows[0].count}`);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error('❌ Delete failed:', e);
  process.exit(1);
});
