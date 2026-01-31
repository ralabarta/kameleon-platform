/**
 * Master Data Router
 *
 * tRPC procedures for managing platform-wide master data.
 * Requires SuperAdmin privileges.
 */

import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, superAdminProcedure, publicProcedure } from '../trpc';
import { masterdataService } from '../services/masterdata.service';

// ================================
// Zod Schemas
// ================================

const CurrencySchema = z.object({
  code: z.string().min(3).max(3),
  name: z.string().min(1).max(100),
  symbol: z.string().min(1).max(10),
  symbolBefore: z.boolean().optional(),
  decimalPlaces: z.number().min(0).max(6).optional(),
  rounding: z.number().positive().optional(),
  isActive: z.boolean().optional(),
});

const CountrySchema = z.object({
  code: z.string().min(2).max(2),
  code3: z.string().min(3).max(3).optional(),
  name: z.string().min(1).max(100),
  phoneCode: z.string().max(10).optional(),
  currencyId: z.string().uuid().optional(),
  addressFormat: z.string().optional(),
  vatLabel: z.string().max(50).optional(),
  isActive: z.boolean().optional(),
});

const CountryStateSchema = z.object({
  countryId: z.string().uuid(),
  code: z.string().min(1).max(10),
  name: z.string().min(1).max(100),
  isActive: z.boolean().optional(),
});

// ================================
// Router
// ================================

export const masterdataRouter = router({
  // ================================
  // PUBLIC ENDPOINTS (for selects/dropdowns)
  // ================================

  listActiveCurrencies: publicProcedure.query(async ({ ctx }) => {
    const currencies = await ctx.prisma.currency.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
      select: {
        id: true,
        code: true,
        name: true,
        symbol: true,
      },
    });
    return currencies;
  }),

  // ================================
  // CURRENCIES
  // ================================

  listCurrencies: superAdminProcedure
    .input(
      z
        .object({
          page: z.number().min(1).optional(),
          pageSize: z.number().min(1).max(100).optional(),
          search: z.string().optional(),
          includeInactive: z.boolean().optional(),
          sortBy: z.enum(['code', 'name', 'createdAt']).optional(),
          sortOrder: z.enum(['asc', 'desc']).optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      return masterdataService.listCurrencies(input);
    }),

  getCurrency: superAdminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input }) => {
      const currency = await masterdataService.getCurrencyById(input.id);
      if (!currency) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Currency not found' });
      }
      return currency;
    }),

  createCurrency: superAdminProcedure.input(CurrencySchema).mutation(async ({ input }) => {
    try {
      return await masterdataService.createCurrency(input);
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new TRPCError({ code: 'CONFLICT', message: 'Currency code already exists' });
      }
      throw new TRPCError({ code: 'BAD_REQUEST', message: error.message });
    }
  }),

  updateCurrency: superAdminProcedure
    .input(z.object({ id: z.string().uuid() }).merge(CurrencySchema.partial()))
    .mutation(async ({ input }) => {
      try {
        return await masterdataService.updateCurrency(input);
      } catch (error: any) {
        if (error.code === 'P2025') {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Currency not found' });
        }
        throw new TRPCError({ code: 'BAD_REQUEST', message: error.message });
      }
    }),

  deleteCurrency: superAdminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input }) => {
      try {
        await masterdataService.deleteCurrency(input.id);
        return { success: true };
      } catch (error: any) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: error.message });
      }
    }),

  // ================================
  // COUNTRIES
  // ================================

  listCountries: superAdminProcedure
    .input(
      z
        .object({
          page: z.number().min(1).optional(),
          pageSize: z.number().min(1).max(100).optional(),
          search: z.string().optional(),
          includeInactive: z.boolean().optional(),
          sortBy: z.enum(['code', 'name', 'createdAt']).optional(),
          sortOrder: z.enum(['asc', 'desc']).optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      return masterdataService.listCountries(input);
    }),

  getCountry: superAdminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input }) => {
      const country = await masterdataService.getCountryById(input.id);
      if (!country) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Country not found' });
      }
      return country;
    }),

  createCountry: superAdminProcedure.input(CountrySchema).mutation(async ({ input }) => {
    try {
      return await masterdataService.createCountry(input);
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new TRPCError({ code: 'CONFLICT', message: 'Country code already exists' });
      }
      throw new TRPCError({ code: 'BAD_REQUEST', message: error.message });
    }
  }),

  updateCountry: superAdminProcedure
    .input(z.object({ id: z.string().uuid() }).merge(CountrySchema.partial()))
    .mutation(async ({ input }) => {
      try {
        return await masterdataService.updateCountry(input);
      } catch (error: any) {
        if (error.code === 'P2025') {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Country not found' });
        }
        throw new TRPCError({ code: 'BAD_REQUEST', message: error.message });
      }
    }),

  deleteCountry: superAdminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input }) => {
      try {
        await masterdataService.deleteCountry(input.id);
        return { success: true };
      } catch (error: any) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: error.message });
      }
    }),

  // ================================
  // COUNTRY STATES
  // ================================

  listCountryStates: superAdminProcedure
    .input(
      z.object({
        countryId: z.string().uuid(),
        includeInactive: z.boolean().optional(),
      })
    )
    .query(async ({ input }) => {
      return masterdataService.listCountryStates(input.countryId, {
        includeInactive: input.includeInactive,
      });
    }),

  createCountryState: superAdminProcedure.input(CountryStateSchema).mutation(async ({ input }) => {
    try {
      return await masterdataService.createCountryState(input);
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'State code already exists for this country',
        });
      }
      throw new TRPCError({ code: 'BAD_REQUEST', message: error.message });
    }
  }),

  updateCountryState: superAdminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        code: z.string().min(1).max(10).optional(),
        name: z.string().min(1).max(100).optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        return await masterdataService.updateCountryState(input);
      } catch (error: any) {
        if (error.code === 'P2025') {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'State not found' });
        }
        throw new TRPCError({ code: 'BAD_REQUEST', message: error.message });
      }
    }),

  deleteCountryState: superAdminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input }) => {
      try {
        await masterdataService.deleteCountryState(input.id);
        return { success: true };
      } catch (error: any) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: error.message });
      }
    }),

  // ================================
  // SEED DATA
  // ================================

  seedCurrencies: superAdminProcedure.mutation(async () => {
    return masterdataService.seedCurrencies();
  }),

  seedCountries: superAdminProcedure.mutation(async () => {
    return masterdataService.seedCountries();
  }),

  seedAll: superAdminProcedure.mutation(async () => {
    const currencies = await masterdataService.seedCurrencies();
    const countries = await masterdataService.seedCountries();
    return { currencies: currencies.seeded, countries: countries.seeded };
  }),

  // ================================
  // CROSS-TENANT CONTACTS (SuperAdmin)
  // ================================

  listTenantContacts: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        page: z.number().min(1).optional(),
        pageSize: z.number().min(1).max(100).optional(),
        search: z.string().optional(),
        type: z.enum(['individual', 'company']).optional(),
        includeInactive: z.boolean().optional(),
      })
    )
    .query(async ({ input }) => {
      const page = input.page ?? 1;
      const pageSize = input.pageSize ?? 10;
      const skip = (page - 1) * pageSize;

      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const where: Record<string, unknown> = {
          tenantId: input.tenantId,
          ...(input.includeInactive ? {} : { isActive: true }),
          ...(input.type && { type: input.type }),
          ...(input.search && {
            OR: [
              { name: { contains: input.search, mode: 'insensitive' } },
              { email: { contains: input.search, mode: 'insensitive' } },
              { phone: { contains: input.search, mode: 'insensitive' } },
              { city: { contains: input.search, mode: 'insensitive' } },
            ],
          }),
        };

        const [contacts, total] = await Promise.all([
          prisma.contact.findMany({
            where,
            orderBy: { name: 'asc' },
            skip,
            take: pageSize,
            include: {
              parent: { select: { id: true, name: true } },
              _count: { select: { children: true, addresses: true, notes: true } },
            },
          }),
          prisma.contact.count({ where }),
        ]);

        return {
          data: contacts,
          total,
          page,
          pageSize,
          totalPages: Math.ceil(total / pageSize),
        };
      } finally {
        disableTenantBypass();
      }
    }),

  getTenantContact: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        contactId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const contact = await prisma.contact.findFirst({
          where: { id: input.contactId, tenantId: input.tenantId },
          include: {
            parent: { select: { id: true, name: true, type: true } },
            children: { select: { id: true, name: true, type: true, email: true } },
            addresses: { orderBy: { isDefault: 'desc' } },
            notes: { orderBy: { createdAt: 'desc' }, take: 10 },
          },
        });

        if (!contact) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Contact not found' });
        }

        return contact;
      } finally {
        disableTenantBypass();
      }
    }),

  createTenantContact: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        name: z.string().min(1).max(255),
        type: z.enum(['individual', 'company']).optional(),
        email: z.string().email().optional().or(z.literal('')),
        phone: z.string().max(50).optional(),
        mobile: z.string().max(50).optional(),
        city: z.string().max(100).optional(),
        country: z.string().max(100).optional(),
        parentId: z.string().uuid().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        return await prisma.contact.create({
          data: {
            tenantId: input.tenantId,
            name: input.name,
            type: input.type || 'individual',
            email: input.email || null,
            phone: input.phone || null,
            mobile: input.mobile || null,
            city: input.city || null,
            country: input.country || null,
            parentId: input.parentId || null,
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  updateTenantContact: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        contactId: z.string().uuid(),
        name: z.string().min(1).max(255).optional(),
        type: z.enum(['individual', 'company']).optional(),
        email: z.string().email().optional().or(z.literal('')),
        phone: z.string().max(50).optional(),
        mobile: z.string().max(50).optional(),
        city: z.string().max(100).optional(),
        country: z.string().max(100).optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.contact.findFirst({
          where: { id: input.contactId, tenantId: input.tenantId },
        });

        if (!existing) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Contact not found' });
        }

        return await prisma.contact.update({
          where: { id: input.contactId },
          data: {
            ...(input.name && { name: input.name }),
            ...(input.type && { type: input.type }),
            ...(input.email !== undefined && { email: input.email || null }),
            ...(input.phone !== undefined && { phone: input.phone || null }),
            ...(input.mobile !== undefined && { mobile: input.mobile || null }),
            ...(input.city !== undefined && { city: input.city || null }),
            ...(input.country !== undefined && { country: input.country || null }),
            ...(input.isActive !== undefined && { isActive: input.isActive }),
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteTenantContact: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        contactId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.contact.findFirst({
          where: { id: input.contactId, tenantId: input.tenantId },
        });

        if (!existing) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Contact not found' });
        }

        await prisma.contact.delete({ where: { id: input.contactId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // CROSS-TENANT PROJECTS (SuperAdmin)
  // ================================

  listTenantProjects: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        page: z.number().min(1).optional(),
        pageSize: z.number().min(1).max(100).optional(),
        search: z.string().optional(),
        includeArchived: z.boolean().optional(),
      })
    )
    .query(async ({ input }) => {
      const page = input.page ?? 1;
      const pageSize = input.pageSize ?? 10;
      const skip = (page - 1) * pageSize;

      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const where: Record<string, unknown> = {
          tenantId: input.tenantId,
          ...(input.includeArchived ? {} : { status: { not: 'archived' } }),
          ...(input.search && {
            OR: [
              { name: { contains: input.search, mode: 'insensitive' } },
              { code: { contains: input.search, mode: 'insensitive' } },
              { description: { contains: input.search, mode: 'insensitive' } },
            ],
          }),
        };

        const [projects, total] = await Promise.all([
          prisma.project.findMany({
            where,
            orderBy: { name: 'asc' },
            skip,
            take: pageSize,
            include: {
              _count: { select: { members: true, containers: true, workItems: true } },
            },
          }),
          prisma.project.count({ where }),
        ]);

        return {
          data: projects,
          total,
          page,
          pageSize,
          totalPages: Math.ceil(total / pageSize),
        };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // CROSS-TENANT TIME ENTRIES (SuperAdmin)
  // ================================

  listTenantTimeEntries: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        page: z.number().min(1).optional(),
        pageSize: z.number().min(1).max(100).optional(),
        status: z.enum(['draft', 'submitted', 'approved', 'rejected', 'locked']).optional(),
        projectId: z.string().uuid().optional(),
      })
    )
    .query(async ({ input }) => {
      const page = input.page ?? 1;
      const pageSize = input.pageSize ?? 10;
      const skip = (page - 1) * pageSize;

      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const where: Record<string, unknown> = {
          tenantId: input.tenantId,
          ...(input.status && { status: input.status }),
          ...(input.projectId && { projectId: input.projectId }),
        };

        const [entries, total] = await Promise.all([
          prisma.timeEntry.findMany({
            where,
            orderBy: { date: 'desc' },
            skip,
            take: pageSize,
            include: {
              user: { select: { id: true, name: true, email: true } },
              project: { select: { id: true, name: true, codePrefix: true } },
              workItem: { select: { id: true, title: true } },
            },
          }),
          prisma.timeEntry.count({ where }),
        ]);

        return {
          data: entries,
          total,
          page,
          pageSize,
          totalPages: Math.ceil(total / pageSize),
        };
      } finally {
        disableTenantBypass();
      }
    }),

  createTenantProject: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        name: z.string().min(1).max(255),
        description: z.string().max(2000).optional(),
        codePrefix: z.string().min(1).max(10),
        currency: z.string().length(3).optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        return await prisma.project.create({
          data: {
            tenantId: input.tenantId,
            name: input.name,
            description: input.description || null,
            codePrefix: input.codePrefix,
            currency: input.currency || 'USD',
            startDate: input.startDate ? new Date(input.startDate) : null,
            endDate: input.endDate ? new Date(input.endDate) : null,
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  updateTenantProject: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
        name: z.string().min(1).max(255).optional(),
        description: z.string().max(2000).optional(),
        status: z.enum(['active', 'on_hold', 'completed', 'archived']).optional(),
        currency: z.string().length(3).optional(),
        startDate: z.string().optional().nullable(),
        endDate: z.string().optional().nullable(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.project.findFirst({
          where: { id: input.projectId, tenantId: input.tenantId },
        });

        if (!existing) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Project not found' });
        }

        return await prisma.project.update({
          where: { id: input.projectId },
          data: {
            ...(input.name && { name: input.name }),
            ...(input.description !== undefined && { description: input.description || null }),
            ...(input.status && { status: input.status }),
            ...(input.currency && { currency: input.currency }),
            ...(input.startDate !== undefined && {
              startDate: input.startDate ? new Date(input.startDate) : null,
            }),
            ...(input.endDate !== undefined && {
              endDate: input.endDate ? new Date(input.endDate) : null,
            }),
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteTenantProject: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.project.findFirst({
          where: { id: input.projectId, tenantId: input.tenantId },
        });

        if (!existing) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Project not found' });
        }

        await prisma.project.delete({ where: { id: input.projectId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  createTenantTimeEntry: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
        userId: z.string().uuid(),
        workItemId: z.string().uuid().optional(),
        date: z.string(),
        durationMinutes: z.number().min(1),
        description: z.string().max(1000).optional(),
        isBillable: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        return await prisma.timeEntry.create({
          data: {
            tenantId: input.tenantId,
            projectId: input.projectId,
            userId: input.userId,
            workItemId: input.workItemId || null,
            date: new Date(input.date),
            durationMinutes: input.durationMinutes,
            description: input.description || null,
            isBillable: input.isBillable ?? true,
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  updateTenantTimeEntry: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        timeEntryId: z.string().uuid(),
        projectId: z.string().uuid().optional(),
        workItemId: z.string().uuid().optional().nullable(),
        date: z.string().optional(),
        durationMinutes: z.number().min(1).optional(),
        description: z.string().max(1000).optional(),
        isBillable: z.boolean().optional(),
        status: z.enum(['draft', 'submitted', 'approved', 'rejected', 'locked']).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.timeEntry.findFirst({
          where: { id: input.timeEntryId, tenantId: input.tenantId },
        });

        if (!existing) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Time entry not found' });
        }

        return await prisma.timeEntry.update({
          where: { id: input.timeEntryId },
          data: {
            ...(input.projectId && { projectId: input.projectId }),
            ...(input.workItemId !== undefined && { workItemId: input.workItemId }),
            ...(input.date && { date: new Date(input.date) }),
            ...(input.durationMinutes && { durationMinutes: input.durationMinutes }),
            ...(input.description !== undefined && { description: input.description || null }),
            ...(input.isBillable !== undefined && { isBillable: input.isBillable }),
            ...(input.status && { status: input.status }),
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteTenantTimeEntry: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        timeEntryId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.timeEntry.findFirst({
          where: { id: input.timeEntryId, tenantId: input.tenantId },
        });

        if (!existing) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Time entry not found' });
        }

        await prisma.timeEntry.delete({ where: { id: input.timeEntryId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // TENANT USERS (SuperAdmin)
  // ================================

  listTenantUsers: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        search: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        // Query memberships with user relation
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const memberships = await (prisma.membership as any).findMany({
          where: {
            tenantId: input.tenantId,
            status: 'active',
            ...(input.search && {
              user: {
                OR: [
                  { name: { contains: input.search, mode: 'insensitive' } },
                  { email: { contains: input.search, mode: 'insensitive' } },
                ],
              },
            }),
          },
          include: {
            user: true,
          },
          take: 100,
        });

        return (
          memberships as Array<{
            user: { id: string; name: string; email: string; avatarUrl: string | null };
          }>
        ).map((m) => ({
          id: m.user.id,
          name: m.user.name,
          email: m.user.email,
          avatarUrl: m.user.avatarUrl,
        }));
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // PROJECT WORK ITEMS (SuperAdmin)
  // ================================

  listProjectWorkItems: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
        search: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const workItems = await prisma.workItem.findMany({
          where: {
            projectId: input.projectId,
            project: { tenantId: input.tenantId },
            ...(input.search && {
              OR: [
                { title: { contains: input.search, mode: 'insensitive' as const } },
                { key: { contains: input.search, mode: 'insensitive' as const } },
              ],
            }),
          },
          select: {
            id: true,
            key: true,
            title: true,
            stateId: true,
          },
          orderBy: { key: 'asc' },
          take: 100,
        });

        return workItems;
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // WORK ITEMS WITH FULL DETAILS
  // ================================

  listTenantWorkItems: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid().optional(),
        page: z.number().int().positive().default(1),
        pageSize: z.number().int().min(1).max(100).default(25),
        search: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');
      const { page, pageSize, search } = input;
      const skip = (page - 1) * pageSize;

      enableTenantBypass();
      try {
        const where = {
          project: { tenantId: input.tenantId },
          ...(input.projectId && { projectId: input.projectId }),
          ...(search && {
            OR: [
              { title: { contains: search, mode: 'insensitive' as const } },
              { key: { contains: search, mode: 'insensitive' as const } },
            ],
          }),
        };

        const [items, total] = await Promise.all([
          prisma.workItem.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip,
            take: pageSize,
            include: {
              project: { select: { id: true, name: true } },
              type: { select: { id: true, name: true, icon: true, color: true } },
              state: { select: { id: true, name: true, category: true } },
              assignee: { select: { id: true, name: true } },
              container: { select: { id: true, name: true } },
            },
          }),
          prisma.workItem.count({ where }),
        ]);

        return {
          data: items,
          total,
          page,
          pageSize,
          totalPages: Math.ceil(total / pageSize),
        };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // CONTAINERS (Sprints, Epics, etc.)
  // ================================

  listProjectContainers: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const containers = await prisma.container.findMany({
          where: {
            projectId: input.projectId,
            project: { tenantId: input.tenantId },
          },
          orderBy: { orderIndex: 'asc' },
        });

        return containers;
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // METHODOLOGIES
  // ================================

  listTenantMethodologies: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        includeSystem: z.boolean().default(true),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const methodologies = await prisma.methodology.findMany({
          where: {
            OR: [
              { tenantId: input.tenantId },
              ...(input.includeSystem ? [{ isSystem: true }] : []),
            ],
          },
          include: {
            workItemTypes: {
              include: {
                workItemType: { select: { id: true, name: true, icon: true, color: true } },
              },
            },
          },
          orderBy: { name: 'asc' },
        });

        return methodologies;
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // WORK ITEM TYPES
  // ================================

  listTenantWorkItemTypes: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        includeSystem: z.boolean().default(true),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const types = await prisma.workItemType.findMany({
          where: {
            OR: [
              { tenantId: input.tenantId },
              ...(input.includeSystem ? [{ isSystem: true }] : []),
            ],
          },
          include: {
            workflow: { select: { id: true, name: true } },
          },
          orderBy: { name: 'asc' },
        });

        return types;
      } finally {
        disableTenantBypass();
      }
    }),

  listWorkflowStates: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workflowId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const states = await prisma.workflowState.findMany({
          where: { workflowId: input.workflowId },
          select: {
            id: true,
            name: true,
            category: true,
            color: true,
            orderIndex: true,
            isInitial: true,
            isTerminal: true,
          },
          orderBy: { orderIndex: 'asc' },
        });

        return states;
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // WORK ITEM CRUD
  // ================================

  createTenantWorkItem: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
        typeId: z.string().uuid(),
        title: z.string().min(1).max(500),
        description: z.string().optional(),
        priority: z.number().int().min(1).max(5).default(2),
        assigneeId: z.string().uuid().optional(),
        containerId: z.string().uuid().optional(),
        estimateMinutes: z.number().int().optional(),
        dueDate: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        // Get project to verify tenant and get next key
        const project = await prisma.project.findFirst({
          where: { id: input.projectId, tenantId: input.tenantId },
        });
        if (!project) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Project not found' });
        }

        // Get work item type to find initial state
        const type = await prisma.workItemType.findUnique({
          where: { id: input.typeId },
          include: { workflow: { include: { states: { where: { isInitial: true }, take: 1 } } } },
        });
        if (!type) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item type not found' });
        }

        const initialStateId = type.workflow?.states[0]?.id;
        if (!initialStateId) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'No initial workflow state found' });
        }

        // Generate next key using projectService (same as normal user flow)
        const { projectService } = await import('../services/project.service');
        const key = await projectService.getNextKey(input.projectId);

        return await prisma.workItem.create({
          data: {
            projectId: input.projectId,
            typeId: input.typeId,
            stateId: initialStateId,
            key,
            title: input.title,
            description: input.description || null,
            priority: input.priority,
            assigneeId: input.assigneeId || null,
            containerId: input.containerId || null,
            estimateMinutes: input.estimateMinutes || null,
            dueDate: input.dueDate ? new Date(input.dueDate) : null,
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  updateTenantWorkItem: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
        title: z.string().min(1).max(500).optional(),
        description: z.string().optional().nullable(),
        typeId: z.string().uuid().optional(),
        priority: z.number().int().min(1).max(5).optional(),
        stateId: z.string().uuid().optional(),
        assigneeId: z.string().uuid().optional().nullable(),
        containerId: z.string().uuid().optional().nullable(),
        estimateMinutes: z.number().int().optional().nullable(),
        dueDate: z.string().optional().nullable(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.workItem.findFirst({
          where: { id: input.workItemId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!existing || existing.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item not found' });
        }

        return await prisma.workItem.update({
          where: { id: input.workItemId },
          data: {
            ...(input.title && { title: input.title }),
            ...(input.description !== undefined && { description: input.description }),
            ...(input.typeId && { typeId: input.typeId }),
            ...(input.priority && { priority: input.priority }),
            ...(input.stateId && { stateId: input.stateId }),
            ...(input.assigneeId !== undefined && { assigneeId: input.assigneeId }),
            ...(input.containerId !== undefined && { containerId: input.containerId }),
            ...(input.estimateMinutes !== undefined && { estimateMinutes: input.estimateMinutes }),
            ...(input.dueDate !== undefined && {
              dueDate: input.dueDate ? new Date(input.dueDate) : null,
            }),
          },
          include: {
            type: { select: { id: true, name: true, icon: true, color: true } },
            state: { select: { id: true, name: true, category: true } },
            assignee: { select: { id: true, name: true } },
            container: { select: { id: true, name: true } },
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteTenantWorkItem: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.workItem.findFirst({
          where: { id: input.workItemId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!existing || existing.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item not found' });
        }

        await prisma.workItem.delete({ where: { id: input.workItemId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // CONTAINERS CRUD
  // ================================

  createTenantContainer: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
        containerType: z.enum([
          'phase',
          'stage',
          'epic',
          'sprint',
          'board_column',
          'milestone',
          'custom',
        ]),
        name: z.string().min(1).max(255),
        description: z.string().max(1000).optional(),
        startPlan: z.string().optional(),
        endPlan: z.string().optional(),
        parentId: z.string().uuid().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        // Verify project belongs to tenant
        const project = await prisma.project.findFirst({
          where: { id: input.projectId, tenantId: input.tenantId },
        });
        if (!project) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Project not found' });
        }

        // Get max orderIndex
        const maxOrder = await prisma.container.findFirst({
          where: { projectId: input.projectId },
          orderBy: { orderIndex: 'desc' },
          select: { orderIndex: true },
        });

        return await prisma.container.create({
          data: {
            projectId: input.projectId,
            containerType: input.containerType,
            name: input.name,
            description: input.description || null,
            startPlan: input.startPlan ? new Date(input.startPlan) : null,
            endPlan: input.endPlan ? new Date(input.endPlan) : null,
            parentId: input.parentId || null,
            orderIndex: (maxOrder?.orderIndex || 0) + 1,
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  updateTenantContainer: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        containerId: z.string().uuid(),
        name: z.string().min(1).max(255).optional(),
        description: z.string().max(1000).optional().nullable(),
        startPlan: z.string().optional().nullable(),
        endPlan: z.string().optional().nullable(),
        isClosed: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.container.findFirst({
          where: { id: input.containerId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!existing || existing.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Container not found' });
        }

        return await prisma.container.update({
          where: { id: input.containerId },
          data: {
            ...(input.name && { name: input.name }),
            ...(input.description !== undefined && { description: input.description }),
            ...(input.startPlan !== undefined && {
              startPlan: input.startPlan ? new Date(input.startPlan) : null,
            }),
            ...(input.endPlan !== undefined && {
              endPlan: input.endPlan ? new Date(input.endPlan) : null,
            }),
            ...(input.isClosed !== undefined && { isClosed: input.isClosed }),
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteTenantContainer: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        containerId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.container.findFirst({
          where: { id: input.containerId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!existing || existing.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Container not found' });
        }

        await prisma.container.delete({ where: { id: input.containerId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // PROJECT MEMBERS
  // ================================

  listProjectMembers: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const members = await prisma.projectMember.findMany({
          where: {
            projectId: input.projectId,
            project: { tenantId: input.tenantId },
          },
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } },
            role: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'asc' },
        });

        return members;
      } finally {
        disableTenantBypass();
      }
    }),

  addProjectMember: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
        userId: z.string().uuid(),
        roleId: z.string().uuid().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        // Verify project belongs to tenant
        const project = await prisma.project.findFirst({
          where: { id: input.projectId, tenantId: input.tenantId },
        });
        if (!project) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Project not found' });
        }

        // Check user is a member of the tenant
        const membership = await prisma.membership.findFirst({
          where: { tenantId: input.tenantId, userId: input.userId, status: 'active' },
        });
        if (!membership) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'User is not a member of this tenant',
          });
        }

        return await prisma.projectMember.create({
          data: {
            projectId: input.projectId,
            userId: input.userId,
            roleId: input.roleId || null,
          },
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } },
            role: { select: { id: true, name: true } },
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  removeProjectMember: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
        memberId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.projectMember.findFirst({
          where: { id: input.memberId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!existing || existing.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Project member not found' });
        }

        await prisma.projectMember.delete({ where: { id: input.memberId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // WORK ITEM TASKS (Subtasks)
  // ================================

  listWorkItemTasks: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const tasks = await prisma.workItemTask.findMany({
          where: {
            workItemId: input.workItemId,
            workItem: { project: { tenantId: input.tenantId } },
          },
          orderBy: { orderIndex: 'asc' },
        });

        return tasks;
      } finally {
        disableTenantBypass();
      }
    }),

  createWorkItemTask: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
        title: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        // Verify work item belongs to tenant
        const workItem = await prisma.workItem.findFirst({
          where: { id: input.workItemId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!workItem || workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item not found' });
        }

        // Get max orderIndex
        const maxOrder = await prisma.workItemTask.findFirst({
          where: { workItemId: input.workItemId },
          orderBy: { orderIndex: 'desc' },
          select: { orderIndex: true },
        });

        return await prisma.workItemTask.create({
          data: {
            workItemId: input.workItemId,
            title: input.title,
            orderIndex: (maxOrder?.orderIndex || 0) + 1,
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  updateWorkItemTask: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        taskId: z.string().uuid(),
        title: z.string().min(1).max(500).optional(),
        isDone: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.workItemTask.findFirst({
          where: { id: input.taskId },
          include: { workItem: { include: { project: { select: { tenantId: true } } } } },
        });

        if (!existing || existing.workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Task not found' });
        }

        return await prisma.workItemTask.update({
          where: { id: input.taskId },
          data: {
            ...(input.title && { title: input.title }),
            ...(input.isDone !== undefined && { isDone: input.isDone }),
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteWorkItemTask: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        taskId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.workItemTask.findFirst({
          where: { id: input.taskId },
          include: { workItem: { include: { project: { select: { tenantId: true } } } } },
        });

        if (!existing || existing.workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Task not found' });
        }

        await prisma.workItemTask.delete({ where: { id: input.taskId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // WORKFLOW STATES (for work item state changes)
  // ================================

  listProjectWorkflowStates: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        // Get project's methodology to find the workflow
        const project = await prisma.project.findFirst({
          where: { id: input.projectId, tenantId: input.tenantId },
          include: {
            methodology: {
              include: {
                defaultWorkflow: {
                  include: {
                    states: { orderBy: { orderIndex: 'asc' } },
                  },
                },
              },
            },
          },
        });

        if (!project) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Project not found' });
        }

        // Return workflow states or empty array
        return project.methodology?.defaultWorkflow?.states || [];
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // WORK ITEM COMMENTS
  // ================================

  listWorkItemComments: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const workItem = await prisma.workItem.findFirst({
          where: { id: input.workItemId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!workItem || workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item not found' });
        }

        const comments = await prisma.comment.findMany({
          where: { workItemId: input.workItemId },
          include: {
            author: { select: { id: true, name: true, email: true, avatarUrl: true } },
          },
          orderBy: { createdAt: 'desc' },
        });

        return comments;
      } finally {
        disableTenantBypass();
      }
    }),

  createWorkItemComment: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
        authorId: z.string().uuid(),
        content: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const workItem = await prisma.workItem.findFirst({
          where: { id: input.workItemId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!workItem || workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item not found' });
        }

        return await prisma.comment.create({
          data: {
            workItemId: input.workItemId,
            authorId: input.authorId,
            content: input.content,
          },
          include: {
            author: { select: { id: true, name: true, email: true, avatarUrl: true } },
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteWorkItemComment: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        commentId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const comment = await prisma.comment.findFirst({
          where: { id: input.commentId },
          include: { workItem: { include: { project: { select: { tenantId: true } } } } },
        });

        if (!comment || comment.workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Comment not found' });
        }

        await prisma.comment.delete({ where: { id: input.commentId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // WORK ITEM TIME ENTRIES
  // ================================

  listWorkItemTimeEntries: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const workItem = await prisma.workItem.findFirst({
          where: { id: input.workItemId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!workItem || workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item not found' });
        }

        const timeEntries = await prisma.timeEntry.findMany({
          where: { workItemId: input.workItemId },
          include: {
            user: { select: { id: true, name: true, avatarUrl: true } },
          },
          orderBy: { date: 'desc' },
        });

        return timeEntries;
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // WORK ITEM ATTACHMENTS
  // ================================

  listWorkItemAttachments: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const workItem = await prisma.workItem.findFirst({
          where: { id: input.workItemId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!workItem || workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item not found' });
        }

        const attachments = await prisma.attachment.findMany({
          where: { workItemId: input.workItemId },
          include: {
            uploader: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        });

        return attachments;
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // WORK ITEM LINKS
  // ================================

  listWorkItemLinks: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const workItem = await prisma.workItem.findFirst({
          where: { id: input.workItemId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!workItem || workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item not found' });
        }

        const [linksFrom, linksTo] = await Promise.all([
          prisma.workItemLink.findMany({
            where: { fromItemId: input.workItemId },
            include: {
              toItem: { select: { id: true, key: true, title: true } },
            },
          }),
          prisma.workItemLink.findMany({
            where: { toItemId: input.workItemId },
            include: {
              fromItem: { select: { id: true, key: true, title: true } },
            },
          }),
        ]);

        return {
          from: linksFrom.map((l) => ({
            id: l.id,
            linkType: l.linkType,
            workItem: l.toItem,
            direction: 'outgoing' as const,
          })),
          to: linksTo.map((l) => ({
            id: l.id,
            linkType: l.linkType,
            workItem: l.fromItem,
            direction: 'incoming' as const,
          })),
        };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // GET SINGLE WORK ITEM DETAILS
  // ================================

  getWorkItemDetails: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const workItem = await prisma.workItem.findFirst({
          where: { id: input.workItemId },
          include: {
            project: { select: { id: true, name: true, codePrefix: true, tenantId: true } },
            container: { select: { id: true, name: true, containerType: true } },
            type: {
              select: {
                id: true,
                name: true,
                icon: true,
                color: true,
                workflow: { select: { id: true, name: true } },
              },
            },
            state: { select: { id: true, name: true, category: true } },
            reporter: { select: { id: true, name: true, email: true, avatarUrl: true } },
            assignee: { select: { id: true, name: true, email: true, avatarUrl: true } },
            tasks: { orderBy: { orderIndex: 'asc' } },
            _count: {
              select: { comments: true, attachments: true, timeEntries: true },
            },
          },
        });

        if (!workItem || workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item not found' });
        }

        return workItem;
      } finally {
        disableTenantBypass();
      }
    }),

  updateWorkItem: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
        title: z.string().min(1).max(500).optional(),
        description: z.string().nullish(),
        typeId: z.string().uuid().optional(),
        stateId: z.string().uuid().optional(),
        priority: z.number().min(0).max(10).optional(),
        assigneeId: z.string().uuid().nullish(),
        containerId: z.string().uuid().nullish(),
        estimateMinutes: z.number().min(0).nullish(),
        dueDate: z.string().nullish(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        // Verify work item exists and belongs to tenant
        const existing = await prisma.workItem.findFirst({
          where: { id: input.workItemId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!existing || existing.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item not found' });
        }

        // Build update data
        const updateData: Record<string, unknown> = {};
        if (input.title !== undefined) updateData.title = input.title;
        if (input.description !== undefined) updateData.description = input.description;
        if (input.typeId !== undefined) updateData.typeId = input.typeId;
        if (input.stateId !== undefined) updateData.stateId = input.stateId;
        if (input.priority !== undefined) updateData.priority = input.priority;
        if (input.assigneeId !== undefined) updateData.assigneeId = input.assigneeId;
        if (input.containerId !== undefined) updateData.containerId = input.containerId;
        if (input.estimateMinutes !== undefined) updateData.estimateMinutes = input.estimateMinutes;
        if (input.dueDate !== undefined) {
          updateData.dueDate = input.dueDate ? new Date(input.dueDate) : null;
        }

        const updated = await prisma.workItem.update({
          where: { id: input.workItemId },
          data: updateData,
          include: {
            type: { select: { id: true, name: true, icon: true, color: true } },
            state: { select: { id: true, name: true, category: true } },
            assignee: { select: { id: true, name: true } },
            container: { select: { id: true, name: true } },
          },
        });

        return updated;
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // TIME ENTRIES CRUD
  // ================================

  createWorkItemTimeEntry: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
        workItemId: z.string().uuid(),
        userId: z.string().uuid(),
        date: z.string(),
        durationMinutes: z.number().min(1),
        description: z.string().max(1000).optional(),
        isBillable: z.boolean().default(true),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const workItem = await prisma.workItem.findFirst({
          where: { id: input.workItemId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!workItem || workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item not found' });
        }

        const entry = await prisma.timeEntry.create({
          data: {
            tenantId: input.tenantId,
            projectId: input.projectId,
            workItemId: input.workItemId,
            userId: input.userId,
            date: new Date(input.date),
            durationMinutes: input.durationMinutes,
            description: input.description || null,
            isBillable: input.isBillable,
          },
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
        });

        // Update loggedMinutes on work item
        await prisma.workItem.update({
          where: { id: input.workItemId },
          data: { loggedMinutes: { increment: input.durationMinutes } },
        });

        return entry;
      } finally {
        disableTenantBypass();
      }
    }),

  updateTimeEntry: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        entryId: z.string().uuid(),
        durationMinutes: z.number().min(1).optional(),
        description: z.string().max(1000).optional().nullable(),
        isBillable: z.boolean().optional(),
        status: z.enum(['draft', 'submitted', 'approved', 'rejected']).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.timeEntry.findFirst({
          where: { id: input.entryId, tenantId: input.tenantId },
        });

        if (!existing) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Time entry not found' });
        }

        // If duration changed, update work item loggedMinutes
        if (input.durationMinutes !== undefined && existing.workItemId) {
          const diff = input.durationMinutes - existing.durationMinutes;
          if (diff !== 0) {
            await prisma.workItem.update({
              where: { id: existing.workItemId },
              data: { loggedMinutes: { increment: diff } },
            });
          }
        }

        return await prisma.timeEntry.update({
          where: { id: input.entryId },
          data: {
            ...(input.durationMinutes !== undefined && { durationMinutes: input.durationMinutes }),
            ...(input.description !== undefined && { description: input.description }),
            ...(input.isBillable !== undefined && { isBillable: input.isBillable }),
            ...(input.status !== undefined && { status: input.status }),
          },
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteTimeEntry: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        entryId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.timeEntry.findFirst({
          where: { id: input.entryId, tenantId: input.tenantId },
        });

        if (!existing) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Time entry not found' });
        }

        // Decrement loggedMinutes on work item
        if (existing.workItemId) {
          await prisma.workItem.update({
            where: { id: existing.workItemId },
            data: { loggedMinutes: { decrement: existing.durationMinutes } },
          });
        }

        await prisma.timeEntry.delete({ where: { id: input.entryId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // WORK ITEM LINKS
  // ================================

  createWorkItemLink: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        fromItemId: z.string().uuid(),
        toItemId: z.string().uuid(),
        linkType: z.enum([
          'blocks',
          'is_blocked',
          'relates_to',
          'duplicates',
          'parent_of',
          'child_of',
        ]),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        // Verify both items belong to same tenant
        const [fromItem, toItem] = await Promise.all([
          prisma.workItem.findFirst({
            where: { id: input.fromItemId },
            include: { project: { select: { tenantId: true } } },
          }),
          prisma.workItem.findFirst({
            where: { id: input.toItemId },
            include: { project: { select: { tenantId: true } } },
          }),
        ]);

        if (!fromItem || fromItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'From work item not found' });
        }
        if (!toItem || toItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'To work item not found' });
        }

        return await prisma.workItemLink.create({
          data: {
            fromItemId: input.fromItemId,
            toItemId: input.toItemId,
            linkType: input.linkType,
          },
          include: {
            fromItem: { select: { id: true, key: true, title: true } },
            toItem: { select: { id: true, key: true, title: true } },
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteWorkItemLink: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        linkId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const link = await prisma.workItemLink.findFirst({
          where: { id: input.linkId },
          include: { fromItem: { include: { project: { select: { tenantId: true } } } } },
        });

        if (!link || link.fromItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Link not found' });
        }

        await prisma.workItemLink.delete({ where: { id: input.linkId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // ATTACHMENTS
  // ================================

  createWorkItemAttachment: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
        uploaderId: z.string().uuid(),
        fileName: z.string().max(255),
        fileSize: z.number(),
        mimeType: z.string().max(100),
        storageKey: z.string().max(500),
        thumbnailKey: z.string().max(500).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const workItem = await prisma.workItem.findFirst({
          where: { id: input.workItemId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!workItem || workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item not found' });
        }

        return await prisma.attachment.create({
          data: {
            workItemId: input.workItemId,
            uploaderId: input.uploaderId,
            fileName: input.fileName,
            fileSize: input.fileSize,
            mimeType: input.mimeType,
            storageKey: input.storageKey,
            thumbnailKey: input.thumbnailKey || null,
          },
          include: { uploader: { select: { id: true, name: true } } },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteWorkItemAttachment: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        attachmentId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const attachment = await prisma.attachment.findFirst({
          where: { id: input.attachmentId },
          include: { workItem: { include: { project: { select: { tenantId: true } } } } },
        });

        if (!attachment || attachment.workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Attachment not found' });
        }

        await prisma.attachment.delete({ where: { id: input.attachmentId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // CUSTOM FIELDS
  // ================================

  listTenantCustomFields: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        scope: z.string().optional(), // e.g., 'work_item'
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        return await prisma.customFieldDefinition.findMany({
          where: {
            tenantId: input.tenantId,
            ...(input.scope && { scope: input.scope }),
          },
          orderBy: { orderIndex: 'asc' },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  listWorkItemCustomValues: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        return await prisma.customFieldValue.findMany({
          where: {
            tenantId: input.tenantId,
            entityType: 'work_item',
            entityId: input.workItemId,
          },
          include: { definition: true },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  updateWorkItemCustomValue: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
        definitionId: z.string().uuid(),
        value: z.any(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const workItem = await prisma.workItem.findFirst({
          where: { id: input.workItemId },
          include: { project: { select: { tenantId: true } } },
        });

        if (!workItem || workItem.project.tenantId !== input.tenantId) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item not found' });
        }

        return await prisma.customFieldValue.upsert({
          where: {
            definitionId_entityId: {
              definitionId: input.definitionId,
              entityId: input.workItemId,
            },
          },
          create: {
            tenantId: input.tenantId,
            definitionId: input.definitionId,
            entityType: 'work_item',
            entityId: input.workItemId,
            value: input.value,
          },
          update: {
            value: input.value,
          },
          include: { definition: true },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // SEARCH WORK ITEMS (for linking)
  // ================================

  searchProjectWorkItems: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
        search: z.string().min(1),
        excludeIds: z.array(z.string().uuid()).optional(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        return await prisma.workItem.findMany({
          where: {
            projectId: input.projectId,
            project: { tenantId: input.tenantId },
            ...(input.excludeIds && { id: { notIn: input.excludeIds } }),
            OR: [
              { key: { contains: input.search, mode: 'insensitive' } },
              { title: { contains: input.search, mode: 'insensitive' } },
            ],
          },
          select: { id: true, key: true, title: true },
          take: 10,
        });
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // FINANCIAL CATEGORIES (SuperAdmin)
  // ================================

  listFinancialCategories: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        activeOnly: z.boolean().default(true),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        return await prisma.financialCategory.findMany({
          where: {
            tenantId: input.tenantId,
            ...(input.activeOnly && { isActive: true }),
          },
          include: {
            _count: { select: { entries: true } },
          },
          orderBy: { name: 'asc' },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  createFinancialCategory: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        name: z.string().min(1).max(100),
        code: z.string().max(20),
        direction: z.enum(['expense', 'revenue']),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        return await prisma.financialCategory.create({
          data: {
            tenantId: input.tenantId,
            name: input.name,
            code: input.code,
            direction: input.direction,
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // WORK ITEM FINANCIAL ENTRIES
  // ================================

  listWorkItemFinancials: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        return await prisma.financialEntry.findMany({
          where: { workItemId: input.workItemId },
          include: {
            category: { select: { id: true, name: true, code: true } },
            createdBy: { select: { id: true, name: true } },
          },
          orderBy: { date: 'desc' },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  createWorkItemFinancial: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
        workItemId: z.string().uuid(),
        direction: z.enum(['expense', 'revenue']),
        bucket: z.enum(['budget', 'plan', 'committed', 'actual']),
        amount: z.number().positive(),
        date: z.string(),
        description: z.string().optional(),
        categoryId: z.string().uuid().optional(),
        vendorName: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        return await prisma.financialEntry.create({
          data: {
            tenantId: input.tenantId,
            projectId: input.projectId,
            workItemId: input.workItemId,
            direction: input.direction,
            bucket: input.bucket,
            amount: input.amount,
            date: new Date(input.date),
            description: input.description,
            categoryId: input.categoryId,
            vendorName: input.vendorName,
            createdById: ctx.session?.user?.id,
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteWorkItemFinancial: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        entryId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        await prisma.financialEntry.delete({
          where: { id: input.entryId },
        });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  getWorkItemFinancialSummary: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        workItemId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const entries = await prisma.financialEntry.findMany({
          where: { workItemId: input.workItemId },
          select: { direction: true, bucket: true, amount: true },
        });

        const summary = {
          budget: { revenue: 0, expense: 0 },
          plan: { revenue: 0, expense: 0 },
          committed: { revenue: 0, expense: 0 },
          actual: { revenue: 0, expense: 0 },
        };

        for (const entry of entries) {
          const amount = Number(entry.amount);
          summary[entry.bucket][entry.direction] += amount;
        }

        return {
          ...summary,
          totalExpense: summary.actual.expense,
          totalRevenue: summary.actual.revenue,
          netProfit: summary.actual.revenue - summary.actual.expense,
        };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // PROJECT FINANCIAL ENTRIES
  // ================================

  listProjectFinancials: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        return await prisma.financialEntry.findMany({
          where: { projectId: input.projectId },
          include: {
            category: { select: { id: true, name: true, code: true } },
            createdBy: { select: { id: true, name: true } },
            workItem: { select: { id: true, key: true, title: true } },
          },
          orderBy: { date: 'desc' },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  createProjectFinancial: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
        direction: z.enum(['expense', 'revenue']),
        bucket: z.enum(['budget', 'plan', 'committed', 'actual']),
        amount: z.number().positive(),
        date: z.string(),
        description: z.string().optional(),
        categoryId: z.string().uuid().optional(),
        vendorName: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        return await prisma.financialEntry.create({
          data: {
            tenantId: input.tenantId,
            projectId: input.projectId,
            direction: input.direction,
            bucket: input.bucket,
            amount: input.amount,
            date: new Date(input.date),
            description: input.description,
            categoryId: input.categoryId,
            vendorName: input.vendorName,
            createdById: ctx.session?.user?.id,
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteProjectFinancial: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        entryId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        await prisma.financialEntry.delete({
          where: { id: input.entryId },
        });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  getProjectFinancialSummary: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        projectId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const entries = await prisma.financialEntry.findMany({
          where: { projectId: input.projectId },
          select: { direction: true, bucket: true, amount: true },
        });

        const summary = {
          budget: { revenue: 0, expense: 0 },
          plan: { revenue: 0, expense: 0 },
          committed: { revenue: 0, expense: 0 },
          actual: { revenue: 0, expense: 0 },
        };

        for (const entry of entries) {
          const amount = Number(entry.amount);
          summary[entry.bucket][entry.direction] += amount;
        }

        return {
          ...summary,
          totalBudget: summary.budget.revenue - summary.budget.expense,
          totalExpense: summary.actual.expense,
          totalRevenue: summary.actual.revenue,
          netProfit: summary.actual.revenue - summary.actual.expense,
        };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // GLOBAL WORKFLOWS (SuperAdmin)
  // ================================

  listGlobalWorkflows: superAdminProcedure
    .input(
      z
        .object({
          includeSystem: z.boolean().default(true),
          includeTenantSpecific: z.boolean().default(false),
          tenantId: z.string().uuid().optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const whereConditions: Array<Record<string, unknown>> = [];

        // Global workflows (tenantId = null)
        whereConditions.push({ tenantId: null });

        // Optionally include tenant-specific workflows
        if (input?.includeTenantSpecific && input.tenantId) {
          whereConditions.push({ tenantId: input.tenantId });
        }

        const workflows = await prisma.workflow.findMany({
          where: { OR: whereConditions },
          include: {
            states: { orderBy: { orderIndex: 'asc' } },
            transitions: {
              include: {
                fromState: { select: { id: true, name: true } },
                toState: { select: { id: true, name: true } },
              },
            },
            _count: { select: { workItemTypes: true } },
          },
          orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
        });

        return workflows;
      } finally {
        disableTenantBypass();
      }
    }),

  getGlobalWorkflow: superAdminProcedure
    .input(z.object({ workflowId: z.string().uuid() }))
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const workflow = await prisma.workflow.findUnique({
          where: { id: input.workflowId },
          include: {
            states: { orderBy: { orderIndex: 'asc' } },
            transitions: {
              include: {
                fromState: { select: { id: true, name: true } },
                toState: { select: { id: true, name: true } },
              },
            },
            workItemTypes: {
              include: {
                tenant: { select: { id: true, name: true, slug: true } },
              },
            },
          },
        });

        if (!workflow) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' });
        }

        return workflow;
      } finally {
        disableTenantBypass();
      }
    }),

  createGlobalWorkflow: superAdminProcedure
    .input(
      z.object({
        name: z.string().min(1).max(100),
        description: z.string().max(500).optional(),
        isSystem: z.boolean().default(false),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        // Check name uniqueness for global workflows
        const existing = await prisma.workflow.findFirst({
          where: { tenantId: null, name: input.name },
        });

        if (existing) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: `Global workflow "${input.name}" already exists`,
          });
        }

        return await prisma.workflow.create({
          data: {
            tenantId: null, // Global workflow
            name: input.name,
            description: input.description,
            isSystem: input.isSystem,
          },
          include: {
            states: { orderBy: { orderIndex: 'asc' } },
            transitions: true,
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  updateGlobalWorkflow: superAdminProcedure
    .input(
      z.object({
        workflowId: z.string().uuid(),
        name: z.string().min(1).max(100).optional(),
        description: z.string().max(500).optional().nullable(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.workflow.findUnique({
          where: { id: input.workflowId },
        });

        if (!existing) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' });
        }

        // Check name uniqueness if changing name
        if (input.name && input.name !== existing.name) {
          const duplicate = await prisma.workflow.findFirst({
            where: { tenantId: null, name: input.name, NOT: { id: input.workflowId } },
          });
          if (duplicate) {
            throw new TRPCError({
              code: 'CONFLICT',
              message: `Global workflow "${input.name}" already exists`,
            });
          }
        }

        return await prisma.workflow.update({
          where: { id: input.workflowId },
          data: {
            ...(input.name !== undefined && { name: input.name }),
            ...(input.description !== undefined && { description: input.description }),
          },
          include: {
            states: { orderBy: { orderIndex: 'asc' } },
            transitions: true,
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteGlobalWorkflow: superAdminProcedure
    .input(z.object({ workflowId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const workflow = await prisma.workflow.findUnique({
          where: { id: input.workflowId },
          include: { _count: { select: { workItemTypes: true } } },
        });

        if (!workflow) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' });
        }

        if (workflow.isSystem) {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Cannot delete system workflows' });
        }

        if (workflow._count.workItemTypes > 0) {
          throw new TRPCError({
            code: 'PRECONDITION_FAILED',
            message: `Cannot delete workflow with ${workflow._count.workItemTypes} work item type(s) using it`,
          });
        }

        await prisma.workflow.delete({ where: { id: input.workflowId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // WORKFLOW STATES (SuperAdmin)
  // ================================

  addGlobalWorkflowState: superAdminProcedure
    .input(
      z.object({
        workflowId: z.string().uuid(),
        name: z.string().min(1).max(50),
        category: z.enum(['open', 'in_progress', 'done', 'cancelled']),
        isInitial: z.boolean().default(false),
        isTerminal: z.boolean().default(false),
        color: z.string().max(20).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        // Get max orderIndex
        const maxOrder = await prisma.workflowState.aggregate({
          where: { workflowId: input.workflowId },
          _max: { orderIndex: true },
        });

        // If setting as initial, unset others
        if (input.isInitial) {
          await prisma.workflowState.updateMany({
            where: { workflowId: input.workflowId, isInitial: true },
            data: { isInitial: false },
          });
        }

        const newState = await prisma.workflowState.create({
          data: {
            workflowId: input.workflowId,
            name: input.name,
            category: input.category,
            isInitial: input.isInitial,
            isTerminal: input.isTerminal,
            color: input.color,
            orderIndex: (maxOrder._max.orderIndex || 0) + 1,
          },
        });

        // Auto-create bidirectional transitions
        const existingStates = await prisma.workflowState.findMany({
          where: { workflowId: input.workflowId, id: { not: newState.id } },
        });

        if (existingStates.length > 0) {
          const transitions: Array<{
            workflowId: string;
            fromStateId: string;
            toStateId: string;
            name: string;
          }> = [];

          for (const state of existingStates) {
            transitions.push({
              workflowId: input.workflowId,
              fromStateId: state.id,
              toStateId: newState.id,
              name: `${state.name} → ${newState.name}`,
            });
            transitions.push({
              workflowId: input.workflowId,
              fromStateId: newState.id,
              toStateId: state.id,
              name: `${newState.name} → ${state.name}`,
            });
          }

          await prisma.workflowTransition.createMany({ data: transitions });
        }

        return newState;
      } finally {
        disableTenantBypass();
      }
    }),

  updateGlobalWorkflowState: superAdminProcedure
    .input(
      z.object({
        stateId: z.string().uuid(),
        name: z.string().min(1).max(50).optional(),
        category: z.enum(['open', 'in_progress', 'done', 'cancelled']).optional(),
        isInitial: z.boolean().optional(),
        isTerminal: z.boolean().optional(),
        color: z.string().max(20).optional().nullable(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const state = await prisma.workflowState.findUnique({
          where: { id: input.stateId },
        });

        if (!state) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'State not found' });
        }

        // If setting as initial, unset others
        if (input.isInitial) {
          await prisma.workflowState.updateMany({
            where: { workflowId: state.workflowId, isInitial: true, NOT: { id: input.stateId } },
            data: { isInitial: false },
          });
        }

        return await prisma.workflowState.update({
          where: { id: input.stateId },
          data: {
            ...(input.name !== undefined && { name: input.name }),
            ...(input.category !== undefined && { category: input.category }),
            ...(input.isInitial !== undefined && { isInitial: input.isInitial }),
            ...(input.isTerminal !== undefined && { isTerminal: input.isTerminal }),
            ...(input.color !== undefined && { color: input.color }),
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteGlobalWorkflowState: superAdminProcedure
    .input(z.object({ stateId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const state = await prisma.workflowState.findUnique({
          where: { id: input.stateId },
          include: { _count: { select: { workItems: true } } },
        });

        if (!state) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'State not found' });
        }

        if (state._count.workItems > 0) {
          throw new TRPCError({
            code: 'PRECONDITION_FAILED',
            message: `Cannot delete state with ${state._count.workItems} work item(s). Move them first.`,
          });
        }

        // Delete transitions involving this state
        await prisma.workflowTransition.deleteMany({
          where: { OR: [{ fromStateId: input.stateId }, { toStateId: input.stateId }] },
        });

        await prisma.workflowState.delete({ where: { id: input.stateId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),

  reorderGlobalWorkflowStates: superAdminProcedure
    .input(
      z.object({
        workflowId: z.string().uuid(),
        stateIds: z.array(z.string().uuid()),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const updates = input.stateIds.map((id, index) =>
          prisma.workflowState.update({
            where: { id },
            data: { orderIndex: index },
          })
        );

        await prisma.$transaction(updates);

        return await prisma.workflow.findUnique({
          where: { id: input.workflowId },
          include: {
            states: { orderBy: { orderIndex: 'asc' } },
            transitions: true,
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  generateAllGlobalTransitions: superAdminProcedure
    .input(z.object({ workflowId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        // Delete existing transitions
        await prisma.workflowTransition.deleteMany({
          where: { workflowId: input.workflowId },
        });

        // Get all states
        const states = await prisma.workflowState.findMany({
          where: { workflowId: input.workflowId },
        });

        // Generate bidirectional transitions
        const transitions: Array<{
          workflowId: string;
          fromStateId: string;
          toStateId: string;
          name: string;
        }> = [];

        for (const fromState of states) {
          for (const toState of states) {
            if (fromState.id !== toState.id) {
              transitions.push({
                workflowId: input.workflowId,
                fromStateId: fromState.id,
                toStateId: toState.id,
                name: `${fromState.name} → ${toState.name}`,
              });
            }
          }
        }

        if (transitions.length > 0) {
          await prisma.workflowTransition.createMany({ data: transitions });
        }

        return await prisma.workflow.findUnique({
          where: { id: input.workflowId },
          include: {
            states: { orderBy: { orderIndex: 'asc' } },
            transitions: {
              include: {
                fromState: { select: { id: true, name: true } },
                toState: { select: { id: true, name: true } },
              },
            },
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  // ================================
  // GLOBAL WORK ITEM TYPES (SuperAdmin)
  // ================================

  listGlobalWorkItemTypes: superAdminProcedure
    .input(
      z
        .object({
          includeSystem: z.boolean().default(true),
          includeTenantSpecific: z.boolean().default(false),
          tenantId: z.string().uuid().optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const whereConditions: Array<Record<string, unknown>> = [];

        // Global types (tenantId = null)
        whereConditions.push({ tenantId: null });

        // Optionally include tenant-specific types
        if (input?.includeTenantSpecific && input.tenantId) {
          whereConditions.push({ tenantId: input.tenantId });
        }

        const types = await prisma.workItemType.findMany({
          where: { OR: whereConditions },
          include: {
            workflow: { select: { id: true, name: true } },
            _count: { select: { workItems: true } },
          },
          orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
        });

        return types;
      } finally {
        disableTenantBypass();
      }
    }),

  createGlobalWorkItemType: superAdminProcedure
    .input(
      z.object({
        name: z.string().min(1).max(100),
        icon: z.string().max(50).optional(),
        color: z.string().max(20).optional(),
        workflowId: z.string().uuid().optional(),
        isSystem: z.boolean().default(false),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        // Check name uniqueness for global types
        const existing = await prisma.workItemType.findFirst({
          where: { tenantId: null, name: input.name },
        });

        if (existing) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: `Global work item type "${input.name}" already exists`,
          });
        }

        return await prisma.workItemType.create({
          data: {
            tenantId: null, // Global type
            name: input.name,
            icon: input.icon,
            color: input.color,
            workflowId: input.workflowId,
            isSystem: input.isSystem,
          },
          include: {
            workflow: { select: { id: true, name: true } },
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  updateGlobalWorkItemType: superAdminProcedure
    .input(
      z.object({
        typeId: z.string().uuid(),
        name: z.string().min(1).max(100).optional(),
        icon: z.string().max(50).optional().nullable(),
        color: z.string().max(20).optional().nullable(),
        workflowId: z.string().uuid().optional().nullable(),
      })
    )
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const existing = await prisma.workItemType.findUnique({
          where: { id: input.typeId },
        });

        if (!existing) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item type not found' });
        }

        return await prisma.workItemType.update({
          where: { id: input.typeId },
          data: {
            ...(input.name !== undefined && { name: input.name }),
            ...(input.icon !== undefined && { icon: input.icon }),
            ...(input.color !== undefined && { color: input.color }),
            ...(input.workflowId !== undefined && { workflowId: input.workflowId }),
          },
          include: {
            workflow: { select: { id: true, name: true } },
          },
        });
      } finally {
        disableTenantBypass();
      }
    }),

  deleteGlobalWorkItemType: superAdminProcedure
    .input(z.object({ typeId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      const { prisma, enableTenantBypass, disableTenantBypass } = await import('@kameleon/db');

      enableTenantBypass();
      try {
        const type = await prisma.workItemType.findUnique({
          where: { id: input.typeId },
          include: { _count: { select: { workItems: true } } },
        });

        if (!type) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Work item type not found' });
        }

        if (type.isSystem) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Cannot delete system work item types',
          });
        }

        if (type._count.workItems > 0) {
          throw new TRPCError({
            code: 'PRECONDITION_FAILED',
            message: `Cannot delete type with ${type._count.workItems} work item(s) using it`,
          });
        }

        await prisma.workItemType.delete({ where: { id: input.typeId } });
        return { success: true };
      } finally {
        disableTenantBypass();
      }
    }),
});
