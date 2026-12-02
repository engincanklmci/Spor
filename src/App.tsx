/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar, TabType } from './components/Navbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SupabaseConfigModal } from './components/SupabaseConfigModal';

import { DashboardView } from './views/DashboardView';
import { WorkoutView } from './views/WorkoutView';
import { ProgramView } from './views/ProgramView';
import { ProgressView } from './views/ProgressView';
import { ArchiveView } from './views/ArchiveView';
import { WarmupView } from './views/WarmupView';
import { AbsWorkoutView } from './views/AbsWorkoutView';
import { WellnessView } from './views/WellnessView';
import { WidgetsHubView } from './views/WidgetsHubView';
import { AnimatePresence, motion } from 'motion/react';

import {
  ProgramVersion,
  ProgramDay,
  WorkoutSession,
  WorkoutExerciseRecord
} from './types';
import {
  getActiveProgramVersion,
  getActiveWorkoutDraft,
  saveActiveWorkoutDraft
} from './lib/storage';
import { syncWidgetSnapshotToBridge } from './lib/widgetBridge';
import { checkAndRunScheduledNotifications } from './lib/notifications';

const VALID_TABS: TabType[] = [
  'dashboard',
  'program',
  'workout',
  'wellness',
  'progress',
  'archive',
  'widgets',
  'warmup',
  'abs'
];

function getInitialTabFromUrl(): TabType {
  if (typeof window === 'undefined') return 'dashboard';
  const params = new URLSearchParams(window.location.search);
  const t = params.get('tab') as TabType | null;
  if (t && VALID_TABS.includes(t)) return t;
  return 'dashboard';
}

function MainAppContent() {
  const { showConfigModal, setShowConfigModal } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>(() => getInitialTabFromUrl());
  const [activeProgram, setActiveProgram] = useState<ProgramVersion>(() => getActiveProgramVersion());
  const [activeSession, setActiveSession] = useState<WorkoutSession | null>(() => getActiveWorkoutDraft());

  useEffect(() => {
    const draft = getActiveWorkoutDraft();
    if (draft && draft.status === 'draft') {
      setActiveSession(draft);
    }
    syncWidgetSnapshotToBridge();
  }, []);

  useEffect(() => {
    const handleSync = () => {
      syncWidgetSnapshotToBridge();
    };
    window.addEventListener('iron-journal-widget-sync', handleSync);
    return () => window.removeEventListener('iron-journal-widget-sync', handleSync);
  }, []);

  useEffect(() => {
    // Periodic notification scheduler (water reminders, tomorrow workout, quotes, news)
    checkAndRunScheduledNotifications();
    const interval = window.setInterval(() => {
      checkAndRunScheduledNotifications();
    }, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'NAVIGATE_TAB' && VALID_TABS.includes(event.data.tab)) {
        setActiveTab(event.data.tab);
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', handleSwMessage);
  }, []);

  const handleStartWorkout = useCallback((day: ProgramDay) => {
    if (activeSession && activeSession.dayType === day.dayType && activeSession.dayName === day.dayName && activeSession.status === 'draft') {
      setActiveTab('workout');
      return;
    }

    const mappedExercises: WorkoutExerciseRecord[] = day.exercises.map(ex => {
      const rirParts = ex.targetRir.split('/').map(s => s.trim());

      const sets = Array.from({ length: ex.targetSets }, (_, i) => ({
        id: `set-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        setIndex: i + 1,
        side: ex.isUnilateral ? ('both' as const) : undefined,
        weightKg: '' as const,
        reps: '' as const,
        targetRir: rirParts[i] || rirParts[rirParts.length - 1] || '2',
        actualRir: '' as const,
        isCompleted: false,
        notes: ''
      }));

      return {
        id: `exrec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        exerciseTemplateId: ex.id,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        formCues: ex.formCues,
        personalNote: ex.personalNote || '',
        restSeconds: ex.restSeconds,
        imageUrl: ex.imageUrl,
        isUnilateral: ex.isUnilateral,
        repRange: ex.repRange,
        sets
      };
    });

    const newSession: WorkoutSession = {
      id: `sess-${Date.now()}`,
      programVersionId: activeProgram.id,
      programVersionName: activeProgram.versionName,
      dayType: day.dayType,
      dayName: day.dayName,
      sessionDate: new Date().toISOString().split('T')[0],
      startTime: new Date().toISOString(),
      status: 'draft',
      exercises: mappedExercises,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    saveActiveWorkoutDraft(newSession);
    setActiveSession(newSession);
    setActiveTab('workout');
  }, [activeProgram, activeSession]);

  const handleStartTodayWorkout = useCallback(() => {
    const now = new Date();
    const dayIndex = now.getDay();
    const programDayOrder = dayIndex === 0 ? 7 : dayIndex;
    const todayDay =
      activeProgram.days.find(d => d.dayOrder === programDayOrder && !d.isRestDay) ||
      activeProgram.days.find(d => !d.isRestDay) ||
      activeProgram.days[0];
    if (todayDay && !todayDay.isRestDay) {
      handleStartWorkout(todayDay);
    } else {
      setActiveTab('workout');
    }
  }, [activeProgram, handleStartWorkout]);

  const handleDuplicateToToday = (duplicatedSession: WorkoutSession) => {
    saveActiveWorkoutDraft(duplicatedSession);
    setActiveSession(duplicatedSession);
    setActiveTab('workout');
  };

  const handleWorkoutCompleted = () => {
    setActiveSession(null);
    syncWidgetSnapshotToBridge();
    setActiveTab('progress');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-main)] text-[var(--text-main)] transition-colors selection:bg-[#FF650B] selection:text-white relative overflow-x-hidden">
      {/* Titanium Minimal Technical Ambient Layer */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute inset-0 titanium-dots-pattern opacity-40 dark:opacity-25" />
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-[#FF650B]/6 dark:bg-[#FF650B]/8 blur-3xl" />
        <div className="absolute top-1/2 -left-32 w-96 h-96 rounded-full bg-[#A6A8AB]/8 dark:bg-[#3A3F46]/20 blur-3xl" />
      </div>

      {/* Top and Bottom Navigation Bars */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        hasActiveDraft={Boolean(activeSession && activeSession.status === 'draft')}
      />

      {/* Connectivity & Sync Status Bar */}
      <OfflineIndicator />

      {/* Main View Port Container */}
      <main className="app-main flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 py-5 sm:py-7 relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10, scale: 0.995 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.995 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            {activeTab === 'dashboard' && (
              <DashboardView
                activeProgram={activeProgram}
                onStartWorkout={handleStartWorkout}
                onNavigateToTab={setActiveTab}
              />
            )}

            {activeTab === 'program' && (
              <ProgramView
                activeProgram={activeProgram}
                onProgramChanged={updated => {
                  setActiveProgram(updated);
                  syncWidgetSnapshotToBridge();
                }}
                onStartWorkout={handleStartWorkout}
              />
            )}

            {activeTab === 'workout' && (
              <WorkoutView
                activeSession={activeSession}
                activeProgram={activeProgram}
                onSessionUpdated={updated => setActiveSession(updated)}
                onWorkoutCompleted={handleWorkoutCompleted}
                onStartDaySession={handleStartWorkout}
              />
            )}

            {activeTab === 'wellness' && <WellnessView />}

            {activeTab === 'widgets' && (
              <WidgetsHubView
                onStartTodayWorkout={handleStartTodayWorkout}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'progress' && <ProgressView />}

            {activeTab === 'archive' && (
              <ArchiveView onDuplicateSessionToToday={handleDuplicateToToday} />
            )}

            {activeTab === 'warmup' && <WarmupView />}
            {activeTab === 'abs' && <AbsWorkoutView />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Supabase Config / Status Modal */}
      <SupabaseConfigModal
        isOpen={showConfigModal}
        onClose={() => setShowConfigModal(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MainAppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
