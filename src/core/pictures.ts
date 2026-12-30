import type { AnswerConfig, PictureConfig, StageDefinition } from './types';

/** Everyone who can turn up in a stage. */
export function foesOf({ index, camps, boss, secret }: StageDefinition, answers: AnswerConfig): string[] {
  const crowd = camps.flatMap(({ enemies, later }) => [enemies, ...(later ?? [])].flat().map(({ archetypeId }) => archetypeId));
  const sent = index >= answers.fromStage ? Object.values(answers.habits).map(({ foe }) => foe) : [];
  return [...new Set([...crowd, boss.archetypeId, ...(secret ? [secret.bossId] : []), ...sent])];
}

const FILMS = 'art/baked/films/';

/** Whether this source file is the film of a character. */
export function isFilm(path: string): boolean {
  return path.includes(FILMS) && path.endsWith('.webp');
}

/** The films that come with the Android app; the others are fetched when somebody wants to see them. */
export function isEarlyFilm(path: string, { earlyFilms }: Pick<PictureConfig, 'earlyFilms'>): boolean {
  return isFilm(path) && earlyFilms.includes(path.slice(path.lastIndexOf('/') + 1, -'.webp'.length));
}

export interface PlayerLine {
  hasCleared: boolean;
  isInstalled: boolean;
  /** Asked by the player in the settings of the phone. */
  saveData: boolean;
  /** As the browser names it, when it does. */
  line?: string | undefined;
}

/** Whether to fetch all films quietly: only for somebody who stays, and never over mobile data. */
export function mayFetchRest({ hasCleared, isInstalled, saveData, line }: PlayerLine): boolean {
  return (hasCleared || isInstalled) && !saveData && line !== 'cellular';
}
