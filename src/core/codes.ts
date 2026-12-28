/** No I, L, O or U, which are easily misread. */
export const DIGITS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
/** Prime, so that one wrong letter always changes the check. */
const CHECK_MOD = 1021;
export const CHECK_DIGITS = 2;

export function writeDigits(value: number, digits: number): string {
  let text = '';
  for (let rest = value; text.length < digits; rest = Math.floor(rest / 32)) text = DIGITS[rest % 32]! + text;
  return text;
}

export const readDigits = (text: string): number => [...text].reduce((sum, digit) => sum * 32 + DIGITS.indexOf(digit), 0);

export const checkOf = (body: string): number => [...body].reduce((sum, digit) => (sum * 37 + DIGITS.indexOf(digit) + 1) % CHECK_MOD, 0);

export const withCheck = (body: string): string => body + writeDigits(checkOf(body), CHECK_DIGITS);

/** The part before the check, or null when a letter is wrong. */
export function checkedBody(code: string): string | null {
  if ([...code].some((digit) => !DIGITS.includes(digit))) return null;
  const body = code.slice(0, -CHECK_DIGITS);
  return readDigits(code.slice(-CHECK_DIGITS)) === checkOf(body) ? body : null;
}

/** Undoes the usual misreadings. */
export const cleanCode = (text: string): string => text.toUpperCase().replace(/-/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
