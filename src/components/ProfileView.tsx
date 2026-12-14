import {
  Calendar,
  Camera,
  Coins,
  Edit3,
  Flame,
  Image as ImageIcon,
  LogOut,
  Phone,
  Trash2,
  X,
} from 'lucide-react';
import {useMemo, useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {api} from '../lib/api';
import type {PostItem, UserProfile} from '../types';
import {Avatar} from './Avatar';

interface ProfileViewProps {
  user: UserProfile;
  posts: PostItem[];
  onProfileUpdated: (updatedUser: UserProfile) => void;
  onRequestDeletePost: (post: PostItem) => void;
  onLogout: () => Promise<void>;
  loggingOut: boolean;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

function formatPostDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ProfileView({
  user,
  posts,
  onProfileUpdated,
  onRequestDeletePost,
  onLogout,
  loggingOut,
  onNotify,
}: ProfileViewProps) {
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  // Edit profile state
  const [editName, setEditName] = useState(user.name);
  const [editPhone, setEditPhone] = useState(user.phone || '');
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | null>(user.avatarUrl);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const headerAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const modalAvatarInputRef = useRef<HTMLInputElement | null>(null);

  // User's uploaded pictures, newest first
  const myPosts = useMemo(() => {
    return posts
      .filter((p) => p.authorId === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [posts, user.id]);

  async function readAndUploadFile(file: File): Promise<string> {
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
    return uploaded.imageUrl;
  }

  async function handleHeaderAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const imageUrl = await readAndUploadFile(file);
      const res = await api.updateProfile({avatarUrl: imageUrl});
      onProfileUpdated(res.user);
      setEditAvatarUrl(res.user.avatarUrl);
      onNotify('Profile photo updated.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update profile photo.', 'error');
    } finally {
      setUploadingAvatar(false);
      if (headerAvatarInputRef.current) headerAvatarInputRef.current.value = '';
    }
  }

  async function handleModalAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const imageUrl = await readAndUploadFile(file);
      setEditAvatarUrl(imageUrl);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to upload avatar.', 'error');
    } finally {
      setUploadingAvatar(false);
      if (modalAvatarInputRef.current) modalAvatarInputRef.current.value = '';
    }
  }

  function openEditModal() {
    setEditName(user.name);
    setEditPhone(user.phone || '');
    setEditAvatarUrl(user.avatarUrl);
    setEditOpen(true);
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({
        name: editName.trim(),
        phone: editPhone.trim(),
        avatarUrl: editAvatarUrl,
      });
      onProfileUpdated(res.user);
      setEditOpen(false);
      onNotify('Profile saved.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Instagram-style Profile Header */}
      <section className="rounded-xl border border-[#E5E0D5] bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
          {/* Circular profile picture (tap to change and upload) */}
          <div className="relative self-start sm:self-center shrink-0">
            <input
              ref={headerAvatarInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleHeaderAvatarChange}
              className="sr-only"
              id="profile-header-avatar-input"
            />
            <label
              htmlFor="profile-header-avatar-input"
              title="Tap to change profile photo"
              className="group relative block cursor-pointer rounded-full focus-within:ring-2 focus-within:ring-[#1B4332]"
            >
              <Avatar
                name={user.name}
                src={user.avatarUrl}
                size="xl"
                className="h-24 w-24 sm:h-28 sm:w-28 border-2 border-[#1B4332]/60 group-hover:opacity-85 transition-opacity"
              />
              <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#1B4332] text-[#FAF8F3]">
                <Camera className="h-4 w-4" />
              </span>
            </label>
            {uploadingAvatar && (
              <p className="mt-1.5 text-center text-[11px] font-medium text-[#1B4332]">
                Uploading...
              </p>
            )}
          </div>

          {/* Name, Actions & Three Stats */}
          <div className="flex-1 space-y-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#08090B]">{user.name}</h1>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-[#5A5750]">
                  <span>{user.email}</span>
                  {user.phone && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" />
                        <span>{user.phone}</span>
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={openEditModal}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-4 text-sm font-medium text-[#08090B] hover:bg-[#EFECE4] transition-colors whitespace-nowrap shrink-0"
                >
                  <Edit3 className="h-4 w-4" />
                  <span>Edit Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => void onLogout()}
                  disabled={loggingOut}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#08090B] px-4 text-sm font-semibold text-[#FAF8F3] hover:bg-[#1E222A] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{loggingOut ? 'Logging out...' : 'Log Out'}</span>
                </button>
              </div>
            </div>

            {/* Three Stats: Posts, Coins earned till date, Streak (days followed by fire) */}
            <div className="grid grid-cols-3 gap-4 border-t border-[#EFECE4] pt-5">
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-[#08090B]">
                  {myPosts.length}
                </div>
                <div className="mt-0.5 text-xs text-[#5A5750]">Posts</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-[#1B4332]">
                  {user.totalCoins}
                </div>
                <div className="mt-0.5 text-xs text-[#5A5750]">Coins earned till date</div>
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
          </div>
        </div>
      </section>

      {/* 3-Column Square-Thumbnail Grid (Instagram-style, newest first) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#E5E0D5] pb-3">
          <h2 className="text-base font-semibold text-[#08090B]">Uploaded Photos</h2>
          <span className="font-mono text-xs tabular-nums text-[#5A5750]">
            {myPosts.length} {myPosts.length === 1 ? 'photo' : 'photos'}
          </span>
        </div>

        {myPosts.length === 0 ? (
          <div className="rounded-xl border border-[#E5E0D5] bg-white p-12 text-center">
            <ImageIcon className="mx-auto h-9 w-9 text-[#1B4332] mb-3" />
            <h3 className="text-base font-semibold text-[#08090B]">No uploaded photos yet</h3>
            <p className="mt-1 text-sm text-[#5A5750]">
              Photos you add from Home/Feed will appear in this 3-column grid.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
            {myPosts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => setSelectedPost(post)}
                className="group relative aspect-square w-full overflow-hidden rounded-lg border border-[#E5E0D5] bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
              >
                <img
                  src={post.imageUrl}
                  alt={post.caption || post.title || 'Member photo'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-2 text-left opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="font-mono text-[11px] font-semibold text-[#FAF8F3]">
                    +{post.coinsAwarded} coins
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Post Detail Modal when tapping a thumbnail */}
      {selectedPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-post-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#08090B]/75 p-4"
        >
          <div className="w-full max-w-xl overflow-hidden rounded-xl border border-[#E5E0D5] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EFECE4] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <Avatar name={user.name} src={user.avatarUrl} size="sm" />
                <div>
                  <h2 id="profile-post-modal-title" className="text-sm font-semibold text-[#08090B]">
                    {user.name}
                  </h2>
                  <p className="text-xs text-[#5A5750]">{formatPostDate(selectedPost.createdAt)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label="Close post details"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5A5750] hover:bg-[#FAF8F3] hover:text-[#08090B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bg-[#08090B]">
              <img
                src={selectedPost.imageUrl}
                alt={selectedPost.caption || selectedPost.title || 'Member photo'}
                referrerPolicy="no-referrer"
                className="max-h-[60vh] w-full object-contain"
              />
            </div>

            <div className="space-y-4 p-5">
              <p className="text-sm text-[#08090B] leading-relaxed">
                {selectedPost.caption || (
                  <span className="text-[#5A5750]">No caption added.</span>
                )}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE4] pt-4">
                <div className="flex items-center gap-4 text-xs text-[#5A5750]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{formatPostDate(selectedPost.createdAt)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#1B4332]">
                    <Coins className="h-3.5 w-3.5 text-[#D97706]" />
                    <span>+{selectedPost.coinsAwarded} coins earned</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const target = selectedPost;
                    setSelectedPost(null);
                    onRequestDeletePost(target);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Post</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal (Name, Phone, Avatar) */}
      {editOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#08090B]/75 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EFECE4] pb-4">
              <h2 id="edit-profile-modal-title" className="text-lg font-semibold text-[#08090B]">
                Edit Profile
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close edit profile"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5A5750] hover:bg-[#FAF8F3] hover:text-[#08090B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div className="flex items-center gap-4">
                <Avatar name={editName || user.name} src={editAvatarUrl} size="lg" />
                <div className="space-y-1.5">
                  <input
                    ref={modalAvatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleModalAvatarChange}
                    className="sr-only"
                    id="edit-modal-avatar-input"
                  />
                  <label
                    htmlFor="edit-modal-avatar-input"
                    className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-3 text-xs font-medium text-[#08090B] hover:bg-[#EFECE4]"
                  >
                    <Camera className="h-3.5 w-3.5 text-[#1B4332]" />
                    <span>{uploadingAvatar ? 'Uploading...' : 'Upload New Avatar'}</span>
                  </label>
                  {editAvatarUrl && (
                    <button
                      type="button"
                      onClick={() => setEditAvatarUrl(null)}
                      className="block text-xs text-[#5A5750] hover:text-[#08090B]"
                    >
                      Remove photo
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="edit-profile-name" className="block text-sm font-medium text-[#08090B]">
                  Full Name
                </label>
                <input
                  id="edit-profile-name"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-11 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-3.5 text-sm text-[#08090B] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="edit-profile-phone" className="block text-sm font-medium text-[#08090B]">
                  Phone Number
                </label>
                <input
                  id="edit-profile-phone"
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="e.g. +1 555 234 5678"
                  className="w-full h-11 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-3.5 text-sm text-[#08090B] placeholder:text-[#78756E] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] px-4 text-sm font-medium text-[#08090B] hover:bg-[#EFECE4]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile || uploadingAvatar}
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-[#1B4332] px-5 text-sm font-semibold text-[#FAF8F3] hover:bg-[#2D6A4F] disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
