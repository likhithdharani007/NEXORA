import {
  ArrowRight,
  Lock,
  ShieldCheck,
  ShieldOff,
  UserPlus,
  Users,
} from 'lucide-react';
import {useEffect, useState, type FormEvent} from 'react';
import {api, type AuthResponse} from '../lib/api';
import type {BootstrapData} from '../types';
import {BrandLockup} from './BrandLockup';
import {PasswordInput} from './PasswordInput';

interface AuthViewProps {
  bootstrap: BootstrapData | null;
  onAuthenticated: (auth: AuthResponse, initialTab?: 'feed' | 'admin') => void;
  onRefreshBootstrap: () => Promise<void>;
}

export function AuthView({bootstrap, onAuthenticated, onRefreshBootstrap}: AuthViewProps) {
  const seat = bootstrap?.adminSeat ?? {occupied: false};

  // Member block state
  const [memberMode, setMemberMode] = useState<'login' | 'register'>('login');
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberPassword, setMemberPassword] = useState('');
  const [memberError, setMemberError] = useState<string | null>(null);
  const [memberLoading, setMemberLoading] = useState(false);

  // Admin block state (if seat is occupied, default to Sign In since Sign In is open while Registration is restricted)
  const [adminMode, setAdminMode] = useState<'register' | 'login'>(
    seat.occupied ? 'login' : 'register',
  );
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);

  useEffect(() => {
    if (seat.occupied) {
      setAdminMode('login');
    }
  }, [seat.occupied]);

  async function handleMemberSubmit(e: FormEvent) {
    e.preventDefault();
    setMemberError(null);
    setMemberLoading(true);
    try {
      if (memberMode === 'register') {
        const auth = await api.registerMember({
          name: memberName,
          email: memberEmail,
          password: memberPassword,
        });
        onAuthenticated(auth, 'feed');
      } else {
        const auth = await api.login({
          email: memberEmail,
          password: memberPassword,
          asAdmin: false,
        });
        onAuthenticated(auth, 'feed');
      }
    } catch (err) {
      setMemberError(err instanceof Error ? err.message : 'Unable to complete member request.');
      void onRefreshBootstrap();
    } finally {
      setMemberLoading(false);
    }
  }

  async function handleAdminSubmit(e: FormEvent) {
    e.preventDefault();
    setAdminError(null);
    setAdminLoading(true);
    try {
      if (adminMode === 'register') {
        const auth = await api.registerAdmin({
          name: adminName,
          email: adminEmail,
          password: adminPassword,
        });
        onAuthenticated(auth, 'admin');
      } else {
        const auth = await api.login({
          email: adminEmail,
          password: adminPassword,
          asAdmin: true,
        });
        onAuthenticated(auth, 'admin');
      }
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to access Admin Portal.');
      void onRefreshBootstrap();
    } finally {
      setAdminLoading(false);
    }
  }

  const isAdminRegisterRestricted = adminMode === 'register' && seat.occupied;

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#08090B]">
      {/* Strict 3-Zone Top Bar */}
      <header className="border-b border-[#E5E0D5] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-3.5">
          <BrandLockup variant="compact" />
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5A5750]">
            <a
              href="#member-block"
              className="hover:text-[#08090B] transition-colors whitespace-nowrap shrink-0"
            >
              Member Access
            </a>
            <a
              href="#admin-block"
              className="hover:text-[#08090B] transition-colors whitespace-nowrap shrink-0"
            >
              Admin Access
            </a>
          </nav>
          <a
            href="#admin-block"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1B4332] px-4 text-sm font-semibold text-[#FAF8F3] hover:bg-[#2D6A4F] transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Admin Portal</span>
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        {/* Intro Header & Community Snapshot (Large Brand Lockup above Login & Signup forms) */}
        <section className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-[#E5E0D5] pb-8">
          <div className="max-w-2xl space-y-4">
            <BrandLockup variant="large" />
            <p className="text-base text-[#5A5750] leading-relaxed">
              Share daily photos, fill your coin jar, and grow your streak. Sign in or register
              directly with your email and password. Admin registration is limited to one active
              seat, while the registered Admin can always sign back in via the Admin Access panel.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 rounded-xl border border-[#E5E0D5] bg-white px-6 py-4 shrink-0">
            <div>
              <div className="text-xs text-[#5A5750]">Members</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#08090B]">
                {bootstrap?.stats.memberCount ?? 0}
              </div>
            </div>
            <div className="border-l border-[#EFECE4] pl-6">
              <div className="text-xs text-[#5A5750]">Photos</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#08090B]">
                {bootstrap?.stats.postCount ?? 0}
              </div>
            </div>
            <div className="border-l border-[#EFECE4] pl-6">
              <div className="text-xs text-[#5A5750]">Total Coins</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#1B4332]">
                {bootstrap?.stats.totalCoins ?? 0}
              </div>
            </div>
          </div>
        </section>

        {/* Dual Auth Blocks: Member Access + Admin Access */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 items-stretch">
          {/* Block 1: Member Access (direct email + password, no email verification needed) */}
          <section
            id="member-block"
            className="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-7"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFECE4] pb-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E8F1EC] text-[#1B4332]">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-[#08090B]">Member Access</h2>
                    <p className="text-xs text-[#5A5750]">Photo feed, profile &amp; leaderboard</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-[#FAF8F3] p-1 border border-[#E5E0D5]">
                  <button
                    type="button"
                    onClick={() => {
                      setMemberMode('login');
                      setMemberError(null);
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      memberMode === 'login'
                        ? 'bg-[#1B4332] text-[#FAF8F3]'
                        : 'text-[#5A5750] hover:text-[#08090B]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMemberMode('register');
                      setMemberError(null);
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      memberMode === 'register'
                        ? 'bg-[#1B4332] text-[#FAF8F3]'
                        : 'text-[#5A5750] hover:text-[#08090B]'
                    }`}
                  >
                    Register
                  </button>
                </div>
              </div>

              <form onSubmit={handleMemberSubmit} className="mt-6 space-y-4">
                {memberMode === 'register' && (
                  <div className="space-y-1.5">
                    <label htmlFor="member-name" className="block text-sm font-medium text-[#08090B]">
                      Full Name
                    </label>
                    <input
                      id="member-name"
                      type="text"
                      required
                      value={memberName}
                      onChange={(e) => setMemberName(e.target.value)}
                      placeholder="e.g. Alex Rivera"
                      className="w-full h-11 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-3.5 text-sm text-[#08090B] placeholder:text-[#78756E] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="member-email" className="block text-sm font-medium text-[#08090B]">
                    Email Address
                  </label>
                  <input
                    id="member-email"
                    type="email"
                    required
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="alex@example.com"
                    autoComplete="email"
                    className="w-full h-11 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-3.5 text-sm text-[#08090B] placeholder:text-[#78756E] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
                  />
                </div>

                <PasswordInput
                  label="Password"
                  value={memberPassword}
                  onChange={setMemberPassword}
                  placeholder="Type any password you choose"
                  helperText="Any password characters or length are accepted."
                  autoComplete={memberMode === 'register' ? 'new-password' : 'current-password'}
                />

                {memberError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                  >
                    {memberError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={memberLoading}
                  className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-5 text-sm font-semibold text-[#FAF8F3] hover:bg-[#2D6A4F] transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>
                    {memberLoading
                      ? 'Submitting...'
                      : memberMode === 'register'
                        ? 'Register & Enter (+20 Coins)'
                        : 'Sign In as Member'}
                  </span>
                </button>
              </form>
            </div>

            <div className="mt-6 border-t border-[#EFECE4] pt-4 text-xs text-[#5A5750]">
              Enter your email and password to enter right away. Member accounts stay member-only
              without admin access.
            </div>
          </section>

          {/* Block 2: Admin Access (Registration restricted when occupied; Sign In always open) */}
          <section
            id="admin-block"
            className="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-7"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFECE4] pb-5">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      seat.occupied
                        ? 'bg-[#08090B] text-[#FAF8F3]'
                        : 'bg-[#E8F1EC] text-[#1B4332]'
                    }`}
                  >
                    {seat.occupied ? (
                      <Lock className="h-5 w-5" />
                    ) : (
                      <ShieldCheck className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-[#08090B]">Admin Access</h2>
                    <p className="text-xs text-[#5A5750]">
                      {seat.occupied
                        ? 'Registration restricted · Sign In open for registered Admin'
                        : 'Register or sign in to the single Admin seat'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-[#FAF8F3] p-1 border border-[#E5E0D5]">
                  <button
                    type="button"
                    onClick={() => {
                      setAdminMode('register');
                      setAdminError(null);
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      adminMode === 'register'
                        ? 'bg-[#08090B] text-[#FAF8F3]'
                        : 'text-[#5A5750] hover:text-[#08090B]'
                    }`}
                  >
                    {seat.occupied ? 'Register (Locked)' : 'Register'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminMode('login');
                      setAdminError(null);
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      adminMode === 'login'
                        ? 'bg-[#08090B] text-[#FAF8F3]'
                        : 'text-[#5A5750] hover:text-[#08090B]'
                    }`}
                  >
                    Sign In
                  </button>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="text-[#5A5750]">Admin Seat Status</span>
                {seat.occupied ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#08090B]">
                    <ShieldOff className="h-3.5 w-3.5 text-[#1B4332]" />
                    <span>Occupied by {seat.adminName}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#1B4332]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Seat Available</span>
                  </span>
                )}
              </div>

              {seat.occupied && adminMode === 'register' && (
                <div className="mt-4 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-4 py-3 text-sm text-[#08090B] space-y-2">
                  <p>
                    <strong className="font-semibold">{seat.adminName}</strong> already holds the
                    Admin seat, so new admin registration is restricted until they log out.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminMode('login');
                      setAdminError(null);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:underline"
                  >
                    <span>Already the registered Admin? Switch to Sign In</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {seat.occupied && adminMode === 'login' && (
                <div className="mt-4 rounded-lg border border-[#B7D4C3] bg-[#EFF6F2] px-4 py-3 text-xs text-[#1B4332]">
                  Closed your tab? Enter your registered Admin email and password below to sign
                  straight back into the Admin Portal.
                </div>
              )}

              <form onSubmit={handleAdminSubmit} className="mt-5 space-y-4">
                {adminMode === 'register' && (
                  <div className="space-y-1.5">
                    <label htmlFor="admin-name" className="block text-sm font-medium text-[#08090B]">
                      Admin Full Name
                    </label>
                    <input
                      id="admin-name"
                      type="text"
                      required
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      disabled={isAdminRegisterRestricted}
                      placeholder="e.g. Morgan Hayes"
                      className="w-full h-11 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-3.5 text-sm text-[#08090B] placeholder:text-[#78756E] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="admin-email" className="block text-sm font-medium text-[#08090B]">
                    Admin Email Address
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    disabled={isAdminRegisterRestricted}
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@example.com"
                    autoComplete="email"
                    className="w-full h-11 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-3.5 text-sm text-[#08090B] placeholder:text-[#78756E] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>

                <PasswordInput
                  label="Admin Password"
                  value={adminPassword}
                  onChange={setAdminPassword}
                  disabled={isAdminRegisterRestricted}
                  placeholder="Type any password"
                  helperText="Single active Admin seat; log out to free the seat for another member."
                  autoComplete={adminMode === 'register' ? 'new-password' : 'current-password'}
                />

                {adminError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                  >
                    {adminError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={adminLoading || isAdminRegisterRestricted}
                  className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#08090B] px-5 text-sm font-semibold text-[#FAF8F3] hover:bg-[#1E222A] transition-colors disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                >
                  <span>
                    {isAdminRegisterRestricted
                      ? 'Registration Restricted (Seat Occupied)'
                      : adminLoading
                        ? 'Signing in...'
                        : adminMode === 'register'
                          ? 'Register & Open Admin Portal'
                          : 'Sign In to Admin Portal'}
                  </span>
                  {!isAdminRegisterRestricted && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>
            </div>

            <div className="mt-6 border-t border-[#EFECE4] pt-4 text-xs text-[#5A5750]">
              Admins can inspect accounts, add or delete members, award custom coins, and remove
              inappropriate posts.
            </div>
          </section>
        </div>
      </main>

      <footer className="mt-12 border-t border-[#E5E0D5] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
          <BrandLockup variant="large" />
          <p className="text-sm font-medium text-[#5A5750] text-center sm:text-right">
            NEXORA, Smart Waste Management System
          </p>
        </div>
      </footer>
    </div>
  );
}
