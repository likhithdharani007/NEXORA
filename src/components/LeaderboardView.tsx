import {Coins, Trophy} from 'lucide-react';
import type {LeaderboardEntry, UserProfile} from '../types';
import {Avatar} from './Avatar';

interface LeaderboardViewProps {
  currentUser: UserProfile;
  leaderboard: LeaderboardEntry[];
}

export function LeaderboardView({currentUser, leaderboard}: LeaderboardViewProps) {
  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#E5E0D5] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#08090B]">Leaderboard</h1>
          <p className="mt-1 text-sm text-[#5A5750]">
            Top 10 NEXORA members ranked by total coins earned.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 font-mono text-sm font-semibold tabular-nums text-[#1B4332]">
          <Trophy className="h-4 w-4" />
          <span>Your Balance: {currentUser.totalCoins} coins</span>
        </div>
      </section>

      <section className="rounded-xl border border-[#E5E0D5] bg-white divide-y divide-[#EFECE4]">
        {leaderboard.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5A5750]">
            No ranked members yet. Share a photo to claim the top spot.
          </div>
        ) : (
          leaderboard.map((entry, idx) => {
            const isSelf = entry.id === currentUser.id;
            return (
              <div
                key={entry.id}
                className={`flex items-center justify-between gap-4 px-5 py-4 ${
                  isSelf ? 'bg-[#EFF6F2]' : ''
                }`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className={`w-7 font-mono text-sm font-bold tabular-nums ${
                      idx < 3 ? 'text-[#1B4332]' : 'text-[#6B675E]'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <Avatar name={entry.name} src={entry.avatarUrl} size="md" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#08090B]">
                      {entry.name}
                      {isSelf && (
                        <span className="ml-2 text-xs font-medium text-[#1B4332]">(You)</span>
                      )}
                    </div>
                    <div className="text-xs text-[#5A5750]">
                      {entry.postCount} {entry.postCount === 1 ? 'post' : 'posts'}
                    </div>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 font-mono text-base font-bold tabular-nums text-[#1B4332] whitespace-nowrap shrink-0">
                  <Coins className="h-4 w-4 text-[#D97706]" />
                  <span>{entry.coins}</span>
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
