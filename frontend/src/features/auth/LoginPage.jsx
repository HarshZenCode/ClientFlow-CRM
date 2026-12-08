import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../hooks/AuthContext.jsx';
import { Button, FormError, Input } from '../../components/ui/index.jsx';
import { IMAGES } from '../../config/images.js';

const schema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const homeFor = (user) => (user?.role === 'ADMIN' ? '/admin' : '/dashboard');

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  if (user) return <Navigate to={location.state?.from || homeFor(user)} replace />;

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const me = await login(values.email, values.password);
      navigate(location.state?.from || homeFor(me), { replace: true });
    } catch (err) {
      setServerError(err.message);
    }
  };

  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img src={IMAGES.loginSide} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-polar-1/95 via-polar-1/60 to-polar-1/20" />
        <div className="relative flex h-full flex-col justify-between p-12 text-snow-0">
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-xs font-bold text-ink">CF</span>
            ClientFlow CRM
          </Link>
          <div>
            <h2 className="max-w-md text-3xl font-semibold tracking-tight">Your pipeline, always in view.</h2>
            <p className="mt-3 max-w-md text-snow-2">Pick up where you left off. Your leads, deals and tasks are waiting.</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center lg:text-left">
            <Link to="/" className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-sm font-bold text-ink lg:mx-0">CF</Link>
            <h1 className="text-2xl font-semibold text-text">Sign in</h1>
            <p className="mt-1 text-sm text-muted">Use the account your administrator created for you.</p>
          </div>
          <div className="card p-6 shadow-sm">
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4" aria-label="Sign in">
              <FormError message={serverError} />
              <Input id="email" label="Email" type="email" autoComplete="username" autoFocus
                error={errors.email?.message} {...register('email')} />
              <Input id="password" label="Password" type="password" autoComplete="current-password"
                error={errors.password?.message} {...register('password')} />
              <Button type="submit" className="w-full" loading={isSubmitting}>Sign in</Button>
            </form>
          </div>
          <p className="mt-6 text-center text-xs text-muted">
            Need an account? Contact your administrator or <Link to="/contact" className="text-primary hover:underline">reach out to us</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
