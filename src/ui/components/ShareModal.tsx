import { Capacitor } from '@capacitor/core';
import React, { useEffect, useState } from 'react';
import { comicOf } from '../../core/comic';
import { shareCard } from '../../core/shareCard';
import { COMIC_CONFIG, SHARE_LINK, STAGE_MAP, t } from '../../data';
import { drawComic } from '../comicPicture';
import { canSend, savePicture, sendPicture } from '../sendPicture';
import { drawSharePicture, featText } from '../sharePicture';
import { useGameStore } from '../store/useGameStore';

const BUTTON = 'flex-1 rounded-xl py-2.5 text-sm font-bold transition';

interface PictureToSend {
  text: string;
  draw: () => Promise<Blob | null>;
}

function cardPicture(): PictureToSend | null {
  const { runEnded, runState, saveState } = useGameStore.getState();
  if (!runEnded || !runState) return null;
  const card = shareCard(runEnded, runState, saveState);
  const { title, text } = featText(card.feat);
  return { text: `${title} ${text}`, draw: () => drawSharePicture(card, saveState) };
}

function comicPicture(): PictureToSend | null {
  const { runEnded, runState, saveState } = useGameStore.getState();
  const stage = STAGE_MAP[runEnded?.stageId ?? ''];
  if (!runEnded || !runState?.diary || !stage) return null;
  const { victory, campsCleared, totalCamps, felledBy } = runEnded;
  const foe = victory || campsCleared === totalCamps ? stage.boss.archetypeId : felledBy?.archetypeId;
  const panels = comicOf(runState.diary, { victory, foe }, COMIC_CONFIG);
  return { text: t('comic.title', { stage: t(stage.nameKey) }), draw: () => drawComic(panels, stage.id, runState.commanderId, saveState) };
}

/** Preview of a picture of the run that just ended, with ways to pass it on. */
export function ShareModal({ kind, onClose }: { kind: 'card' | 'comic'; onClose: () => void }): React.ReactElement {
  const [subject] = useState(kind === 'card' ? cardPicture : comicPicture);
  const [picture, setPicture] = useState<{ blob: Blob; url: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url: string | null = null;
    let current = true;
    (subject?.draw() ?? Promise.resolve(null))
      .then((blob) => {
        if (!current) return;
        if (!blob) return setFailed(true);
        url = URL.createObjectURL(blob);
        setPicture({ blob, url });
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [subject]);

  const send = async () => {
    if (!picture || !subject) return;
    const sent = await sendPicture(picture.blob, `${subject.text} · https://${SHARE_LINK}`);
    if (!sent) useGameStore.getState().pushToast(t('share.failed'), 'warning');
  };

  return (
    <div className="pointer-events-auto absolute inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div id="share-modal" className="flex max-h-full w-full max-w-[340px] flex-col gap-3 rounded-2xl border border-[#334155] bg-[#121a2d] p-3 shadow-2xl">
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl">
          {picture ? (
            <img id="share-picture" src={picture.url} alt={subject?.text ?? ''} className="max-h-[64vh] w-full object-contain" />
          ) : (
            <p className="py-20 text-xs text-slate-300">{t(failed ? 'share.failed' : 'share.drawing')}</p>
          )}
        </div>
        {picture && (
          <div className="flex gap-2">
            {canSend(picture.blob) && (
              <button type="button" id="btn-share-send" onClick={() => void send()} className={`${BUTTON} bg-amber-400 text-slate-950 hover:bg-amber-300`}>
                {t('share.send')}
              </button>
            )}
            {!Capacitor.isNativePlatform() && (
              <button
                type="button"
                id="btn-share-save"
                onClick={() => savePicture(picture.url, picture.blob)}
                className={`${BUTTON} border border-[#334155] bg-[#162038] text-slate-100 hover:bg-[#1e2c4d]`}
              >
                {t('share.save')}
              </button>
            )}
          </div>
        )}
        <button type="button" id="btn-share-close" onClick={onClose} className="rounded-xl py-1.5 text-xs font-semibold text-slate-300 hover:text-white">
          {t('share.close')}
        </button>
      </div>
    </div>
  );
}
