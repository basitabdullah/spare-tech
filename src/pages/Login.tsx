// filepath: src/pages/Login.tsx
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, LayoutDashboard, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getFirebaseAuthErrorMessage } from '../lib/firebaseAuthErrors';

type AuthMode = 'login' | 'signup';

export default function Login() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const { user, isAdmin, loading: authLoading, login, signup, resetPassword } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const nextMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';
    setMode(nextMode);
  }, [searchParams]);

  useEffect(() => {
    setError('');
    setSuccessMessage('');
  }, [mode]);

  const heading = useMemo(
    () =>
      mode === 'login'
        ? {
            title: 'Welcome back',
            subtitle: 'Sign in to continue to your account or admin dashboard.',
            button: 'Sign In',
          }
        : {
            title: 'Create your account',
            subtitle:
              'New accounts are created as regular users. Admin access is assigned from Firestore.',
            button: 'Create Account',
          },
    [mode]
  );

  const switchMode = (nextMode: AuthMode) => {
    setSearchParams(nextMode === 'signup' ? { mode: 'signup' } : {});
  };

  const continueBrowsing = () => {
    navigate(isAdmin ? '/admin/products' : '/');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const resolvedRole = mode === 'login' ? await login(email, password) : await signup(email, password);
      navigate(resolvedRole === 'admin' ? '/admin/products' : '/');
    } catch (err: unknown) {
      setError(getFirebaseAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setSuccessMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your email address first to reset your password.');
      return;
    }

    setResetLoading(true);

    try {
      await resetPassword(trimmedEmail);
      setSuccessMessage('Password reset email sent. Check your inbox/spam.');
    } catch (err: unknown) {
      setError(getFirebaseAuthErrorMessage(err));
    } finally {
      setResetLoading(false);
    }
  };

  if (!authLoading && user) {
    return <Navigate to={isAdmin ? '/admin/products' : '/'} replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-8 sm:py-12">
      <div className="grid w-full max-w-5xl gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-8">
        <div className="hidden rounded-[2rem] bg-gray-900 p-10 text-white shadow-2xl lg:block">
          <img
            src="/Screenshot_2026-04-06_220508.png"
            alt="SpareTech logo"
            className="mb-8 h-16 w-16 rounded-2xl object-cover shadow-lg"
          />
          <h1 className="max-w-md text-4xl font-bold leading-tight">
            SpareTech accounts for admins and everyday shoppers.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-gray-300">
            Admins can manage products, record sales, and open the dashboard. Regular users can
            sign up, log in, and browse the storefront normally.
          </p>

          <div className="mt-10 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="mb-3 flex items-center gap-3">
                <LayoutDashboard className="h-5 w-5 text-blue-300" />
                <p className="font-semibold">Admin access</p>
              </div>
              <p className="break-words text-sm text-gray-300">
                Admin access is controlled by the Firestore `users/{'{uid}'}.role` field.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="mb-3 flex items-center gap-3">
                <UserRound className="h-5 w-5 text-green-300" />
                <p className="font-semibold">User access</p>
              </div>
              <p className="text-sm text-gray-300">
                New signups become regular users automatically and can browse the public store.
              </p>
            </div>
          </div>
        </div>

        <div className="w-full min-w-0 rounded-[1.5rem] bg-white p-6 shadow-xl sm:rounded-[2rem] sm:p-10">
          <div className="mb-6 text-center sm:mb-8 lg:text-left">
            <img
              src="/Screenshot_2026-04-06_220508.png"
              alt="SpareTech logo"
              className="mx-auto mb-4 h-14 w-14 rounded-2xl object-cover shadow-md sm:h-16 sm:w-16 lg:mx-0"
            />
            <div className="mb-5 flex w-full rounded-full bg-gray-100 p-1 sm:mb-6 sm:inline-flex sm:w-auto">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`min-h-[44px] flex-1 rounded-full px-5 py-2 text-sm font-semibold transition sm:flex-none ${
                  mode === 'login' ? 'bg-gray-900 text-white' : 'text-gray-600'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`min-h-[44px] flex-1 rounded-full px-5 py-2 text-sm font-semibold transition sm:flex-none ${
                  mode === 'signup' ? 'bg-gray-900 text-white' : 'text-gray-600'
                }`}
              >
                Sign Up
              </button>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">{heading.title}</h2>
            <p className="mt-2 text-sm text-gray-600 sm:text-base">{heading.subtitle}</p>
          </div>

          {error && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
              <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" />
              <p className="min-w-0 break-words text-sm text-red-700">{error}</p>
            </div>
          )}

          {successMessage && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600" />
              <p className="min-w-0 break-words text-sm text-green-700">{successMessage}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-gray-700">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="min-h-[44px] w-full rounded-2xl border border-gray-300 px-4 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                placeholder="admin@example.com"
              />
            </div>

            <div>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={loading || resetLoading}
                    className="inline-flex min-h-[44px] items-center text-sm font-medium text-blue-600 transition hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {resetLoading ? 'Sending reset email...' : 'Forgot password?'}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="min-h-[44px] w-full rounded-2xl border border-gray-300 px-4 py-3 pr-14 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-1 top-1/2 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-xl text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="min-h-[44px] w-full rounded-2xl border border-gray-300 px-4 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  placeholder="Repeat your password"
                />
                <p className="mt-3 break-words text-xs text-gray-500">
                  Need admin access? After signup, set your `users/{'{uid}'}.role` to `admin` in Firestore.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || resetLoading}
              className="min-h-[48px] w-full rounded-2xl bg-blue-600 px-4 py-3 text-base font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Please wait...' : heading.button}
            </button>
          </form>

          <div className="mt-6 flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-between sm:gap-3">
            <button
              type="button"
              onClick={continueBrowsing}
              className="inline-flex min-h-[44px] items-center justify-center text-sm font-medium text-gray-500 hover:text-gray-700"
            >
              Continue browsing
            </button>
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center justify-center text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
