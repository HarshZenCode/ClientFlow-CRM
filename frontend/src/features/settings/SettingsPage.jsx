import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { authApi } from '../../api/services.js';
import { normalizeError } from '../../api/client.js';
import { useAuth } from '../../hooks/AuthContext.jsx';
import { getDefaultPageSize, getThemePreference, setDefaultPageSize, setThemePreference } from '../../hooks/useTheme.js';
import { Button, Card, FormError, Input, PageHeader, Select } from '../../components/ui/index.jsx';
import { applyServerErrors } from '../../utils/form.js';

const profileSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(120),
  email: z.string().trim().email('Enter a valid email address').max(255),
  phone: z.string().trim().max(30).optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: z.string().min(10, 'Use at least 10 characters').max(72),
  confirmPassword: z.string(),
}).refine((v) => v.newPassword === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [theme, setTheme] = useState(getThemePreference);
  const [pageSize, setPageSize] = useState(getDefaultPageSize);

  const profile = useForm({ resolver: zodResolver(profileSchema), defaultValues: { fullName: '', email: '', phone: '' } });
  const password = useForm({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });

  useEffect(() => {
    if (user) profile.reset({ fullName: user.fullName, email: user.email, phone: user.phone || '' });
  }, [user, profile.reset]);

  const saveProfile = async (values) => {
    try {
      await authApi.updateProfile({ ...values, phone: values.phone || null });
      await refreshUser();
      toast.success('Profile saved');
    } catch (err) {
      if (!applyServerErrors(profile.setError, err, ['fullName', 'email', 'phone'])) toast.error(err.message);
    }
  };

  const changePassword = async (values) => {
    try {
      await authApi.changePassword({ currentPassword: values.currentPassword, newPassword: values.newPassword });
      password.reset();
      toast.success('Password changed. Other sessions have been signed out.');
    } catch (err) {
      if (!applyServerErrors(password.setError, err, ['currentPassword', 'newPassword'])) {
        password.setError('root', { message: normalizeError(err).message });
      }
    }
  };

  return (
    <>
      <PageHeader title="Settings" description="Your profile, password and workspace preferences." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-sm font-semibold">Profile</h2>
          <p className="mb-4 text-xs text-muted">Shown on records you own and in the activity history.</p>
          <form onSubmit={profile.handleSubmit(saveProfile)} noValidate className="space-y-4">
            <Input label="Full name" error={profile.formState.errors.fullName?.message} {...profile.register('fullName')} />
            <Input label="Email" type="email" error={profile.formState.errors.email?.message} {...profile.register('email')} />
            <Input label="Phone" error={profile.formState.errors.phone?.message} {...profile.register('phone')} />
            <div className="flex justify-end"><Button type="submit" loading={profile.formState.isSubmitting}>Save profile</Button></div>
          </form>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold">Change password</h2>
          <p className="mb-4 text-xs text-muted">Changing your password signs out your other sessions.</p>
          <form onSubmit={password.handleSubmit(changePassword)} noValidate className="space-y-4">
            <FormError message={password.formState.errors.root?.message} />
            <Input label="Current password" type="password" autoComplete="current-password" error={password.formState.errors.currentPassword?.message} {...password.register('currentPassword')} />
            <Input label="New password" type="password" autoComplete="new-password" hint="At least 10 characters" error={password.formState.errors.newPassword?.message} {...password.register('newPassword')} />
            <Input label="Confirm new password" type="password" autoComplete="new-password" error={password.formState.errors.confirmPassword?.message} {...password.register('confirmPassword')} />
            <div className="flex justify-end"><Button type="submit" loading={password.formState.isSubmitting}>Update password</Button></div>
          </form>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold">Appearance and lists</h2>
          <p className="mb-4 text-xs text-muted">Stored on this device only. These preferences contain no personal data.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Theme" value={theme} onChange={(e) => { setTheme(e.target.value); setThemePreference(e.target.value); }}
              options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
            <Select label="Rows per page" value={pageSize} onChange={(e) => { const v = Number(e.target.value); setPageSize(v); setDefaultPageSize(v); }}
              options={[{ value: 10, label: '10' }, { value: 20, label: '20' }, { value: 50, label: '50' }]} />
          </div>
        </Card>
      </div>
    </>
  );
}
