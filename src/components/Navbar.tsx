import React from 'react';
import {
  Home,
  Calendar,
  Dumbbell,
  BarChart2,
  FolderArchive,
  Sun,
  Moon,
  Flame,
  Zap,
  Droplets,
  LayoutGrid
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { PWAInstallButton } from './PWAInstallButton';

export type TabType =
  | 'dashboard'
  | 'program'
  | 'workout'
  | 'wellness'
  | 'progress'
  | 'archive'
  | 'widgets'
  | 'warmup'
  | 'abs';

interface NavbarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  hasActiveDraft?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, hasActiveDraft }) => {
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { id: 'dashboard' as TabType, label: 'Ana Sayfa', icon: Home },
    { id: 'program' as TabType, label: 'Program', icon: Calendar },
    {
      id: 'workout' as TabType,
      label: 'Antrenman',
      icon: Dumbbell,
      hasDot: hasActiveDraft
    },
    { id: 'wellness' as TabType, label: 'Su & Kalori', icon: Droplets },
    { id: 'progress' as TabType, label: 'İlerleme', icon: BarChart2 }
  ];

  return (
    <>
      {/* Top App Bar */}
      <header className="app-header sticky top-0 z-30 w-full backdrop-blur-xl bg-[var(--bg-card)]/90 border-b border-[var(--border-subtle)] transition-colors shadow-xs">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2">
          {/* Refined Wordmark with Official Logo Emblem */}
          <div
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer select-none group transition-transform active:scale-95 min-w-0"
          >
            <img
              src="/assets/logo.png"
              alt="Iron Journal Logo"
              className="w-9 h-9 rounded-xl object-cover shadow-sm shrink-0 border border-[var(--border-subtle)] transition-transform group-hover:scale-105"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-display text-base sm:text-lg tracking-wider text-[var(--text-main)] leading-none flex items-center truncate">
                IRON JOURNAL<span className="text-[#FF650B]">.</span>
              </span>
              <span className="font-body text-[10px] text-[var(--text-secondary)] font-medium tracking-wide mt-0.5 hidden xs:block">
                HİPERTROFİ GÜNLÜĞÜ
              </span>
            </div>
          </div>

          {/* Right Action Icons with Titanium Feedback */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <PWAInstallButton />

            {/* Widget Ayarları */}
            <button
              type="button"
              onClick={() => setActiveTab('widgets')}
              className={`min-w-[40px] min-h-[40px] px-2.5 rounded-2xl transition-all active:scale-90 cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'widgets'
                  ? 'bg-[#FF650B]/15 text-[#FF650B] border border-[#FF650B]/30 shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[#FF650B] hover:bg-[var(--bg-elevated)]'
              }`}
              title="Widget Ayarları"
              aria-label="Widget Ayarları"
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden md:inline text-xs font-semibold">Widget Ayarları</span>
            </button>

            {/* Archive Icon */}
            <button
              type="button"
              onClick={() => setActiveTab('archive')}
              className={`min-w-[40px] min-h-[40px] p-2.5 rounded-2xl transition-all active:scale-90 cursor-pointer flex items-center justify-center ${
                activeTab === 'archive'
                  ? 'bg-[#FF650B]/15 text-[#FF650B] border border-[#FF650B]/30 shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[#FF650B] hover:bg-[var(--bg-elevated)]'
              }`}
              title="Antrenman Arşivi"
              aria-label="Antrenman Arşivi"
            >
              <FolderArchive className="w-4 h-4" />
            </button>

            {/* Warm-up & Cool-down Guide Icon */}
            <button
              type="button"
              onClick={() => setActiveTab('warmup')}
              className={`min-w-[40px] min-h-[40px] p-2.5 rounded-2xl transition-all active:scale-90 cursor-pointer flex items-center justify-center ${
                activeTab === 'warmup'
                  ? 'bg-[#FF650B]/15 text-[#FF650B] border border-[#FF650B]/30 shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[#FF650B] hover:bg-[var(--bg-elevated)]'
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
              className={`min-w-[40px] min-h-[40px] p-2.5 rounded-2xl transition-all active:scale-90 cursor-pointer flex items-center justify-center ${
                activeTab === 'abs'
                  ? 'bg-[#FF650B]/15 text-[#FF650B] border border-[#FF650B]/30 shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[#FF650B] hover:bg-[var(--bg-elevated)]'
              }`}
              title="8 Dk Karın Kası (Sixpack) & Video Analizi"
              aria-label="Karın Kası Antrenmanı ve Video"
            >
              <Zap className="w-4 h-4" />
            </button>

            {/* Titanium Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              className="min-w-[40px] min-h-[40px] p-2.5 rounded-2xl text-[var(--text-secondary)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] transition-all active:scale-90 cursor-pointer border border-transparent hover:border-[var(--border-subtle)] flex items-center justify-center"
              title={theme === 'dark' ? 'Light Titanium Temaya Geç' : 'Dark Titanium Temaya Geç'}
              aria-label="Tema Değiştir"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#F59B38]" />
              ) : (
                <Moon className="w-4 h-4 text-[#73777D]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Floating Bottom Dock (Titanium Glass Pill - 5 Primary Tabs) */}
      <nav className="app-dock fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[95vw]">
        <div className="flex items-center gap-1 sm:gap-1.5 p-1.5 rounded-2xl titanium-card shadow-[0_16px_40px_-10px_rgba(0,0,0,0.14)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.6)]">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer min-h-[44px] active:scale-95 ${
                  isActive
                    ? 'bg-[#FF650B] text-white shadow-[0_4px_14px_-2px_rgba(255,101,11,0.45)] font-bold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <div className="relative shrink-0">
                  <Icon className={`w-4 h-4 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                  {item.hasDot && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#FF650B] ring-2 ring-white dark:ring-[#17191C] animate-pulse" />
                  )}
                </div>
                <span
                  className={`text-xs font-medium tracking-tight whitespace-nowrap ${
                    isActive ? 'inline font-bold' : 'hidden md:inline'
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
