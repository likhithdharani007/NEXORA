import type {
  AdminMember,
  AdminOverviewData,
  AdminSeatStatus,
  BootstrapData,
  MeData,
  PostItem,
  TransactionItem,
  UserProfile,
} from '../types';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as {error?: string} & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
  isAdmin: boolean;
  adminSeat: AdminSeatStatus;
  justRegistered?: boolean;
}

export const api = {
  getBootstrap: () => apiRequest<BootstrapData>('/api/bootstrap'),

  registerMember: (payload: {name: string; email: string; password: string}) =>
    apiRequest<AuthResponse>('/api/auth/register-member', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  registerAdmin: (payload: {name: string; email: string; password: string}) =>
    apiRequest<AuthResponse>('/api/auth/register-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: {email: string; password: string; asAdmin?: boolean}) =>
    apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    apiRequest<{loggedOut: boolean; seatReleased: boolean; adminSeat: AdminSeatStatus}>('/api/auth/logout', {
      method: 'POST',
    }),

  getMe: () => apiRequest<MeData>('/api/me'),

  updateProfile: (payload: {name?: string; phone?: string; avatarUrl?: string | null}) =>
    apiRequest<{user: UserProfile}>('/api/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getPosts: () => apiRequest<{posts: PostItem[]; adminSeat: AdminSeatStatus}>('/api/posts'),

  uploadImage: (dataUrl: string, filename: string) =>
    apiRequest<{imageUrl: string}>('/api/uploads', {
      method: 'POST',
      body: JSON.stringify({dataUrl, filename}),
    }),

  createPost: (payload: {title?: string; caption?: string; category?: string; imageUrl: string}) =>
    apiRequest<{post: PostItem; coinsEarned: number; updatedCoins: number; user: UserProfile}>('/api/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deletePost: (postId: string) =>
    apiRequest<{deletedPostId: string}>(`/api/posts/${encodeURIComponent(postId)}`, {
      method: 'DELETE',
    }),

  getAdminOverview: () => apiRequest<AdminOverviewData>('/api/admin/overview'),

  adminAddMember: (payload: {name: string; email: string; password: string; initialCoins: number}) =>
    apiRequest<{member: AdminMember}>('/api/admin/members', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminDeleteMember: (memberId: string) =>
    apiRequest<{deletedMemberId: string; deletedMemberName: string; removedPostCount: number}>(
      `/api/admin/members/${encodeURIComponent(memberId)}`,
      {
        method: 'DELETE',
      },
    ),

  adminAwardCoins: (payload: {userId: string; amount: number; reason: string}) =>
    apiRequest<{member: UserProfile; transaction: TransactionItem}>('/api/admin/award-coins', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminDeletePost: (postId: string) =>
    apiRequest<{deletedPostId: string}>(`/api/admin/posts/${encodeURIComponent(postId)}`, {
      method: 'DELETE',
    }),
};
