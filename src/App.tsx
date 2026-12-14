import {AlertTriangle, CheckCircle2, LogOut, ShieldCheck, Trophy, User, X} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {AdminPortalView} from './components/AdminPortalView';
import {AuthView} from './components/AuthView';
import {BrandLockup} from './components/BrandLockup';
import {FeedView} from './components/FeedView';
import {LeaderboardView} from './components/LeaderboardView';
import {OpeningAnimation} from './components/OpeningAnimation';
import {ProfileView} from './components/ProfileView';
import {api, setAuthToken, type AuthResponse} from './lib/api';
import type {
  AdminMember,
  AdminOverviewData,
  BootstrapData,
  LeaderboardEntry,
  PostItem,
  UserProfile,
} from './types';

type AppTab = 'feed' | 'leaderboard' | 'profile' | 'admin';

type PendingConfirm =
  | {kind: 'delete-post'; post: PostItem}
  | {kind: 'delete-member'; member: AdminMember}
  | null;

export default function App() {
  const [showSiteSplash, setShowSiteSplash] = useState<boolean>(true);
  const [memberWelcomeName, setMemberWelcomeName] = useState<string | null>(null);

  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('feed');

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [adminOverview, setAdminOverview] = useState<AdminOverviewData | null>(null);

  const [loggingOut, setLoggingOut] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [toast, setToast] = useState<{message: string; tone: 'success' | 'error'} | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({message, tone});
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await api.getBootstrap();
      setBootstrap(data);
    } catch {
      // Ignore transient load error
    }
  }, []);

  const refreshAuthenticatedData = useCallback(async () => {
    const [meData, postsData] = await Promise.all([api.getMe(), api.getPosts()]);
    setUser(meData.user);
    setIsAdmin(meData.isAdmin);
    setLeaderboard(meData.leaderboard);
    setPosts(postsData.posts);
  }, []);

  const refreshAdminOverview = useCallback(async () => {
    const overview = await api.getAdminOverview();
    setAdminOverview(overview);
  }, []);

  const handleAuthenticated = useCallback(
    async (auth: AuthResponse, initialTab: 'feed' | 'admin' = 'feed') => {
      setAuthToken(auth.token);
      setUser(auth.user);
      setIsAdmin(auth.isAdmin);
      setActiveTab(initialTab === 'admin' && auth.isAdmin ? 'admin' : 'feed');

      if (!auth.isAdmin && auth.justRegistered) {
        setMemberWelcomeName(auth.user.name);
      }

      try {
        await refreshAuthenticatedData();
        if (auth.isAdmin) {
          await refreshAdminOverview();
        }
        showToast(
          auth.isAdmin
            ? `Welcome, ${auth.user.name}. You hold the active Admin seat.`
            : `Signed in as ${auth.user.name}.`,
          'success',
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to load workspace data.', 'error');
      }
    },
    [refreshAdminOverview, refreshAuthenticatedData, showToast],
  );

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  async function handleOpenAdminPortal() {
    if (!user || !isAdmin) return;
    try {
      await refreshAdminOverview();
      setActiveTab('admin');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load Admin Portal.', 'error');
    }
  }

  async function handleSwitchTab(tab: AppTab) {
    if (tab === 'admin') {
      await handleOpenAdminPortal();
      return;
    }
    setActiveTab(tab);
    if (tab === 'leaderboard' || tab === 'profile') {
      await refreshAuthenticatedData().catch(() => undefined);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const res = await api.logout();
      setAuthToken(null);
      setUser(null);
      setIsAdmin(false);
      setAdminOverview(null);
      setMemberWelcomeName(null);
      setPosts([]);
      setLeaderboard([]);
      setActiveTab('feed');
      await refreshBootstrap();
      showToast(
        res.seatReleased
          ? 'Logged out. The Admin seat is now available.'
          : 'You have logged out.',
        'success',
      );
    } catch {
      setAuthToken(null);
      setUser(null);
      setIsAdmin(false);
      setAdminOverview(null);
      setMemberWelcomeName(null);
      await refreshBootstrap();
      showToast('Logged out.', 'success');
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleConfirmAction() {
    if (!pendingConfirm) return;
    setConfirmBusy(true);
    try {
      if (pendingConfirm.kind === 'delete-post') {
        const postId = pendingConfirm.post.id;
        if (isAdmin) {
          await api.adminDeletePost(postId);
        } else {
          await api.deletePost(postId);
        }
        setPosts((prev) => prev.filter((p) => p.id !== postId));
        await refreshAuthenticatedData();
        if (isAdmin) {
          await refreshAdminOverview();
        }
        showToast('Post deleted.', 'success');
      } else if (pendingConfirm.kind === 'delete-member') {
        const member = pendingConfirm.member;
        const res = await api.adminDeleteMember(member.id);
        await Promise.all([refreshAdminOverview(), refreshAuthenticatedData()]);
        showToast(
          `Deleted member ${res.deletedMemberName}${
            res.removedPostCount > 0 ? ` and ${res.removedPostCount} post(s)` : ''
          }.`,
          'success',
        );
      }
      setPendingConfirm(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setConfirmBusy(false);
    }
  }

  // 5-second pop-and-stabilize opening animation when site opens
  if (showSiteSplash && !user) {
    return (
      <OpeningAnimation
        mode="site-open"
        onComplete={() => setShowSiteSplash(false)}
      />
    );
  }

  // 5-second pop-and-stabilize animation when newly registered member enters member portal
  if (user && memberWelcomeName) {
    return (
      <OpeningAnimation
        mode="member-enter"
        memberName={memberWelcomeName}
        onComplete={() => setMemberWelcomeName(null)}
      />
    );
  }

  if (!user) {
    return (
      <>
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-3 rounded-xl border border-[#2D6A4F] bg-[#08090B] px-4 py-3 text-sm text-[#FAF8F3] shadow-2xl">
            {toast.tone === 'error' ? (
              <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-[#52B788] shrink-0" />
            )}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="text-[#9CA3AF] hover:text-[#FAF8F3]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        <AuthView
          bootstrap={bootstrap}
          onAuthenticated={(auth, tab) => void handleAuthenticated(auth, tab)}
          onRefreshBootstrap={refreshBootstrap}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#08090B]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E5E0D5] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-3">
          <button
            type="button"
            onClick={() => void handleSwitchTab('feed')}
            className="shrink-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3B4A] rounded-lg"
          >
            <BrandLockup variant="compact" />
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => void handleSwitchTab('feed')}
              className={`transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'feed'
                  ? 'text-[#1B4332] font-semibold underline underline-offset-8 decoration-2'
                  : 'text-[#5A5750] hover:text-[#08090B]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => void handleSwitchTab('leaderboard')}
              className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'leaderboard'
                  ? 'text-[#1B4332] font-semibold underline underline-offset-8 decoration-2'
                  : 'text-[#5A5750] hover:text-[#08090B]'
              }`}
            >
              <Trophy className="h-4 w-4" />
              <span>Leaderboard</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSwitchTab('profile')}
              className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'profile'
                  ? 'text-[#1B4332] font-semibold underline underline-offset-8 decoration-2'
                  : 'text-[#5A5750] hover:text-[#08090B]'
              }`}
            >
              <User className="h-4 w-4" />
              <span>Profile</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => void handleSwitchTab('admin')}
                className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'admin'
                    ? 'text-[#1B4332] font-semibold underline underline-offset-8 decoration-2'
                    : 'text-[#5A5750] hover:text-[#08090B]'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin Portal</span>
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#08090B] px-4 text-xs font-semibold text-[#FAF8F3] hover:bg-[#1E222A] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{loggingOut ? 'Logging out...' : 'Log Out'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {activeTab === 'feed' && (
          <FeedView
            user={user}
            isAdmin={isAdmin}
            posts={posts}
            onPostCreated={(newPost, _coinsEarned, updatedUser) => {
              setPosts((prev) => [newPost, ...prev]);
              setUser(updatedUser);
              void refreshAuthenticatedData();
            }}
            onRequestDeletePost={(post) => setPendingConfirm({kind: 'delete-post', post})}
            onOpenAdminPortal={handleOpenAdminPortal}
            onLogout={handleLogout}
            loggingOut={loggingOut}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView currentUser={user} leaderboard={leaderboard} />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            user={user}
            posts={posts}
            onProfileUpdated={(updatedUser) => {
              setUser(updatedUser);
              void refreshAuthenticatedData();
            }}
            onRequestDeletePost={(post) => setPendingConfirm({kind: 'delete-post', post})}
            onLogout={handleLogout}
            loggingOut={loggingOut}
            onNotify={showToast}
          />
        )}

        {activeTab === 'admin' && isAdmin && adminOverview && (
          <AdminPortalView
            currentUser={user}
            overview={adminOverview}
            onRefreshOverview={refreshAdminOverview}
            onRefreshUserData={refreshAuthenticatedData}
            onBackToFeed={() => setActiveTab('feed')}
            onLogout={handleLogout}
            onRequestDeleteMember={(member) => setPendingConfirm({kind: 'delete-member', member})}
            onRequestDeletePost={(post) => setPendingConfirm({kind: 'delete-post', post})}
            onNotify={showToast}
          />
        )}
      </main>

      <footer className="mt-12 border-t border-[#E5E0D5] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
          <BrandLockup variant="large" />
          <p className="text-sm font-medium text-[#5A5750] text-center sm:text-right">
            NEXORA, Smart Waste Management System
          </p>
        </div>
      </footer>

      {/* Accessible Confirmation Modal */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#08090B]/75 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 id="confirm-modal-title" className="text-base font-semibold text-[#08090B]">
                  {pendingConfirm.kind === 'delete-post'
                    ? 'Delete Photo Post?'
                    : 'Delete Registered Member?'}
                </h2>
                <p className="mt-1.5 text-sm text-[#5A5750] leading-relaxed">
                  {pendingConfirm.kind === 'delete-post'
                    ? `This will permanently remove this post by ${pendingConfirm.post.authorName} and delete its photo.`
                    : `This will permanently delete ${pendingConfirm.member.name} (${pendingConfirm.member.email}) along with their sessions and uploaded posts.`}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setPendingConfirm(null)}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-4 text-sm font-medium text-[#08090B] hover:bg-[#EFECE4] whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => void handleConfirmAction()}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 whitespace-nowrap"
              >
                {confirmBusy
                  ? 'Deleting...'
                  : pendingConfirm.kind === 'delete-post'
                    ? 'Delete Post'
                    : 'Delete Member'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification Banner */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-3 rounded-xl border border-[#2D6A4F] bg-[#08090B] px-4 py-3 text-sm text-[#FAF8F3] shadow-2xl"
        >
          {toast.tone === 'error' ? (
            <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#52B788] shrink-0" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-[#9CA3AF] hover:text-[#FAF8F3]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
