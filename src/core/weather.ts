import type { ElementId, WeatherConfig, WeatherDefinition } from './types';

/** What the sky is like for one run. The very first run is always clear. */
export function rollWeather({ kinds }: WeatherConfig, rng: () => number, isFirstRun: boolean): WeatherDefinition {
  let left = rng() * kinds.reduce((sum, { weight }) => sum + weight, 0);
  const picked = kinds.find(({ weight }) => (left -= weight) < 0);
  return isFirstRun || !picked ? kinds[0]! : picked;
}

export function pctMult(pct = 0): number {
  return 1 + pct / 100;
}

export function elementMult(weather: WeatherDefinition, element: ElementId | undefined): number {
  return pctMult(element && weather.elementPct?.[element]);
}
