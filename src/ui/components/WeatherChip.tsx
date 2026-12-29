import React from 'react';
import { WEATHER_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

const ICONS: Record<string, React.ReactElement> = {
  sun: (
    <>
      <circle cx="12" cy="12" r="4.5" fill="currentColor" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
    </>
  ),
  rain: (
    <>
      <path d="M7 14a4 4 0 1 1 1-7.9A5 5 0 0 1 17.6 8 3 3 0 0 1 17 14z" fill="currentColor" />
      <path d="M8 17l-1.5 4M12.5 17L11 21M17 17l-1.5 4" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" fill="currentColor" />,
  mist: <path d="M3 7h13M8 12h13M3 17h10M17 17h4" />,
  heat: (
    <>
      <circle cx="12" cy="8" r="4.5" fill="currentColor" />
      <path d="M5 17c2-2 3 2 5 0s3 2 5 0 3 1 4 0M5 21c2-2 3 2 5 0s3 2 5 0 3 1 4 0" />
    </>
  ),
};

/** What the sky is like in this run. */
export function WeatherChip(): React.ReactElement | null {
  const weather = useGameStore((s) => (s.weatherId ? WEATHER_MAP[s.weatherId] : undefined));
  const open = useGameStore((s) => s.weatherOpen);
  if (!weather) return null;
  return (
    <button
      type="button"
      id="btn-weather"
      aria-expanded={open}
      aria-label={t('weather.show', { name: t(`weather.${weather.id}.name`) })}
      onClick={() => useGameStore.setState({ weatherOpen: !open })}
      className="-my-1.5 -mr-1 shrink-0 p-1.5"
      style={{ color: weather.color }}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {ICONS[weather.icon]}
      </svg>
    </button>
  );
}

export function WeatherNote(): React.ReactElement | null {
  const weather = useGameStore((s) => (s.weatherOpen && s.weatherId ? WEATHER_MAP[s.weatherId] : undefined));
  if (!weather) return null;
  return (
    <p id="weather-note" className="pointer-events-none rounded-xl border bg-[#0b101d]/95 px-3 py-2 text-xs leading-snug text-slate-100" style={{ borderColor: weather.color }}>
      <b style={{ color: weather.color }}>{t(`weather.${weather.id}.name`)}.</b> {t(`weather.${weather.id}.desc`)}
    </p>
  );
}
