import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Coins,
  Crosshair,
  Flame,
  Gauge,
  Gem,
  Home,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Plus,
  RotateCw,
  Settings,
  Shield,
  ShoppingCart,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  AppendageSlot,
  CameraMode,
  ControlScheme,
  CosmeticId,
  DifficultyId,
  GameSettings,
  GameStateMode,
  HudSnapshot,
  MissionDefinition,
  PrimaryWeaponId,
  ScreenLockTarget,
  SecondaryWeaponId,
  ShipClassId,
  StageId,
  UpgradeId,
  WeaponId,
} from '../game/types';
import {
  MISSION_CATALOG,
  SHIP_CATALOG,
  STAGE_CONFIGS,
  WEAPON_CATALOG,
} from '../game/stages';
import {
  calculateFleetPower,
  getRecommendedNextMissionId,
  getUnclaimedRewardsCount,
  getXpForNextLevel,
  isMissionUnlocked,
  isShipMissionUnlocked,
} from '../game/saveManager';
import { AbyssalMarket } from './AbyssalMarket';
import { HangarView } from './HangarView';
import {
  ObjectivesModal,
  SettingsModal,
} from './HubModals';
import { PilotProfileModal } from './PilotProfile';
import { TouchControlsOverlay } from './TouchControlsOverlay';
import { soundEngine } from '../game/audio';

interface HudOverlayProps {
  hud: HudSnapshot;
  selectedStage: StageId;
  selectedMissionId: string;
  cameraMode: CameraMode;
  controlScheme: ControlScheme;
  isMuted: boolean;
  dockCollapsed: boolean;
  lockTargets: ScreenLockTarget[];
  reticlePos: { x: number; y: number };
  onSelectStage: (stageId: StageId) => void;
  onStartGame: (stageId: StageId, resetCampaign: boolean) => void;
  onStartMission: (missionId: string) => void;
  onOpenBriefing: (missionId: string) => void;
  onSetMode: (mode: GameStateMode) => void;
  onOpenMarket: () => void;
  onBuyOrToggleUpgrade: (upgradeId: UpgradeId) => void;
  onUpgradeModuleTier: (upgradeId: UpgradeId) => void;
  onRefundAllUpgrades: () => void;
  onClaimSupplyGrant: () => void;
  onExchangeCreditsForCore: () => void;
  onSelectShip: (shipId: ShipClassId) => void;
  onBuyShip: (shipId: ShipClassId) => void;
  onSelectWeapon: (weaponId: WeaponId) => void;
  onBuyWeapon: (weaponId: WeaponId) => void;
  onSelectCosmetic: (cosmeticId: CosmeticId) => void;
  onPreviewShip: (shipId: ShipClassId, cosmeticId?: CosmeticId) => void;
  onSetDifficulty: (diff: DifficultyId) => void;
  onClaimDaily: (dailyId: string) => void;
  onClaimAchievement: (achId: string) => void;
  onUpdateCallsign: (callsign: string) => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetSaveData: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchFireChange: (firing: boolean) => void;
  onResumeGame: () => void;
  onPauseGame: () => void;
  onReturnToTitle: () => void;
  onToggleCamera: () => void;
  onToggleControlScheme: () => void;
  onToggleMute: () => void;
  onToggleDock: () => void;
  onTriggerBarrelRoll: () => void;
  onTriggerTorpedoSalvo: () => void;
  onTriggerTacticalSonar: () => void;
  onTriggerShipAbility: () => void;
  onFocusAppendage: (slot: AppendageSlot) => void;
  onSummonBossNow: () => void;
}

type HubModalType =
  | 'none'
  | 'hangar'
  | 'upgrades'
  | 'market'
  | 'missions'
  | 'objectives'
  | 'profile'
  | 'settings';

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  selectedStage,
  selectedMissionId,
  cameraMode,
  isMuted,
  lockTargets,
  reticlePos,
  onSelectStage,
  onStartMission,
  onSetMode,
  onBuyOrToggleUpgrade,
  onUpgradeModuleTier,
  onRefundAllUpgrades,
  onClaimSupplyGrant,
  onExchangeCreditsForCore,
  onSelectShip,
  onBuyShip,
  onSelectWeapon,
  onBuyWeapon,
  onSelectCosmetic,
  onPreviewShip,
  onSetDifficulty,
  onClaimDaily,
  onClaimAchievement,
  onUpdateCallsign,
  onUpdateSettings,
  onResetSaveData,
  onTouchMove,
  onTouchFireChange,
  onResumeGame,
  onPauseGame,
  onReturnToTitle,
  onToggleCamera,
  onToggleMute,
  onTriggerBarrelRoll,
  onTriggerTorpedoSalvo,
  onTriggerTacticalSonar,
  onTriggerShipAbility,
  onFocusAppendage,
}) => {
  const [activeModal, setActiveModal] = useState<HubModalType>('none');
  const [isLandscapeViewport, setIsLandscapeViewport] = useState(
    () => typeof window === 'undefined' || window.matchMedia('(orientation: landscape)').matches,
  );
  const [showLandscapePrompt, setShowLandscapePrompt] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenMessage, setFullscreenMessage] = useState('');
  const [objectivesSection, setObjectivesSection] = useState<'daily' | 'milestones'>('daily');
  const [localMissionId, setLocalMissionId] = useState<string>(selectedMissionId);
  const [hangarPreviewShipId, setHangarPreviewShipId] = useState<ShipClassId>(
    hud.saveData.selectedShip,
  );
  const [launchingMission, setLaunchingMission] = useState<MissionDefinition | null>(
    null,
  );

  useEffect(() => {
    const orientationQuery = window.matchMedia('(orientation: landscape)');
    const syncOrientation = () => {
      setIsLandscapeViewport(orientationQuery.matches);
      if (orientationQuery.matches) setShowLandscapePrompt(false);
    };

    syncOrientation();
    orientationQuery.addEventListener('change', syncOrientation);
    return () => orientationQuery.removeEventListener('change', syncOrientation);
  }, []);

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement));
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  const hullPct = Math.max(
    0,
    Math.min(100, (hud.hull / Math.max(1, hud.maxHull)) * 100),
  );
  const shieldPct = Math.max(
    0,
    Math.min(100, (hud.shield / Math.max(1, hud.maxShield)) * 100),
  );
  const boostPct = Math.max(
    0,
    Math.min(100, (hud.boost / Math.max(1, hud.maxBoost)) * 100),
  );
  const bossPct = hud.bossActive
    ? Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))
    : 0;

  const save = hud.saveData;
  const unclaimedCount = getUnclaimedRewardsCount(save);
  const recommendedMissionId = getRecommendedNextMissionId(save);
  const activeMission =
    MISSION_CATALOG.find((m) => m.id === localMissionId) ||
    MISSION_CATALOG.find((m) => m.id === hud.missionId) ||
    MISSION_CATALOG.find((m) => m.id === recommendedMissionId) ||
    MISSION_CATALOG[1];
  const activeShip =
    SHIP_CATALOG.find((s) => s.id === save.selectedShip) || SHIP_CATALOG[0];
  const equippedPrimary =
    WEAPON_CATALOG.find((w) => w.id === save.equippedPrimaryWeapon) ||
    WEAPON_CATALOG[0];
  const equippedSecondary =
    WEAPON_CATALOG.find((w) => w.id === save.equippedSecondaryWeapon) ||
    WEAPON_CATALOG[3];
  const fleetPower = calculateFleetPower(save);
  const nextLevelXp = getXpForNextLevel(save.pilotLevel);
  const xpPct = Math.min(
    100,
    Math.round((save.pilotXp / Math.max(1, nextLevelXp)) * 100),
  );

  const effectiveModal: HubModalType =
    activeModal !== 'none'
      ? activeModal
      : hud.mode === 'market'
        ? 'market'
        : hud.mode === 'hangar'
          ? 'hangar'
          : hud.mode === 'upgrades'
            ? 'upgrades'
            : hud.mode === 'campaign_map' || hud.mode === 'briefing'
              ? 'missions'
              : hud.mode === 'rewards'
                ? 'objectives'
                : hud.mode === 'profile'
                  ? 'profile'
                  : hud.mode === 'settings'
                    ? 'settings'
                    : 'none';

  const openHubSection = (modal: HubModalType, section: 'daily' | 'milestones' = 'daily') => {
    if (modal === 'objectives') setObjectivesSection(section);
    if (modal !== 'none' && modal !== effectiveModal) {
      soundEngine.playMenuSwitch(modal);
    }
    if (modal === 'hangar') {
      setHangarPreviewShipId(save.selectedShip);
      onPreviewShip(save.selectedShip, save.equippedCosmetic);
    }
    setActiveModal(modal);
    if (hud.mode !== 'playing' && hud.mode !== 'paused') {
      const modeMap: Record<HubModalType, GameStateMode> = {
        none: 'title',
        hangar: 'hangar',
        upgrades: 'upgrades',
        market: 'market',
        missions: 'campaign_map',
        objectives: 'rewards',
        profile: 'profile',
        settings: 'settings',
      };
      onSetMode(modeMap[modal]);
    }
  };

  const stepHangarShip = (delta: number) => {
    const idx = Math.max(
      0,
      SHIP_CATALOG.findIndex((s) => s.id === hangarPreviewShipId),
    );
    const nextIdx = (idx + delta + SHIP_CATALOG.length) % SHIP_CATALOG.length;
    const nextShip = SHIP_CATALOG[nextIdx];
    setHangarPreviewShipId(nextShip.id);
    onPreviewShip(nextShip.id, save.equippedCosmetic);
  };

  const selectHangarPreviewShip = (shipId: ShipClassId) => {
    setHangarPreviewShipId(shipId);
    onPreviewShip(shipId, save.equippedCosmetic);
  };

  const closeModal = () => {
    if (
      effectiveModal !== 'none' ||
      hud.mode === 'market' ||
      hud.mode === 'hangar' ||
      hud.mode === 'upgrades' ||
      hud.mode === 'campaign_map' ||
      hud.mode === 'briefing' ||
      hud.mode === 'rewards' ||
      hud.mode === 'profile' ||
      hud.mode === 'settings'
    ) {
      soundEngine.playMenuClose();
    }
    setActiveModal('none');
    onPreviewShip(save.selectedShip, save.equippedCosmetic);
    if (
      hud.mode === 'market' ||
      hud.mode === 'hangar' ||
      hud.mode === 'upgrades' ||
      hud.mode === 'campaign_map' ||
      hud.mode === 'briefing' ||
      hud.mode === 'rewards' ||
      hud.mode === 'profile' ||
      hud.mode === 'settings'
    ) {
      onSetMode('title');
    }
  };

  const enterLandscapeFullscreen = () => {
    setFullscreenMessage('');
    const root = document.documentElement;

    if (!document.fullscreenElement) {
      if (typeof root.requestFullscreen !== 'function') {
        setFullscreenMessage('Fullscreen is unavailable here. Rotate your device manually.');
        return;
      }

      void root
        .requestFullscreen({ navigationUI: 'hide' })
        .then(() => {
          const orientation = window.screen.orientation as ScreenOrientation & {
            lock?: (orientation: string) => Promise<void>;
          };
          if (typeof orientation?.lock !== 'function') {
            setFullscreenMessage('Fullscreen is active. Rotate your device manually if needed.');
            return;
          }
          return orientation.lock('landscape').catch(() => {
            setFullscreenMessage('Fullscreen is active. Rotate your device manually if needed.');
          });
        })
        .catch(() => {
          setFullscreenMessage('Fullscreen is unavailable here. Rotate your device manually.');
        });
      return;
    }

    const orientation = window.screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    if (typeof orientation?.lock === 'function') {
      void orientation.lock('landscape').catch(() => {
        setFullscreenMessage('Rotate your device manually if it stays in portrait.');
      });
    }
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      enterLandscapeFullscreen();
      return;
    }

    void document.exitFullscreen().then(() => {
      window.screen.orientation?.unlock?.();
    });
  };

  const requestMissionStart = (missionId: string) => {
    if (!isLandscapeViewport) {
      setShowLandscapePrompt(true);
      return;
    }
    enterLandscapeFullscreen();
    onStartMission(missionId);
  };

  const handleLaunchWithTransition = (missionId: string) => {
    if (!isLandscapeViewport) {
      setShowLandscapePrompt(true);
      return;
    }
    enterLandscapeFullscreen();
    const targetMission =
      MISSION_CATALOG.find((m) => m.id === missionId) || activeMission;
    closeModal();
    if (save.settings.reducedMotion) {
      onStartMission(missionId);
      return;
    }
    window.dispatchEvent(
      new CustomEvent('pelagic-hangar-camera', {
        detail: { action: 'testThrusters' },
      }),
    );
    setLaunchingMission(targetMission);
    window.setTimeout(() => {
      setLaunchingMission(null);
      onStartMission(missionId);
    }, 340);
  };

  const handleToggleAutoFire = () => {
    onUpdateSettings({ autoFire: !save.settings.autoFire });
  };

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-20 flex flex-col justify-between select-none overflow-hidden ${
        save.settings.reducedMotion ? 'reduced-motion' : ''
      }`}
    >
      {/* Mission Launch Undocking Flash */}
      {launchingMission && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm animate-panel-fade px-4">
          <div className="w-full max-w-sm rounded-3xl bg-slate-950/90 ring-1 ring-cyan-400/50 px-6 py-5 text-center shadow-[0_0_60px_rgba(34,211,238,0.35)]">
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-cyan-300">
              Hydro-Thrusters Ignited
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-white">
              {launchingMission.title}
            </div>
            <div className="mt-1 text-xs text-slate-300">
              {STAGE_CONFIGS[launchingMission.stageId].title} · {activeShip.name}
            </div>
          </div>
        </div>
      )}

      {showLandscapePrompt && (
        <div
          className="pointer-events-auto fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 px-6 py-8 backdrop-blur-xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="landscape-flight-title"
        >
          <div className="w-full max-w-sm rounded-3xl border border-cyan-300/25 bg-slate-950/90 p-7 text-center shadow-[0_0_80px_rgba(6,182,212,0.16)]">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/30 bg-cyan-400/10 text-cyan-200">
              <RotateCw aria-hidden="true" className="h-8 w-8" />
            </div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-300">
              Landscape flight required
            </p>
            <h2 id="landscape-flight-title" className="mt-3 font-display text-2xl font-bold text-white">
              Turn your device sideways
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              The combat cockpit is designed for a wide screen. Enter fullscreen to try locking landscape, or rotate your device manually.
            </p>
            {fullscreenMessage && (
              <p role="status" className="mt-3 text-xs leading-relaxed text-amber-200">
                {fullscreenMessage}
              </p>
            )}
            <button
              type="button"
              onClick={enterLandscapeFullscreen}
              className="mt-5 min-h-12 w-full rounded-xl bg-cyan-400 px-5 py-3 font-display text-sm font-bold text-slate-950 transition hover:bg-cyan-300 active:scale-[0.98]"
            >
              Enter Fullscreen &amp; Rotate
            </button>
            <button
              type="button"
              onClick={() => setShowLandscapePrompt(false)}
              className="mt-6 min-h-12 w-full rounded-xl bg-cyan-400 px-5 py-3 font-display text-sm font-bold text-slate-950 transition hover:bg-cyan-300 active:scale-[0.98]"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Dynamic Abyssal Depth & Overpressure Edge Vignette */}
      <div
        className="pointer-events-none fixed inset-0 transition-opacity duration-500"
        style={{
          background:
            hud.mode === 'playing' && hud.inDeepPressureZone
              ? `radial-gradient(circle at center, transparent 48%, rgba(244, 63, 94, ${
                  0.14 + (hud.hullStress / 100) * 0.24
                }) 86%, rgba(2, 6, 23, 0.9) 100%)`
              : hud.mode === 'playing'
                ? `radial-gradient(circle at center, transparent 58%, ${hud.ambientColorHex}10 85%, rgba(2, 6, 23, 0.65) 100%)`
                : `radial-gradient(circle at 50% 42%, transparent 42%, rgba(2, 6, 23, 0.78) 100%)`,
        }}
      />

      {/* =====================================================================
       * 1. MOBILE GAME IN-FLIGHT VISOR COMBAT HUD (mode === 'playing')
       * ==================================================================== */}
      {hud.mode === 'playing' && (
        <>
          {/* Projected 3D Screen Lock Brackets */}
          {lockTargets.map((target) => {
            if (!target.visible) return null;
            return (
              <div
                key={target.id}
                style={{
                  left: `${target.x}px`,
                  top: `${target.y}px`,
                }}
                className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2"
              >
                <div
                  className={`relative h-9 w-9 transition-transform duration-75 ${
                    target.locked
                      ? 'scale-110'
                      : target.isWeakPointScanned || target.isHazardScanned
                        ? 'scale-105'
                        : ''
                  }`}
                >
                  <span
                    className={`absolute top-0 left-0 h-2.5 w-2.5 border-t-2 border-l-2 ${
                      target.locked
                        ? 'border-amber-400'
                        : target.isWeakPointScanned || target.isHazardScanned
                          ? 'border-emerald-400'
                          : target.isTelegraphing
                            ? 'border-rose-400'
                            : 'border-cyan-400/60'
                    }`}
                  />
                  <span
                    className={`absolute top-0 right-0 h-2.5 w-2.5 border-t-2 border-r-2 ${
                      target.locked
                        ? 'border-amber-400'
                        : target.isWeakPointScanned || target.isHazardScanned
                          ? 'border-emerald-400'
                          : target.isTelegraphing
                            ? 'border-rose-400'
                            : 'border-cyan-400/60'
                    }`}
                  />
                  <span
                    className={`absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 ${
                      target.locked
                        ? 'border-amber-400'
                        : target.isWeakPointScanned || target.isHazardScanned
                          ? 'border-emerald-400'
                          : target.isTelegraphing
                            ? 'border-rose-400'
                            : 'border-cyan-400/60'
                    }`}
                  />
                  <span
                    className={`absolute bottom-0 right-0 h-2.5 w-2.5 border-b-2 border-r-2 ${
                      target.locked
                        ? 'border-amber-400'
                        : target.isWeakPointScanned || target.isHazardScanned
                          ? 'border-emerald-400'
                          : target.isTelegraphing
                            ? 'border-rose-400'
                            : 'border-cyan-400/60'
                    }`}
                  />
                  <div className="-top-4 left-1/2 -translate-x-1/2 absolute whitespace-nowrap text-[10px] font-medium tracking-wide text-cyan-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                    {target.label} · {Math.round(target.hpRatio * 100)}%
                  </div>
                </div>
              </div>
            );
          })}

          {/* Precision Aiming Reticle & Hit Confirmation Ticks */}
          <div
            className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${reticlePos.x}px`,
              top: `${reticlePos.y}px`,
            }}
          >
            <div className="relative flex items-center justify-center">
              {/* Outer Dynamic Reticle Ring */}
              <div
                className={`h-11 w-11 rounded-full border transition-all duration-75 ${
                  hud.reticleState === 'locked_weakpoint'
                    ? 'border-fuchsia-400/95 scale-90 shadow-[0_0_12px_rgba(232,121,249,0.55)]'
                    : hud.reticleState === 'locked_enemy'
                      ? 'border-rose-400/95 scale-95 shadow-[0_0_10px_rgba(251,113,133,0.5)]'
                      : hud.reticleState === 'target_aligned'
                        ? 'border-amber-300/95 scale-95 shadow-[0_0_10px_rgba(252,211,77,0.45)]'
                        : hud.reticleState === 'target_lost'
                          ? 'border-dashed border-amber-500/80 scale-110 opacity-75'
                          : hud.sonarActive
                            ? 'border-emerald-400/90 scale-105'
                            : 'border-cyan-400/75'
                }`}
              />

              {/* Crosshair Cardinal Ticks */}
              <div
                className={`absolute -top-2 h-2 w-0.5 ${
                  hud.reticleState === 'locked_weakpoint'
                    ? 'bg-fuchsia-300'
                    : hud.reticleState === 'locked_enemy'
                      ? 'bg-rose-400'
                      : hud.reticleState === 'target_aligned'
                        ? 'bg-amber-300'
                        : 'bg-cyan-300/80'
                }`}
              />
              <div
                className={`absolute -bottom-2 h-2 w-0.5 ${
                  hud.reticleState === 'locked_weakpoint'
                    ? 'bg-fuchsia-300'
                    : hud.reticleState === 'locked_enemy'
                      ? 'bg-rose-400'
                      : hud.reticleState === 'target_aligned'
                        ? 'bg-amber-300'
                        : 'bg-cyan-300/80'
                }`}
              />
              <div
                className={`absolute -left-2 h-0.5 w-2 ${
                  hud.reticleState === 'locked_weakpoint'
                    ? 'bg-fuchsia-300'
                    : hud.reticleState === 'locked_enemy'
                      ? 'bg-rose-400'
                      : hud.reticleState === 'target_aligned'
                        ? 'bg-amber-300'
                        : 'bg-cyan-300/80'
                }`}
              />
              <div
                className={`absolute -right-2 h-0.5 w-2 ${
                  hud.reticleState === 'locked_weakpoint'
                    ? 'bg-fuchsia-300'
                    : hud.reticleState === 'locked_enemy'
                      ? 'bg-rose-400'
                      : hud.reticleState === 'target_aligned'
                        ? 'bg-amber-300'
                        : 'bg-cyan-300/80'
                }`}
              />

              {/* Non-occluding Diagonal Hit Confirmation Ticks */}
              {hud.hitConfirmType !== 'none' && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div
                    className={`h-8 w-8 rotate-45 border-2 transition-transform duration-75 ${
                      hud.hitConfirmType === 'kill'
                        ? 'border-rose-500 scale-125 shadow-[0_0_12px_rgba(244,63,94,0.8)]'
                        : hud.hitConfirmType === 'appendage_sever'
                          ? 'border-fuchsia-400 scale-125 shadow-[0_0_12px_rgba(232,121,249,0.85)]'
                          : hud.hitConfirmType === 'crit'
                            ? 'border-amber-300 scale-110 shadow-[0_0_10px_rgba(252,211,77,0.75)]'
                            : hud.hitConfirmType === 'armor'
                              ? 'border-slate-300/90 scale-95'
                              : 'border-cyan-200 scale-100'
                    }`}
                  />
                </div>
              )}

              {/* Authoritative Center Convergence Dot */}
              <div
                className={`absolute h-1.5 w-1.5 rounded-full ${
                  hud.reticleState === 'locked_weakpoint'
                    ? 'bg-fuchsia-300'
                    : hud.reticleState === 'locked_enemy'
                      ? 'bg-rose-400'
                      : hud.reticleState === 'target_aligned'
                        ? 'bg-amber-300'
                        : 'bg-cyan-300'
                }`}
              />

              {/* Target Lock / Hit Status Micro Readout */}
              {(hud.activeAimTargetLabel ||
                hud.reticleState === 'target_lost' ||
                hud.hitConfirmType === 'armor' ||
                hud.hitConfirmType === 'crit' ||
                hud.hitConfirmType === 'kill' ||
                hud.hitConfirmType === 'appendage_sever') && (
                <div className="absolute top-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded bg-slate-950/75 text-cyan-100 drop-shadow">
                  {hud.hitConfirmType === 'appendage_sever'
                    ? 'APPENDAGE SEVERED'
                    : hud.hitConfirmType === 'kill'
                      ? 'TARGET ELIMINATED'
                      : hud.hitConfirmType === 'crit'
                        ? 'WEAKPOINT CRIT'
                        : hud.hitConfirmType === 'armor'
                          ? 'ARMOR DEFLECT'
                          : hud.reticleState === 'target_lost'
                            ? 'LOCK LOST'
                            : hud.activeAimTargetLabel}
                </div>
              )}
            </div>
          </div>

          {/* Mobile Top Visor Header */}
          <header className="relative z-10 flex flex-col gap-2 bg-gradient-to-b from-slate-950/90 via-slate-950/45 to-transparent px-3 sm:px-5 pt-2.5 pb-4 pt-safe px-safe">
            <div className="flex items-start justify-between gap-2 sm:gap-4">
              {/* Left: Mission, Phase, Wave, Hostiles & Objective */}
              <div className="space-y-0.5 min-w-0 max-w-[58%] sm:max-w-lg">
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs text-cyan-300 font-medium">
                  <span className="font-display text-xs sm:text-sm font-semibold text-white tracking-tight truncate">
                    {hud.missionTitle}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums text-cyan-200 font-semibold shrink-0">
                    Phase {hud.missionPhase}/{hud.missionTotalPhases}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums text-slate-200 shrink-0">
                    Wave {hud.currentWaveIndex}/{hud.totalWavesCount}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums text-rose-300 font-semibold shrink-0">
                    Hostiles: {hud.remainingMissionEnemies}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums text-slate-300 shrink-0">
                    {Math.floor(hud.stageElapsedSeconds / 60)}:
                    {String(hud.stageElapsedSeconds % 60).padStart(2, '0')}
                  </span>
                  {save.settings.aimDebugEnabled && (
                    <button
                      onClick={() =>
                        onUpdateSettings({
                          aimDebugEnabled: !save.settings.aimDebugEnabled,
                        })
                      }
                      className="pointer-events-auto ml-1 rounded bg-emerald-500/25 px-1.5 py-0.2 text-[9px] font-bold uppercase text-emerald-300 ring-1 ring-emerald-400/50 cursor-pointer"
                    >
                      3D AIM DEBUG ON
                    </button>
                  )}
                </div>
                <div className="text-[11px] sm:text-xs text-slate-200 font-medium drop-shadow truncate">
                  <span className="text-cyan-300/90 font-semibold mr-1.5">
                    [{hud.missionPhaseLabel}]
                  </span>
                  {hud.flightSchoolStepText || hud.primaryObjectiveText}
                  {hud.objectiveProgressTarget > 1 && (
                    <span className="ml-1 text-cyan-300 font-semibold tabular-nums">
                      ({hud.objectiveProgressCurrent}/{hud.objectiveProgressTarget})
                    </span>
                  )}
                </div>
                {hud.objectiveType === 'protect_beacon' && (
                  <div className="text-[11px] text-amber-300 tabular-nums">
                    Beacon: {hud.beaconIntegrityPct}%
                  </div>
                )}
              </div>

              {/* Right: Score, Multiplier & Mobile Controls */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                <div className="text-right tabular-nums mr-0.5">
                  <div className="font-display text-sm sm:text-lg font-bold text-white leading-none">
                    {hud.score.toLocaleString()}
                  </div>
                  <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] sm:text-[11px] text-slate-300">
                    <span className="text-emerald-400 font-semibold">
                      {hud.multiplier.toFixed(1)}x
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-300">
                      {hud.salvageCredits.toLocaleString()} CR
                    </span>
                  </div>
                </div>

                {!save.settings.touchControlsEnabled && (
                  <button
                    onClick={onTriggerShipAbility}
                    aria-label={`Activate ${hud.activeAbilityName}`}
                    className={`pointer-events-auto min-h-[40px] flex items-center gap-1.5 rounded-full px-3 text-xs font-bold transition cursor-pointer tabular-nums ${
                      hud.activeAbilityActive
                        ? 'bg-fuchsia-500/35 text-white ring-1 ring-fuchsia-300'
                        : hud.activeAbilityCooldown > 0
                          ? 'bg-slate-900/80 text-slate-400 ring-1 ring-white/10'
                          : 'bg-fuchsia-500/20 text-fuchsia-200 ring-1 ring-fuchsia-400/55 hover:bg-fuchsia-500/30'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden md:inline max-w-[130px] truncate">
                      [R] {hud.activeAbilityName}
                    </span>
                    {(hud.activeAbilityActive ||
                      hud.activeAbilityCooldown > 0) && (
                      <span>
                        {hud.activeAbilityActive
                          ? `${hud.activeAbilityRemainingSeconds.toFixed(1)}s`
                          : `${hud.activeAbilityCooldownSeconds}s`}
                      </span>
                    )}
                  </button>
                )}

                <button
                  onClick={handleToggleAutoFire}
                  aria-label="Toggle Auto-Fire"
                  className={`pointer-events-auto min-h-[40px] min-w-[40px] flex items-center justify-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                    save.settings.autoFire
                      ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/55'
                      : 'bg-slate-900/80 text-slate-300 ring-1 ring-white/15'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">
                    {save.settings.autoFire ? 'Auto' : 'Manual'}
                  </span>
                </button>

                <button
                  onClick={onToggleCamera}
                  aria-label="Toggle Camera View"
                  className="pointer-events-auto min-h-[40px] min-w-[40px] flex items-center justify-center gap-1 rounded-full bg-slate-900/80 ring-1 ring-white/15 px-2.5 text-[11px] font-semibold text-slate-200 transition active:scale-95 cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                  <span className="hidden md:inline">
                    {cameraMode === 'chase' ? 'Chase' : 'Cockpit'}
                  </span>
                </button>

                <button
                  onClick={handleToggleFullscreen}
                  aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                  title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  className="pointer-events-auto min-h-[40px] min-w-[40px] flex items-center justify-center gap-1 rounded-full bg-slate-900/80 ring-1 ring-white/15 px-2.5 text-[11px] font-semibold text-slate-200 transition active:scale-95 cursor-pointer"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="hidden sm:inline">
                    {isFullscreen ? 'Exit' : 'Fullscreen'}
                  </span>
                </button>

                <button
                  onClick={onPauseGame}
                  aria-label="Pause Mission"
                  className="pointer-events-auto min-h-[40px] min-w-[40px] flex items-center justify-center gap-1 rounded-full bg-slate-900/88 hover:bg-slate-800/90 ring-1 ring-white/20 px-3 text-xs font-semibold text-white transition active:scale-95 cursor-pointer"
                >
                  <Pause className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">Pause</span>
                </button>
              </div>
            </div>

            {/* Compact Telemetry Strip (Hull, Shield, Boost/Stress, Ordnance) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
              <div className="rounded-xl bg-slate-950/70 px-2.5 py-1.5 ring-1 ring-white/10">
                <div className="flex items-center justify-between text-[10px] font-medium">
                  <span className="text-emerald-300 flex items-center gap-1">
                    <Shield className="h-3 w-3" /> Hull
                  </span>
                  <span className="tabular-nums text-white font-semibold">
                    {hud.hull}/{hud.maxHull}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hullPct > 50
                        ? 'bg-emerald-400'
                        : hullPct > 25
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                    }`}
                    style={{ width: `${hullPct}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-950/70 px-2.5 py-1.5 ring-1 ring-white/10">
                <div className="flex items-center justify-between text-[10px] font-medium">
                  <span className="text-cyan-300 flex items-center gap-1">
                    <Crosshair className="h-3 w-3" /> Shield
                  </span>
                  <span className="tabular-nums text-cyan-200 font-semibold">
                    {hud.shield}/{hud.maxShield}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full bg-cyan-400 transition-all duration-150"
                    style={{ width: `${shieldPct}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-950/70 px-2.5 py-1.5 ring-1 ring-white/10">
                <div className="flex items-center justify-between text-[10px] font-medium">
                  <span className="text-sky-300 flex items-center gap-1">
                    <Zap className="h-3 w-3" /> Boost
                  </span>
                  <span className="tabular-nums text-sky-200 font-semibold flex items-center gap-1">
                    <span>{Math.round(boostPct)}%</span>
                    <span className="text-amber-300 flex items-center gap-0.5">
                      <Gauge className="h-2.5 w-2.5" />
                      {hud.hullStress}%
                    </span>
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full bg-sky-400 transition-all duration-150"
                    style={{ width: `${boostPct}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-950/70 px-2.5 py-1.5 ring-1 ring-white/10 flex flex-col justify-center">
                <div className="flex items-center justify-between text-[10px] tabular-nums">
                  <span className="text-slate-300 truncate">
                    Locks:{' '}
                    <strong className="text-amber-300">
                      {hud.lockedCount}/{hud.maxLocks}
                    </strong>
                  </span>
                  <span className="text-slate-300 truncate">
                    Sonar:{' '}
                    <strong className="text-emerald-300">
                      {hud.sonarActive
                        ? `${hud.sonarRemainingSeconds.toFixed(1)}s`
                        : hud.sonarCooldown > 0
                          ? `${Math.ceil(hud.sonarCooldown * 7.5)}s`
                          : 'Ready'}
                    </strong>
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5 tabular-nums">
                  {equippedPrimary.name} · {equippedSecondary.name}
                  {hud.activeDronesCount > 0 && (
                    <span className="text-emerald-300 font-semibold">
                      {' '}
                      · {hud.activeDronesCount} Drones
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Leviathan Boss Visor Bar + Tappable Weak-Point Buttons */}
            {hud.bossActive && (
              <div className="w-full max-w-xl mx-auto pt-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-xs sm:text-base font-bold tracking-tight text-white truncate">
                    {hud.bossName}
                  </h2>
                  <div className="text-[11px] font-medium text-rose-200 tabular-nums shrink-0">
                    Phase {hud.bossPhase}/3 · {hud.bossHp.toLocaleString()} HP
                  </div>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/90">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-rose-400 transition-all duration-150"
                    style={{ width: `${bossPct}%` }}
                  />
                </div>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {hud.bossAppendages.map((part) => {
                    const pct = Math.max(
                      0,
                      Math.min(
                        100,
                        Math.round((part.hp / Math.max(1, part.maxHp)) * 100),
                      ),
                    );
                    return (
                      <button
                        key={part.id}
                        onClick={() =>
                          !part.destroyed && onFocusAppendage(part.slot)
                        }
                        disabled={part.destroyed}
                        className={`pointer-events-auto min-h-[44px] flex flex-col justify-between rounded-xl px-2 py-1.5 text-left transition cursor-pointer ${
                          part.destroyed
                            ? 'bg-slate-950/40 opacity-40'
                            : part.isSonarWeakPoint
                              ? 'bg-emerald-950/65 ring-1 ring-emerald-400/70'
                              : 'bg-slate-950/70 ring-1 ring-white/10 active:scale-95'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-medium gap-1">
                          <span className="capitalize text-slate-200 truncate">
                            {part.slot}
                          </span>
                          <span
                            className={`tabular-nums shrink-0 ${
                              part.destroyed
                                ? 'text-rose-400'
                                : part.isSonarWeakPoint
                                  ? 'text-emerald-300 font-semibold'
                                  : 'text-cyan-300'
                            }`}
                          >
                            {part.destroyed ? 'Cut' : `${pct}%`}
                          </span>
                        </div>
                        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full transition-all ${
                              part.destroyed
                                ? 'bg-rose-500'
                                : part.isSonarWeakPoint
                                  ? 'bg-emerald-400'
                                  : 'bg-cyan-400'
                            }`}
                            style={{ width: `${part.destroyed ? 0 : pct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
                {hud.bossTelegraphText && (
                  <div className="mt-1 text-center text-[11px] font-semibold text-amber-300 drop-shadow">
                    {hud.bossTelegraphText}
                  </div>
                )}
              </div>
            )}
          </header>

          {/* Center Peripheral Warnings */}
          <div className="pointer-events-none my-auto flex flex-col items-center justify-end pb-10 gap-1.5 px-4">
            {hud.pressureZoneLabel && (
              <div className="rounded-full bg-rose-950/85 ring-1 ring-rose-400/50 px-4 py-1 text-xs font-medium text-rose-200 shadow-lg">
                {hud.pressureZoneLabel}
              </div>
            )}
            {hud.hazardWarningText && !hud.bossTelegraphText && (
              <div className="rounded-full bg-amber-950/85 ring-1 ring-amber-400/50 px-4 py-1 text-xs font-medium text-amber-200 shadow-lg">
                {hud.hazardWarningText}
              </div>
            )}
          </div>
        </>
      )}

      {/* Dual-Thumb Mobile Touch Controls */}
      <TouchControlsOverlay
        hud={hud}
        settings={save.settings}
        cameraMode={cameraMode}
        onTouchMove={onTouchMove}
        onTouchFire={onTouchFireChange}
        onToggleAutoFire={handleToggleAutoFire}
        onToggleCamera={onToggleCamera}
        onTriggerBarrelRoll={onTriggerBarrelRoll}
        onTriggerTorpedoSalvo={onTriggerTorpedoSalvo}
        onTriggerTacticalSonar={onTriggerTacticalSonar}
        onTriggerShipAbility={onTriggerShipAbility}
      />

      {/* =====================================================================
       * 2. FULL-SCREEN COMMAND LOBBY, HANGAR, MISSIONS, MARKET, UPGRADES & SETTINGS
       * ==================================================================== */}
<<<<<<< HEAD
      {hud.mode === 'title' && effectiveModal === 'none' && (
        <>
          {/* Slim Mobile Game Top Status Bar */}
          <header className="pointer-events-auto relative z-30 flex items-center justify-between gap-2 bg-gradient-to-b from-slate-950/90 via-slate-950/55 to-transparent px-3 sm:px-5 py-2 pt-safe px-safe">
            {/* Left: Pilot Badge -> Opens Profile */}
=======
      {((hud.mode === 'title' && effectiveModal === 'none') ||
        (hud.mode !== 'playing' &&
          (effectiveModal === 'hangar' ||
            effectiveModal === 'missions' ||
            effectiveModal === 'market' ||
            effectiveModal === 'upgrades')) ||
        (hud.mode !== 'playing' &&
          hud.mode !== 'paused' &&
          (effectiveModal === 'settings' || effectiveModal === 'profile'))) && (() => {
        const isHangarShowcase = effectiveModal === 'hangar';
        const isMissionsView = effectiveModal === 'missions';
        const isMarketView = effectiveModal === 'market';
        const isUpgradesView = effectiveModal === 'upgrades';
        const isProfileView = effectiveModal === 'profile';
        const isSettingsView = effectiveModal === 'settings';
        const isActiveMissionUnlocked = isMissionUnlocked(activeMission.id, save);

        const missionCategoryTab: 's1' | 's2' | 's3' | 'special' =
          activeMission.category !== 'campaign'
            ? 'special'
            : activeMission.stageId === 2
              ? 's2'
              : activeMission.stageId === 3
                ? 's3'
                : 's1';

        const tabMissions =
          missionCategoryTab === 'special'
            ? MISSION_CATALOG.filter((m) => m.category !== 'campaign')
            : MISSION_CATALOG.filter(
                (m) =>
                  m.category === 'campaign' &&
                  m.stageId ===
                    (missionCategoryTab === 's2'
                      ? 2
                      : missionCategoryTab === 's3'
                        ? 3
                        : 1),
              );

        const activeIdxInTab = Math.max(
          0,
          tabMissions.findIndex((m) => m.id === activeMission.id),
        );
        const cardWindowStart =
          tabMissions.length <= 3
            ? 0
            : Math.min(Math.max(0, activeIdxInTab - 1), tabMissions.length - 3);
        const visibleMissionCards = tabMissions.slice(
          cardWindowStart,
          cardWindowStart + 3,
        );

        const orderedMissions = [
          ...MISSION_CATALOG.filter((m) => m.category === 'campaign'),
          ...MISSION_CATALOG.filter((m) => m.category !== 'campaign'),
        ];

        const stepMissionCard = (delta: number) => {
          if (orderedMissions.length === 0) return;
          const idx = Math.max(
            0,
            orderedMissions.findIndex((m) => m.id === activeMission.id),
          );
          const nextIdx =
            (idx + delta + orderedMissions.length) % orderedMissions.length;
          const nextMission = orderedMissions[nextIdx];
          setLocalMissionId(nextMission.id);
          if (nextMission.category === 'campaign') {
            onSelectStage(nextMission.stageId);
          } else {
            soundEngine.playTabSwitch(3);
          }
        };

        const getMissionCardArtwork = (m: MissionDefinition): string => {
          if (m.category !== 'campaign') {
            return '/assets/lobby/deep_threat_card.jpg';
          }
          const slot = (m.missionNumber - 1) % 3;
          if (slot === 0) return '/assets/lobby/missions/reef_corridor.jpg';
          if (slot === 1) return '/assets/lobby/missions/ancient_ruins.jpg';
          return '/assets/lobby/missions/deep_trench.jpg';
        };

        const getMissionThreatMeta = (m: MissionDefinition) => {
          if (
            m.hasBossFinale ||
            (m.category === 'campaign' && (m.missionNumber - 1) % 3 === 2)
          ) {
            return {
              label: 'Hard',
              textClass: 'text-rose-400',
              icon: Flame,
            };
          }
          if (
            m.category === 'boss_rematch' ||
            (m.category === 'campaign' && (m.missionNumber - 1) % 3 === 1)
          ) {
            return {
              label: 'Medium',
              textClass: 'text-amber-400',
              icon: Zap,
            };
          }
          return {
            label: 'Easy',
            textClass: 'text-emerald-400',
            icon: Shield,
          };
        };

        const previewShip =
          SHIP_CATALOG.find((s) => s.id === hangarPreviewShipId) || activeShip;
        const previewShipOwned = save.ownedShips.includes(previewShip.id);
        const previewShipEquipped = save.selectedShip === previewShip.id;
        const previewMissionUnlocked = isShipMissionUnlocked(
          previewShip,
          save,
        );
        const canAffordPreviewShip =
          save.salvageCredits >= previewShip.costCredits &&
          save.abyssalMaterials >= (previewShip.costMaterials || 0);
        const shipStars = Math.min(
          5,
          Math.max(1, Math.ceil((previewShip.tier || 1) / 2.4)),
        );
        const shipFirepower = Math.round(
          (equippedPrimary.damage /
            Math.max(0.08, equippedPrimary.cooldownSeconds)) *
            previewShip.cannonDamageMult *
            previewShip.fireRateMult *
            0.52 +
            (equippedSecondary.damage *
              (previewShip.secondaryDamageMult || 1)) /
              Math.max(
                1.5,
                equippedSecondary.cooldownSeconds *
                  (previewShip.torpedoCooldownMult || 1),
              ) *
              0.85,
        );
        const shieldBarPct = Math.min(
          100,
          Math.round((previewShip.baseShield / 360) * 100),
        );
        const hullBarPct = Math.min(
          100,
          Math.round((previewShip.baseHull / 380) * 100),
        );
        const firepowerBarPct = Math.min(
          100,
          Math.round((shipFirepower / 460) * 100),
        );

        return (
        <div className={`pointer-events-none relative z-20 flex h-full w-full flex-col justify-between px-3 py-2.5 sm:px-5 sm:py-3.5 pt-safe pb-safe px-safe ${isProfileView ? 'profile-hub' : ''}`}>
          {/* Top Bar: Pilot Identity Card (Left) + Resource Counters & Controls (Right) */}
          <header className="pointer-events-auto flex items-start justify-between gap-2">
            {/* Left: Hexagonal Pilot Portrait + Translucent Nameplate + Level + XP Bar */}
>>>>>>> a549c306a6a8bbf6c210b981d5960a930dfe990c
            <button
              onClick={() => openHubSection('profile')}
              aria-label={`Open pilot profile for ${save.callsign}`}
              className="group relative flex items-center text-left active:scale-95 transition cursor-pointer"
            >
              {/* Outer Glowing Cyan Hex Frame */}
              <div
                style={{
                  clipPath:
                    'polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)',
                }}
                className="relative z-10 flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center bg-gradient-to-b from-cyan-300 via-sky-400 to-cyan-500 p-[2px] shadow-[0_0_18px_rgba(34,211,238,0.55)] group-hover:brightness-110 transition"
              >
                <div
                  style={{
                    clipPath:
                      'polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)',
                  }}
                  className="h-full w-full overflow-hidden bg-slate-950"
                >
                  <img
                    src="/assets/lobby/pilot_avatar.jpg"
                    alt={save.callsign}
                    className="h-full w-full object-cover"
                    draggable={false}
                  />
                </div>
              </div>

              {/* Chamfered Translucent Nameplate Bar Extending Right */}
              <div
                style={{
                  clipPath:
                    'polygon(0 0, 100% 0, calc(100% - 16px) 100%, 0 100%)',
                }}
                className="-ml-5 border-y border-cyan-400/25 bg-gradient-to-r from-slate-950/88 via-slate-950/72 to-slate-950/30 pl-7 pr-6 py-1.5 backdrop-blur-md"
              >
                <div className="font-display text-xs sm:text-sm font-bold italic tracking-wide text-white truncate max-w-[130px] sm:max-w-[185px] drop-shadow">
                  {save.callsign}
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="font-mono text-[11px] font-extrabold text-amber-300">
                    Lv. {save.pilotLevel}
                  </span>
                  <div className="h-1.5 w-16 sm:w-20 overflow-hidden rounded-sm bg-slate-900/95 ring-1 ring-white/15">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 transition-all duration-300"
                      style={{ width: `${Math.max(10, xpPct)}%` }}
                    />
                  </div>
                  <span className="hidden md:inline font-mono text-[10px] font-semibold text-slate-200 tabular-nums">
                    {save.pilotXp.toLocaleString()} / {nextLevelXp.toLocaleString()}
                  </span>
                </div>
              </div>
            </button>

            {/* Right: Currency Pills + Fleet Power + Rewards + Mute + Settings */}
            <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
              <button
                onClick={() => openHubSection('market')}
                className="flex min-h-[36px] items-center gap-1.5 rounded-full border border-cyan-400/25 bg-slate-950/75 px-3 py-1 backdrop-blur-md hover:border-amber-300/60 active:scale-95 transition cursor-pointer tabular-nums"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-[0_0_8px_rgba(245,158,11,0.55)]">
                  <Coins className="h-3 w-3" />
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-white">
                  {hud.salvageCredits.toLocaleString()}
                </span>
                <Plus className="h-3.5 w-3.5 text-cyan-300" />
              </button>

              <button
                onClick={() => openHubSection('market')}
                className="flex min-h-[36px] items-center gap-1.5 rounded-full border border-cyan-400/25 bg-slate-950/75 px-3 py-1 backdrop-blur-md hover:border-cyan-300/60 active:scale-95 transition cursor-pointer tabular-nums"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-400/20 text-cyan-300">
                  <Gem className="h-3.5 w-3.5" />
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-white">
                  {hud.abyssalMaterials.toLocaleString()}
                </span>
                <Plus className="h-3.5 w-3.5 text-cyan-300" />
              </button>

              <button
                onClick={() => openHubSection('upgrades')}
                title="Fleet Combat Power & Upgrades"
                className="hidden sm:flex min-h-[36px] items-center gap-1.5 rounded-full border border-cyan-400/25 bg-slate-950/75 px-3 py-1 backdrop-blur-md hover:border-cyan-300/60 active:scale-95 transition cursor-pointer tabular-nums"
              >
                <Zap className="h-3.5 w-3.5 text-cyan-300" />
                <span className="font-mono text-xs sm:text-sm font-bold text-white">
                  {fleetPower}
                </span>
                <span className="text-[10px] font-semibold text-cyan-300">
                  PWR
                </span>
                <Plus className="h-3.5 w-3.5 text-cyan-300" />
              </button>

              <button
                onClick={() => openHubSection('objectives')}
                aria-label="Rewards & Objectives"
                title="Rewards & Objectives"
                className="relative hidden sm:flex h-[36px] w-[36px] items-center justify-center rounded-full border border-cyan-400/25 bg-slate-950/75 text-amber-300 backdrop-blur-md hover:border-amber-300/60 active:scale-95 transition cursor-pointer"
              >
                <Trophy className="h-4 w-4" />
                {unclaimedCount.total > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 font-mono text-[9px] font-black text-slate-950 shadow">
                    {unclaimedCount.total}
                  </span>
                )}
              </button>

              <button
                onClick={onToggleMute}
                aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
                className="flex h-[36px] w-[36px] items-center justify-center rounded-full border border-cyan-400/25 bg-slate-950/75 backdrop-blur-md hover:border-cyan-300/60 active:scale-95 transition cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-cyan-300" />
                )}
              </button>

              <button
                onClick={() =>
                  isSettingsView ? closeModal() : openHubSection('settings')
                }
                aria-label="Settings"
                className={`flex h-[36px] w-[36px] items-center justify-center rounded-full border backdrop-blur-md active:scale-95 transition cursor-pointer ${
                  isSettingsView
                    ? 'border-cyan-300 bg-cyan-500/25 text-white shadow-[0_0_14px_rgba(34,211,238,0.45)]'
                    : 'border-cyan-400/25 bg-slate-950/75 text-slate-200 hover:border-cyan-300/60'
                }`}
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Middle Row: Left Command Rail + Active Hub Center Workspace */}
          <div className="flex flex-1 min-h-0 items-stretch sm:items-start justify-between gap-3 pt-2.5 sm:pt-3">
            {/* Left Vertical Command Rail (Desktop/Tablet) */}
            <aside className="pointer-events-auto hidden sm:flex flex-col min-w-[172px] shrink-0">
              <div className="mx-1.5 flex flex-col bg-gradient-to-b from-slate-950/45 via-slate-950/28 to-transparent py-1 backdrop-blur-[3px]">
                {(
                  [
                    { id: 'hangar', label: 'Hangar', icon: Home },
                    { id: 'missions', label: 'Missions', icon: Crosshair },
                    { id: 'market', label: 'Market', icon: ShoppingCart },
                    { id: 'upgrades', label: 'Upgrades', icon: Wrench },
                    { id: 'settings', label: 'Settings', icon: Settings },
                  ] as {
                    id: HubModalType;
                    label: string;
                    icon: React.ComponentType<{ className?: string }>;
                  }[]
                ).map((item) => {
                  const Icon = item.icon;
                  const isActiveRail =
                    (item.id === 'hangar' &&
                      !isMissionsView &&
                      !isMarketView &&
                      !isUpgradesView &&
                      !isProfileView &&
                      !isSettingsView) ||
                    (item.id === 'missions' && isMissionsView) ||
                    (item.id === 'market' && isMarketView) ||
                    (item.id === 'upgrades' && isUpgradesView) ||
                    (item.id === 'settings' && isSettingsView);
                  const handleRailClick = () => {
                    if (
                      (item.id === 'hangar' && isHangarShowcase) ||
                      (item.id === 'missions' && isMissionsView) ||
                      (item.id === 'market' && isMarketView) ||
                      (item.id === 'upgrades' && isUpgradesView) ||
                      (item.id === 'settings' && isSettingsView)
                    ) {
                      closeModal();
                    } else {
                      openHubSection(item.id);
                    }
                  };

                  if (isActiveRail) {
                    return (
                      <div
                        key={item.id}
                        style={{
                          clipPath:
                            'polygon(10px 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 10px 100%, 0 50%)',
                        }}
                        className="relative z-10 -mx-1.5 my-0.5 bg-gradient-to-r from-cyan-300 via-sky-300 to-cyan-200 p-[1.5px] shadow-[0_0_22px_rgba(34,211,238,0.6)]"
                      >
                        <button
                          onClick={handleRailClick}
                          style={{
                            clipPath:
                              'polygon(10px 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 10px 100%, 0 50%)',
                          }}
                          className="flex w-full items-center gap-3 bg-gradient-to-r from-[#072a64] via-[#0c56b6] to-[#0284c7] px-5 py-2.5 text-left text-white hover:brightness-115 active:scale-[0.98] transition cursor-pointer"
                        >
                          <Icon className="h-4 w-4 shrink-0 text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.65)]" />
                          <span className="font-display text-sm font-bold tracking-wide drop-shadow">
                            {item.label}
                          </span>
                        </button>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={item.id}
                      onClick={handleRailClick}
                      className="flex items-center gap-3 px-4 py-2.5 text-left text-slate-200/95 hover:bg-cyan-400/15 hover:text-white active:scale-95 transition cursor-pointer"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-slate-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]" />
                      <span className="text-xs sm:text-sm font-medium tracking-wide drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {isMarketView ? (
              <div className="pointer-events-auto flex-1 min-h-0 self-stretch overflow-hidden">
                <AbyssalMarket
                  save={save}
                  onBuyUpgrade={onBuyOrToggleUpgrade}
                  onToggleEquipUpgrade={onBuyOrToggleUpgrade}
                  onUpgradeTier={onUpgradeModuleTier}
                  onBuyWeapon={onBuyWeapon}
                  onSelectPrimaryWeapon={(id: PrimaryWeaponId) =>
                    onSelectWeapon(id)
                  }
                  onSelectSecondaryWeapon={(id: SecondaryWeaponId) =>
                    onSelectWeapon(id)
                  }
                  onUnlockShip={onBuyShip}
                  onSelectShip={onSelectShip}
                  onUnlockCosmetic={onSelectCosmetic}
                  onSelectCosmetic={onSelectCosmetic}
                  onPreviewShip={onPreviewShip}
                  onRefundAllUpgrades={onRefundAllUpgrades}
                  onClaimSupplyGrant={onClaimSupplyGrant}
                  onExchangeCreditsForCore={onExchangeCreditsForCore}
                  onClose={closeModal}
                />
              </div>
            ) : isUpgradesView ? (
              <div className="pointer-events-auto flex-1 min-h-0 self-stretch overflow-hidden">
                <HangarView
                  save={save}
                  onSelectShip={onSelectShip}
                  onUnlockShip={onBuyShip}
                  onSelectPrimaryWeapon={(id: PrimaryWeaponId) =>
                    onSelectWeapon(id)
                  }
                  onSelectSecondaryWeapon={(id: SecondaryWeaponId) =>
                    onSelectWeapon(id)
                  }
                  onToggleUpgrade={onBuyOrToggleUpgrade}
                  onUpgradeTier={onUpgradeModuleTier}
                  onSelectCosmetic={onSelectCosmetic}
                  onUnlockCosmetic={onSelectCosmetic}
                  onPreviewShip={onPreviewShip}
                  onOpenMarket={() => openHubSection('market')}
                  onClose={closeModal}
                />
              </div>
            ) : isProfileView ? (
              <div className="pointer-events-auto flex-1 min-h-0 self-stretch overflow-hidden">
                <PilotProfileModal
                  save={save}
                  onUpdateCallsign={onUpdateCallsign}
                  onUpdateSettings={onUpdateSettings}
                  onOpenShips={() => openHubSection('hangar')}
                  onOpenObjectives={() => openHubSection('objectives', 'milestones')}
                />
              </div>
            ) : isSettingsView ? (
              <div className="pointer-events-auto flex-1 min-h-0 self-stretch overflow-hidden">
                <SettingsModal
                  settings={save.settings}
                  onUpdateSettings={onUpdateSettings}
                  onResetSave={() => {
                    onResetSaveData();
                    closeModal();
                  }}
                  onClose={closeModal}
                />
              </div>
            ) : isMissionsView ? (
              /* Center Select Mission Carousel View */
              <div className="pointer-events-auto flex flex-1 min-h-0 flex-col items-center justify-start sm:justify-center overflow-y-auto sm:overflow-visible px-1 sm:px-4">
                {/* Header: Select Mission flanked by glowing cyan accent lines */}
                <div className="flex w-full max-w-2xl items-center justify-center gap-3">
                  <div className="h-[1.5px] flex-1 max-w-[110px] bg-gradient-to-r from-transparent via-cyan-400/75 to-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.6)]" />
                  <h1 className="font-display text-lg sm:text-2xl md:text-[26px] font-bold tracking-wide text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] whitespace-nowrap">
                    Select Mission
                  </h1>
                  <div className="h-[1.5px] flex-1 max-w-[110px] bg-gradient-to-l from-transparent via-cyan-400/75 to-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.6)]" />
                </div>
                <div className="mt-0.5 mb-2 flex items-center justify-center">
                  <span className="h-1.5 w-1.5 rotate-45 bg-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.95)]" />
                </div>

                {/* Compact Sector / Mode Selector Pills + Mobile Carousel Arrows */}
                <div className="mb-2.5 sm:mb-3.5 flex flex-wrap items-center justify-center gap-2">
                  <button
                    onClick={() => stepMissionCard(-1)}
                    aria-label="Previous mission"
                    className="flex sm:hidden h-8 w-8 items-center justify-center rounded-full border border-cyan-300/35 bg-slate-950/65 text-cyan-300 active:scale-95 transition cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="flex flex-wrap items-center justify-center gap-1 rounded-full border border-cyan-400/25 bg-slate-950/65 p-1 backdrop-blur-md">
                    {(
                      [
                        { id: 's1', label: 'Sector 1', stageId: 1 as StageId },
                        { id: 's2', label: 'Sector 2', stageId: 2 as StageId },
                        { id: 's3', label: 'Sector 3', stageId: 3 as StageId },
                        { id: 'special', label: 'Special', stageId: null },
                      ] as const
                    ).map((tabItem) => {
                      const isTabActive = missionCategoryTab === tabItem.id;
                      return (
                        <button
                          key={tabItem.id}
                          onClick={() => {
                            if (tabItem.stageId !== null) {
                              onSelectStage(tabItem.stageId);
                              const firstInSector = MISSION_CATALOG.find(
                                (m) =>
                                  m.category === 'campaign' &&
                                  m.stageId === tabItem.stageId,
                              );
                              if (firstInSector) {
                                setLocalMissionId(firstInSector.id);
                              }
                            } else {
                              soundEngine.playTabSwitch(3);
                              const firstSpecial = MISSION_CATALOG.find(
                                (m) => m.category !== 'campaign',
                              );
                              if (firstSpecial) {
                                setLocalMissionId(firstSpecial.id);
                              }
                            }
                          }}
                          className={`rounded-full px-3 py-1 text-[11px] font-bold tracking-wide transition cursor-pointer whitespace-nowrap ${
                            isTabActive
                              ? 'bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 shadow-[0_0_14px_rgba(34,211,238,0.55)]'
                              : 'text-slate-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          {tabItem.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => stepMissionCard(1)}
                    aria-label="Next mission"
                    className="flex sm:hidden h-8 w-8 items-center justify-center rounded-full border border-cyan-300/35 bg-slate-950/65 text-cyan-300 active:scale-95 transition cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Carousel Arrows + 3-Card Portrait Row */}
                <div className="flex w-full max-w-4xl items-center justify-center gap-2 sm:gap-4 pb-1">
                  <button
                    onClick={() => stepMissionCard(-1)}
                    aria-label="Previous mission"
                    className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cyan-300/35 bg-slate-950/60 text-cyan-300 backdrop-blur-md hover:border-cyan-300 hover:text-white hover:shadow-[0_0_16px_rgba(34,211,238,0.45)] active:scale-95 transition cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  <div className="grid flex-1 grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
                    {visibleMissionCards.map((m) => {
                      const isSelected = m.id === activeMission.id;
                      const unlocked = isMissionUnlocked(m.id, save);
                      const record = save.missionRecords[m.id];
                      const threat = getMissionThreatMeta(m);
                      const ThreatIcon = threat.icon;
                      const artwork = getMissionCardArtwork(m);

                      return (
                        <button
                          key={m.id}
                          onClick={() => {
                            setLocalMissionId(m.id);
                            if (m.category === 'campaign') {
                              onSelectStage(m.stageId);
                            } else {
                              soundEngine.playTabSwitch(m.missionNumber);
                            }
                          }}
                          className={`group relative flex h-[156px] sm:h-[268px] md:h-[304px] lg:h-[330px] w-full flex-col justify-end overflow-hidden rounded-xl text-left transition-all duration-200 cursor-pointer ${
                            isSelected
                              ? 'border-2 border-cyan-300 shadow-[0_0_28px_rgba(34,211,238,0.65)] sm:scale-[1.02]'
                              : 'border border-cyan-400/35 hover:border-cyan-300/75 opacity-90 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={artwork}
                            alt={m.title}
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            draggable={false}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/35 to-slate-950/15" />

                          {isSelected && (
                            <div className="pointer-events-none absolute top-0 inset-x-6 h-[2px] bg-gradient-to-r from-transparent via-cyan-200 to-transparent shadow-[0_0_14px_rgba(34,211,238,0.95)]" />
                          )}

                          {record?.bestRank && (
                            <div className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-md border border-amber-400/50 bg-slate-950/80 px-2 py-0.5 font-mono text-[10px] font-black text-amber-300 backdrop-blur-sm">
                              <Check className="h-3 w-3 text-emerald-300" />
                              <span>{record.bestRank}</span>
                            </div>
                          )}

                          {!unlocked && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/60 backdrop-blur-[1.5px]">
                              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-400/40 bg-slate-900/90 text-slate-300 shadow-lg">
                                <Lock className="h-4 w-4" />
                              </div>
                              <span className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                                Locked
                              </span>
                            </div>
                          )}

                          <div className="relative flex flex-col items-start p-3 sm:p-3.5">
                            <div className="font-display text-base sm:text-lg font-extrabold leading-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                              Mission {m.missionNumber}
                            </div>
                            <div className="mt-0.5 text-xs sm:text-[13px] font-medium text-slate-200/95 line-clamp-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                              {m.title}
                            </div>
                            <div
                              className={`mt-2 inline-flex items-center gap-1.5 text-xs font-bold drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] ${threat.textClass}`}
                            >
                              <ThreatIcon className="h-3.5 w-3.5 shrink-0" />
                              <span>{threat.label}</span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => stepMissionCard(1)}
                    aria-label="Next mission"
                    className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cyan-300/35 bg-slate-950/60 text-cyan-300 backdrop-blur-md hover:border-cyan-300 hover:text-white hover:shadow-[0_0_16px_rgba(34,211,238,0.45)] active:scale-95 transition cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Center Spacer + Ship Cycle Arrows when inside Hangar Showcase */}
                <div className="relative flex flex-1 items-center justify-between self-stretch px-1 sm:px-6">
                  {isHangarShowcase && (
                    <>
                      <button
                        onClick={() => stepHangarShip(-1)}
                        aria-label="Previous spacecraft"
                        className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-cyan-300/45 bg-slate-950/65 text-cyan-200 backdrop-blur-md shadow-[0_0_18px_rgba(6,182,212,0.3)] hover:border-cyan-300 hover:text-white active:scale-95 transition cursor-pointer"
                      >
                        <ChevronLeft className="h-6 w-6" />
                      </button>
                      <button
                        onClick={() => stepHangarShip(1)}
                        aria-label="Next spacecraft"
                        className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-cyan-300/45 bg-slate-950/65 text-cyan-200 backdrop-blur-md shadow-[0_0_18px_rgba(6,182,212,0.3)] hover:border-cyan-300 hover:text-white active:scale-95 transition cursor-pointer"
                      >
                        <ChevronRight className="h-6 w-6" />
                      </button>
                    </>
                  )}
                </div>

                {/* Right Panel: Featured Threat Card (Lobby) OR Ship Stats Card (Hangar Showcase) */}
                {!isHangarShowcase ? (
                  <div className="pointer-events-auto hidden sm:flex flex-col items-end gap-1.5">
                    <div className="w-[216px] md:w-[238px] overflow-hidden rounded-xl border border-cyan-300/45 bg-slate-950/80 backdrop-blur-md shadow-[0_14px_40px_rgba(2,12,28,0.75)]">
                      {/* Sector quick tabs */}
                      <div className="flex items-center gap-1 border-b border-white/10 bg-slate-950/85 px-1.5 py-1">
                        {([1, 2, 3] as StageId[]).map((stId) => {
                          const selected = selectedStage === stId;
                          return (
                            <button
                              key={stId}
                              onClick={() => {
                                onSelectStage(stId);
                                const m = MISSION_CATALOG.find(
                                  (item) =>
                                    item.category === 'campaign' &&
                                    item.stageId === stId,
                                );
                                if (m) setLocalMissionId(m.id);
                              }}
                              className={`flex-1 rounded-md py-0.5 text-[10px] font-bold transition cursor-pointer ${
                                selected
                                  ? 'bg-cyan-400 text-slate-950'
                                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
                              }`}
                            >
                              Sector {stId}
                            </button>
                          );
                        })}
                      </div>

                      {/* Artwork-matched Deep Threat Mission Card */}
                      <button
                        onClick={() => openHubSection('missions')}
                        className="group relative block h-[112px] w-full overflow-hidden text-left cursor-pointer"
                      >
                        <img
                          src="/assets/lobby/deep_threat_card.jpg"
                          alt={activeMission.title}
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          draggable={false}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/35 to-transparent" />
                        <div className="relative flex h-full items-end justify-between gap-2 p-2.5">
                          <div className="min-w-0">
                            <div className="font-display text-base font-bold leading-tight text-white truncate drop-shadow">
                              {activeMission.title}
                            </div>
                            <div className="text-[11px] font-semibold text-amber-300 truncate">
                              Mission {activeMission.missionNumber} ·{' '}
                              {STAGE_CONFIGS[activeMission.stageId].title}
                            </div>
                          </div>
                          <ChevronsRight className="h-5 w-5 shrink-0 text-amber-300 transition-transform group-hover:translate-x-0.5" />
                        </div>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Hangar Ship Stats Glass Card (matching reference screenshot) */
                  <div className="pointer-events-auto hidden sm:flex flex-col items-end self-center">
                    <div className="w-[238px] md:w-[264px] rounded-2xl border border-cyan-300/50 bg-slate-950/65 p-4 backdrop-blur-md shadow-[0_0_32px_rgba(6,182,212,0.28)]">
                      <div className="text-center">
                        <h2 className="font-display text-lg md:text-xl font-bold tracking-wide text-white drop-shadow">
                          {previewShip.name}
                        </h2>
                        <div className="mt-1 flex items-center justify-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-amber-300">
                            Lv. {previewShip.tier || 1}
                          </span>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((starIdx) => (
                              <Star
                                key={starIdx}
                                className={`h-3.5 w-3.5 ${
                                  starIdx <= shipStars
                                    ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]'
                                    : 'text-slate-500'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <div className="mt-1 text-[10px] font-medium text-cyan-200/80">
                          {previewShip.classLabel} · {previewShip.rarity}
                        </div>
                      </div>

                      {/* Glowing Cyan Stat Bars: Shield / Hull / Firepower */}
                      <div className="mt-4 space-y-3">
                        <div>
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                            <span>Shield</span>
                            <span className="font-mono text-[11px] text-cyan-300 tabular-nums">
                              {previewShip.baseShield}
                            </span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-cyan-400/20">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-sky-300 shadow-[0_0_10px_rgba(34,211,238,0.75)] transition-all duration-300"
                              style={{ width: `${shieldBarPct}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                            <span>Hull</span>
                            <span className="font-mono text-[11px] text-cyan-300 tabular-nums">
                              {previewShip.baseHull}
                            </span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-cyan-400/20">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-sky-300 shadow-[0_0_10px_rgba(34,211,238,0.75)] transition-all duration-300"
                              style={{ width: `${hullBarPct}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                            <span>Firepower</span>
                            <span className="font-mono text-[11px] text-cyan-300 tabular-nums">
                              {shipFirepower}
                            </span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-cyan-400/20">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-sky-300 shadow-[0_0_10px_rgba(34,211,238,0.75)] transition-all duration-300"
                              style={{ width: `${firepowerBarPct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Quick Jump to Weapons/Modules Workshop */}
                      <div className="mt-4 border-t border-white/10 pt-2.5 flex items-center justify-between text-[11px]">
                        <span className="text-slate-300 truncate pr-2">
                          {previewShipOwned
                            ? previewShipEquipped
                              ? 'Active Flagship'
                              : 'Ready to Deploy'
                            : previewShip.unlockRequirementText}
                        </span>
                        <button
                          onClick={() => openHubSection('upgrades')}
                          className="shrink-0 font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                        >
                          Upgrades →
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Bottom Bar */}
          <footer className="flex flex-col gap-2 pt-2">
            {/* Mobile-only Bar (< 640px) */}
            <div className="pointer-events-auto sm:hidden flex flex-col gap-2">
              {isMarketView || isUpgradesView || isSettingsView || isProfileView ? (
                <div className="flex items-center justify-between gap-2 px-1">
                  <button
                    onClick={closeModal}
                    className="flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-slate-950/80 px-3 py-1 text-[11px] font-semibold text-cyan-200 backdrop-blur-md active:scale-95 transition cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 text-cyan-300" />
                    <span>Lobby</span>
                  </button>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300/80">
                    {isMarketView
                      ? 'Abyssal Market'
                      : isUpgradesView
                        ? 'Systems & Upgrades'
                        : isProfileView ? 'Pilot Profile' : 'Settings'}
                  </span>
                </div>
              ) : isMissionsView ? (
                <div className="flex flex-col gap-2 rounded-2xl border border-cyan-400/35 bg-slate-950/85 p-2.5 backdrop-blur-md">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-white">
                        <Crosshair className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                        <span>Objective:</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-200 line-clamp-2">
                        {activeMission.primaryObjectiveText}
                      </div>
                    </div>
                    <button
                      onClick={closeModal}
                      className="flex items-center gap-1 rounded-lg border border-cyan-400/30 bg-slate-900/90 px-2 py-1 text-[10px] font-semibold text-cyan-200 shrink-0 cursor-pointer"
                    >
                      <ArrowLeft className="h-3 w-3" />
                      <span>Lobby</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center rounded-full border border-white/10 bg-slate-900/80 p-0.5">
                      {(['story', 'normal', 'elite'] as DifficultyId[]).map(
                        (diff) => {
                          const isDiff = save.selectedDifficulty === diff;
                          const diffLabel =
                            diff === 'story'
                              ? 'Story'
                              : diff === 'normal'
                                ? 'Normal'
                                : 'Elite';
                          return (
                            <button
                              key={diff}
                              onClick={() => onSetDifficulty(diff)}
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                                isDiff
                                  ? 'bg-cyan-400 text-slate-950'
                                  : 'text-slate-300'
                              }`}
                            >
                              {diffLabel}
                            </button>
                          );
                        },
                      )}
                    </div>
                    <button
                      onClick={() =>
                        isActiveMissionUnlocked &&
                        handleLaunchWithTransition(activeMission.id)
                      }
                      disabled={!isActiveMissionUnlocked}
                      className={`flex min-h-[38px] items-center gap-1 rounded-xl px-3.5 py-1.5 font-display text-xs font-black tracking-wide whitespace-nowrap transition ${
                        isActiveMissionUnlocked
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.5)] active:scale-95 cursor-pointer'
                          : 'bg-slate-800 text-slate-400 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <span>
                        {isActiveMissionUnlocked ? 'Launch Mission' : 'Locked'}
                      </span>
                      {isActiveMissionUnlocked ? (
                        <ChevronsRight className="h-4 w-4" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ) : !isHangarShowcase ? (
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-cyan-400/35 bg-slate-950/82 p-2.5 backdrop-blur-md">
                  <button
                    onClick={() => openHubSection('missions')}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="text-[10px] font-semibold text-amber-300">
                      {STAGE_CONFIGS[activeMission.stageId].title} · Mission{' '}
                      {activeMission.missionNumber}
                    </div>
                    <div className="font-display text-sm font-bold text-white truncate">
                      {activeMission.title}
                    </div>
                  </button>
                  <button
                    onClick={() => handleLaunchWithTransition(activeMission.id)}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 px-4 py-2 font-display text-xs font-black tracking-wide text-slate-950 shadow-[0_0_22px_rgba(245,158,11,0.5)] active:scale-95 transition cursor-pointer whitespace-nowrap"
                  >
                    <span>Launch Mission</span>
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-cyan-400/35 bg-slate-950/85 p-2.5 backdrop-blur-md">
                  <button
                    onClick={closeModal}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-slate-200 cursor-pointer"
                    aria-label="Back to lobby"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-sm font-bold text-white truncate">
                      {previewShip.name}
                    </div>
                    <div className="text-[10px] text-cyan-300">
                      Lv.{previewShip.tier} · SHD {previewShip.baseShield} · HULL{' '}
                      {previewShip.baseHull} · PWR {shipFirepower}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (previewShipOwned) {
                        onSelectShip(previewShip.id);
                      } else if (previewMissionUnlocked && canAffordPreviewShip) {
                        onBuyShip(previewShip.id);
                      }
                    }}
                    disabled={
                      !previewShipOwned &&
                      (!previewMissionUnlocked || !canAffordPreviewShip)
                    }
                    className="flex min-h-[40px] items-center gap-1 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-400 px-3.5 py-2 font-display text-xs font-bold text-white disabled:opacity-45 cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {previewShipEquipped
                        ? 'Selected'
                        : previewShipOwned
                          ? 'Select Ship'
                          : previewMissionUnlocked
                            ? `${previewShip.costCredits} CR`
                            : 'Locked'}
                    </span>
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              )}

              <nav className="grid grid-cols-5 gap-1 rounded-2xl border border-white/10 bg-slate-950/90 p-1 backdrop-blur-xl">
                {(
                  [
                    { id: 'hangar', label: 'Hangar', icon: Home },
                    { id: 'missions', label: 'Missions', icon: Crosshair },
                    { id: 'market', label: 'Market', icon: ShoppingCart },
                    { id: 'upgrades', label: 'Upgrades', icon: Wrench },
                    { id: 'settings', label: 'Settings', icon: Settings },
                  ] as {
                    id: HubModalType;
                    label: string;
                    icon: React.ComponentType<{ className?: string }>;
                  }[]
                ).map((item) => {
                  const Icon = item.icon;
                  const isMobileActive =
                    (item.id === 'hangar' && isHangarShowcase) ||
                    (item.id === 'missions' && isMissionsView) ||
                    (item.id === 'market' && isMarketView) ||
                    (item.id === 'upgrades' && isUpgradesView) ||
                    (item.id === 'settings' && isSettingsView);
                  return (
                    <button
                      key={item.id}
                      onClick={() =>
                        isMobileActive ? closeModal() : openHubSection(item.id)
                      }
                      className={`relative flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl active:scale-95 transition cursor-pointer ${
                        isMobileActive
                          ? 'bg-cyan-500/25 text-white'
                          : 'text-slate-300'
                      }`}
                    >
                      <Icon className="h-4 w-4 text-cyan-300" />
                      <span className="text-[10px] font-semibold">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Desktop / Tablet Bottom Footer */}
            {isProfileView ? (
              <div className="hidden sm:flex items-end justify-between gap-3">
                <button
                  onClick={closeModal}
                  className="pointer-events-auto flex min-h-[38px] items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-slate-950/75 px-4 py-1.5 text-xs font-semibold text-cyan-100 backdrop-blur-md shadow-[0_0_16px_rgba(6,182,212,0.2)] hover:border-cyan-300 hover:text-white active:scale-95 transition cursor-pointer shrink-0"
                >
                  <ChevronLeft className="h-4 w-4 text-cyan-300" />
                  <span>Back</span>
                </button>

              </div>
            ) : isMarketView || isUpgradesView || isSettingsView ? (
              <div className="hidden sm:flex items-center justify-between gap-3">
                <button
                  onClick={closeModal}
                  className="pointer-events-auto flex min-h-[38px] items-center gap-1.5 rounded-full border border-cyan-400/35 bg-slate-950/75 px-3.5 py-1.5 text-xs font-semibold text-cyan-100 backdrop-blur-md hover:border-cyan-300 hover:text-white active:scale-95 transition cursor-pointer shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-cyan-300" />
                  <span>Lobby</span>
                </button>
              </div>
            ) : isMissionsView ? (
              <div className="hidden sm:flex items-end justify-between gap-4">
                {/* Bottom-left: Translucent Glass Objective Bar */}
                <div className="pointer-events-auto flex max-w-2xl flex-col gap-1.5 rounded-xl border border-cyan-400/25 bg-slate-950/75 px-4 py-2.5 backdrop-blur-md shadow-[0_10px_30px_rgba(2,12,28,0.7)]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Crosshair className="h-4 w-4 shrink-0 text-cyan-300" />
                      <span className="font-display text-sm font-bold text-white">
                        Objective:
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center rounded-full border border-white/10 bg-slate-900/80 p-0.5">
                        {(['story', 'normal', 'elite'] as DifficultyId[]).map(
                          (diff) => {
                            const isDiff = save.selectedDifficulty === diff;
                            const diffLabel =
                              diff === 'story'
                                ? 'Story'
                                : diff === 'normal'
                                  ? 'Normal'
                                  : 'Elite';
                            return (
                              <button
                                key={diff}
                                onClick={() => onSetDifficulty(diff)}
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                                  isDiff
                                    ? 'bg-cyan-400 text-slate-950 shadow-[0_0_10px_rgba(34,211,238,0.45)]'
                                    : 'text-slate-300 hover:text-white'
                                }`}
                              >
                                {diffLabel}
                              </button>
                            );
                          },
                        )}
                      </div>
                      <button
                        onClick={closeModal}
                        className="flex items-center gap-1 rounded-full border border-cyan-400/30 bg-slate-900/80 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-200 hover:border-cyan-300 hover:text-white active:scale-95 transition cursor-pointer whitespace-nowrap"
                      >
                        <ArrowLeft className="h-3 w-3" />
                        <span>Lobby</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-xs sm:text-[13px] leading-snug text-slate-200/95">
                    {activeMission.primaryObjectiveText}
                  </p>
                </div>

                {/* Bottom-right: Glowing Chamfered Golden-Amber Launch Mission >> CTA */}
                <div
                  style={{
                    clipPath:
                      'polygon(16px 0, calc(100% - 16px) 0, 100% 50%, calc(100% - 16px) 100%, 16px 100%, 0 50%)',
                  }}
                  className={`pointer-events-auto shrink-0 p-[2px] transition ${
                    isActiveMissionUnlocked
                      ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 shadow-[0_0_28px_rgba(245,158,11,0.7)]'
                      : 'bg-slate-600/50 opacity-50'
                  }`}
                >
                  <button
                    onClick={() =>
                      isActiveMissionUnlocked &&
                      handleLaunchWithTransition(activeMission.id)
                    }
                    disabled={!isActiveMissionUnlocked}
                    style={{
                      clipPath:
                        'polygon(16px 0, calc(100% - 16px) 0, 100% 50%, calc(100% - 16px) 100%, 16px 100%, 0 50%)',
                    }}
                    className={`group flex min-h-[48px] items-center gap-2 px-8 py-2.5 font-display text-base md:text-lg font-extrabold tracking-wide text-white transition ${
                      isActiveMissionUnlocked
                        ? 'bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-400 hover:brightness-110 active:scale-95 cursor-pointer'
                        : 'bg-slate-900 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
                      {isActiveMissionUnlocked
                        ? 'Launch Mission'
                        : 'Mission Locked'}
                    </span>
                    {isActiveMissionUnlocked ? (
                      <ChevronsRight className="h-5 w-5 text-white transition-transform group-hover:translate-x-1" />
                    ) : (
                      <Lock className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                </div>
              </div>
            ) : !isHangarShowcase ? (
              <div className="hidden sm:flex items-end justify-between gap-4">
                <div
                  style={{
                    clipPath:
                      'polygon(0 0, calc(100% - 12px) 0, 100% 100%, 0 100%)',
                  }}
                  className="border border-white/15 bg-slate-950/75 pl-3.5 pr-6 py-1.5 text-xs font-medium tracking-wide text-slate-100 backdrop-blur-md"
                >
                  Explore <span className="text-cyan-400">•</span> Upgrade{' '}
                  <span className="text-cyan-400">•</span> Conquer
                </div>

                <button
                  onClick={() => handleLaunchWithTransition(activeMission.id)}
                  style={{
                    clipPath:
                      'polygon(16px 0, calc(100% - 16px) 0, 100% 50%, calc(100% - 16px) 100%, 16px 100%, 0 50%)',
                  }}
                  className="pointer-events-auto group flex min-h-[50px] items-center gap-2 bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-400 px-9 py-2.5 font-display text-base md:text-lg font-extrabold tracking-wide text-white shadow-[0_0_32px_rgba(245,158,11,0.65)] drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] hover:brightness-110 active:scale-95 transition cursor-pointer"
                >
                  <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
                    Launch Mission
                  </span>
                  <ChevronsRight className="h-5 w-5 text-white transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            ) : (
              /* Hangar Showcase Footer: Back to Lobby + Compact 12-Ship Carousel + Glowing Select Ship CTA */
              <div className="hidden sm:flex items-end justify-between gap-3">
                <button
                  onClick={closeModal}
                  className="pointer-events-auto flex min-h-[42px] items-center gap-2 rounded-xl border border-cyan-400/35 bg-slate-950/75 px-3.5 py-2 text-xs font-semibold text-cyan-100 backdrop-blur-md hover:border-cyan-300 hover:text-white active:scale-95 transition cursor-pointer shrink-0"
                >
                  <ArrowLeft className="h-4 w-4 text-cyan-300" />
                  <span>Lobby</span>
                </button>

                {/* Sleek 12-Ship Selector Strip */}
                <div className="pointer-events-auto flex max-w-[54vw] items-center gap-1.5 overflow-x-auto no-scrollbar rounded-full border border-cyan-400/25 bg-slate-950/72 px-2.5 py-1.5 backdrop-blur-md">
                  {SHIP_CATALOG.map((ship) => {
                    const owned = save.ownedShips.includes(ship.id);
                    const isPreview = ship.id === previewShip.id;
                    const isEquipped = ship.id === save.selectedShip;
                    return (
                      <button
                        key={ship.id}
                        onClick={() => selectHangarPreviewShip(ship.id)}
                        className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold whitespace-nowrap transition cursor-pointer ${
                          isPreview
                            ? 'bg-gradient-to-r from-sky-600 to-cyan-500 text-white shadow-[0_0_12px_rgba(34,211,238,0.55)]'
                            : owned
                              ? 'bg-white/5 text-slate-200 hover:bg-white/15'
                              : 'bg-white/[0.02] text-slate-400 hover:bg-white/10'
                        }`}
                      >
                        {!owned && <Lock className="h-3 w-3 text-slate-400" />}
                        {isEquipped && (
                          <Check className="h-3 w-3 text-emerald-300" />
                        )}
                        <span>{ship.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Glowing Electric-Cyan Pointed "Select Ship >>" CTA */}
                <div
                  style={{
                    clipPath:
                      'polygon(16px 0, calc(100% - 16px) 0, 100% 50%, calc(100% - 16px) 100%, 16px 100%, 0 50%)',
                  }}
                  className="pointer-events-auto shrink-0 bg-gradient-to-r from-cyan-300 via-sky-300 to-cyan-200 p-[2px] shadow-[0_0_28px_rgba(34,211,238,0.6)]"
                >
                  <button
                    onClick={() => {
                      if (previewShipOwned) {
                        onSelectShip(previewShip.id);
                        if (previewShipEquipped) {
                          closeModal();
                        }
                      } else if (
                        previewMissionUnlocked &&
                        canAffordPreviewShip
                      ) {
                        onBuyShip(previewShip.id);
                      }
                    }}
                    disabled={
                      !previewShipOwned &&
                      (!previewMissionUnlocked || !canAffordPreviewShip)
                    }
                    style={{
                      clipPath:
                        'polygon(16px 0, calc(100% - 16px) 0, 100% 50%, calc(100% - 16px) 100%, 16px 100%, 0 50%)',
                    }}
                    className="group flex min-h-[48px] items-center gap-2 bg-gradient-to-r from-[#07347a] via-[#0c66c8] to-[#0891b2] px-8 py-2.5 font-display text-base md:text-lg font-extrabold tracking-wide text-white hover:brightness-115 active:scale-95 disabled:opacity-50 transition cursor-pointer"
                  >
                    <span>
                      {previewShipEquipped
                        ? 'Selected'
                        : previewShipOwned
                          ? 'Select Ship'
                          : previewMissionUnlocked
                            ? `Unlock · ${previewShip.costCredits} CR`
                            : 'Locked'}
                    </span>
                    {previewShipEquipped ? (
                      <Check className="h-5 w-5 text-emerald-300" />
                    ) : (
                      <ChevronsRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </footer>
        </div>
        );
      })()}

      {/* =====================================================================
       * 3. PAUSE & MISSION DEBRIEF MOBILE SHEETS
       * ==================================================================== */}
      {hud.mode === 'paused' && effectiveModal === 'none' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-slate-950/95 ring-1 ring-white/15 p-5 sm:p-6 text-center shadow-2xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
              Mission Paused
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              {hud.missionTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              {hud.primaryObjectiveText}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                onClick={onResumeGame}
                className="min-h-[48px] w-full rounded-2xl bg-cyan-400 hover:bg-cyan-300 px-5 py-3 font-display text-sm font-bold text-slate-950 active:scale-95 transition cursor-pointer"
              >
                Resume Mission
              </button>
              <button
                onClick={() => openHubSection('settings')}
                className="min-h-[48px] w-full rounded-2xl bg-white/5 hover:bg-white/10 ring-1 ring-white/10 px-5 py-2.5 text-xs font-semibold text-slate-200 active:scale-95 transition cursor-pointer"
              >
                Controls & Settings
              </button>
              <button
                onClick={() => requestMissionStart(hud.missionId)}
                className="min-h-[48px] w-full rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 ring-1 ring-amber-400/35 px-5 py-2.5 text-xs font-semibold text-amber-200 active:scale-95 transition cursor-pointer"
              >
                Restart Mission
              </button>
              <button
                onClick={onReturnToTitle}
                className="min-h-[48px] w-full rounded-2xl bg-white/5 hover:bg-white/10 px-5 py-2.5 text-xs font-medium text-slate-400 hover:text-white active:scale-95 transition cursor-pointer"
              >
                Return to Command Berth
              </button>
            </div>
          </div>
        </div>
      )}

      {(hud.mode === 'stage_clear' ||
        hud.mode === 'victory' ||
        hud.mode === 'game_over') &&
        effectiveModal === 'none' && (
          <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl bg-slate-950/95 ring-1 ring-white/15 p-5 sm:p-6 text-center shadow-[0_0_80px_rgba(0,0,0,0.85)]">
              <div
                className={`text-xs font-semibold uppercase tracking-wider ${
                  hud.mode === 'game_over' ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {hud.mode === 'game_over'
                  ? 'Hull Compromised'
                  : 'Mission Accomplished'}
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                {hud.lastMissionResult?.missionTitle || hud.missionTitle}
              </h2>

              {hud.lastMissionResult && (
                <div className="mt-4 space-y-3 text-left">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div>
                      <div className="text-xs text-slate-400">Final Score</div>
                      <div className="mt-0.5 font-display text-xl font-bold text-white tabular-nums">
                        {hud.lastMissionResult.score.toLocaleString()} pts
                      </div>
                      <div className="mt-0.5 text-xs text-slate-300 tabular-nums">
                        Accuracy {hud.lastMissionResult.accuracyPct}% · Hull{' '}
                        {hud.lastMissionResult.hullRemainingPct}%
                      </div>
                    </div>
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/15 ring-2 ring-amber-400 font-display text-2xl font-black text-amber-300">
                      {hud.lastMissionResult.medalRank}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                    <div className="rounded-2xl bg-white/[0.04] p-2.5">
                      <div className="text-[11px] text-slate-400">Credits</div>
                      <div className="mt-0.5 font-display text-base font-bold text-amber-300">
                        +{hud.lastMissionResult.creditsEarned}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-white/[0.04] p-2.5">
                      <div className="text-[11px] text-slate-400">Alloy</div>
                      <div className="mt-0.5 font-display text-base font-bold text-fuchsia-300">
                        +{hud.lastMissionResult.materialsEarned}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-white/[0.04] p-2.5">
                      <div className="text-[11px] text-slate-400">Pilot XP</div>
                      <div className="mt-0.5 font-display text-base font-bold text-cyan-300">
                        +{hud.lastMissionResult.xpEarned}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                    <span className="text-slate-300 truncate pr-2">
                      Bonus: {hud.lastMissionResult.optionalObjectiveText}
                    </span>
                    <span
                      className={`shrink-0 ${
                        hud.lastMissionResult.optionalCompleted
                          ? 'text-emerald-400 font-semibold'
                          : 'text-slate-500'
                      }`}
                    >
                      {hud.lastMissionResult.optionalCompleted
                        ? '+150 CR'
                        : 'Incomplete'}
                    </span>
                  </div>
                </div>
              )}

              <div className="mt-5 flex flex-col gap-2">
                {hud.mode !== 'game_over' && (
                  <button
                    onClick={() => {
                      const nextId = getRecommendedNextMissionId(save);
                      requestMissionStart(nextId);
                    }}
                    className="min-h-[48px] w-full rounded-2xl bg-emerald-400 hover:bg-emerald-300 px-5 py-3 font-display text-sm font-bold text-slate-950 active:scale-95 transition cursor-pointer"
                  >
                    Launch Next Mission
                  </button>
                )}
                <button
                  onClick={() => requestMissionStart(hud.missionId)}
                  className="min-h-[48px] w-full rounded-2xl bg-cyan-400 hover:bg-cyan-300 px-5 py-3 font-display text-sm font-bold text-slate-950 active:scale-95 transition cursor-pointer"
                >
                  Replay Mission
                </button>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => openHubSection('hangar')}
                    className="min-h-[44px] rounded-2xl bg-white/10 hover:bg-white/15 px-3 text-xs font-semibold text-white active:scale-95 transition cursor-pointer"
                  >
                    Hangar
                  </button>
                  <button
                    onClick={() => openHubSection('market')}
                    className="min-h-[44px] rounded-2xl bg-white/10 hover:bg-white/15 px-3 text-xs font-semibold text-amber-200 active:scale-95 transition cursor-pointer"
                  >
                    Market
                  </button>
                  <button
                    onClick={onReturnToTitle}
                    className="min-h-[44px] rounded-2xl bg-white/5 hover:bg-white/10 px-3 text-xs font-semibold text-slate-300 active:scale-95 transition cursor-pointer"
                  >
                    Berth
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      {/* =====================================================================
       * 4. SECONDARY HUB MODALS (Objectives, Paused Profile/Settings)
       * ==================================================================== */}
      {hud.mode !== 'playing' && effectiveModal === 'objectives' && (
        <div className="pointer-events-none relative z-20 flex-1 overflow-hidden">
          <ObjectivesModal
            save={save}
            initialSection={objectivesSection}
            onClaimDaily={onClaimDaily}
            onClaimAchievement={onClaimAchievement}
            onOpenProfile={() => openHubSection('profile')}
            onClose={closeModal}
          />
        </div>
      )}

      {hud.mode === 'paused' && effectiveModal === 'profile' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4">
          <PilotProfileModal
            save={save}
            onUpdateCallsign={onUpdateCallsign}
            onUpdateSettings={onUpdateSettings}
            onOpenObjectives={() => openHubSection('objectives', 'milestones')}
            onClose={closeModal}
          />
        </div>
      )}

      {hud.mode === 'paused' && effectiveModal === 'settings' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4">
          <SettingsModal
            settings={save.settings}
            onUpdateSettings={onUpdateSettings}
            onResetSave={() => {
              onResetSaveData();
              closeModal();
            }}
            onClose={closeModal}
          />
        </div>
      )}
    </div>
  );
};
