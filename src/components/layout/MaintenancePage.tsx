import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Wrench } from 'lucide-react';
import { AmbientBackground } from './AmbientBackground';
import { FlowLogo } from '../ui/FlowLogo';

interface MaintenancePageProps {
  title: string;
  message: string;
}

export const MaintenancePage: React.FC<MaintenancePageProps> = ({ title, message }) => {
  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center px-4 py-12 text-white overflow-hidden">
      <AmbientBackground intensity="landing" />
      <div className="relative z-10 w-full max-w-lg glass-card-strong border border-white/15 p-6 sm:p-10 text-center">
        <div className="mx-auto mb-6 flex justify-center">
          <FlowLogo />
        </div>
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/15 text-amber-300 shadow-[0_0_24px_-6px_rgba(251,191,36,0.45)]">
          <Wrench className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
          {title} is upgrading
        </h1>
        <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#9299AD]">
          {message}
        </p>
        <p className="mt-5 text-xs text-[#9299AD]">
          Your local workspace data remains safely stored in your browser.
        </p>
        <div className="mt-7 flex justify-center">
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#9299AD] transition hover:bg-white/[0.08] hover:text-white"
          >
            <Shield className="h-3.5 w-3.5" />
            Administrator Access
          </Link>
        </div>
      </div>
    </div>
  );
};
