import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Compass,
  Crosshair,
  Database,
  Eye,
  Flame,
  Gamepad2,
  Gauge,
  Lock,
  Monitor,
  Music,
  Play,
  Rocket,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  User,
  Vibrate,
  Volume2,
  VolumeX,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ACHIEVEMENT_CATALOG,
  DAILY_OBJECTIVES_CATALOG,
  DIFFICULTY_CONFIGS,
  MISSION_CATALOG,
  STAGE_CONFIGS,
} from '../game/stages';
import {
  DifficultyId,
  GameSettings,
  MissionDefinition,
  PlayerSaveData,
  StageId,
  TouchLayoutPreset,
} from '../game/types';
import {
  calculateFleetPower,
  getAchievementProgress,
  isMissionUnlocked,
} from '../game/saveManager';
import { soundEngine } from '../game/audio';

/* ============================================================================
 * SECTOR ENVIRONMENTAL ARTWORK BANNER (Compact Mobile Height)
 * ========================================================================== */
const SectorEnvironmentBanner: React.FC<{
  stageId: StageId;
  hasBoss: boolean;
  bossName: string;
}> = ({ stageId, hasBoss, bossName }) => {
  if (stageId === 1) {
    return (
      <div className="relative h-24 w-full rounded-2xl overflow-hidden border border-cyan-400/35 bg-gradient-to-r from-cyan-950 via-slate-950 to-emerald-950">
        <svg
          viewBox="0 0 600 140"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-75"
        >
          <defs>
            <linearGradient id="reefGlow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <path
            d="M0,140 L0,85 Q90,55 180,90 T360,75 T540,95 L600,80 L600,140 Z"
            fill="url(#reefGlow)"
          />
          <circle cx="110" cy="48" r="26" fill="#22d3ee" opacity="0.18" />
          <circle cx="460" cy="52" r="38" fill="#34d399" opacity="0.15" />
        </svg>
        <div className="relative z-10 h-full p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase text-cyan-200 truncate">
              Sector 01 · Bioluminescent Reef (2,200m)
            </span>
            {hasBoss && (
              <span className="font-mono text-[10px] font-bold uppercase text-rose-300 shrink-0">
                Boss: {bossName}
              </span>
            )}
          </div>
          <div className="text-[11px] text-cyan-100/90 font-medium truncate">
            Bioluminescent colonies · Acoustic kelp pillars & coral trenches
          </div>
        </div>
      </div>
    );
  }

  if (stageId === 2) {
    return (
      <div className="relative h-24 w-full rounded-2xl overflow-hidden border border-amber-500/40 bg-gradient-to-r from-amber-950 via-rose-950 to-slate-950">
        <svg
          viewBox="0 0 600 140"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-80"
        >
          <defs>
            <linearGradient id="magmaGlow" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#f97316" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <polygon
            points="0,140 55,65 115,140 190,45 265,140 360,58 440,140 515,50 600,140"
            fill="url(#magmaGlow)"
          />
          <circle cx="190" cy="45" r="22" fill="#fb923c" opacity="0.3" />
        </svg>
        <div className="relative z-10 h-full p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase text-amber-200 truncate">
              Sector 02 · Volcanic Trench (4,100m)
            </span>
            {hasBoss && (
              <span className="font-mono text-[10px] font-bold uppercase text-rose-300 shrink-0">
                Boss: {bossName}
              </span>
            )}
          </div>
          <div className="text-[11px] text-amber-100/90 font-medium truncate">
            Hydrothermal vents · Basalt spires & thermal pressure surges
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-24 w-full rounded-2xl overflow-hidden border border-fuchsia-500/40 bg-gradient-to-r from-fuchsia-950 via-indigo-950 to-slate-950">
      <svg
        viewBox="0 0 600 140"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-80"
      >
        <defs>
          <linearGradient id="hadalGlow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#d946ef" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <polygon
          points="80,140 130,30 180,140 290,20 350,140 460,35 530,140"
          fill="url(#hadalGlow)"
        />
      </svg>
      <div className="relative z-10 h-full p-3 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-bold uppercase text-fuchsia-200 truncate">
            Sector 03 · Hadal Vault (7,400m)
          </span>
          {hasBoss && (
            <span className="font-mono text-[10px] font-bold uppercase text-rose-300 shrink-0">
              Boss: {bossName}
            </span>
          )}
        </div>
        <div className="text-[11px] text-fuchsia-100/90 font-medium truncate">
          Crushing hadal pressure · Xeno-structures & bio-electric anomalies
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 1. MOBILE CAMPAIGN & MISSION SELECT SHEET
 * ========================================================================== */
interface MissionSelectModalProps {
  save: PlayerSaveData;
  selectedStage: StageId;
  selectedMissionId: string;
  onSelectStage: (stage: StageId) => void;
  onSelectMission: (missionId: string) => void;
  onSelectDifficulty: (diff: DifficultyId) => void;
  onLaunchMission: (mission: MissionDefinition) => void;
  onClose: () => void;
}

export const MissionSelectModal: React.FC<MissionSelectModalProps> = ({
  save,
  selectedStage,
  selectedMissionId,
  onSelectStage,
  onSelectMission,
  onSelectDifficulty,
  onLaunchMission,
  onClose,
}) => {
  const [tab, setTab] = useState<'campaign' | 'special'>('campaign');
  const [isInspecting3D, setIsInspecting3D] = useState<boolean>(false);
  const fleetPower = calculateFleetPower(save);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('pelagic-hangar-camera', {
        detail: { action: isInspecting3D ? 'centerInspect' : 'splitInspect' },
      }),
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent('pelagic-hangar-camera', {
          detail: { action: 'splitInspect' },
        }),
      );
    };
  }, [isInspecting3D]);

  const sendCameraCommand = (
    action: 'zoomIn' | 'zoomOut' | 'resetView' | 'testThrusters',
  ) => {
    window.dispatchEvent(
      new CustomEvent('pelagic-hangar-camera', { detail: { action } }),
    );
  };

  const nextRecommendedMissionId = useMemo(() => {
    const campaignMissions = MISSION_CATALOG.filter(
      (m) => m.category === 'campaign',
    );
    for (const m of campaignMissions) {
      if (
        isMissionUnlocked(m.id, save) &&
        !save.missionRecords[m.id]?.cleared
      ) {
        return m.id;
      }
    }
    return campaignMissions[campaignMissions.length - 1]?.id || 'stage_1_m1';
  }, [save]);

  const visibleMissions =
    tab === 'campaign'
      ? MISSION_CATALOG.filter(
          (m) => m.category === 'campaign' && m.stageId === selectedStage,
        )
      : MISSION_CATALOG.filter((m) => m.category !== 'campaign');

  const activeMission =
    MISSION_CATALOG.find((m) => m.id === selectedMissionId) ||
    visibleMissions[0] ||
    MISSION_CATALOG[0];

  const isActiveUnlocked = isMissionUnlocked(activeMission.id, save);
  const activeRecord = save.missionRecords[activeMission.id];
  const stageCfg = STAGE_CONFIGS[activeMission.stageId];

  if (isInspecting3D) {
    return (
      <div className="relative h-full w-full flex flex-col justify-between p-3 sm:p-5 pt-safe pb-safe px-safe pointer-events-none select-none overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="pointer-events-auto rounded-2xl bg-slate-950/80 backdrop-blur-md ring-1 ring-white/15 px-3.5 py-2.5 shadow-xl max-w-xs sm:max-w-sm">
            <div className="text-[11px] font-medium text-cyan-400">
              Launch Tube · {stageCfg.title}
            </div>
            <h1 className="font-display text-lg font-bold text-white truncate">
              {activeMission.title}
            </h1>
            <p className="mt-0.5 text-[11px] text-slate-300 truncate">
              {activeMission.primaryObjectiveText}
            </p>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <div className="flex items-center gap-1 rounded-2xl bg-slate-950/80 backdrop-blur-md ring-1 ring-white/15 p-1">
              <button
                onClick={() => sendCameraCommand('zoomIn')}
                aria-label="Zoom In"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-200 active:scale-95 transition cursor-pointer"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                onClick={() => sendCameraCommand('zoomOut')}
                aria-label="Zoom Out"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-200 active:scale-95 transition cursor-pointer"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                onClick={() => sendCameraCommand('resetView')}
                aria-label="Reset View"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-200 active:scale-95 transition cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                onClick={() => sendCameraCommand('testThrusters')}
                aria-label="Ignite Thrusters"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-200 active:scale-95 transition cursor-pointer"
              >
                <Flame className="h-4 w-4" />
              </button>
            </div>

            <button
              onClick={() => setIsInspecting3D(false)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl bg-cyan-400 px-3.5 py-2 font-display text-xs font-bold text-slate-950 shadow-lg active:scale-95 transition cursor-pointer whitespace-nowrap"
            >
              <Compass className="h-4 w-4" />
              <span>Missions</span>
            </button>
          </div>
        </div>

        <div className="pointer-events-auto rounded-2xl bg-slate-950/90 backdrop-blur-md ring-1 ring-white/15 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-[11px] text-slate-300 truncate">
              Bonus: {activeMission.optionalObjectiveText}
            </div>
            <div className="font-mono text-xs text-amber-300 font-bold">
              +{activeMission.firstClearCredits} CR · +
              {activeMission.firstClearMaterials} AL · +{activeMission.xpReward}{' '}
              XP
            </div>
          </div>

          <button
            onClick={() => isActiveUnlocked && onLaunchMission(activeMission)}
            disabled={!isActiveUnlocked}
            className={`min-h-[48px] rounded-2xl px-5 py-2.5 font-display text-sm font-bold transition flex items-center justify-center gap-2 whitespace-nowrap ${
              isActiveUnlocked
                ? 'bg-cyan-400 text-slate-950 shadow-[0_0_24px_rgba(6,182,212,0.45)] cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {isActiveUnlocked ? (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>Launch Mission</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                <span>Locked</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none relative h-full w-full flex flex-col justify-between select-none overflow-hidden">
      {/* Top Translucent Bar */}
      <div className="pointer-events-auto relative z-20 flex items-center justify-between gap-2 bg-gradient-to-b from-slate-950/90 via-slate-950/55 to-transparent px-3 sm:px-5 pt-2.5 pb-4 pt-safe px-safe">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onClose}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl bg-slate-950/80 ring-1 ring-white/15 px-3 text-xs font-semibold text-slate-200 active:scale-95 transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Berth</span>
          </button>

          <div className="min-w-0">
            <div className="text-[11px] font-medium text-cyan-400">
              Ocean Sector Map · {fleetPower} PWR
            </div>
            <h2 className="font-display text-sm sm:text-lg font-bold text-white truncate">
              Missions & Operations
            </h2>
          </div>
        </div>

        <button
          onClick={() => setIsInspecting3D(true)}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl bg-cyan-500/20 ring-1 ring-cyan-400/50 px-3 text-xs font-bold text-cyan-200 active:scale-95 transition cursor-pointer whitespace-nowrap shrink-0"
        >
          <Eye className="h-4 w-4" />
          <span>3D View</span>
        </button>
      </div>

      {/* Responsive Container: Transparent upper showcase + Slide-up Sheet */}
      <div className="flex-1 flex flex-col lg:flex-row lg:items-end lg:justify-end overflow-hidden pointer-events-none">
        <div className="flex-1 min-h-[14dvh] pointer-events-none" />

        <div className="pointer-events-auto animate-panel-up w-full lg:w-[580px] lg:h-[calc(100%-12px)] lg:mr-4 lg:mb-3 max-h-[76dvh] lg:max-h-none flex flex-col rounded-t-3xl lg:rounded-3xl bg-slate-950/92 backdrop-blur-xl border-t lg:border border-white/15 shadow-[0_-18px_50px_rgba(0,0,0,0.85)] overflow-hidden">
          {/* Sector Tabs & Difficulty */}
          <div className="px-3 pt-2.5 pb-2 border-b border-white/10 space-y-2 shrink-0">
            <div className="mx-auto h-1 w-10 rounded-full bg-white/20 lg:hidden" />

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 1 as StageId, label: 'Sector 01 Reef' },
                  { id: 2 as StageId, label: 'Sector 02 Trench' },
                  { id: 3 as StageId, label: 'Sector 03 Hadal' },
                ] as const
              ).map((sec) => {
                const active = tab === 'campaign' && selectedStage === sec.id;
                return (
                  <button
                    key={sec.id}
                    onClick={() => {
                      setTab('campaign');
                      onSelectStage(sec.id);
                      const firstInStage = MISSION_CATALOG.find(
                        (m) => m.category === 'campaign' && m.stageId === sec.id,
                      );
                      if (firstInStage) onSelectMission(firstInStage.id);
                    }}
                    className={`min-h-[42px] rounded-xl px-3 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-slate-900/80 text-slate-300 ring-1 ring-white/10'
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}

              <button
                onClick={() => {
                  if (tab !== 'special') {
                    soundEngine.playTabSwitch(3);
                  }
                  setTab('special');
                  onSelectMission('flight_school_01');
                }}
                className={`min-h-[42px] rounded-xl px-3 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'special'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-900/80 text-slate-300 ring-1 ring-white/10'
                }`}
              >
                Training & Bosses (4)
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(['story', 'normal', 'elite'] as DifficultyId[]).map((diff) => {
                const cfg = DIFFICULTY_CONFIGS[diff];
                const active = save.selectedDifficulty === diff;
                return (
                  <button
                    key={diff}
                    onClick={() => onSelectDifficulty(diff)}
                    className={`min-h-[38px] rounded-xl px-2 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50 font-bold'
                        : 'bg-slate-900/80 text-slate-400 ring-1 ring-white/10'
                    }`}
                  >
                    {cfg.name} ({Math.round(cfg.rewardMult * 100)}%)
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Sector Art & Mission Nodes */}
          <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5">
            <SectorEnvironmentBanner
              stageId={activeMission.stageId}
              hasBoss={activeMission.hasBossFinale}
              bossName={stageCfg.bossName}
            />

            <div className="space-y-2">
              {visibleMissions.map((mission, idx) => {
                const unlocked = isMissionUnlocked(mission.id, save);
                const record = save.missionRecords[mission.id];
                const completed = Boolean(record?.cleared);
                const rank = record?.bestRank;
                const active = activeMission.id === mission.id;
                const isNextAvailable =
                  mission.id === nextRecommendedMissionId && !completed;

                return (
                  <button
                    key={mission.id}
                    onClick={() => onSelectMission(mission.id)}
                    className={`min-h-[64px] w-full rounded-2xl p-3 text-left transition cursor-pointer border flex flex-col justify-between ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/20'
                        : isNextAvailable
                          ? 'border-emerald-400/70 bg-emerald-950/25'
                          : unlocked
                            ? 'border-white/15 bg-slate-900/75'
                            : 'border-white/5 bg-slate-950/50 opacity-55'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold text-cyan-300">
                        {mission.category === 'campaign'
                          ? `Node 0${idx + 1} · Sortie ${mission.stageId}-${mission.missionNumber}`
                          : mission.category === 'flight_school'
                            ? 'Training Node'
                            : `Boss Rematch 0${mission.stageId}`}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {mission.hasBossFinale && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-rose-300">
                            <Target className="h-3 w-3" /> Boss
                          </span>
                        )}
                        {isNextAvailable ? (
                          <span className="rounded bg-emerald-400 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950">
                            NEXT
                          </span>
                        ) : rank ? (
                          <span className="rounded bg-amber-400/20 border border-amber-400/50 px-1.5 py-0.5 font-mono text-xs font-black text-amber-300">
                            {rank}
                          </span>
                        ) : !unlocked ? (
                          <Lock className="h-3.5 w-3.5 text-slate-500" />
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <h4 className="text-sm font-bold text-white truncate">
                        {mission.title}
                      </h4>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0 tabular-nums">
                        Rec. {mission.recommendedPower} PWR
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sticky Bottom Briefing & Launch CTA */}
          <div className="shrink-0 border-t border-white/10 bg-slate-950/95 px-3 pt-2.5 pb-3 pb-safe space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-sm sm:text-base font-bold text-white truncate">
                {activeMission.title}
              </h3>
              <span className="font-mono text-[11px] text-amber-300 font-bold shrink-0 tabular-nums">
                +{activeMission.firstClearCredits} CR · +
                {activeMission.firstClearMaterials} AL · +
                {activeMission.xpReward} XP
              </span>
            </div>
            <div className="text-[11px] text-slate-300 truncate">
              <strong className="text-cyan-300">Primary:</strong>{' '}
              {activeMission.primaryObjectiveText} ·{' '}
              <strong className="text-amber-300">Bonus:</strong>{' '}
              {activeMission.optionalObjectiveText}
            </div>
            {activeRecord && (
              <div className="text-[10px] font-mono text-emerald-300">
                Best Clear: Rank {activeRecord.bestRank} (
                {activeRecord.bestScore.toLocaleString()} pts)
              </div>
            )}

            <button
              onClick={() => isActiveUnlocked && onLaunchMission(activeMission)}
              disabled={!isActiveUnlocked}
              className={`min-h-[48px] w-full rounded-2xl py-3 font-display text-sm font-bold tracking-wide transition flex items-center justify-center gap-2 ${
                isActiveUnlocked
                  ? 'bg-cyan-400 text-slate-950 shadow-[0_0_28px_rgba(6,182,212,0.45)] active:scale-[0.99] cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {isActiveUnlocked ? (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>LAUNCH MISSION</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  <span>Complete Previous Node to Unlock</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. MOBILE DIRECTIVES & ACHIEVEMENTS REWARDS SCREEN
 * ========================================================================== */
interface ObjectivesModalProps {
  save: PlayerSaveData;
  initialSection?: 'daily' | 'milestones';
  onClaimDaily: (id: string) => void;
  onClaimAchievement: (id: string) => void;
  onOpenProfile?: () => void;
  onClose: () => void;
}

export const ObjectivesModal: React.FC<ObjectivesModalProps> = ({
  save,
  initialSection = 'daily',
  onClaimDaily,
  onClaimAchievement,
  onOpenProfile,
  onClose,
}) => {
  const [section, setSection] = useState(initialSection);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = [
    'All',
    'Campaign',
    'Combat',
    'Precision',
    'Boss Hunter',
    'Pilot Skill',
    'Collection',
  ];

  const sortedAchievements = useMemo(() => {
    const filtered =
      selectedCategory === 'All'
        ? ACHIEVEMENT_CATALOG
        : ACHIEVEMENT_CATALOG.filter((a) => a.category === selectedCategory);

    return [...filtered].sort((a, b) => {
      const progA = getAchievementProgress(a, save);
      const progB = getAchievementProgress(b, save);
      const claimedA = save.claimedAchievements.includes(a.id);
      const claimedB = save.claimedAchievements.includes(b.id);
      const readyA = progA >= a.targetValue && !claimedA ? 1 : 0;
      const readyB = progB >= b.targetValue && !claimedB ? 1 : 0;
      if (readyA !== readyB) return readyB - readyA;
      if (claimedA !== claimedB) return claimedA ? 1 : -1;
      return 0;
    });
  }, [selectedCategory, save]);

  return (
    <div className="pointer-events-auto relative h-full w-full bg-slate-950/94 backdrop-blur-md flex flex-col select-none overflow-hidden">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 px-3 sm:px-5 pt-2.5 pb-3 border-b border-white/10 pt-safe px-safe shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onClose}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl bg-white/5 ring-1 ring-white/10 px-3 text-xs font-semibold text-slate-200 active:scale-95 transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Berth</span>
          </button>
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-amber-400">
              Rewards & Bounty Board
            </div>
            <h2 className="font-display text-sm sm:text-lg font-bold text-white truncate">
              Directives & Milestones
            </h2>
          </div>
        </div>

        {onOpenProfile && (
          <button
            onClick={onOpenProfile}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl bg-cyan-500/15 ring-1 ring-cyan-400/35 px-3 text-xs font-semibold text-cyan-200 active:scale-95 transition cursor-pointer shrink-0"
          >
            <User className="h-4 w-4" />
            <span>Profile</span>
          </button>
        )}
      </div>

      {/* Mobile Segmented Switch */}
      <div className="px-3 sm:px-5 pt-3 pb-2 shrink-0 max-w-4xl w-full mx-auto space-y-2">
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-900/90 p-1 ring-1 ring-white/10">
          <button
            onClick={() => {
              if (section !== 'daily') soundEngine.playTabSwitch(0);
              setSection('daily');
            }}
            className={`min-h-[44px] rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
              section === 'daily'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300'
            }`}
          >
            <Trophy className="h-4 w-4" />
            <span>Daily Directives</span>
          </button>
          <button
            onClick={() => {
              if (section !== 'milestones') soundEngine.playTabSwitch(1);
              setSection('milestones');
            }}
            className={`min-h-[44px] rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
              section === 'milestones'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-300'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Career Milestones</span>
          </button>
        </div>

        {section === 'milestones' && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] rounded-xl px-3 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-cyan-400 text-slate-950 font-bold'
                    : 'bg-white/5 text-slate-300 ring-1 ring-white/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-5 pb-6 pb-safe max-w-4xl w-full mx-auto">
        {section === 'daily' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span>Active Cycle: {save.dailyDateKey}</span>
              <span>Resets 00:00 Local</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {DAILY_OBJECTIVES_CATALOG.map((daily) => {
                const progress = save.dailyProgress[daily.id] || 0;
                const claimed = save.claimedDailyIds.includes(daily.id);
                const ready = progress >= daily.targetValue && !claimed;
                const pct = Math.min(
                  100,
                  Math.round((progress / daily.targetValue) * 100),
                );

                return (
                  <div
                    key={daily.id}
                    className={`rounded-2xl p-4 flex flex-col justify-between border transition ${
                      ready
                        ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_24px_rgba(245,158,11,0.2)]'
                        : claimed
                          ? 'border-emerald-500/30 bg-emerald-950/15 opacity-75'
                          : 'border-white/10 bg-slate-900/70'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white">
                          {daily.title}
                        </span>
                        <span className="font-mono text-amber-300 font-bold tabular-nums">
                          {Math.min(progress, daily.targetValue)}/
                          {daily.targetValue}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                        {daily.description}
                      </p>
                      <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-amber-400 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                        +{daily.rewardCredits} CR
                        {daily.rewardMaterials > 0
                          ? ` +${daily.rewardMaterials}M`
                          : ''}
                      </span>
                      {claimed ? (
                        <span className="min-h-[44px] inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                          <Check className="h-4 w-4" /> Claimed
                        </span>
                      ) : (
                        <button
                          onClick={() => ready && onClaimDaily(daily.id)}
                          disabled={!ready}
                          className={`min-h-[44px] rounded-xl px-4 text-xs font-bold uppercase transition ${
                            ready
                              ? 'bg-amber-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {ready ? 'Claim' : `${pct}%`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedAchievements.map((ach) => {
              const progress = getAchievementProgress(ach, save);
              const claimed = save.claimedAchievements.includes(ach.id);
              const ready = progress >= ach.targetValue && !claimed;
              const pct = Math.min(
                100,
                Math.round((progress / ach.targetValue) * 100),
              );

              return (
                <div
                  key={ach.id}
                  className={`rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border transition ${
                    ready
                      ? 'border-cyan-400/60 bg-cyan-500/15 shadow-[0_0_20px_rgba(6,182,212,0.18)]'
                      : claimed
                        ? 'border-emerald-500/25 bg-emerald-950/15 opacity-80'
                        : 'border-white/10 bg-slate-900/65'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] font-mono font-bold uppercase text-cyan-300 shrink-0">
                          {ach.category}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <h4 className="text-sm font-bold text-white truncate">
                          {ach.title}
                        </h4>
                      </div>
                      <span className="font-mono text-xs text-slate-300 tabular-nums shrink-0">
                        {Math.min(progress, ach.targetValue)}/{ach.targetValue}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {ach.description}
                    </p>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          claimed
                            ? 'bg-emerald-400'
                            : ready
                              ? 'bg-cyan-400'
                              : 'bg-sky-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <div className="font-mono text-[11px] font-bold text-amber-300 tabular-nums">
                      +{ach.rewardCredits} CR · +{ach.rewardMaterials}M · +
                      {ach.rewardXp} XP
                    </div>
                    {claimed ? (
                      <span className="min-h-[44px] inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 px-3 text-xs font-bold text-emerald-300">
                        <Check className="h-3.5 w-3.5" /> Claimed
                      </span>
                    ) : (
                      <button
                        onClick={() => ready && onClaimAchievement(ach.id)}
                        disabled={!ready}
                        className={`min-h-[44px] rounded-xl px-4 text-xs font-bold uppercase transition ${
                          ready
                            ? 'bg-cyan-400 text-slate-950 shadow-[0_0_16px_rgba(6,182,212,0.4)] cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {ready ? 'Claim' : 'Locked'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. MOBILE GAME SYSTEM & TOUCH CONTROLS SETTINGS
 * ========================================================================== */
interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetSave: () => void;
  onClose: () => void;
}

type SettingsCategory =
  | 'game'
  | 'graphics'
  | 'audio'
  | 'controls'
  | 'account';

const SETTINGS_TAB_CHAMFER_CLIP =
  'polygon(10px 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0 50%)';
const SAVE_CTA_CHAMFER_CLIP =
  'polygon(14px 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 14px 100%, 0 50%)';

const SettingsToggleSwitch: React.FC<{
  checked: boolean;
  label: string;
  onToggle: () => void;
}> = ({ checked, label, onToggle }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onToggle}
    className={`relative inline-flex h-7 w-[64px] shrink-0 items-center rounded-full border transition-all cursor-pointer ${
      checked
        ? 'border-cyan-300/85 bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#22d3ee] shadow-[0_0_16px_rgba(34,211,238,0.55)]'
        : 'border-slate-500/45 bg-slate-900/85 hover:border-cyan-400/40'
    }`}
  >
    <span
      className={`text-[10px] font-extrabold uppercase tracking-wider transition-all ${
        checked ? 'ml-2.5 text-white drop-shadow' : 'ml-auto mr-2 text-slate-400'
      }`}
    >
      {checked ? 'ON' : 'OFF'}
    </span>
    <span
      className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full transition-all ${
        checked
          ? 'right-1 bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]'
          : 'left-1 bg-slate-400'
      }`}
    />
  </button>
);

const SettingsCyanSlider: React.FC<{
  value: number;
  min: number;
  max: number;
  step: number;
  ariaLabel: string;
  onChange: (value: number) => void;
}> = ({ value, min, max, step, ariaLabel, onChange }) => {
  const pct = Math.max(
    0,
    Math.min(100, ((value - min) / Math.max(1, max - min)) * 100),
  );
  return (
    <div className="flex items-center gap-2.5 min-w-0 flex-1 max-w-[230px]">
      <div className="relative flex h-6 flex-1 items-center">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/95 ring-1 ring-cyan-400/20">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.85)]"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div
          className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.95)]"
          style={{ left: `${pct}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={ariaLabel}
          onChange={(e) => onChange(parseInt(e.target.value, 10))}
          className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
        />
      </div>
      <span className="w-10 shrink-0 text-right font-mono-tabular text-xs font-bold text-slate-100">
        {value}%
      </span>
    </div>
  );
};

const SettingsSelectControl: React.FC<{
  value: string | number;
  ariaLabel: string;
  options: { value: string | number; label: string }[];
  onChange: (value: string) => void;
}> = ({ value, ariaLabel, options, onChange }) => (
  <div className="relative w-36 sm:w-44 shrink-0">
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 w-full appearance-none rounded-lg border border-cyan-400/35 bg-slate-900/80 pl-3 pr-8 text-xs sm:text-[13px] font-semibold text-slate-100 shadow-[inset_0_1px_0_rgba(165,243,252,0.12)] transition hover:border-cyan-300/70 focus:border-cyan-300 focus:outline-none cursor-pointer"
    >
      {options.map((opt) => (
        <option
          key={String(opt.value)}
          value={opt.value}
          className="bg-slate-950 text-slate-100"
        >
          {opt.label}
        </option>
      ))}
    </select>
    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cyan-300" />
  </div>
);

const SettingsRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  sublabel?: string;
  children: React.ReactNode;
}> = ({ icon, label, sublabel, children }) => (
  <div className="flex min-h-[40px] items-center justify-between gap-3 py-1">
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-500/10 text-cyan-300">
        {icon}
      </span>
      <div className="min-w-0">
        <div className="truncate text-xs sm:text-sm font-semibold text-slate-100">
          {label}
        </div>
        {sublabel && (
          <div className="truncate text-[10px] sm:text-[11px] text-slate-400">
            {sublabel}
          </div>
        )}
      </div>
    </div>
    <div className="flex shrink-0 items-center">{children}</div>
  </div>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onResetSave,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsCategory>('game');
  const [confirmReset, setConfirmReset] = useState(false);

  const tabs: { id: SettingsCategory; label: string }[] = [
    { id: 'game', label: 'Game' },
    { id: 'graphics', label: 'Graphics' },
    { id: 'audio', label: 'Audio' },
    { id: 'controls', label: 'Controls' },
    { id: 'account', label: 'Account' },
  ];

  const handleSaveAndClose = () => {
    onUpdateSettings({ ...settings });
    onClose();
  };

  return (
    <div className="pointer-events-auto relative flex h-full w-full flex-col justify-between gap-2.5 sm:gap-3 overflow-hidden select-none px-1 sm:px-3 py-1 sm:py-2">
      {/* Main Translucent Dark-Blue Glass Settings Panel */}
      <div className="relative flex w-full max-w-3xl flex-1 min-h-0 flex-col lg:mr-auto justify-center">
        <div className="relative flex max-h-full w-full flex-col overflow-hidden rounded-xl border border-cyan-400/45 bg-slate-950/65 backdrop-blur-md shadow-[0_0_32px_rgba(6,182,212,0.2),inset_0_1px_0_rgba(165,243,252,0.18)]">
          {/* Top Cyan Accent Rim */}
          <div className="pointer-events-none h-[1.5px] w-full bg-gradient-to-r from-cyan-400/20 via-cyan-300/85 to-cyan-400/20" />

          {/* 5 Chamfered Tabs Header */}
          <div className="shrink-0 border-b border-cyan-400/25 bg-slate-950/45 px-2.5 sm:px-4 py-2">
            <div className="flex sm:grid sm:grid-cols-5 items-center gap-1.5 overflow-x-auto no-scrollbar">
              {tabs.map((t, tabIdx) => {
                const active = activeTab === t.id;
                const selectSettingsTab = () => {
                  if (t.id !== activeTab) {
                    soundEngine.playTabSwitch(tabIdx);
                    setActiveTab(t.id);
                  }
                };
                if (active) {
                  return (
                    <div
                      key={t.id}
                      style={{ clipPath: SETTINGS_TAB_CHAMFER_CLIP }}
                      className="shrink-0 bg-gradient-to-r from-cyan-300 via-sky-300 to-cyan-200 p-[1.5px] shadow-[0_0_16px_rgba(34,211,238,0.55)]"
                    >
                      <button
                        type="button"
                        onClick={selectSettingsTab}
                        style={{ clipPath: SETTINGS_TAB_CHAMFER_CLIP }}
                        className="flex h-8 sm:h-9 w-full min-w-[82px] items-center justify-center bg-gradient-to-r from-[#07337a] via-[#0c66d4] to-[#0ea5e9] px-4 font-display text-xs sm:text-sm font-bold tracking-wide text-white cursor-pointer whitespace-nowrap"
                      >
                        {t.label}
                      </button>
                    </div>
                  );
                }

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={selectSettingsTab}
                    style={{ clipPath: SETTINGS_TAB_CHAMFER_CLIP }}
                    className="flex h-8 sm:h-9 shrink-0 min-w-[78px] items-center justify-center px-3 font-display text-xs sm:text-sm font-medium tracking-wide text-slate-200/85 transition hover:bg-cyan-400/12 hover:text-white cursor-pointer whitespace-nowrap"
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Tab Body */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 sm:px-6 py-4 sm:py-5">
            {/* 1. GAME TAB (2-column grid matching reference) */}
            {activeTab === 'game' && (
              <div className="relative grid grid-cols-1 md:grid-cols-2 gap-y-3 md:gap-x-8 items-start">
                {/* Subtle vertical center divider on md+ */}
                <div className="pointer-events-none hidden md:block absolute left-1/2 top-1 bottom-1 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-cyan-400/25 to-transparent" />

                {/* Left Column: Selects & Volume Sliders */}
                <div className="space-y-3">
                  <SettingsRow
                    icon={<Monitor className="h-4 w-4" />}
                    label="Graphics Quality"
                  >
                    <SettingsSelectControl
                      ariaLabel="Graphics Quality"
                      value={settings.graphicsQuality}
                      options={[
                        { value: 'low', label: 'Low' },
                        { value: 'medium', label: 'Medium' },
                        { value: 'high', label: 'High' },
                      ]}
                      onChange={(val) =>
                        onUpdateSettings({
                          graphicsQuality: val as 'low' | 'medium' | 'high',
                        })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Gauge className="h-4 w-4" />}
                    label="FPS Cap"
                  >
                    <SettingsSelectControl
                      ariaLabel="FPS Cap"
                      value={settings.fpsCap}
                      options={[
                        { value: 30, label: '30 FPS' },
                        { value: 60, label: '60 FPS' },
                      ]}
                      onChange={(val) =>
                        onUpdateSettings({
                          fpsCap: parseInt(val, 10) === 30 ? 30 : 60,
                        })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Music className="h-4 w-4" />}
                    label="Music Volume"
                  >
                    <SettingsCyanSlider
                      ariaLabel="Music Volume"
                      min={0}
                      max={100}
                      step={5}
                      value={settings.musicVolume}
                      onChange={(musicVolume) =>
                        onUpdateSettings({ musicVolume })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Volume2 className="h-4 w-4" />}
                    label="SFX Volume"
                  >
                    <SettingsCyanSlider
                      ariaLabel="SFX Volume"
                      min={0}
                      max={100}
                      step={5}
                      value={settings.sfxVolume}
                      onChange={(sfxVolume) => onUpdateSettings({ sfxVolume })}
                    />
                  </SettingsRow>
                </div>

                {/* Right Column: Glowing ON/OFF Pill Toggles */}
                <div className="space-y-3 pt-2 border-t border-cyan-400/15 md:pt-0 md:border-t-0">
                  <SettingsRow
                    icon={<Crosshair className="h-4 w-4" />}
                    label="Auto Aim"
                  >
                    <SettingsToggleSwitch
                      checked={settings.aimAssist}
                      label="Auto Aim"
                      onToggle={() =>
                        onUpdateSettings({ aimAssist: !settings.aimAssist })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Sparkles className="h-4 w-4" />}
                    label="Auto Fire"
                  >
                    <SettingsToggleSwitch
                      checked={settings.autoFire}
                      label="Auto Fire"
                      onToggle={() =>
                        onUpdateSettings({ autoFire: !settings.autoFire })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Eye className="h-4 w-4" />}
                    label="Reduced Motion"
                  >
                    <SettingsToggleSwitch
                      checked={settings.reducedMotion}
                      label="Reduced Motion"
                      onToggle={() =>
                        onUpdateSettings({
                          reducedMotion: !settings.reducedMotion,
                        })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Vibrate className="h-4 w-4" />}
                    label="Vibration"
                  >
                    <SettingsToggleSwitch
                      checked={settings.hapticsEnabled}
                      label="Vibration"
                      onToggle={() =>
                        onUpdateSettings({
                          hapticsEnabled: !settings.hapticsEnabled,
                        })
                      }
                    />
                  </SettingsRow>
                </div>
              </div>
            )}

            {/* 2. GRAPHICS TAB */}
            {activeTab === 'graphics' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'low', title: 'Low', desc: 'Battery Saver' },
                      { id: 'medium', title: 'Medium', desc: 'Balanced' },
                      { id: 'high', title: 'High', desc: 'Max Detail' },
                    ] as const
                  ).map((q) => {
                    const active = settings.graphicsQuality === q.id;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ graphicsQuality: q.id })
                        }
                        className={`rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                          active
                            ? 'border-cyan-300/80 bg-cyan-500/20 text-white shadow-[0_0_16px_rgba(34,211,238,0.25)]'
                            : 'border-cyan-400/20 bg-slate-900/55 text-slate-300 hover:border-cyan-400/45'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                          <span>{q.title}</span>
                          {active && (
                            <Check className="h-3.5 w-3.5 text-cyan-300" />
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          {q.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3 border-t border-cyan-400/15 pt-3">
                  <SettingsRow
                    icon={<Gauge className="h-4 w-4" />}
                    label="FPS Cap"
                    sublabel="30 FPS conserves battery · 60 FPS ultra-smooth"
                  >
                    <div className="flex gap-1.5">
                      {([30, 60] as const).map((fps) => (
                        <button
                          key={fps}
                          type="button"
                          onClick={() => onUpdateSettings({ fpsCap: fps })}
                          className={`h-8 rounded-lg border px-3 font-mono-tabular text-xs font-bold transition cursor-pointer ${
                            settings.fpsCap === fps
                              ? 'border-cyan-300 bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                              : 'border-cyan-400/25 bg-slate-900/70 text-slate-300 hover:border-cyan-400/50'
                          }`}
                        >
                          {fps} FPS
                        </button>
                      ))}
                    </div>
                  </SettingsRow>

                  <SettingsRow
                    icon={<Flame className="h-4 w-4" />}
                    label="Camera Shake"
                    sublabel="Impact tremor intensity during surges"
                  >
                    <SettingsCyanSlider
                      ariaLabel="Camera Shake"
                      min={0}
                      max={100}
                      step={10}
                      value={settings.cameraShakeIntensity}
                      onChange={(cameraShakeIntensity) =>
                        onUpdateSettings({ cameraShakeIntensity })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Eye className="h-4 w-4" />}
                    label="Reduced Motion"
                    sublabel="Minimizes camera shake & UI motion"
                  >
                    <SettingsToggleSwitch
                      checked={settings.reducedMotion}
                      label="Reduced Motion"
                      onToggle={() =>
                        onUpdateSettings({
                          reducedMotion: !settings.reducedMotion,
                        })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Crosshair className="h-4 w-4" />}
                    label="Aim Debug Overlay"
                    sublabel="3D reticle ray, muzzle convergence & hitboxes"
                  >
                    <SettingsToggleSwitch
                      checked={Boolean(settings.aimDebugEnabled)}
                      label="Aim Debug Overlay"
                      onToggle={() =>
                        onUpdateSettings({
                          aimDebugEnabled: !settings.aimDebugEnabled,
                        })
                      }
                    />
                  </SettingsRow>
                </div>
              </div>
            )}

            {/* 3. AUDIO TAB */}
            {activeTab === 'audio' && (
              <div className="space-y-3">
                <SettingsRow
                  icon={
                    settings.muted ? (
                      <VolumeX className="h-4 w-4 text-rose-400" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )
                  }
                  label="Mute Audio"
                  sublabel="Silences hydrophone ambience, sonar & weapons"
                >
                  <SettingsToggleSwitch
                    checked={settings.muted}
                    label="Mute Audio"
                    onToggle={() =>
                      onUpdateSettings({ muted: !settings.muted })
                    }
                  />
                </SettingsRow>

                <div className="space-y-3 border-t border-cyan-400/15 pt-3">
                  <SettingsRow
                    icon={<Volume2 className="h-4 w-4" />}
                    label="Master Volume"
                  >
                    <SettingsCyanSlider
                      ariaLabel="Master Volume"
                      min={0}
                      max={100}
                      step={5}
                      value={settings.masterVolume}
                      onChange={(masterVolume) =>
                        onUpdateSettings({ masterVolume })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Music className="h-4 w-4" />}
                    label="Music Volume"
                  >
                    <SettingsCyanSlider
                      ariaLabel="Music Volume"
                      min={0}
                      max={100}
                      step={5}
                      value={settings.musicVolume}
                      onChange={(musicVolume) =>
                        onUpdateSettings({ musicVolume })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Volume2 className="h-4 w-4" />}
                    label="SFX Volume"
                  >
                    <SettingsCyanSlider
                      ariaLabel="SFX Volume"
                      min={0}
                      max={100}
                      step={5}
                      value={settings.sfxVolume}
                      onChange={(sfxVolume) => onUpdateSettings({ sfxVolume })}
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Sparkles className="h-4 w-4" />}
                    label="UI Volume"
                  >
                    <SettingsCyanSlider
                      ariaLabel="UI Volume"
                      min={0}
                      max={100}
                      step={5}
                      value={settings.uiVolume}
                      onChange={(uiVolume) => onUpdateSettings({ uiVolume })}
                    />
                  </SettingsRow>
                </div>
              </div>
            )}

            {/* 4. CONTROLS TAB */}
            {activeTab === 'controls' && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-y-3 md:gap-x-8">
                  <SettingsRow
                    icon={<Gamepad2 className="h-4 w-4" />}
                    label="Touch Controls"
                  >
                    <SettingsToggleSwitch
                      checked={settings.touchControlsEnabled}
                      label="Touch Controls"
                      onToggle={() =>
                        onUpdateSettings({
                          touchControlsEnabled: !settings.touchControlsEnabled,
                        })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Crosshair className="h-4 w-4" />}
                    label="Auto Aim"
                  >
                    <SettingsToggleSwitch
                      checked={settings.aimAssist}
                      label="Auto Aim"
                      onToggle={() =>
                        onUpdateSettings({ aimAssist: !settings.aimAssist })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Sparkles className="h-4 w-4" />}
                    label="Auto Fire"
                  >
                    <SettingsToggleSwitch
                      checked={settings.autoFire}
                      label="Auto Fire"
                      onToggle={() =>
                        onUpdateSettings({ autoFire: !settings.autoFire })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Gauge className="h-4 w-4" />}
                    label="Joystick Sensitivity"
                  >
                    <SettingsCyanSlider
                      ariaLabel="Joystick Sensitivity"
                      min={50}
                      max={150}
                      step={10}
                      value={settings.joystickSensitivity}
                      onChange={(joystickSensitivity) =>
                        onUpdateSettings({ joystickSensitivity })
                      }
                    />
                  </SettingsRow>

                  <SettingsRow
                    icon={<Gauge className="h-4 w-4" />}
                    label="Joystick Deadzone"
                  >
                    <SettingsCyanSlider
                      ariaLabel="Joystick Deadzone"
                      min={5}
                      max={25}
                      step={5}
                      value={settings.joystickDeadzone}
                      onChange={(joystickDeadzone) =>
                        onUpdateSettings({ joystickDeadzone })
                      }
                    />
                  </SettingsRow>
                </div>

                <div className="border-t border-cyan-400/15 pt-3">
                  <div className="mb-2 text-xs font-semibold text-slate-200">
                    Touch Layout
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          id: 'standard',
                          label: 'Standard',
                          sub: 'Left Stick',
                        },
                        {
                          id: 'minimal',
                          label: 'Compact',
                          sub: 'Minimal Rings',
                        },
                        {
                          id: 'left_handed',
                          label: 'Left-Handed',
                          sub: 'Right Stick',
                        },
                      ] as {
                        id: TouchLayoutPreset;
                        label: string;
                        sub: string;
                      }[]
                    ).map((preset) => {
                      const active = settings.touchLayout === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({ touchLayout: preset.id })
                          }
                          className={`rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                            active
                              ? 'border-cyan-300/80 bg-cyan-500/20 text-white shadow-[0_0_14px_rgba(34,211,238,0.22)]'
                              : 'border-cyan-400/20 bg-slate-900/60 text-slate-300 hover:border-cyan-400/45'
                          }`}
                        >
                          <div className="text-xs font-bold">{preset.label}</div>
                          <div className="mt-0.5 text-[10px] text-slate-400">
                            {preset.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 5. ACCOUNT TAB */}
            {activeTab === 'account' && (
              <div className="space-y-3.5">
                <div className="rounded-xl border border-cyan-400/25 bg-slate-900/55 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
                      <Database className="h-4 w-4 text-cyan-300" />
                      <span>Local Save Status</span>
                    </div>
                    <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Offline Ready
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Fleet progression, unlocked submarines, weapons, medals, and
                    console preferences are stored locally on this device.
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                    <div className="rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1.5">
                      <div className="text-slate-400">Render</div>
                      <div className="font-mono font-bold uppercase text-cyan-200">
                        {settings.graphicsQuality} · {settings.fpsCap} FPS
                      </div>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1.5">
                      <div className="text-slate-400">Audio</div>
                      <div className="font-mono font-bold text-cyan-200">
                        {settings.muted ? 'Muted' : `${settings.masterVolume}%`}
                      </div>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1.5">
                      <div className="text-slate-400">Touch HUD</div>
                      <div className="font-mono font-bold text-cyan-200">
                        {settings.touchControlsEnabled ? 'Enabled' : 'Hidden'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-rose-500/35 bg-rose-950/20 p-4 space-y-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-rose-300">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>Reset Save Data</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">
                      Clears unlocked ships, mission ranks, upgrades, and credits
                      back to the starter state.
                    </p>
                  </div>

                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/45 bg-rose-500/15 px-4 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25 active:scale-[0.99] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset Save Data</span>
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onResetSave();
                          setConfirmReset(false);
                          onClose();
                        }}
                        className="min-h-[40px] rounded-xl bg-rose-500 px-4 text-xs font-bold text-white transition hover:bg-rose-400 active:scale-[0.98] cursor-pointer"
                      >
                        Confirm Wipe
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="min-h-[40px] rounded-xl border border-white/15 bg-slate-900/80 px-4 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom-Right Glowing Cyan-Bordered "Save Settings ✓" Pill Button */}
      <div className="flex w-full shrink-0 items-center justify-end pb-1">
        <div
          style={{ clipPath: SAVE_CTA_CHAMFER_CLIP }}
          className="bg-gradient-to-r from-cyan-300 via-sky-300 to-cyan-200 p-[1.5px] shadow-[0_0_24px_rgba(34,211,238,0.55)]"
        >
          <button
            type="button"
            onClick={handleSaveAndClose}
            style={{ clipPath: SAVE_CTA_CHAMFER_CLIP }}
            className="flex min-h-[40px] sm:min-h-[44px] items-center gap-2 bg-gradient-to-r from-[#072654] via-[#0c4a8a] to-[#0a3668] px-6 sm:px-7 font-display text-xs sm:text-sm font-bold tracking-wide text-white transition hover:brightness-125 active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <span>Save Settings</span>
            <Check className="h-4 w-4 text-cyan-200 stroke-[2.75]" />
          </button>
        </div>
      </div>
    </div>
  );
};
