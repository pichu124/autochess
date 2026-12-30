import React, { useState } from 'react';
import { t } from '../../data';
import { useCloudStore } from '../cloud/cloudStore';

/** Asks for the name other players see. */
export function NameForm({ hint, button, onNamed }: { hint: string; button: string; onNamed?: () => void }): React.ReactElement {
  const name = useCloudStore((s) => s.name);
  const [typed, setTyped] = useState(name ?? '');
  const join = (event: React.FormEvent) => {
    event.preventDefault();
    if (useCloudStore.getState().setName(typed)) onNamed?.();
  };
  return (
    <form onSubmit={join} className="space-y-1.5">
      <label className="block text-xs text-slate-300" htmlFor="board-name">{t(hint)}</label>
      <div className="flex gap-2">
        <input id="board-name" value={typed} maxLength={16} autoComplete="off" onChange={(event) => setTyped(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-[#334155] bg-[#0b101d] px-2.5 py-2 text-sm text-slate-100" />
        <button type="submit" id="btn-board-join" disabled={typed.trim().length < 2} className="shrink-0 rounded-lg bg-cyan-400 px-3 text-sm font-bold text-slate-950 disabled:bg-[#1e293b] disabled:text-slate-400">
          {t(button)}
        </button>
      </div>
    </form>
  );
}
