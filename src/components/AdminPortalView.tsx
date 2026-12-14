import {
  ArrowLeft,
  Coins,
  Leaf,
  LogOut,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {useMemo, useState, type FormEvent} from 'react';
import {api} from '../lib/api';
import type {AdminMember, AdminOverviewData, PostItem, UserProfile} from '../types';
import {Avatar} from './Avatar';
import {BrandLockup} from './BrandLockup';
import {PasswordInput} from './PasswordInput';

interface AdminPortalViewProps {
  currentUser: UserProfile;
  overview: AdminOverviewData;
  onRefreshOverview: () => Promise<void>;
  onRefreshUserData: () => Promise<void>;
  onBackToFeed: () => void;
  onLogout: () => Promise<void>;
  onRequestDeleteMember: (member: AdminMember) => void;
  onRequestDeletePost: (post: PostItem) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

type AdminTab = 'members' | 'coins' | 'moderation';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function AdminPostThumbnail({src, alt}: {src: string; alt: string}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-[#EFECE4] text-[#5A5750] px-3 text-center">
        <Leaf className="h-7 w-7 text-[#1B4332] mb-1.5" />
        <span className="text-xs">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="aspect-[4/3] w-full object-cover bg-[#EFECE4]"
    />
  );
}

export function AdminPortalView({
  currentUser,
  overview,
  onRefreshOverview,
  onRefreshUserData,
  onBackToFeed,
  onLogout,
  onRequestDeleteMember,
  onRequestDeletePost,
  onNotify,
}: AdminPortalViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('members');
  const [searchQuery, setSearchQuery] = useState('');

  // Add Member form state
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newInitialCoins, setNewInitialCoins] = useState('0');
  const [addingMember, setAddingMember] = useState(false);

  // Award Coins form state
  const [awardTargetId, setAwardTargetId] = useState<string>(
    overview.members[0]?.id ?? currentUser.id,
  );
  const [awardAmount, setAwardAmount] = useState('50');
  const [awardReason, setAwardReason] = useState('');
  const [awardingCoins, setAwardingCoins] = useState(false);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return overview.members;
    return overview.members.filter(
      (m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q),
    );
  }, [overview.members, searchQuery]);

  async function handleAddMember(e: FormEvent) {
    e.preventDefault();
    setAddingMember(true);
    try {
      const parsedCoins = Number.parseInt(newInitialCoins || '0', 10);
      await api.adminAddMember({
        name: newName,
        email: newEmail,
        password: newPassword,
        initialCoins: Number.isNaN(parsedCoins) ? 0 : parsedCoins,
      });
      const addedName = newName.trim();
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewInitialCoins('0');
      await Promise.all([onRefreshOverview(), onRefreshUserData()]);
      onNotify(`Added registered member ${addedName}.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to add member.', 'error');
    } finally {
      setAddingMember(false);
    }
  }

  async function handleAwardCoins(e: FormEvent) {
    e.preventDefault();
    const amount = Number.parseInt(awardAmount, 10);
    if (!awardTargetId) {
      onNotify('Select a registered member account first.', 'error');
      return;
    }
    if (!Number.isInteger(amount) || amount < 1) {
      onNotify('Enter a whole number of coins (1 or more).', 'error');
      return;
    }

    setAwardingCoins(true);
    try {
      const res = await api.adminAwardCoins({
        userId: awardTargetId,
        amount,
        reason: awardReason.trim() || 'Admin Coin Award',
      });
      setAwardReason('');
      await Promise.all([onRefreshOverview(), onRefreshUserData()]);
      onNotify(`Awarded +${amount} coins to ${res.member.name}.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to award coins.', 'error');
    } finally {
      setAwardingCoins(false);
    }
  }

  function jumpToAwardMember(memberId: string) {
    setAwardTargetId(memberId);
    setActiveTab('coins');
  }

  return (
    <div className="space-y-8">
      {/* Admin Portal Header Bar */}
      <section className="flex flex-col gap-4 rounded-xl border border-[#E5E0D5] bg-white p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-3">
          <BrandLockup variant="compact" />
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1B4332]">
              <ShieldCheck className="h-4 w-4" />
              <span>Single-Seat Admin Portal · Active Seat Held by {currentUser.name}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#08090B]">
              Governance, Coins &amp; Content Moderation
            </h1>
            <p className="text-sm text-[#5A5750]">
              Inspect accounts, add or delete members, award any custom coin amount, and remove
              inappropriate posts.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBackToFeed}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-4 text-sm font-medium text-[#08090B] hover:bg-[#EFECE4] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Feed</span>
          </button>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#08090B] px-4 text-sm font-semibold text-[#FAF8F3] hover:bg-[#1E222A] transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="h-4 w-4" />
            <span>Log Out & Free Admin Seat</span>
          </button>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E0D5] bg-white p-5">
          <div className="text-xs font-medium text-[#5A5750]">Registered Accounts</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#08090B]">
            {overview.stats.totalMembers}
          </div>
        </div>
        <div className="rounded-xl border border-[#E5E0D5] bg-white p-5">
          <div className="text-xs font-medium text-[#5A5750]">Community Photos</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#08090B]">
            {overview.stats.totalPosts}
          </div>
        </div>
        <div className="rounded-xl border border-[#E5E0D5] bg-white p-5">
          <div className="text-xs font-medium text-[#5A5750]">Total Coins in Circulation</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#1B4332]">
            {overview.stats.totalCoins}
          </div>
        </div>
      </section>

      {/* Admin Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white p-1.5 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('members')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'members'
              ? 'bg-[#1B4332] text-[#FAF8F3]'
              : 'text-[#5A5750] hover:text-[#08090B]'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Member Accounts ({overview.members.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('coins')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'coins'
              ? 'bg-[#1B4332] text-[#FAF8F3]'
              : 'text-[#5A5750] hover:text-[#08090B]'
          }`}
        >
          <Coins className="h-4 w-4" />
          <span>Award Coins</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('moderation')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'moderation'
              ? 'bg-[#1B4332] text-[#FAF8F3]'
              : 'text-[#5A5750] hover:text-[#08090B]'
          }`}
        >
          <Trash2 className="h-4 w-4" />
          <span>Post Moderation ({overview.posts.length})</span>
        </button>
      </div>

      {/* Tab 1: Member Accounts + Add Member */}
      {activeTab === 'members' && (
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
          <section className="rounded-xl border border-[#E5E0D5] bg-white p-6 xl:col-span-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#EFECE4] pb-4">
              <h2 className="text-lg font-semibold text-[#08090B]">All Registered Accounts</h2>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78756E]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name or email..."
                  className="w-full h-10 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] pl-9 pr-3 text-sm text-[#08090B] placeholder:text-[#78756E] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
                />
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#EFECE4] text-xs font-medium text-[#5A5750]">
                    <th className="py-2.5 pr-4">Account</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3 text-right">Posts</th>
                    <th className="py-2.5 px-3 text-right">Coins</th>
                    <th className="py-2.5 px-3">Joined</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4]">
                  {filteredMembers.map((member) => (
                    <tr key={member.id} className="hover:bg-[#FAF8F3]">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={member.name} src={member.avatarUrl} size="xs" />
                          <div>
                            <div className="font-medium text-[#08090B]">{member.name}</div>
                            <div className="text-xs text-[#5A5750]">{member.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            member.isActiveAdmin ? 'text-[#1B4332] font-semibold' : 'text-[#5A5750]'
                          }`}
                        >
                          {member.isActiveAdmin
                            ? 'Active Admin'
                            : member.role === 'admin'
                              ? 'Admin'
                              : 'Member'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#08090B]">
                        {member.postCount}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#1B4332]">
                        {member.coins}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#5A5750] whitespace-nowrap">
                        {formatDate(member.createdAt)}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => jumpToAwardMember(member.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#D8D2C5] bg-[#FAF8F3] px-2.5 text-xs font-medium text-[#08090B] hover:bg-[#EFECE4] whitespace-nowrap"
                          >
                            <Coins className="h-3.5 w-3.5 text-[#D97706]" />
                            <span>Award</span>
                          </button>
                          <button
                            type="button"
                            disabled={member.id === currentUser.id}
                            onClick={() => onRequestDeleteMember(member)}
                            title={
                              member.id === currentUser.id
                                ? 'Log out before deleting the active admin account'
                                : `Delete ${member.name}`
                            }
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredMembers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-sm text-[#5A5750]">
                        No matching registered accounts found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Add Registered Member Form */}
          <section className="rounded-xl border border-[#E5E0D5] bg-white p-6 xl:col-span-4 h-fit">
            <div className="flex items-center gap-2.5 border-b border-[#EFECE4] pb-4">
              <UserPlus className="h-5 w-5 text-[#1B4332]" />
              <h2 className="text-lg font-semibold text-[#08090B]">Add Registered Member</h2>
            </div>

            <form onSubmit={handleAddMember} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="add-member-name" className="block text-sm font-medium text-[#08090B]">
                  Full Name
                </label>
                <input
                  id="add-member-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Samira Patel"
                  className="w-full h-11 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-3.5 text-sm text-[#08090B] placeholder:text-[#78756E] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="add-member-email" className="block text-sm font-medium text-[#08090B]">
                  Email Address
                </label>
                <input
                  id="add-member-email"
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="samira@example.com"
                  className="w-full h-11 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-3.5 text-sm text-[#08090B] placeholder:text-[#78756E] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
                />
              </div>

              <PasswordInput
                label="Member Password"
                value={newPassword}
                onChange={setNewPassword}
                placeholder="Type any password"
                helperText="Any password characters or length are accepted."
                autoComplete="new-password"
              />

              <div className="space-y-1.5">
                <label htmlFor="add-member-coins" className="block text-sm font-medium text-[#08090B]">
                  Starting Coins
                </label>
                <input
                  id="add-member-coins"
                  type="number"
                  min={0}
                  step={1}
                  value={newInitialCoins}
                  onChange={(e) => setNewInitialCoins(e.target.value)}
                  className="w-full h-11 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-3.5 font-mono text-sm tabular-nums text-[#08090B] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
                />
              </div>

              <button
                type="submit"
                disabled={addingMember}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-5 text-sm font-semibold text-[#FAF8F3] hover:bg-[#2D6A4F] transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <UserPlus className="h-4 w-4" />
                <span>{addingMember ? 'Adding Member...' : 'Add Member Account'}</span>
              </button>
            </form>
          </section>
        </div>
      )}

      {/* Tab 2: Custom Coin Awarding */}
      {activeTab === 'coins' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <section className="rounded-xl border border-[#E5E0D5] bg-white p-6 lg:col-span-5 h-fit">
            <div className="flex items-center gap-2.5 border-b border-[#EFECE4] pb-4">
              <Coins className="h-5 w-5 text-[#D97706]" />
              <h2 className="text-lg font-semibold text-[#08090B]">Award Coins to Any Account</h2>
            </div>

            <form onSubmit={handleAwardCoins} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="award-account" className="block text-sm font-medium text-[#08090B]">
                  Registered Account
                </label>
                <select
                  id="award-account"
                  value={awardTargetId}
                  onChange={(e) => setAwardTargetId(e.target.value)}
                  className="w-full h-11 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-3.5 text-sm text-[#08090B] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
                >
                  {overview.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.email}) — {m.coins} coins
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="award-amount" className="block text-sm font-medium text-[#08090B]">
                  Custom Coin Amount
                </label>
                <input
                  id="award-amount"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={awardAmount}
                  onChange={(e) => setAwardAmount(e.target.value)}
                  placeholder="Enter any amount you decide"
                  className="w-full h-11 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-3.5 font-mono text-base font-semibold tabular-nums text-[#1B4332] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
                />
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {[10, 25, 50, 100, 250, 500].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAwardAmount(String(preset))}
                      className="rounded-md border border-[#D8D2C5] bg-[#FAF8F3] px-2.5 py-1 font-mono text-xs font-medium text-[#08090B] hover:border-[#1B4332] hover:text-[#1B4332]"
                    >
                      +{preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="award-reason" className="block text-sm font-medium text-[#08090B]">
                  Reward Note (Optional)
                </label>
                <input
                  id="award-reason"
                  type="text"
                  value={awardReason}
                  onChange={(e) => setAwardReason(e.target.value)}
                  placeholder="e.g. Verified coastal cleanup photo"
                  className="w-full h-11 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-3.5 text-sm text-[#08090B] placeholder:text-[#78756E] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
                />
              </div>

              <button
                type="submit"
                disabled={awardingCoins}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-5 text-sm font-semibold text-[#FAF8F3] hover:bg-[#2D6A4F] transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <Coins className="h-4 w-4" />
                <span>{awardingCoins ? 'Awarding...' : `Award ${awardAmount || '0'} Coins`}</span>
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-[#E5E0D5] bg-white p-6 lg:col-span-7">
            <h2 className="border-b border-[#EFECE4] pb-4 text-lg font-semibold text-[#08090B]">
              Recent Coin Award Ledger
            </h2>
            <div className="divide-y divide-[#EFECE4]">
              {overview.transactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#08090B]">
                      {tx.userName} · <span className="font-normal text-[#5A5750]">{tx.reason}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#5A5750]">
                      Awarded by {tx.awardedByName} · {formatDate(tx.createdAt)}
                    </div>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#1B4332] whitespace-nowrap shrink-0">
                    +{tx.amount} coins
                  </span>
                </div>
              ))}
              {overview.transactions.length === 0 && (
                <p className="py-8 text-center text-sm text-[#5A5750]">
                  No coin awards recorded yet.
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Tab 3: Post Moderation (Delete inappropriate photos/posts) */}
      {activeTab === 'moderation' && (
        <section className="rounded-xl border border-[#E5E0D5] bg-white p-6">
          <div className="mb-6 border-b border-[#EFECE4] pb-4">
            <h2 className="text-lg font-semibold text-[#08090B]">
              Member Post & Photo Moderation
            </h2>
            <p className="mt-1 text-sm text-[#5A5750]">
              Review all submitted photos and delete any unwanted or inappropriate posts.
            </p>
          </div>

          {overview.posts.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#5A5750]">
              There are currently no member posts to moderate.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {overview.posts.map((post) => (
                <article
                  key={post.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-[#E5E0D5] bg-[#FAF8F3]"
                >
                  <AdminPostThumbnail
                    src={post.imageUrl}
                    alt={post.caption || post.title || 'Member photo'}
                  />
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5A5750]">
                        <span className="font-medium text-[#08090B]">{post.authorName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDate(post.createdAt)}</span>
                      </div>
                      {post.title &&
                        post.caption !== post.title &&
                        post.title !== 'Community Photo' && (
                          <h3 className="mt-1.5 text-base font-semibold text-[#08090B]">
                            {post.title}
                          </h3>
                        )}
                      <p className="mt-1 text-xs text-[#5A5750] leading-relaxed">
                        {post.caption || 'No caption'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRequestDeletePost(post)}
                      className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete Inappropriate Post</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
