import { Capacitor } from '@capacitor/core';
import React, { useEffect, useState } from 'react';
import { SHARE_LINK, t } from '../../data';
import { canSend, savePicture, sendPicture } from '../sendPicture';
import { useGameStore } from '../store/useGameStore';

const BUTTON = 'min-h-[44px] flex-1 rounded-xl text-sm font-bold transition';

/** Shows the best moment of the run that just ended, if one was filmed. */
export function ClipButton(): React.ReactElement | null {
  const clip = useGameStore((s) => s.clip);
  const [isOpen, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!clip || !isOpen) return;
    const made = URL.createObjectURL(clip.blob);
    setUrl(made);
    return () => {
      setUrl(null);
      URL.revokeObjectURL(made);
    };
  }, [clip, isOpen]);
  if (!clip) return null;

  const send = async () => {
    if (!(await sendPicture(clip.blob, `${clip.text} · https://${SHARE_LINK}`))) useGameStore.getState().pushToast(t('clip.failed'), 'warning');
  };
  return (
    <>
      <button type="button" id="btn-clip-open" onClick={() => setOpen(true)} className="w-full rounded-xl border border-rose-300/60 bg-rose-500/15 min-h-[44px] text-sm font-bold text-rose-100 transition hover:bg-rose-500/25">
        {t('clip.open')}
      </button>
      {isOpen && (
        <div className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4">
          <div id="clip-modal" className="flex max-h-full w-full max-w-[340px] flex-col gap-3 rounded-2xl border border-[#334155] bg-[#121a2d] p-3 shadow-2xl">
            <p className="text-center text-sm font-bold text-amber-200">{clip.text}</p>
            {url && <video id="clip-video" src={url} autoPlay loop playsInline controls className="mx-auto min-h-0 max-h-[64vh] rounded-xl" />}
            <div className="flex gap-2">
              {canSend(clip.blob) && (
                <button type="button" id="btn-clip-send" onClick={() => void send()} className={`${BUTTON} bg-amber-400 text-slate-950 hover:bg-amber-300`}>
                  {t('share.send')}
                </button>
              )}
              {!Capacitor.isNativePlatform() && url && (
                <button type="button" id="btn-clip-save" onClick={() => savePicture(url, clip.blob)} className={`${BUTTON} border border-[#334155] bg-[#162038] text-slate-100 hover:bg-[#1e2c4d]`}>
                  {t('clip.save')}
                </button>
              )}
            </div>
            <button type="button" id="btn-clip-close" onClick={() => setOpen(false)} className="min-h-[36px] rounded-xl text-xs font-semibold text-slate-300 hover:text-white">
              {t('share.close')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
