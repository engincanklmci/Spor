import React, { useState, useEffect } from 'react';
import {
  LayoutGrid,
  Sliders,
  Bell,
  Smartphone,
  Lock,
  Home,
  Pin,
  Plus,
  Trash2,
  Check,
  Send,
  Copy,
  Download,
  Sparkles,
  Clock,
  Droplets,
  Flame,
  Dumbbell,
  Quote,
  Newspaper,
  CheckCircle2,
  Settings2,
  RotateCcw,
  Eye
} from 'lucide-react';
import {
  UserWidgetConfig,
  WidgetCategory,
  WidgetPlacement,
  WidgetSize,
  WidgetThemeStyle,
  CustomWidgetModule,
  NotificationRule,
  NotificationHistoryItem
} from '../types';
import {
  DEFAULT_USER_WIDGETS,
  getUserWidgets,
  saveUserWidgets,
  getNotificationRules,
  saveNotificationRules,
  getNotificationHistory,
  addHydrationEntry,
  getTodayDateStr
} from '../lib/storage';
import {
  buildWidgetSnapshot,
  syncWidgetSnapshotToBridge,
  ANDROID_KOTLIN_WIDGET_TEMPLATE,
  ANDROID_WIDGET_XML_INFO
} from '../lib/widgetBridge';
import {
  getNotificationPermissionState,
  requestAppNotificationPermission,
  dispatchLocalNotification
} from '../lib/notifications';
import { WidgetRenderer } from '../components/WidgetRenderer';

interface WidgetsHubViewProps {
  onStartTodayWorkout?: () => void;
  onNavigateTab?: (tab: any) => void;
}

const CATEGORY_META: Array<{
  id: 'all' | WidgetCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'all', label: 'Tümü', icon: LayoutGrid },
  { id: 'hydration', label: 'Su Takibi', icon: Droplets },
  { id: 'calories', label: 'Kalori', icon: Flame },
  { id: 'workout', label: 'Günlük Antrenman', icon: Dumbbell },
  { id: 'quotes', label: 'Motivasyonel Sözler', icon: Quote },
  { id: 'news', label: 'Spor Haberleri', icon: Newspaper }
];

const VARIANT_OPTIONS: Record<WidgetCategory, Array<{ value: string; label: string }>> = {
  hydration: [
    { value: 'water_ring', label: 'Su Halkası (+250ml)' },
    { value: 'water_bottle', label: '8 Bardak Su Sayacı' },
    { value: 'water_lock_bar', label: 'Kilit Ekranı Su Çubuğu' }
  ],
  calories: [
    { value: 'macro_gauge', label: 'Kalori & Makro Dağılımı' },
    { value: 'calorie_compact', label: 'Kalan Kalori Bandı' }
  ],
  workout: [
    { value: 'next_session', label: 'Bugünün Antrenmanı' },
    { value: 'weekly_ring', label: 'Haftalık Seri Halkası' },
    { value: 'tomorrow_preview', label: 'Yarınki Antrenman Önizleme' }
  ],
  quotes: [
    { value: 'stoic_card', label: 'Stoacı Disiplin Kartı' },
    { value: 'daily_focus', label: 'Kompakt Odak Şeridi' }
  ],
  news: [{ value: 'science_brief', label: 'Spor & Hipertrofi Özeti' }],
  custom: [{ value: 'multi', label: 'Çoklu Modül Panosu' }]
};

const PRESET_GALLERY: Array<Omit<UserWidgetConfig, 'id' | 'pinnedToDashboard'>> = [
  {
    category: 'hydration',
    variant: 'water_ring',
    title: 'Su Halkası (+250ml)',
    placement: 'home',
    size: 'compact',
    theme: 'titanium_dark',
    opacityPct: 96,
    rounded: 'soft',
    showProgressBar: true
  },
  {
    category: 'hydration',
    variant: 'water_bottle',
    title: '8 Bardak Su Sayacı',
    placement: 'home',
    size: 'medium',
    theme: 'titanium_dark',
    opacityPct: 96,
    rounded: 'soft',
    showProgressBar: true
  },
  {
    category: 'hydration',
    variant: 'water_lock_bar',
    title: 'Kilit Ekranı Su Çubuğu',
    placement: 'lock',
    size: 'compact',
    theme: 'frosted_lock',
    opacityPct: 85,
    rounded: 'soft',
    showProgressBar: true
  },
  {
    category: 'calories',
    variant: 'macro_gauge',
    title: 'Kalori & Makro Dağılımı',
    placement: 'home',
    size: 'wide',
    theme: 'titanium_dark',
    opacityPct: 96,
    rounded: 'soft',
    showProgressBar: true
  },
  {
    category: 'calories',
    variant: 'calorie_compact',
    title: 'Kalan Kalori Bandı',
    placement: 'lock',
    size: 'compact',
    theme: 'frosted_lock',
    opacityPct: 88,
    rounded: 'soft',
    showProgressBar: true
  },
  {
    category: 'workout',
    variant: 'next_session',
    title: 'Bugünün Antrenmanı',
    placement: 'both',
    size: 'medium',
    theme: 'titanium_dark',
    opacityPct: 96,
    rounded: 'soft',
    showProgressBar: true
  },
  {
    category: 'workout',
    variant: 'weekly_ring',
    title: 'Haftalık Seri Halkası',
    placement: 'home',
    size: 'medium',
    theme: 'titanium_dark',
    opacityPct: 96,
    rounded: 'soft',
    showProgressBar: true
  },
  {
    category: 'workout',
    variant: 'tomorrow_preview',
    title: 'Yarınki Antrenman Önizleme',
    placement: 'lock',
    size: 'compact',
    theme: 'frosted_lock',
    opacityPct: 88,
    rounded: 'soft',
    showProgressBar: false
  },
  {
    category: 'quotes',
    variant: 'stoic_card',
    title: 'Stoacı Disiplin Sözü',
    placement: 'both',
    size: 'wide',
    theme: 'orange_accent',
    opacityPct: 98,
    rounded: 'soft',
    showProgressBar: false
  },
  {
    category: 'quotes',
    variant: 'daily_focus',
    title: 'Günlük Odak Sözü',
    placement: 'lock',
    size: 'compact',
    theme: 'frosted_lock',
    opacityPct: 90,
    rounded: 'soft',
    showProgressBar: false
  },
  {
    category: 'news',
    variant: 'science_brief',
    title: 'Spor & Hipertrofi Haberi',
    placement: 'home',
    size: 'wide',
    theme: 'titanium_dark',
    opacityPct: 96,
    rounded: 'soft',
    showProgressBar: false
  }
];

function getCategoryLabel(cat: WidgetCategory): string {
  switch (cat) {
    case 'hydration':
      return 'Su Takibi';
    case 'calories':
      return 'Kalori';
    case 'workout':
      return 'Antrenman';
    case 'quotes':
      return 'Motivasyon Sözü';
    case 'news':
      return 'Spor Haberi';
    default:
      return 'Özel Pano';
  }
}

export const WidgetsHubView: React.FC<WidgetsHubViewProps> = ({
  onStartTodayWorkout,
  onNavigateTab
}) => {
  const [subTab, setSubTab] = useState<'gallery' | 'customizer' | 'notifications'>('gallery');
  const [categoryFilter, setCategoryFilter] = useState<'all' | WidgetCategory>('all');
  const [previewSurface, setPreviewSurface] = useState<'lock' | 'home' | 'spotlight'>('lock');
  const [widgets, setWidgets] = useState<UserWidgetConfig[]>(() => getUserWidgets());
  const [selectedWidgetId, setSelectedWidgetId] = useState<string>(() => getUserWidgets()[0]?.id || '');
  const [snapshot, setSnapshot] = useState(() => syncWidgetSnapshotToBridge());

  // Customizer Studio State
  const [customTitle, setCustomTitle] = useState('Benim Özet Widgetım');
  const [customPlacement, setCustomPlacement] = useState<WidgetPlacement>('both');
  const [customSize, setCustomSize] = useState<WidgetSize>('wide');
  const [customTheme, setCustomTheme] = useState<WidgetThemeStyle>('titanium_dark');
  const [customOpacity, setCustomOpacity] = useState(92);
  const [customRounded, setCustomRounded] = useState<'soft' | 'sharp'>('soft');
  const [customShowProgress, setCustomShowProgress] = useState(true);
  const [customModules, setCustomModules] = useState<CustomWidgetModule[]>([
    'workout',
    'hydration',
    'calories',
    'quote'
  ]);
  const [customSavedToast, setCustomSavedToast] = useState(false);

  // Notifications State
  const [rules, setRules] = useState<NotificationRule[]>(() => getNotificationRules());
  const [notifHistory, setNotifHistory] = useState<NotificationHistoryItem[]>(() => getNotificationHistory());
  const [permState, setPermState] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionState()
  );
  const [notifStatusBanner, setNotifStatusBanner] = useState<string | null>(null);
  const [newCustomTime, setNewCustomTime] = useState('18:00');
  const [newCustomMsg, setNewCustomMsg] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => setSnapshot(buildWidgetSnapshot());
    window.addEventListener('iron-journal-widget-sync', refresh);
    return () => window.removeEventListener('iron-journal-widget-sync', refresh);
  }, []);

  // Keep selectedWidgetId valid when widgets list changes
  useEffect(() => {
    if (widgets.length > 0 && !widgets.some(w => w.id === selectedWidgetId)) {
      setSelectedWidgetId(widgets[0].id);
    }
  }, [widgets, selectedWidgetId]);

  const selectedWidget = widgets.find(w => w.id === selectedWidgetId) || widgets[0] || null;

  const handleQuickWater = (ml: number) => {
    addHydrationEntry(ml, getTodayDateStr());
    setSnapshot(syncWidgetSnapshotToBridge());
  };

  const handleUpdateWidget = (id: string, patch: Partial<UserWidgetConfig>) => {
    const updated = widgets.map(w => (w.id === id ? { ...w, ...patch } : w));
    setWidgets(updated);
    saveUserWidgets(updated);
    setSnapshot(syncWidgetSnapshotToBridge());
  };

  const handleToggleSelectedCustomModule = (widget: UserWidgetConfig, mod: CustomWidgetModule) => {
    const fallbackModules: CustomWidgetModule[] = ['workout', 'hydration', 'calories'];
    const current: CustomWidgetModule[] =
      widget.customModules && widget.customModules.length > 0
        ? widget.customModules
        : fallbackModules;
    const next = current.includes(mod)
      ? current.length > 1
        ? current.filter(m => m !== mod)
        : current
      : [...current, mod];
    handleUpdateWidget(widget.id, { customModules: next });
  };

  const handleAddPresetWidget = (preset: (typeof PRESET_GALLERY)[number]) => {
    const newW: UserWidgetConfig = {
      ...preset,
      id: `w-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      pinnedToDashboard: true
    };
    const updated = [newW, ...widgets];
    setWidgets(updated);
    saveUserWidgets(updated);
    setSelectedWidgetId(newW.id);
    setSnapshot(syncWidgetSnapshotToBridge());
  };

  const handleResetDefaultWidgets = () => {
    const cloned = DEFAULT_USER_WIDGETS.map(w => ({ ...w }));
    setWidgets(cloned);
    saveUserWidgets(cloned);
    setSelectedWidgetId(cloned[0]?.id || '');
    setSnapshot(syncWidgetSnapshotToBridge());
  };

  const handleDeleteWidget = (id: string) => {
    const updated = widgets.filter(w => w.id !== id);
    setWidgets(updated);
    saveUserWidgets(updated);
  };

  const toggleCustomModule = (mod: CustomWidgetModule) => {
    setCustomModules(prev => {
      if (prev.includes(mod)) {
        return prev.length > 1 ? prev.filter(m => m !== mod) : prev;
      }
      return [...prev, mod];
    });
  };

  const customPreviewWidget: UserWidgetConfig = {
    id: 'preview-custom',
    category: 'custom',
    variant: 'multi',
    title: customTitle || 'Özel Widget',
    placement: customPlacement,
    size: customSize,
    theme: customTheme,
    opacityPct: customOpacity,
    rounded: customRounded,
    showProgressBar: customShowProgress,
    pinnedToDashboard: true,
    customModules
  };

  const handleSaveCustomWidget = () => {
    const created: UserWidgetConfig = {
      ...customPreviewWidget,
      id: `w-custom-${Date.now()}`
    };
    const updated = [created, ...widgets];
    setWidgets(updated);
    saveUserWidgets(updated);
    setSelectedWidgetId(created.id);
    setSnapshot(syncWidgetSnapshotToBridge());
    setCustomSavedToast(true);
    setTimeout(() => setCustomSavedToast(false), 2500);
  };

  const handleRequestPermission = async () => {
    const res = await requestAppNotificationPermission();
    setPermState(res);
    setNotifStatusBanner(
      res === 'granted'
        ? 'Bildirim izni onaylandı! Zamanlanmış bildirimler aktif.'
        : 'Bildirim izni tarayıcı ayarlarından engellendi. Test önizlemesi yine de çalışır.'
    );
    setTimeout(() => setNotifStatusBanner(null), 4000);
  };

  const handleUpdateRule = (id: string, patch: Partial<NotificationRule>) => {
    const updated = rules.map(r => (r.id === id ? { ...r, ...patch } : r));
    setRules(updated);
    saveNotificationRules(updated);
  };

  const handleAddCustomRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomMsg.trim()) return;
    const rule: NotificationRule = {
      id: `notif-custom-${Date.now()}`,
      category: 'custom',
      title: 'Özel Hatırlatıcı',
      enabled: true,
      timeHHMM: newCustomTime,
      customMessage: newCustomMsg.trim()
    };
    const updated = [...rules, rule];
    setRules(updated);
    saveNotificationRules(updated);
    setNewCustomMsg('');
  };

  const handleDeleteRule = (id: string) => {
    const updated = rules.filter(r => r.id !== id);
    setRules(updated);
    saveNotificationRules(updated);
  };

  const handleSendTest = async (rule: NotificationRule) => {
    const res = await dispatchLocalNotification(rule.category, rule.customMessage);
    setNotifHistory(getNotificationHistory());
    setNotifStatusBanner(
      res.sent
        ? `Bildirim gönderildi: "${res.title}"`
        : `Önizleme kaydedildi (${res.reason || 'İzin bekleniyor'}): "${res.body}"`
    );
    setTimeout(() => setNotifStatusBanner(null), 5000);
  };

  const handleCopyText = (label: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(label);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleDownloadSnapshot = () => {
    const snap = syncWidgetSnapshotToBridge();
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `iron-journal-widget-snapshot.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const phonePreviewWidgets = widgets.filter(
    w => w.placement === previewSurface || w.placement === 'both'
  );

  const filteredActiveWidgets =
    categoryFilter === 'all' ? widgets : widgets.filter(w => w.category === categoryFilter);

  const filteredPresets =
    categoryFilter === 'all'
      ? PRESET_GALLERY
      : PRESET_GALLERY.filter(p => p.category === categoryFilter);

  return (
    <div className="space-y-6 pb-44 max-w-5xl mx-auto font-body">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
        <div>
          <span className="text-[11px] font-bold text-[#FF650B] uppercase tracking-widest">
            SU TAKİBİ · KALORİ · ANTRENMAN · MOTİVASYON SÖZLERİ
          </span>
          <h1 className="text-3xl sm:text-4xl font-display italic uppercase tracking-tight text-[var(--text-main)] mt-0.5">
            WİDGET AYARLARI<span className="text-[#FF650B]">.</span>
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Su takibi, kalori, günlük antrenman durumu ve motivasyonel sözler için widget bileşenlerini seçin, önizleyin ve özelleştirin.
          </p>
        </div>

        {/* Sub-tab Segmented Bar */}
        <div className="inline-flex p-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-2xl gap-1 self-start md:self-auto flex-wrap">
          {[
            { id: 'gallery', label: 'Widget Ayarları', icon: Settings2 },
            { id: 'customizer', label: 'Özel Tasarla', icon: Sliders },
            { id: 'notifications', label: 'Bildirim & APK', icon: Bell }
          ].map(t => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as any)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  active
                    ? 'bg-[#FF650B] text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SUBTAB 1: WIDGET AYARLARI & CANLI ÖNİZLEME */}
      {subTab === 'gallery' && (
        <div className="space-y-5">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORY_META.map(cat => {
              const Icon = cat.icon;
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer border transition-all ${
                    active
                      ? 'bg-[#FF650B] text-white border-[#FF650B] shadow-xs'
                      : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-main)] hover:border-[#FF650B]/40'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Interactive Preview Simulator (5 cols, sticky on desktop) */}
            <div className="lg:col-span-5 lg:sticky lg:top-20 titanium-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg italic uppercase text-[var(--text-main)]">
                  CANLI WİDGET ÖNİZLEME<span className="text-[#FF650B]">.</span>
                </h2>
                <div className="inline-flex p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] gap-1">
                  <button
                    type="button"
                    onClick={() => setPreviewSurface('lock')}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                      previewSurface === 'lock' ? 'bg-[#FF650B] text-white' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    <Lock className="w-3 h-3" />
                    <span>Kilit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewSurface('home')}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                      previewSurface === 'home' ? 'bg-[#FF650B] text-white' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    <Home className="w-3 h-3" />
                    <span>Ana Ekran</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewSurface('spotlight')}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                      previewSurface === 'spotlight' ? 'bg-[#FF650B] text-white' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>Seçili</span>
                  </button>
                </div>
              </div>

              {previewSurface === 'spotlight' ? (
                <div className="space-y-3">
                  {selectedWidget ? (
                    <>
                      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          <span>Kendi Temasında Önizleme</span>
                          <span className="text-[#FF650B]">{getCategoryLabel(selectedWidget.category)}</span>
                        </div>
                        <WidgetRenderer
                          widget={selectedWidget}
                          snapshot={snapshot}
                          onQuickWaterAdd={handleQuickWater}
                          onStartTodayWorkout={onStartTodayWorkout}
                        />
                      </div>

                      <div className="p-4 rounded-2xl bg-gradient-to-br from-[#141619] to-[#202328] border border-[#3A3F46] space-y-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                          Kilit Ekranı Üzerindeki Görünüm
                        </div>
                        <WidgetRenderer
                          widget={selectedWidget}
                          snapshot={snapshot}
                          onQuickWaterAdd={handleQuickWater}
                          onStartTodayWorkout={onStartTodayWorkout}
                          isLockScreenPreview
                        />
                      </div>
                    </>
                  ) : (
                    <div className="p-6 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center text-xs text-[var(--text-secondary)]">
                      Önizlemek için sağdan bir widget seçin veya ekleyin.
                    </div>
                  )}
                </div>
              ) : (
                /* Android Phone Mockup Frame */
                <div className="mx-auto max-w-[340px] rounded-[2.2rem] p-4 bg-gradient-to-b from-[#141619] via-[#1C1F24] to-[#111316] border-[4px] border-[#303338] shadow-2xl space-y-4 text-white">
                  <div className="text-center pt-2 pb-1 space-y-0.5">
                    <div className="w-16 h-1.5 bg-white/15 rounded-full mx-auto mb-3" />
                    {previewSurface === 'lock' ? (
                      <>
                        <div className="font-display text-5xl italic tracking-wider tabular-numbers">
                          {new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className="text-[11px] text-white/70 font-medium">
                          {new Intl.DateTimeFormat('tr-TR', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long'
                          }).format(new Date())}
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-between px-1 text-[11px] text-white/75 font-bold">
                        <span>ANA EKRAN WIDGET DİZİLİMİ</span>
                        <span className="text-[#FF650B]">{phonePreviewWidgets.length} aktif</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-0.5">
                    {phonePreviewWidgets.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-white/5 border border-white/10 text-center text-xs text-white/60">
                        Bu ekran için aktif widget yok. Sağdaki listeden konumunu değiştirebilir veya yeni widget ekleyebilirsiniz.
                      </div>
                    ) : (
                      phonePreviewWidgets.map(w => {
                        const isSelected = selectedWidget?.id === w.id;
                        return (
                          <div
                            key={w.id}
                            onClick={() => setSelectedWidgetId(w.id)}
                            className={`rounded-2xl transition-all cursor-pointer ${
                              isSelected ? 'ring-2 ring-[#FF650B] ring-offset-2 ring-offset-[#17191C]' : ''
                            }`}
                          >
                            <WidgetRenderer
                              widget={w}
                              snapshot={snapshot}
                              onQuickWaterAdd={handleQuickWater}
                              onStartTodayWorkout={onStartTodayWorkout}
                              isLockScreenPreview={previewSurface === 'lock'}
                              compactMode
                            />
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              <p className="text-[11px] text-[var(--text-muted)] text-center">
                Önizlemedeki bir widgeta tıklayarak sağ panelden anında yapılandırabilirsiniz.
              </p>
            </div>

            {/* Right: Selected Widget Configurator + Active List + Selectable Catalog (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              {/* Selected Widget Configurator */}
              {selectedWidget && (
                <div className="titanium-card p-5 space-y-4 border-[#FF650B]/30">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#FF650B]">
                        SEÇİLİ BİLEŞEN YAPILANDIRMA · {getCategoryLabel(selectedWidget.category)}
                      </span>
                      <h2 className="font-display text-lg italic uppercase text-[var(--text-main)]">
                        {selectedWidget.title || 'Widget Ayarı'}<span className="text-[#FF650B]">.</span>
                      </h2>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateWidget(selectedWidget.id, {
                            pinnedToDashboard: !selectedWidget.pinnedToDashboard
                          })
                        }
                        className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-all ${
                          selectedWidget.pinnedToDashboard
                            ? 'bg-[#FF650B] text-white border-[#FF650B]'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                        <span>{selectedWidget.pinnedToDashboard ? 'Ana Sayfada Sabit' : 'Panoya Sabitle'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="font-bold text-[var(--text-secondary)] block mb-1">
                        Widget Başlığı
                      </label>
                      <input
                        type="text"
                        value={selectedWidget.title}
                        onChange={e => handleUpdateWidget(selectedWidget.id, { title: e.target.value })}
                        className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#FF650B]"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-[var(--text-secondary)] block mb-1">
                        Görünüm Varyantı
                      </label>
                      <select
                        value={selectedWidget.variant}
                        onChange={e => handleUpdateWidget(selectedWidget.id, { variant: e.target.value })}
                        className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-main)] cursor-pointer"
                      >
                        {(VARIANT_OPTIONS[selectedWidget.category] || []).map(opt => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-[var(--text-secondary)] block mb-1">
                        Ekran Konumu
                      </label>
                      <select
                        value={selectedWidget.placement}
                        onChange={e =>
                          handleUpdateWidget(selectedWidget.id, {
                            placement: e.target.value as WidgetPlacement
                          })
                        }
                        className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-main)] cursor-pointer"
                      >
                        <option value="both">Ana + Kilit Ekranı</option>
                        <option value="home">Sadece Ana Ekran</option>
                        <option value="lock">Sadece Kilit Ekranı</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-[var(--text-secondary)] block mb-1">
                        Tema Stili
                      </label>
                      <select
                        value={selectedWidget.theme}
                        onChange={e =>
                          handleUpdateWidget(selectedWidget.id, {
                            theme: e.target.value as WidgetThemeStyle
                          })
                        }
                        className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-main)] cursor-pointer"
                      >
                        <option value="titanium_dark">Dark Titanium</option>
                        <option value="titanium_light">Light Titanium</option>
                        <option value="frosted_lock">Şeffaf Kilit Ekranı</option>
                        <option value="orange_accent">Turuncu Vurgu</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-[var(--text-secondary)] block mb-1">
                        Boyut & Yoğunluk
                      </label>
                      <select
                        value={selectedWidget.size}
                        onChange={e =>
                          handleUpdateWidget(selectedWidget.id, {
                            size: e.target.value as WidgetSize
                          })
                        }
                        className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-main)] cursor-pointer"
                      >
                        <option value="compact">Kompakt</option>
                        <option value="medium">Orta</option>
                        <option value="wide">Geniş</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-[var(--text-secondary)] block mb-1">
                        Köşe Yuvarlaklığı
                      </label>
                      <select
                        value={selectedWidget.rounded}
                        onChange={e =>
                          handleUpdateWidget(selectedWidget.id, {
                            rounded: e.target.value as 'soft' | 'sharp'
                          })
                        }
                        className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-main)] cursor-pointer"
                      >
                        <option value="soft">Yumuşak (16px)</option>
                        <option value="sharp">Teknik (12px)</option>
                      </select>
                    </div>
                  </div>

                  {/* Opacity + Progress Bar Toggle */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 items-center">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label className="font-bold text-[var(--text-secondary)]">Opaklık</label>
                        <span className="font-bold text-[#FF650B] tabular-numbers">
                          %{selectedWidget.opacityPct}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="60"
                        max="100"
                        value={selectedWidget.opacityPct}
                        onChange={e =>
                          handleUpdateWidget(selectedWidget.id, {
                            opacityPct: parseInt(e.target.value, 10)
                          })
                        }
                        className="w-full accent-[#FF650B] cursor-pointer"
                      />
                    </div>

                    <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer min-h-[44px]">
                      <span className="text-xs font-bold text-[var(--text-main)]">
                        İlerleme Çubuğu Göster
                      </span>
                      <input
                        type="checkbox"
                        checked={selectedWidget.showProgressBar}
                        onChange={e =>
                          handleUpdateWidget(selectedWidget.id, {
                            showProgressBar: e.target.checked
                          })
                        }
                        className="w-4 h-4 accent-[#FF650B] cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* Custom Module Editor when editing a custom multi-module widget */}
                  {selectedWidget.category === 'custom' && (
                    <div className="space-y-2 pt-1">
                      <label className="text-xs font-bold text-[var(--text-secondary)] block">
                        Özel Widget Modülleri
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {[
                          { id: 'workout', label: 'Antrenman', icon: Dumbbell },
                          { id: 'hydration', label: 'Su Takibi', icon: Droplets },
                          { id: 'calories', label: 'Kalori', icon: Flame },
                          { id: 'macros', label: 'Makrolar', icon: Sparkles },
                          { id: 'quote', label: 'Motivasyon', icon: Quote },
                          { id: 'news', label: 'Haber', icon: Newspaper }
                        ].map(mod => {
                          const Icon = mod.icon;
                          const active = (selectedWidget.customModules || []).includes(
                            mod.id as CustomWidgetModule
                          );
                          return (
                            <button
                              key={mod.id}
                              type="button"
                              onClick={() =>
                                handleToggleSelectedCustomModule(
                                  selectedWidget,
                                  mod.id as CustomWidgetModule
                                )
                              }
                              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                                active
                                  ? 'bg-[#FF650B]/15 text-[#FF650B] border-[#FF650B]'
                                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{mod.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Active Widgets List */}
              <div className="titanium-card p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg italic uppercase text-[var(--text-main)]">
                      AKTİF WİDGET BİLEŞENLERİ ({filteredActiveWidgets.length})
                      <span className="text-[#FF650B]">.</span>
                    </h2>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Yapılandırmak istediğiniz widgeta tıklayın veya yeni stiller ekleyin.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetDefaultWidgets}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-[#FF650B] flex items-center gap-1.5 cursor-pointer"
                    title="Varsayılan widget setini geri yükle"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Varsayılana Dön</span>
                  </button>
                </div>

                {filteredActiveWidgets.length === 0 ? (
                  <div className="p-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)]">
                    Bu kategoride henüz aktif widget yok. Aşağıdaki koleksiyondan ekleyebilirsiniz.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredActiveWidgets.map(w => {
                      const isSelected = selectedWidget?.id === w.id;
                      return (
                        <div
                          key={w.id}
                          onClick={() => setSelectedWidgetId(w.id)}
                          className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-[#FF650B]/8 border-[#FF650B] shadow-xs'
                              : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] hover:border-[#FF650B]/40'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-[var(--text-main)] truncate">
                                {w.title}
                              </span>
                              {isSelected && (
                                <span className="px-2 py-0.5 rounded-md bg-[#FF650B] text-white text-[9px] font-bold uppercase">
                                  Seçili
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                              {getCategoryLabel(w.category)} ·{' '}
                              {w.placement === 'both'
                                ? 'Ana & Kilit'
                                : w.placement === 'home'
                                ? 'Ana Ekran'
                                : 'Kilit Ekranı'}{' '}
                              · %{w.opacityPct} opaklık
                            </div>
                          </div>

                          <div
                            className="flex items-center gap-1.5 flex-wrap"
                            onClick={e => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedWidgetId(w.id)}
                              className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer border ${
                                isSelected
                                  ? 'bg-[#FF650B]/15 text-[#FF650B] border-[#FF650B]'
                                  : 'bg-[var(--bg-card)] text-[var(--text-main)] border-[var(--border-subtle)]'
                              }`}
                            >
                              <Settings2 className="w-3 h-3" />
                              <span>Ayarla</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateWidget(w.id, {
                                  pinnedToDashboard: !w.pinnedToDashboard
                                })
                              }
                              className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer border transition-all ${
                                w.pinnedToDashboard
                                  ? 'bg-[#FF650B] text-white border-[#FF650B]'
                                  : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                              }`}
                              title="Ana Sayfa özetine sabitle"
                            >
                              <Pin className="w-3 h-3" />
                              <span>{w.pinnedToDashboard ? 'Panoda' : 'Sabitle'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteWidget(w.id)}
                              className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#D94E4E] hover:bg-[#D94E4E]/10 cursor-pointer flex items-center justify-center"
                              title="Kaldır"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Selectable Widget Catalog */}
              <div className="titanium-card p-5 space-y-4">
                <div>
                  <h2 className="font-display text-lg italic uppercase text-[var(--text-main)]">
                    SEÇİLEBİLİR WİDGET KOLEKSİYONU<span className="text-[#FF650B]">.</span>
                  </h2>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Su takibi, kalori, günlük antrenman durumu ve motivasyonel sözler için hazır tasarımları seçip özelleştirin.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {filteredPresets.map((preset, idx) => {
                    const previewObj: UserWidgetConfig = {
                      ...preset,
                      id: `preset-${idx}`,
                      pinnedToDashboard: false
                    };
                    return (
                      <div
                        key={preset.title + idx}
                        className="p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5 flex flex-col justify-between"
                      >
                        <WidgetRenderer
                          widget={previewObj}
                          snapshot={snapshot}
                          compactMode
                        />
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                            {getCategoryLabel(preset.category)} ·{' '}
                            {preset.placement === 'lock'
                              ? 'Kilit'
                              : preset.placement === 'home'
                              ? 'Ana Ekran'
                              : 'Çoklu'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAddPresetWidget(preset)}
                            className="min-h-[34px] px-3 py-1.5 rounded-xl bg-[#FF650B] hover:bg-[#E55500] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer active:scale-95"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Seç & Ekle</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: CUSTOMIZABLE WIDGET STUDIO */}
      {subTab === 'customizer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls */}
          <div className="lg:col-span-7 titanium-card p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-xl italic uppercase text-[var(--text-main)]">
              ÖZELLEŞTİRİLEBİLİR WİDGET STÜDYOSU<span className="text-[#FF650B]">.</span>
            </h2>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[var(--text-secondary)] block mb-1">Widget Başlığı</label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={e => setCustomTitle(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-main)]"
                />
              </div>

              <div>
                <label className="font-bold text-[var(--text-secondary)] block mb-1.5">
                  İçerisinde Gösterilecek Modüller (Birden fazla seçin)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'workout', label: 'Antrenman Planı', icon: Dumbbell },
                    { id: 'hydration', label: 'Su Takibi', icon: Droplets },
                    { id: 'calories', label: 'Kalori Özeti', icon: Flame },
                    { id: 'macros', label: 'Makrolar (P/K/Y)', icon: Sparkles },
                    { id: 'quote', label: 'Motivasyon Sözü', icon: Quote },
                    { id: 'news', label: 'Spor Haberi', icon: Newspaper }
                  ].map(mod => {
                    const Icon = mod.icon;
                    const active = customModules.includes(mod.id as CustomWidgetModule);
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => toggleCustomModule(mod.id as CustomWidgetModule)}
                        className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                          active
                            ? 'bg-[#FF650B]/15 text-[#FF650B] border-[#FF650B]'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{mod.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Konum</label>
                  <select
                    value={customPlacement}
                    onChange={e => setCustomPlacement(e.target.value as WidgetPlacement)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-main)]"
                  >
                    <option value="both">Ana + Kilit Ekranı</option>
                    <option value="home">Ana Ekran</option>
                    <option value="lock">Kilit Ekranı</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Tema Görünümü</label>
                  <select
                    value={customTheme}
                    onChange={e => setCustomTheme(e.target.value as WidgetThemeStyle)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-main)]"
                  >
                    <option value="titanium_dark">Dark Titanium</option>
                    <option value="titanium_light">Light Titanium</option>
                    <option value="frosted_lock">Şeffaf Kilit Ekranı</option>
                    <option value="orange_accent">Turuncu Vurgu</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Boyut</label>
                  <select
                    value={customSize}
                    onChange={e => setCustomSize(e.target.value as WidgetSize)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-main)]"
                  >
                    <option value="compact">Kompakt</option>
                    <option value="medium">Orta</option>
                    <option value="wide">Geniş</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[var(--text-secondary)] block mb-1">Köşe Stili</label>
                  <select
                    value={customRounded}
                    onChange={e => setCustomRounded(e.target.value as 'soft' | 'sharp')}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-main)]"
                  >
                    <option value="soft">Yumuşak (16px)</option>
                    <option value="sharp">Teknik (12px)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-[var(--text-secondary)]">Şeffaflık / Opaklık</label>
                    <span className="font-bold text-[#FF650B] tabular-numbers">%{customOpacity}</span>
                  </div>
                  <input
                    type="range"
                    min="60"
                    max="100"
                    value={customOpacity}
                    onChange={e => setCustomOpacity(parseInt(e.target.value, 10))}
                    className="w-full accent-[#FF650B] cursor-pointer"
                  />
                </div>

                <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer min-h-[42px]">
                  <span className="font-bold text-[var(--text-main)]">İlerleme Çubuğu Göster</span>
                  <input
                    type="checkbox"
                    checked={customShowProgress}
                    onChange={e => setCustomShowProgress(e.target.checked)}
                    className="w-4 h-4 accent-[#FF650B] cursor-pointer"
                  />
                </label>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                {customSavedToast ? (
                  <span className="text-xs font-bold text-[#299B68] dark:text-[#36B878] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Özel widget kaydedildi ve Ana Sayfaya sabitlendi!
                  </span>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={handleSaveCustomWidget}
                  className="btn-titanium-primary px-6 py-3 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Widgetı Kaydet & Sabitle
                </button>
              </div>
            </div>
          </div>

          {/* Live Preview */}
          <div className="lg:col-span-5 titanium-card p-5 space-y-3">
            <h3 className="font-display text-lg italic uppercase text-[var(--text-main)]">
              CANLI ÖNİZLEME<span className="text-[#FF650B]">.</span>
            </h3>
            <div className="p-4 rounded-2xl bg-[#111316] border border-[#3A3F46]">
              <WidgetRenderer
                widget={customPreviewWidget}
                snapshot={snapshot}
                onQuickWaterAdd={handleQuickWater}
                onStartTodayWorkout={onStartTodayWorkout}
              />
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: SCHEDULED NOTIFICATIONS & ANDROID APK WIDGET BRIDGE */}
      {subTab === 'notifications' && (
        <div className="space-y-6">
          {/* Permission & Status Banner */}
          <div className="titanium-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FF650B]/15 text-[#FF650B] flex items-center justify-center shrink-0 border border-[#FF650B]/25">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg italic uppercase text-[var(--text-main)]">
                  ZAMANLANMIŞ BİLDİRİMLER<span className="text-[#FF650B]">.</span>
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Bildirim Durumu:{' '}
                  <strong className="text-[var(--text-main)]">
                    {permState === 'granted'
                      ? 'Aktif (İzin Verildi)'
                      : permState === 'denied'
                      ? 'Engellendi (Tarayıcı/Cihaz ayarlarından açın)'
                      : permState === 'unsupported'
                      ? 'Bu ortamda desteklenmiyor'
                      : 'İzin Bekleniyor'}
                  </strong>
                </p>
              </div>
            </div>

            {permState !== 'granted' && permState !== 'unsupported' && (
              <button
                type="button"
                onClick={handleRequestPermission}
                className="btn-titanium-primary px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                Bildirim İzni Ver
              </button>
            )}
          </div>

          {notifStatusBanner && (
            <div className="p-3.5 rounded-2xl bg-[#FF650B]/10 border border-[#FF650B]/30 text-xs font-semibold text-[var(--text-main)] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#FF650B] shrink-0" />
              <span>{notifStatusBanner}</span>
            </div>
          )}

          {/* Rules List + Custom Rule Form */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 titanium-card p-5 space-y-4">
              <h3 className="font-display text-lg italic uppercase text-[var(--text-main)]">
                BİLDİRİM KURALLARI & SAATLERİ<span className="text-[#FF650B]">.</span>
              </h3>

              <div className="space-y-3">
                {rules.map(rule => (
                  <div
                    key={rule.id}
                    className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[var(--text-main)]">{rule.title}</div>
                        <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          {rule.category === 'tomorrow_workout' &&
                            'Yarınki program gününü otomatik okuyup akşam haber verir.'}
                          {rule.category === 'hydration' &&
                            'Gün içinde belirlediğiniz aralıklarla su içmenizi hatırlatır.'}
                          {rule.category === 'motivation_quote' &&
                            'Seçtiğiniz saatte günün Stoacı/disiplin sözünü gönderir.'}
                          {rule.category === 'fitness_news' &&
                            'Spor bilimi ve hipertrofi özetlerini zamanlı bildirir.'}
                          {rule.category === 'custom' && (rule.customMessage || 'Özel kullanıcı hatırlatıcısı')}
                        </div>
                      </div>

                      <label className="inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={e => handleUpdateRule(rule.id, { enabled: e.target.checked })}
                          className="w-4 h-4 accent-[#FF650B] cursor-pointer"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        {rule.category === 'hydration' ? (
                          <select
                            value={rule.intervalMinutes || 90}
                            onChange={e =>
                              handleUpdateRule(rule.id, { intervalMinutes: parseInt(e.target.value, 10) })
                            }
                            className="px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-main)]"
                          >
                            <option value={45}>Her 45 dk</option>
                            <option value={60}>Her 60 dk</option>
                            <option value={90}>Her 90 dk</option>
                            <option value={120}>Her 120 dk</option>
                          </select>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#FF650B]" />
                            <input
                              type="time"
                              value={rule.timeHHMM}
                              onChange={e => handleUpdateRule(rule.id, { timeHHMM: e.target.value })}
                              className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-main)] tabular-numbers"
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSendTest(rule)}
                          className="px-3 py-1.5 rounded-xl bg-[#FF650B]/15 hover:bg-[#FF650B]/25 text-[#FF650B] border border-[#FF650B]/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>Test Gönder</span>
                        </button>
                        {rule.category === 'custom' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRule(rule.id)}
                            className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[#D94E4E] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Custom Timed Notification */}
              <form
                onSubmit={handleAddCustomRule}
                className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5"
              >
                <div className="text-xs font-bold text-[var(--text-main)]">
                  + Özel Saatli Hatırlatıcı Ekle
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="time"
                    value={newCustomTime}
                    onChange={e => setNewCustomTime(e.target.value)}
                    className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-main)] tabular-numbers"
                  />
                  <input
                    type="text"
                    placeholder="Mesaj (örn: Kreatin + 500ml su iç!)"
                    value={newCustomMsg}
                    onChange={e => setNewCustomMsg(e.target.value)}
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-main)]"
                  />
                  <button
                    type="submit"
                    className="btn-titanium-primary px-4 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    Ekle
                  </button>
                </div>
              </form>
            </div>

            {/* Right: Recent Notification Preview Log + Android APK Build & Native Widget Bridge */}
            <div className="lg:col-span-5 space-y-5">
              <div className="titanium-card p-5 space-y-3">
                <h3 className="font-display text-lg italic uppercase text-[var(--text-main)]">
                  SON BİLDİRİM ÖNİZLEMELERİ<span className="text-[#FF650B]">.</span>
                </h3>
                {notifHistory.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                    Soldaki “Test Gönder” butonuna basarak bildirimleri kilit ekranı formatında önizleyebilirsiniz.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {notifHistory.slice(0, 6).map(item => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-[#17191C] text-[#F4F5F6] border border-[#3A3F46] space-y-1"
                      >
                        <div className="flex items-center justify-between text-[10px] text-[#FF650B] font-bold">
                          <span>{item.title}</span>
                          <span className="text-[#A6ADB5]">
                            {new Date(item.sentAt).toLocaleTimeString('tr-TR', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-[#F4F5F6]/90 leading-snug">{item.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Android APK & Native Home/Lock Screen Widget Bridge */}
              <div className="titanium-card p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#FF650B]" />
                  <h3 className="font-display text-lg italic uppercase text-[var(--text-main)]">
                    ANDROID APK & WİDGET KÖPRÜSÜ<span className="text-[#FF650B]">.</span>
                  </h3>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Uygulamayı Android telefona <strong>PWA</strong> olarak kurabilir veya <strong>Capacitor + Android Studio</strong> ile APK derleyip yerel Ana Ekran / Kilit Ekranı widgetlarını (<code className="text-[#FF650B]">home_screen|keyguard</code>) aktif edebilirsiniz. Tüm su, kalori ve antrenman verileri otomatik olarak <code className="text-[#FF650B]">iron_journal_widget_snapshot_v1</code> köprüsüne yazılır.
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadSnapshot}
                    className="btn-titanium-secondary px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#FF650B]" />
                    <span>Widget Snapshot JSON İndir</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyText('kotlin', ANDROID_KOTLIN_WIDGET_TEMPLATE + '\n\n' + ANDROID_WIDGET_XML_INFO)}
                    className="btn-titanium-primary px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedCode === 'kotlin' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode === 'kotlin' ? 'Kotlin Kodu Kopyalandı' : 'Android Kotlin Widget Kodu'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
