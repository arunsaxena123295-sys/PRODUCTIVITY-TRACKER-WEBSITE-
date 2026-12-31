import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
  maxTilt?: number;
}

export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  glowColor = 'rgba(167, 139, 250, 0.16)',
  maxTilt = 6,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState({ rotateX: 0, rotateY: 0, spotX: 50, spotY: 50 });
  const [hovering, setHovering] = useState(false);
  const [enableTilt, setEnableTilt] = useState(true);

  useEffect(() => {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setEnableTilt(canHover.matches && !reduced.matches);
    update();
    canHover.addEventListener('change', update);
    reduced.addEventListener('change', update);
    return () => {
      canHover.removeEventListener('change', update);
      reduced.removeEventListener('change', update);
    };
  }, []);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enableTilt) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTransform({
      rotateX: (0.5 - y) * maxTilt * 2,
      rotateY: (x - 0.5) * maxTilt * 2,
      spotX: x * 100,
      spotY: y * 100,
    });
  };

  const reset = () => {
    setHovering(false);
    setTransform({ rotateX: 0, rotateY: 0, spotX: 50, spotY: 50 });
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseEnter={() => enableTilt && setHovering(true)}
      onMouseLeave={reset}
      animate={
        enableTilt
          ? { rotateX: transform.rotateX, rotateY: transform.rotateY }
          : { rotateX: 0, rotateY: 0 }
      }
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      style={enableTilt ? { transformStyle: 'preserve-3d', perspective: 900 } : undefined}
      className={`glass-card glow-border relative overflow-hidden transition-colors duration-300 hover:bg-white/[0.06] ${className}`}
    >
      {enableTilt && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: hovering ? 1 : 0,
            background: `radial-gradient(360px circle at ${transform.spotX}% ${transform.spotY}%, ${glowColor}, transparent 65%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
};
