'use client';

/**
 * Currencies Management Page
 *
 * Full CRUD with pagination and improved filters.
 */

import { useState, useMemo } from 'react';
import { trpc } from '@/lib/trpc';
import {
  DollarSign,
  Plus,
  Edit,
  Trash2,
  Search,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  Check,
  XCircle,
  Globe,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

interface CurrencyFormData {
  code: string;
  name: string;
  symbol: string;
  symbolBefore: boolean;
  decimalPlaces: number;
  rounding: number;
  isActive: boolean;
}

const emptyForm: CurrencyFormData = {
  code: '',
  name: '',
  symbol: '',
  symbolBefore: true,
  decimalPlaces: 2,
  rounding: 0.01,
  isActive: true,
};

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export default function CurrenciesPage() {
  // Pagination state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [sortBy, setSortBy] = useState<'code' | 'name' | 'createdAt'>('code');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  // Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<CurrencyFormData>(emptyForm);

  // Debounce search
  useMemo(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Queries
  const { data: currenciesData, isLoading, refetch } = trpc.masterdata.listCurrencies.useQuery({
    page,
    pageSize,
    search: debouncedSearch || undefined,
    includeInactive: showInactive,
    sortBy,
    sortOrder,
  });

  // Mutations
  const createMutation = trpc.masterdata.createCurrency.useMutation({
    onSuccess: () => {
      toast.success('Currency created');
      closeForm();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = trpc.masterdata.updateCurrency.useMutation({
    onSuccess: () => {
      toast.success('Currency updated');
      closeForm();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = trpc.masterdata.deleteCurrency.useMutation({
    onSuccess: () => {
      toast.success('Currency deleted');
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const openCreate = () => {
    setFormData(emptyForm);
    setEditingId(null);
    setIsFormOpen(true);
  };

  const openEdit = (currency: NonNullable<typeof currenciesData>['data'][number]) => {
    setFormData({
      code: currency.code,
      name: currency.name,
      symbol: currency.symbol,
      symbolBefore: currency.symbolBefore,
      decimalPlaces: currency.decimalPlaces,
      rounding: Number(currency.rounding),
      isActive: currency.isActive,
    });
    setEditingId(currency.id);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormData(emptyForm);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      code: formData.code,
      name: formData.name,
      symbol: formData.symbol,
      symbolBefore: formData.symbolBefore,
      decimalPlaces: formData.decimalPlaces,
      rounding: formData.rounding,
      isActive: formData.isActive,
    };

    if (editingId) {
      updateMutation.mutate({ id: editingId, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = (id: string, code: string) => {
    if (confirm(`Delete currency "${code}"? This action cannot be undone.`)) {
      deleteMutation.mutate({ id });
    }
  };

  const handleSort = (column: typeof sortBy) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  const formatExample = (currency: CurrencyFormData, amount: number = 1234.56) => {
    const formatted = amount.toFixed(currency.decimalPlaces);
    return currency.symbolBefore 
      ? `${currency.symbol}${formatted}` 
      : `${formatted}${currency.symbol}`;
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const currencies = currenciesData?.data || [];
  const totalPages = currenciesData?.totalPages || 1;
  const total = currenciesData?.total || 0;

  return (
    <div className="page-padding">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
            <Link href="/superadmin/masterdata" className="hover:text-primary">
              Master Data
            </Link>
            <ChevronLeft className="h-4 w-4 rotate-180" />
            <span>Currencies</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <DollarSign className="h-5 w-5 sm:h-7 sm:w-7" />
            Currencies
            <span className="text-sm font-normal text-muted-foreground ml-2">
              ({total} total)
            </span>
          </h1>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          Add Currency
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by code, name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-md bg-background"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => { setShowInactive(e.target.checked); setPage(1); }}
            className="rounded"
          />
          Show inactive
        </label>
        <select
          value={pageSize}
          onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
          className="px-3 py-2 border rounded-md bg-background text-sm"
        >
          {PAGE_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>{size} per page</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-card border rounded-lg mb-4">
        <div className="table-responsive">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              <th 
                className="px-4 py-3 text-left text-sm font-medium cursor-pointer hover:bg-muted/70"
                onClick={() => handleSort('code')}
              >
                Code {sortBy === 'code' && (sortOrder === 'asc' ? '↑' : '↓')}
              </th>
              <th 
                className="px-4 py-3 text-left text-sm font-medium cursor-pointer hover:bg-muted/70"
                onClick={() => handleSort('name')}
              >
                Name {sortBy === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
              </th>
              <th className="px-4 py-3 text-left text-sm font-medium">Symbol</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Format</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Countries</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                </td>
              </tr>
            ) : !currencies.length ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No currencies found</p>
                  {!debouncedSearch && (
                    <p className="text-sm mt-1">Click &quot;Seed Initial Data&quot; on the Master Data page to add common currencies</p>
                  )}
                </td>
              </tr>
            ) : (
              currencies.map((currency) => (
                <tr key={currency.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <span className="font-mono font-semibold">{currency.code}</span>
                  </td>
                  <td className="px-4 py-3 font-medium">{currency.name}</td>
                  <td className="px-4 py-3">
                    <span className="text-lg">{currency.symbol}</span>
                    <span className="text-xs text-muted-foreground ml-2">
                      ({currency.symbolBefore ? 'before' : 'after'})
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-sm">
                    {currency.symbolBefore 
                      ? `${currency.symbol}1,234.${'0'.repeat(currency.decimalPlaces)}` 
                      : `1,234.${'0'.repeat(currency.decimalPlaces)}${currency.symbol}`}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Globe className="h-3 w-3" />
                      {currency._count?.countries || 0}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {currency.isActive ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs dark:bg-green-900/30 dark:text-green-400">
                        <Check className="h-3 w-3" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs dark:bg-gray-900/30 dark:text-gray-400">
                        <XCircle className="h-3 w-3" /> Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEdit(currency)}
                        className="p-1.5 hover:bg-accent rounded"
                        title="Edit"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(currency.id, currency.code)}
                        className="p-1.5 hover:bg-red-100 text-red-600 rounded dark:hover:bg-red-900/30"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(1)}
              disabled={page === 1}
              className="p-2 rounded hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
              title="First page"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="p-2 rounded hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
              title="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 py-1 text-sm">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page === totalPages}
              className="p-2 rounded hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
              title="Next page"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
            <button
              onClick={() => setPage(totalPages)}
              disabled={page === totalPages}
              className="p-2 rounded hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
              title="Last page"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Form Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={closeForm} />
          <div className="relative bg-card border rounded-lg shadow-xl p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                {editingId ? 'Edit Currency' : 'Add Currency'}
              </h2>
              <button onClick={closeForm} className="p-1 hover:bg-accent rounded">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Code (3 letters) *</label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    maxLength={3}
                    required
                    disabled={!!editingId}
                    className="w-full px-3 py-2 border rounded-md bg-background font-mono disabled:opacity-50"
                    placeholder="USD"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Symbol *</label>
                  <input
                    type="text"
                    value={formData.symbol}
                    onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                    maxLength={10}
                    required
                    className="w-full px-3 py-2 border rounded-md bg-background text-lg"
                    placeholder="$"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  placeholder="US Dollar"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Decimal Places</label>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    value={formData.decimalPlaces}
                    onChange={(e) => setFormData({ ...formData, decimalPlaces: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Rounding</label>
                  <input
                    type="number"
                    step="0.0001"
                    min={0.0001}
                    value={formData.rounding}
                    onChange={(e) => setFormData({ ...formData, rounding: parseFloat(e.target.value) || 0.01 })}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={formData.symbolBefore}
                    onChange={() => setFormData({ ...formData, symbolBefore: true })}
                  />
                  <span className="text-sm">Symbol before ({formData.symbol}100)</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={!formData.symbolBefore}
                    onChange={() => setFormData({ ...formData, symbolBefore: false })}
                  />
                  <span className="text-sm">Symbol after (100{formData.symbol})</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="rounded"
                />
                <label htmlFor="isActive" className="text-sm">Active</label>
              </div>

              {/* Preview */}
              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-sm text-muted-foreground mb-1">Preview:</p>
                <p className="text-xl font-mono">{formatExample(formData, 1234.56)}</p>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-4 py-2 border rounded-md hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
                >
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
