export type UserRole = 'member' | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  phone: string;
  avatarUrl: string | null;
  coins: number;
  totalCoins: number;
  postCount: number;
  streakDays: number;
  createdAt: string;
  isActiveAdmin: boolean;
}

export type AdminSeatStatus =
  | {occupied: false}
  | {occupied: true; adminName: string; claimedAt: string};

export interface PostItem {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl?: string | null;
  title: string;
  caption: string;
  category: string;
  imageUrl: string;
  coinsAwarded: number;
  createdAt: string;
}

export interface TransactionItem {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  reason: string;
  awardedByName: string;
  createdAt: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  avatarUrl: string | null;
  coins: number;
  postCount: number;
  isActiveAdmin: boolean;
}

export interface AdminMember extends UserProfile {
  isCommunityShowcase: boolean;
}

export interface BootstrapData {
  adminSeat: AdminSeatStatus;
  stats: {
    memberCount: number;
    postCount: number;
    totalCoins: number;
  };
}

export interface MeData {
  user: UserProfile;
  isAdmin: boolean;
  adminSeat: AdminSeatStatus;
  transactions: TransactionItem[];
  leaderboard: LeaderboardEntry[];
}

export interface AdminOverviewData {
  adminSeat: AdminSeatStatus;
  stats: {
    totalMembers: number;
    totalPosts: number;
    totalCoins: number;
  };
  members: AdminMember[];
  posts: PostItem[];
  transactions: TransactionItem[];
}
