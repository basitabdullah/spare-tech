// filepath: src/pages/Login.tsx
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, LayoutDashboard, UserRound } from 'lucide-react';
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
  const [loading, setLoading] = useState(false);

  const { user, isAdmin, loading: authLoading, login, signup } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const nextMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';
    setMode(nextMode);
  }, [searchParams]);

  useEffect(() => {
    setError('');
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

  if (!authLoading && user) {
    return <Navigate to={isAdmin ? '/admin/products' : '/'} replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-12">
      <div className="grid w-full max-w-5xl gap-8 lg:grid-cols-[1.1fr_0.9fr]">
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
              <p className="text-sm text-gray-300">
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

        <div className="w-full rounded-[2rem] bg-white p-8 shadow-xl sm:p-10">
          <div className="mb-8 text-center lg:text-left">
            <img
              src="/Screenshot_2026-04-06_220508.png"
              alt="SpareTech logo"
              className="mx-auto mb-4 h-16 w-16 rounded-2xl object-cover shadow-md lg:mx-0"
            />
            <div className="mb-6 inline-flex rounded-full bg-gray-100 p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  mode === 'login' ? 'bg-gray-900 text-white' : 'text-gray-600'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  mode === 'signup' ? 'bg-gray-900 text-white' : 'text-gray-600'
                }`}
              >
                Sign Up
              </button>
            </div>
            <h2 className="text-3xl font-bold text-gray-900">{heading.title}</h2>
            <p className="mt-2 text-gray-600">{heading.subtitle}</p>
          </div>

          {error && (
            <div className="mb-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
              <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-600" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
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
                className="w-full rounded-2xl border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                placeholder="admin@example.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-gray-700">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-2xl border border-gray-300 px-4 py-3 pr-12 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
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
                  className="w-full rounded-2xl border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  placeholder="Repeat your password"
                />
                <p className="mt-3 text-xs text-gray-500">
                  Need admin access? After signup, set your `users/{'{uid}'}.role` to `admin` in Firestore.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Please wait...' : heading.button}
            </button>
          </form>

          <div className="mt-6 flex flex-col gap-3 text-center sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={continueBrowsing}
              className="text-sm font-medium text-gray-500 hover:text-gray-700"
            >
              Continue browsing
            </button>
            <Link to="/" className="text-sm font-medium text-blue-600 hover:text-blue-700">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
