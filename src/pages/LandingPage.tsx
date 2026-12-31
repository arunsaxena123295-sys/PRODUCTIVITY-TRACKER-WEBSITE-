import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Compass,
  GraduationCap,
  Menu,
  Smile,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { useFlow } from '../context/FlowContext';
import { usePublicConfig } from '../context/PublicConfigContext';
import { PublicFeatureId } from '../types/admin';
import { AmbientBackground } from '../components/layout/AmbientBackground';
import { FlowLogo } from '../components/ui/FlowLogo';
import { TiltCard } from '../components/ui/TiltCard';
import { CircularProgress } from '../components/ui/CircularProgress';
import { ProfileModal } from '../components/profile/ProfileModal';

gsap.registerPlugin(ScrollTrigger);

const FEATURE_STYLE_MAP: Record<
  PublicFeatureId,
  { icon: React.FC<{ className?: string }>; gradient: string; iconColor: string; glow: string; route: string }
> = {
  tasks: {
    icon: CheckSquare,
    gradient: 'from-violet-500/25 via-indigo-500/15 to-transparent',
    iconColor: 'text-violet-300',
    glow: 'rgba(167,139,250,0.22)',
    route: '/tasks',
  },
  focus: {
    icon: Timer,
    gradient: 'from-indigo-500/25 via-blue-500/15 to-transparent',
    iconColor: 'text-indigo-300',
    glow: 'rgba(99,102,241,0.22)',
    route: '/focus',
  },
  mood: {
    icon: Smile,
    gradient: 'from-cyan-500/25 via-sky-500/15 to-transparent',
    iconColor: 'text-cyan-300',
    glow: 'rgba(34,211,238,0.2)',
    route: '/mood',
  },
  journal: {
    icon: BookOpen,
    gradient: 'from-fuchsia-500/25 via-purple-500/15 to-transparent',
    iconColor: 'text-fuchsia-300',
    glow: 'rgba(232,121,249,0.2)',
    route: '/journal',
  },
  learning: {
    icon: GraduationCap,
    gradient: 'from-emerald-500/25 via-teal-500/15 to-transparent',
    iconColor: 'text-emerald-300',
    glow: 'rgba(52,211,153,0.18)',
    route: '/learning',
  },
  analytics: {
    icon: BarChart3,
    gradient: 'from-blue-500/25 via-indigo-500/15 to-transparent',
    iconColor: 'text-sky-300',
    glow: 'rgba(56,189,248,0.2)',
    route: '/analytics',
  },
  ai: {
    icon: Sparkles,
    gradient: 'from-violet-500/30 via-pink-500/20 to-cyan-500/10',
    iconColor: 'text-pink-300',
    glow: 'rgba(236,72,153,0.2)',
    route: '/ai',
  },
  calendar: {
    icon: Compass,
    gradient: 'from-amber-500/20 via-violet-500/10 to-transparent',
    iconColor: 'text-amber-300',
    glow: 'rgba(251,191,36,0.18)',
    route: '/calendar',
  },
};

const STEPS = [
  {
    number: '01',
    title: 'Plan Your Day',
    description: 'Set clear priorities, organize tasks by category, and pick the single milestone that matters most.',
    icon: Compass,
  },
  {
    number: '02',
    title: 'Focus on Your Goals',
    description: 'Protect deep work blocks with Focus Mode, log your mood, and write concise learning notes as you go.',
    icon: Target,
  },
  {
    number: '03',
    title: 'Analyze Your Growth',
    description: 'Review honest analytics, monthly calendar streaks, and FLOW AI insights to sharpen tomorrow.',
    icon: TrendingUp,
  },
];

export const LandingPage: React.FC = () => {
  const { profile, openProfileModal, tasks, focusSessions, learning } = useFlow();
  const { content, features } = usePublicConfig();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleFeatures = features.filter((f) => f.enabled);
  const completedTasks = tasks.filter((t) => t.completed).length;
  const totalFocusMinutes = focusSessions
    .filter((s) => s.completed && s.mode !== 'shortBreak' && s.mode !== 'longBreak')
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  // Prevent background scrolling when mobile menu is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const isMobile = window.innerWidth < 768;
    // Smooth Lenis scrolling scoped strictly to desktop/tablet Landing Page for best mobile touch feel
    const lenis = isMobile
      ? null
      : new Lenis({
          duration: 1.0,
          smoothWheel: true,
        });

    const raf = (time: number) => lenis?.raf(time * 1000);
    if (lenis) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      if (progressBarRef.current) {
        gsap.to(progressBarRef.current, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: containerRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.25,
          },
        });
      }

      // Reduce heavy parallax on small screens
      mm.add('(min-width: 1024px)', () => {
        gsap.to('.hero-float-parallax', {
          y: -36,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero-section',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      });

      gsap.utils.toArray<HTMLElement>('.gsap-reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: isMobile ? 20 : 34 },
          {
            opacity: 1,
            y: 0,
            duration: isMobile ? 0.6 : 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          }
        );
      });

      gsap.fromTo(
        '.feature-card-item',
        { opacity: 0, y: isMobile ? 18 : 30, scale: 0.97 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.65,
          stagger: 0.06,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.features-grid',
            start: 'top 86%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '.steps-line-fill',
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: '.steps-section',
            start: 'top 74%',
            end: 'bottom 68%',
            scrub: 0.4,
          },
        }
      );

      gsap.fromTo(
        '.dashboard-preview-frame',
        { opacity: 0.35, y: isMobile ? 24 : 44, scale: 0.97 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.dashboard-preview-frame',
            start: 'top 88%',
            once: true,
          },
        }
      );
    }, containerRef);

    const onResize = () => ScrollTrigger.refresh();
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      mm.revert();
      ctx.revert();
      if (lenis) {
        gsap.ticker.remove(raf);
        lenis.destroy();
      }
    };
  }, [visibleFeatures.length]);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div ref={containerRef} className="relative min-h-screen overflow-x-clip text-white">
      <AmbientBackground intensity="landing" />

      {/* Scroll Progress Line */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-[70] h-[2px] origin-left scale-x-0"
        style={{ background: 'var(--gradient-main)' }}
      />

      {/* Sticky Top Navbar */}
      <header className="fixed top-0 left-0 right-0 z-[60] border-b border-white/[0.06] bg-[#080B16]/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0" aria-label="FLOWSPACE Home">
            <FlowLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#9299AD]">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="transition hover:text-white"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="transition hover:text-white"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('preview')}
              className="transition hover:text-white"
            >
              Preview
            </button>
            <Link to="/dashboard" className="transition hover:text-white">
              Dashboard
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={openProfileModal}
              className="flex h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-2.5 sm:px-3.5 text-xs sm:text-sm font-medium text-white transition hover:border-[var(--accent-primary)]/50 hover:bg-white/[0.09]"
              aria-label={profile ? `Edit profile for ${profile.fullName}` : 'Create Your Profile'}
            >
              {profile?.avatarDataUrl ? (
                <img
                  src={profile.avatarDataUrl}
                  alt={profile.fullName}
                  className="h-6 w-6 rounded-full object-cover ring-1 ring-white/20"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[var(--accent-primary)]/40 to-[var(--accent-tertiary)]/40">
                  <User className="h-3.5 w-3.5" />
                </span>
              )}
              <span className="hidden sm:inline max-w-[120px] truncate">
                {profile ? profile.fullName.split(' ')[0] : 'Profile'}
              </span>
            </button>

            <Link
              to="/dashboard"
              className="hidden sm:inline-flex gradient-btn items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold"
            >
              Open App
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex md:hidden h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/[0.08] bg-[#080B16]/95 px-4 py-4 space-y-2 backdrop-blur-xl">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="block w-full rounded-xl px-3 py-2 text-left text-sm text-[#9299AD] hover:bg-white/[0.05] hover:text-white"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="block w-full rounded-xl px-3 py-2 text-left text-sm text-[#9299AD] hover:bg-white/[0.05] hover:text-white"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('preview')}
              className="block w-full rounded-xl px-3 py-2 text-left text-sm text-[#9299AD] hover:bg-white/[0.05] hover:text-white"
            >
              Preview
            </button>
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="gradient-btn mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
            >
              Open Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </header>

      <main className="relative z-10">
        {/* SECTION 1: HERO */}
        <section className="hero-section relative pt-28 pb-20 sm:pt-36 sm:pb-28 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto max-w-4xl text-center">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-[#cbd2e6] backdrop-blur-md"
              >
                <span className="h-2 w-2 rounded-full bg-[var(--accent-tertiary)] shadow-[0_0_10px_var(--accent-tertiary)]" />
                {content.tagline} · Zero login required
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="font-display font-bold tracking-tight leading-[1.06] break-words"
                style={{ fontSize: 'clamp(2.1rem, 6.2vw, 4.65rem)' }}
              >
                <span className="text-white">{content.heroHeadingLine1}</span>
                <br />
                <span className="gradient-text">{content.heroHeadingLine2}</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.18, ease: 'easeOut' }}
                className="mx-auto mt-5 sm:mt-6 max-w-2xl text-sm sm:text-base md:text-lg leading-relaxed text-[#9299AD] px-1"
              >
                {content.heroDescription}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.28, ease: 'easeOut' }}
                className="mt-8 sm:mt-9 flex flex-col sm:flex-row items-center justify-center gap-3"
              >
                <button
                  type="button"
                  onClick={openProfileModal}
                  className="gradient-btn touch-btn group inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl px-6 sm:px-7 py-3.5 text-sm sm:text-base font-semibold"
                >
                  <User className="h-4 w-4 transition-transform group-hover:scale-110" />
                  {profile ? 'Edit Your Profile' : content.heroPrimaryCta}
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('features')}
                  className="touch-btn inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-6 sm:px-7 py-3.5 text-sm sm:text-base font-semibold text-white backdrop-blur-md transition hover:border-white/30 hover:bg-white/[0.08]"
                >
                  {content.heroSecondaryCta}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </motion.div>
            </div>

            {/* Hero floating UI cards + Dashboard Preview composition */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="relative mx-auto mt-14 max-w-5xl"
            >
              {/* Floating side pill left */}
              <div className="hero-float-parallax hidden lg:block absolute -left-8 top-12 z-20 animate-float">
                <div className="glass-card-strong flex items-center gap-3 px-4 py-3 border border-white/15">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-400/20">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#9299AD]">Completed Tasks</p>
                    <p className="font-display text-lg font-semibold text-white">
                      {tasks.length > 0 ? completedTasks : '0'}{' '}
                      <span className="text-xs font-normal text-[#9299AD]">saved locally</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Floating side pill right */}
              <div
                className="hero-float-parallax hidden lg:block absolute -right-8 bottom-14 z-20 animate-float"
                style={{ animationDelay: '1.8s' }}
              >
                <div className="glass-card-strong flex items-center gap-3 px-4 py-3 border border-white/15">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-400/20">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#9299AD]">FLOW AI Status</p>
                    <p className="font-display text-sm font-semibold text-white">Insights Ready</p>
                  </div>
                </div>
              </div>

              {/* Main showcase frame */}
              <div className="glass-card-strong overflow-hidden border border-white/15 p-3 sm:p-5 shadow-[0_30px_100px_-20px_rgba(99,102,241,0.35)]">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                    <span className="ml-2 text-xs text-[#9299AD]">flowspace / workspace</span>
                  </div>
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-3 py-1 text-xs font-medium text-white transition hover:bg-white/[0.12]"
                  >
                    Launch live
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-5 flex flex-col items-center justify-center text-center">
                    <CircularProgress value={tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 72} size={136} strokeWidth={10} id="hero-ring">
                      <span className="font-display text-2xl font-bold text-white">
                        {tasks.length > 0 ? `${Math.round((completedTasks / tasks.length) * 100)}%` : 'Ready'}
                      </span>
                      <span className="text-[11px] text-[#9299AD]">
                        {tasks.length > 0 ? 'Your progress' : 'Preview'}
                      </span>
                    </CircularProgress>
                    <p className="mt-3 text-xs text-[#9299AD]">
                      {profile ? `Personalized for ${profile.fullName}` : 'Live local workspace'}
                    </p>
                  </div>

                  <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[
                      {
                        label: 'Modules',
                        value: '9 Tools',
                        sub: 'All unlocked instantly',
                        accent: 'text-[var(--accent-primary)]',
                      },
                      {
                        label: 'Focus Time',
                        value: `${totalFocusMinutes}m`,
                        sub: 'Tracked locally',
                        accent: 'text-[var(--accent-tertiary)]',
                      },
                      {
                        label: 'Learning Logs',
                        value: `${learning.length}`,
                        sub: 'Saved notes',
                        accent: 'text-emerald-300',
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 flex flex-col justify-between"
                      >
                        <span className="text-xs text-[#9299AD]">{stat.label}</span>
                        <p className={`mt-2 font-display text-2xl font-bold ${stat.accent}`}>{stat.value}</p>
                        <span className="mt-1 text-[11px] text-[#9299AD]">{stat.sub}</span>
                      </div>
                    ))}

                    <div className="col-span-2 sm:col-span-3 rounded-2xl border border-white/[0.07] bg-gradient-to-r from-[var(--accent-primary)]/12 via-[var(--accent-secondary)]/10 to-[var(--accent-tertiary)]/12 p-4">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-xs font-medium text-white">Weekly Rhythm Preview</span>
                        <span className="text-[11px] text-cyan-300">Illustrative layout</span>
                      </div>
                      <div className="flex items-end gap-2 h-16">
                        {[38, 62, 48, 84, 70, 92, 65].map((h, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                            <div
                              className="w-full rounded-t-lg"
                              style={{
                                height: `${h}%`,
                                background:
                                  'linear-gradient(180deg, var(--accent-tertiary), var(--accent-secondary), var(--accent-primary))',
                                opacity: 0.45 + i * 0.08,
                              }}
                            />
                            <span className="text-[10px] text-[#9299AD]">
                              {['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION 2: FEATURES */}
        <section id="features" className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="gsap-reveal mx-auto max-w-2xl text-center mb-14">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-tertiary)]">
                Complete Ecosystem
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
                Everything you need to stay in <span className="gradient-text">flow</span>.
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#9299AD]">
                Seven connected tools designed as one cohesive workspace—instant to open, saved locally, and crafted for calm daily execution.
              </p>
            </div>

            <div className="features-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {visibleFeatures.map((feature, idx) => {
                const style = FEATURE_STYLE_MAP[feature.id];
                const Icon = style.icon;
                const isLastOdd = idx === visibleFeatures.length - 1 && visibleFeatures.length % 3 === 1;
                return (
                  <div
                    key={feature.id}
                    className={`feature-card-item ${isLastOdd ? 'sm:col-span-2 lg:col-span-3' : ''}`}
                  >
                    <Link to={style.route} className="block h-full">
                      <TiltCard
                        glowColor={style.glow}
                        className={`h-full p-5 sm:p-6 bg-gradient-to-br ${style.gradient}`}
                      >
                        <div className="flex flex-col h-full justify-between gap-4">
                          <div className="flex items-start justify-between gap-4">
                            <div
                              className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl border border-white/10 bg-[#080B16]/50 ${style.iconColor}`}
                            >
                              <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                            </div>
                            <span className="text-xs font-mono text-white/30">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                          </div>
                          <div>
                            <h3 className="font-display text-lg sm:text-xl font-semibold text-white">
                              {feature.label}
                            </h3>
                            <p className="mt-2 text-sm leading-relaxed text-[#9299AD]">
                              {feature.description}
                            </p>
                          </div>
                        </div>
                      </TiltCard>
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 3: HOW IT WORKS */}
        <section id="how-it-works" className="steps-section relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="gsap-reveal mx-auto max-w-2xl text-center mb-16">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)]">
                Daily Loop
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
                Three calm steps to real momentum.
              </h2>
            </div>

            <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Connecting line for desktop */}
              <div
                aria-hidden="true"
                className="hidden md:block absolute top-11 left-[14%] right-[14%] h-[2px] bg-white/[0.08]"
              >
                <div
                  className="steps-line-fill h-full origin-left"
                  style={{ background: 'var(--gradient-main)' }}
                />
              </div>

              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.number} className="gsap-reveal relative flex flex-col items-center text-center">
                    <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-3xl border border-white/15 bg-[#0D1222] shadow-glow">
                      <Icon className="h-8 w-8 text-[var(--accent-tertiary)]" />
                      <span className="absolute -top-2.5 -right-2.5 flex h-7 w-7 items-center justify-center rounded-full gradient-btn text-[11px] font-bold">
                        {step.number}
                      </span>
                    </div>
                    <h3 className="mt-6 font-display text-xl font-semibold text-white">
                      {step.number} — {step.title}
                    </h3>
                    <p className="mt-2.5 max-w-xs text-sm leading-relaxed text-[#9299AD]">
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 4: DASHBOARD PREVIEW */}
        <section id="preview" className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="gsap-reveal flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div className="max-w-xl">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-tertiary)]">
                  Inside FLOWSPACE
                </span>
                <h2 className="mt-3 font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
                  Built to be used every single day.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="gradient-btn inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-semibold self-start md:self-auto"
              >
                Enter Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="dashboard-preview-frame glass-card-strong overflow-hidden border border-white/15 p-4 sm:p-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Mini sidebar mock */}
                <div className="lg:col-span-3 rounded-2xl border border-white/[0.07] bg-[#080B16]/70 p-4 space-y-2">
                  <FlowLogo className="mb-4" />
                  {[
                    { label: 'Dashboard', to: '/dashboard', active: true },
                    { label: 'To-Do List', to: '/tasks' },
                    { label: 'Focus Mode', to: '/focus' },
                    { label: 'Analytics', to: '/analytics' },
                    { label: 'Mood Tracker', to: '/mood' },
                    { label: 'Daily Journal', to: '/journal' },
                    { label: 'What I Learned', to: '/learning' },
                    { label: 'Calendar', to: '/calendar' },
                    { label: 'AI Assistant', to: '/ai' },
                  ].map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                        item.active
                          ? 'bg-gradient-to-r from-[var(--accent-primary)]/20 to-[var(--accent-tertiary)]/10 text-white border border-white/10'
                          : 'text-[#9299AD] hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="h-3 w-3 opacity-50" />
                    </Link>
                  ))}
                </div>

                {/* Live mini interactive cards */}
                <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Link
                    to="/tasks"
                    className="group rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 transition hover:border-[var(--accent-primary)]/40 hover:bg-white/[0.06]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[var(--accent-primary)]">Smart To-Do List</span>
                      <CheckSquare className="h-4 w-4 text-[var(--accent-primary)]" />
                    </div>
                    <h4 className="mt-3 font-display text-lg font-semibold text-white">Organize priorities</h4>
                    <p className="mt-1 text-xs text-[#9299AD]">
                      Add tasks with priorities, categories, due dates, and completion tracking.
                    </p>
                  </Link>

                  <Link
                    to="/focus"
                    className="group rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 transition hover:border-[var(--accent-tertiary)]/40 hover:bg-white/[0.06]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[var(--accent-tertiary)]">Focus Mode</span>
                      <Timer className="h-4 w-4 text-[var(--accent-tertiary)]" />
                    </div>
                    <h4 className="mt-3 font-display text-lg font-semibold text-white">Pomodoro & custom timer</h4>
                    <p className="mt-1 text-xs text-[#9299AD]">
                      Minimal circular timer with break modes, chime audio, and session history.
                    </p>
                  </Link>

                  <Link
                    to="/journal"
                    className="group rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 transition hover:border-fuchsia-400/40 hover:bg-white/[0.06]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-fuchsia-300">Daily Journal</span>
                      <BookOpen className="h-4 w-4 text-fuchsia-300" />
                    </div>
                    <h4 className="mt-3 font-display text-lg font-semibold text-white">Guided daily reflection</h4>
                    <p className="mt-1 text-xs text-[#9299AD]">
                      Five gentle prompts to capture wins, lessons, gratitude, and clarity.
                    </p>
                  </Link>

                  <Link
                    to="/ai"
                    className="group rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[var(--accent-primary)]/12 via-transparent to-[var(--accent-tertiary)]/12 p-5 transition hover:border-white/25"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-white">FLOW AI Assistant</span>
                      <Sparkles className="h-4 w-4 text-cyan-300" />
                    </div>
                    <h4 className="mt-3 font-display text-lg font-semibold text-white">Ask about your week</h4>
                    <p className="mt-1 text-xs text-[#9299AD]">
                      Grounded in your actual saved entries, with live API support and Demo Mode.
                    </p>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: FINAL CTA */}
        <section className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
          <div className="gsap-reveal mx-auto max-w-4xl">
            <div className="glass-card-strong relative overflow-hidden border border-white/15 px-6 py-14 sm:px-12 sm:py-20 text-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-[520px] rounded-full blur-[110px] opacity-40"
                style={{ background: 'var(--gradient-main)' }}
              />
              <h2 className="relative z-10 font-display text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white">
                {content.finalCtaHeading} <span className="gradient-text">{content.finalCtaHighlight}</span>
              </h2>
              <p className="relative z-10 mx-auto mt-4 max-w-xl text-sm sm:text-base text-[#9299AD]">
                {content.finalCtaDescription}
              </p>
              <div className="relative z-10 mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <Link
                  to="/dashboard"
                  className="gradient-btn touch-btn inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl px-7 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base font-semibold"
                >
                  {content.finalCtaButton}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.06] py-8 px-4 sm:px-6 lg:px-8 safe-pb">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left text-xs text-[#9299AD]">
          <FlowLogo />
          <p>{content.footerText}</p>
          <div className="flex flex-wrap justify-center items-center gap-4">
            <Link to="/dashboard" className="hover:text-white transition">Dashboard</Link>
            <Link to="/ai" className="hover:text-white transition">FLOW AI</Link>
            <Link to="/settings" className="hover:text-white transition">Settings</Link>
          </div>
        </div>
      </footer>

      <ProfileModal />
    </div>
  );
};
