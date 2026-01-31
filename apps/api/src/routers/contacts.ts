/**
 * Contacts Router
 *
 * tRPC procedures for managing contacts (CRUD, tags, addresses, notes).
 * Inspired by Odoo's res.partner model.
 */

import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, tenantProcedure, permissionProcedure } from '../trpc';
import { contactService } from '../services/contact.service';
import { AuditContext } from '../helpers/audit.helper';
import { Context } from '../trpc';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';

function getAuditContext(ctx: Context): AuditContext {
  if (!ctx.tenant) {
    throw new Error('Missing tenant context for audit');
  }
  return {
    tenantId: ctx.tenant.tenantId,
    userId: ctx.auth?.user?.id || null,
    requestId: ctx.requestId,
    ipAddress: ctx.request.ip,
    userAgent: ctx.request.userAgent,
  };
}

// ================================
// Zod Schemas
// ================================

const ContactTypeEnum = z.enum(['individual', 'company']);

const CreateContactSchema = z.object({
  name: z.string().min(1).max(255),
  displayName: z.string().max(255).optional(),
  type: ContactTypeEnum.optional().default('individual'),
  parentId: z.string().uuid().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().max(50).optional(),
  mobile: z.string().max(50).optional(),
  website: z.string().url().max(500).optional().or(z.literal('')),
  street: z.string().max(255).optional(),
  street2: z.string().max(255).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  zip: z.string().max(20).optional(),
  country: z.string().max(100).optional(),
  taxId: z.string().max(50).optional(),
  jobTitle: z.string().max(100).optional(),
  department: z.string().max(100).optional(),
  internalNote: z.string().optional(),
  avatarUrl: z.string().url().max(500).optional(),
});

const UpdateContactSchema = z.object({
  contactId: z.string().uuid(),
  name: z.string().min(1).max(255).optional(),
  displayName: z.string().max(255).optional(),
  type: ContactTypeEnum.optional(),
  parentId: z.string().uuid().nullable().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().max(50).optional(),
  mobile: z.string().max(50).optional(),
  website: z.string().url().max(500).optional().or(z.literal('')),
  street: z.string().max(255).optional(),
  street2: z.string().max(255).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  zip: z.string().max(20).optional(),
  country: z.string().max(100).optional(),
  taxId: z.string().max(50).optional(),
  jobTitle: z.string().max(100).optional(),
  department: z.string().max(100).optional(),
  internalNote: z.string().optional(),
  avatarUrl: z.string().url().max(500).optional(),
  isActive: z.boolean().optional(),
});

const ListContactsSchema = z.object({
  type: ContactTypeEnum.optional(),
  isActive: z.boolean().optional(),
  tagIds: z.array(z.string().uuid()).optional(),
  parentId: z.string().uuid().nullable().optional(),
  search: z.string().optional(),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0),
});

const CreateTagSchema = z.object({
  name: z.string().min(1).max(50),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

const UpdateTagSchema = z.object({
  tagId: z.string().uuid(),
  name: z.string().min(1).max(50),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

const AddressSchema = z.object({
  contactId: z.string().uuid(),
  type: z.enum(['invoice', 'delivery', 'other']),
  label: z.string().max(100).optional(),
  street: z.string().max(255).optional(),
  street2: z.string().max(255).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  zip: z.string().max(20).optional(),
  country: z.string().max(100).optional(),
  isDefault: z.boolean().optional(),
});

const NoteSchema = z.object({
  contactId: z.string().uuid(),
  content: z.string().min(1),
  isPinned: z.boolean().optional(),
});

// ================================
// Contacts Router
// ================================

export const contactsRouter = router({
  // --------------------------------
  // Contact CRUD
  // --------------------------------

  /**
   * Create a new contact
   */
  create: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_CREATE)
    .input(CreateContactSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const contact = await contactService.create(
          {
            tenantId: ctx.tenant.tenantId,
            ...input,
            email: input.email || undefined,
            website: input.website || undefined,
            createdById: ctx.auth?.user?.id,
          },
          getAuditContext(ctx)
        );
        return contact;
      } catch (error: any) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: error.message || 'Failed to create contact',
        });
      }
    }),

  /**
   * Update an existing contact
   */
  update: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_EDIT)
    .input(UpdateContactSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const contact = await contactService.update(
          {
            tenantId: ctx.tenant.tenantId,
            ...input,
            email: input.email || undefined,
            website: input.website || undefined,
          },
          getAuditContext(ctx)
        );
        return contact;
      } catch (error: any) {
        if (error.message === 'Contact not found') {
          throw new TRPCError({ code: 'NOT_FOUND', message: error.message });
        }
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: error.message || 'Failed to update contact',
        });
      }
    }),

  /**
   * Archive (soft delete) a contact
   */
  archive: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_EDIT)
    .input(z.object({ contactId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      try {
        return await contactService.archive(
          input.contactId,
          ctx.tenant.tenantId,
          getAuditContext(ctx)
        );
      } catch (error: any) {
        if (error.message === 'Contact not found') {
          throw new TRPCError({ code: 'NOT_FOUND', message: error.message });
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error.message || 'Failed to archive contact',
        });
      }
    }),

  /**
   * Restore an archived contact
   */
  restore: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_EDIT)
    .input(z.object({ contactId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      try {
        return await contactService.restore(
          input.contactId,
          ctx.tenant.tenantId,
          getAuditContext(ctx)
        );
      } catch (error: any) {
        if (error.message === 'Contact not found') {
          throw new TRPCError({ code: 'NOT_FOUND', message: error.message });
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error.message || 'Failed to restore contact',
        });
      }
    }),

  /**
   * Permanently delete a contact
   */
  delete: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_DELETE)
    .input(z.object({ contactId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      try {
        await contactService.delete(
          input.contactId,
          ctx.tenant.tenantId,
          getAuditContext(ctx)
        );
        return { success: true };
      } catch (error: any) {
        if (error.message === 'Contact not found') {
          throw new TRPCError({ code: 'NOT_FOUND', message: error.message });
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error.message || 'Failed to delete contact',
        });
      }
    }),

  /**
   * Get a contact by ID
   */
  getById: tenantProcedure
    .input(z.object({ contactId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const contact = await contactService.getById(
        input.contactId,
        ctx.tenant.tenantId
      );
      if (!contact) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Contact not found' });
      }
      return contact;
    }),

  /**
   * List contacts with filters and pagination
   */
  list: tenantProcedure
    .input(ListContactsSchema)
    .query(async ({ ctx, input }) => {
      return await contactService.list({
        tenantId: ctx.tenant.tenantId,
        ...input,
        parentId: input.parentId === null ? null : input.parentId,
      });
    }),

  // --------------------------------
  // Tag Management
  // --------------------------------

  tags: router({
    /**
     * List all tags for the tenant
     */
    list: tenantProcedure.query(async ({ ctx }) => {
      return await contactService.listTags(ctx.tenant.tenantId);
    }),

    /**
     * Create a new tag
     */
    create: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_TAG_MANAGE)
      .input(CreateTagSchema)
      .mutation(async ({ ctx, input }) => {
        try {
          return await contactService.createTag({
            tenantId: ctx.tenant.tenantId,
            name: input.name,
            color: input.color,
          });
        } catch (error: any) {
          if (error.code === 'P2002') {
            throw new TRPCError({
              code: 'CONFLICT',
              message: 'Tag with this name already exists',
            });
          }
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error.message || 'Failed to create tag',
          });
        }
      }),

    /**
     * Update a tag
     */
    update: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_TAG_MANAGE)
      .input(UpdateTagSchema)
      .mutation(async ({ ctx, input }) => {
        try {
          return await contactService.updateTag(
            input.tagId,
            ctx.tenant.tenantId,
            input.name,
            input.color
          );
        } catch (error: any) {
          if (error.message === 'Tag not found') {
            throw new TRPCError({ code: 'NOT_FOUND', message: error.message });
          }
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error.message || 'Failed to update tag',
          });
        }
      }),

    /**
     * Delete a tag
     */
    delete: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_TAG_MANAGE)
      .input(z.object({ tagId: z.string().uuid() }))
      .mutation(async ({ ctx, input }) => {
        try {
          await contactService.deleteTag(input.tagId, ctx.tenant.tenantId);
          return { success: true };
        } catch (error: any) {
          if (error.message === 'Tag not found') {
            throw new TRPCError({ code: 'NOT_FOUND', message: error.message });
          }
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error.message || 'Failed to delete tag',
          });
        }
      }),

    /**
     * Assign a tag to a contact
     */
    assign: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_EDIT)
      .input(z.object({ contactId: z.string().uuid(), tagId: z.string().uuid() }))
      .mutation(async ({ ctx, input }) => {
        try {
          await contactService.assignTag(
            input.contactId,
            input.tagId,
            ctx.tenant.tenantId
          );
          return { success: true };
        } catch (error: any) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: error.message || 'Failed to assign tag',
          });
        }
      }),

    /**
     * Remove a tag from a contact
     */
    remove: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_EDIT)
      .input(z.object({ contactId: z.string().uuid(), tagId: z.string().uuid() }))
      .mutation(async ({ ctx, input }) => {
        try {
          await contactService.removeTag(
            input.contactId,
            input.tagId,
            ctx.tenant.tenantId
          );
          return { success: true };
        } catch (error: any) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: error.message || 'Failed to remove tag',
          });
        }
      }),
  }),

  // --------------------------------
  // Address Management
  // --------------------------------

  addresses: router({
    /**
     * Add an address to a contact
     */
    add: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_EDIT)
      .input(AddressSchema)
      .mutation(async ({ ctx, input }) => {
        try {
          return await contactService.addAddress(input, ctx.tenant.tenantId);
        } catch (error: any) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: error.message || 'Failed to add address',
          });
        }
      }),

    /**
     * Update an address
     */
    update: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_EDIT)
      .input(
        z.object({
          addressId: z.string().uuid(),
          contactId: z.string().uuid(),
          type: z.enum(['invoice', 'delivery', 'other']).optional(),
          label: z.string().max(100).optional(),
          street: z.string().max(255).optional(),
          street2: z.string().max(255).optional(),
          city: z.string().max(100).optional(),
          state: z.string().max(100).optional(),
          zip: z.string().max(20).optional(),
          country: z.string().max(100).optional(),
          isDefault: z.boolean().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { addressId, contactId, ...data } = input;
        try {
          return await contactService.updateAddress(
            addressId,
            contactId,
            ctx.tenant.tenantId,
            data
          );
        } catch (error: any) {
          if (error.message.includes('not found')) {
            throw new TRPCError({ code: 'NOT_FOUND', message: error.message });
          }
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: error.message || 'Failed to update address',
          });
        }
      }),

    /**
     * Delete an address
     */
    delete: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_EDIT)
      .input(z.object({ addressId: z.string().uuid(), contactId: z.string().uuid() }))
      .mutation(async ({ ctx, input }) => {
        try {
          await contactService.deleteAddress(
            input.addressId,
            input.contactId,
            ctx.tenant.tenantId
          );
          return { success: true };
        } catch (error: any) {
          if (error.message.includes('not found')) {
            throw new TRPCError({ code: 'NOT_FOUND', message: error.message });
          }
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error.message || 'Failed to delete address',
          });
        }
      }),
  }),

  // --------------------------------
  // Note Management
  // --------------------------------

  notes: router({
    /**
     * List notes for a contact
     */
    list: tenantProcedure
      .input(z.object({ contactId: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        try {
          return await contactService.listNotes(input.contactId, ctx.tenant.tenantId);
        } catch (error: any) {
          if (error.message === 'Contact not found') {
            throw new TRPCError({ code: 'NOT_FOUND', message: error.message });
          }
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error.message || 'Failed to list notes',
          });
        }
      }),

    /**
     * Add a note to a contact
     */
    add: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_EDIT)
      .input(NoteSchema)
      .mutation(async ({ ctx, input }) => {
        try {
          return await contactService.addNote(
            {
              contactId: input.contactId,
              authorId: ctx.auth?.user?.id,
              content: input.content,
              isPinned: input.isPinned,
            },
            ctx.tenant.tenantId
          );
        } catch (error: any) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: error.message || 'Failed to add note',
          });
        }
      }),

    /**
     * Update a note
     */
    update: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_EDIT)
      .input(
        z.object({
          noteId: z.string().uuid(),
          contactId: z.string().uuid(),
          content: z.string().min(1).optional(),
          isPinned: z.boolean().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { noteId, contactId, ...data } = input;
        try {
          return await contactService.updateNote(
            noteId,
            contactId,
            ctx.tenant.tenantId,
            data
          );
        } catch (error: any) {
          if (error.message.includes('not found')) {
            throw new TRPCError({ code: 'NOT_FOUND', message: error.message });
          }
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: error.message || 'Failed to update note',
          });
        }
      }),

    /**
     * Delete a note
     */
    delete: permissionProcedure(PLATFORM_PERMISSIONS.CONTACT_EDIT)
      .input(z.object({ noteId: z.string().uuid(), contactId: z.string().uuid() }))
      .mutation(async ({ ctx, input }) => {
        try {
          await contactService.deleteNote(
            input.noteId,
            input.contactId,
            ctx.tenant.tenantId
          );
          return { success: true };
        } catch (error: any) {
          if (error.message.includes('not found')) {
            throw new TRPCError({ code: 'NOT_FOUND', message: error.message });
          }
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error.message || 'Failed to delete note',
          });
        }
      }),
  }),
});
