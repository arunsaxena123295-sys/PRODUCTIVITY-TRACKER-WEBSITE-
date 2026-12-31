import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] ${
        compact ? 'px-4 py-8' : 'px-6 py-12'
      }`}
    >
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--accent-primary)]/20 via-[var(--accent-secondary)]/15 to-[var(--accent-tertiary)]/20 border border-white/10 text-[var(--accent-primary)]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-display text-base font-semibold text-white">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-[#9299AD]">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="gradient-btn mt-4 rounded-xl px-4 py-2 text-sm font-medium"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
