import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Check, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../api';

const DEMO_ACCOUNTS: { role: UserRole; label: string; email: string; pass: string }[] = [
  {
    role: 'TEACHER',
    label: 'Teacher: Submit and Review',
    email: 'teacher@aes.local',
    pass: 'Teacher123!',
  },
  {
    role: 'ADMIN',
    label: 'Administrator: Full System Access',
    email: 'admin@aes.local',
    pass: 'Admin123!',
  },
  {
    role: 'ML_ENGINEER',
    label: 'ML Engineer: Diagnostics & Telemetry',
    email: 'ml_engineer@aes.local',
    pass: 'Engineer123!',
  },
  {
    role: 'VIEWER',
    label: 'Viewer: Read-Only Access',
    email: 'viewer@aes.local',
    pass: 'Viewer123!',
  },
];

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    document.title = 'Sign In - Automated Essay Scoring';
  }, []);

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  const handleLogin = async (e?: React.FormEvent, customEmail?: string, customPass?: string) => {
    if (e) e.preventDefault();
    setError(null);

    const loginEmail = customEmail || email;
    const loginPass = customPass || password;

    if (!loginEmail || !loginPass) {
      setError('Please enter both email address and password.');
      return;
    }

    try {
      setIsSubmitting(true);
      await login({ email: loginEmail, password: loginPass });
      navigate(from, { replace: true });
    } catch (err: any) {
      console.error('[LoginPage] Login error:', err);
      if (err.code === 'ECONNABORTED' || (err.message && err.message.toLowerCase().includes('timeout'))) {
        setError(
          'Server instance is spinning up from standby. Please retry in a few moments.'
        );
      } else {
        setError(
          err.response?.data?.detail ||
            err.message ||
            'Authentication failed. Please verify your credentials.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    handleLogin(undefined, demoEmail, demoPass);
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-canvas px-4 py-8 text-sans">
      <div className="w-full max-w-4xl bg-surface border border-base rounded-xl shadow-sm overflow-hidden flex flex-col lg:flex-row">
        {/* Left Academic Overview Column */}
        <div className="lg:w-1/2 p-8 md:p-10 border-b lg:border-b-0 lg:border-r border-faint bg-surface-level flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2.5 mb-8">
              <div className="w-9 h-9 rounded-md bg-zinc-900 text-white flex items-center justify-center font-bold text-sm tracking-wider">
                AES
              </div>
              <span className="font-serif text-xl font-bold text-zinc-950 tracking-tight">
                Automated Essay Scoring
              </span>
            </div>

            <h1 className="font-serif text-2xl md:text-3xl font-bold text-zinc-950 leading-tight mb-4">
              Academic Assessment Platform
            </h1>

            <p className="text-sm text-zinc-600 leading-relaxed mb-6">
              A high-precision evaluation framework utilizing fine-tuned transformer language models, benchmark ASAP prompt rubrics, and certified human-in-the-loop audit overrides.
            </p>

            <div className="space-y-3 text-xs text-zinc-800 font-sans">
              <div className="flex items-start gap-2.5">
                <Check className="mt-0.5 w-4 h-4 text-zinc-900 shrink-0" aria-hidden="true" />
                <span>Four-tier role-based access control (Admin, Teacher, ML Engineer, Viewer)</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Check className="mt-0.5 w-4 h-4 text-zinc-900 shrink-0" aria-hidden="true" />
                <span>Multi-dimensional trait evaluation: grammar, discourse coherence, argumentation</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Check className="mt-0.5 w-4 h-4 text-zinc-900 shrink-0" aria-hidden="true" />
                <span>Human reviewer overrides with complete timestamped audit logging</span>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-zinc-200 text-[11px] text-zinc-500 flex items-center justify-between">
            <span>Fine-tuned BERT + Regression Head</span>
            <span>ASAP Rubrics 1 through 8</span>
          </div>
        </div>

        {/* Right Sign-In Form Column */}
        <div className="lg:w-1/2 p-8 md:p-10 flex flex-col justify-center bg-white">
          <div className="mb-6">
            <h2 className="font-serif text-xl font-bold text-zinc-950">Sign In</h2>
            <p className="text-xs text-zinc-500 mt-1">
              Enter your credentials or choose a pre-configured role below.
            </p>
          </div>

          {error && (
            <div
              id="login-error-banner"
              className="p-3 mb-5 rounded-md border border-rose-300 bg-rose-50 text-rose-800 text-xs leading-relaxed"
            >
              {error}
            </div>
          )}

          <form onSubmit={(e) => handleLogin(e)} className="space-y-4">
            <div>
              <label
                htmlFor="login-email-input"
                className="block text-xs font-semibold text-zinc-900 mb-1"
              >
                Email Address
              </label>
              <input
                id="login-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@institution.edu"
                required
                disabled={isSubmitting}
                className="w-full bg-white border border-zinc-300 rounded-md px-3 py-2 text-xs md:text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 min-h-[44px]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password-input"
                className="block text-xs font-semibold text-zinc-900 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  disabled={isSubmitting}
                  className="w-full bg-white border border-zinc-300 rounded-md px-3 py-2 pr-10 text-xs md:text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-950 p-1.5 rounded transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                  disabled={isSubmitting}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              id="btn-login"
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 min-h-[44px] bg-zinc-900 text-white hover:bg-black text-xs font-bold rounded-md transition-colors flex items-center justify-center space-x-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:opacity-40"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </form>

          {/* Clean Monochrome Demo Role Accounts */}
          <div className="mt-8 border-t border-zinc-200 pt-5 space-y-2.5">
            <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider text-center mb-2">
              Select Demo Account
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  id={`btn-demo-${acc.role.toLowerCase()}`}
                  onClick={() => handleDemoLogin(acc.email, acc.pass)}
                  disabled={isSubmitting}
                  className="p-2.5 rounded-md border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 hover:border-zinc-300 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                >
                  <div className="text-xs font-bold text-zinc-950 truncate">{acc.label}</div>
                  <div className="text-[10px] font-mono text-zinc-500 truncate">{acc.email}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default LoginPage;
