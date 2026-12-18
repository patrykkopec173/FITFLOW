import { nutritionTotals, type DiaryEntry, type Nutrients } from './foodDiary';
import type { ProgressRange } from './progressMetrics';

export type LoggedNutritionDay = Nutrients & { day: string; entryCount: number };
export type NutritionMetric = keyof Nutrients;

/** A date without entries is unknown, not a day on which the user ate zero. */
export function loggedNutritionDays(entries: DiaryEntry[], range: ProgressRange): LoggedNutritionDay[] {
  const byDay = new Map<string, DiaryEntry[]>();
  for (const entry of entries) {
    if (entry.day < range.start || entry.day > range.end) continue;
    const dayEntries = byDay.get(entry.day) ?? [];
    dayEntries.push(entry);
    byDay.set(entry.day, dayEntries);
  }
  return [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, dayEntries]) => ({
    day, entryCount: dayEntries.length, ...nutritionTotals(dayEntries),
  }));
}

export function nutritionLoggedDayAverage(days: LoggedNutritionDay[], metric: NutritionMetric): number | null {
  if (!days.length) return null;
  const mean = days.reduce((sum, day) => sum + day[metric], 0) / days.length;
  return metric === 'kcal' ? Math.round(mean) : Math.round(mean * 10) / 10;
}

export function nutritionChartPoints(days: LoggedNutritionDay[], metric: NutritionMetric) {
  return days.map((day) => ({ id: day.day, day: day.day, value: day[metric] }));
}
