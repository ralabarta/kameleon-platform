/**
 * User Profile Page
 *
 * Main profile page showing user information with edit capabilities.
 */

'use client';

import { useState } from 'react';
import { ProfileShell } from '@/components/layout/profile-shell';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import {
  User,
  Mail,
  Phone,
  Briefcase,
  MapPin,
  Calendar,
  Globe,
  Github,
  Linkedin,
  Twitter,
  Edit2,
  Save,
  X,
  Camera,
  Languages,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

export default function ProfilePage() {
  const t = useTranslations();
  const [isEditing, setIsEditing] = useState(false);

  // Fetch profile data
  const { data: profile, isLoading, refetch } = trpc.profile.getMyProfile.useQuery();

  // Update profile mutation
  const updateProfile = trpc.profile.updateMyProfile.useMutation({
    onSuccess: () => {
      toast.success(t('profile.updateSuccess') || 'Profile updated successfully');
      setIsEditing(false);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    phone: '',
    mobile: '',
    jobTitle: '',
    department: '',
    company: '',
    location: '',
    city: '',
    country: '',
    timezone: '',
    birthDate: '',
    gender: '',
    languages: [] as string[],
    skills: [] as string[],
    linkedinUrl: '',
    twitterUrl: '',
    githubUrl: '',
    websiteUrl: '',
  });

  // Sync form data when entering edit mode
  const handleEdit = () => {
    if (profile) {
      setFormData({
        name: profile.name || '',
        bio: profile.bio || '',
        phone: profile.phone || '',
        mobile: profile.mobile || '',
        jobTitle: profile.jobTitle || '',
        department: profile.department || '',
        company: profile.company || '',
        location: profile.location || '',
        city: profile.city || '',
        country: profile.country || '',
        timezone: profile.timezone || '',
        birthDate: profile.birthDate ? new Date(profile.birthDate).toISOString().split('T')[0] : '',
        gender: profile.gender || '',
        languages: profile.languages || [],
        skills: profile.skills || [],
        linkedinUrl: profile.linkedinUrl || '',
        twitterUrl: profile.twitterUrl || '',
        githubUrl: profile.githubUrl || '',
        websiteUrl: profile.websiteUrl || '',
      });
    }
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const handleSave = async () => {
    await updateProfile.mutateAsync({
      name: formData.name || undefined,
      bio: formData.bio || null,
      phone: formData.phone || null,
      mobile: formData.mobile || null,
      jobTitle: formData.jobTitle || null,
      department: formData.department || null,
      company: formData.company || null,
      location: formData.location || null,
      city: formData.city || null,
      country: formData.country || null,
      timezone: formData.timezone || null,
      birthDate: formData.birthDate ? new Date(formData.birthDate).toISOString() : null,
      gender: formData.gender as 'male' | 'female' | 'other' | 'prefer_not_to_say' | null || null,
      languages: formData.languages,
      skills: formData.skills,
      linkedinUrl: formData.linkedinUrl || null,
      twitterUrl: formData.twitterUrl || null,
      githubUrl: formData.githubUrl || null,
      websiteUrl: formData.websiteUrl || null,
    });
  };

  const handleChange = (field: string, value: string | string[]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Handle skills/languages as comma-separated input
  const handleArrayChange = (field: 'skills' | 'languages', value: string) => {
    const array = value.split(',').map((s) => s.trim()).filter(Boolean);
    setFormData((prev) => ({ ...prev, [field]: array }));
  };

  if (isLoading) {
    return (
      <ProfileShell>
        <div className="page-padding">
          <div className="max-w-4xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-32 bg-muted rounded-lg" />
              <div className="h-64 bg-muted rounded-lg" />
              <div className="h-48 bg-muted rounded-lg" />
            </div>
          </div>
        </div>
      </ProfileShell>
    );
  }

  if (!profile) {
    return (
      <ProfileShell>
        <div className="page-padding">
          <div className="max-w-4xl mx-auto text-center py-12">
            <p className="text-muted-foreground">{t('profile.notFound') || 'Profile not found'}</p>
          </div>
        </div>
      </ProfileShell>
    );
  }

  return (
    <ProfileShell>
      <div className="page-padding">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                <User className="h-7 w-7" />
                {t('profile.title') || 'My Profile'}
              </h1>
              <p className="text-muted-foreground mt-1">
                {t('profile.subtitle') || 'Manage your personal information'}
              </p>
            </div>
            <div className="mt-4 sm:mt-0">
              {isEditing ? (
                <div className="flex gap-2">
                  <button
                    onClick={handleCancel}
                    className="flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-accent"
                  >
                    <X className="h-4 w-4" />
                    {t('buttons.cancel')}
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={updateProfile.isPending}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    {updateProfile.isPending ? t('labels.loading') : t('buttons.save')}
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleEdit}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                >
                  <Edit2 className="h-4 w-4" />
                  {t('buttons.edit')}
                </button>
              )}
            </div>
          </div>

          {/* Profile Header Card */}
          <div className="bg-card border rounded-lg p-6 mb-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              {/* Avatar */}
              <div className="relative">
                <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                  {profile.avatarUrl ? (
                    <Image
                      src={profile.avatarUrl}
                      alt={profile.name}
                      width={96}
                      height={96}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-12 w-12 text-primary" />
                  )}
                </div>
                {isEditing && (
                  <button className="absolute bottom-0 right-0 h-8 w-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center hover:bg-primary/90">
                    <Camera className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Basic Info */}
              <div className="flex-1 text-center sm:text-left">
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className="text-2xl font-bold bg-transparent border-b border-primary focus:outline-none w-full sm:w-auto"
                    placeholder={t('labels.name') || 'Name'}
                  />
                ) : (
                  <h2 className="text-2xl font-bold">{profile.name}</h2>
                )}
                <p className="text-muted-foreground flex items-center justify-center sm:justify-start gap-2 mt-1">
                  <Mail className="h-4 w-4" />
                  {profile.email}
                </p>
                {(profile.jobTitle || profile.company) && (
                  <p className="text-muted-foreground flex items-center justify-center sm:justify-start gap-2 mt-1">
                    <Briefcase className="h-4 w-4" />
                    {[profile.jobTitle, profile.company].filter(Boolean).join(' @ ')}
                  </p>
                )}
                {(profile.city || profile.country) && (
                  <p className="text-muted-foreground flex items-center justify-center sm:justify-start gap-2 mt-1">
                    <MapPin className="h-4 w-4" />
                    {[profile.city, profile.country].filter(Boolean).join(', ')}
                  </p>
                )}
              </div>
            </div>

            {/* Bio */}
            <div className="mt-6">
              <label className="block text-sm font-medium mb-2">{t('profile.bio') || 'About'}</label>
              {isEditing ? (
                <textarea
                  value={formData.bio}
                  onChange={(e) => handleChange('bio', e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder={t('profile.bioPlaceholder') || 'Tell us about yourself...'}
                />
              ) : (
                <p className="text-muted-foreground">
                  {profile.bio || t('profile.noBio') || 'No bio added yet.'}
                </p>
              )}
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Personal Information */}
            <div className="bg-card border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <User className="h-5 w-5" />
                {t('profile.personalInfo') || 'Personal Information'}
              </h3>
              <div className="space-y-4">
                <FormField
                  icon={<Phone className="h-4 w-4" />}
                  label={t('profile.phone') || 'Phone'}
                  value={formData.phone}
                  displayValue={profile.phone}
                  isEditing={isEditing}
                  onChange={(v) => handleChange('phone', v)}
                  placeholder="+1 234 567 8900"
                />
                <FormField
                  icon={<Phone className="h-4 w-4" />}
                  label={t('profile.mobile') || 'Mobile'}
                  value={formData.mobile}
                  displayValue={profile.mobile}
                  isEditing={isEditing}
                  onChange={(v) => handleChange('mobile', v)}
                  placeholder="+1 234 567 8900"
                />
                <FormField
                  icon={<Calendar className="h-4 w-4" />}
                  label={t('profile.birthDate') || 'Birth Date'}
                  value={formData.birthDate}
                  displayValue={profile.birthDate ? new Date(profile.birthDate).toLocaleDateString() : null}
                  isEditing={isEditing}
                  onChange={(v) => handleChange('birthDate', v)}
                  type="date"
                />
                <div>
                  <label className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <User className="h-4 w-4" />
                    {t('profile.gender') || 'Gender'}
                  </label>
                  {isEditing ? (
                    <select
                      value={formData.gender}
                      onChange={(e) => handleChange('gender', e.target.value)}
                      className="w-full px-3 py-2 border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="">{t('profile.selectGender') || 'Select gender'}</option>
                      <option value="male">{t('profile.genderMale') || 'Male'}</option>
                      <option value="female">{t('profile.genderFemale') || 'Female'}</option>
                      <option value="other">{t('profile.genderOther') || 'Other'}</option>
                      <option value="prefer_not_to_say">{t('profile.genderPreferNot') || 'Prefer not to say'}</option>
                    </select>
                  ) : (
                    <p className="font-medium">
                      {profile.gender ? t(`profile.gender${profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1)}`) || profile.gender : '-'}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Professional Information */}
            <div className="bg-card border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Briefcase className="h-5 w-5" />
                {t('profile.professionalInfo') || 'Professional Information'}
              </h3>
              <div className="space-y-4">
                <FormField
                  icon={<Briefcase className="h-4 w-4" />}
                  label={t('profile.jobTitle') || 'Job Title'}
                  value={formData.jobTitle}
                  displayValue={profile.jobTitle}
                  isEditing={isEditing}
                  onChange={(v) => handleChange('jobTitle', v)}
                  placeholder="Software Engineer"
                />
                <FormField
                  icon={<Briefcase className="h-4 w-4" />}
                  label={t('profile.department') || 'Department'}
                  value={formData.department}
                  displayValue={profile.department}
                  isEditing={isEditing}
                  onChange={(v) => handleChange('department', v)}
                  placeholder="Engineering"
                />
                <FormField
                  icon={<Briefcase className="h-4 w-4" />}
                  label={t('profile.company') || 'Company'}
                  value={formData.company}
                  displayValue={profile.company}
                  isEditing={isEditing}
                  onChange={(v) => handleChange('company', v)}
                  placeholder="Acme Inc."
                />
                <FormField
                  icon={<MapPin className="h-4 w-4" />}
                  label={t('profile.city') || 'City'}
                  value={formData.city}
                  displayValue={profile.city}
                  isEditing={isEditing}
                  onChange={(v) => handleChange('city', v)}
                  placeholder="San Francisco"
                />
                <FormField
                  icon={<Globe className="h-4 w-4" />}
                  label={t('profile.country') || 'Country'}
                  value={formData.country}
                  displayValue={profile.country}
                  isEditing={isEditing}
                  onChange={(v) => handleChange('country', v)}
                  placeholder="United States"
                />
              </div>
            </div>

            {/* Skills & Languages */}
            <div className="bg-card border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                {t('profile.skillsLanguages') || 'Skills & Languages'}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <Languages className="h-4 w-4" />
                    {t('profile.languages') || 'Languages'}
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.languages.join(', ')}
                      onChange={(e) => handleArrayChange('languages', e.target.value)}
                      className="w-full px-3 py-2 border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="English, Spanish, French"
                    />
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {profile.languages && profile.languages.length > 0 ? (
                        profile.languages.map((lang) => (
                          <span key={lang} className="px-2 py-1 bg-primary/10 text-primary rounded-full text-sm">
                            {lang}
                          </span>
                        ))
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <Sparkles className="h-4 w-4" />
                    {t('profile.skills') || 'Skills'}
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.skills.join(', ')}
                      onChange={(e) => handleArrayChange('skills', e.target.value)}
                      className="w-full px-3 py-2 border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="React, TypeScript, Node.js"
                    />
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {profile.skills && profile.skills.length > 0 ? (
                        profile.skills.map((skill) => (
                          <span key={skill} className="px-2 py-1 bg-accent text-accent-foreground rounded-full text-sm">
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Social Links */}
            <div className="bg-card border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Globe className="h-5 w-5" />
                {t('profile.socialLinks') || 'Social Links'}
              </h3>
              <div className="space-y-4">
                <FormField
                  icon={<Linkedin className="h-4 w-4" />}
                  label="LinkedIn"
                  value={formData.linkedinUrl}
                  displayValue={profile.linkedinUrl}
                  isEditing={isEditing}
                  onChange={(v) => handleChange('linkedinUrl', v)}
                  placeholder="https://linkedin.com/in/username"
                  isUrl
                />
                <FormField
                  icon={<Twitter className="h-4 w-4" />}
                  label="Twitter / X"
                  value={formData.twitterUrl}
                  displayValue={profile.twitterUrl}
                  isEditing={isEditing}
                  onChange={(v) => handleChange('twitterUrl', v)}
                  placeholder="https://twitter.com/username"
                  isUrl
                />
                <FormField
                  icon={<Github className="h-4 w-4" />}
                  label="GitHub"
                  value={formData.githubUrl}
                  displayValue={profile.githubUrl}
                  isEditing={isEditing}
                  onChange={(v) => handleChange('githubUrl', v)}
                  placeholder="https://github.com/username"
                  isUrl
                />
                <FormField
                  icon={<Globe className="h-4 w-4" />}
                  label={t('profile.website') || 'Website'}
                  value={formData.websiteUrl}
                  displayValue={profile.websiteUrl}
                  isEditing={isEditing}
                  onChange={(v) => handleChange('websiteUrl', v)}
                  placeholder="https://mywebsite.com"
                  isUrl
                />
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="mt-6 flex flex-wrap gap-4">
            <Link
              href="/profile/preferences"
              className="flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-accent transition-colors"
            >
              {t('nav.preferences')}
            </Link>
            <Link
              href="/profile/security"
              className="flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-accent transition-colors"
            >
              {t('nav.security')}
            </Link>
          </div>

          {/* Last Updated */}
          <div className="mt-6 text-sm text-muted-foreground text-center">
            {t('profile.lastUpdated') || 'Last updated'}: {new Date(profile.updatedAt).toLocaleDateString()}
          </div>
        </div>
      </div>
    </ProfileShell>
  );
}

// Form Field Component
function FormField({
  icon,
  label,
  value,
  displayValue,
  isEditing,
  onChange,
  placeholder,
  type = 'text',
  isUrl = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  displayValue: string | null | undefined;
  isEditing: boolean;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  isUrl?: boolean;
}) {
  return (
    <div>
      <label className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
        {icon}
        {label}
      </label>
      {isEditing ? (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
          placeholder={placeholder}
        />
      ) : isUrl && displayValue ? (
        <a
          href={displayValue}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary hover:underline truncate block"
        >
          {displayValue.replace(/^https?:\/\//, '')}
        </a>
      ) : (
        <p className="font-medium">{displayValue || '-'}</p>
      )}
    </div>
  );
}
