import type { SaveState, StoryScene } from './types';

const idOf = (stageId: string, when: StoryScene['when']) => `${stageId}_${when}`;

/** The scene that has not been told yet for this moment. */
export function sceneFor(scenes: readonly StoryScene[], stageId: string, when: StoryScene['when'], seen: readonly string[]): StoryScene | null {
  return scenes.find((scene) => scene.stageId === stageId && scene.when === when && !seen.includes(scene.id)) ?? null;
}

/** What someone has been through who cleared this many stages. */
export function knownScenes(stagesCleared: number): string[] {
  return Array.from({ length: stagesCleared }, (_, i) => `stage_${i + 1}`).flatMap((id) => [idOf(id, 'start'), idOf(id, 'end')]);
}

export function markSeen(saveState: SaveState, sceneId: string): SaveState {
  return saveState.storySeen.includes(sceneId) ? saveState : { ...saveState, storySeen: [...saveState.storySeen, sceneId] };
}

/** The text of a panel: the words of this Commander when they have their own. */
export function lineOf({ id }: StoryScene, panel: number, commanderId: string, hasText: (key: string) => boolean): string {
  const key = `story.${id}.${panel + 1}`;
  const own = `${key}.${commanderId}`;
  return hasText(own) ? own : key;
}
