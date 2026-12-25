import React, { useEffect } from 'react';
import { getRunExpForNextLevel } from '../../core/progression';
import { ACTIVE_SKILLS, ENEMY_MAP, PROGRESSION_CONFIG, STAGE_MAP, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';

export function HUD(): React.ReactElement {
  const runState = useGameStore((s) => s.runState);
  const telemetry = useGameStore((s) => s.telemetry);
  const combatStatus = useGameStore((s) => s.combatStatus);
  const activeBuffs = useGameStore((s) => s.activeBuffs);
  const runEnded = useGameStore((s) => s.runEnded);
  const skillCooldowns = useGameStore((s) => s.skillCooldowns);
  const toasts = useGameStore((s) => s.toasts);
  const activeMobileDrawer = useGameStore((s) => s.activeMobileDrawer);
  const setActiveMobileDrawer = useGameStore((s) => s.setActiveMobileDrawer);
  const clearRunEnded = useGameStore((s) => s.clearRunEnded);

  const stageId = runState?.stageId ?? 'stage_1';
  const stage = STAGE_MAP[stageId] ?? STAGE_MAP['stage_1']!;
  const bossArch = ENEMY_MAP[stage.boss.archetypeId];
  const bossName = bossArch ? t(bossArch.nameKey) : stage.boss.id;
  const runLevel = runState?.runLevel ?? 1;
  const runExp = runState?.runExp ?? 0;
  const expNeeded = Math.max(1, getRunExpForNextLevel(runLevel, PROGRESSION_CONFIG));
  const expPct = Math.min(100, Math.round((runExp / expNeeded) * 100));
  const deployedCount = runState ? runState.roster.filter((u) => u.deployed).length : 0;
  const maxSlots = runState?.maxSquadSlots ?? PROGRESSION_CONFIG.startingMaxSquadSlots;
  const hpPct = Math.min(
    100,
    Math.round((telemetry.commanderHp / Math.max(1, telemetry.commanderMaxHp)) * 100),
  );
  const bossHpPct =
    combatStatus.bossMaxHp && combatStatus.bossHp !== undefined
      ? Math.max(0, Math.min(100, Math.round((combatStatus.bossHp / combatStatus.bossMaxHp) * 100)))
      : 0;

  // Bind keyboard hotkeys 1-4 to cast Commander active skills
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const targetTag = (event.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;

      const idx = Number(event.key) - 1;
      if (idx >= 0 && idx < ACTIVE_SKILLS.length) {
        const skill = ACTIVE_SKILLS[idx];
        if (skill) {
          EventBus.emit('skill:castRequested', { skillId: skill.id });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleReset = () => {
    clearRunEnded();
    EventBus.emit('game:resetStage', { stageId });
  };

  const handleCastSkill = (skillId: string) => {
    EventBus.emit('skill:castRequested', { skillId });
  };

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-2.5 text-slate-100">
      {/* Top Bar */}
      <div className="space-y-1.5">
        <div className="pointer-events-auto flex items-center justify-between gap-2 rounded-xl border border-[#24324f]/90 bg-[#0b101d]/85 px-2.5 py-2 backdrop-blur-sm">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-bold text-slate-50">{t(stage.nameKey)}</span>
              <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                {t('hud.level', { level: runLevel })}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-300">
              <span className="font-semibold text-amber-300">
                {runState?.gold ?? 0} {t('hud.gold')}
              </span>
              <span className="text-sky-300">
                {t('hud.fog', { pct: telemetry.fogExploredPct })}
              </span>
              <span className="text-emerald-300">
                {t('hud.squad', { used: deployedCount, max: maxSlots })}
              </span>
            </div>
          </div>

          <button
            type="button"
            id="btn-reset-stage"
            onClick={handleReset}
            className="shrink-0 rounded-lg border border-[#334155] bg-[#162038] px-2 py-1 text-[10px] font-semibold text-slate-200 transition hover:bg-[#1e2c4d]"
          >
            {t('hud.resetStage')}
          </button>
        </div>

        {/* Thin EXP Progress Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0f172a]/90">
          <div
            className="h-full bg-sky-400 transition-all duration-200"
            style={{ width: `${expPct}%` }}
          />
        </div>

        {/* Combat Banner, Active Buff Pills & Toasts */}
        <div className="flex flex-col items-center gap-1">
          {combatStatus.active && combatStatus.isBoss && (
            <div className="w-full max-w-[310px] rounded-xl border border-red-400/60 bg-red-950/90 px-3 py-1.5 shadow-lg">
              <div className="flex items-center justify-between text-[10px] font-bold text-red-100">
                <span>{t('hud.combat.boss', { name: bossName })}</span>
                <span>
                  {combatStatus.bossHp ?? 0}/{combatStatus.bossMaxHp ?? 0}
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-red-950">
                <div
                  className="h-full bg-gradient-to-r from-red-500 to-orange-400 transition-all duration-100"
                  style={{ width: `${bossHpPct}%` }}
                />
              </div>
            </div>
          )}

          {combatStatus.active && !combatStatus.isBoss && (
            <div className="rounded-full border border-rose-400/50 bg-[#2a1219]/90 px-3 py-1 text-[10px] font-bold text-rose-200 shadow">
              {t('hud.combat.camp', {
                id: combatStatus.campId ?? '',
                alive: combatStatus.enemiesAlive,
                total: combatStatus.enemiesTotal,
              })}
            </div>
          )}

          {(activeBuffs.hasteRemainingSec > 0 || activeBuffs.vortexRemainingSec > 0) && (
            <div className="flex flex-wrap justify-center gap-1">
              {activeBuffs.hasteRemainingSec > 0 && (
                <span className="rounded-full border border-amber-400/50 bg-amber-950/85 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                  {t('hud.buff.haste', {
                    pct: activeBuffs.hastePct,
                    sec: Math.ceil(activeBuffs.hasteRemainingSec),
                  })}
                </span>
              )}
              {activeBuffs.vortexRemainingSec > 0 && (
                <span className="rounded-full border border-sky-400/50 bg-sky-950/85 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                  {t('hud.buff.vortex', {
                    sec: Math.ceil(activeBuffs.vortexRemainingSec),
                  })}
                </span>
              )}
            </div>
          )}

          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium shadow-lg backdrop-blur-sm ${
                toast.tone === 'loot'
                  ? 'border-amber-400/50 bg-amber-950/85 text-amber-200'
                  : toast.tone === 'heal'
                    ? 'border-emerald-400/50 bg-emerald-950/85 text-emerald-200'
                    : toast.tone === 'warning'
                      ? 'border-rose-400/50 bg-rose-950/85 text-rose-200'
                      : 'border-sky-400/40 bg-[#121a2d]/90 text-sky-200'
              }`}
            >
              {toast.text}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="space-y-2">
        {/* Mobile Drawer Toggles (< lg only) */}
        <div className="pointer-events-auto flex items-center justify-between gap-2 lg:hidden">
          <button
            type="button"
            id="btn-drawer-synergy"
            onClick={() =>
              setActiveMobileDrawer(activeMobileDrawer === 'synergy' ? 'none' : 'synergy')
            }
            className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold backdrop-blur-sm transition ${
              activeMobileDrawer === 'synergy'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-[#24324f] bg-[#0b101d]/85 text-slate-200'
            }`}
          >
            {t('hud.drawer.synergy')}
          </button>
          <button
            type="button"
            id="btn-drawer-inventory"
            onClick={() =>
              setActiveMobileDrawer(activeMobileDrawer === 'inventory' ? 'none' : 'inventory')
            }
            className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold backdrop-blur-sm transition ${
              activeMobileDrawer === 'inventory'
                ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                : 'border-[#24324f] bg-[#0b101d]/85 text-slate-200'
            }`}
          >
            {t('hud.drawer.inventory')}
          </button>
        </div>

        {/* Commander HP + 4 Active Skill Buttons */}
        <div className="pointer-events-auto rounded-xl border border-[#24324f]/90 bg-[#0b101d]/88 p-2 backdrop-blur-sm">
          <div className="mb-1 flex items-center justify-between text-[10px]">
            <span className="font-semibold text-emerald-300">{t('hud.commanderHp')}</span>
            <span className="text-slate-200">
              {telemetry.commanderHp}/{telemetry.commanderMaxHp}
            </span>
          </div>
          <div className="mb-2 h-2 w-full overflow-hidden rounded-full bg-slate-900">
            <div
              className="h-full bg-emerald-500 transition-all duration-150"
              style={{ width: `${hpPct}%` }}
            />
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {ACTIVE_SKILLS.map((skill, idx) => {
              const cd = skillCooldowns[skill.id];
              const remaining = cd?.remainingSec ?? 0;
              const cooling = remaining > 0;
              const total = cd?.totalSec ?? skill.cooldownSec;
              const cdPct = cooling ? Math.min(100, Math.round((remaining / Math.max(1, total)) * 100)) : 0;

              return (
                <button
                  key={skill.id}
                  id={`btn-skill-${skill.id}`}
                  type="button"
                  disabled={cooling}
                  title={`${t(skill.nameKey)} — ${t(skill.descriptionKey)}`}
                  onClick={() => handleCastSkill(skill.id)}
                  className={`relative flex flex-col items-center overflow-hidden rounded-lg border px-1 py-1.5 text-center transition ${
                    cooling
                      ? 'border-[#1e293b] bg-[#0f172a]/90 opacity-75 cursor-not-allowed'
                      : 'border-[#334155] bg-[#162038]/95 hover:border-amber-300/60 hover:bg-[#1f2d4f]'
                  }`}
                >
                  {cooling && (
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 bg-slate-950/75"
                      style={{ height: `${cdPct}%` }}
                    />
                  )}
                  <span className="absolute left-1 top-0.5 text-[8px] font-bold text-slate-400">
                    {idx + 1}
                  </span>
                  <span
                    className="relative z-10 h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: skill.color }}
                  />
                  <span className="relative z-10 mt-1 whitespace-nowrap text-[10px] font-semibold text-slate-100">
                    {t(`skill.${skill.id}.short`)}
                  </span>
                  <span className="relative z-10 text-[9px] text-slate-300">
                    {cooling ? `${remaining.toFixed(1)}s` : `${skill.cooldownSec}s`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Victory / Defeat Overlay */}
      {runEnded && (
        <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-[300px] space-y-3 rounded-2xl border border-[#334155] bg-[#121a2d] p-5 text-center shadow-2xl">
            <h2
              className={`text-xl font-extrabold tracking-tight ${
                runEnded.victory ? 'text-amber-300' : 'text-rose-400'
              }`}
            >
              {runEnded.victory ? t('run.victory.title') : t('run.defeat.title')}
            </h2>
            <p className="text-xs leading-relaxed text-slate-300">
              {runEnded.victory
                ? t('run.victory.desc', { boss: bossName, stage: t(stage.nameKey) })
                : t('run.defeat.desc', { stage: t(stage.nameKey) })}
            </p>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#24324f] bg-[#162038] p-3 text-xs">
              <div>
                <div className="text-[10px] text-slate-400">{t('run.summary.gold')}</div>
                <div className="mt-0.5 text-sm font-bold text-amber-300">{runEnded.gold}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">{t('run.summary.camps')}</div>
                <div className="mt-0.5 text-sm font-bold text-emerald-300">
                  {runEnded.campsCleared}/{runEnded.totalCamps}
                </div>
              </div>
            </div>
            <button
              type="button"
              id="btn-run-retry"
              onClick={handleReset}
              className="w-full rounded-xl bg-amber-400 py-2 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
            >
              {t('run.retry')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
