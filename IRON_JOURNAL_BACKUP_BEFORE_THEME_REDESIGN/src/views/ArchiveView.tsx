import React, { useState } from 'react';
import {
  Download,
  Upload,
  FileSpreadsheet,
  FileText,
  Search,
  Trash2,
  Copy,
  ChevronDown,
  ChevronUp,
  FolderArchive
} from 'lucide-react';
import { WorkoutSession } from '../types';
import {
  getWorkoutSessions,
  deleteWorkoutSession,
  downloadJsonBackup,
  downloadWorkoutsCsv,
  downloadMarkdownReport,
  validateJsonBackup,
  restoreJsonBackup,
  ImportValidationResult
} from '../lib/storage';
import { calculateSessionVolume } from '../lib/analytics';
import { useAuth } from '../context/AuthContext';
import { Database } from 'lucide-react';

interface ArchiveViewProps {
  onDuplicateSessionToToday: (session: WorkoutSession) => void;
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({ onDuplicateSessionToToday }) => {
  const { setShowConfigModal } = useAuth();
  const [sessions, setSessions] = useState<WorkoutSession[]>(() => getWorkoutSessions());
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSessionIds, setExpandedSessionIds] = useState<Record<string, boolean>>({});
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [importValidation, setImportValidation] = useState<ImportValidationResult | null>(null);

  const refreshSessions = () => {
    setSessions(getWorkoutSessions());
  };

  const toggleExpand = (id: string) => {
    setExpandedSessionIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const confirmDeleteSession = () => {
    if (!sessionToDelete) return;
    deleteWorkoutSession(sessionToDelete);
    setSessionToDelete(null);
    refreshSessions();
  };

  const handleDuplicate = (sess: WorkoutSession) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const duplicated: WorkoutSession = {
      ...sess,
      id: `sess-${Date.now()}`,
      sessionDate: todayStr,
      startTime: new Date().toISOString(),
      endTime: undefined,
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    onDuplicateSessionToToday(duplicated);
  };

  const filteredSessions = sessions.filter(session => {
    if (session.status !== 'completed') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchDay = session.dayName.toLowerCase().includes(q);
      const matchEx = session.exercises.some(e => e.name.toLowerCase().includes(q));
      if (!matchDay && !matchEx) return false;
    }
    return true;
  });

  const handleValidateJson = (text: string) => {
    setImportJsonText(text);
    if (!text.trim()) {
      setImportValidation(null);
      return;
    }
    const res = validateJsonBackup(text);
    setImportValidation(res);
  };

  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const handleExecuteImport = () => {
    if (!importValidation?.valid || !importValidation.payload) return;
    restoreJsonBackup(importValidation.payload, 'merge');
    setActionNotice('Yedek başarıyla aktarıldı ve birleştirildi.');
    setTimeout(() => setActionNotice(null), 4000);
    setImportModalOpen(false);
    setImportJsonText('');
    setImportValidation(null);
    refreshSessions();
  };

  return (
    <div className="space-y-6 pb-44 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            Veri & Dışa Aktarma
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
            Antrenman Arşivi
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Tamamlanan seanslar ve yerel/bulut veri yönetimi
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowConfigModal(true)}
            className="btn-liquid-secondary px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            title="Supabase Bulut Senkronizasyonu"
          >
            <Database className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">Bulut</span>
          </button>

          <button
            onClick={() => setImportModalOpen(true)}
            className="btn-liquid-secondary px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-zinc-400" />
            <span>Yükle</span>
          </button>

          <button
            onClick={() => downloadJsonBackup()}
            className="btn-liquid-primary px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>JSON Yedek</span>
          </button>
        </div>
      </div>

      {/* Quick Export Cards */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => downloadWorkoutsCsv()}
          className="liquid-glass p-4 rounded-2xl text-left hover:border-emerald-500/40 hover:-translate-y-0.5 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between group"
        >
          <div>
            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">CSV Dışa Aktar</div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">Excel / Tablolar için</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
        </button>

        <button
          onClick={() => downloadMarkdownReport()}
          className="liquid-glass p-4 rounded-2xl text-left hover:border-emerald-500/40 hover:-translate-y-0.5 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between group"
        >
          <div>
            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">Markdown (.md)</div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">Not defteri & AI</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-teal-500/10 dark:bg-teal-500/20 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <FileText className="w-4 h-4" />
          </div>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-3.5" />
        <input
          type="text"
          placeholder="Antrenman veya egzersiz ara..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full pl-11 pr-4 py-2.5 liquid-glass rounded-2xl text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
      </div>

      {/* Sessions List */}
      <div className="space-y-3">
        {filteredSessions.length === 0 ? (
          <div className="text-center py-12 rounded-3xl liquid-glass text-zinc-400 text-xs">
            Kayıtlı antrenman seansı bulunamadı.
          </div>
        ) : (
          filteredSessions.map(session => {
            const isExpanded = expandedSessionIds[session.id] ?? false;
            const volume = calculateSessionVolume(session);
            const completedSets = session.exercises.reduce(
              (sum, e) => sum + e.sets.filter(s => s.isCompleted).length,
              0
            );

            return (
              <div
                key={session.id}
                className="p-5 rounded-3xl liquid-glass hover:border-zinc-300 dark:hover:border-zinc-700/80 transition-all space-y-3"
              >
                <div
                  onClick={() => toggleExpand(session.id)}
                  className="flex items-center justify-between gap-3 cursor-pointer select-none"
                >
                  <div>
                    <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {session.sessionDate}
                    </div>
                    <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
                      {session.dayName.split(':')[1]?.trim() || session.dayName}
                    </h3>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-numbers">
                      {completedSets} Set · {volume.toLocaleString('tr-TR')} kg Hacim
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        handleDuplicate(session);
                      }}
                      className="p-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/80 rounded-xl transition-all active:scale-95 cursor-pointer"
                      title="Bugüne Kopyala & Tekrarla"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        setSessionToDelete(session.id);
                      }}
                      className="p-2 text-zinc-400 hover:text-rose-600 hover:bg-rose-500/10 rounded-xl transition-all active:scale-95 cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="text-zinc-400 pl-1">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="pt-4 border-t border-zinc-200/60 dark:border-white/10 space-y-4">
                    {session.exercises.map(ex => {
                      const completedSets = ex.sets.filter(s => s.isCompleted);
                      const exVolume = completedSets.reduce((sum, s) => {
                        const w = typeof s.weightKg === 'number' ? s.weightKg : 0;
                        const r = typeof s.reps === 'number' ? s.reps : 0;
                        return sum + w * r;
                      }, 0);

                      return (
                        <div
                          key={ex.id}
                          className="rounded-2xl bg-white/60 dark:bg-black/30 border border-zinc-200/80 dark:border-white/10 overflow-hidden shadow-2xs"
                        >
                          {/* Exercise Header */}
                          <div className="px-3.5 py-2.5 bg-zinc-100/70 dark:bg-white/[0.04] border-b border-zinc-200/60 dark:border-white/10 flex items-center justify-between text-xs">
                            <span className="font-bold text-zinc-900 dark:text-zinc-100">{ex.name}</span>
                            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-numbers">
                              {completedSets.length} Set · {exVolume.toLocaleString('tr-TR')} kg
                            </span>
                          </div>

                          {/* Sets Table */}
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs border-collapse">
                              <thead>
                                <tr className="border-b border-zinc-200/50 dark:border-white/5 text-[10px] text-zinc-400 uppercase font-bold tracking-wider">
                                  <th className="py-2 px-3 text-center w-10">Set</th>
                                  <th className="py-2 px-3 text-center">Ağırlık</th>
                                  <th className="py-2 px-3 text-center">Tekrar</th>
                                  <th className="py-2 px-3 text-center">RIR</th>
                                  <th className="py-2 px-3 text-center">Hacim</th>
                                  <th className="py-2 px-3 text-right">Est. 1RM</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-zinc-200/40 dark:divide-white/5 text-zinc-700 dark:text-zinc-300">
                                {completedSets.length === 0 ? (
                                  <tr>
                                    <td colSpan={6} className="py-2 px-3 text-center text-zinc-400 text-xs">
                                      Tamamlanan set bulunamadı
                                    </td>
                                  </tr>
                                ) : (
                                  completedSets.map((s, sIdx) => {
                                    const w = typeof s.weightKg === 'number' ? s.weightKg : 0;
                                    const r = typeof s.reps === 'number' ? s.reps : 0;
                                    const setVol = w * r;
                                    const est1RM = r > 0 ? Math.round(w * (1 + r / 30) * 10) / 10 : w;
                                    const rirVal = s.actualRir;

                                    return (
                                      <tr key={s.id || sIdx} className="hover:bg-zinc-500/[0.02] dark:hover:bg-white/[0.02]">
                                        <td className="py-2 px-3 text-center">
                                          <span className="w-5 h-5 rounded-md bg-zinc-100 dark:bg-white/5 border border-zinc-200/60 dark:border-white/10 inline-flex items-center justify-center text-[10px] font-bold tabular-numbers text-zinc-600 dark:text-zinc-300">
                                            {s.setIndex || sIdx + 1}
                                          </span>
                                        </td>
                                        <td className="py-2 px-3 text-center font-bold text-zinc-900 dark:text-white tabular-numbers">
                                          {w > 0 ? `${w} kg` : 'Vücut Ağ.'}
                                        </td>
                                        <td className="py-2 px-3 text-center font-bold text-zinc-800 dark:text-zinc-200 tabular-numbers">
                                          {r}
                                        </td>
                                        <td className="py-2 px-3 text-center">
                                          {rirVal === 0 ? (
                                            <span className="px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-[10px] font-bold tabular-numbers">
                                              RIR 0
                                            </span>
                                          ) : rirVal === 1 ? (
                                            <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-bold tabular-numbers">
                                              RIR 1
                                            </span>
                                          ) : typeof rirVal === 'number' ? (
                                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-bold tabular-numbers">
                                              RIR {rirVal}
                                            </span>
                                          ) : (
                                            <span className="text-zinc-400 text-[11px]">—</span>
                                          )}
                                        </td>
                                        <td className="py-2 px-3 text-center text-xs tabular-numbers font-medium text-zinc-500 dark:text-zinc-400">
                                          {setVol > 0 ? `${setVol} kg` : '—'}
                                        </td>
                                        <td className="py-2 px-3 text-right font-extrabold text-emerald-600 dark:text-emerald-400 tabular-numbers">
                                          {est1RM > 0 ? `${est1RM} kg` : '—'}
                                        </td>
                                      </tr>
                                    );
                                  })
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Action Notice Toast */}
      {actionNotice && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-lg flex items-center gap-2">
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Delete Session Confirmation Modal */}
      {sessionToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
          <div className="w-full max-w-sm rounded-3xl liquid-glass p-6 shadow-2xl space-y-4">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Antrenman Seansını Sil
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                Bu seansı arşivden silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setSessionToDelete(null)}
                className="btn-liquid-secondary px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                onClick={confirmDeleteSession}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shadow-sm active:scale-95 transition-all"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* JSON Import Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-3xl liquid-glass p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Yedek Dosyası Geri Yükle (JSON)
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Daha önce dışa aktardığınız IRON JOURNAL JSON yedek dosyasının içeriğini yapıştırın.
            </p>

            <textarea
              rows={6}
              placeholder='{"version": 1, "workouts": [...] }'
              value={importJsonText}
              onChange={e => handleValidateJson(e.target.value)}
              className="w-full p-3 liquid-glass rounded-2xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />

            {importValidation && (
              <div
                className={`p-3 rounded-2xl text-xs ${
                  importValidation.valid
                    ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 border border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-800 dark:text-rose-200 border border-rose-500/20'
                }`}
              >
                {importValidation.valid ? (
                  <span>
                    Geçerli yedek: {importValidation.counts?.workouts || 0} seans,{' '}
                    {importValidation.counts?.measurements || 0} tartı kaydı bulundu.
                  </span>
                ) : (
                  <span>Hata: {importValidation.message}</span>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setImportModalOpen(false);
                  setImportJsonText('');
                  setImportValidation(null);
                }}
                className="btn-liquid-secondary px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                İptal
              </button>
              <button
                onClick={handleExecuteImport}
                disabled={!importValidation?.valid}
                className="btn-liquid-primary px-4 py-2 rounded-xl text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                İçe Aktar ve Birleştir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
