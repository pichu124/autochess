import { Capacitor } from '@capacitor/core';
import { countsHere, noteRun, noteVisit, startCounter, statPlace, type StatEvent, type StatNotes } from '../../core/stats';
import { getDefaultBrowserStorage } from '../../core/saveManager';
import type { StorageLike } from '../../core/types';
import { CLOUD_CONFIG } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';
import { cloudApi, isCloudReady } from './cloudStore';

const STORAGE_KEY = 'autochess_counts_v1';

function load(storage: StorageLike | null): StatNotes {
  const none = startCounter();
  try {
    const raw = JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null') as Partial<StatNotes> | null;
    return raw && typeof raw.counts === 'object' && Array.isArray(raw.steps) ? { ...none, ...raw } : none;
  } catch {
    return none;
  }
}

/** Counts on the device and hands the numbers in when it can. */
export function createStatSender(send: (counts: Record<string, number>) => Promise<unknown>, storage: StorageLike | null, isOn: () => boolean) {
  let notes = load(storage);
  let isSending = false;
  const keep = (next: StatNotes) => {
    notes = next;
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // Losing a few numbers does no harm.
    }
  };
  return {
    note(event: StatEvent): void {
      if (isOn()) keep(noteRun(notes, event));
      else if (Object.keys(notes.counts).length > 0) keep({ ...notes, counts: {}, open: null });
    },
    visit(isNew: boolean): void {
      if (isOn()) keep(noteVisit(notes, Math.floor(Date.now() / 86_400_000), isNew));
    },
    async flush(): Promise<void> {
      if (!isOn()) return keep({ ...notes, counts: {}, open: null });
      const { counts } = notes;
      if (isSending || Object.keys(counts).length === 0) return;
      isSending = true;
      keep({ ...notes, counts: {} });
      try {
        await send(counts);
      } catch {
        const back = { ...counts };
        for (const [key, n] of Object.entries(notes.counts)) back[key] = (back[key] ?? 0) + n;
        keep({ ...notes, counts: back });
      } finally {
        isSending = false;
      }
    },
  };
}

/** Listens to the game. Only the built game counts, so trying things out changes no numbers. */
export function bindStats(): () => void {
  if (!isCloudReady || !CLOUD_CONFIG.counts || !import.meta.env.PROD) return () => {};
  if (!countsHere({ host: window.location.hostname, isAutomated: navigator.webdriver, isApp: Capacitor.isNativePlatform() })) return () => {};
  const sender = createStatSender((counts) => cloudApi.count(counts), getDefaultBrowserStorage(), () => useGameStore.getState().saveState.settings.count);
  const place = () => {
    const { runState } = useGameStore.getState();
    return runState && { place: statPlace(runState), camps: runState.clearedCampIds.length };
  };
  const note = (event: { kind: 'ready' } | { kind: 'fight'; isBoss: boolean } | { kind: 'end'; victory: boolean }) => {
    const at = place();
    if (at) sender.note({ ...event, ...at });
  };
  // What a newcomer does before the first step.
  let isTouched = false;
  let isShown = false;
  const isNew = () => useGameStore.getState().runState?.first === true;
  const onTouch = () => {
    if (isShown && isNew()) sender.note({ kind: 'step', step: 'touched' });
    isTouched = isTouched || isShown;
  };
  window.addEventListener('pointerdown', onTouch, true);
  window.addEventListener('keydown', onTouch, true);
  const offs = [
    EventBus.on('ask:answered', ({ answer }) => {
      const at = place();
      if (!at) return;
      sender.note({ kind: 'answer', place: at.place, answer });
      void sender.flush();
    }),
    EventBus.on('game:ready', () => {
      isShown = true;
      if (isNew()) sender.note({ kind: 'step', step: 'shown' });
      note({ kind: 'ready' });
    }),
    EventBus.on('combat:started', ({ isBoss }) => note({ kind: 'fight', isBoss })),
    EventBus.on('run:ended', ({ victory }) => {
      note({ kind: 'end', victory });
      void sender.flush();
    }),
    useGameStore.subscribe(({ runState, saveState }, before) => {
      if (!runState?.first) return;
      const { tutorialSeen } = saveState;
      if (tutorialSeen !== before.saveState.tutorialSeen) for (const step of tutorialSeen) if (step !== 'moved' || isTouched) sender.note({ kind: 'step', step });
      if (saveState.tutorialDone && !before.saveState.tutorialDone && tutorialSeen.length < 5) sender.note({ kind: 'step', step: 'skipped' });
    }),
  ];
  const { saveState } = useGameStore.getState();
  const isFirstVisit = saveState.totalRunsCompleted === 0 && !saveState.tutorialDone;
  const onHide = () => {
    if (document.visibilityState !== 'hidden') return;
    if (!isShown && isFirstVisit) sender.note({ kind: 'step', step: 'left' });
    void sender.flush();
  };
  document.addEventListener('visibilitychange', onHide);
  sender.visit(isFirstVisit);
  void sender.flush();
  return () => {
    for (const off of offs) off();
    window.removeEventListener('pointerdown', onTouch, true);
    window.removeEventListener('keydown', onTouch, true);
    document.removeEventListener('visibilitychange', onHide);
  };
}
