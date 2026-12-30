import React, { useState } from 'react';
import { CLOUD_CONFIG, t } from '../../data';
import { useCloudStore } from '../cloud/cloudStore';
import { useMapStore } from '../cloud/mapStore';
import { NameForm } from './NameForm';

/** Puts a map on the list of all players. Only for maps the player has beaten, so every one of them can be. */
export function ShareMapButton({ code }: { code: string }): React.ReactElement | null {
  const name = useCloudStore((s) => s.name);
  const [answer, setAnswer] = useState<'asking' | 'busy' | 'shared' | 'known' | 'failed' | null>(null);
  if (!CLOUD_CONFIG.maps) return null;
  const share = () => {
    if (!useCloudStore.getState().name) return setAnswer('asking');
    setAnswer('busy');
    void useMapStore.getState().share(code).then(setAnswer);
  };
  if (answer === 'asking' && !name) return <NameForm hint="ladder.needName" button="maps.share" onNamed={share} />;
  if (answer === 'shared' || answer === 'known') return <p role="status" className="py-1 text-center text-xs font-semibold text-emerald-300">{t(`maps.${answer}`)}</p>;
  return (
    <>
      <button type="button" id="btn-map-share" disabled={answer === 'busy'} onClick={share} className="min-h-[40px] w-full rounded-lg border border-lime-300/60 text-xs font-bold text-lime-100 disabled:opacity-60">
        {t('maps.share')}
      </button>
      {answer === 'failed' && <p role="status" className="text-center text-xs text-rose-300">{t('maps.failed')}</p>}
    </>
  );
}
