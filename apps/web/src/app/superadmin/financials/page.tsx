'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import {
  DollarSign,
  Plus,
  Filter,
  Check,
  CreditCard,
  Trash2,
  Edit,
  Tag,
  BarChart3,
  Loader2,
  ArrowUpCircle,
  ArrowDownCircle,
} from 'lucide-react';

type TabType = 'entries' | 'categories' | 'reports';
type Direction = 'expense' | 'revenue';
type Bucket = 'budget' | 'plan' | 'committed' | 'actual';
type Status = 'draft' | 'pending' | 'approved' | 'paid';

export default function FinancialsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('entries');

  // Filter state
  const [selectedTenant, setSelectedTenant] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedDirection, setSelectedDirection] = useState<Direction | ''>('');
  const [selectedBucket, setSelectedBucket] = useState<Bucket | ''>('');
  const [selectedStatus, setSelectedStatus] = useState<Status | ''>('');

  // Form state
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [entryForm, setEntryForm] = useState({
    projectId: '',
    categoryId: '',
    direction: 'expense' as Direction,
    bucket: 'actual' as Bucket,
    amount: 0,
    currency: 'USD',
    date: new Date().toISOString().split('T')[0],
    description: '',
    vendorName: '',
  });
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    code: '',
    direction: 'expense' as Direction,
  });

  // Get tenants
  const { data: tenants } = trpc.superadmin.listTenants.useQuery({});

  // Get projects for selected tenant
  const { data: projectsData } = trpc.masterdata.listTenantProjects.useQuery(
    { tenantId: selectedTenant },
    { enabled: !!selectedTenant }
  );
  const projects = projectsData || [];

  // Get entries - Note: This uses tenant-scoped financials router
  // For SuperAdmin, we'd need to add a superadmin endpoint
  // For now, we'll create entries through the tenant-scoped API

  // Get categories for the selected tenant
  const { data: categoriesData, refetch: refetchCategories } =
    trpc.masterdata.listFinancialCategories.useQuery(
      { tenantId: selectedTenant },
      { enabled: !!selectedTenant && (activeTab === 'entries' || activeTab === 'categories') }
    );
  const categories = categoriesData || [];

  // Mutations for categories (via masterdata for superadmin)
  const createCategory = trpc.masterdata.createFinancialCategory.useMutation({
    onSuccess: () => {
      toast.success('Category created');
      setShowCategoryForm(false);
      setCategoryForm({ name: '', code: '', direction: 'expense' });
      refetchCategories();
    },
    onError: (err) => toast.error(err.message),
  });

  const tabs = [
    { id: 'entries' as TabType, label: 'Entries', icon: DollarSign },
    { id: 'categories' as TabType, label: 'Categories', icon: Tag },
    { id: 'reports' as TabType, label: 'Reports', icon: BarChart3 },
  ];

  const bucketLabels: Record<Bucket, string> = {
    budget: '📊 Budget',
    plan: '📋 Plan',
    committed: '🔒 Committed',
    actual: '💰 Actual',
  };

  const statusColors: Record<Status, string> = {
    draft: 'bg-gray-100 text-gray-700',
    pending: 'bg-yellow-100 text-yellow-700',
    approved: 'bg-blue-100 text-blue-700',
    paid: 'bg-green-100 text-green-700',
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <DollarSign className="h-6 w-6" />
            Financial Management
          </h1>
          <p className="text-muted-foreground">
            Manage budget, expenses, and revenue across projects
          </p>
        </div>
      </div>

      {/* Tenant Selector */}
      <div className="mb-6 flex gap-4">
        <div className="flex-1 max-w-xs">
          <label className="text-sm font-medium mb-1 block">Select Tenant</label>
          <select
            value={selectedTenant}
            onChange={(e) => {
              setSelectedTenant(e.target.value);
              setSelectedProject('');
            }}
            className="w-full px-3 py-2 border rounded-md bg-background"
          >
            <option value="">-- Select Tenant --</option>
            {tenants?.tenants?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        {selectedTenant && (
          <div className="flex-1 max-w-xs">
            <label className="text-sm font-medium mb-1 block">Select Project</label>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="w-full px-3 py-2 border rounded-md bg-background"
            >
              <option value="">-- All Projects --</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b mb-6">
        <div className="flex gap-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-primary text-primary font-medium'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {!selectedTenant ? (
        <div className="text-center py-12 text-muted-foreground">
          <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Select a tenant to view financial data</p>
        </div>
      ) : (
        <>
          {/* Entries Tab */}
          {activeTab === 'entries' && (
            <div className="space-y-4">
              {/* Filters */}
              <div className="flex gap-3 items-center flex-wrap">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <select
                  value={selectedDirection}
                  onChange={(e) => setSelectedDirection(e.target.value as Direction | '')}
                  className="px-3 py-1.5 border rounded text-sm bg-background"
                >
                  <option value="">All Directions</option>
                  <option value="expense">💸 Expense</option>
                  <option value="revenue">💵 Revenue</option>
                </select>
                <select
                  value={selectedBucket}
                  onChange={(e) => setSelectedBucket(e.target.value as Bucket | '')}
                  className="px-3 py-1.5 border rounded text-sm bg-background"
                >
                  <option value="">All Buckets</option>
                  {Object.entries(bucketLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value as Status | '')}
                  className="px-3 py-1.5 border rounded text-sm bg-background"
                >
                  <option value="">All Statuses</option>
                  <option value="draft">Draft</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="paid">Paid</option>
                </select>
                <div className="flex-1" />
                <button
                  onClick={() => setShowEntryForm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm"
                >
                  <Plus className="h-4 w-4" /> New Entry
                </button>
              </div>

              {/* Entry Form Modal */}
              {showEntryForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                  <div className="bg-background rounded-lg p-6 w-full max-w-lg shadow-xl">
                    <h3 className="text-lg font-semibold mb-4">New Financial Entry</h3>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        toast.info(
                          'Entry creation requires tenant API context. Use tenant dashboard.'
                        );
                        setShowEntryForm(false);
                      }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm mb-1 block">Project</label>
                          <select
                            value={entryForm.projectId}
                            onChange={(e) =>
                              setEntryForm({ ...entryForm, projectId: e.target.value })
                            }
                            className="w-full px-3 py-2 border rounded bg-background"
                            required
                          >
                            <option value="">Select...</option>
                            {projects.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-sm mb-1 block">Category</label>
                          <select
                            value={entryForm.categoryId}
                            onChange={(e) =>
                              setEntryForm({ ...entryForm, categoryId: e.target.value })
                            }
                            className="w-full px-3 py-2 border rounded bg-background"
                          >
                            <option value="">None</option>
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-sm mb-1 block">Direction</label>
                          <select
                            value={entryForm.direction}
                            onChange={(e) =>
                              setEntryForm({ ...entryForm, direction: e.target.value as Direction })
                            }
                            className="w-full px-3 py-2 border rounded bg-background"
                          >
                            <option value="expense">Expense</option>
                            <option value="revenue">Revenue</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-sm mb-1 block">Bucket</label>
                          <select
                            value={entryForm.bucket}
                            onChange={(e) =>
                              setEntryForm({ ...entryForm, bucket: e.target.value as Bucket })
                            }
                            className="w-full px-3 py-2 border rounded bg-background"
                          >
                            {Object.entries(bucketLabels).map(([key, label]) => (
                              <option key={key} value={key}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-sm mb-1 block">Amount</label>
                          <input
                            type="number"
                            value={entryForm.amount}
                            onChange={(e) =>
                              setEntryForm({
                                ...entryForm,
                                amount: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="w-full px-3 py-2 border rounded bg-background"
                            min="0"
                            step="0.01"
                            required
                          />
                        </div>
                        <div>
                          <label className="text-sm mb-1 block">Date</label>
                          <input
                            type="date"
                            value={entryForm.date}
                            onChange={(e) => setEntryForm({ ...entryForm, date: e.target.value })}
                            className="w-full px-3 py-2 border rounded bg-background"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-sm mb-1 block">Description</label>
                        <input
                          type="text"
                          value={entryForm.description}
                          onChange={(e) =>
                            setEntryForm({ ...entryForm, description: e.target.value })
                          }
                          className="w-full px-3 py-2 border rounded bg-background"
                          placeholder="Optional"
                        />
                      </div>
                      <div>
                        <label className="text-sm mb-1 block">Vendor</label>
                        <input
                          type="text"
                          value={entryForm.vendorName}
                          onChange={(e) =>
                            setEntryForm({ ...entryForm, vendorName: e.target.value })
                          }
                          className="w-full px-3 py-2 border rounded bg-background"
                          placeholder="Optional"
                        />
                      </div>
                      <div className="flex gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setShowEntryForm(false)}
                          className="px-4 py-2 border rounded"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 bg-primary text-primary-foreground rounded"
                        >
                          Create Entry
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Placeholder for entries table - needs SuperAdmin endpoint */}
              <div className="border rounded-lg p-8 text-center text-muted-foreground">
                <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="mb-2">Financial entries will be displayed here.</p>
                <p className="text-sm">
                  Use the tenant dashboard to create and manage financial entries,
                  <br />
                  or add a SuperAdmin endpoint to list all entries.
                </p>
              </div>
            </div>
          )}

          {/* Categories Tab */}
          {activeTab === 'categories' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold">Financial Categories</h2>
                <button
                  onClick={() => setShowCategoryForm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm"
                >
                  <Plus className="h-4 w-4" /> New Category
                </button>
              </div>

              {/* Category Form */}
              {showCategoryForm && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!categoryForm.name || !categoryForm.code) return;
                    createCategory.mutate({
                      tenantId: selectedTenant,
                      ...categoryForm,
                    });
                  }}
                  className="border rounded-lg p-4 bg-muted/20 space-y-4"
                >
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm mb-1 block">Name</label>
                      <input
                        type="text"
                        value={categoryForm.name}
                        onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                        className="w-full px-3 py-2 border rounded bg-background"
                        placeholder="e.g., Software Licenses"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-sm mb-1 block">Code</label>
                      <input
                        type="text"
                        value={categoryForm.code}
                        onChange={(e) => setCategoryForm({ ...categoryForm, code: e.target.value })}
                        className="w-full px-3 py-2 border rounded bg-background"
                        placeholder="e.g., SW-LIC"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-sm mb-1 block">Direction</label>
                      <select
                        value={categoryForm.direction}
                        onChange={(e) =>
                          setCategoryForm({
                            ...categoryForm,
                            direction: e.target.value as Direction,
                          })
                        }
                        className="w-full px-3 py-2 border rounded bg-background"
                      >
                        <option value="expense">Expense</option>
                        <option value="revenue">Revenue</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCategoryForm(false);
                        setCategoryForm({ name: '', code: '', direction: 'expense' });
                      }}
                      className="px-4 py-2 border rounded text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={createCategory.isPending}
                      className="px-4 py-2 bg-primary text-primary-foreground rounded text-sm disabled:opacity-50"
                    >
                      {createCategory.isPending ? 'Creating...' : 'Create Category'}
                    </button>
                  </div>
                </form>
              )}

              {/* Categories List */}
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left px-4 py-3 text-sm font-medium">Name</th>
                      <th className="text-left px-4 py-3 text-sm font-medium">Code</th>
                      <th className="text-left px-4 py-3 text-sm font-medium">Direction</th>
                      <th className="text-left px-4 py-3 text-sm font-medium">Entries</th>
                      <th className="text-right px-4 py-3 text-sm font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-muted-foreground">
                          No categories found
                        </td>
                      </tr>
                    ) : (
                      categories.map((cat) => (
                        <tr key={cat.id} className="border-t hover:bg-muted/30">
                          <td className="px-4 py-3">{cat.name}</td>
                          <td className="px-4 py-3">
                            <code className="text-xs bg-muted px-2 py-1 rounded">{cat.code}</code>
                          </td>
                          <td className="px-4 py-3">
                            {cat.direction === 'expense' ? (
                              <span className="flex items-center gap-1 text-red-600">
                                <ArrowDownCircle className="h-4 w-4" /> Expense
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-green-600">
                                <ArrowUpCircle className="h-4 w-4" /> Revenue
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {cat._count?.entries || 0}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button className="p-1 hover:bg-muted rounded">
                              <Edit className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Reports Tab */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold">Financial Reports</h2>

              {selectedProject ? (
                <ProjectFinancialSummary tenantId={selectedTenant} projectId={selectedProject} />
              ) : (
                <div className="border rounded-lg p-8 text-center text-muted-foreground">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Select a project to view financial summary</p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Project Financial Summary Component
function ProjectFinancialSummary({ tenantId, projectId }: { tenantId: string; projectId: string }) {
  // Note: This would use the financials.projectSummary endpoint
  // For now, we show a placeholder

  return (
    <div className="grid grid-cols-3 gap-4">
      <div className="border rounded-lg p-4">
        <h3 className="text-sm font-medium text-muted-foreground mb-2">Budget</h3>
        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-sm">Revenue</span>
            <span className="font-medium text-green-600">$0.00</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm">Expense</span>
            <span className="font-medium text-red-600">$0.00</span>
          </div>
          <hr />
          <div className="flex justify-between font-medium">
            <span>Profit</span>
            <span>$0.00</span>
          </div>
        </div>
      </div>
      <div className="border rounded-lg p-4">
        <h3 className="text-sm font-medium text-muted-foreground mb-2">Plan</h3>
        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-sm">Revenue</span>
            <span className="font-medium text-green-600">$0.00</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm">Expense</span>
            <span className="font-medium text-red-600">$0.00</span>
          </div>
          <hr />
          <div className="flex justify-between font-medium">
            <span>Profit</span>
            <span>$0.00</span>
          </div>
        </div>
      </div>
      <div className="border rounded-lg p-4">
        <h3 className="text-sm font-medium text-muted-foreground mb-2">Actual</h3>
        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-sm">Revenue</span>
            <span className="font-medium text-green-600">$0.00</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm">Expense</span>
            <span className="font-medium text-red-600">$0.00</span>
          </div>
          <hr />
          <div className="flex justify-between font-medium">
            <span>Profit</span>
            <span>$0.00</span>
          </div>
        </div>
      </div>
    </div>
  );
}
