/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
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

function MainAppContent() {
  const { showConfigModal, setShowConfigModal } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [activeProgram, setActiveProgram] = useState<ProgramVersion>(() => getActiveProgramVersion());
  const [activeSession, setActiveSession] = useState<WorkoutSession | null>(() => getActiveWorkoutDraft());

  useEffect(() => {
    // Check if there is an in-progress draft
    const draft = getActiveWorkoutDraft();
    if (draft && draft.status === 'draft') {
      setActiveSession(draft);
    }
  }, []);

  const handleStartWorkout = (day: ProgramDay) => {
    // If there is an existing draft for this same day, resume it
    if (activeSession && activeSession.dayType === day.dayType && activeSession.status === 'draft') {
      setActiveTab('workout');
      return;
    }

    // Initialize exercises and sets based on program day
    const mappedExercises: WorkoutExerciseRecord[] = day.exercises.map(ex => {
      // Parse target RIR string (e.g. "2 / 2 / 1" or "2 / 1")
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
  };

  const handleDuplicateToToday = (duplicatedSession: WorkoutSession) => {
    saveActiveWorkoutDraft(duplicatedSession);
    setActiveSession(duplicatedSession);
    setActiveTab('workout');
  };

  const handleWorkoutCompleted = (finishedSession: WorkoutSession) => {
    setActiveSession(null);
    setActiveTab('progress');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B0F19] text-zinc-900 dark:text-zinc-100 transition-colors selection:bg-emerald-500 selection:text-white relative overflow-x-hidden">
      {/* Apple Liquid Ambient Lighting - Clean, Harmonious Emerald & Teal */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 blur-3xl" />
        <div className="absolute top-1/2 -left-32 w-96 h-96 rounded-full bg-teal-500/8 dark:bg-teal-500/10 blur-3xl" />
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
      <main className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 py-5 sm:py-7 relative z-10">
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
                onProgramChanged={updated => setActiveProgram(updated)}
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
