'use client';

/**
 * Bulk Actions Component
 *
 * Provides bulk selection and action capabilities for lists.
 */

import React, { useState, useCallback } from 'react';
import { Check, ChevronDown, Loader2, AlertCircle } from 'lucide-react';

export interface BulkAction<T> {
  key: string;
  label: string;
  icon?: React.ReactNode;
  variant?: 'default' | 'danger';
  /** Action handler, returns promise */
  onAction: (selectedItems: T[]) => Promise<void>;
  /** Optional confirmation message */
  confirmMessage?: string;
}

interface BulkActionsProps<T> {
  /** All items in the list */
  items: T[];
  /** Function to get unique ID from item */
  getItemId: (item: T) => string;
  /** Available bulk actions */
  actions: BulkAction<T>[];
  /** Currently selected item IDs */
  selectedIds: Set<string>;
  /** Callback when selection changes */
  onSelectionChange: (ids: Set<string>) => void;
  /** Optional label for items */
  itemLabel?: string;
}

export function BulkActions<T>({
  items,
  getItemId,
  actions,
  selectedIds,
  onSelectionChange,
  itemLabel = 'items',
}: BulkActionsProps<T>) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<BulkAction<T> | null>(null);

  const allSelected = items.length > 0 && selectedIds.size === items.length;
  const someSelected = selectedIds.size > 0 && selectedIds.size < items.length;

  const handleSelectAll = useCallback(() => {
    if (allSelected) {
      onSelectionChange(new Set());
    } else {
      onSelectionChange(new Set(items.map(getItemId)));
    }
  }, [allSelected, items, getItemId, onSelectionChange]);

  const handleClearSelection = () => {
    onSelectionChange(new Set());
  };

  const handleAction = async (action: BulkAction<T>) => {
    if (action.confirmMessage) {
      setConfirmAction(action);
      setIsDropdownOpen(false);
      return;
    }

    await executeAction(action);
  };

  const executeAction = async (action: BulkAction<T>) => {
    setIsProcessing(true);
    setError(null);
    setConfirmAction(null);

    try {
      const selectedItems = items.filter((item) =>
        selectedIds.has(getItemId(item))
      );
      await action.onAction(selectedItems);
      onSelectionChange(new Set()); // Clear selection after action
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setIsProcessing(false);
      setIsDropdownOpen(false);
    }
  };

  if (selectedIds.size === 0) {
    return null;
  }

  return (
    <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 mb-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {/* Select all checkbox */}
          <button
            onClick={handleSelectAll}
            className="flex items-center justify-center w-5 h-5 border-2 rounded transition-colors"
            style={{
              borderColor: allSelected || someSelected ? 'var(--primary)' : 'var(--border)',
              backgroundColor: allSelected ? 'var(--primary)' : 'transparent',
            }}
            aria-label={allSelected ? 'Deselect all' : 'Select all'}
          >
            {allSelected && <Check className="h-3 w-3 text-primary-foreground" />}
            {someSelected && (
              <div className="w-2 h-0.5 bg-primary rounded" />
            )}
          </button>

          <span className="text-sm font-medium">
            {selectedIds.size} {itemLabel} selected
          </span>

          <button
            onClick={handleClearSelection}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        </div>

        {/* Actions dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            disabled={isProcessing}
            className="flex items-center gap-2 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
          >
            {isProcessing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Actions
                <ChevronDown className="h-4 w-4" />
              </>
            )}
          </button>

          {isDropdownOpen && !isProcessing && (
            <div className="absolute right-0 top-full mt-1 w-48 bg-popover border rounded-lg shadow-lg z-50">
              {actions.map((action) => (
                <button
                  key={action.key}
                  onClick={() => handleAction(action)}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-accent first:rounded-t-lg last:rounded-b-lg ${
                    action.variant === 'danger' ? 'text-red-600 hover:bg-red-50' : ''
                  }`}
                >
                  {action.icon}
                  {action.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-center gap-2 mt-2 text-sm text-red-600">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      {/* Confirmation dialog */}
      {confirmAction && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background border rounded-lg p-6 max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-2">Confirm Action</h3>
            <p className="text-muted-foreground mb-4">
              {confirmAction.confirmMessage?.replace(
                '{count}',
                selectedIds.size.toString()
              )}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 border rounded-md hover:bg-accent"
              >
                Cancel
              </button>
              <button
                onClick={() => executeAction(confirmAction)}
                className={`px-4 py-2 rounded-md ${
                  confirmAction.variant === 'danger'
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-primary text-primary-foreground hover:bg-primary/90'
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Hook for managing bulk selection state
 */
export function useBulkSelection<T>(
  items: T[],
  getItemId: (item: T) => string
) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const toggleItem = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    setSelectedIds(new Set(items.map(getItemId)));
  }, [items, getItemId]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const isSelected = useCallback(
    (id: string) => selectedIds.has(id),
    [selectedIds]
  );

  return {
    selectedIds,
    setSelectedIds,
    toggleItem,
    selectAll,
    clearSelection,
    isSelected,
    selectedCount: selectedIds.size,
    allSelected: items.length > 0 && selectedIds.size === items.length,
  };
}

/**
 * Checkbox for individual item selection
 */
export function BulkSelectCheckbox({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onChange}
      disabled={disabled}
      className={`flex items-center justify-center w-4 h-4 border-2 rounded transition-colors ${
        checked
          ? 'bg-primary border-primary'
          : 'border-muted-foreground/50 hover:border-primary'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      aria-label={checked ? 'Deselect' : 'Select'}
      aria-checked={checked}
      role="checkbox"
    >
      {checked && <Check className="h-3 w-3 text-primary-foreground" />}
    </button>
  );
}

export default BulkActions;
