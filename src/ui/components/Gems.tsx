import React from 'react';
import { t } from '../../data';

/** The picture of what players keep between runs. Gold is only for buying heroes during one. */
export function GemIcon({ className = 'h-3.5 w-3.5' }: { className?: string }): React.ReactElement {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={`inline-block shrink-0 ${className}`}>
      <path d="M4 1.5h8l3 4.5-7 8.5L1 6z" fill="#14b8a6" stroke="#042f2e" strokeWidth="1" strokeLinejoin="round" />
      <path d="M4 1.5 5.5 6H1zM12 1.5 10.5 6H15z" fill="#5eead4" />
      <path d="M4 1.5h8L10.5 6h-5z" fill="#99f6e4" />
      <path d="M5.5 6h5L8 14.5z" fill="#2dd4bf" />
    </svg>
  );
}

export function GemCount({ gems, className = '' }: { gems: number; className?: string }): React.ReactElement {
  return (
    <span className={`inline-flex items-center gap-1 font-bold text-teal-300 ${className}`}>
      <GemIcon />
      {t('hub.savedGold', { gold: gems })}
    </span>
  );
}
