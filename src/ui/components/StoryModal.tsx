import React from 'react';
import { lineOf } from '../../core/story';
import { COMMANDERS, ENEMY_MAP, STORY, t, vi } from '../../data';
import { bakedUrl } from '../../game/art/baked';
import { useGameStore } from '../store/useGameStore';
import { CommanderPortrait } from './CommanderPortrait';
import { SpriteArt } from './SpriteArt';

function Speaker({ id, commanderId }: { id: string; commanderId: string }): React.ReactElement | null {
  const commander = COMMANDERS.find((entry) => entry.id === commanderId);
  const boss = ENEMY_MAP[id];
  const portrait = 'h-24 w-24 shrink-0 -my-3 -ml-2';
  if (id === 'commander' && commander) return <CommanderPortrait commander={commander} className={portrait} />;
  if (boss) return <SpriteArt artKey={`enemy_${boss.id}`} color={boss.color} className={portrait} />;
  return null;
}

/** A few pictures with words before and after a stage. A tap goes on; the game waits. */
export function StoryModal(): React.ReactElement | null {
  const story = useGameStore((s) => s.story);
  const commanderId = useGameStore((s) => s.saveState.commanderId);
  const nextPanel = useGameStore((s) => s.nextPanel);
  const skipStory = useGameStore((s) => s.skipStory);
  const scene = story && STORY.find(({ id }) => id === story.sceneId);
  const panel = scene?.panels[story!.panel];
  if (!scene || !panel) return null;

  const { speaker, picture } = panel;
  const boss = ENEMY_MAP[speaker];
  const name = speaker === 'commander' ? t(`commander.${commanderId}.name`) : boss ? t(boss.nameKey) : null;
  const line = t(lineOf(scene, story!.panel, commanderId, (key) => key in vi));
  return (
    <div id="story" role="dialog" aria-modal="true" aria-label={line} className="pointer-events-auto absolute inset-0 z-[70] flex flex-col bg-[#070b16]">
      <button type="button" id="btn-story-next" aria-label={t('story.next')} onClick={nextPanel} className="absolute inset-0 z-10" />
      <div className="relative flex min-h-0 flex-1 items-center overflow-hidden">
        <img src={bakedUrl(picture) ?? ''} alt="" aria-hidden draggable={false} className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-xl" />
        <img
          key={picture}
          src={bakedUrl(picture) ?? ''}
          alt=""
          draggable={false}
          onError={(event) => (event.currentTarget.style.visibility = 'hidden')}
          className="story-picture relative w-full border-y-4 border-[#0b101d] object-cover"
        />
      </div>
      <div key={story!.panel} className="story-words relative min-h-[190px] border-t-2 border-amber-300/60 bg-gradient-to-b from-[#1a2440] to-[#0d1426] px-4 pb-4 pt-5">
        <div className="flex items-start gap-3">
          <Speaker id={speaker} commanderId={commanderId} />
          <div className="min-w-0 flex-1">
            {name && <p className={`text-sm font-extrabold ${boss ? 'text-rose-300' : 'text-amber-200'}`}>{name}</p>}
            <p className={`text-[15px] leading-relaxed ${name ? 'text-slate-50' : 'text-center italic text-slate-200'}`}>{line}</p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between bg-[#0d1426] px-4 pb-4 text-[11px] text-slate-400">
        <span className="flex gap-1.5">
          {scene.panels.map((_, i) => (
            <span key={i} className={`h-1.5 rounded-full ${i === story!.panel ? 'w-4 bg-amber-300' : 'w-1.5 bg-slate-600'}`} />
          ))}
        </span>
        <span>{t('story.next')}</span>
      </div>
      <button
        type="button"
        id="btn-story-skip"
        onClick={skipStory}
        className="absolute right-3 top-3 z-20 min-h-[40px] rounded-full border border-slate-400/50 bg-black/60 px-4 text-xs font-bold text-slate-100"
      >
        {t('story.skip')}
      </button>
    </div>
  );
}

/** Everything told so far, to look at again. */
export function StoryList(): React.ReactElement {
  const seen = useGameStore((s) => s.saveState.storySeen);
  const tellStory = useGameStore((s) => s.tellStory);
  return (
    <div className="space-y-2">
      <p className="text-[11px] text-slate-400">{t('story.hint')}</p>
      <div className="grid grid-cols-2 gap-2">
        {STORY.map((scene) => {
          const isOpen = seen.includes(scene.id);
          return (
            <button
              key={scene.id}
              type="button"
              id={`btn-story-${scene.id}`}
              disabled={!isOpen}
              onClick={() => tellStory(scene.id)}
              className={`overflow-hidden rounded-xl border text-left ${isOpen ? 'border-amber-300/50 bg-[#162038]' : 'border-dashed border-[#24324f] bg-[#0f172a]'}`}
            >
              {isOpen ? (
                <img src={bakedUrl(scene.panels.at(-1)!.picture) ?? ''} alt="" draggable={false} loading="lazy" onError={(event) => (event.currentTarget.style.visibility = 'hidden')} className="aspect-[9/7] w-full object-cover" />
              ) : (
                <span className="flex aspect-[9/7] w-full items-center justify-center px-3 text-center text-[11px] text-slate-500">{t('story.locked')}</span>
              )}
              <span className={`block px-2 py-1.5 text-[11px] font-semibold ${isOpen ? 'text-slate-100' : 'text-slate-500'}`}>
                {t(`stage.${scene.stageId}.name`)} · {t(`story.${scene.when}`)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
