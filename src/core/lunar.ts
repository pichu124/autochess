/** The Vietnamese lunar calendar, after the method published by Hồ Ngọc Đức. Days are Julian day numbers at UTC+7. */
const TIME_ZONE = 7;
const DEG = Math.PI / 180;
const FIRST_NEW_MOON = 2415021.076998695;
const MONTH_DAYS = 29.530588853;
const UNIX_EPOCH = 2440588;

const dayNumberOf = (year: number, month: number, day: number) => Math.round(Date.UTC(year, month - 1, day) / 86_400_000) + UNIX_EPOCH;

/** The day on which the k-th new moon since 1900 falls. */
function newMoonDay(k: number): number {
  const t = k / 1236.85;
  const t2 = t * t;
  const t3 = t2 * t;
  const mean = 2415020.75933 + 29.53058868 * k + 0.0001178 * t2 - 0.000000155 * t3 + 0.00033 * Math.sin((166.56 + 132.87 * t - 0.009173 * t2) * DEG);
  const sun = 359.2242 + 29.10535608 * k - 0.0000333 * t2 - 0.00000347 * t3;
  const moon = 306.0253 + 385.81691806 * k + 0.0107306 * t2 + 0.00001236 * t3;
  const node = 21.2964 + 390.67050646 * k - 0.0016528 * t2 - 0.00000239 * t3;
  const shift =
    (0.1734 - 0.000393 * t) * Math.sin(sun * DEG) +
    0.0021 * Math.sin(2 * sun * DEG) -
    0.4068 * Math.sin(moon * DEG) +
    0.0161 * Math.sin(2 * moon * DEG) -
    0.0004 * Math.sin(3 * moon * DEG) +
    0.0104 * Math.sin(2 * node * DEG) -
    0.0051 * Math.sin((sun + moon) * DEG) -
    0.0074 * Math.sin((sun - moon) * DEG) +
    0.0004 * Math.sin((2 * node + sun) * DEG) -
    0.0004 * Math.sin((2 * node - sun) * DEG) -
    0.0006 * Math.sin((2 * node + moon) * DEG) +
    0.001 * Math.sin((2 * node - moon) * DEG) +
    0.0005 * Math.sin((2 * moon + sun) * DEG);
  const slowing = -0.000278 + 0.000265 * t + 0.000262 * t2;
  return Math.floor(mean + shift - slowing + 0.5 + TIME_ZONE / 24);
}

/** Which twelfth of the year the sun is in at the start of a day, 0 at the spring equinox. */
function sunSector(day: number): number {
  const t = (day - 2451545.5 - TIME_ZONE / 24) / 36525;
  const t2 = t * t;
  const anomaly = 357.5291 + 35999.0503 * t - 0.0001559 * t2 - 0.00000048 * t * t2;
  const mean = 280.46645 + 36000.76983 * t + 0.0003032 * t2;
  const centre =
    (1.9146 - 0.004817 * t - 0.000014 * t2) * Math.sin(anomaly * DEG) + (0.019993 - 0.000101 * t) * Math.sin(2 * anomaly * DEG) + 0.00029 * Math.sin(3 * anomaly * DEG);
  const turn = (mean + centre) / 360;
  return Math.floor((turn - Math.floor(turn)) * 12);
}

/** First day of the lunar month that holds the winter solstice. */
function eleventhMonth(year: number): number {
  const k = Math.floor((dayNumberOf(year, 12, 31) - 2415021) / MONTH_DAYS);
  const start = newMoonDay(k);
  return sunSector(start) >= 9 ? newMoonDay(k - 1) : start;
}

/** How many months after the eleventh the leap month comes. */
function leapOffset(eleventh: number): number {
  const k = Math.floor((eleventh - FIRST_NEW_MOON) / MONTH_DAYS + 0.5);
  let i = 1;
  let last: number;
  let sector = sunSector(newMoonDay(k + i));
  do {
    last = sector;
    i += 1;
    sector = sunSector(newMoonDay(k + i));
  } while (sector !== last && i < 14);
  return i - 1;
}

/** A day of an ordinary (not leap) lunar month as `yyyy-mm-dd`. */
export function lunarToSolar(day: number, month: number, year: number): string {
  const from = month < 11 ? year - 1 : year;
  const eleventh = eleventhMonth(from);
  const k = Math.floor(0.5 + (eleventh - FIRST_NEW_MOON) / MONTH_DAYS);
  let offset = month - 11 + (month < 11 ? 12 : 0);
  if (eleventhMonth(from + 1) - eleventh > 365 && offset >= leapOffset(eleventh)) offset += 1;
  return new Date((newMoonDay(k + offset) + day - 1 - UNIX_EPOCH) * 86_400_000).toISOString().slice(0, 10);
}
