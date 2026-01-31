'use client';

import { useState } from 'react';
import { CreditCard, Eye, EyeOff, Check, X, Loader2, RefreshCw } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';

export function StripeSettingsSection() {
  const [showSecrets, setShowSecrets] = useState(false);
  const [secretKey, setSecretKey] = useState('');
  const [publishableKey, setPublishableKey] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [hasChanges, setHasChanges] = useState(false);

  const { data: stripeSettings, isLoading, refetch } = trpc.superadmin.getStripeSettings.useQuery();

  const updateMutation = trpc.superadmin.updateStripeSettings.useMutation({
    onSuccess: () => {
      toast.success('Stripe settings updated');
      setHasChanges(false);
      setSecretKey('');
      setPublishableKey('');
      setWebhookSecret('');
      refetch();
    },
    onError: (err) => {
      toast.error(`Failed to update: ${err.message}`);
    },
  });

  const testMutation = trpc.superadmin.testStripeConnection.useMutation({
    onSuccess: (result) => {
      if (result.success) {
        toast.success(`Connection successful (${result.mode} mode)`);
      } else {
        toast.error(`Connection failed: ${result.message}`);
      }
    },
    onError: (err) => {
      toast.error(`Test failed: ${err.message}`);
    },
  });

  const handleSave = () => {
    const updates: { secretKey?: string; publishableKey?: string; webhookSecret?: string } = {};
    
    if (secretKey) updates.secretKey = secretKey;
    if (publishableKey) updates.publishableKey = publishableKey;
    if (webhookSecret) updates.webhookSecret = webhookSecret;

    if (Object.keys(updates).length === 0) {
      toast.error('No changes to save');
      return;
    }

    updateMutation.mutate(updates);
  };

  const handleTest = () => {
    testMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="bg-card border rounded-lg p-6 animate-pulse">
        <div className="h-6 bg-muted rounded w-40 mb-4"></div>
        <div className="h-10 bg-muted rounded w-full mb-3"></div>
        <div className="h-10 bg-muted rounded w-full mb-3"></div>
        <div className="h-10 bg-muted rounded w-full"></div>
      </div>
    );
  }

  return (
    <div className="bg-card border rounded-lg">
      <div className="p-4 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Stripe Configuration</h2>
        </div>
        <div className="flex items-center gap-2">
          {stripeSettings?.enabled ? (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
              <Check className="h-3 w-3 mr-1" />
              Connected ({stripeSettings.mode})
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400">
              <X className="h-3 w-3 mr-1" />
              Not Configured
            </span>
          )}
        </div>
      </div>

      <div className="p-6 space-y-4">
        <p className="text-sm text-muted-foreground">
          Configure your Stripe API keys to enable billing features. Use test keys for development and live keys for production.
        </p>

        {/* Secret Key */}
        <div>
          <label className="block text-sm font-medium mb-1">Secret Key</label>
          <div className="relative">
            <input
              type={showSecrets ? 'text' : 'password'}
              value={secretKey}
              onChange={(e) => {
                setSecretKey(e.target.value);
                setHasChanges(true);
              }}
              placeholder={stripeSettings?.secretKey || 'sk_test_...'}
              className="w-full px-3 py-2 pr-10 border rounded-md bg-background font-mono text-sm"
            />
            <button
              type="button"
              onClick={() => setShowSecrets(!showSecrets)}
              className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
            >
              {showSecrets ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Starts with <code className="bg-muted px-1 rounded">sk_test_</code> or <code className="bg-muted px-1 rounded">sk_live_</code>
          </p>
        </div>

        {/* Publishable Key */}
        <div>
          <label className="block text-sm font-medium mb-1">Publishable Key</label>
          <input
            type="text"
            value={publishableKey}
            onChange={(e) => {
              setPublishableKey(e.target.value);
              setHasChanges(true);
            }}
            placeholder={stripeSettings?.publishableKey || 'pk_test_...'}
            className="w-full px-3 py-2 border rounded-md bg-background font-mono text-sm"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Used for frontend Stripe Elements (optional for Checkout-only flow)
          </p>
        </div>

        {/* Webhook Secret */}
        <div>
          <label className="block text-sm font-medium mb-1">Webhook Secret</label>
          <div className="relative">
            <input
              type={showSecrets ? 'text' : 'password'}
              value={webhookSecret}
              onChange={(e) => {
                setWebhookSecret(e.target.value);
                setHasChanges(true);
              }}
              placeholder={stripeSettings?.webhookSecret || 'whsec_...'}
              className="w-full px-3 py-2 pr-10 border rounded-md bg-background font-mono text-sm"
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            From Stripe Dashboard → Developers → Webhooks. Endpoint: <code className="bg-muted px-1 rounded">/api/webhooks/stripe</code>
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-4 border-t">
          <button
            onClick={handleTest}
            disabled={testMutation.isLoading}
            className="flex items-center gap-2 px-4 py-2 text-sm border rounded-md hover:bg-accent disabled:opacity-50"
          >
            {testMutation.isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Test Connection
          </button>

          <button
            onClick={handleSave}
            disabled={!hasChanges || updateMutation.isLoading}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 text-sm"
          >
            {updateMutation.isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
