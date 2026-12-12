// US holidays that commonly create extended weekends.
// Returned as "blocks" ready to be inserted as special date entries.
// Dates generated algorithmically so this doesn't need yearly updates.

export type HolidayBlock = {
  name: string;         // human label, e.g. "Memorial Day weekend"
  startDate: string;    // 'YYYY-MM-DD'
  length: number;       // days in the block
};

function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Nth occurrence of a day-of-week in a month. n is 1-indexed. */
function nthWeekday(year: number, month: number, dayOfWeek: number, n: number): Date {
  const d = new Date(year, month, 1);
  const offset = (dayOfWeek - d.getDay() + 7) % 7;
  d.setDate(1 + offset + (n - 1) * 7);
  return d;
}

/** Last occurrence of a day-of-week in a month. */
function lastWeekday(year: number, month: number, dayOfWeek: number): Date {
  const d = new Date(year, month + 1, 0);
  const offset = (d.getDay() - dayOfWeek + 7) % 7;
  d.setDate(d.getDate() - offset);
  return d;
}

function addDays(d: Date, days: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + days);
  return r;
}

/** Monday holidays make a Sat-Sun-Mon block. */
function monHolidayBlock(name: string, monDate: Date): HolidayBlock {
  return { name, startDate: dayKey(addDays(monDate, -2)), length: 3 };
}

/** Get all US holiday weekend blocks for a given year. */
function holidaysForYear(year: number): HolidayBlock[] {
  return [
    monHolidayBlock('MLK Day weekend', nthWeekday(year, 0, 1, 3)),         // 3rd Mon Jan
    monHolidayBlock("Presidents' Day weekend", nthWeekday(year, 1, 1, 3)), // 3rd Mon Feb
    monHolidayBlock('Memorial Day weekend', lastWeekday(year, 4, 1)),      // last Mon May
    monHolidayBlock('Labor Day weekend', nthWeekday(year, 8, 1, 1)),       // 1st Mon Sep
    monHolidayBlock('Columbus Day weekend', nthWeekday(year, 9, 1, 2)),    // 2nd Mon Oct
    // Thanksgiving: 4th Thu Nov → Thu-Sun 4-day block
    (() => {
      const thu = nthWeekday(year, 10, 4, 4);
      return { name: 'Thanksgiving weekend', startDate: dayKey(thu), length: 4 };
    })(),
  ];
}

/** Get all US holiday blocks whose start date falls in [rangeStart, rangeEnd]. */
export function getUSHolidaysInRange(rangeStart: Date, rangeEnd: Date): HolidayBlock[] {
  const out: HolidayBlock[] = [];
  for (let year = rangeStart.getFullYear(); year <= rangeEnd.getFullYear(); year++) {
    for (const h of holidaysForYear(year)) {
      const d = new Date(h.startDate + 'T00:00:00');
      if (d >= rangeStart && d <= rangeEnd) out.push(h);
    }
  }
  return out;
}
