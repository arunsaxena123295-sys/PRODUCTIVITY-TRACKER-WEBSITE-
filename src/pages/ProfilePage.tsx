import React from 'react';
import { Calendar, ShieldCheck, Target, User } from 'lucide-react';
import { useFlow } from '../context/FlowContext';
import { ProfileForm } from '../components/profile/ProfileModal';
import { formatDisplayDate } from '../utils/date';

export const ProfilePage: React.FC = () => {
  const { profile, tasks, focusSessions, journal, learning, moods } = useFlow();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile Preview Card */}
        <section className="lg:col-span-4 space-y-4">
          <div className="glass-card-strong p-6 text-center border border-white/10">
            <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[var(--accent-primary)]/30 via-[var(--accent-secondary)]/20 to-[var(--accent-tertiary)]/25 shadow-glow">
              {profile?.avatarDataUrl ? (
                <img src={profile.avatarDataUrl} alt={profile.fullName} className="h-full w-full object-cover" />
              ) : (
                <User className="h-10 w-10 text-white/80" />
              )}
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-white">
              {profile ? profile.fullName : 'Guest Explorer'}
            </h2>
            <p className="mt-1.5 text-sm text-[#9299AD]">
              {profile?.bio || 'Create an optional profile to personalize your FLOWSPACE greeting and goals.'}
            </p>

            {profile?.currentGoal && (
              <div className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 text-left">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-tertiary)]">
                  <Target className="h-3 w-3" /> Current Goal
                </p>
                <p className="mt-1 text-xs text-white/90">{profile.currentGoal}</p>
              </div>
            )}

            {profile?.interests && profile.interests.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {profile.interests.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[11px] text-white/85"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {profile?.createdAt && (
              <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-[#9299AD]">
                <Calendar className="h-3 w-3" />
                Created {formatDisplayDate(profile.createdAt.slice(0, 10))}
              </p>
            )}
          </div>

          {/* Local Workspace Stats */}
          <div className="glass-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              Local-First Privacy
            </div>
            <p className="text-xs text-[#9299AD] leading-relaxed">
              Your profile and entries live solely inside your browser's <code className="rounded bg-white/10 px-1">localStorage</code>. No account, no password, no external tracking.
            </p>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.07] text-center">
              <div>
                <p className="font-display text-lg font-bold text-white">{tasks.length}</p>
                <p className="text-[10px] text-[#9299AD]">Tasks</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-white">{focusSessions.length}</p>
                <p className="text-[10px] text-[#9299AD]">Sessions</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-white">
                  {journal.length + learning.length + moods.length}
                </p>
                <p className="text-[10px] text-[#9299AD]">Logs</p>
              </div>
            </div>
          </div>
        </section>

        {/* Full Profile Editor */}
        <section className="lg:col-span-8 glass-card p-6 sm:p-8">
          <h3 className="font-display text-xl font-semibold text-white mb-1">
            {profile ? 'Edit Your Profile' : 'Create Your Profile'}
          </h3>
          <p className="text-sm text-[#9299AD] mb-6">
            Changes save immediately to this browser and update your greeting across every page.
          </p>
          <ProfileForm />
        </section>
      </div>
    </div>
  );
};
