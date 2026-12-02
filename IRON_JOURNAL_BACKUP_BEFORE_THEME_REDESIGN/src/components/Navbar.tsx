import React from 'react';
import {
  Home,
  Calendar,
  Dumbbell,
  BarChart2,
  FolderArchive,
  Sun,
  Moon,
  Database,
  Flame,
  Zap
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { PWAInstallButton } from './PWAInstallButton';

export type TabType = 'dashboard' | 'program' | 'workout' | 'progress' | 'archive' | 'warmup' | 'abs';

interface NavbarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  hasActiveDraft?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, hasActiveDraft }) => {
  const { theme, toggleTheme } = useTheme();
  const { setShowConfigModal } = useAuth();

  const navItems = [
    { id: 'dashboard' as TabType, label: 'Ana Sayfa', icon: Home },
    { id: 'program' as TabType, label: 'Program', icon: Calendar },
    {
      id: 'workout' as TabType,
      label: 'Antrenman',
      icon: Dumbbell,
      hasDot: hasActiveDraft
    },
    { id: 'progress' as TabType, label: 'İlerleme', icon: BarChart2 },
    { id: 'archive' as TabType, label: 'Arşiv', icon: FolderArchive }
  ];

  return (
    <>
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 w-full backdrop-blur-xl bg-white/85 dark:bg-[#0B0F19]/90 border-b border-zinc-200/80 dark:border-white/10 transition-colors shadow-xs">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Refined Wordmark with Uploaded Logo Emblem */}
          <div
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer select-none group transition-transform active:scale-95"
          >
            <img
              src="/assets/logo.png"
              alt="Iron Journal"
              className="w-8 h-8 rounded-xl object-cover shadow-sm shrink-0 border border-white/80 dark:border-white/10 transition-transform group-hover:scale-105"
            />
            <div className="flex flex-col">
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-zinc-900 dark:text-zinc-100 leading-none">
                IRON JOURNAL
              </span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium tracking-wide">
                Hipertrofi Günlüğü
              </span>
            </div>
          </div>

          {/* Right Action Icons with Liquid Button Feedback */}
          <div className="flex items-center gap-1.5">
            <PWAInstallButton />

            {/* Warm-up & Cool-down Guide Icon */}
            <button
              type="button"
              onClick={() => setActiveTab('warmup')}
              className={`p-2.5 rounded-2xl transition-all active:scale-90 cursor-pointer ${
                activeTab === 'warmup'
                  ? 'bg-amber-500/15 text-amber-500 border border-amber-500/30 shadow-xs'
                  : 'text-zinc-500 hover:text-amber-500 dark:text-zinc-400 dark:hover:text-amber-400 hover:bg-zinc-100/80 dark:hover:bg-white/5'
              }`}
              title="Isınma & Soğuma Rehberi"
              aria-label="Isınma ve Soğuma Rehberi"
            >
              <Flame className="w-4 h-4" />
            </button>

            {/* 8-Min Ab Workout (Sixpack) Icon */}
            <button
              type="button"
              onClick={() => setActiveTab('abs')}
              className={`p-2.5 rounded-2xl transition-all active:scale-90 cursor-pointer ${
                activeTab === 'abs'
                  ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30 shadow-xs'
                  : 'text-zinc-500 hover:text-rose-500 dark:text-zinc-400 dark:hover:text-rose-400 hover:bg-zinc-100/80 dark:hover:bg-white/5'
              }`}
              title="8 Dk Karın Kası (Sixpack) & Video Analizi"
              aria-label="Karın Kası Antrenmanı ve Video"
            >
              <Zap className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2.5 rounded-2xl text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-white/5 transition-all active:scale-90 cursor-pointer"
              title={theme === 'dark' ? 'Açık Temaya Geç' : 'Koyu Temaya Geç'}
              aria-label="Tema Değiştir"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-zinc-700" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Floating Bottom Dock (Apple Liquid Glass Pill) */}
      <nav className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40">
        <div className="flex items-center gap-1 sm:gap-1.5 p-1.5 rounded-3xl liquid-glass shadow-[0_16px_40px_-10px_rgba(0,0,0,0.18)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.7)]">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-2xl text-xs font-semibold transition-all duration-200 cursor-pointer min-h-[44px] active:scale-95 ${
                  isActive
                    ? 'bg-zinc-900 text-white dark:bg-emerald-500/20 dark:text-emerald-400 dark:border dark:border-emerald-500/40 shadow-sm'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-white/60 dark:hover:bg-white/5'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-4 h-4 ${isActive ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                  {item.hasDot && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#121622] animate-pulse" />
                  )}
                </div>
                <span
                  className={`text-xs font-medium tracking-tight whitespace-nowrap ${
                    isActive ? 'inline' : 'hidden md:inline'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
