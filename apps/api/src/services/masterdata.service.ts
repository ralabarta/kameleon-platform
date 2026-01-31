/**
 * Master Data Service
 *
 * Handles CRUD operations for platform-wide master data:
 * - Countries
 * - Currencies
 * - Country States/Provinces
 */

import { prisma, enableTenantBypass, disableTenantBypass } from '@kameleon/db';

// ================================
// CURRENCY OPERATIONS
// ================================

export interface CreateCurrencyInput {
  code: string;
  name: string;
  symbol: string;
  symbolBefore?: boolean;
  decimalPlaces?: number;
  rounding?: number;
  isActive?: boolean;
}

export interface UpdateCurrencyInput {
  id: string;
  code?: string;
  name?: string;
  symbol?: string;
  symbolBefore?: boolean;
  decimalPlaces?: number;
  rounding?: number;
  isActive?: boolean;
}

export interface ListCurrenciesOptions {
  page?: number;
  pageSize?: number;
  search?: string;
  includeInactive?: boolean;
  sortBy?: 'code' | 'name' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export async function listCurrencies(options?: ListCurrenciesOptions) {
  enableTenantBypass();
  try {
    const page = options?.page ?? 1;
    const pageSize = options?.pageSize ?? 10;
    const skip = (page - 1) * pageSize;
    const sortBy = options?.sortBy ?? 'code';
    const sortOrder = options?.sortOrder ?? 'asc';

    const where = {
      ...(options?.includeInactive ? {} : { isActive: true }),
      ...(options?.search && {
        OR: [
          { code: { contains: options.search, mode: 'insensitive' as const } },
          { name: { contains: options.search, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [currencies, total] = await Promise.all([
      prisma.currency.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: pageSize,
        include: {
          _count: { select: { countries: true } },
        },
      }),
      prisma.currency.count({ where }),
    ]);

    return {
      data: currencies,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  } finally {
    disableTenantBypass();
  }
}

export async function getCurrencyById(id: string) {
  enableTenantBypass();
  try {
    return await prisma.currency.findUnique({
      where: { id },
      include: {
        countries: { select: { id: true, code: true, name: true } },
      },
    });
  } finally {
    disableTenantBypass();
  }
}

export async function createCurrency(input: CreateCurrencyInput) {
  enableTenantBypass();
  try {
    return await prisma.currency.create({
      data: {
        code: input.code.toUpperCase(),
        name: input.name,
        symbol: input.symbol,
        symbolBefore: input.symbolBefore ?? true,
        decimalPlaces: input.decimalPlaces ?? 2,
        rounding: input.rounding ?? 0.01,
        isActive: input.isActive ?? true,
      },
    });
  } finally {
    disableTenantBypass();
  }
}

export async function updateCurrency(input: UpdateCurrencyInput) {
  enableTenantBypass();
  try {
    return await prisma.currency.update({
      where: { id: input.id },
      data: {
        ...(input.code && { code: input.code.toUpperCase() }),
        ...(input.name && { name: input.name }),
        ...(input.symbol && { symbol: input.symbol }),
        ...(input.symbolBefore !== undefined && { symbolBefore: input.symbolBefore }),
        ...(input.decimalPlaces !== undefined && { decimalPlaces: input.decimalPlaces }),
        ...(input.rounding !== undefined && { rounding: input.rounding }),
        ...(input.isActive !== undefined && { isActive: input.isActive }),
      },
    });
  } finally {
    disableTenantBypass();
  }
}

export async function deleteCurrency(id: string) {
  enableTenantBypass();
  try {
    // Check if currency is used by any country
    const count = await prisma.country.count({ where: { currencyId: id } });
    if (count > 0) {
      throw new Error(`Cannot delete currency. It is used by ${count} country(ies).`);
    }
    return await prisma.currency.delete({ where: { id } });
  } finally {
    disableTenantBypass();
  }
}

// ================================
// COUNTRY OPERATIONS
// ================================

export interface CreateCountryInput {
  code: string;
  code3?: string;
  name: string;
  phoneCode?: string;
  currencyId?: string;
  addressFormat?: string;
  vatLabel?: string;
  isActive?: boolean;
}

export interface UpdateCountryInput {
  id: string;
  code?: string;
  code3?: string;
  name?: string;
  phoneCode?: string;
  currencyId?: string | null;
  addressFormat?: string;
  vatLabel?: string;
  isActive?: boolean;
}

export interface ListCountriesOptions {
  page?: number;
  pageSize?: number;
  search?: string;
  includeInactive?: boolean;
  sortBy?: 'code' | 'name' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export async function listCountries(options?: ListCountriesOptions) {
  enableTenantBypass();
  try {
    const page = options?.page ?? 1;
    const pageSize = options?.pageSize ?? 10;
    const skip = (page - 1) * pageSize;
    const sortBy = options?.sortBy ?? 'name';
    const sortOrder = options?.sortOrder ?? 'asc';

    const where = {
      ...(options?.includeInactive ? {} : { isActive: true }),
      ...(options?.search && {
        OR: [
          { name: { contains: options.search, mode: 'insensitive' as const } },
          { code: { contains: options.search, mode: 'insensitive' as const } },
          { code3: { contains: options.search, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [countries, total] = await Promise.all([
      prisma.country.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: pageSize,
        include: {
          currency: { select: { id: true, code: true, symbol: true } },
          _count: { select: { states: true } },
        },
      }),
      prisma.country.count({ where }),
    ]);

    return {
      data: countries,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  } finally {
    disableTenantBypass();
  }
}

export async function getCountryById(id: string) {
  enableTenantBypass();
  try {
    return await prisma.country.findUnique({
      where: { id },
      include: {
        currency: true,
        states: { orderBy: { name: 'asc' } },
      },
    });
  } finally {
    disableTenantBypass();
  }
}

export async function createCountry(input: CreateCountryInput) {
  enableTenantBypass();
  try {
    return await prisma.country.create({
      data: {
        code: input.code.toUpperCase(),
        code3: input.code3?.toUpperCase(),
        name: input.name,
        phoneCode: input.phoneCode,
        currencyId: input.currencyId,
        addressFormat: input.addressFormat,
        vatLabel: input.vatLabel,
        isActive: input.isActive ?? true,
      },
    });
  } finally {
    disableTenantBypass();
  }
}

export async function updateCountry(input: UpdateCountryInput) {
  enableTenantBypass();
  try {
    return await prisma.country.update({
      where: { id: input.id },
      data: {
        ...(input.code && { code: input.code.toUpperCase() }),
        ...(input.code3 && { code3: input.code3.toUpperCase() }),
        ...(input.name && { name: input.name }),
        ...(input.phoneCode !== undefined && { phoneCode: input.phoneCode }),
        ...(input.currencyId !== undefined && { currencyId: input.currencyId }),
        ...(input.addressFormat !== undefined && { addressFormat: input.addressFormat }),
        ...(input.vatLabel !== undefined && { vatLabel: input.vatLabel }),
        ...(input.isActive !== undefined && { isActive: input.isActive }),
      },
    });
  } finally {
    disableTenantBypass();
  }
}

export async function deleteCountry(id: string) {
  enableTenantBypass();
  try {
    // Check if country has states
    const statesCount = await prisma.countryState.count({ where: { countryId: id } });
    if (statesCount > 0) {
      throw new Error(`Cannot delete country. It has ${statesCount} state(s). Delete states first.`);
    }
    return await prisma.country.delete({ where: { id } });
  } finally {
    disableTenantBypass();
  }
}

// ================================
// COUNTRY STATE OPERATIONS
// ================================

export interface CreateCountryStateInput {
  countryId: string;
  code: string;
  name: string;
  isActive?: boolean;
}

export interface UpdateCountryStateInput {
  id: string;
  code?: string;
  name?: string;
  isActive?: boolean;
}

export async function listCountryStates(countryId: string, options?: { includeInactive?: boolean }) {
  enableTenantBypass();
  try {
    return await prisma.countryState.findMany({
      where: {
        countryId,
        ...(options?.includeInactive ? {} : { isActive: true }),
      },
      orderBy: { name: 'asc' },
    });
  } finally {
    disableTenantBypass();
  }
}

export async function createCountryState(input: CreateCountryStateInput) {
  enableTenantBypass();
  try {
    return await prisma.countryState.create({
      data: {
        countryId: input.countryId,
        code: input.code.toUpperCase(),
        name: input.name,
        isActive: input.isActive ?? true,
      },
    });
  } finally {
    disableTenantBypass();
  }
}

export async function updateCountryState(input: UpdateCountryStateInput) {
  enableTenantBypass();
  try {
    return await prisma.countryState.update({
      where: { id: input.id },
      data: {
        ...(input.code && { code: input.code.toUpperCase() }),
        ...(input.name && { name: input.name }),
        ...(input.isActive !== undefined && { isActive: input.isActive }),
      },
    });
  } finally {
    disableTenantBypass();
  }
}

export async function deleteCountryState(id: string) {
  enableTenantBypass();
  try {
    return await prisma.countryState.delete({ where: { id } });
  } finally {
    disableTenantBypass();
  }
}

// ================================
// SEED DATA
// ================================

export async function seedCurrencies() {
  enableTenantBypass();
  try {
    const currencies = [
      { code: 'USD', name: 'US Dollar', symbol: '$', symbolBefore: true },
      { code: 'EUR', name: 'Euro', symbol: '€', symbolBefore: true },
      { code: 'GBP', name: 'British Pound', symbol: '£', symbolBefore: true },
      { code: 'JPY', name: 'Japanese Yen', symbol: '¥', symbolBefore: true, decimalPlaces: 0 },
      { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', symbolBefore: true },
      { code: 'MXN', name: 'Mexican Peso', symbol: '$', symbolBefore: true },
      { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', symbolBefore: true },
      { code: 'ARS', name: 'Argentine Peso', symbol: '$', symbolBefore: true },
      { code: 'COP', name: 'Colombian Peso', symbol: '$', symbolBefore: true },
      { code: 'CLP', name: 'Chilean Peso', symbol: '$', symbolBefore: true, decimalPlaces: 0 },
      { code: 'PEN', name: 'Peruvian Sol', symbol: 'S/', symbolBefore: true },
      { code: 'CAD', name: 'Canadian Dollar', symbol: '$', symbolBefore: true },
      { code: 'AUD', name: 'Australian Dollar', symbol: '$', symbolBefore: true },
      { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', symbolBefore: true },
      { code: 'INR', name: 'Indian Rupee', symbol: '₹', symbolBefore: true },
    ];

    for (const currency of currencies) {
      await prisma.currency.upsert({
        where: { code: currency.code },
        update: {},
        create: {
          ...currency,
          decimalPlaces: currency.decimalPlaces ?? 2,
          rounding: 0.01,
        },
      });
    }

    return { seeded: currencies.length };
  } finally {
    disableTenantBypass();
  }
}

export async function seedCountries() {
  enableTenantBypass();
  try {
    // Get currencies for reference
    const usd = await prisma.currency.findUnique({ where: { code: 'USD' } });
    const eur = await prisma.currency.findUnique({ where: { code: 'EUR' } });
    const gbp = await prisma.currency.findUnique({ where: { code: 'GBP' } });
    const mxn = await prisma.currency.findUnique({ where: { code: 'MXN' } });
    const cop = await prisma.currency.findUnique({ where: { code: 'COP' } });

    const countries = [
      { code: 'US', code3: 'USA', name: 'United States', phoneCode: '+1', currencyId: usd?.id },
      { code: 'CA', code3: 'CAN', name: 'Canada', phoneCode: '+1', currencyId: null },
      { code: 'MX', code3: 'MEX', name: 'Mexico', phoneCode: '+52', currencyId: mxn?.id },
      { code: 'GB', code3: 'GBR', name: 'United Kingdom', phoneCode: '+44', currencyId: gbp?.id },
      { code: 'DE', code3: 'DEU', name: 'Germany', phoneCode: '+49', currencyId: eur?.id },
      { code: 'FR', code3: 'FRA', name: 'France', phoneCode: '+33', currencyId: eur?.id },
      { code: 'ES', code3: 'ESP', name: 'Spain', phoneCode: '+34', currencyId: eur?.id },
      { code: 'IT', code3: 'ITA', name: 'Italy', phoneCode: '+39', currencyId: eur?.id },
      { code: 'PT', code3: 'PRT', name: 'Portugal', phoneCode: '+351', currencyId: eur?.id },
      { code: 'BR', code3: 'BRA', name: 'Brazil', phoneCode: '+55', currencyId: null },
      { code: 'AR', code3: 'ARG', name: 'Argentina', phoneCode: '+54', currencyId: null },
      { code: 'CO', code3: 'COL', name: 'Colombia', phoneCode: '+57', currencyId: cop?.id },
      { code: 'CL', code3: 'CHL', name: 'Chile', phoneCode: '+56', currencyId: null },
      { code: 'PE', code3: 'PER', name: 'Peru', phoneCode: '+51', currencyId: null },
      { code: 'EC', code3: 'ECU', name: 'Ecuador', phoneCode: '+593', currencyId: usd?.id },
      { code: 'JP', code3: 'JPN', name: 'Japan', phoneCode: '+81', currencyId: null },
      { code: 'CN', code3: 'CHN', name: 'China', phoneCode: '+86', currencyId: null },
      { code: 'IN', code3: 'IND', name: 'India', phoneCode: '+91', currencyId: null },
      { code: 'AU', code3: 'AUS', name: 'Australia', phoneCode: '+61', currencyId: null },
      { code: 'NZ', code3: 'NZL', name: 'New Zealand', phoneCode: '+64', currencyId: null },
    ];

    for (const country of countries) {
      await prisma.country.upsert({
        where: { code: country.code },
        update: {},
        create: country,
      });
    }

    return { seeded: countries.length };
  } finally {
    disableTenantBypass();
  }
}

export const masterdataService = {
  // Currencies
  listCurrencies,
  getCurrencyById,
  createCurrency,
  updateCurrency,
  deleteCurrency,
  // Countries
  listCountries,
  getCountryById,
  createCountry,
  updateCountry,
  deleteCountry,
  // Country States
  listCountryStates,
  createCountryState,
  updateCountryState,
  deleteCountryState,
  // Seed
  seedCurrencies,
  seedCountries,
};
