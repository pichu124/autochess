import React from 'react';
import { getRunExpForNextLevel } from '../../core/progression';
import { ACTIVE_SKILLS, ENEMY_MAP, PROGRESSION_CONFIG, STAGE_MAP, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';

export function HUD(): React.ReactElement {
  const runState = useGameStore((s) => s.runState);
  const telemetry = useGameStore((s) => s.telemetry);
  const skillCooldowns = useGameStore((s) => s.skillCooldowns);
  const toasts = useGameStore((s) => s.toasts);
  const activeMobileDrawer = useGameStore((s) => s.activeMobileDrawer);
  const setActiveMobileDrawer = useGameStore((s) => s.setActiveMobileDrawer);
  const pushToast = useGameStore((s) => s.pushToast);

  const stageId = runState?.stageId ?? 'stage_1';
  const stage = STAGE_MAP[stageId] ?? STAGE_MAP['stage_1']!;
  const bossArch = ENEMY_MAP[stage.boss.archetypeId];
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

  const handleReset = () => {
    EventBus.emit('game:resetStage', { stageId });
  };

  const handleSkillClick = (skillNameKey: string) => {
    pushToast(t('world.skill.lockedToast', { name: t(skillNameKey) }), 'info');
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

        {/* Zone Alerts & Toasts */}
        <div className="flex flex-col items-center gap-1">
          {telemetry.nearbyIsBoss && (
            <div className="rounded-full border border-red-400/50 bg-red-950/90 px-3 py-1 text-[11px] font-bold text-red-200 shadow">
              {t('hud.zone.boss', { name: bossArch ? t(bossArch.nameKey) : stage.boss.id })}
            </div>
          )}
          {!telemetry.nearbyIsBoss && telemetry.nearbyCampId && (
            <div className="rounded-full border border-amber-400/40 bg-[#1e1b18]/90 px-3 py-1 text-[10px] font-semibold text-amber-200 shadow">
              {t('hud.zone.camp', { id: telemetry.nearbyCampId })}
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

        {/* Commander HP + 4 Skill Preview Buttons */}
        <div className="pointer-events-auto rounded-xl border border-[#24324f]/90 bg-[#0b101d]/88 p-2 backdrop-blur-sm">
          <div className="mb-1.5 flex items-center justify-between text-[10px]">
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
            {ACTIVE_SKILLS.map((skill) => {
              const cd = skillCooldowns[skill.id];
              const remaining = cd?.remainingSec ?? 0;
              return (
                <button
                  key={skill.id}
                  type="button"
                  title={`${t(skill.nameKey)} — ${t('hud.skillSoon')}`}
                  onClick={() => handleSkillClick(skill.nameKey)}
                  className="flex flex-col items-center rounded-lg border border-[#24324f] bg-[#162038]/90 px-1 py-1.5 text-center transition hover:bg-[#1d2a49]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: skill.color }}
                  />
                  <span className="mt-1 line-clamp-1 text-[9px] font-semibold text-slate-100">
                    {t(skill.nameKey)}
                  </span>
                  <span className="text-[9px] text-slate-400">
                    {remaining > 0 ? `${Math.ceil(remaining)}s` : `${skill.cooldownSec}s`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
