import React, { useEffect } from 'react';
import { COMFORT_CONFIG, t } from '../data';
import { bindSound } from '../game/systems/SoundSystem';
import { FightReplayModal } from './components/FightReplay';
import { FightReportModal } from './components/FightReport';
import { FormationPanel } from './components/FormationPanel';
import { BossIntro } from './components/BossIntro';
import { CampfireModal } from './components/CampfireModal';
import { CupScreen } from './components/CupScreen';
import { PuzzleScreen } from './components/PuzzleScreen';
import { HubModal } from './components/HubModal';
import { HUD } from './components/HUD';
import { IdleModal } from './components/IdleModal';
import { ResumeModal } from './components/ResumeModal';
import { EvolutionModal } from './components/EvolutionModal';
import { PickModal } from './components/PickModal';
import { TaleModal } from './components/TalePanel';
import { RouteModal } from './components/RouteModal';
import { RelicModal } from './components/RelicModal';
import { LevelUpModal } from './components/LevelUpModal';
import { PerfPanel } from './components/PerfPanel';
import { PhaserGameHost } from './components/PhaserGameHost';
import { QuickInventoryPanel } from './components/QuickInventoryPanel';
import { StoryModal } from './components/StoryModal';
import { ScoutModal } from './components/ScoutModal';
import { StatSheet } from './components/StatSheet';
import { VillageScreen } from './components/VillageScreen';
import { CloudChoice } from './components/CloudPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { ShopDrawer } from './components/ShopDrawer';
import { SynergyPanel } from './components/SynergyPanel';
import { WorldEventModal } from './components/WorldEventModal';
import { CompanionModal } from './components/CompanionModal';
import { RegionTalkModal } from './components/RegionTalkModal';
import { openDuelLink } from './duelInvite';
import { bindBuzz } from './buzz';
import { bindNativeApp } from './nativeApp';
import { bindUpdate } from './update';
import { bindCloud } from './cloud/cloudStore';
import { bindOnline } from './cloud/bindOnline';
import { bindStats } from './cloud/stats';
import { bindGameEvents, useGameStore } from './store/useGameStore';

export function App(): React.ReactElement {
  const activeMobileDrawer = useGameStore((s) => s.activeMobileDrawer);
  const setActiveMobileDrawer = useGameStore((s) => s.setActiveMobileDrawer);

  const large = useGameStore((s) => s.saveState.settings.large);

  useEffect(() => {
    const unbindGame = bindGameEvents();
    const unbindCloud = bindCloud();
    const unbindOnline = bindOnline();
    const unbindStats = bindStats();
    const unbindUpdate = bindUpdate();
    openDuelLink();
    window.addEventListener('hashchange', openDuelLink);
    const unbindNative = bindNativeApp();
    const unbindBuzz = bindBuzz();
    const unbindSound = bindSound(useGameStore.getState().saveState.settings);
    return () => {
      window.removeEventListener('hashchange', openDuelLink);
      unbindSound();
      unbindNative();
      unbindBuzz();
      unbindUpdate();
      unbindStats();
      unbindCloud();
      unbindOnline();
      unbindGame();
    };
  }, []);

  return (
    <div
      style={{ '--ui-zoom': large ? COMFORT_CONFIG.largeZoom : 1 } as React.CSSProperties}
      className="app-shell h-screen w-full overflow-hidden bg-[#0b101d] text-slate-100 flex items-center justify-center sm:p-3 lg:gap-5 lg:px-6">
      {/* Left Desktop Side Panel: Live SynergyPanel */}
      <aside className="hidden lg:flex h-[calc(100vh-24px)] max-h-[960px] w-72 flex-col rounded-2xl border border-[#24324f] bg-[#121a2d] p-4 shadow-lg">
        <SynergyPanel />
      </aside>

      {/* Center 9:16 Portrait Game Viewport (540x960 aspect ratio) */}
      <main
        className="relative h-full max-h-[960px] sm:h-[calc(100vh-24px)] w-auto max-w-full overflow-hidden sm:rounded-2xl sm:border sm:border-[#24324f] bg-[#0b101d] shadow-2xl"
        style={{ aspectRatio: '9 / 16' }}
      >
        <PhaserGameHost />
        <HUD />
        <BossIntro />
        <ShopDrawer />
        <FormationPanel />
        <LevelUpModal />
        <RelicModal />
        <PickModal />
        <EvolutionModal />
        <WorldEventModal />
        <RegionTalkModal />
        <CompanionModal />
        <CampfireModal />
        <ScoutModal />
        <StatSheet />
        <FightReportModal />
        <FightReplayModal />
        <HubModal />
        <CupScreen />
        <PuzzleScreen />
        <TaleModal />
        <RouteModal />
        <VillageScreen />
        <SettingsPanel />
        <PerfPanel />
        <StoryModal />
        <ResumeModal />
        <IdleModal />
        <CloudChoice />

        {/* Mobile Slide-Over Drawers (< lg only) */}
        {activeMobileDrawer !== 'none' && (
          <div className="absolute inset-0 z-40 flex flex-col justify-end bg-black/60 backdrop-blur-[2px] lg:hidden">
            <div className="flex max-h-[72%] flex-col rounded-t-2xl border-t border-[#24324f] bg-[#121a2d] p-4 shadow-2xl">
              <div className="mb-2 flex justify-end">
                <button
                  type="button"
                  id="btn-drawer-close"
                  onClick={() => setActiveMobileDrawer('none')}
                  className="rounded-lg border border-[#334155] bg-[#162038] min-h-[40px] px-4 text-xs font-semibold text-slate-200"
                >
                  {t('hud.drawer.close')}
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {activeMobileDrawer === 'synergy' ? <SynergyPanel /> : <QuickInventoryPanel />}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Right Desktop Side Panel: Live QuickInventoryPanel */}
      <aside className="hidden lg:flex h-[calc(100vh-24px)] max-h-[960px] w-72 flex-col rounded-2xl border border-[#24324f] bg-[#121a2d] p-4 shadow-lg">
        <QuickInventoryPanel />
      </aside>
    </div>
  );
}
