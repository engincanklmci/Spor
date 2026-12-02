import { NotificationRule, NotificationCategory } from '../types';
import {
  getNotificationRules,
  saveNotificationRules,
  appendNotificationHistory,
  getActiveProgramVersion,
  getHydrationForDate,
  getTodayDateStr
} from './storage';
import { getDailyQuote, getDailyNews } from '../data/motivationAndNews';

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestAppNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    const res = await Notification.requestPermission();
    return res;
  } catch {
    return Notification.permission;
  }
}

export function buildNotificationPayload(
  category: NotificationCategory,
  customMessage?: string
): { title: string; body: string; tab: string } {
  const program = getActiveProgramVersion();
  const now = new Date();
  const jsDay = now.getDay();
  const todayOrder = jsDay === 0 ? 7 : jsDay;
  const tomorrowOrder = todayOrder === 7 ? 1 : todayOrder + 1;
  const tomorrowPlan = program.days.find(d => d.dayOrder === tomorrowOrder) || program.days[0];

  if (category === 'tomorrow_workout') {
    if (tomorrowPlan?.isRestDay) {
      return {
        title: 'IRON JOURNAL · Yarın Toparlanma Günü',
        body: `Yarın (${tomorrowPlan.dayName}) aktif dinlenme günü. Esneme ve su tüketimine odaklanmayı unutma.`,
        tab: 'program'
      };
    }
    const cleanName = tomorrowPlan?.dayName.split(':')[1]?.trim() || tomorrowPlan?.dayName || 'Antrenman';
    return {
      title: 'IRON JOURNAL · Yarın Antrenmanın Var!',
      body: `Yarınki plan: ${cleanName} (${tomorrowPlan?.targetMuscles || ''}, ${tomorrowPlan?.exercises.length || 0} hareket). Çantanı ve hedef ağırlıklarını şimdiden kontrol et!`,
      tab: 'program'
    };
  }

  if (category === 'hydration') {
    const hyd = getHydrationForDate(getTodayDateStr());
    const totalMl = hyd.entries.reduce((s, e) => s + e.amountMl, 0);
    const remaining = Math.max(0, hyd.goalMl - totalMl);
    return {
      title: 'IRON JOURNAL · Su İçme Vakti 💧',
      body:
        remaining > 0
          ? `Şu ana kadar ${totalMl} ml su içtin. Günlük hedefine ${remaining} ml kaldı — şimdi bir bardak (+250 ml) iç!`
          : `Harika! Günlük ${hyd.goalMl} ml su hedefine ulaştın. Hidrasyonu korumaya devam et.`,
      tab: 'wellness'
    };
  }

  if (category === 'motivation_quote') {
    const quote = getDailyQuote(now);
    return {
      title: `IRON JOURNAL · ${quote.theme}`,
      body: `"${quote.text}" — ${quote.author}`,
      tab: 'widgets'
    };
  }

  if (category === 'fitness_news') {
    const news = getDailyNews(now);
    return {
      title: `IRON JOURNAL · ${news.category}`,
      body: `${news.title}: ${news.summary}`,
      tab: 'dashboard'
    };
  }

  return {
    title: 'IRON JOURNAL · Kişisel Hatırlatıcı',
    body: customMessage?.trim() || 'Planlanan antrenman ve günlük hedeflerini kontrol etme zamanı!',
    tab: 'dashboard'
  };
}

export async function dispatchLocalNotification(
  category: NotificationCategory,
  customMessage?: string
): Promise<{ sent: boolean; title: string; body: string; reason?: string }> {
  const payload = buildNotificationPayload(category, customMessage);

  appendNotificationHistory({
    id: `nh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    category,
    title: payload.title,
    body: payload.body,
    sentAt: new Date().toISOString()
  });

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { sent: false, title: payload.title, body: payload.body, reason: 'Tarayıcı bildirimleri desteklemiyor.' };
  }

  if (Notification.permission !== 'granted') {
    return { sent: false, title: payload.title, body: payload.body, reason: 'Bildirim izni verilmedi.' };
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(payload.title, {
          body: payload.body,
          icon: '/assets/logo-192.png',
          badge: '/assets/logo-192.png',
          tag: `iron-journal-${category}`,
          data: { tab: payload.tab }
        });
        return { sent: true, title: payload.title, body: payload.body };
      }
    }

    new Notification(payload.title, {
      body: payload.body,
      icon: '/assets/logo-192.png',
      tag: `iron-journal-${category}`
    });
    return { sent: true, title: payload.title, body: payload.body };
  } catch (err: any) {
    return { sent: false, title: payload.title, body: payload.body, reason: err?.message || 'Bildirim gönderilemedi.' };
  }
}

export function checkAndRunScheduledNotifications(): void {
  if (typeof window === 'undefined') return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const rules = getNotificationRules();
  const now = new Date();
  const todayStr = getTodayDateStr();
  const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  let rulesChanged = false;

  const updatedRules: NotificationRule[] = rules.map(rule => {
    if (!rule.enabled) return rule;

    if (rule.category === 'hydration' && rule.intervalMinutes) {
      const hour = now.getHours();
      if (hour < 8 || hour >= 23) return rule;
      const elapsedMs = now.getTime() - (rule.lastSentTimestamp || 0);
      if (elapsedMs >= rule.intervalMinutes * 60 * 1000) {
        dispatchLocalNotification('hydration');
        rulesChanged = true;
        return { ...rule, lastSentTimestamp: now.getTime(), lastSentDate: todayStr };
      }
      return rule;
    }

    if (rule.timeHHMM === currentHHMM && rule.lastSentDate !== todayStr) {
      dispatchLocalNotification(rule.category, rule.customMessage);
      rulesChanged = true;
      return { ...rule, lastSentDate: todayStr, lastSentTimestamp: now.getTime() };
    }

    return rule;
  });

  if (rulesChanged) {
    saveNotificationRules(updatedRules);
  }
}
