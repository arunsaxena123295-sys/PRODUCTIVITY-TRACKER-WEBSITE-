import React from 'react';

interface FlowLogoProps {
  compact?: boolean;
  className?: string;
}

export const FlowLogo: React.FC<FlowLogoProps> = ({ compact = false, className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] border border-white/10 shadow-glow-sm">
        <svg viewBox="0 0 64 64" className="h-6 w-6" aria-hidden="true">
          <defs>
            <linearGradient id="flow-logo-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--accent-primary)" />
              <stop offset="52%" stopColor="var(--accent-secondary)" />
              <stop offset="100%" stopColor="var(--accent-tertiary)" />
            </linearGradient>
          </defs>
          <circle
            cx="32"
            cy="32"
            r="21"
            fill="none"
            stroke="url(#flow-logo-grad)"
            strokeWidth="4.5"
            strokeDasharray="96 36"
            strokeLinecap="round"
          />
          <path
            d="M19 32c5-11 21-11 26 0-5 11-21 11-26 0z"
            fill="url(#flow-logo-grad)"
            opacity="0.95"
          />
          <circle cx="32" cy="32" r="5" fill="#080B16" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-base font-bold tracking-[0.12em] text-white">
            FLOW<span className="gradient-text">SPACE</span>
          </span>
        </div>
      )}
    </div>
  );
};
