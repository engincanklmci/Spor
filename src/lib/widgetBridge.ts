import {
  getActiveProgramVersion,
  getWorkoutSessions,
  getHydrationForDate,
  getHydrationSettings,
  getCalorieLogForDate,
  getCalorieGoals,
  getUserWidgets,
  getTodayDateStr
} from './storage';
import { calculateWeeklyCompletion } from './analytics';
import { getDailyQuote, getDailyNews } from '../data/motivationAndNews';

export interface WidgetSnapshotPayload {
  updatedAt: string;
  todayDate: string;
  workout: {
    todayDayName: string;
    todayIsRest: boolean;
    todayExerciseCount: number;
    tomorrowDayName: string;
    tomorrowIsRest: boolean;
    tomorrowTargetMuscles: string;
    weeklyCompleted: number;
    weeklyPlanned: number;
    weeklyRatePct: number;
  };
  hydration: {
    consumedMl: number;
    goalMl: number;
    pct: number;
  };
  calories: {
    consumedKcal: number;
    burnedKcal: number;
    goalKcal: number;
    remainingKcal: number;
    proteinG: number;
    proteinGoalG: number;
    carbsG: number;
    fatG: number;
  };
  quote: {
    text: string;
    author: string;
  };
  news: {
    title: string;
    summary: string;
  };
  configuredWidgetsCount: number;
}

const BRIDGE_STORAGE_KEY = 'iron_journal_widget_snapshot_v1';

declare global {
  interface Window {
    IronJournalAndroidBridge?: {
      updateWidgetSnapshot?: (jsonPayload: string) => void;
      scheduleNotification?: (id: string, title: string, body: string, timeHHMM: string) => void;
    };
  }
}

export function buildWidgetSnapshot(): WidgetSnapshotPayload {
  const todayStr = getTodayDateStr();
  const program = getActiveProgramVersion();
  const sessions = getWorkoutSessions();
  const weekly = calculateWeeklyCompletion(sessions);

  const now = new Date();
  const jsDay = now.getDay();
  const todayOrder = jsDay === 0 ? 7 : jsDay;
  const tomorrowOrder = todayOrder === 7 ? 1 : todayOrder + 1;

  const todayPlan = program.days.find(d => d.dayOrder === todayOrder) || program.days[0];
  const tomorrowPlan = program.days.find(d => d.dayOrder === tomorrowOrder) || program.days[0];

  const hydration = getHydrationForDate(todayStr);
  const hydSettings = getHydrationSettings();
  const waterMl = hydration.entries.reduce((s, e) => s + e.amountMl, 0);
  const waterGoal = hydration.goalMl || hydSettings.dailyGoalMl || 3000;

  const calDay = getCalorieLogForDate(todayStr);
  const calGoals = getCalorieGoals();
  const consumedKcal = calDay.entries.reduce((s, e) => s + e.calories, 0);
  const proteinG = calDay.entries.reduce((s, e) => s + e.proteinG, 0);
  const carbsG = calDay.entries.reduce((s, e) => s + e.carbsG, 0);
  const fatG = calDay.entries.reduce((s, e) => s + e.fatG, 0);

  const todayWorkouts = sessions.filter(s => s.status === 'completed' && s.sessionDate === todayStr);
  const burnedKcal = todayWorkouts.reduce(
    (s, w) => s + (typeof w.caloriesBurned === 'number' ? w.caloriesBurned : 0),
    0
  );
  const effectiveTarget = calGoals.includeWorkoutBurn
    ? calGoals.dailyKcal + burnedKcal
    : calGoals.dailyKcal;

  const quote = getDailyQuote(now);
  const news = getDailyNews(now);
  const widgets = getUserWidgets();

  return {
    updatedAt: now.toISOString(),
    todayDate: todayStr,
    workout: {
      todayDayName: todayPlan?.dayName || 'Antrenman',
      todayIsRest: Boolean(todayPlan?.isRestDay),
      todayExerciseCount: todayPlan?.exercises.length || 0,
      tomorrowDayName: tomorrowPlan?.dayName || 'Antrenman',
      tomorrowIsRest: Boolean(tomorrowPlan?.isRestDay),
      tomorrowTargetMuscles: tomorrowPlan?.targetMuscles || '',
      weeklyCompleted: weekly.completedThisWeek,
      weeklyPlanned: weekly.totalPlannedThisWeek,
      weeklyRatePct: weekly.ratePct
    },
    hydration: {
      consumedMl: waterMl,
      goalMl: waterGoal,
      pct: Math.min(100, Math.round((waterMl / waterGoal) * 100))
    },
    calories: {
      consumedKcal,
      burnedKcal,
      goalKcal: effectiveTarget,
      remainingKcal: effectiveTarget - consumedKcal,
      proteinG,
      proteinGoalG: calGoals.proteinG,
      carbsG,
      fatG
    },
    quote: {
      text: quote.text,
      author: quote.author
    },
    news: {
      title: news.title,
      summary: news.summary
    },
    configuredWidgetsCount: widgets.length
  };
}

export function syncWidgetSnapshotToBridge(): WidgetSnapshotPayload {
  const snapshot = buildWidgetSnapshot();
  if (typeof window !== 'undefined') {
    const json = JSON.stringify(snapshot);
    try {
      localStorage.setItem(BRIDGE_STORAGE_KEY, json);
      if (window.IronJournalAndroidBridge?.updateWidgetSnapshot) {
        window.IronJournalAndroidBridge.updateWidgetSnapshot(json);
      }
    } catch {
      // ignore bridge errors in plain web browser
    }
  }
  return snapshot;
}

export const ANDROID_KOTLIN_WIDGET_TEMPLATE = `// IronJournalWidgetProvider.kt (Android AppWidgetProvider - Home Screen & Lock Screen)
package com.ironjournal.app.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import org.json.JSONObject
import com.ironjournal.app.MainActivity
import com.ironjournal.app.R

class IronJournalWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, widgetIds: IntArray) {
        val prefs = context.getSharedPreferences("IronJournalWidgets", Context.MODE_PRIVATE)
        val rawJson = prefs.getString("iron_journal_widget_snapshot_v1", null)
        val data = if (rawJson != null) JSONObject(rawJson) else null

        val waterMl = data?.optJSONObject("hydration")?.optInt("consumedMl", 0) ?: 0
        val waterGoal = data?.optJSONObject("hydration")?.optInt("goalMl", 3000) ?: 3000
        val kcalLeft = data?.optJSONObject("calories")?.optInt("remainingKcal", 2600) ?: 2600
        val workoutName = data?.optJSONObject("workout")?.optString("todayDayName", "Iron Journal") ?: "Iron Journal"

        for (id in widgetIds) {
            val views = RemoteViews(context.packageName, R.layout.iron_journal_widget_layout)
            views.setTextViewText(R.id.tvWorkoutTitle, workoutName)
            views.setTextViewText(R.id.tvWaterStats, "\${waterMl} / \${waterGoal} ml Su")
            views.setTextViewText(R.id.tvCalorieStats, "\${kcalLeft} kcal Kalan")

            val intent = Intent(context, MainActivity::class.java)
            val pendingIntent = PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_IMMUTABLE)
            views.setOnClickPendingIntent(R.id.widgetRoot, pendingIntent)

            manager.updateAppWidget(id, views)
        }
    }
}
`;

export const ANDROID_WIDGET_XML_INFO = `<!-- res/xml/iron_journal_widget_info.xml (Ana Ekran + Kilit Ekranı Desteği) -->
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="180dp"
    android:minHeight="110dp"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/iron_journal_widget_layout"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen|keyguard" />`;
