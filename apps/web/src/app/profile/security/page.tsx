'use client';

/**
 * Security Settings Page
 *
 * Allows users to manage their security settings:
 * - MFA (Two-Factor Authentication) setup/disable
 * - Backup codes
 * - Password change
 */

import { useState } from 'react';
import { Shield, Key, Smartphone, Copy, Check, Eye, EyeOff, AlertTriangle, RefreshCw } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { ProfileShell } from '@/components/layout/profile-shell';

export default function SecuritySettingsPage() {


  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [mfaToken, setMfaToken] = useState('');
  const [showMfaSetup, setShowMfaSetup] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Queries
  const { data: mfaStatus, refetch: refetchMfaStatus } = trpc.mfa.status.useQuery();
  const { data: mfaSetupData, refetch: refetchSetup } = trpc.mfa.setup.useQuery(undefined, {
    enabled: showMfaSetup,
  });

  // Mutations
  const activateMfa = trpc.mfa.activate.useMutation({
    onSuccess: (data) => {
      if (data.backupCodes) {
        setBackupCodes(data.backupCodes);
      }
      setShowMfaSetup(false);
      setMfaToken('');
      refetchMfaStatus();
      toast.success('Two-factor authentication enabled!');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const disableMfa = trpc.mfa.disable.useMutation({
    onSuccess: () => {
      setMfaToken('');
      setBackupCodes([]);
      refetchMfaStatus();
      toast.success('Two-factor authentication disabled');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const regenerateBackupCodes = trpc.mfa.regenerateBackupCodes.useMutation({
    onSuccess: (data) => {
      setBackupCodes(data.backupCodes);
      setMfaToken('');
      toast.success('Backup codes regenerated');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const changePassword = trpc.passwordReset.changePassword.useMutation({
    onSuccess: () => {
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed successfully');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleActivateMfa = () => {
    if (mfaToken.length !== 6) {
      toast.error('Please enter a 6-digit code');
      return;
    }
    activateMfa.mutate({ token: mfaToken });
  };

  const handleDisableMfa = () => {
    if (mfaToken.length !== 6) {
      toast.error('Please enter a 6-digit code');
      return;
    }
    disableMfa.mutate({ token: mfaToken });
  };

  const handleRegenerateBackupCodes = () => {
    if (mfaToken.length !== 6) {
      toast.error('Please enter a 6-digit code');
      return;
    }
    regenerateBackupCodes.mutate({ token: mfaToken });
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    changePassword.mutate({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    });
  };

  const copyBackupCodes = () => {
    navigator.clipboard.writeText(backupCodes.join('\n'));
    setCopiedCodes(true);
    setTimeout(() => setCopiedCodes(false), 2000);
    toast.success('Backup codes copied to clipboard');
  };

  return (
    <ProfileShell>
      <div className="p-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <Shield className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Security Settings</h1>
            <p className="text-muted-foreground">
              Manage your account security and authentication methods
            </p>
          </div>
        </div>

        {/* Two-Factor Authentication Section */}
        <div className="bg-card border rounded-lg p-6 mb-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-primary/10 rounded-lg">
              <Smartphone className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-semibold mb-1">Two-Factor Authentication</h2>
              <p className="text-muted-foreground text-sm mb-4">
                Add an extra layer of security to your account using an authenticator app.
              </p>

              {mfaStatus?.enabled ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-green-600">
                    <Check className="h-5 w-5" />
                    <span className="font-medium">Two-factor authentication is enabled</span>
                  </div>

                  {/* Disable MFA */}
                  <div className="border-t pt-4 mt-4">
                    <h3 className="font-medium mb-2">Disable Two-Factor Authentication</h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      Enter your current authenticator code to disable 2FA.
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="000000"
                        maxLength={6}
                        value={mfaToken}
                        onChange={(e) => setMfaToken(e.target.value.replace(/\D/g, ''))}
                        className="w-32 px-3 py-2 border rounded-md text-center font-mono text-lg tracking-widest"
                      />
                      <button
                        onClick={handleDisableMfa}
                        disabled={disableMfa.isPending}
                        className="px-4 py-2 bg-destructive text-destructive-foreground rounded-md hover:bg-destructive/90 disabled:opacity-50"
                      >
                        {disableMfa.isPending ? 'Disabling...' : 'Disable 2FA'}
                      </button>
                    </div>
                  </div>

                  {/* Regenerate Backup Codes */}
                  <div className="border-t pt-4 mt-4">
                    <h3 className="font-medium mb-2 flex items-center gap-2">
                      <RefreshCw className="h-4 w-4" />
                      Regenerate Backup Codes
                    </h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      Generate new backup codes. This will invalidate your existing codes.
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="000000"
                        maxLength={6}
                        value={mfaToken}
                        onChange={(e) => setMfaToken(e.target.value.replace(/\D/g, ''))}
                        className="w-32 px-3 py-2 border rounded-md text-center font-mono text-lg tracking-widest"
                      />
                      <button
                        onClick={handleRegenerateBackupCodes}
                        disabled={regenerateBackupCodes.isPending}
                        className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 disabled:opacity-50"
                      >
                        {regenerateBackupCodes.isPending ? 'Regenerating...' : 'Regenerate Codes'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-amber-600">
                    <AlertTriangle className="h-5 w-5" />
                    <span className="font-medium">Two-factor authentication is not enabled</span>
                  </div>

                  {!showMfaSetup ? (
                    <button
                      onClick={() => {
                        setShowMfaSetup(true);
                        refetchSetup();
                      }}
                      className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                    >
                      Enable Two-Factor Authentication
                    </button>
                  ) : (
                    <div className="space-y-4 border-t pt-4">
                      <h3 className="font-medium">Set up authenticator app</h3>
                      <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                        <li>Install an authenticator app (Google Authenticator, Authy, etc.)</li>
                        <li>Scan the QR code below with your app</li>
                        <li>Enter the 6-digit code from your app to verify</li>
                      </ol>

                      {mfaSetupData?.qrCodeDataUrl && (
                        <div className="flex justify-center p-4 bg-white rounded-lg">
                          <img
                            src={mfaSetupData.qrCodeDataUrl}
                            alt="QR Code for 2FA setup"
                            className="w-48 h-48"
                          />
                        </div>
                      )}

                      {mfaSetupData?.secret && (
                        <div className="text-center">
                          <p className="text-xs text-muted-foreground mb-1">
                            Or enter this code manually:
                          </p>
                          <code className="text-sm bg-muted px-2 py-1 rounded font-mono">
                            {mfaSetupData.secret}
                          </code>
                        </div>
                      )}

                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium">Verification Code</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="000000"
                            maxLength={6}
                            value={mfaToken}
                            onChange={(e) => setMfaToken(e.target.value.replace(/\D/g, ''))}
                            className="w-32 px-3 py-2 border rounded-md text-center font-mono text-lg tracking-widest"
                          />
                          <button
                            onClick={handleActivateMfa}
                            disabled={activateMfa.isPending || mfaToken.length !== 6}
                            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                          >
                            {activateMfa.isPending ? 'Verifying...' : 'Verify & Enable'}
                          </button>
                        </div>
                      </div>

                      <button
                        onClick={() => setShowMfaSetup(false)}
                        className="text-sm text-muted-foreground hover:underline"
                      >
                        Cancel setup
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Backup Codes Display */}
              {backupCodes.length > 0 && (
                <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                    <div className="flex-1">
                      <h3 className="font-semibold text-amber-900">Save your backup codes</h3>
                      <p className="text-sm text-amber-700 mb-3">
                        Store these codes in a safe place. You can use them to access your account if you lose your authenticator device.
                      </p>
                      <div className="grid grid-cols-2 gap-2 mb-3">
                        {backupCodes.map((code, i) => (
                          <code key={i} className="bg-white px-3 py-1.5 rounded text-sm font-mono text-center border">
                            {code}
                          </code>
                        ))}
                      </div>
                      <button
                        onClick={copyBackupCodes}
                        className="flex items-center gap-2 text-sm text-amber-700 hover:text-amber-900"
                      >
                        {copiedCodes ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        {copiedCodes ? 'Copied!' : 'Copy all codes'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tenant MFA Policy */}
              {mfaStatus?.tenantPolicy?.required && (
                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-700">
                    <strong>Note:</strong> Your organization requires two-factor authentication for all users.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Password Change Section */}
        <div className="bg-card border rounded-lg p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-primary/10 rounded-lg">
              <Key className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-semibold mb-1">Change Password</h2>
              <p className="text-muted-foreground text-sm mb-4">
                Update your password regularly to keep your account secure.
              </p>

              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label htmlFor="currentPassword" className="block text-sm font-medium mb-1">
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      id="currentPassword"
                      type={showPassword ? 'text' : 'password'}
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                      className="w-full px-3 py-2 border rounded-md pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="newPassword" className="block text-sm font-medium mb-1">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="newPassword"
                      type={showNewPassword ? 'text' : 'password'}
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      className="w-full px-3 py-2 border rounded-md pr-10"
                      required
                      minLength={8}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Minimum 8 characters</p>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium mb-1">
                    Confirm New Password
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={changePassword.isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {changePassword.isPending ? 'Changing...' : 'Change Password'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
    </ProfileShell>
  );
}
