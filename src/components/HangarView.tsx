import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Coins,
  Flame,
  Gem,
  Lock,
  Shield,
  Sparkles,
} from 'lucide-react';
import {
  SHIP_CATALOG,
  UPGRADE_CATALOG,
  WEAPON_CATALOG,
} from '../game/stages';
import {
  CosmeticId,
  PlayerSaveData,
  PrimaryWeaponId,
  SecondaryWeaponId,
  ShipClassId,
  ShipDefinition,
  UpgradeDefinition,
  UpgradeId,
  WeaponDefinition,
} from '../game/types';
import { soundEngine } from '../game/audio';

interface HangarViewProps {
  save: PlayerSaveData;
  onSelectShip: (id: ShipClassId) => void;
  onUnlockShip: (id: ShipClassId) => void;
  onSelectPrimaryWeapon: (id: PrimaryWeaponId) => void;
  onSelectSecondaryWeapon: (id: SecondaryWeaponId) => void;
  onToggleUpgrade: (id: UpgradeId) => void;
  onUpgradeTier: (id: UpgradeId) => void;
  onSelectCosmetic: (id: CosmeticId) => void;
  onUnlockCosmetic: (id: CosmeticId) => void;
  onPreviewShip: (shipId: ShipClassId, cosmeticId?: CosmeticId) => void;
  onOpenMarket: () => void;
  onClose: () => void;
}

type UpgradeTab = 'weapons' | 'shield' | 'hull' | 'engine';

type WorkshopItem =
  | { kind: 'upgrade'; def: UpgradeDefinition }
  | { kind: 'weapon'; def: WeaponDefinition }
  | { kind: 'ship_engine'; def: ShipDefinition };

interface StatBarSpec {
  label: string;
  pct: number;
  nextPct?: number;
  valueText: string;
}

const TAB_CONFIG: { id: UpgradeTab; label: string }[] = [
  { id: 'weapons', label: 'Weapons' },
  { id: 'shield', label: 'Shield' },
  { id: 'hull', label: 'Hull' },
  { id: 'engine', label: 'Engine' },
];

const WEAPON_UPGRADE_IDS: UpgradeId[] = [
  'cavitation_overcharge',
  'quad_torpedo_salvo',
  'sonar_crit_visor',
];
const SHIELD_UPGRADE_IDS: UpgradeId[] = [
  'voltaic_shield_capacitor',
  'biolume_siphon_array',
];
const HULL_UPGRADE_IDS: UpgradeId[] = [
  'piezo_hull_regen',
  'hadal_pressure_Bulkhead',
];
const ENGINE_UPGRADE_IDS: UpgradeId[] = ['hydro_thruster_coil'];

const CHAMFER_PILL_CLIP =
  'polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%)';
const CHAMFER_CTA_CLIP =
  'polygon(16px 0, calc(100% - 16px) 0, 100% 50%, calc(100% - 16px) 100%, 16px 100%, 0 50%)';

function clampPct(value: number): number {
  return Math.max(8, Math.min(100, Math.round(value)));
}

function findUpgrade(id: UpgradeId): UpgradeDefinition | undefined {
  return UPGRADE_CATALOG.find((u) => u.id === id);
}

function getTierMultiplier(tier: number): number {
  if (tier <= 0) return 0;
  return 1 + (tier - 1) * 0.35;
}

function buildStatBars(
  tab: UpgradeTab,
  item: WorkshopItem,
  save: PlayerSaveData,
  activeShip: ShipDefinition,
): StatBarSpec[] {
  const primary =
    WEAPON_CATALOG.find((w) => w.id === save.equippedPrimaryWeapon) ||
    WEAPON_CATALOG[0];
  const secondary =
    WEAPON_CATALOG.find((w) => w.id === save.equippedSecondaryWeapon) ||
    WEAPON_CATALOG[3];

  if (tab === 'weapons' && item.kind === 'weapon') {
    const w = item.def;
    const isPrimary = w.slot === 'primary';
    const dmgScore = isPrimary ? w.damage * 2.4 : w.damage * 0.72;
    const rangeScore = w.projectileSpeed * 0.62 + w.lockBonus * 12;
    const rateScore = isPrimary
      ? (1 / Math.max(0.06, w.cooldownSeconds)) * 7.2
      : (1 / Math.max(1.8, w.cooldownSeconds)) * 185;
    return [
      {
        label: 'Damage',
        pct: clampPct(dmgScore),
        valueText: `${w.damage}`,
      },
      {
        label: 'Range',
        pct: clampPct(rangeScore),
        valueText: `${w.projectileSpeed} m/s`,
      },
      {
        label: 'Fire Rate',
        pct: clampPct(rateScore),
        valueText: isPrimary
          ? `${(1 / Math.max(0.05, w.cooldownSeconds)).toFixed(1)}/s`
          : `${w.cooldownSeconds}s CD`,
      },
    ];
  }

  if (tab === 'weapons' && item.kind === 'upgrade') {
    const u = item.def;
    const tier = save.ownedUpgrades.includes(u.id)
      ? save.upgradeTiers[u.id] || 1
      : 0;
    const nextTier = Math.min(u.maxTier, tier + 1);
    const dmgBase =
      primary.damage * activeShip.cannonDamageMult * 1.9 +
      secondary.damage * activeShip.secondaryDamageMult * 0.28;
    const rangeBase = primary.projectileSpeed * 0.56 + activeShip.sonarDurationBonus * 8;
    const rateBase = activeShip.fireRateMult * 52;

    const evalWeaponMetrics = (t: number) => {
      const mult = getTierMultiplier(t);
      if (u.id === 'cavitation_overcharge') {
        return {
          dmg: dmgBase + 16 * mult,
          rng: rangeBase + 14 * mult,
          rate: rateBase + 10 * mult,
        };
      }
      if (u.id === 'quad_torpedo_salvo') {
        return {
          dmg: dmgBase + 12 * mult,
          rng: rangeBase + 18 * mult,
          rate: rateBase + 16 * mult,
        };
      }
      return {
        dmg: dmgBase + 15 * mult,
        rng: rangeBase + 22 * mult,
        rate: rateBase + 7 * mult,
      };
    };

    const curr = evalWeaponMetrics(tier);
    const next = tier < u.maxTier ? evalWeaponMetrics(nextTier) : undefined;
    return [
      {
        label: 'Damage',
        pct: clampPct(curr.dmg),
        nextPct: next ? clampPct(next.dmg) : undefined,
        valueText: `${Math.round(curr.dmg)}`,
      },
      {
        label: 'Range',
        pct: clampPct(curr.rng),
        nextPct: next ? clampPct(next.rng) : undefined,
        valueText: `${Math.round(curr.rng)}%`,
      },
      {
        label: 'Fire Rate',
        pct: clampPct(curr.rate),
        nextPct: next ? clampPct(next.rate) : undefined,
        valueText: `${Math.round(curr.rate)}%`,
      },
    ];
  }

  if (tab === 'shield' && item.kind === 'upgrade') {
    const u = item.def;
    const tier = save.ownedUpgrades.includes(u.id)
      ? save.upgradeTiers[u.id] || 1
      : 0;
    const nextTier = Math.min(u.maxTier, tier + 1);

    const evalShield = (t: number) => {
      const mult = getTierMultiplier(t);
      const cap =
        activeShip.baseShield +
        (u.id === 'voltaic_shield_capacitor' ? 40 * mult : 16 * mult);
      const regen =
        42 + (u.id === 'voltaic_shield_capacitor' ? 24 * mult : 22 * mult);
      const stability =
        38 +
        activeShip.pressureResistancePct * 0.45 +
        (u.id === 'biolume_siphon_array' ? 18 * mult : 12 * mult);
      return { cap, regen, stability };
    };

    const curr = evalShield(tier);
    const next = tier < u.maxTier ? evalShield(nextTier) : undefined;
    return [
      {
        label: 'Capacity',
        pct: clampPct((curr.cap / 340) * 100),
        nextPct: next ? clampPct((next.cap / 340) * 100) : undefined,
        valueText: `${Math.round(curr.cap)} SP`,
      },
      {
        label: 'Regen',
        pct: clampPct(curr.regen),
        nextPct: next ? clampPct(next.regen) : undefined,
        valueText: `${Math.round(curr.regen)}%`,
      },
      {
        label: 'Stability',
        pct: clampPct(curr.stability),
        nextPct: next ? clampPct(next.stability) : undefined,
        valueText: `${Math.round(curr.stability)}%`,
      },
    ];
  }

  if (tab === 'hull' && item.kind === 'upgrade') {
    const u = item.def;
    const tier = save.ownedUpgrades.includes(u.id)
      ? save.upgradeTiers[u.id] || 1
      : 0;
    const nextTier = Math.min(u.maxTier, tier + 1);

    const evalHull = (t: number) => {
      const mult = getTierMultiplier(t);
      const armor =
        activeShip.baseHull +
        (u.id === 'piezo_hull_regen' ? 35 * mult : 25 * mult);
      const pressure =
        activeShip.pressureResistancePct +
        (u.id === 'hadal_pressure_Bulkhead' ? 28 * mult : 18 * mult);
      const integrity = 48 + 18 * mult;
      return { armor, pressure: Math.min(96, pressure), integrity };
    };

    const curr = evalHull(tier);
    const next = tier < u.maxTier ? evalHull(nextTier) : undefined;
    return [
      {
        label: 'Armor',
        pct: clampPct((curr.armor / 360) * 100),
        nextPct: next ? clampPct((next.armor / 360) * 100) : undefined,
        valueText: `${Math.round(curr.armor)} HP`,
      },
      {
        label: 'Pressure Res',
        pct: clampPct(curr.pressure),
        nextPct: next ? clampPct(next.pressure) : undefined,
        valueText: `${Math.round(curr.pressure)}%`,
      },
      {
        label: 'Integrity',
        pct: clampPct(curr.integrity),
        nextPct: next ? clampPct(next.integrity) : undefined,
        valueText: `${Math.round(curr.integrity)}%`,
      },
    ];
  }

  // Engine tab (hydro_thruster_coil or activeShip thruster preview)
  if (item.kind === 'upgrade') {
    const u = item.def;
    const tier = save.ownedUpgrades.includes(u.id)
      ? save.upgradeTiers[u.id] || 1
      : 0;
    const nextTier = Math.min(u.maxTier, tier + 1);

    const evalEngine = (t: number) => {
      const mult = getTierMultiplier(t);
      const thrust = activeShip.baseSpeed * (1 + 0.14 * mult);
      const agility = activeShip.turnRateMult * 58 + 14 * mult;
      const boost = activeShip.accelerationMult * 54 + 18 * mult;
      return { thrust, agility, boost };
    };

    const curr = evalEngine(tier);
    const next = tier < u.maxTier ? evalEngine(nextTier) : undefined;
    return [
      {
        label: 'Thrust',
        pct: clampPct((curr.thrust / 40) * 100),
        nextPct: next ? clampPct((next.thrust / 40) * 100) : undefined,
        valueText: `${curr.thrust.toFixed(1)} m/s`,
      },
      {
        label: 'Agility',
        pct: clampPct(curr.agility),
        nextPct: next ? clampPct(next.agility) : undefined,
        valueText: `${Math.round(curr.agility)}%`,
      },
      {
        label: 'Boost',
        pct: clampPct(curr.boost),
        nextPct: next ? clampPct(next.boost) : undefined,
        valueText: `${Math.round(curr.boost)}%`,
      },
    ];
  }

  const ship = item.kind === 'ship_engine' ? item.def : activeShip;
  return [
    {
      label: 'Thrust',
      pct: clampPct((ship.baseSpeed / 36) * 100),
      valueText: `${ship.baseSpeed.toFixed(1)} m/s`,
    },
    {
      label: 'Agility',
      pct: clampPct(ship.turnRateMult * 64),
      valueText: `${Math.round(ship.turnRateMult * 100)}%`,
    },
    {
      label: 'Boost',
      pct: clampPct(ship.accelerationMult * 64),
      valueText: `${Math.round(ship.accelerationMult * 100)}%`,
    },
  ];
}

const UpgradeArtwork: React.FC<{ tab: UpgradeTab; accentHex: string }> = ({
  tab,
  accentHex,
}) => {
  if (tab === 'weapons') {
    return (
      <svg
        viewBox="0 0 220 180"
        className="h-40 w-48 sm:h-44 sm:w-52 drop-shadow-[0_14px_26px_rgba(34,211,238,0.4)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="wpnMetal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="45%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="wpnNavy" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e3a5f" />
            <stop offset="100%" stopColor="#091526" />
          </linearGradient>
          <radialGradient id="wpnGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="45%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Turret Pedestal */}
        <path
          d="M84 148 L136 148 L128 124 L92 124 Z"
          fill="url(#wpnNavy)"
          stroke="#38bdf8"
          strokeWidth="1.5"
          strokeOpacity="0.55"
        />
        <rect
          x="74"
          y="146"
          width="72"
          height="10"
          rx="4"
          fill="#0f172a"
          stroke="#22d3ee"
          strokeOpacity="0.45"
        />
        {/* Rear Chassis */}
        <path
          d="M95 54 L166 36 L192 62 L182 104 L112 124 L82 98 Z"
          fill="url(#wpnMetal)"
          stroke="#64748b"
          strokeWidth="1.5"
        />
        <path
          d="M110 60 L162 46 L178 66 L168 88 L118 102 Z"
          fill="url(#wpnNavy)"
          stroke="#38bdf8"
          strokeOpacity="0.6"
        />
        {/* Upper Cooling Fins & Energy Core */}
        <path
          d="M124 44 L152 36 L164 46 L136 56 Z"
          fill="#22d3ee"
          fillOpacity="0.85"
        />
        <path
          d="M126 74 L164 62 L166 70 L128 82 Z"
          fill={accentHex}
          fillOpacity="0.9"
        />
        {/* Twin Heavy Barrels */}
        <path
          d="M42 84 L118 62 L126 76 L50 98 Z"
          fill="url(#wpnMetal)"
          stroke="#94a3b8"
          strokeWidth="1.2"
        />
        <path
          d="M66 102 L144 78 L152 94 L74 118 Z"
          fill="url(#wpnMetal)"
          stroke="#94a3b8"
          strokeWidth="1.2"
        />
        {/* Cyan Barrel Coils */}
        <path d="M72 78 L98 70 L101 76 L75 84 Z" fill="#38bdf8" />
        <path d="M96 96 L124 87 L127 93 L99 102 Z" fill="#38bdf8" />
        {/* Muzzle Caps & Plasma Glow */}
        <ellipse
          cx="45"
          cy="91"
          rx="9"
          ry="11"
          fill="#0f172a"
          stroke="#38bdf8"
          strokeWidth="2"
        />
        <circle cx="45" cy="91" r="14" fill="url(#wpnGlow)" />
        <ellipse
          cx="69"
          cy="110"
          rx="10"
          ry="12"
          fill="#0f172a"
          stroke="#38bdf8"
          strokeWidth="2"
        />
        <circle cx="69" cy="110" r="15" fill="url(#wpnGlow)" />
      </svg>
    );
  }

  if (tab === 'shield') {
    return (
      <svg
        viewBox="0 0 220 180"
        className="h-40 w-48 sm:h-44 sm:w-52 drop-shadow-[0_14px_26px_rgba(34,211,238,0.4)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="shdBody" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="50%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#091526" />
          </linearGradient>
          <radialGradient id="shdCore" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ecfeff" />
            <stop offset="55%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Outer Energy Hex Field */}
        <polygon
          points="110,16 172,46 172,118 110,148 48,118 48,46"
          fill="none"
          stroke="#22d3ee"
          strokeWidth="2"
          strokeDasharray="10 6"
          strokeOpacity="0.7"
        />
        <polygon
          points="110,26 162,52 162,112 110,138 58,112 58,52"
          fill="url(#shdBody)"
          stroke="#38bdf8"
          strokeWidth="2"
        />
        {/* Inner Emitter Frame */}
        <polygon
          points="110,42 146,60 146,104 110,122 74,104 74,60"
          fill="#061428"
          stroke={accentHex}
          strokeWidth="2"
        />
        {/* Rotating Flux Rings */}
        <circle
          cx="110"
          cy="82"
          r="28"
          fill="none"
          stroke="#7dd3fc"
          strokeWidth="2.5"
          strokeDasharray="18 8"
        />
        <circle cx="110" cy="82" r="26" fill="url(#shdCore)" />
        <polygon
          points="110,62 126,82 110,102 94,82"
          fill="#e0f2fe"
          stroke="#38bdf8"
          strokeWidth="1.5"
        />
      </svg>
    );
  }

  if (tab === 'hull') {
    return (
      <svg
        viewBox="0 0 220 180"
        className="h-40 w-48 sm:h-44 sm:w-52 drop-shadow-[0_14px_26px_rgba(34,211,238,0.38)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="hullPlate" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="45%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        {/* Outer Reactive Armor Plate */}
        <path
          d="M44 36 L110 20 L176 36 L168 112 L110 152 L52 112 Z"
          fill="url(#hullPlate)"
          stroke="#64748b"
          strokeWidth="2"
        />
        {/* Layered Bulkhead Ribs */}
        <path
          d="M58 46 L110 34 L162 46 L156 104 L110 138 L64 104 Z"
          fill="#0b1f38"
          stroke="#38bdf8"
          strokeWidth="1.8"
          strokeOpacity="0.75"
        />
        {/* Center Spine Conduit */}
        <path
          d="M110 36 L110 138"
          stroke="#22d3ee"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M64 76 L156 76"
          stroke={accentHex}
          strokeWidth="2.5"
          strokeOpacity="0.85"
        />
        {/* Reinforced Rivet Nodes */}
        {[
          [72, 54],
          [148, 54],
          [76, 100],
          [144, 100],
        ].map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r="4"
            fill="#22d3ee"
            stroke="#0f172a"
            strokeWidth="1.5"
          />
        ))}
        {/* Core Crest */}
        <polygon
          points="110,58 130,76 110,98 90,76"
          fill="#164e63"
          stroke="#67e8f9"
          strokeWidth="2"
        />
      </svg>
    );
  }

  // Engine Thruster Turbine
  return (
    <svg
      viewBox="0 0 220 180"
      className="h-40 w-48 sm:h-44 sm:w-52 drop-shadow-[0_14px_26px_rgba(34,211,238,0.42)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="engCasing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="50%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#091526" />
        </linearGradient>
        <linearGradient id="engPlume" x1="100%" y1="50%" x2="0%" y2="50%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="45%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Ion Exhaust Plume */}
      <path d="M24 90 L92 66 L92 114 Z" fill="url(#engPlume)" />
      {/* Upper & Lower Vector Fins */}
      <path
        d="M84 48 L154 34 L170 54 L94 64 Z"
        fill="url(#engCasing)"
        stroke="#38bdf8"
        strokeWidth="1.4"
      />
      <path
        d="M84 132 L154 146 L170 126 L94 116 Z"
        fill="url(#engCasing)"
        stroke="#38bdf8"
        strokeWidth="1.4"
      />
      {/* Main Turbine Barrel */}
      <rect
        x="78"
        y="56"
        width="96"
        height="68"
        rx="16"
        fill="url(#engCasing)"
        stroke="#64748b"
        strokeWidth="2"
      />
      {/* Glowing Magnetic Coils */}
      <rect x="96" y="60" width="8" height="60" rx="3" fill="#22d3ee" />
      <rect x="116" y="60" width="8" height="60" rx="3" fill={accentHex} />
      <rect x="136" y="60" width="8" height="60" rx="3" fill="#38bdf8" />
      {/* Nozzle Ring */}
      <ellipse
        cx="78"
        cy="90"
        rx="14"
        ry="30"
        fill="#082f49"
        stroke="#67e8f9"
        strokeWidth="2.5"
      />
      <ellipse cx="78" cy="90" rx="7" ry="18" fill="#e0f2fe" />
    </svg>
  );
};

export const HangarView: React.FC<HangarViewProps> = ({
  save,
  onSelectPrimaryWeapon,
  onSelectSecondaryWeapon,
  onToggleUpgrade,
  onUpgradeTier,
  onOpenMarket,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<UpgradeTab>('weapons');
  const [selectedByTab, setSelectedByTab] = useState<Record<UpgradeTab, string>>({
    weapons: 'cavitation_overcharge',
    shield: 'voltaic_shield_capacitor',
    hull: 'piezo_hull_regen',
    engine: 'hydro_thruster_coil',
  });

  const activeShip =
    SHIP_CATALOG.find((s) => s.id === save.selectedShip) || SHIP_CATALOG[0];

  const tabItems: WorkshopItem[] = useMemo(() => {
    if (activeTab === 'weapons') {
      const upgrades = WEAPON_UPGRADE_IDS.map((id) => findUpgrade(id))
        .filter((u): u is UpgradeDefinition => Boolean(u))
        .map((def): WorkshopItem => ({ kind: 'upgrade', def }));
      const weapons = WEAPON_CATALOG.map(
        (def): WorkshopItem => ({ kind: 'weapon', def }),
      );
      return [...upgrades, ...weapons];
    }
    if (activeTab === 'shield') {
      return SHIELD_UPGRADE_IDS.map((id) => findUpgrade(id))
        .filter((u): u is UpgradeDefinition => Boolean(u))
        .map((def): WorkshopItem => ({ kind: 'upgrade', def }));
    }
    if (activeTab === 'hull') {
      return HULL_UPGRADE_IDS.map((id) => findUpgrade(id))
        .filter((u): u is UpgradeDefinition => Boolean(u))
        .map((def): WorkshopItem => ({ kind: 'upgrade', def }));
    }
    const engineUpgrades = ENGINE_UPGRADE_IDS.map((id) => findUpgrade(id))
      .filter((u): u is UpgradeDefinition => Boolean(u))
      .map((def): WorkshopItem => ({ kind: 'upgrade', def }));
    return [...engineUpgrades, { kind: 'ship_engine', def: activeShip }];
  }, [activeTab, activeShip]);

  const currentIndex = useMemo(() => {
    const selectedId = selectedByTab[activeTab];
    const idx = tabItems.findIndex((item) => item.def.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [activeTab, selectedByTab, tabItems]);

  const activeItem = tabItems[currentIndex] || tabItems[0];

  const selectItemId = (id: string) => {
    setSelectedByTab((prev) => ({ ...prev, [activeTab]: id }));
  };

  const stepItem = (delta: number) => {
    if (tabItems.length <= 1) return;
    const nextIdx = (currentIndex + delta + tabItems.length) % tabItems.length;
    selectItemId(tabItems[nextIdx].def.id);
  };

  const statBars = useMemo(
    () => buildStatBars(activeTab, activeItem, save, activeShip),
    [activeTab, activeItem, save, activeShip],
  );

  // Derive item status, cost, and primary/secondary actions
  let itemTitle = activeItem.def.name;
  let itemSubTag = '';
  let levelBadge: React.ReactNode = null;
  let equipToggleButton: React.ReactNode = null;
  let costCredit = 0;
  let costMaterial = 0;
  let costStatusText: string | null = null;
  let ctaLabel = 'Upgrade';
  let ctaDisabled = false;
  let ctaTone: 'gold' | 'cyan' | 'muted' = 'gold';
  let nextHintText = '';
  let handlePrimaryCta = () => {};

  if (activeItem.kind === 'upgrade') {
    const upg = activeItem.def;
    const isOwned = save.ownedUpgrades.includes(upg.id);
    const isEquipped = save.activeUpgrades.includes(upg.id);
    const currentTier = isOwned ? save.upgradeTiers[upg.id] || 1 : 0;
    const isMax = isOwned && currentTier >= upg.maxTier;
    const slotsFull =
      !isEquipped && save.activeUpgrades.length >= activeShip.moduleCapacity;

    itemSubTag = upg.shortTag;
    levelBadge = (
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="font-mono text-sm sm:text-base font-bold text-white">
          Lv.{' '}
          <span className="text-amber-300">
            {currentTier} / {upg.maxTier}
          </span>
        </span>
        <span className="rounded-full border border-cyan-400/25 bg-slate-950/60 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-200">
          Slots {save.activeUpgrades.length}/{activeShip.moduleCapacity}
        </span>
      </div>
    );

    if (isOwned) {
      equipToggleButton = (
        <button
          onClick={() => onToggleUpgrade(upg.id)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
            isEquipped
              ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
              : slotsFull
                ? 'border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                : 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
          }`}
        >
          {isEquipped ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Active Module · Unequip</span>
            </>
          ) : (
            <span>{slotsFull ? 'Swap into Active Slot' : 'Equip Module'}</span>
          )}
        </button>
      );
    }

    if (!isOwned) {
      costCredit = upg.cost;
      costMaterial = 0;
      const canAfford = save.salvageCredits >= costCredit;
      ctaLabel = 'Upgrade';
      ctaDisabled = !canAfford;
      ctaTone = canAfford ? 'gold' : 'muted';
      nextHintText = `Install Lv. 1 · ${upg.statSummary}`;
      handlePrimaryCta = () => {
        if (canAfford) onToggleUpgrade(upg.id);
      };
    } else if (!isMax) {
      costCredit = Math.round(upg.cost * 0.65 * currentTier);
      costMaterial = Math.max(1, currentTier);
      const canAfford =
        save.salvageCredits >= costCredit &&
        save.abyssalMaterials >= costMaterial;
      ctaLabel = 'Upgrade';
      ctaDisabled = !canAfford;
      ctaTone = canAfford ? 'gold' : 'muted';
      nextHintText = `Next Lv. ${currentTier + 1} · ${upg.statSummary}`;
      handlePrimaryCta = () => {
        if (canAfford) onUpgradeTier(upg.id);
      };
    } else {
      costStatusText = 'Max Tier';
      ctaLabel = 'Maxed';
      ctaDisabled = true;
      ctaTone = 'muted';
      nextHintText = `Mastered · ${upg.statSummary}`;
    }
  } else if (activeItem.kind === 'weapon') {
    const wpn = activeItem.def;
    const isOwned = save.ownedWeapons.includes(wpn.id);
    const isEquipped =
      save.equippedPrimaryWeapon === wpn.id ||
      save.equippedSecondaryWeapon === wpn.id;

    itemSubTag = wpn.shortTag;
    levelBadge = (
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`font-mono text-sm sm:text-base font-bold ${
            isEquipped
              ? 'text-amber-300'
              : isOwned
                ? 'text-cyan-300'
                : 'text-slate-300'
          }`}
        >
          {isEquipped
            ? 'Equipped · Active'
            : isOwned
              ? 'Owned · Standby'
              : 'Locked · Market'}
        </span>
      </div>
    );

    if (isOwned && !isEquipped) {
      equipToggleButton = (
        <button
          onClick={() =>
            wpn.slot === 'primary'
              ? onSelectPrimaryWeapon(wpn.id as PrimaryWeaponId)
              : onSelectSecondaryWeapon(wpn.id as SecondaryWeaponId)
          }
          className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/45 bg-cyan-500/15 px-3 py-1 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25 transition cursor-pointer"
        >
          <span>Equip {wpn.slot === 'primary' ? 'Primary' : 'Torpedo'}</span>
        </button>
      );
    }

    if (isEquipped) {
      costStatusText = 'Active Bay';
      ctaLabel = 'Equipped';
      ctaDisabled = true;
      ctaTone = 'muted';
      nextHintText = wpn.statSummary;
    } else if (isOwned) {
      costStatusText = 'Owned';
      ctaLabel = 'Equip';
      ctaDisabled = false;
      ctaTone = 'gold';
      nextHintText = wpn.statSummary;
      handlePrimaryCta = () =>
        wpn.slot === 'primary'
          ? onSelectPrimaryWeapon(wpn.id as PrimaryWeaponId)
          : onSelectSecondaryWeapon(wpn.id as SecondaryWeaponId);
    } else {
      costCredit = wpn.costCredits;
      costMaterial = wpn.costMaterials;
      ctaLabel = 'Market';
      ctaDisabled = false;
      ctaTone = 'cyan';
      nextHintText = `Unlock weapon in Abyssal Market · ${wpn.statSummary}`;
      handlePrimaryCta = onOpenMarket;
    }
  } else {
    const ship = activeItem.def;
    itemTitle = `${ship.name} · Thrusters`;
    itemSubTag = ship.boostSignatureLabel;
    levelBadge = (
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm sm:text-base font-bold text-amber-300">
          Tier {ship.tier} · Active Hull
        </span>
      </div>
    );
    equipToggleButton = (
      <button
        onClick={() =>
          window.dispatchEvent(
            new CustomEvent('pelagic-hangar-camera', {
              detail: { action: 'testThrusters' },
            }),
          )
        }
        className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/45 bg-cyan-500/15 px-3 py-1 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25 transition cursor-pointer"
      >
        <Flame className="h-3.5 w-3.5 text-cyan-300" />
        <span>Test Thrusters</span>
      </button>
    );
    costStatusText = 'Active Drive';
    ctaLabel = 'Market';
    ctaDisabled = false;
    ctaTone = 'cyan';
    nextHintText = `${ship.roleTitle} · ${ship.evadeSignatureLabel}`;
    handlePrimaryCta = onOpenMarket;
  }

  const canAffordCost =
    save.salvageCredits >= costCredit && save.abyssalMaterials >= costMaterial;
  const itemAccentHex = activeItem.def.accentColor;

  return (
    <div className="h-full w-full flex flex-col justify-center px-1 sm:px-3 py-1 sm:py-2 overflow-y-auto no-scrollbar">
      <style>{`
        @keyframes pvHangarFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-7px); }
        }
        .pv-hangar-float {
          animation: pvHangarFloat 4.2s ease-in-out infinite;
        }
      `}</style>

      <div className="mx-auto w-full max-w-5xl flex flex-col gap-2.5 sm:gap-3">
        {/* Top Row: Category Tabs (Weapons | Shield | Hull | Engine) + Mobile Back */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {TAB_CONFIG.map((tab, tabIdx) => {
              const isActive = activeTab === tab.id;
              const selectTab = () => {
                if (tab.id !== activeTab) {
                  soundEngine.playTabSwitch(tabIdx);
                  setActiveTab(tab.id);
                }
              };
              if (isActive) {
                return (
                  <div
                    key={tab.id}
                    style={{ clipPath: CHAMFER_PILL_CLIP }}
                    className="bg-gradient-to-r from-cyan-300 via-sky-300 to-cyan-200 p-[1.5px] shadow-[0_0_20px_rgba(34,211,238,0.6)]"
                  >
                    <button
                      onClick={selectTab}
                      style={{ clipPath: CHAMFER_PILL_CLIP }}
                      className="min-h-[38px] sm:min-h-[42px] bg-gradient-to-r from-[#07306f] via-[#0c5ac2] to-[#0891b2] px-5 sm:px-7 py-1.5 font-display text-xs sm:text-sm font-bold tracking-wide text-white cursor-pointer transition"
                    >
                      {tab.label}
                    </button>
                  </div>
                );
              }
              return (
                <button
                  key={tab.id}
                  onClick={selectTab}
                  style={{ clipPath: CHAMFER_PILL_CLIP }}
                  className="min-h-[38px] sm:min-h-[42px] bg-slate-950/65 hover:bg-slate-900/85 border border-cyan-400/15 px-4 sm:px-6 py-1.5 font-display text-xs sm:text-sm font-semibold tracking-wide text-slate-300 hover:text-white cursor-pointer transition"
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            onClick={onClose}
            className="sm:hidden inline-flex items-center gap-1 rounded-full border border-cyan-400/30 bg-slate-950/75 px-3 py-1.5 text-[11px] font-semibold text-cyan-200 active:scale-95 transition cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Lobby</span>
          </button>
        </div>

        {/* Main Center Glass Showcase Card + Right Action Block */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-stretch">
          {/* Center Dark-Cyan Glass Showcase Card */}
          <div className="lg:col-span-9 relative rounded-2xl border border-cyan-400/25 bg-[#04182b]/78 backdrop-blur-xl shadow-[0_18px_50px_rgba(2,12,28,0.82)] overflow-hidden">
            {/* Subtle Top Specular Line */}
            <div className="pointer-events-none absolute inset-x-6 top-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent" />

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-5 items-center p-4 sm:p-6">
              {/* Left Visual Bay (Holographic Platform Rings + Artwork + Item Stepper) */}
              <div className="md:col-span-5 relative flex flex-col items-center justify-center py-2">
                <div className="relative flex h-48 sm:h-52 w-full items-center justify-center">
                  {/* Ambient Cyan Halo */}
                  <div
                    className="pointer-events-none absolute h-40 w-40 rounded-full blur-2xl opacity-35"
                    style={{ backgroundColor: itemAccentHex }}
                  />

                  {/* Concentric Holographic Platform Rings */}
                  <div className="pointer-events-none absolute bottom-3 h-16 w-48 sm:w-52 rounded-[100%] border border-cyan-300/50 bg-cyan-500/10 shadow-[0_0_26px_rgba(34,211,238,0.4)]" />
                  <div className="pointer-events-none absolute bottom-4 h-12 w-36 sm:w-40 rounded-[100%] border border-cyan-200/70 bg-cyan-400/15" />
                  <div className="pointer-events-none absolute bottom-5 h-7 w-24 rounded-[100%] bg-cyan-300/25 blur-sm" />

                  {/* Prev / Next Item Selector Arrows */}
                  {tabItems.length > 1 && (
                    <>
                      <button
                        onClick={() => stepItem(-1)}
                        aria-label="Previous upgrade item"
                        className="absolute left-0 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-cyan-400/30 bg-slate-950/75 text-cyan-200 hover:border-cyan-300 hover:text-white active:scale-95 transition cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => stepItem(1)}
                        aria-label="Next upgrade item"
                        className="absolute right-0 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-cyan-400/30 bg-slate-950/75 text-cyan-200 hover:border-cyan-300 hover:text-white active:scale-95 transition cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </>
                  )}

                  {/* Floating Category Artwork */}
                  <div className="pv-hangar-float relative z-[1] -translate-y-2">
                    <UpgradeArtwork tab={activeTab} accentHex={itemAccentHex} />
                  </div>
                </div>

                {/* Compact Item Selector Chips when tab has multiple items */}
                {tabItems.length > 1 && (
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 max-w-full">
                    {tabItems.map((item) => {
                      const selected = item.def.id === activeItem.def.id;
                      const shortLabel =
                        item.kind === 'ship_engine'
                          ? item.def.name
                          : item.def.name.split(' ').slice(0, 2).join(' ');
                      const isOwned =
                        item.kind === 'upgrade'
                          ? save.ownedUpgrades.includes(item.def.id)
                          : item.kind === 'weapon'
                            ? save.ownedWeapons.includes(item.def.id)
                            : true;
                      return (
                        <button
                          key={item.def.id}
                          onClick={() => selectItemId(item.def.id)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition cursor-pointer ${
                            selected
                              ? 'border-cyan-300 bg-cyan-400/20 text-white shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                              : isOwned
                                ? 'border-white/15 bg-slate-950/60 text-slate-300 hover:border-cyan-400/40 hover:text-white'
                                : 'border-white/10 bg-slate-950/40 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {!isOwned && <Lock className="h-2.5 w-2.5 opacity-75" />}
                          <span>{shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right Details Column (Name, Gold Lv., 3 Cyan Stat Bars, Equip Toggle) */}
              <div className="md:col-span-7 flex flex-col gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-300/90">
                    <Shield className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                    <span className="truncate">{itemSubTag}</span>
                  </div>
                  <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold tracking-wide text-white truncate">
                    {itemTitle}
                  </h2>
                  <div className="mt-1">{levelBadge}</div>
                </div>

                <div className="h-px w-full bg-gradient-to-r from-cyan-400/35 via-cyan-300/10 to-transparent" />

                {/* 3 Glowing Cyan Stat Progress Bars */}
                <div className="space-y-2.5">
                  {statBars.map((bar) => (
                    <div
                      key={bar.label}
                      className="grid grid-cols-12 items-center gap-2.5"
                    >
                      <span className="col-span-4 sm:col-span-3 text-xs sm:text-sm font-medium text-slate-200 truncate">
                        {bar.label}
                      </span>
                      <div className="col-span-6 sm:col-span-7 relative h-3 overflow-hidden rounded-full border border-cyan-400/25 bg-slate-950/80">
                        {bar.nextPct !== undefined && bar.nextPct > bar.pct && (
                          <div
                            className="absolute inset-y-0 left-0 rounded-full bg-amber-300/45 transition-all duration-300"
                            style={{ width: `${bar.nextPct}%` }}
                          />
                        )}
                        <div
                          className="relative h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.65)] transition-all duration-300"
                          style={{ width: `${bar.pct}%` }}
                        />
                      </div>
                      <span className="col-span-2 text-right font-mono text-[11px] font-bold text-cyan-200 tabular-nums whitespace-nowrap">
                        {bar.valueText}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="text-xs leading-relaxed text-slate-300/90">
                  {activeItem.kind === 'ship_engine'
                    ? activeItem.def.tradeOffText
                    : activeItem.def.description}
                </p>

                {equipToggleButton && (
                  <div className="pt-0.5 flex flex-wrap items-center gap-2">
                    {equipToggleButton}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Action Block (Cost Pill + Golden Chamfered Upgrade >> CTA) */}
          <div className="lg:col-span-3 rounded-2xl border border-cyan-400/25 bg-[#04182b]/72 backdrop-blur-xl shadow-[0_18px_50px_rgba(2,12,28,0.78)] p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Workshop Bay</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                {nextHintText}
              </p>
              {costCredit > 0 && !canAffordCost && activeItem.kind === 'upgrade' && (
                <div className="rounded-lg border border-rose-400/30 bg-rose-950/40 px-2.5 py-1.5 text-[11px] text-rose-200">
                  Insufficient{' '}
                  {save.salvageCredits < costCredit
                    ? 'Credits'
                    : 'Abyssal Alloy'}
                </div>
              )}
            </div>

            <div className="flex flex-col items-center gap-2.5">
              {/* Cost Pill */}
              <div className="inline-flex min-h-[34px] items-center justify-center gap-2.5 rounded-full border border-white/15 bg-slate-950/85 px-4 py-1.5 shadow-inner tabular-nums">
                {costStatusText ? (
                  <span className="font-mono text-xs font-bold text-cyan-200">
                    {costStatusText}
                  </span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-[0_0_8px_rgba(245,158,11,0.55)]">
                        <Coins className="h-3 w-3" />
                      </span>
                      <span
                        className={`font-mono text-sm font-bold ${
                          save.salvageCredits >= costCredit
                            ? 'text-white'
                            : 'text-rose-300'
                        }`}
                      >
                        {costCredit.toLocaleString()}
                      </span>
                    </span>
                    {costMaterial > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Gem className="h-3.5 w-3.5 text-cyan-300" />
                        <span
                          className={`font-mono text-sm font-bold ${
                            save.abyssalMaterials >= costMaterial
                              ? 'text-cyan-200'
                              : 'text-rose-300'
                          }`}
                        >
                          {costMaterial}
                        </span>
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Glowing Golden Chamfered Upgrade >> CTA */}
              <div
                style={{ clipPath: CHAMFER_CTA_CLIP }}
                className={`w-full p-[2px] transition ${
                  ctaDisabled
                    ? 'bg-slate-700/60 opacity-60'
                    : ctaTone === 'cyan'
                      ? 'bg-gradient-to-r from-cyan-300 via-sky-200 to-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.55)]'
                      : 'bg-gradient-to-r from-amber-200 via-yellow-200 to-amber-300 shadow-[0_0_28px_rgba(245,158,11,0.68)]'
                }`}
              >
                <button
                  onClick={handlePrimaryCta}
                  disabled={ctaDisabled}
                  style={{ clipPath: CHAMFER_CTA_CLIP }}
                  className={`group flex min-h-[48px] w-full items-center justify-center gap-1.5 px-5 py-2.5 font-display text-base font-extrabold tracking-wide text-white transition ${
                    ctaDisabled
                      ? 'bg-slate-900 text-slate-400 cursor-not-allowed'
                      : ctaTone === 'cyan'
                        ? 'bg-gradient-to-r from-[#07347a] via-[#0c66c8] to-[#0891b2] hover:brightness-110 active:scale-95 cursor-pointer'
                        : 'bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-400 hover:brightness-110 active:scale-95 cursor-pointer'
                  }`}
                >
                  <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
                    {ctaLabel}
                  </span>
                  {!ctaDisabled && (
                    <ChevronsRight className="h-5 w-5 text-white transition-transform group-hover:translate-x-1" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
