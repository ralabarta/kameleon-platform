-- Workflow and WorkItemType Seed Script
-- Run directly against Supabase database

-- 1. Create Global Default Workflow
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
  updated_at = NOW();

-- 2. Create Workflow States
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
  color = EXCLUDED.color;

-- 3. Create Bidirectional Transitions (12 total: 4 states × 3 transitions each)
-- From To Do
INSERT INTO workflow_transitions (id, workflow_id, from_state_id, to_state_id, name)
VALUES
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000001', '00000000-0000-0000-0001-000000000002', 'To Do → In Progress'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000001', '00000000-0000-0000-0001-000000000003', 'To Do → Review'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000001', '00000000-0000-0000-0001-000000000004', 'To Do → Done')
ON CONFLICT (workflow_id, from_state_id, to_state_id) DO NOTHING;

-- From In Progress
INSERT INTO workflow_transitions (id, workflow_id, from_state_id, to_state_id, name)
VALUES
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000002', '00000000-0000-0000-0001-000000000001', 'In Progress → To Do'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000002', '00000000-0000-0000-0001-000000000003', 'In Progress → Review'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000002', '00000000-0000-0000-0001-000000000004', 'In Progress → Done')
ON CONFLICT (workflow_id, from_state_id, to_state_id) DO NOTHING;

-- From Review
INSERT INTO workflow_transitions (id, workflow_id, from_state_id, to_state_id, name)
VALUES
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000003', '00000000-0000-0000-0001-000000000001', 'Review → To Do'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000003', '00000000-0000-0000-0001-000000000002', 'Review → In Progress'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000003', '00000000-0000-0000-0001-000000000004', 'Review → Done')
ON CONFLICT (workflow_id, from_state_id, to_state_id) DO NOTHING;

-- From Done
INSERT INTO workflow_transitions (id, workflow_id, from_state_id, to_state_id, name)
VALUES
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000004', '00000000-0000-0000-0001-000000000001', 'Done → To Do'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000004', '00000000-0000-0000-0001-000000000002', 'Done → In Progress'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000004', '00000000-0000-0000-0001-000000000003', 'Done → Review')
ON CONFLICT (workflow_id, from_state_id, to_state_id) DO NOTHING;

-- 4. Create Global WorkItemTypes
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
  workflow_id = EXCLUDED.workflow_id;

-- Verify
SELECT 'Workflows: ' || COUNT(*) FROM workflows WHERE tenant_id IS NULL;
SELECT 'States: ' || COUNT(*) FROM workflow_states WHERE workflow_id = '00000000-0000-0000-0000-000000000001';
SELECT 'Transitions: ' || COUNT(*) FROM workflow_transitions WHERE workflow_id = '00000000-0000-0000-0000-000000000001';
SELECT 'WorkItemTypes: ' || COUNT(*) FROM work_item_types WHERE tenant_id IS NULL;
