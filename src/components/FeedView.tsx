import {
  Camera,
  Coins,
  Flame,
  Image as ImageIcon,
  Leaf,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {AnimatePresence} from 'motion/react';
import {useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {api} from '../lib/api';
import type {PostItem, UserProfile} from '../types';
import {Avatar} from './Avatar';
import {BrandLockup} from './BrandLockup';
import {CoinJarAnimation} from './CoinJarAnimation';

interface FeedViewProps {
  user: UserProfile;
  isAdmin: boolean;
  posts: PostItem[];
  onPostCreated: (post: PostItem, coinsEarned: number, updatedUser: UserProfile) => void;
  onRequestDeletePost: (post: PostItem) => void;
  onOpenAdminPortal: () => Promise<void>;
  onLogout: () => Promise<void>;
  loggingOut: boolean;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function PostImage({src, alt}: {src: string; alt: string}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-[#EFECE4] text-[#5A5750] px-4 text-center">
        <Leaf className="h-8 w-8 text-[#1B4332] mb-2" />
        <span className="text-xs font-medium">{alt}</span>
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

export function FeedView({
  user,
  isAdmin,
  posts,
  onPostCreated,
  onRequestDeletePost,
  onOpenAdminPortal,
  onLogout,
  loggingOut,
}: FeedViewProps) {
  const [composerOpen, setComposerOpen] = useState(false);

  // Composer form state (photo + optional caption only)
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submittingPost, setSubmittingPost] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [coinCelebration, setCoinCelebration] = useState<number | null>(null);

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setComposerError(null);
    setUploadingImage(true);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            resolve(reader.result);
          } else {
            reject(new Error('Could not read selected image.'));
          }
        };
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });

      const uploaded = await api.uploadImage(dataUrl, file.name);
      setImageUrl(uploaded.imageUrl);
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  }

  function resetComposer() {
    setCaption('');
    setImageUrl('');
    setComposerError(null);
    if (galleryInputRef.current) galleryInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  }

  async function handleCreatePost(e: FormEvent) {
    e.preventDefault();
    setComposerError(null);
    if (!imageUrl) {
      setComposerError('Please upload a photo from your camera or gallery.');
      return;
    }

    setSubmittingPost(true);
    try {
      const res = await api.createPost({
        caption: caption.trim(),
        imageUrl,
      });
      onPostCreated(res.post, res.coinsEarned, res.user);
      resetComposer();
      setComposerOpen(false);
      setCoinCelebration(res.coinsEarned);
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Failed to publish post.');
    } finally {
      setSubmittingPost(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Golden Coins Falling Into Transparent Jar & Lid Closing Animation */}
      <AnimatePresence>
        {coinCelebration !== null && (
          <CoinJarAnimation
            coinsEarned={coinCelebration}
            onComplete={() => setCoinCelebration(null)}
          />
        )}
      </AnimatePresence>

      {/* Admin Access Blocks: Only shown if logged-in account is Admin */}
      {isAdmin && (
        <section
          aria-label="Admin Portal Access"
          className="grid grid-cols-1 gap-5 lg:grid-cols-2"
        >
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#B7D4C3] bg-[#EFF6F2] p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#1B4332] text-[#FAF8F3]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#08090B]">Admin Portal</h2>
                <p className="mt-0.5 text-sm text-[#4B524D]">
                  You hold the active admin seat. Manage accounts, award coins, and moderate posts.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void onOpenAdminPortal()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 text-sm font-semibold text-[#FAF8F3] hover:bg-[#2D6A4F] transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Go to Admin Portal</span>
            </button>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E5E0D5] bg-white p-5 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <div className="text-xs font-medium text-[#1B4332]">Active Admin Session</div>
              <div className="mt-0.5 truncate text-base font-semibold text-[#08090B]">{user.name}</div>
              <div className="truncate text-xs text-[#5A5750]">
                {user.email} · Logging out releases the admin seat
              </div>
            </div>
            <button
              type="button"
              onClick={() => void onLogout()}
              disabled={loggingOut}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#08090B] px-4 text-sm font-semibold text-[#FAF8F3] hover:bg-[#1E222A] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-4 w-4" />
              <span>{loggingOut ? 'Logging out...' : 'Log Out'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Home Summary & Add Post CTA */}
      <section className="flex flex-col gap-6 rounded-2xl border border-[#E5E0D5] bg-white p-6 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2.5">
            <BrandLockup variant="large" />
            <p className="text-sm text-[#5A5750]">
              Recent photos shared by members. Add a photo from camera or gallery to earn +10 coins.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-5 text-sm font-semibold text-[#FAF8F3] hover:bg-[#2D6A4F] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Add Post</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-[#EFECE4] pt-5">
          <div>
            <div className="font-mono text-2xl font-bold tabular-nums text-[#08090B]">
              {user.postCount}
            </div>
            <div className="mt-0.5 text-xs text-[#5A5750]">Your Posts</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-bold tabular-nums text-[#1B4332]">
              {user.totalCoins}
            </div>
            <div className="mt-0.5 text-xs text-[#5A5750]">Total Coins</div>
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-2xl font-bold tabular-nums text-[#08090B]">
              <span>
                {user.streakDays} {user.streakDays === 1 ? 'day' : 'days'}
              </span>
              <Flame
                aria-label="Streak fire"
                className="h-5 w-5 fill-[#F97316] text-[#EA580C] shrink-0"
              />
            </div>
            <div className="mt-0.5 text-xs text-[#5A5750]">Streak</div>
          </div>
        </div>
      </section>

      {/* Community Photo Feed */}
      {posts.length === 0 ? (
        <div className="rounded-xl border border-[#E5E0D5] bg-white p-12 text-center">
          <Leaf className="mx-auto h-9 w-9 text-[#1B4332] mb-3" />
          <h3 className="text-base font-semibold text-[#08090B]">No photos posted yet</h3>
          <p className="mt-1 text-sm text-[#5A5750]">
            Tap Add Post to upload a photo from your camera or gallery and earn +10 coins.
          </p>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-[#1B4332] px-4 text-sm font-semibold text-[#FAF8F3] hover:bg-[#2D6A4F] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add Post</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {posts.map((post) => {
            const canDelete = isAdmin || post.authorId === user.id;
            return (
              <article
                key={post.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[#E5E0D5] bg-white"
              >
                <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#EFECE4]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={post.authorName} src={post.authorAvatarUrl} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#08090B]">
                        {post.authorName}
                      </div>
                      <div className="text-xs text-[#5A5750]">
                        {formatRelativeTime(post.createdAt)}
                      </div>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums text-[#1B4332] whitespace-nowrap shrink-0">
                    <Coins className="h-3.5 w-3.5 text-[#D97706]" />
                    <span>+{post.coinsAwarded}</span>
                  </div>
                </div>

                <PostImage src={post.imageUrl} alt={post.caption || post.title || 'Member photo'} />

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div className="space-y-1">
                    {post.title &&
                      post.caption !== post.title &&
                      post.title !== 'Community Photo' && (
                        <h3 className="text-base font-semibold text-[#08090B]">{post.title}</h3>
                      )}
                    {post.caption ? (
                      <p className="text-sm text-[#3F4340] leading-relaxed">{post.caption}</p>
                    ) : (
                      <p className="text-xs text-[#78756E]">Shared a photo</p>
                    )}
                  </div>

                  {canDelete && (
                    <div className="mt-4 flex justify-end border-t border-[#EFECE4] pt-3">
                      <button
                        type="button"
                        onClick={() => onRequestDeletePost(post)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{isAdmin ? 'Delete Post (Admin)' : 'Delete Post'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add Post Modal (Camera or Gallery Upload + Optional Caption) */}
      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-post-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#08090B]/75 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EFECE4] pb-4">
              <div>
                <h2 id="add-post-modal-title" className="text-lg font-semibold text-[#08090B]">
                  Add Post
                </h2>
                <p className="text-xs text-[#5A5750]">
                  Upload a photo from camera or gallery to earn +10 coins
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetComposer();
                  setComposerOpen(false);
                }}
                aria-label="Close Add Post modal"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5A5750] hover:bg-[#FAF8F3] hover:text-[#08090B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="mt-5 space-y-5">
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileSelect}
                className="sr-only"
                id="camera-upload-input"
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileSelect}
                className="sr-only"
                id="gallery-upload-input"
              />

              {imageUrl ? (
                <div className="relative overflow-hidden rounded-xl border border-[#E5E0D5]">
                  <PostImage src={imageUrl} alt="Selected upload preview" />
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl('');
                      if (galleryInputRef.current) galleryInputRef.current.value = '';
                      if (cameraInputRef.current) cameraInputRef.current.value = '';
                    }}
                    className="absolute right-3 top-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#08090B]/90 px-3 text-xs font-semibold text-[#FAF8F3] hover:bg-[#08090B]"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Change Photo</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <label
                    htmlFor="camera-upload-input"
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#C8C2B5] bg-[#FAF8F3] px-4 py-8 text-center hover:border-[#1B4332] hover:bg-[#EFF6F2] transition-colors"
                  >
                    <Camera className="h-7 w-7 text-[#1B4332] mb-2" />
                    <span className="text-sm font-semibold text-[#08090B]">
                      {uploadingImage ? 'Uploading...' : 'Camera'}
                    </span>
                    <span className="mt-1 text-xs text-[#5A5750]">Take a photo</span>
                  </label>

                  <label
                    htmlFor="gallery-upload-input"
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#C8C2B5] bg-[#FAF8F3] px-4 py-8 text-center hover:border-[#1B4332] hover:bg-[#EFF6F2] transition-colors"
                  >
                    <ImageIcon className="h-7 w-7 text-[#1B4332] mb-2" />
                    <span className="text-sm font-semibold text-[#08090B]">
                      {uploadingImage ? 'Uploading...' : 'Gallery'}
                    </span>
                    <span className="mt-1 text-xs text-[#5A5750]">Choose image</span>
                  </label>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="post-caption" className="block text-sm font-medium text-[#08090B]">
                  Caption <span className="text-xs font-normal text-[#5A5750]">(optional)</span>
                </label>
                <textarea
                  id="post-caption"
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write an optional caption..."
                  className="w-full rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] p-3.5 text-sm text-[#08090B] placeholder:text-[#78756E] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
                />
              </div>

              {composerError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                >
                  {composerError}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    resetComposer();
                    setComposerOpen(false);
                  }}
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-4 text-sm font-medium text-[#08090B] hover:bg-[#EFECE4] whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingPost || uploadingImage}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-5 text-sm font-semibold text-[#FAF8F3] hover:bg-[#2D6A4F] transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <span>{submittingPost ? 'Posting...' : 'Share Photo (+10 Coins)'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
