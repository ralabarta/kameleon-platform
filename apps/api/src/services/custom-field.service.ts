/**
 * Custom Field Service
 *
 * Manages dynamic custom field definitions and values
 * for extending work items and other entities.
 */

import { prisma, Prisma } from '@kameleon/db';
import { TRPCError } from '@trpc/server';

// ================================
// Types
// ================================

type FieldType = 'text' | 'number' | 'date' | 'select' | 'multiselect' | 'checkbox' | 'user' | 'url';

export interface CreateFieldDefinitionInput {
  tenantId: string;
  scope: string; // 'work_item', 'project', 'container', etc.
  typeId?: string; // Optional work item type filter
  key: string;
  label: string;
  fieldType: FieldType;
  isRequired?: boolean;
  options?: { value: string; label: string; color?: string }[];
  validation?: Record<string, unknown>;
  defaultValue?: unknown;
  orderIndex?: number;
}

export interface UpdateFieldDefinitionInput {
  definitionId: string;
  tenantId: string;
  label?: string;
  isRequired?: boolean;
  options?: { value: string; label: string; color?: string }[];
  validation?: Record<string, unknown>;
  defaultValue?: unknown;
  orderIndex?: number;
}

export interface SetFieldValueInput {
  tenantId: string;
  definitionId: string;
  entityType: string;
  entityId: string;
  value: unknown;
}

// ================================
// Service
// ================================

export const customFieldService = {
  // ================================
  // Field Definitions
  // ================================

  /**
   * Create a new field definition
   */
  async createDefinition(input: CreateFieldDefinitionInput) {
    // Check key uniqueness per tenant+scope
    const existing = await prisma.customFieldDefinition.findFirst({
      where: {
        tenantId: input.tenantId,
        scope: input.scope,
        key: input.key,
      },
    });

    if (existing) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: `Field "${input.key}" already exists in scope "${input.scope}"`,
      });
    }

    // Get max order index
    const maxOrder = await prisma.customFieldDefinition.aggregate({
      where: { tenantId: input.tenantId, scope: input.scope },
      _max: { orderIndex: true },
    });

    return prisma.customFieldDefinition.create({
      data: {
        tenantId: input.tenantId,
        scope: input.scope,
        typeId: input.typeId,
        key: input.key,
        label: input.label,
        fieldType: input.fieldType,
        isRequired: input.isRequired || false,
        options: (input.options ?? Prisma.JsonNull) as Prisma.InputJsonValue | typeof Prisma.JsonNull,
        validation: (input.validation ?? Prisma.JsonNull) as Prisma.InputJsonValue | typeof Prisma.JsonNull,
        defaultValue: (input.defaultValue ?? Prisma.JsonNull) as Prisma.InputJsonValue | typeof Prisma.JsonNull,
        orderIndex: input.orderIndex ?? (maxOrder._max.orderIndex || 0) + 1,
      },
    });
  },

  /**
   * Get field definition by ID
   */
  async getDefinitionById(definitionId: string, tenantId: string) {
    return prisma.customFieldDefinition.findFirst({
      where: { id: definitionId, tenantId },
    });
  },

  /**
   * List field definitions for a scope
   */
  async listDefinitions(tenantId: string, scope: string, typeId?: string) {
    return prisma.customFieldDefinition.findMany({
      where: {
        tenantId,
        scope,
        ...(typeId && { OR: [{ typeId: null }, { typeId }] }),
      },
      orderBy: { orderIndex: 'asc' },
    });
  },

  /**
   * Update field definition
   */
  async updateDefinition(input: UpdateFieldDefinitionInput) {
    const existing = await this.getDefinitionById(input.definitionId, input.tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Field definition not found',
      });
    }

    return prisma.customFieldDefinition.update({
      where: { id: input.definitionId },
      data: {
        label: input.label,
        isRequired: input.isRequired,
        options: input.options !== undefined ? ((input.options ?? Prisma.JsonNull) as Prisma.InputJsonValue | typeof Prisma.JsonNull) : undefined,
        validation: input.validation !== undefined ? ((input.validation ?? Prisma.JsonNull) as Prisma.InputJsonValue | typeof Prisma.JsonNull) : undefined,
        defaultValue: input.defaultValue !== undefined ? ((input.defaultValue ?? Prisma.JsonNull) as Prisma.InputJsonValue | typeof Prisma.JsonNull) : undefined,
        orderIndex: input.orderIndex,
      },
    });
  },

  /**
   * Delete field definition
   */
  async deleteDefinition(definitionId: string, tenantId: string): Promise<void> {
    const existing = await this.getDefinitionById(definitionId, tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Field definition not found',
      });
    }

    // Delete all values first (cascade should handle this, but being explicit)
    await prisma.customFieldValue.deleteMany({
      where: { definitionId },
    });

    await prisma.customFieldDefinition.delete({
      where: { id: definitionId },
    });
  },

  /**
   * Reorder field definitions
   */
  async reorderDefinitions(_tenantId: string, _scope: string, definitionIds: string[]): Promise<void> {
    const updates = definitionIds.map((id, index) =>
      prisma.customFieldDefinition.update({
        where: { id },
        data: { orderIndex: index },
      })
    );

    await prisma.$transaction(updates);
  },

  // ================================
  // Field Values
  // ================================

  /**
   * Set field value for an entity
   */
  async setValue(input: SetFieldValueInput) {
    // Verify definition exists
    const definition = await this.getDefinitionById(input.definitionId, input.tenantId);
    if (!definition) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Field definition not found',
      });
    }

    // Validate value based on field type
    this.validateValue(definition.fieldType, input.value, definition.isRequired);

    return prisma.customFieldValue.upsert({
      where: {
        definitionId_entityId: {
          definitionId: input.definitionId,
          entityId: input.entityId,
        },
      },
      create: {
        tenantId: input.tenantId,
        definitionId: input.definitionId,
        entityType: input.entityType,
        entityId: input.entityId,
        value: input.value as object,
      },
      update: {
        value: input.value as object,
      },
    });
  },

  /**
   * Get field value
   */
  async getValue(definitionId: string, entityId: string) {
    return prisma.customFieldValue.findUnique({
      where: {
        definitionId_entityId: { definitionId, entityId },
      },
    });
  },

  /**
   * Get all values for an entity
   */
  async getValuesForEntity(tenantId: string, entityType: string, entityId: string) {
    return prisma.customFieldValue.findMany({
      where: { tenantId, entityType, entityId },
      include: {
        definition: true,
      },
    });
  },

  /**
   * Delete field value
   */
  async deleteValue(definitionId: string, entityId: string): Promise<void> {
    await prisma.customFieldValue.delete({
      where: {
        definitionId_entityId: { definitionId, entityId },
      },
    }).catch(() => {}); // Ignore if not found
  },

  /**
   * Delete all values for an entity
   */
  async deleteValuesForEntity(tenantId: string, entityType: string, entityId: string): Promise<void> {
    await prisma.customFieldValue.deleteMany({
      where: { tenantId, entityType, entityId },
    });
  },

  // ================================
  // Helpers
  // ================================

  validateValue(fieldType: string, value: unknown, isRequired: boolean) {
    if (value === null || value === undefined || value === '') {
      if (isRequired) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This field is required',
        });
      }
      return;
    }

    switch (fieldType) {
      case 'number':
        if (typeof value !== 'number') {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Value must be a number',
          });
        }
        break;
      case 'checkbox':
        if (typeof value !== 'boolean') {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Value must be a boolean',
          });
        }
        break;
      case 'date':
        if (!(value instanceof Date) && typeof value !== 'string') {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Value must be a date',
          });
        }
        break;
      // text, select, multiselect, user, url - accept string values
    }
  },
};
