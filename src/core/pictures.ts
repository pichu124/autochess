import type { AnswerConfig, StageDefinition } from './types';

/** Everyone who can turn up in a stage. */
export function foesOf({ index, camps, boss, secret }: StageDefinition, answers: AnswerConfig): string[] {
  const crowd = camps.flatMap(({ enemies, later }) => [enemies, ...(later ?? [])].flat().map(({ archetypeId }) => archetypeId));
  const sent = index >= answers.fromStage ? Object.values(answers.habits).map(({ foe }) => foe) : [];
  return [...new Set([...crowd, boss.archetypeId, ...(secret ? [secret.bossId] : []), ...sent])];
}
