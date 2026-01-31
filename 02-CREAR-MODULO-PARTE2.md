# Procedimiento 2: Crear un Módulo Reutilizable (Parte 2)

## Continuación de la Sección 6: Paquete UI

### 6.8 Implementar Componentes

#### TaskStatusBadge.tsx

```typescript
// packages/tasks/ui/src/components/TaskStatusBadge.tsx

import type { TaskStatus } from '@org/tasks-types';
import { Badge, type BadgeProps } from '@org/ui-core';
import { useTasksI18n } from '../i18n/context';

export interface TaskStatusBadgeProps {
  status: TaskStatus;
  size?: BadgeProps['size'];
  className?: string;
}

const STATUS_VARIANTS: Record<TaskStatus, BadgeProps['variant']> = {
  pending: 'secondary',
  in_progress: 'info',
  completed: 'success',
  cancelled: 'destructive',
};

export function TaskStatusBadge({ status, size, className }: TaskStatusBadgeProps) {
  const t = useTasksI18n();

  return (
    <Badge
      variant={STATUS_VARIANTS[status]}
      size={size}
      className={className}
    >
      {t.status[status]}
    </Badge>
  );
}
```

#### TaskPriorityBadge.tsx

```typescript
// packages/tasks/ui/src/components/TaskPriorityBadge.tsx

import type { TaskPriority } from '@org/tasks-types';
import { Badge, type BadgeProps } from '@org/ui-core';
import { useTasksI18n } from '../i18n/context';

export interface TaskPriorityBadgeProps {
  priority: TaskPriority;
  size?: BadgeProps['size'];
  className?: string;
}

const PRIORITY_VARIANTS: Record<TaskPriority, BadgeProps['variant']> = {
  low: 'secondary',
  medium: 'default',
  high: 'warning',
  urgent: 'destructive',
};

export function TaskPriorityBadge({ priority, size, className }: TaskPriorityBadgeProps) {
  const t = useTasksI18n();

  return (
    <Badge
      variant={PRIORITY_VARIANTS[priority]}
      size={size}
      className={className}
    >
      {t.priority[priority]}
    </Badge>
  );
}
```

#### TaskDueDateBadge.tsx

```typescript
// packages/tasks/ui/src/components/TaskDueDateBadge.tsx

import { Badge } from '@org/ui-core';
import { useTasksI18n } from '../i18n/context';
import { formatDueDate, isOverdue } from '../utils/format';

export interface TaskDueDateBadgeProps {
  dueDate: Date | string | null;
  className?: string;
}

export function TaskDueDateBadge({ dueDate, className }: TaskDueDateBadgeProps) {
  const t = useTasksI18n();

  if (!dueDate) {
    return (
      <span className={`text-sm text-[var(--color-text-muted)] ${className ?? ''}`}>
        {t.card.noDueDate}
      </span>
    );
  }

  const overdue = isOverdue(dueDate);

  return (
    <Badge
      variant={overdue ? 'destructive' : 'outline'}
      className={className}
    >
      {overdue ? t.card.overdue : t.card.dueDate}: {formatDueDate(dueDate)}
    </Badge>
  );
}
```

#### TaskCard.tsx

```typescript
// packages/tasks/ui/src/components/TaskCard.tsx

import type { TaskWithRelations, TaskStatus } from '@org/tasks-types';
import { Card } from '@org/ui-core';
import { TaskStatusBadge } from './TaskStatusBadge';
import { TaskPriorityBadge } from './TaskPriorityBadge';
import { TaskDueDateBadge } from './TaskDueDateBadge';
import { useTasksI18n } from '../i18n/context';

export interface TaskCardProps {
  task: TaskWithRelations;
  onClick?: () => void;
  onStatusChange?: (status: TaskStatus) => void;
  showAssignee?: boolean;
  className?: string;
}

export function TaskCard({
  task,
  onClick,
  onStatusChange,
  showAssignee = true,
  className,
}: TaskCardProps) {
  const t = useTasksI18n();

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    e.stopPropagation();
    onStatusChange?.(e.target.value as TaskStatus);
  };

  return (
    <Card
      hoverable={!!onClick}
      onClick={onClick}
      className={`group ${className ?? ''}`}
    >
      <div className="flex justify-between items-start gap-4">
        {/* Contenido principal */}
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-[var(--color-text)] truncate">
            {task.title}
          </h3>
          {task.description && (
            <p className="mt-1 text-sm text-[var(--color-text-secondary)] line-clamp-2">
              {task.description}
            </p>
          )}
        </div>

        {/* Selector de status (opcional) */}
        {onStatusChange && (
          <select
            value={task.status}
            onChange={handleStatusChange}
            onClick={(e) => e.stopPropagation()}
            className="
              px-2 py-1 text-sm rounded border border-[var(--color-border)]
              bg-[var(--color-background)] text-[var(--color-text)]
              focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]
              opacity-0 group-hover:opacity-100 transition-opacity
            "
          >
            <option value="pending">{t.status.pending}</option>
            <option value="in_progress">{t.status.in_progress}</option>
            <option value="completed">{t.status.completed}</option>
          </select>
        )}
      </div>

      {/* Footer con badges */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <TaskStatusBadge status={task.status} size="sm" />
        <TaskPriorityBadge priority={task.priority} size="sm" />
        <TaskDueDateBadge dueDate={task.dueDate} />
        
        {showAssignee && (
          <span className="ml-auto text-sm text-[var(--color-text-muted)]">
            {task.assignee?.name ?? t.card.unassigned}
          </span>
        )}
      </div>

      {/* Tags */}
      {task.tags && task.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {task.tags.map((tag) => (
            <span
              key={tag}
              className="
                px-2 py-0.5 text-xs rounded-full
                bg-[var(--color-background-subtle)]
                text-[var(--color-text-secondary)]
              "
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}
```

#### TaskList.tsx

```typescript
// packages/tasks/ui/src/components/TaskList.tsx

import type { TaskWithRelations, TaskStatus } from '@org/tasks-types';
import { Button, EmptyState } from '@org/ui-core';
import { TaskCard } from './TaskCard';
import { TaskListSkeleton } from './skeletons/TaskListSkeleton';
import { useTasksI18n } from '../i18n/context';

export interface TaskListProps {
  tasks: TaskWithRelations[];
  isLoading?: boolean;
  error?: Error | null;
  onTaskClick?: (task: TaskWithRelations) => void;
  onStatusChange?: (taskId: string, status: TaskStatus) => void;
  onRetry?: () => void;
  emptyAction?: React.ReactNode;
  showAssignee?: boolean;
  skeletonCount?: number;
  className?: string;
}

export function TaskList({
  tasks,
  isLoading,
  error,
  onTaskClick,
  onStatusChange,
  onRetry,
  emptyAction,
  showAssignee = true,
  skeletonCount = 3,
  className,
}: TaskListProps) {
  const t = useTasksI18n();

  // Estado de carga
  if (isLoading) {
    return <TaskListSkeleton count={skeletonCount} className={className} />;
  }

  // Estado de error
  if (error) {
    return (
      <EmptyState
        title={t.list.error.title}
        description={t.list.error.description}
        action={
          onRetry && (
            <Button onClick={onRetry} variant="outline">
              {t.list.error.retry}
            </Button>
          )
        }
        className={className}
      />
    );
  }

  // Estado vacío
  if (tasks.length === 0) {
    return (
      <EmptyState
        title={t.list.empty.title}
        description={t.list.empty.description}
        action={emptyAction}
        className={className}
      />
    );
  }

  // Lista de tareas
  return (
    <div className={`space-y-3 ${className ?? ''}`}>
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          onClick={onTaskClick ? () => onTaskClick(task) : undefined}
          onStatusChange={
            onStatusChange
              ? (status) => onStatusChange(task.id, status)
              : undefined
          }
          showAssignee={showAssignee}
        />
      ))}
    </div>
  );
}
```

#### TaskForm.tsx

```typescript
// packages/tasks/ui/src/components/TaskForm.tsx

import { useState, useCallback, type FormEvent } from 'react';
import type {
  CreateTaskDto,
  UpdateTaskDto,
  TaskStatus,
  TaskPriority,
} from '@org/tasks-types';
import { TASK_STATUSES, TASK_PRIORITIES } from '@org/tasks-types';
import { Button, Input, Select, Textarea } from '@org/ui-core';
import { useTasksI18n } from '../i18n/context';

export interface TaskFormProps {
  /**
   * Datos iniciales (para edición).
   */
  initialData?: Partial<CreateTaskDto>;
  
  /**
   * Callback al enviar el formulario.
   */
  onSubmit: (data: CreateTaskDto | UpdateTaskDto) => void | Promise<void>;
  
  /**
   * Callback al cancelar.
   */
  onCancel?: () => void;
  
  /**
   * Si está cargando (enviando).
   */
  isLoading?: boolean;
  
  /**
   * Modo: crear o editar.
   */
  mode?: 'create' | 'edit';
  
  /**
   * Opciones de usuarios para asignar.
   */
  assigneeOptions?: Array<{ value: string; label: string }>;
  
  /**
   * Clase CSS adicional.
   */
  className?: string;
}

interface FormErrors {
  title?: string;
  description?: string;
  dueDate?: string;
}

export function TaskForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
  mode = 'create',
  assigneeOptions = [],
  className,
}: TaskFormProps) {
  const t = useTasksI18n();

  // Estado del formulario
  const [formData, setFormData] = useState<CreateTaskDto>({
    title: initialData?.title ?? '',
    description: initialData?.description ?? '',
    status: initialData?.status ?? 'pending',
    priority: initialData?.priority ?? 'medium',
    dueDate: initialData?.dueDate ?? null,
    assigneeId: initialData?.assigneeId ?? null,
    tags: initialData?.tags ?? [],
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [tagInput, setTagInput] = useState('');

  // Validación
  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = t.form.title.required;
    } else if (formData.title.length > 200) {
      newErrors.title = t.form.title.maxLength;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handlers
  const handleChange = useCallback(
    (field: keyof CreateTaskDto) =>
      (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const value = e.target.value;
        setFormData((prev) => ({ ...prev, [field]: value || null }));
        
        // Limpiar error del campo
        if (errors[field as keyof FormErrors]) {
          setErrors((prev) => ({ ...prev, [field]: undefined }));
        }
      },
    [errors]
  );

  const handleAddTag = useCallback(() => {
    const tag = tagInput.trim();
    if (tag && !formData.tags?.includes(tag) && (formData.tags?.length ?? 0) < 10) {
      setFormData((prev) => ({
        ...prev,
        tags: [...(prev.tags ?? []), tag],
      }));
      setTagInput('');
    }
  }, [tagInput, formData.tags]);

  const handleRemoveTag = useCallback((tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags?.filter((tag) => tag !== tagToRemove) ?? [],
    }));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    await onSubmit(formData);
  };

  // Opciones para selects
  const statusOptions = TASK_STATUSES.map((status) => ({
    value: status,
    label: t.status[status],
  }));

  const priorityOptions = TASK_PRIORITIES.map((priority) => ({
    value: priority,
    label: t.priority[priority],
  }));

  return (
    <form onSubmit={handleSubmit} className={`space-y-4 ${className ?? ''}`}>
      {/* Título */}
      <Input
        label={t.form.title.label}
        placeholder={t.form.title.placeholder}
        value={formData.title}
        onChange={handleChange('title')}
        error={errors.title}
        required
        maxLength={200}
        disabled={isLoading}
      />

      {/* Descripción */}
      <Textarea
        label={t.form.description.label}
        placeholder={t.form.description.placeholder}
        value={formData.description ?? ''}
        onChange={handleChange('description')}
        rows={3}
        maxLength={5000}
        disabled={isLoading}
      />

      {/* Status y Priority en fila */}
      <div className="grid grid-cols-2 gap-4">
        <Select
          label={t.form.status.label}
          options={statusOptions}
          value={formData.status}
          onChange={handleChange('status')}
          disabled={isLoading}
        />

        <Select
          label={t.form.priority.label}
          options={priorityOptions}
          value={formData.priority}
          onChange={handleChange('priority')}
          disabled={isLoading}
        />
      </div>

      {/* Fecha límite */}
      <Input
        type="date"
        label={t.form.dueDate.label}
        value={formData.dueDate?.split('T')[0] ?? ''}
        onChange={(e) => {
          const value = e.target.value;
          setFormData((prev) => ({
            ...prev,
            dueDate: value ? `${value}T00:00:00.000Z` : null,
          }));
        }}
        disabled={isLoading}
      />

      {/* Asignar a */}
      {assigneeOptions.length > 0 && (
        <Select
          label={t.form.assignee.label}
          options={[
            { value: '', label: t.form.assignee.placeholder },
            ...assigneeOptions,
          ]}
          value={formData.assigneeId ?? ''}
          onChange={(e) => {
            const value = e.target.value;
            setFormData((prev) => ({
              ...prev,
              assigneeId: value || null,
            }));
          }}
          disabled={isLoading}
        />
      )}

      {/* Tags */}
      <div>
        <label className="block text-sm font-medium text-[var(--color-text)] mb-1">
          {t.form.tags.label}
        </label>
        <div className="flex gap-2">
          <Input
            placeholder={t.form.tags.placeholder}
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
            disabled={isLoading || (formData.tags?.length ?? 0) >= 10}
            className="flex-1"
          />
          <Button
            type="button"
            variant="outline"
            onClick={handleAddTag}
            disabled={isLoading || !tagInput.trim()}
          >
            +
          </Button>
        </div>
        {formData.tags && formData.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {formData.tags.map((tag) => (
              <span
                key={tag}
                className="
                  inline-flex items-center gap-1
                  px-2 py-0.5 text-sm rounded-full
                  bg-[var(--color-primary-subtle)]
                  text-[var(--color-primary)]
                "
              >
                {tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="hover:text-[var(--color-destructive)]"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Botones */}
      <div className="flex justify-end gap-3 pt-4">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
          >
            {t.form.cancel}
          </Button>
        )}
        <Button type="submit" loading={isLoading}>
          {mode === 'create' ? t.form.submit.create : t.form.submit.update}
        </Button>
      </div>
    </form>
  );
}
```

#### TaskFilters.tsx

```typescript
// packages/tasks/ui/src/components/TaskFilters.tsx

import type { TaskFilters as TaskFiltersType, TaskStatus, TaskPriority } from '@org/tasks-types';
import { TASK_STATUSES, TASK_PRIORITIES } from '@org/tasks-types';
import { Input, Select, Button } from '@org/ui-core';
import { useTasksI18n } from '../i18n/context';

export interface TaskFiltersProps {
  filters: Partial<TaskFiltersType>;
  onChange: (filters: Partial<TaskFiltersType>) => void;
  assigneeOptions?: Array<{ value: string; label: string }>;
  showClear?: boolean;
  className?: string;
}

export function TaskFilters({
  filters,
  onChange,
  assigneeOptions = [],
  showClear = true,
  className,
}: TaskFiltersProps) {
  const t = useTasksI18n();

  const handleChange = (key: keyof TaskFiltersType, value: string | undefined) => {
    onChange({
      ...filters,
      [key]: value || undefined,
      page: 1, // Reset página al cambiar filtros
    });
  };

  const handleClear = () => {
    onChange({});
  };

  const hasActiveFilters =
    filters.search ||
    filters.status ||
    filters.priority ||
    filters.assigneeId !== undefined;

  // Opciones
  const statusOptions = [
    { value: '', label: t.filters.status.all },
    ...TASK_STATUSES.map((status) => ({
      value: status,
      label: t.status[status],
    })),
  ];

  const priorityOptions = [
    { value: '', label: t.filters.priority.all },
    ...TASK_PRIORITIES.map((priority) => ({
      value: priority,
      label: t.priority[priority],
    })),
  ];

  const assigneeSelectOptions = [
    { value: '', label: t.filters.assignee.all },
    { value: '__unassigned__', label: t.filters.assignee.unassigned },
    ...assigneeOptions,
  ];

  return (
    <div className={`flex flex-wrap items-end gap-4 ${className ?? ''}`}>
      {/* Búsqueda */}
      <div className="flex-1 min-w-[200px]">
        <Input
          placeholder={t.filters.search.placeholder}
          value={filters.search ?? ''}
          onChange={(e) => handleChange('search', e.target.value)}
          type="search"
        />
      </div>

      {/* Estado */}
      <div className="w-[160px]">
        <Select
          label={t.filters.status.label}
          options={statusOptions}
          value={(filters.status as string) ?? ''}
          onChange={(e) => handleChange('status', e.target.value as TaskStatus)}
        />
      </div>

      {/* Prioridad */}
      <div className="w-[160px]">
        <Select
          label={t.filters.priority.label}
          options={priorityOptions}
          value={(filters.priority as string) ?? ''}
          onChange={(e) => handleChange('priority', e.target.value as TaskPriority)}
        />
      </div>

      {/* Asignado a */}
      {assigneeOptions.length > 0 && (
        <div className="w-[180px]">
          <Select
            label={t.filters.assignee.label}
            options={assigneeSelectOptions}
            value={
              filters.assigneeId === null
                ? '__unassigned__'
                : filters.assigneeId ?? ''
            }
            onChange={(e) => {
              const value = e.target.value;
              if (value === '__unassigned__') {
                onChange({ ...filters, assigneeId: null, page: 1 });
              } else {
                handleChange('assigneeId', value);
              }
            }}
          />
        </div>
      )}

      {/* Limpiar filtros */}
      {showClear && hasActiveFilters && (
        <Button variant="ghost" onClick={handleClear}>
          {t.filters.clear}
        </Button>
      )}
    </div>
  );
}
```

### 6.9 Implementar Skeletons

#### TaskCardSkeleton.tsx

```typescript
// packages/tasks/ui/src/components/skeletons/TaskCardSkeleton.tsx

import { Card, Skeleton } from '@org/ui-core';

export interface TaskCardSkeletonProps {
  className?: string;
}

export function TaskCardSkeleton({ className }: TaskCardSkeletonProps) {
  return (
    <Card className={className}>
      <div className="flex justify-between items-start gap-4">
        <div className="flex-1">
          <Skeleton variant="text" width="60%" />
          <Skeleton variant="text" width="80%" className="mt-2" />
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Skeleton variant="rounded" width={80} height={24} />
        <Skeleton variant="rounded" width={60} height={24} />
        <Skeleton variant="text" width={100} className="ml-auto" />
      </div>
    </Card>
  );
}
```

#### TaskListSkeleton.tsx

```typescript
// packages/tasks/ui/src/components/skeletons/TaskListSkeleton.tsx

import { TaskCardSkeleton } from './TaskCardSkeleton';

export interface TaskListSkeletonProps {
  count?: number;
  className?: string;
}

export function TaskListSkeleton({ count = 3, className }: TaskListSkeletonProps) {
  return (
    <div className={`space-y-3 ${className ?? ''}`}>
      {Array.from({ length: count }).map((_, index) => (
        <TaskCardSkeleton key={index} />
      ))}
    </div>
  );
}
```

### 6.10 Implementar Utils (utils/format.ts)

```typescript
// packages/tasks/ui/src/utils/format.ts

/**
 * Formatea una fecha de vencimiento para mostrar.
 */
export function formatDueDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  
  // Si es hoy
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDate = new Date(d);
  dueDate.setHours(0, 0, 0, 0);
  
  const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Mañana';
  if (diffDays === -1) return 'Ayer';
  
  // Formato corto para fechas cercanas
  if (Math.abs(diffDays) < 7) {
    return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' });
  }
  
  // Formato completo para fechas lejanas
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Verifica si una fecha está vencida.
 */
export function isOverdue(date: Date | string): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return d < now;
}

/**
 * Calcula días restantes hasta la fecha.
 */
export function daysUntil(date: Date | string): number {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}
```

### 6.11 Implementar Index UI (index.ts)

```typescript
// packages/tasks/ui/src/index.ts

// Componentes
export { TaskCard } from './components/TaskCard';
export type { TaskCardProps } from './components/TaskCard';

export { TaskList } from './components/TaskList';
export type { TaskListProps } from './components/TaskList';

export { TaskForm } from './components/TaskForm';
export type { TaskFormProps } from './components/TaskForm';

export { TaskFilters } from './components/TaskFilters';
export type { TaskFiltersProps } from './components/TaskFilters';

export { TaskStatusBadge } from './components/TaskStatusBadge';
export type { TaskStatusBadgeProps } from './components/TaskStatusBadge';

export { TaskPriorityBadge } from './components/TaskPriorityBadge';
export type { TaskPriorityBadgeProps } from './components/TaskPriorityBadge';

export { TaskDueDateBadge } from './components/TaskDueDateBadge';
export type { TaskDueDateBadgeProps } from './components/TaskDueDateBadge';

// Skeletons
export { TaskCardSkeleton } from './components/skeletons/TaskCardSkeleton';
export { TaskListSkeleton } from './components/skeletons/TaskListSkeleton';

// i18n
export { TasksI18nProvider, useTasksI18n } from './i18n/context';
export type { TasksI18nProviderProps } from './i18n/context';
export type { TasksTranslations } from './i18n/types';
export { es as tasksI18nEs } from './i18n/es';
export { en as tasksI18nEn } from './i18n/en';

// Utils
export { formatDueDate, isOverdue, daysUntil } from './utils/format';
```

### 6.12 Verificar Paquete UI

```bash
cd packages/${MODULE_NAME}/ui
pnpm install
pnpm build
pnpm typecheck
```

**✅ Checkpoint:** Paquete UI compilando sin errores.

---

## 7. Testing

### 7.1 Estructura de Tests

```bash
MODULE_NAME="tasks"

# Crear directorios de tests
mkdir -p packages/${MODULE_NAME}/types/src/__tests__
mkdir -p packages/${MODULE_NAME}/api/src/__tests__
mkdir -p packages/${MODULE_NAME}/client/src/__tests__
mkdir -p packages/${MODULE_NAME}/ui/src/__tests__
```

### 7.2 Configuración de Vitest por Paquete

```bash
# Para cada paquete, crear vitest.config.ts
cat > packages/${MODULE_NAME}/api/vitest.config.ts << 'EOF'
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['src/__tests__/**', 'src/index.ts'],
    },
  },
});
EOF
```

```bash
# Para paquetes con React
cat > packages/${MODULE_NAME}/ui/vitest.config.ts << 'EOF'
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/__tests__/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['src/__tests__/**', 'src/index.ts'],
    },
  },
});
EOF
```

### 7.3 Setup de Testing para UI

```typescript
// packages/tasks/ui/src/__tests__/setup.ts

import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Limpiar después de cada test
afterEach(() => {
  cleanup();
});
```

### 7.4 Ejemplo: Test del Servicio

```typescript
// packages/tasks/api/src/__tests__/tasks.service.test.ts

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TasksService } from '../services/tasks.service';
import type { TaskRepository } from '../ports/repository';
import type { Task } from '@org/tasks-types';
import { TaskNotFoundError, TaskAlreadyCompletedError } from '../errors/tasks.errors';

// Mock del repositorio
const createMockRepository = (): TaskRepository => ({
  findById: vi.fn(),
  findByIdWithRelations: vi.fn(),
  findAll: vi.fn(),
  findAllWithRelations: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  count: vi.fn(),
  exists: vi.fn(),
});

const createMockTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'task-123',
  title: 'Test Task',
  description: null,
  status: 'pending',
  priority: 'medium',
  dueDate: null,
  completedAt: null,
  assigneeId: null,
  createdById: 'user-123',
  tags: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

describe('TasksService', () => {
  let service: TasksService;
  let mockRepository: TaskRepository;

  beforeEach(() => {
    mockRepository = createMockRepository();
    service = new TasksService({ repository: mockRepository });
  });

  describe('findById', () => {
    it('should return task when found', async () => {
      const mockTask = createMockTask();
      vi.mocked(mockRepository.findById).mockResolvedValue(mockTask);

      const result = await service.findById('task-123');

      expect(result).toEqual(mockTask);
      expect(mockRepository.findById).toHaveBeenCalledWith('task-123');
    });

    it('should throw TaskNotFoundError when not found', async () => {
      vi.mocked(mockRepository.findById).mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(TaskNotFoundError);
    });
  });

  describe('create', () => {
    it('should create task with default values', async () => {
      const mockTask = createMockTask();
      vi.mocked(mockRepository.create).mockResolvedValue(mockTask);

      const result = await service.create({ title: 'New Task' }, 'user-123');

      expect(result).toEqual(mockTask);
      expect(mockRepository.create).toHaveBeenCalledWith({
        title: 'New Task',
        createdById: 'user-123',
      });
    });
  });

  describe('complete', () => {
    it('should complete a pending task', async () => {
      const mockTask = createMockTask({ status: 'pending' });
      const completedTask = createMockTask({ status: 'completed' });
      
      vi.mocked(mockRepository.findById).mockResolvedValue(mockTask);
      vi.mocked(mockRepository.update).mockResolvedValue(completedTask);

      const result = await service.complete('task-123', 'user-123');

      expect(result.status).toBe('completed');
    });

    it('should throw error when task already completed', async () => {
      const mockTask = createMockTask({ status: 'completed' });
      vi.mocked(mockRepository.findById).mockResolvedValue(mockTask);

      await expect(service.complete('task-123', 'user-123')).rejects.toThrow(
        TaskAlreadyCompletedError
      );
    });
  });

  describe('update', () => {
    it('should not allow updating completed tasks', async () => {
      const mockTask = createMockTask({ status: 'completed' });
      vi.mocked(mockRepository.findById).mockResolvedValue(mockTask);

      await expect(
        service.update('task-123', { title: 'New Title' }, 'user-123')
      ).rejects.toThrow(TaskAlreadyCompletedError);
    });

    it('should allow reopening a completed task', async () => {
      const mockTask = createMockTask({ status: 'completed' });
      const updatedTask = createMockTask({ status: 'pending' });
      
      vi.mocked(mockRepository.findById).mockResolvedValue(mockTask);
      vi.mocked(mockRepository.update).mockResolvedValue(updatedTask);

      // Reopen es una operación separada que sí está permitida
      const result = await service.reopen('task-123');
      expect(result.status).toBe('pending');
    });
  });
});
```

### 7.5 Ejemplo: Test de Componente UI

```typescript
// packages/tasks/ui/src/__tests__/TaskCard.test.tsx

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TaskCard } from '../components/TaskCard';
import { TasksI18nProvider } from '../i18n/context';
import { en } from '../i18n/en';
import type { TaskWithRelations } from '@org/tasks-types';

const mockTask: TaskWithRelations = {
  id: 'task-123',
  title: 'Test Task',
  description: 'Test description',
  status: 'pending',
  priority: 'high',
  dueDate: null,
  completedAt: null,
  assigneeId: 'user-456',
  createdById: 'user-123',
  tags: ['tag1', 'tag2'],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  assignee: {
    id: 'user-456',
    name: 'John Doe',
  },
  createdBy: {
    id: 'user-123',
    name: 'Jane Doe',
  },
};

const renderWithProvider = (ui: React.ReactElement) => {
  return render(
    <TasksI18nProvider translations={en}>{ui}</TasksI18nProvider>
  );
};

describe('TaskCard', () => {
  it('renders task title and description', () => {
    renderWithProvider(<TaskCard task={mockTask} />);

    expect(screen.getByText('Test Task')).toBeInTheDocument();
    expect(screen.getByText('Test description')).toBeInTheDocument();
  });

  it('renders status and priority badges', () => {
    renderWithProvider(<TaskCard task={mockTask} />);

    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
  });

  it('renders assignee name', () => {
    renderWithProvider(<TaskCard task={mockTask} showAssignee />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('renders tags', () => {
    renderWithProvider(<TaskCard task={mockTask} />);

    expect(screen.getByText('tag1')).toBeInTheDocument();
    expect(screen.getByText('tag2')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const handleClick = vi.fn();
    renderWithProvider(<TaskCard task={mockTask} onClick={handleClick} />);

    fireEvent.click(screen.getByText('Test Task').closest('div')!);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('calls onStatusChange when status is changed', () => {
    const handleStatusChange = vi.fn();
    renderWithProvider(
      <TaskCard task={mockTask} onStatusChange={handleStatusChange} />
    );

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'completed' } });

    expect(handleStatusChange).toHaveBeenCalledWith('completed');
  });

  it('shows "Unassigned" when no assignee', () => {
    const taskWithoutAssignee = { ...mockTask, assignee: null, assigneeId: null };
    renderWithProvider(<TaskCard task={taskWithoutAssignee} showAssignee />);

    expect(screen.getByText('Unassigned')).toBeInTheDocument();
  });
});
```

### 7.6 Cobertura Mínima Requerida

| Paquete | Cobertura Mínima | Prioridad de Tests |
|---------|------------------|-------------------|
| types | N/A (solo tipos) | Schemas Zod |
| api | 80% | Servicio, Errores |
| client | 70% | Hooks principales |
| ui | 60% | Componentes críticos |

### 7.7 Ejecutar Tests

```bash
# Ejecutar tests de todo el módulo
cd packages/${MODULE_NAME}
pnpm test

# Con cobertura
pnpm test -- --coverage

# Watch mode para desarrollo
pnpm test:watch
```

---

## 8. Documentación

### 8.1 README del Módulo

Crear `packages/{module}/README.md`:

```markdown
# @org/{module}

> Descripción breve del módulo.

## Instalación

\`\`\`bash
pnpm add @org/{module}-types @org/{module}-api @org/{module}-client @org/{module}-ui
\`\`\`

## Paquetes

| Paquete | Descripción |
|---------|-------------|
| `@org/{module}-types` | Tipos, interfaces y schemas Zod |
| `@org/{module}-api` | Backend Express (servicio, rutas, puertos) |
| `@org/{module}-client` | Cliente HTTP y hooks React Query |
| `@org/{module}-ui` | Componentes React |

## Uso Rápido

### Backend

\`\`\`typescript
import { createTasksRouter } from '@org/tasks-api';

// Implementar el repositorio
const repository: TaskRepository = new PrismaTaskRepository(prisma);

// Crear y montar el router
app.use('/api/v1/tasks', createTasksRouter({ repository }));
\`\`\`

### Frontend

\`\`\`typescript
import { TasksProvider, useTasks, TaskList } from '@org/tasks-client';
import { TasksI18nProvider, tasksI18nEs } from '@org/tasks-ui';

function App() {
  return (
    <TasksProvider baseUrl="https://api.example.com" getToken={getAuthToken}>
      <TasksI18nProvider translations={tasksI18nEs}>
        <TasksPage />
      </TasksI18nProvider>
    </TasksProvider>
  );
}

function TasksPage() {
  const { data, isLoading, error } = useTasks();
  
  return (
    <TaskList
      tasks={data?.data ?? []}
      isLoading={isLoading}
      error={error}
    />
  );
}
\`\`\`

## Puertos (Interfaces a Implementar)

### TaskRepository

La app debe implementar esta interfaz para persistencia:

\`\`\`typescript
interface TaskRepository {
  findById(id: string): Promise<Task | null>;
  findAll(filters: TaskFilters): Promise<PaginatedResponse<Task>>;
  create(data: CreateTaskDto & { createdById: string }): Promise<Task>;
  update(id: string, data: UpdateTaskDto): Promise<Task>;
  delete(id: string): Promise<void>;
  // ...
}
\`\`\`

Ver ejemplo de implementación con Prisma en `/docs/adapters/prisma-task-repository.md`.

## API Reference

### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /tasks | Listar tareas |
| GET | /tasks/:id | Obtener tarea |
| POST | /tasks | Crear tarea |
| PATCH | /tasks/:id | Actualizar tarea |
| DELETE | /tasks/:id | Eliminar tarea |
| POST | /tasks/:id/complete | Completar tarea |
| POST | /tasks/:id/reopen | Reabrir tarea |

### Hooks

| Hook | Descripción |
|------|-------------|
| `useTasks(filters?)` | Lista tareas |
| `useTask(id)` | Obtiene una tarea |
| `useCreateTask()` | Crea tarea |
| `useUpdateTask()` | Actualiza tarea |
| `useDeleteTask()` | Elimina tarea |
| `useCompleteTask()` | Completa tarea |

### Componentes

| Componente | Props | Descripción |
|------------|-------|-------------|
| `TaskCard` | task, onClick, onStatusChange | Tarjeta de tarea |
| `TaskList` | tasks, isLoading, error, onTaskClick | Lista de tareas |
| `TaskForm` | initialData, onSubmit, mode | Formulario de tarea |
| `TaskFilters` | filters, onChange | Filtros de búsqueda |

## Changelog

Ver [CHANGELOG.md](./CHANGELOG.md)
```

### 8.2 CHANGELOG

```bash
cat > packages/${MODULE_NAME}/CHANGELOG.md << 'EOF'
# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added
- Initial release of @org/tasks module
- TaskRepository port interface
- TasksService with business logic
- Express router with CRUD endpoints
- React Query hooks
- UI components (TaskCard, TaskList, TaskForm, TaskFilters)
- i18n support (es, en)
EOF
```

---

## 9. Checklist de Publicación

Antes de considerar el módulo listo para uso:

### 9.1 Checklist de Código

```
[ ] types/
    [ ] Todas las entidades definidas
    [ ] DTOs para create/update
    [ ] Schemas Zod completos
    [ ] Enums y constantes
    [ ] Filtros tipados
    [ ] Compila sin errores

[ ] api/
    [ ] Puertos definidos (repository, external)
    [ ] Servicio con lógica de negocio
    [ ] Errores de dominio específicos
    [ ] Rutas REST completas
    [ ] Validación con Zod
    [ ] Compila sin errores
    [ ] Tests con cobertura >= 80%

[ ] client/
    [ ] Cliente HTTP tipado
    [ ] Provider y Context
    [ ] Query keys factory
    [ ] Hooks para queries
    [ ] Hooks para mutations
    [ ] Invalidación de cache correcta
    [ ] Compila sin errores
    [ ] Tests con cobertura >= 70%

[ ] ui/
    [ ] Componentes principales
    [ ] Skeletons
    [ ] i18n (es, en mínimo)
    [ ] Usa tokens de ui-core
    [ ] Props className en todos los componentes
    [ ] Compila sin errores
    [ ] Tests con cobertura >= 60%
```

### 9.2 Checklist de Documentación

```
[ ] README.md con:
    [ ] Descripción
    [ ] Instalación
    [ ] Uso rápido
    [ ] API Reference
    [ ] Ejemplos

[ ] CHANGELOG.md inicializado

[ ] JSDoc en:
    [ ] Interfaces públicas
    [ ] Funciones exportadas
    [ ] Props de componentes
```

### 9.3 Checklist de Integración

```
[ ] Funciona en una app real
[ ] No tiene dependencias circulares
[ ] Respeta jerarquía de niveles
[ ] CI pasa (lint, typecheck, test, build)
```

### 9.4 Comando de Verificación Final

```bash
MODULE_NAME="tasks"

# Verificación completa
cd packages/${MODULE_NAME}

echo "=== Verificando types ==="
cd types && pnpm lint && pnpm typecheck && pnpm build && cd ..

echo "=== Verificando api ==="
cd api && pnpm lint && pnpm typecheck && pnpm test && pnpm build && cd ..

echo "=== Verificando client ==="
cd client && pnpm lint && pnpm typecheck && pnpm test && pnpm build && cd ..

echo "=== Verificando ui ==="
cd ui && pnpm lint && pnpm typecheck && pnpm test && pnpm build && cd ..

echo "=== ✅ Módulo ${MODULE_NAME} listo ==="
```

---

## 10. Troubleshooting

### Error: "Cannot find module '@org/{module}-types'"

**Causa:** Las dependencias workspace no están instaladas.

**Solución:**
```bash
cd packages/{module}/api  # o client/ui
pnpm install
```

### Error: "Type 'X' is not assignable to type 'Y'"

**Causa:** Versiones diferentes del paquete types en api y client.

**Solución:**
```bash
pnpm install
pnpm build --filter=@org/{module}-types
```

### Error: Circular dependency detected

**Causa:** Un paquete de nivel inferior depende de uno superior.

**Solución:** Revisar la jerarquía de niveles y mover código a un paquete compartido.

### Los hooks no invalidan el cache correctamente

**Causa:** Query keys inconsistentes.

**Solución:** Siempre usar el factory de keys (`taskKeys.list()`, etc.)

---

## 11. Siguiente Paso

Una vez el módulo está completo y verificado:

**→ [Procedimiento 3: Crear Aplicación para Cliente](./03-CREAR-APLICACION.md)**

---

**Documento creado para KameleonLabs**
