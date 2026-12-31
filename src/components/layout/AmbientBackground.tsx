import React from 'react';

interface AmbientBackgroundProps {
  intensity?: 'landing' | 'dashboard';
}

export const AmbientBackground: React.FC<AmbientBackgroundProps> = ({ intensity = 'dashboard' }) => {
  const orbOpacity = intensity === 'landing' ? 'opacity-35' : 'opacity-20';
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 bg-[#080B16]" />
      <div className="space-grid absolute inset-0 opacity-70" />
      <div
        className={`absolute -top-40 -left-32 h-[520px] w-[520px] rounded-full blur-[130px] animate-pulse-glow ${orbOpacity}`}
        style={{ background: 'radial-gradient(circle, var(--accent-primary) 0%, transparent 70%)' }}
      />
      <div
        className={`absolute top-[28%] -right-40 h-[540px] w-[540px] rounded-full blur-[140px] animate-pulse-glow ${orbOpacity}`}
        style={{
          background: 'radial-gradient(circle, var(--accent-secondary) 0%, transparent 70%)',
          animationDelay: '2.5s',
        }}
      />
      <div
        className={`absolute -bottom-44 left-[25%] h-[480px] w-[480px] rounded-full blur-[130px] animate-pulse-glow ${orbOpacity}`}
        style={{
          background: 'radial-gradient(circle, var(--accent-tertiary) 0%, transparent 70%)',
          animationDelay: '5s',
        }}
      />
      {/* Subtle static stardust particles */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.55) 1px, transparent 1px), radial-gradient(rgba(167,139,250,0.45) 1px, transparent 1px)',
          backgroundSize: '120px 120px, 190px 190px',
          backgroundPosition: '15px 25px, 60px 85px',
        }}
      />
    </div>
  );
};
