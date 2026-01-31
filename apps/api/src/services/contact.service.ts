/**
 * Contact Service
 *
 * Business logic for Contact management operations.
 * Handles CRUD, tags, addresses, notes, and search within tenant scope.
 * Inspired by Odoo's res.partner model.
 */

import { prisma } from '@kameleon/db';
import type {
  Contact,
  ContactTag,
  ContactAddress,
  ContactNote,
  ContactTagAssignment,
  Prisma,
} from '@kameleon/db';
import { AuditContext, audit } from '../helpers/audit.helper';

// ================================
// Types
// ================================

export type ContactWithRelations = Contact & {
  parent?: Contact | null;
  children?: Contact[];
  tags?: (ContactTagAssignment & { tag: ContactTag })[];
  addresses?: ContactAddress[];
  notes?: ContactNote[];
};

export interface CreateContactInput {
  tenantId: string;
  name: string;
  displayName?: string;
  type?: 'individual' | 'company';
  parentId?: string;
  email?: string;
  phone?: string;
  mobile?: string;
  website?: string;
  street?: string;
  street2?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  taxId?: string;
  jobTitle?: string;
  department?: string;
  internalNote?: string;
  avatarUrl?: string;
  createdById?: string;
}

export interface UpdateContactInput {
  contactId: string;
  tenantId: string;
  name?: string;
  displayName?: string;
  type?: 'individual' | 'company';
  parentId?: string | null;
  email?: string;
  phone?: string;
  mobile?: string;
  website?: string;
  street?: string;
  street2?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  taxId?: string;
  jobTitle?: string;
  department?: string;
  internalNote?: string;
  avatarUrl?: string;
  isActive?: boolean;
}

export interface ListContactsInput {
  tenantId: string;
  type?: 'individual' | 'company';
  isActive?: boolean;
  tagIds?: string[];
  parentId?: string | null;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface CreateContactTagInput {
  tenantId: string;
  name: string;
  color?: string;
}

export interface CreateContactAddressInput {
  contactId: string;
  type: string;
  label?: string;
  street?: string;
  street2?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  isDefault?: boolean;
}

export interface CreateContactNoteInput {
  contactId: string;
  authorId?: string;
  content: string;
  isPinned?: boolean;
}

// ================================
// Audit Helpers
// ================================

const auditContact = {
  async created(ctx: AuditContext, contact: Contact): Promise<void> {
    await audit(ctx, 'contact.created', 'contact', contact.id, null, {
      name: contact.name,
      email: contact.email,
      type: contact.type,
    });
  },

  async updated(ctx: AuditContext, contactId: string, before: any, after: any): Promise<void> {
    await audit(ctx, 'contact.updated', 'contact', contactId, before, after);
  },

  async deleted(ctx: AuditContext, contact: Contact): Promise<void> {
    await audit(ctx, 'contact.deleted', 'contact', contact.id, {
      name: contact.name,
      email: contact.email,
    }, null);
  },

  async archived(ctx: AuditContext, contactId: string): Promise<void> {
    await audit(ctx, 'contact.archived', 'contact', contactId, { isActive: true }, { isActive: false });
  },

  async restored(ctx: AuditContext, contactId: string): Promise<void> {
    await audit(ctx, 'contact.restored', 'contact', contactId, { isActive: false }, { isActive: true });
  },
};

// ================================
// Contact Service
// ================================

export const contactService = {
  // --------------------------------
  // Contact CRUD
  // --------------------------------

  /**
   * Create a new contact
   */
  async create(input: CreateContactInput, auditCtx?: AuditContext): Promise<Contact> {
    // Validate parent belongs to same tenant if provided
    if (input.parentId) {
      const parent = await prisma.contact.findFirst({
        where: { id: input.parentId, tenantId: input.tenantId },
      });
      if (!parent) {
        throw new Error('Parent contact not found or belongs to different tenant');
      }
      if (parent.type !== 'company') {
        throw new Error('Parent contact must be a company');
      }
    }

    const contact = await prisma.contact.create({
      data: {
        tenantId: input.tenantId,
        name: input.name,
        displayName: input.displayName,
        type: input.type || 'individual',
        parentId: input.parentId,
        email: input.email,
        phone: input.phone,
        mobile: input.mobile,
        website: input.website,
        street: input.street,
        street2: input.street2,
        city: input.city,
        state: input.state,
        zip: input.zip,
        country: input.country,
        taxId: input.taxId,
        jobTitle: input.jobTitle,
        department: input.department,
        internalNote: input.internalNote,
        avatarUrl: input.avatarUrl,
        createdById: input.createdById,
      },
    });

    if (auditCtx) {
      await auditContact.created(auditCtx, contact);
    }

    return contact;
  },

  /**
   * Update an existing contact
   */
  async update(input: UpdateContactInput, auditCtx?: AuditContext): Promise<Contact> {
    // Verify contact exists and belongs to tenant
    const existing = await prisma.contact.findFirst({
      where: { id: input.contactId, tenantId: input.tenantId },
    });

    if (!existing) {
      throw new Error('Contact not found');
    }

    // Validate parent if changing
    if (input.parentId !== undefined && input.parentId !== null) {
      const parent = await prisma.contact.findFirst({
        where: { id: input.parentId, tenantId: input.tenantId },
      });
      if (!parent) {
        throw new Error('Parent contact not found or belongs to different tenant');
      }
      if (parent.type !== 'company') {
        throw new Error('Parent contact must be a company');
      }
      // Prevent circular reference
      if (input.parentId === input.contactId) {
        throw new Error('Contact cannot be its own parent');
      }
    }

    const updated = await prisma.contact.update({
      where: { id: input.contactId },
      data: {
        name: input.name,
        displayName: input.displayName,
        type: input.type,
        parentId: input.parentId,
        email: input.email,
        phone: input.phone,
        mobile: input.mobile,
        website: input.website,
        street: input.street,
        street2: input.street2,
        city: input.city,
        state: input.state,
        zip: input.zip,
        country: input.country,
        taxId: input.taxId,
        jobTitle: input.jobTitle,
        department: input.department,
        internalNote: input.internalNote,
        avatarUrl: input.avatarUrl,
        isActive: input.isActive,
      },
    });

    if (auditCtx) {
      await auditContact.updated(auditCtx, input.contactId, existing, updated);
    }

    return updated;
  },

  /**
   * Soft delete (archive) a contact
   */
  async archive(contactId: string, tenantId: string, auditCtx?: AuditContext): Promise<Contact> {
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, tenantId },
    });

    if (!contact) {
      throw new Error('Contact not found');
    }

    const updated = await prisma.contact.update({
      where: { id: contactId },
      data: { isActive: false },
    });

    if (auditCtx) {
      await auditContact.archived(auditCtx, contactId);
    }

    return updated;
  },

  /**
   * Restore an archived contact
   */
  async restore(contactId: string, tenantId: string, auditCtx?: AuditContext): Promise<Contact> {
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, tenantId },
    });

    if (!contact) {
      throw new Error('Contact not found');
    }

    const updated = await prisma.contact.update({
      where: { id: contactId },
      data: { isActive: true },
    });

    if (auditCtx) {
      await auditContact.restored(auditCtx, contactId);
    }

    return updated;
  },

  /**
   * Permanently delete a contact
   */
  async delete(contactId: string, tenantId: string, auditCtx?: AuditContext): Promise<void> {
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, tenantId },
    });

    if (!contact) {
      throw new Error('Contact not found');
    }

    await prisma.contact.delete({
      where: { id: contactId },
    });

    if (auditCtx) {
      await auditContact.deleted(auditCtx, contact);
    }
  },

  /**
   * Get a contact by ID with relations
   */
  async getById(contactId: string, tenantId: string): Promise<ContactWithRelations | null> {
    return prisma.contact.findFirst({
      where: { id: contactId, tenantId },
      include: {
        parent: true,
        children: {
          where: { isActive: true },
          orderBy: { name: 'asc' },
        },
        tags: {
          include: { tag: true },
        },
        addresses: {
          orderBy: [{ isDefault: 'desc' }, { type: 'asc' }],
        },
        notes: {
          orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
          take: 10,
        },
      },
    });
  },

  /**
   * List contacts with filters and pagination
   */
  async list(input: ListContactsInput): Promise<{ contacts: ContactWithRelations[]; total: number }> {
    const where: Prisma.ContactWhereInput = {
      tenantId: input.tenantId,
    };

    if (input.type) {
      where.type = input.type;
    }

    if (input.isActive !== undefined) {
      where.isActive = input.isActive;
    }

    if (input.parentId !== undefined) {
      where.parentId = input.parentId;
    }

    if (input.tagIds && input.tagIds.length > 0) {
      where.tags = {
        some: {
          tagId: { in: input.tagIds },
        },
      };
    }

    if (input.search) {
      where.OR = [
        { name: { contains: input.search, mode: 'insensitive' } },
        { email: { contains: input.search, mode: 'insensitive' } },
        { phone: { contains: input.search, mode: 'insensitive' } },
        { city: { contains: input.search, mode: 'insensitive' } },
      ];
    }

    const [contacts, total] = await Promise.all([
      prisma.contact.findMany({
        where,
        include: {
          parent: true,
          tags: {
            include: { tag: true },
          },
        },
        orderBy: { name: 'asc' },
        take: input.limit || 50,
        skip: input.offset || 0,
      }),
      prisma.contact.count({ where }),
    ]);

    return { contacts, total };
  },

  // --------------------------------
  // Tag Management
  // --------------------------------

  /**
   * List all tags for a tenant
   */
  async listTags(tenantId: string): Promise<(ContactTag & { _count: { contacts: number } })[]> {
    return prisma.contactTag.findMany({
      where: { tenantId },
      include: {
        _count: {
          select: { contacts: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  },

  /**
   * Create a new tag
   */
  async createTag(input: CreateContactTagInput): Promise<ContactTag> {
    return prisma.contactTag.create({
      data: {
        tenantId: input.tenantId,
        name: input.name,
        color: input.color,
      },
    });
  },

  /**
   * Update a tag
   */
  async updateTag(tagId: string, tenantId: string, name: string, color?: string): Promise<ContactTag> {
    const tag = await prisma.contactTag.findFirst({
      where: { id: tagId, tenantId },
    });

    if (!tag) {
      throw new Error('Tag not found');
    }

    return prisma.contactTag.update({
      where: { id: tagId },
      data: { name, color },
    });
  },

  /**
   * Delete a tag
   */
  async deleteTag(tagId: string, tenantId: string): Promise<void> {
    const tag = await prisma.contactTag.findFirst({
      where: { id: tagId, tenantId },
    });

    if (!tag) {
      throw new Error('Tag not found');
    }

    await prisma.contactTag.delete({
      where: { id: tagId },
    });
  },

  /**
   * Assign a tag to a contact
   */
  async assignTag(contactId: string, tagId: string, tenantId: string): Promise<void> {
    // Verify contact belongs to tenant
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, tenantId },
    });
    if (!contact) {
      throw new Error('Contact not found');
    }

    // Verify tag belongs to tenant
    const tag = await prisma.contactTag.findFirst({
      where: { id: tagId, tenantId },
    });
    if (!tag) {
      throw new Error('Tag not found');
    }

    await prisma.contactTagAssignment.upsert({
      where: {
        contactId_tagId: { contactId, tagId },
      },
      create: { contactId, tagId },
      update: {},
    });
  },

  /**
   * Remove a tag from a contact
   */
  async removeTag(contactId: string, tagId: string, tenantId: string): Promise<void> {
    // Verify contact belongs to tenant
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, tenantId },
    });
    if (!contact) {
      throw new Error('Contact not found');
    }

    await prisma.contactTagAssignment.deleteMany({
      where: { contactId, tagId },
    });
  },

  // --------------------------------
  // Address Management
  // --------------------------------

  /**
   * Add an address to a contact
   */
  async addAddress(input: CreateContactAddressInput, tenantId: string): Promise<ContactAddress> {
    // Verify contact belongs to tenant
    const contact = await prisma.contact.findFirst({
      where: { id: input.contactId, tenantId },
    });
    if (!contact) {
      throw new Error('Contact not found');
    }

    // If this is default, unset other defaults
    if (input.isDefault) {
      await prisma.contactAddress.updateMany({
        where: { contactId: input.contactId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return prisma.contactAddress.create({
      data: {
        contactId: input.contactId,
        type: input.type,
        label: input.label,
        street: input.street,
        street2: input.street2,
        city: input.city,
        state: input.state,
        zip: input.zip,
        country: input.country,
        isDefault: input.isDefault || false,
      },
    });
  },

  /**
   * Update an address
   */
  async updateAddress(
    addressId: string,
    contactId: string,
    tenantId: string,
    data: Partial<Omit<CreateContactAddressInput, 'contactId'>>
  ): Promise<ContactAddress> {
    // Verify contact belongs to tenant
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, tenantId },
    });
    if (!contact) {
      throw new Error('Contact not found');
    }

    // Verify address belongs to contact
    const address = await prisma.contactAddress.findFirst({
      where: { id: addressId, contactId },
    });
    if (!address) {
      throw new Error('Address not found');
    }

    // If setting as default, unset others
    if (data.isDefault) {
      await prisma.contactAddress.updateMany({
        where: { contactId, isDefault: true, id: { not: addressId } },
        data: { isDefault: false },
      });
    }

    return prisma.contactAddress.update({
      where: { id: addressId },
      data,
    });
  },

  /**
   * Delete an address
   */
  async deleteAddress(addressId: string, contactId: string, tenantId: string): Promise<void> {
    // Verify contact belongs to tenant
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, tenantId },
    });
    if (!contact) {
      throw new Error('Contact not found');
    }

    await prisma.contactAddress.delete({
      where: { id: addressId },
    });
  },

  // --------------------------------
  // Note Management
  // --------------------------------

  /**
   * List notes for a contact
   */
  async listNotes(contactId: string, tenantId: string): Promise<ContactNote[]> {
    // Verify contact belongs to tenant
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, tenantId },
    });
    if (!contact) {
      throw new Error('Contact not found');
    }

    return prisma.contactNote.findMany({
      where: { contactId },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
    });
  },

  /**
   * Add a note to a contact
   */
  async addNote(input: CreateContactNoteInput, tenantId: string): Promise<ContactNote> {
    // Verify contact belongs to tenant
    const contact = await prisma.contact.findFirst({
      where: { id: input.contactId, tenantId },
    });
    if (!contact) {
      throw new Error('Contact not found');
    }

    return prisma.contactNote.create({
      data: {
        contactId: input.contactId,
        authorId: input.authorId,
        content: input.content,
        isPinned: input.isPinned || false,
      },
    });
  },

  /**
   * Update a note
   */
  async updateNote(
    noteId: string,
    contactId: string,
    tenantId: string,
    data: { content?: string; isPinned?: boolean }
  ): Promise<ContactNote> {
    // Verify contact belongs to tenant
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, tenantId },
    });
    if (!contact) {
      throw new Error('Contact not found');
    }

    const note = await prisma.contactNote.findFirst({
      where: { id: noteId, contactId },
    });
    if (!note) {
      throw new Error('Note not found');
    }

    return prisma.contactNote.update({
      where: { id: noteId },
      data,
    });
  },

  /**
   * Delete a note
   */
  async deleteNote(noteId: string, contactId: string, tenantId: string): Promise<void> {
    // Verify contact belongs to tenant
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, tenantId },
    });
    if (!contact) {
      throw new Error('Contact not found');
    }

    await prisma.contactNote.delete({
      where: { id: noteId },
    });
  },
};
