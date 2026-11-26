import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BookOpen, Globe, LogIn, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';

export default function Login() {
  const { user, loading: authLoading, signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const [isSignUp, setIsSignUp] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primary-bg">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-primary-text-secondary text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleToggleMode = () => {
    setIsSignUp((prev) => !prev);
    setError(null);
    setSuccessMessage(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setSubmitting(true);

    try {
      if (isSignUp) {
        const trimmedName = displayName.trim();
        if (!trimmedName) {
          setError('Please enter your display name.');
          setSubmitting(false);
          return;
        }
        const { error: signUpError } = await signUp(email.trim(), password, trimmedName);
        if (signUpError) {
          setError(signUpError.message);
        } else {
          setSuccessMessage('Account created! Check your email to confirm your account, or sign in if confirmation is disabled.');
        }
      } else {
        const { error: signInError } = await signIn(email.trim(), password);
        if (signInError) {
          setError(signInError.message);
        } else {
          navigate('/', { replace: true });
        }
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-primary-bg flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center gap-2 mb-4">
            <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center shadow-sm">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div className="w-9 h-9 rounded-xl bg-primary-bg-secondary border border-gray-200/80 flex items-center justify-center">
              <Globe className="w-4 h-4 text-accent" />
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary-text tracking-tight">
            Language Journey
          </h1>
          <p className="mt-1.5 text-sm text-primary-text-secondary">
            One Day. One Language. One Journey.
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-primary-text">
              {isSignUp ? 'Create your account' : 'Welcome back'}
            </h2>
            <p className="text-sm text-primary-text-secondary mt-1">
              {isSignUp
                ? 'Start tracking your daily language practice.'
                : 'Sign in to continue your learning journey.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-lg bg-red-50 border border-red-200 px-3.5 py-3 text-sm text-red-700"
            >
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-lg bg-accent-light border border-accent/30 px-3.5 py-3 text-sm text-accent-hover"
            >
              <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div>
                <label
                  htmlFor="displayName"
                  className="block text-sm font-medium text-primary-text mb-1.5"
                >
                  Display Name
                </label>
                <input
                  id="displayName"
                  type="text"
                  required
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-200 bg-primary-bg px-3.5 py-2.5 text-sm text-primary-text placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-shadow disabled:opacity-60"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-primary-text mb-1.5"
              >
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={submitting}
                className="w-full rounded-lg border border-gray-200 bg-primary-bg px-3.5 py-2.5 text-sm text-primary-text placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-shadow disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-primary-text mb-1.5"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={submitting}
                className="w-full rounded-lg border border-gray-200 bg-primary-bg px-3.5 py-2.5 text-sm text-primary-text placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-shadow disabled:opacity-60"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="w-full mt-2"
            >
              {!submitting &&
                (isSignUp ? (
                  <UserPlus className="w-4 h-4" />
                ) : (
                  <LogIn className="w-4 h-4" />
                ))}
              <span>
                {submitting
                  ? isSignUp
                    ? 'Creating account...'
                    : 'Signing in...'
                  : isSignUp
                    ? 'Create Account'
                    : 'Sign In'}
              </span>
            </Button>
          </form>

          {/* Mode Toggle */}
          <div className="mt-6 pt-5 border-t border-gray-100 text-center">
            <p className="text-sm text-primary-text-secondary">
              {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button
                type="button"
                onClick={handleToggleMode}
                disabled={submitting}
                className="font-medium text-accent hover:text-accent-hover transition-colors focus:outline-none focus:underline disabled:opacity-60"
              >
                {isSignUp ? 'Sign In' : 'Sign Up'}
              </button>
            </p>
          </div>
        </div>

        {/* Language Pills Footer */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-primary-text-secondary">
          <span className="px-2.5 py-1 rounded-full bg-primary-bg-secondary">English</span>
          <span className="px-2.5 py-1 rounded-full bg-primary-bg-secondary font-arabic" dir="rtl">
            العربية
          </span>
          <span className="px-2.5 py-1 rounded-full bg-primary-bg-secondary">中文</span>
          <span className="px-2.5 py-1 rounded-full bg-primary-bg-secondary">한국어</span>
        </div>
      </div>
    </div>
  );
}
