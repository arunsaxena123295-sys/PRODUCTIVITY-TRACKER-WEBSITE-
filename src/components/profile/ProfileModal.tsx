import React, { useEffect, useRef, useState } from 'react';
import { Camera, Plus, Sparkles, Trash2, User, X } from 'lucide-react';
import { ThemeId } from '../../types/flowspace';
import { useFlow } from '../../context/FlowContext';
import { compressImageFile } from '../../data/storage';
import { ConfirmDialog, Modal } from '../ui/Modal';
import { useToast } from '../ui/Toast';

export const THEME_OPTIONS: Array<{ id: ThemeId; name: string; description: string; swatch: string }> = [
  {
    id: 'nebula',
    name: 'Nebula Glow',
    description: 'Purple → Electric Blue → Cyan',
    swatch: 'linear-gradient(135deg, #A78BFA, #6366F1, #22D3EE)',
  },
  {
    id: 'aurora',
    name: 'Aurora Drift',
    description: 'Emerald → Cyan → Indigo',
    swatch: 'linear-gradient(135deg, #34D399, #22D3EE, #818CF8)',
  },
  {
    id: 'solar',
    name: 'Solar Pulse',
    description: 'Violet → Pink → Amber',
    swatch: 'linear-gradient(135deg, #C084FC, #EC4899, #FB923C)',
  },
  {
    id: 'midnight',
    name: 'Midnight Cobalt',
    description: 'Indigo → Cobalt → Sky',
    swatch: 'linear-gradient(135deg, #818CF8, #3B82F6, #38BDF8)',
  },
];

const SUGGESTED_INTERESTS = [
  'Deep Work',
  'Coding',
  'Design',
  'Reading',
  'Fitness',
  'Mindfulness',
  'Writing',
  'Business',
  'Creativity',
  'Languages',
];

interface ProfileFormProps {
  onSaved?: () => void;
  compact?: boolean;
}

export const ProfileForm: React.FC<ProfileFormProps> = ({ onSaved, compact = false }) => {
  const { profile, activeTheme, saveProfile, deleteProfile } = useFlow();
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(profile?.avatarDataUrl ?? null);
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [currentGoal, setCurrentGoal] = useState(profile?.currentGoal ?? '');
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? []);
  const [interestDraft, setInterestDraft] = useState('');
  const [theme, setTheme] = useState<ThemeId>(profile?.theme ?? activeTheme);
  const [error, setError] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    setFullName(profile?.fullName ?? '');
    setAvatarDataUrl(profile?.avatarDataUrl ?? null);
    setBio(profile?.bio ?? '');
    setCurrentGoal(profile?.currentGoal ?? '');
    setInterests(profile?.interests ?? []);
    setTheme(profile?.theme ?? activeTheme);
  }, [profile, activeTheme]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please choose an image file', { variant: 'error' });
      return;
    }
    try {
      const compressed = await compressImageFile(file, 256);
      setAvatarDataUrl(compressed);
      showToast('Profile photo ready', { description: 'Save profile to persist your change.', variant: 'info' });
    } catch {
      showToast('Could not process image', { variant: 'error' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const toggleInterest = (tag: string) => {
    setInterests((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const addCustomInterest = () => {
    const trimmed = interestDraft.trim();
    if (!trimmed) return;
    if (!interests.includes(trimmed)) {
      setInterests((prev) => [...prev, trimmed].slice(0, 12));
    }
    setInterestDraft('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Please enter your name to personalize your workspace.');
      return;
    }
    setError('');
    saveProfile({
      fullName: fullName.trim(),
      avatarDataUrl,
      bio: bio.trim(),
      currentGoal: currentGoal.trim(),
      interests,
      theme,
    });
    showToast(profile ? 'Profile updated' : 'Welcome to FLOWSPACE', {
      description: 'Saved locally in your browser — no account needed.',
    });
    onSaved?.();
  };

  const handleDelete = () => {
    deleteProfile();
    setFullName('');
    setAvatarDataUrl(null);
    setBio('');
    setCurrentGoal('');
    setInterests([]);
    showToast('Profile removed', { description: 'Your productivity entries were kept safely.', variant: 'info' });
    onSaved?.();
  };

  return (
    <>
      <form onSubmit={handleSubmit} className={compact ? 'space-y-4' : 'space-y-6'}>
        {/* Local-only reassurance badge */}
        <div className="flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/[0.06] px-3.5 py-2 text-xs text-cyan-200">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
          <span>Optional local profile — stored strictly in this browser. No login or password required.</span>
        </div>

        {/* Avatar uploader */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative h-20 w-20 shrink-0">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[var(--accent-primary)]/25 via-[var(--accent-secondary)]/20 to-[var(--accent-tertiary)]/25 shadow-glow-sm">
              {avatarDataUrl ? (
                <img src={avatarDataUrl} alt={fullName || 'Profile'} className="h-full w-full object-cover" />
              ) : (
                <User className="h-8 w-8 text-white/75" />
              )}
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-xl gradient-btn border border-[#080B16]"
              aria-label="Upload profile picture"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-white">Profile Picture</p>
            <p className="text-xs text-[#9299AD]">Upload a portrait or avatar. Automatically resized for fast local storage.</p>
            <div className="flex flex-wrap gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/10"
              >
                {avatarDataUrl ? 'Change Photo' : 'Upload Photo'}
              </button>
              {avatarDataUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarDataUrl(null)}
                  className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Name & Current Goal */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-name" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
              Full Name <span className="text-rose-400">*</span>
            </label>
            <input
              id="profile-name"
              type="text"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Alex Rivera"
              className="glass-input"
              maxLength={60}
            />
            {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}
          </div>
          <div>
            <label htmlFor="profile-goal" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
              Current Goal
            </label>
            <input
              id="profile-goal"
              type="text"
              value={currentGoal}
              onChange={(e) => setCurrentGoal(e.target.value)}
              placeholder="e.g. Build a daily deep work habit"
              className="glass-input"
              maxLength={100}
            />
          </div>
        </div>

        {/* Short Bio */}
        <div>
          <label htmlFor="profile-bio" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
            Short Personal Bio
          </label>
          <textarea
            id="profile-bio"
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="A sentence about what you're building or focusing on right now..."
            className="glass-input resize-none"
            maxLength={220}
          />
        </div>

        {/* Interests */}
        <div>
          <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
            Main Interests
          </label>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_INTERESTS.map((tag) => {
              const active = interests.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleInterest(tag)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition border ${
                    active
                      ? 'border-[var(--accent-primary)]/60 bg-[var(--accent-primary)]/20 text-white shadow-glow-sm'
                      : 'border-white/10 bg-white/[0.03] text-[#9299AD] hover:bg-white/[0.07] hover:text-white'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
            {interests
              .filter((t) => !SUGGESTED_INTERESTS.includes(t))
              .map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-tertiary)]/50 bg-[var(--accent-tertiary)]/15 px-3 py-1 text-xs font-medium text-white"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => toggleInterest(tag)}
                    aria-label={`Remove ${tag}`}
                    className="hover:text-rose-300"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
          </div>
          <div className="mt-2.5 flex gap-2">
            <input
              type="text"
              value={interestDraft}
              onChange={(e) => setInterestDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomInterest();
                }
              }}
              placeholder="Add custom interest..."
              className="glass-input py-2 text-xs"
              maxLength={24}
            />
            <button
              type="button"
              onClick={addCustomInterest}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.05] px-3 text-xs font-medium text-white transition hover:bg-white/10"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>

        {/* Preferred Theme */}
        <div>
          <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
            Preferred Theme
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {THEME_OPTIONS.map((opt) => {
              const selected = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTheme(opt.id)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                    selected
                      ? 'border-[var(--accent-primary)]/70 bg-white/[0.08] shadow-glow-sm'
                      : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                  }`}
                >
                  <span
                    className="h-8 w-8 shrink-0 rounded-lg border border-white/15"
                    style={{ background: opt.swatch }}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white">{opt.name}</p>
                    <p className="truncate text-[11px] text-[#9299AD]">{opt.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
          {profile ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Profile
            </button>
          ) : (
            <span className="text-xs text-[#9299AD]">You can edit or remove this anytime.</span>
          )}
          <button type="submit" className="gradient-btn rounded-xl px-6 py-2.5 text-sm font-semibold">
            {profile ? 'Save Profile Changes' : 'Save Profile'}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete profile information?"
        description="This will remove your saved name, photo, bio, goal, and interests from this browser. Your tasks, journal, mood, focus sessions, and learning notes will remain untouched."
        confirmLabel="Delete Profile"
      />
    </>
  );
};

export const ProfileModal: React.FC = () => {
  const { profile, profileModalOpen, closeProfileModal } = useFlow();
  return (
    <Modal
      open={profileModalOpen}
      onClose={closeProfileModal}
      title={profile ? 'Your FLOWSPACE Profile' : 'Create Your Profile'}
      subtitle={
        profile
          ? 'Update your personal details, goal, and workspace theme.'
          : 'Personalize your dashboard greeting and goals — completely optional.'
      }
      maxWidth="max-w-2xl"
    >
      <ProfileForm onSaved={closeProfileModal} compact />
    </Modal>
  );
};
