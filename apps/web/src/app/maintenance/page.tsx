/**
 * Maintenance Page
 * 
 * Displayed when the platform is in maintenance mode.
 * SuperAdmins can bypass this page.
 */

import { Wrench, Clock, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

export default async function MaintenancePage() {
  const t = await getTranslations('maintenance');

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-orange-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        {/* Icon */}
        <div className="mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-orange-100 dark:bg-orange-900/30 rounded-full">
            <Wrench className="w-12 h-12 text-orange-600 dark:text-orange-400 animate-pulse" />
          </div>
        </div>

        {/* Title */}
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
          {t('title')}
        </h1>

        {/* Description */}
        <p className="text-gray-600 dark:text-gray-300 mb-8">
          {t('description')}
        </p>

        {/* Status Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-8">
          <div className="flex items-center justify-center gap-2 text-orange-600 dark:text-orange-400 mb-4">
            <Clock className="w-5 h-5" />
            <span className="font-medium">{t('status')}</span>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {t('checkBack')}
          </p>
        </div>

        {/* SuperAdmin Link */}
        <div className="text-sm text-gray-500 dark:text-gray-400">
          <span>{t('adminAccess')} </span>
          <Link 
            href="/login" 
            className="text-orange-600 dark:text-orange-400 hover:underline inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3 h-3" />
            {t('loginLink')}
          </Link>
        </div>
      </div>
    </div>
  );
}
