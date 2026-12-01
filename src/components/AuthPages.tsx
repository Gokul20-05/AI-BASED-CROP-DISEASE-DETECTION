import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { loginFarmer, registerFarmer, ApiError } from '../api/client';
import { PLATFORM_IMAGERY, SUPPORTED_CROPS } from '../data/cropProfiles';
import type { AppPage, FarmerUser, SupportedCrop } from '../types';

interface AuthPagesProps {
  mode: 'login' | 'register';
  onSwitchMode: (mode: 'login' | 'register') => void;
  onAuthenticated: (token: string, user: FarmerUser) => void;
  onNavigate: (page: AppPage) => void;
}

export function AuthPages({
  mode,
  onSwitchMode,
  onAuthenticated,
  onNavigate,
}: AuthPagesProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [location, setLocation] = useState('Pune, Maharashtra');
  const [primaryCrop, setPrimaryCrop] = useState<SupportedCrop>('Tomato');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    if (mode === 'register' && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await loginFarmer({ email: email.trim(), password });
        onAuthenticated(res.token, res.user);
      } else {
        const res = await registerFarmer({
          name: name.trim(),
          email: email.trim(),
          password,
          location: location.trim() || 'Central Valley',
          primaryCrop,
        });
        onAuthenticated(res.token, res.user);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to reach the authentication service. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-[calc(100vh-4rem)] bg-[#FAFBF7] py-10 sm:py-14">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-[#E2E8DF] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Visual Column */}
          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-[600px] bg-[#14261C] text-white flex flex-col justify-between p-8">
            <img
              src={PLATFORM_IMAGERY.fieldSpecialist}
              alt="Farmer monitoring crop health in field"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-40"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0D1E14] via-[#0D1E14]/65 to-[#0D1E14]/45"
            />

            <div className="relative z-10">
              <p className="text-xs font-mono uppercase tracking-wider text-[#FEF08A]">
                Farmer Portal Access
              </p>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
                {mode === 'login'
                  ? 'Welcome back to your crop health command center'
                  : 'Register your farm for continuous disease protection'}
              </h1>
              <p className="mt-3 text-sm text-white/85 leading-relaxed">
                Sign in to save leaf diagnostic scans, receive weather-triggered outbreak warnings, and track plot health across seasons.
              </p>
            </div>

            <div className="relative z-10 space-y-3 pt-8 border-t border-white/15 text-sm text-white/90">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#FEF08A] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Persistent crop scan history with confidence &amp; severity logs</span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#FEF08A] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Location-aware weather alerts for fungal &amp; bacterial risk</span>
              </div>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
            {/* Segmented Switch */}
            <div className="inline-flex p-1 bg-[#F3F6EF] border border-[#E2E8DF] rounded-lg w-fit mb-6">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onSwitchMode('login');
                }}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-[#14261C] shadow-xs'
                    : 'text-[#4B5E52] hover:text-[#14261C]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onSwitchMode('register');
                }}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-[#14261C] shadow-xs'
                    : 'text-[#4B5E52] hover:text-[#14261C]'
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="font-display text-2xl font-bold text-[#14261C]">
              {mode === 'login' ? 'Sign in to AgriGuard AI' : 'Create Farmer Account'}
            </h2>
            <p className="mt-1 text-sm text-[#4B5E52]">
              {mode === 'login'
                ? 'Enter your registered email and password to open your dashboard.'
                : 'Set up your farmer profile to track crop plots and leaf scan history.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-sm font-medium text-[#14261C] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Rajesh Kulkarni"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5C8] bg-white text-[#14261C] text-sm focus:outline-none focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-sm font-medium text-[#14261C] mb-1.5">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="farmer@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5C8] bg-white text-[#14261C] text-sm focus:outline-none focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15"
                />
              </div>

              {mode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="auth-location" className="block text-sm font-medium text-[#14261C] mb-1.5">
                      Farm Location
                    </label>
                    <input
                      id="auth-location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="City, Region"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5C8] bg-white text-[#14261C] text-sm focus:outline-none focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15"
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-crop" className="block text-sm font-medium text-[#14261C] mb-1.5">
                      Primary Crop
                    </label>
                    <select
                      id="auth-crop"
                      value={primaryCrop}
                      onChange={(e) => setPrimaryCrop(e.target.value as SupportedCrop)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5C8] bg-white text-[#14261C] text-sm focus:outline-none focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15"
                    >
                      {SUPPORTED_CROPS.map((crop) => (
                        <option key={crop} value={crop}>
                          {crop}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-password" className="block text-sm font-medium text-[#14261C] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 pr-11 rounded-lg border border-[#CBD5C8] bg-white text-[#14261C] text-sm focus:outline-none focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#4B5E52] hover:text-[#14261C] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{mode === 'login' ? 'Signing in...' : 'Creating account...'}</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Sign In to Dashboard' : 'Create Farmer Account'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#E2E8DF] flex flex-wrap items-center justify-between gap-3 text-sm text-[#4B5E52]">
              <span>
                {mode === 'login' ? 'New to AgriGuard AI?' : 'Already registered?'}
              </span>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    onSwitchMode(mode === 'login' ? 'register' : 'login');
                  }}
                  className="font-semibold text-[#166534] hover:underline cursor-pointer"
                >
                  {mode === 'login' ? 'Register a farm account' : 'Sign in instead'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('detect')}
                  className="text-[#4B5E52] hover:text-[#14261C] underline cursor-pointer"
                >
                  Try Quick Leaf Scan
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
