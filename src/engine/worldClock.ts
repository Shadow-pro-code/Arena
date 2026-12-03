/**
 * Real-Time Etheria World Clock Engine
 * - 1 Real Local Day (24 real hours = 86,400,000 ms) === 4 Full In-Game Days (4 cycles of 24h).
 * - Each Etheria Game Day = 6 Real Hours (21,600,000 ms).
 * - 1 Game Hour = 15 Real Minutes (900,000 ms).
 * - 1 Game Minute = 15 Real Seconds (15,000 ms).
 */

export const REAL_DAY_MS = 86_400_000;
export const ETHERIA_CYCLES_PER_REAL_DAY = 4;
export const ETHERIA_DAY_DURATION_MS = REAL_DAY_MS / ETHERIA_CYCLES_PER_REAL_DAY; // 21,600,000 ms (6h)

export type WorldTimePhase = 'dawn' | 'day' | 'dusk' | 'night';

export interface EtheriaClockSnapshot {
  worldTimeHour: number; // Continuous 0 .. 23.9999
  hourInt: number; // 0 .. 23
  minuteInt: number; // 0 .. 59
  formattedTime: string; // "HH:MM"
  cycleOfDay: 1 | 2 | 3 | 4; // 1..4 inside current real 24h local day
  phase: WorldTimePhase;
  watchLabelAr: string;
  watchLabelEn: string;
  phaseLabelAr: string;
  phaseLabelEn: string;
}

export function resolveWorldTimePhase(hour: number): WorldTimePhase {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 8) return 'dawn';
  if (h >= 8 && h < 17.5) return 'day';
  if (h >= 17.5 && h < 20) return 'dusk';
  return 'night';
}

export function getMedievalWatchName(hour: number, isEn: boolean): string {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 4.5 && h < 7) return isEn ? 'Dawn Watch' : 'الفجر';
  if (h >= 7 && h < 10.5) return isEn ? 'Morning Watch' : 'الضحى';
  if (h >= 10.5 && h < 14) return isEn ? 'High Noon' : 'الظهيرة';
  if (h >= 14 && h < 17.5) return isEn ? 'Afternoon Watch' : 'العصر';
  if (h >= 17.5 && h < 19.5) return isEn ? 'Dusk Watch' : 'المغرب';
  if (h >= 19.5 && h < 23) return isEn ? 'Nightfall' : 'العشاء';
  if (h >= 23 || h < 3) return isEn ? 'Deep Night' : 'جوف الليل';
  return isEn ? 'Pre-Dawn' : 'السَّحَر';
}

export function formatEtheriaHourHHMM(worldTimeHour: number): string {
  const hNorm = ((worldTimeHour % 24) + 24) % 24;
  const totalMinutes = Math.floor(hNorm * 60 + 1e-4) % 1440;
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getEtheriaClockSnapshot(nowMs: number = Date.now()): EtheriaClockSnapshot {
  const d = new Date(nowMs);
  const msSinceLocalMidnight =
    ((d.getHours() * 60 + d.getMinutes()) * 60 + d.getSeconds()) * 1000 + d.getMilliseconds();

  const cycleIndex = Math.floor(msSinceLocalMidnight / ETHERIA_DAY_DURATION_MS) % ETHERIA_CYCLES_PER_REAL_DAY;
  const cycleOfDay = (cycleIndex + 1) as 1 | 2 | 3 | 4;
  const msInCycle = msSinceLocalMidnight % ETHERIA_DAY_DURATION_MS;

  const worldTimeHour = (msInCycle / ETHERIA_DAY_DURATION_MS) * 24;
  const totalMinutes = Math.floor((msInCycle / ETHERIA_DAY_DURATION_MS) * 1440) % 1440;
  const hourInt = Math.floor(totalMinutes / 60);
  const minuteInt = totalMinutes % 60;
  const formattedTime = `${String(hourInt).padStart(2, '0')}:${String(minuteInt).padStart(2, '0')}`;
  const phase = resolveWorldTimePhase(worldTimeHour);

  const phaseLabels: Record<WorldTimePhase, { ar: string; en: string }> = {
    dawn: { ar: 'فجر', en: 'Dawn' },
    day: { ar: 'نهار', en: 'Day' },
    dusk: { ar: 'غسق', en: 'Dusk' },
    night: { ar: 'ليل', en: 'Night' },
  };

  return {
    worldTimeHour,
    hourInt,
    minuteInt,
    formattedTime,
    cycleOfDay,
    phase,
    watchLabelAr: getMedievalWatchName(worldTimeHour, false),
    watchLabelEn: getMedievalWatchName(worldTimeHour, true),
    phaseLabelAr: phaseLabels[phase].ar,
    phaseLabelEn: phaseLabels[phase].en,
  };
}
