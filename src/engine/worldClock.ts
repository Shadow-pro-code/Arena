/**
 * Etheria Medieval World Clock & Royal Dawn Calendar
 * - Real-time atmospheric Day/Night rhythm: continuous natural clock without "quarter" clutter.
 * - Calendar Speed: 4 Etheria days = 1 real day (1 Etheria day & night cycle = 6 real hours).
 * - Year Length: 1 Etheria Year = 1,461 Etheria days (= 365.25 real days across 12 months of 65..160 days).
 * - Gregorian Anchor: Era began at the start of 1270 AD (Jan 1, 1270 -> Year 1, Day 1), so 2026 AD is Year 756.
 */

export const REAL_DAY_MS = 86_400_000;
export const ETHERIA_CYCLES_PER_REAL_DAY = 4;
export const ETHERIA_DAYS_PER_REAL_DAY = 4;
export const ETHERIA_DAY_DURATION_MS = REAL_DAY_MS / ETHERIA_CYCLES_PER_REAL_DAY; // 6h = 1 full Etheria day

// Epoch: Start of Gregorian year 1270 AD (1270-01-01 00:00:00) -> Year 1, Day 1 of Royal Dawn Era
export const ETHERIA_ORIGIN_GREGORIAN_YEAR = 1270;
export const ETHERIA_CALENDAR_EPOCH_MS = Date.UTC(1270, 0, 1, 0, 0, 0);
export const ETHERIA_BASE_YEAR = 1;

export const ETHERIA_ERA_NAME_AR = 'عهد الفجر الملكي';
export const ETHERIA_ERA_CODE_AR = 'فجر ملكي';
export const ETHERIA_ERA_NAME_EN = 'Royal Dawn Era';
export const ETHERIA_ERA_CODE_EN = 'Royal Dawn';

export interface EtheriaMonthDef {
  index: number;
  days: number;
  nameAr: string;
  nameEn: string;
  seasonAr: string;
  seasonEn: string;
}

// 12 noble medieval months totaling EXACTLY 1,461 days per year (min month = 65 days, 7 months > 120 days)
export const ETHERIA_CALENDAR_MONTHS: EtheriaMonthDef[] = [
  { index: 1, days: 85, nameAr: 'غُرّة البرد', nameEn: 'Frosttide', seasonAr: 'مطلع الشتاء', seasonEn: 'Early Winter' },
  { index: 2, days: 65, nameAr: 'سَناء الصقيع', nameEn: 'Silverfrost', seasonAr: 'قلب الشتاء', seasonEn: 'Deep Winter' },
  { index: 3, days: 112, nameAr: 'تفتّح المروج', nameEn: 'Meadowbloom', seasonAr: 'بشائر الربيع', seasonEn: 'Early Spring' },
  { index: 4, days: 128, nameAr: 'نسيم الوادي', nameEn: 'Valewind', seasonAr: 'ذروة الربيع', seasonEn: 'High Spring' },
  { index: 5, days: 145, nameAr: 'ضياء النهار', nameEn: 'Highsun', seasonAr: 'مطلع الصيف', seasonEn: 'Early Summer' },
  { index: 6, days: 160, nameAr: 'مَجْد القيظ', nameEn: 'Goldcrest', seasonAr: 'ذروة الصيف', seasonEn: 'High Summer' },
  { index: 7, days: 154, nameAr: 'حصاد الخير', nameEn: 'Bountiful', seasonAr: 'موسم الحصاد', seasonEn: 'Harvest Tide' },
  { index: 8, days: 138, nameAr: 'عَبَق الخريف', nameEn: 'Amberleaf', seasonAr: 'مطلع الخريف', seasonEn: 'Early Autumn' },
  { index: 9, days: 124, nameAr: 'غمام السماء', nameEn: 'Skymist', seasonAr: 'قلب الخريف', seasonEn: 'High Autumn' },
  { index: 10, days: 115, nameAr: 'هدأة الغروب', nameEn: 'Quietdusk', seasonAr: 'أواخر الخريف', seasonEn: 'Late Autumn' },
  { index: 11, days: 98, nameAr: 'نَدى الفجر', nameEn: 'Dewdawn', seasonAr: 'طلائع البرد', seasonEn: 'Early Chill' },
  { index: 12, days: 137, nameAr: 'ختام الحصون', nameEn: 'Hearthkeep', seasonAr: 'شتاء الحصون', seasonEn: 'Hearth Winter' },
];

export const ETHERIA_DAYS_PER_YEAR = ETHERIA_CALENDAR_MONTHS.reduce((acc, m) => acc + m.days, 0); // 1461

export type WorldTimePhase = 'dawn' | 'day' | 'dusk' | 'night';

export interface EtheriaCalendarDate {
  year: number;
  monthIndex: number; // 1..12
  dayOfMonth: number; // 1..160
  monthDaysTotal: number;
  monthNameAr: string;
  monthNameEn: string;
  seasonAr: string;
  seasonEn: string;
  formattedDateAr: string;
  formattedDateEn: string;
  shortDateAr: string;
  shortDateEn: string;
  totalRealDaysElapsed: number;
  totalEtheriaDaysElapsed: number;
  originGregorianYear: number;
}

export interface EtheriaClockSnapshot {
  worldTimeHour: number; // Continuous 0 .. 23.9999
  hourInt: number; // 0 .. 23
  minuteInt: number; // 0 .. 59
  formattedTime: string; // "HH:MM"
  phase: WorldTimePhase;
  watchLabelAr: string;
  watchLabelEn: string;
  phaseLabelAr: string;
  phaseLabelEn: string;
  calendar: EtheriaCalendarDate;
}

export function getEtheriaCalendarDate(nowMs: number = Date.now()): EtheriaCalendarDate {
  const localMidnightOffsetMs = new Date(nowMs).getTimezoneOffset() * 60_000;
  const adjustedNow = nowMs - localMidnightOffsetMs;
  const elapsedMs = Math.max(0, adjustedNow - ETHERIA_CALENDAR_EPOCH_MS);
  const totalRealDaysElapsed = Math.floor(elapsedMs / REAL_DAY_MS);
  const totalEtheriaDaysElapsed = Math.floor(elapsedMs / ETHERIA_DAY_DURATION_MS);

  const yearsElapsed = Math.floor(totalEtheriaDaysElapsed / ETHERIA_DAYS_PER_YEAR);
  const year = ETHERIA_BASE_YEAR + yearsElapsed;
  let dayRemainder = totalEtheriaDaysElapsed % ETHERIA_DAYS_PER_YEAR;

  let month = ETHERIA_CALENDAR_MONTHS[0];
  for (const m of ETHERIA_CALENDAR_MONTHS) {
    if (dayRemainder < m.days) {
      month = m;
      break;
    }
    dayRemainder -= m.days;
  }

  const dayOfMonth = dayRemainder + 1;
  const formattedDateAr = `${dayOfMonth} ${month.nameAr} · سنة ${year} (${ETHERIA_ERA_NAME_AR})`;
  const formattedDateEn = `${dayOfMonth} ${month.nameEn}, Year ${year} · ${ETHERIA_ERA_NAME_EN}`;
  const shortDateAr = `${dayOfMonth} ${month.nameAr} · ${year}`;
  const shortDateEn = `${dayOfMonth} ${month.nameEn} · Yr ${year}`;

  return {
    year,
    monthIndex: month.index,
    dayOfMonth,
    monthDaysTotal: month.days,
    monthNameAr: month.nameAr,
    monthNameEn: month.nameEn,
    seasonAr: month.seasonAr,
    seasonEn: month.seasonEn,
    formattedDateAr,
    formattedDateEn,
    shortDateAr,
    shortDateEn,
    totalRealDaysElapsed,
    totalEtheriaDaysElapsed,
    originGregorianYear: ETHERIA_ORIGIN_GREGORIAN_YEAR,
  };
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
    phase,
    watchLabelAr: getMedievalWatchName(worldTimeHour, false),
    watchLabelEn: getMedievalWatchName(worldTimeHour, true),
    phaseLabelAr: phaseLabels[phase].ar,
    phaseLabelEn: phaseLabels[phase].en,
    calendar: getEtheriaCalendarDate(nowMs),
  };
}
