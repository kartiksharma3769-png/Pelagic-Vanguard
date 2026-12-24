import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Gem,
  Lock,
} from 'lucide-react';
import {
  getShipImageSrc,
  COSMETIC_CATALOG,
  SHIP_CATALOG,
  UPGRADE_CATALOG,
  WEAPON_CATALOG,
} from '../game/stages';
import {
  CosmeticDefinition,
  CosmeticId,
  PlayerSaveData,
  PrimaryWeaponId,
  SecondaryWeaponId,
  ShipClassId,
  ShipDefinition,
  UpgradeDefinition,
  UpgradeId,
  WeaponId,
  WeaponSlotType,
} from '../game/types';
import { isShipMissionUnlocked } from '../game/saveManager';
import { soundEngine } from '../game/audio';

interface AbyssalMarketProps {
  save: PlayerSaveData;
  onBuyUpgrade: (id: UpgradeId) => void;
  onToggleEquipUpgrade: (id: UpgradeId) => void;
  onUpgradeTier: (id: UpgradeId) => void;
  onBuyWeapon: (id: WeaponId) => void;
  onSelectPrimaryWeapon: (id: PrimaryWeaponId) => void;
  onSelectSecondaryWeapon: (id: SecondaryWeaponId) => void;
  onUnlockShip: (id: ShipClassId) => void;
  onSelectShip: (id: ShipClassId) => void;
  onUnlockCosmetic: (id: CosmeticId) => void;
  onSelectCosmetic: (id: CosmeticId) => void;
  onPreviewShip: (shipId: ShipClassId, cosmeticId?: CosmeticId) => void;
  onRefundAllUpgrades: () => void;
  onClaimSupplyGrant: () => void;
  onExchangeCreditsForCore: () => void;
  onClose: () => void;
}

type MarketTab = 'ships' | 'weapons' | 'resources' | 'premium';

type PremiumEntry =
  | { kind: 'cosmetic'; cosmetic: CosmeticDefinition }
  | { kind: 'upgrade'; upgrade: UpgradeDefinition };

const ITEMS_PER_PAGE = 3;
const INITIAL_OFFER_SECONDS = 23 * 3600 + 59 * 60 + 59;
const CHAMFER_CLIP =
  'polygon(11px 0, calc(100% - 11px) 0, 100% 50%, calc(100% - 11px) 100%, 11px 100%, 0 50%)';

const MARKET_TABS: readonly { id: MarketTab; label: string }[] = [
  { id: 'ships', label: 'Ships' },
  { id: 'weapons', label: 'Weapons' },
  { id: 'resources', label: 'Resources' },
  { id: 'premium', label: 'Premium' },
];

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/* =========================================================================
 * BESPOKE MULTI-LAYER METALLIC SCI-FI SVG ARTWORKS
 * ======================================================================= */

const SpecialOfferChestSvg: React.FC<{ className?: string }> = ({
  className = 'h-full w-auto',
}) => (
  <svg
    viewBox="0 0 180 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="chestAura" cx="50%" cy="48%" r="50%">
        <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.55" />
        <stop offset="55%" stopColor="#22d3ee" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#020617" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="chestLidGrad" x1="35" y1="22" x2="145" y2="72">
        <stop offset="0%" stopColor="#1e3a5f" />
        <stop offset="50%" stopColor="#0f2544" />
        <stop offset="100%" stopColor="#08162b" />
      </linearGradient>
      <linearGradient id="chestBodyGrad" x1="38" y1="68" x2="142" y2="112">
        <stop offset="0%" stopColor="#162f52" />
        <stop offset="55%" stopColor="#0c1d36" />
        <stop offset="100%" stopColor="#06101f" />
      </linearGradient>
      <linearGradient id="goldTrim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="45%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
      <linearGradient id="crystalCyan" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ecfeff" />
        <stop offset="40%" stopColor="#22d3ee" />
        <stop offset="100%" stopColor="#0369a1" />
      </linearGradient>
    </defs>

    {/* Background Radiant Glow */}
    <ellipse cx="90" cy="68" rx="78" ry="56" fill="url(#chestAura)" />

    {/* Open Vault Lid */}
    <path
      d="M42 52 L52 24 C54 19 60 17 90 17 C120 17 126 19 128 24 L138 52 Z"
      fill="url(#chestLidGrad)"
      stroke="url(#goldTrim)"
      strokeWidth="3"
    />
    <path
      d="M66 19 L62 52 M114 19 L118 52"
      stroke="url(#goldTrim)"
      strokeWidth="3"
    />

    {/* Golden Inner Treasure Glow */}
    <ellipse cx="90" cy="56" rx="44" ry="12" fill="#fde047" fillOpacity="0.85" />
    <ellipse cx="90" cy="56" rx="34" ry="8" fill="#ffffff" fillOpacity="0.7" />

    {/* Chest Main Armored Base */}
    <path
      d="M36 58 L144 58 L138 106 C137 110 133 113 128 113 L52 113 C47 113 43 110 42 106 Z"
      fill="url(#chestBodyGrad)"
      stroke="url(#goldTrim)"
      strokeWidth="3"
    />
    {/* Vertical Gold Armor Straps */}
    <rect x="57" y="58" width="7" height="54" rx="1.5" fill="url(#goldTrim)" />
    <rect x="116" y="58" width="7" height="54" rx="1.5" fill="url(#goldTrim)" />
    {/* Center Lock Clasp */}
    <polygon
      points="90,53 102,63 97,79 83,79 78,63"
      fill="url(#goldTrim)"
      stroke="#0f172a"
      strokeWidth="1.5"
    />
    <circle cx="90" cy="66" r="4.5" fill="#22d3ee" stroke="#ecfeff" strokeWidth="1" />

    {/* Overflowing Cyan Crystals Left & Right */}
    <polygon
      points="24,118 33,90 44,96 48,120"
      fill="url(#crystalCyan)"
      stroke="#a5f3fc"
      strokeWidth="1.2"
    />
    <polygon
      points="40,122 50,98 62,106 58,124"
      fill="url(#crystalCyan)"
      stroke="#a5f3fc"
      strokeWidth="1.2"
    />
    <polygon
      points="122,123 130,96 142,102 140,122"
      fill="url(#crystalCyan)"
      stroke="#a5f3fc"
      strokeWidth="1.2"
    />
    <polygon
      points="138,120 148,88 158,98 154,120"
      fill="url(#crystalCyan)"
      stroke="#a5f3fc"
      strokeWidth="1.2"
    />
    <polygon
      points="76,124 85,103 95,103 102,124"
      fill="url(#crystalCyan)"
      stroke="#cffafe"
      strokeWidth="1.2"
    />
  </svg>
);

const WeaponArtSvg: React.FC<{
  slot: WeaponSlotType;
  accentColor: string;
}> = ({ slot, accentColor }) => (
  <svg
    viewBox="0 0 180 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="h-full w-auto"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="gunMetal" x1="20" y1="20" x2="160" y2="100">
        <stop offset="0%" stopColor="#94a3b8" />
        <stop offset="45%" stopColor="#334155" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="gunDark" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1e293b" />
        <stop offset="100%" stopColor="#09111f" />
      </linearGradient>
    </defs>

    {/* Holographic Base Ring */}
    <ellipse
      cx="90"
      cy="96"
      rx="58"
      ry="11"
      fill={accentColor}
      fillOpacity="0.14"
      stroke={accentColor}
      strokeOpacity="0.55"
      strokeWidth="1.5"
    />

    {slot === 'primary' ? (
      <g>
        {/* Twin-Barrel Cavitation Cannon Assembly */}
        <rect
          x="26"
          y="46"
          width="54"
          height="32"
          rx="6"
          fill="url(#gunDark)"
          stroke="#64748b"
          strokeWidth="2"
        />
        <polygon
          points="42,36 86,36 96,48 34,48"
          fill="url(#gunMetal)"
          stroke="#94a3b8"
          strokeWidth="1.5"
        />
        {/* Upper Barrel */}
        <rect
          x="76"
          y="42"
          width="74"
          height="11"
          rx="3"
          fill="url(#gunMetal)"
          stroke="#cbd5e1"
          strokeWidth="1.2"
        />
        {/* Lower Barrel */}
        <rect
          x="76"
          y="61"
          width="66"
          height="11"
          rx="3"
          fill="url(#gunMetal)"
          stroke="#cbd5e1"
          strokeWidth="1.2"
        />
        {/* Glowing Plasma Coils */}
        <rect x="90" y="44" width="32" height="7" rx="2" fill={accentColor} />
        <rect x="90" y="63" width="26" height="7" rx="2" fill={accentColor} />
        {/* Muzzle Glow */}
        <circle cx="152" cy="47.5" r="5" fill={accentColor} fillOpacity="0.9" />
        <circle cx="144" cy="66.5" r="4.5" fill={accentColor} fillOpacity="0.85" />
        {/* Side Armor Plate */}
        <polygon
          points="44,54 78,54 84,72 38,72"
          fill="#1e3a5f"
          stroke={accentColor}
          strokeWidth="1.5"
        />
      </g>
    ) : (
      <g>
        {/* Heavy Torpedo Pod Launcher */}
        <rect
          x="32"
          y="34"
          width="88"
          height="46"
          rx="9"
          fill="url(#gunDark)"
          stroke="#94a3b8"
          strokeWidth="2"
        />
        <polygon
          points="44,26 106,26 116,35 36,35"
          fill="url(#gunMetal)"
          stroke={accentColor}
          strokeWidth="1.4"
        />
        {/* Torpedo Warhead Tips */}
        <path
          d="M118 42 L148 42 C156 42 162 47 162 50 C162 53 156 58 148 58 L118 58 Z"
          fill="url(#gunMetal)"
          stroke={accentColor}
          strokeWidth="1.6"
        />
        <path
          d="M118 62 L142 62 C150 62 156 67 156 70 C156 73 150 78 142 78 L118 78 Z"
          fill="url(#gunMetal)"
          stroke={accentColor}
          strokeWidth="1.6"
        />
        {/* Energy Vent Windows */}
        <rect x="46" y="45" width="54" height="7" rx="3" fill={accentColor} fillOpacity="0.9" />
        <rect x="46" y="61" width="54" height="7" rx="3" fill={accentColor} fillOpacity="0.7" />
        <circle cx="151" cy="50" r="3.5" fill="#ecfeff" />
        <circle cx="145" cy="70" r="3.5" fill="#ecfeff" />
      </g>
    )}
  </svg>
);

const AlloyCoreSvg: React.FC = () => (
  <svg
    viewBox="0 0 140 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="h-full w-auto"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="coreGemGrad" x1="70" y1="14" x2="70" y2="104">
        <stop offset="0%" stopColor="#ecfeff" />
        <stop offset="40%" stopColor="#22d3ee" />
        <stop offset="100%" stopColor="#0284c7" />
      </linearGradient>
    </defs>
    <circle
      cx="70"
      cy="60"
      r="44"
      stroke="#22d3ee"
      strokeOpacity="0.35"
      strokeWidth="2"
      strokeDasharray="6 4"
    />
    <circle
      cx="70"
      cy="60"
      r="34"
      fill="#082f49"
      fillOpacity="0.6"
      stroke="#67e8f9"
      strokeWidth="1.5"
    />
    <polygon
      points="70,18 96,46 86,96 54,96 44,46"
      fill="url(#coreGemGrad)"
      stroke="#cffafe"
      strokeWidth="2"
    />
    <polygon points="70,18 82,48 70,96 58,48" fill="#ffffff" fillOpacity="0.32" />
    <line x1="44" y1="46" x2="96" y2="46" stroke="#ecfeff" strokeOpacity="0.65" strokeWidth="1.5" />
  </svg>
);

const RespecCoreSvg: React.FC = () => (
  <svg
    viewBox="0 0 140 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="h-full w-auto"
    aria-hidden="true"
  >
    <circle
      cx="70"
      cy="60"
      r="42"
      fill="#1e1b4b"
      fillOpacity="0.55"
      stroke="#e879f9"
      strokeOpacity="0.55"
      strokeWidth="2"
    />
    <path
      d="M42 54 A29 29 0 0 1 96 45"
      stroke="#f0abfc"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <polygon points="99,34 104,51 87,49" fill="#f0abfc" />
    <path
      d="M98 66 A29 29 0 0 1 44 75"
      stroke="#38bdf8"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <polygon points="41,86 36,69 53,71" fill="#38bdf8" />
    <polygon
      points="70,42 84,60 70,78 56,60"
      fill="#22d3ee"
      stroke="#ecfeff"
      strokeWidth="1.8"
    />
  </svg>
);

const EliteModuleSvg: React.FC<{ accentColor: string }> = ({ accentColor }) => (
  <svg
    viewBox="0 0 140 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="h-full w-auto"
    aria-hidden="true"
  >
    <polygon
      points="70,14 110,37 110,83 70,106 30,83 30,37"
      fill="#0b1f3a"
      stroke="#94a3b8"
      strokeWidth="2.5"
    />
    <polygon
      points="70,24 101,42 101,78 70,96 39,78 39,42"
      fill="#071529"
      stroke={accentColor}
      strokeWidth="2"
    />
    <circle
      cx="70"
      cy="60"
      r="16"
      fill={accentColor}
      fillOpacity="0.28"
      stroke={accentColor}
      strokeWidth="2.5"
    />
    <circle cx="70" cy="60" r="7" fill="#f8fafc" />
    <line x1="70" y1="24" x2="70" y2="44" stroke={accentColor} strokeWidth="2" />
    <line x1="70" y1="76" x2="70" y2="96" stroke={accentColor} strokeWidth="2" />
    <line x1="39" y1="60" x2="54" y2="60" stroke={accentColor} strokeWidth="2" />
    <line x1="86" y1="60" x2="101" y2="60" stroke={accentColor} strokeWidth="2" />
  </svg>
);

/* =========================================================================
 * SHARED UI PRIMITIVES
 * ======================================================================= */

interface ChamferActionButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'buy' | 'select' | 'equipped' | 'locked' | 'gold';
  className?: string;
}

const ChamferActionButton: React.FC<ChamferActionButtonProps> = ({
  label,
  onClick,
  disabled = false,
  variant = 'buy',
  className = '',
}) => {
  const outerTone =
    variant === 'equipped'
      ? 'from-emerald-300 via-teal-300 to-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.45)]'
      : variant === 'gold'
        ? 'from-amber-200 via-yellow-300 to-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.5)]'
        : variant === 'locked' || disabled
          ? 'from-slate-600/60 via-slate-500/40 to-slate-600/60'
          : 'from-cyan-300 via-sky-300 to-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.5)]';

  const innerTone =
    variant === 'equipped'
      ? 'bg-gradient-to-b from-emerald-600/90 to-emerald-900/95 text-emerald-100'
      : variant === 'gold'
        ? 'bg-gradient-to-b from-amber-400 via-amber-500 to-orange-600 text-slate-950 font-extrabold'
        : variant === 'locked' || disabled
          ? 'bg-slate-900/90 text-slate-400'
          : variant === 'select'
            ? 'bg-gradient-to-b from-cyan-500 via-sky-600 to-blue-800 text-white'
            : 'bg-gradient-to-b from-[#1782e6] via-[#0d5cc2] to-[#073a8a] text-white';

  return (
    <div
      style={{ clipPath: CHAMFER_CLIP }}
      className={`w-full bg-gradient-to-r p-[1.5px] transition ${outerTone} ${
        disabled ? 'opacity-65' : 'hover:brightness-115 active:scale-[0.98]'
      } ${className}`}
    >
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        style={{ clipPath: CHAMFER_CLIP }}
        className={`flex min-h-[38px] w-full items-center justify-center gap-1.5 px-4 py-1.5 font-display text-xs sm:text-sm font-bold tracking-wide transition ${innerTone} ${
          disabled ? 'cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        <span>{label}</span>
      </button>
    </div>
  );
};

const CurrencyRow: React.FC<{
  credits: number;
  materials?: number;
}> = ({ credits, materials = 0 }) => (
  <div className="flex items-center justify-center gap-2.5 font-mono text-xs sm:text-sm font-bold tabular-nums">
    <span className="inline-flex items-center gap-1.5 text-amber-300">
      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-[0_0_8px_rgba(245,158,11,0.5)]">
        <Coins className="h-2.5 w-2.5" />
      </span>
      <span>{credits.toLocaleString()}</span>
    </span>
    {materials > 0 && (
      <span className="inline-flex items-center gap-1 text-cyan-300">
        <Gem className="h-3.5 w-3.5 text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.65)]" />
        <span>{materials.toLocaleString()}</span>
      </span>
    )}
  </div>
);

export const AbyssalMarket: React.FC<AbyssalMarketProps> = ({
  save,
  onBuyUpgrade,
  onToggleEquipUpgrade,
  onUpgradeTier,
  onBuyWeapon,
  onSelectPrimaryWeapon,
  onSelectSecondaryWeapon,
  onUnlockShip,
  onSelectShip,
  onUnlockCosmetic,
  onSelectCosmetic,
  onPreviewShip,
  onRefundAllUpgrades,
  onClaimSupplyGrant,
  onExchangeCreditsForCore,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<MarketTab>('ships');
  const [page, setPage] = useState<number>(0);
  const [offerSeconds, setOfferSeconds] = useState<number>(INITIAL_OFFER_SECONDS);
  const [confirmationBanner, setConfirmationBanner] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setOfferSeconds((prev) => (prev > 0 ? prev - 1 : INITIAL_OFFER_SECONDS));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const triggerConfirmation = (msg: string) => {
    setConfirmationBanner(msg);
    window.setTimeout(() => {
      setConfirmationBanner((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const activeShip =
    SHIP_CATALOG.find((s) => s.id === save.selectedShip) || SHIP_CATALOG[0];
  const maxModuleSlots = activeShip.moduleCapacity;

  const premiumItems = useMemo<PremiumEntry[]>(
    () => [
      ...COSMETIC_CATALOG.map((cosmetic) => ({
        kind: 'cosmetic' as const,
        cosmetic,
      })),
      ...UPGRADE_CATALOG.map((upgrade) => ({
        kind: 'upgrade' as const,
        upgrade,
      })),
    ],
    [],
  );

  const totalItems =
    activeTab === 'ships'
      ? SHIP_CATALOG.length
      : activeTab === 'weapons'
        ? WEAPON_CATALOG.length
        : activeTab === 'premium'
          ? premiumItems.length
          : 3;

  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const startIdx = safePage * ITEMS_PER_PAGE;

  const stepPage = (delta: number) => {
    if (totalPages > 1) {
      soundEngine.playTabSwitch();
    }
    setPage((prev) => (prev + delta + totalPages) % totalPages);
  };

  const handleTabChange = (nextTab: MarketTab) => {
    if (nextTab !== activeTab) {
      const idx = MARKET_TABS.findIndex((t) => t.id === nextTab);
      soundEngine.playTabSwitch(Math.max(0, idx));
    }
    setActiveTab(nextTab);
    setPage(0);
  };

  const supplyGrantReady = save.salvageCredits < 3000;
  const canExchangeCore = save.salvageCredits >= 300;

  return (
    <div className="pointer-events-auto relative h-full w-full flex flex-col items-center justify-start lg:justify-center overflow-y-auto lg:overflow-hidden px-1.5 sm:px-4 py-1 sm:py-2 select-none">
      {/* Feedback Toast */}
      {confirmationBanner && (
        <div className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 rounded-full border border-emerald-400/60 bg-emerald-950/90 px-4 py-1.5 text-xs font-semibold text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.4)] backdrop-blur-md whitespace-nowrap">
          <Check className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
          <span>{confirmationBanner}</span>
        </div>
      )}

      {/* Main Horizontal Split: Center Glass Panel + Right Special Offer Card */}
      <div className="flex w-full max-w-[1040px] flex-col lg:flex-row items-stretch lg:items-center justify-center gap-3 sm:gap-4 my-auto">
        {/* CENTER GLASS PANEL */}
        <div className="flex flex-1 min-w-0 flex-col">
          {/* Top Category Tabs Row + Subtle Lobby Return */}
          <div className="relative z-10 -mb-[1px] flex items-center justify-between gap-2 px-2 sm:px-4">
            <div className="flex items-end gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
              {MARKET_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                if (isActive) {
                  return (
                    <div
                      key={tab.id}
                      style={{ clipPath: CHAMFER_CLIP }}
                      className="shrink-0 bg-gradient-to-r from-cyan-300 via-sky-200 to-cyan-300 p-[1.5px] shadow-[0_0_20px_rgba(34,211,238,0.65)]"
                    >
                      <button
                        type="button"
                        onClick={() => handleTabChange(tab.id)}
                        style={{ clipPath: CHAMFER_CLIP }}
                        className="min-w-[84px] sm:min-w-[108px] bg-gradient-to-b from-[#1a89f0] via-[#0e60ca] to-[#083b8c] px-4 sm:px-5 py-1.5 sm:py-2 font-display text-xs sm:text-sm font-bold tracking-wide text-white cursor-pointer whitespace-nowrap"
                      >
                        {tab.label}
                      </button>
                    </div>
                  );
                }

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    style={{ clipPath: CHAMFER_CLIP }}
                    className="shrink-0 min-w-[78px] sm:min-w-[100px] bg-[#061830]/78 border border-cyan-400/20 px-3.5 sm:px-4 py-1.5 sm:py-2 font-display text-xs sm:text-sm font-medium tracking-wide text-slate-200 hover:bg-[#0b274b]/85 hover:text-white transition cursor-pointer whitespace-nowrap"
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="shrink-0 inline-flex items-center gap-1 rounded-full border border-cyan-400/25 bg-slate-950/70 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-cyan-300/60 hover:text-white transition cursor-pointer mb-1"
            >
              <ArrowLeft className="h-3 w-3 text-cyan-300" />
              <span>Lobby</span>
            </button>
          </div>

          {/* Main Dark-Cyan Glass Frame */}
          <div className="relative rounded-2xl border border-cyan-400/40 bg-gradient-to-b from-[#071f3d]/82 via-[#04142b]/88 to-[#030d1d]/92 p-3 sm:p-4 backdrop-blur-md shadow-[0_0_34px_rgba(6,182,212,0.22),inset_0_1px_0_rgba(125,211,252,0.25)]">
            <div className="pointer-events-none absolute top-0 inset-x-10 h-[2px] bg-gradient-to-r from-transparent via-cyan-300/90 to-transparent" />

            <div className="flex items-center gap-1.5 sm:gap-2.5">
              {/* Left Page Arrow */}
              {totalPages > 1 && (
                <button
                  type="button"
                  onClick={() => stepPage(-1)}
                  aria-label="Previous page"
                  className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cyan-300/35 bg-slate-950/65 text-cyan-300 hover:border-cyan-300 hover:text-white hover:shadow-[0_0_14px_rgba(34,211,238,0.45)] active:scale-95 transition cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              {/* 3-Column Card Grid */}
              <div className="grid flex-1 grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
                {activeTab === 'ships' &&
                  SHIP_CATALOG.slice(startIdx, startIdx + ITEMS_PER_PAGE).map(
                    (ship) => {
                      const owned = save.ownedShips.includes(ship.id);
                      const active = save.selectedShip === ship.id;
                      const missionUnlocked = isShipMissionUnlocked(ship, save);
                      const canAfford =
                        missionUnlocked &&
                        save.salvageCredits >= ship.costCredits &&
                        save.abyssalMaterials >= ship.costMaterials;
                      const imgSrc = getShipImageSrc(ship);

                      return (
                        <div
                          key={ship.id}
                          onClick={() =>
                            onPreviewShip(ship.id, save.equippedCosmetic)
                          }
                          className={`group relative flex flex-col justify-between rounded-xl border p-3 transition-all duration-200 cursor-pointer ${
                            active
                              ? 'border-cyan-300 bg-gradient-to-b from-[#0d2d57]/85 to-[#061832]/95 shadow-[0_0_22px_rgba(34,211,238,0.45)]'
                              : 'border-cyan-400/30 bg-gradient-to-b from-[#092140]/78 to-[#041225]/92 hover:border-cyan-300/70'
                          }`}
                        >
                          {/* Tier & Class Tag */}
                          <div className="flex items-center justify-between text-[10px] font-mono font-bold">
                            <span className="rounded bg-slate-950/70 px-1.5 py-0.5 text-cyan-300 border border-cyan-400/25">
                              T{ship.tier} · {ship.classLabel}
                            </span>
                            <span style={{ color: ship.accentColor }}>
                              {ship.rarity}
                            </span>
                          </div>

                          {/* Ship Artwork */}
                          <div className="relative my-2 flex h-[92px] sm:h-[112px] items-center justify-center overflow-hidden">
                            <div
                              className="pointer-events-none absolute h-20 w-28 rounded-full opacity-35 blur-xl"
                              style={{ backgroundColor: ship.accentColor }}
                            />
                            <img
                              src={imgSrc}
                              alt={ship.name}
                              className="relative z-10 max-h-full w-auto object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.85)] transition-transform duration-300 group-hover:scale-105"
                              draggable={false}
                            />
                          </div>

                          {/* Name + Stats */}
                          <div className="text-center space-y-0.5">
                            <div className="font-display text-sm sm:text-base font-bold text-white truncate">
                              {ship.name}
                            </div>
                            <div className="text-[10px] text-slate-300/85 truncate">
                              {ship.baseHull} HP · {ship.baseShield} SP ·{' '}
                              {ship.moduleCapacity} Slots
                            </div>
                          </div>

                          {/* Cost / Lock Status */}
                          <div className="my-2 min-h-[22px] flex items-center justify-center">
                            {active ? (
                              <span className="text-[11px] font-bold text-emerald-300">
                                Active Flagship
                              </span>
                            ) : owned ? (
                              <span className="text-[11px] font-semibold text-cyan-300">
                                Owned · Ready
                              </span>
                            ) : !missionUnlocked ? (
                              <span
                                title={ship.unlockRequirementText}
                                className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300 truncate max-w-full"
                              >
                                <Lock className="h-3 w-3 shrink-0" />
                                <span className="truncate">
                                  {ship.unlockRequirementText}
                                </span>
                              </span>
                            ) : (
                              <CurrencyRow
                                credits={ship.costCredits}
                                materials={ship.costMaterials}
                              />
                            )}
                          </div>

                          {/* Action CTA */}
                          {active ? (
                            <ChamferActionButton
                              label="Equipped"
                              variant="equipped"
                              onClick={() => {}}
                              disabled
                            />
                          ) : owned ? (
                            <ChamferActionButton
                              label="Select >>"
                              variant="select"
                              onClick={() => {
                                onSelectShip(ship.id);
                                onPreviewShip(ship.id, save.equippedCosmetic);
                                triggerConfirmation(
                                  `${ship.name} deployed as active flagship.`,
                                );
                              }}
                            />
                          ) : !missionUnlocked ? (
                            <ChamferActionButton
                              label="Locked"
                              variant="locked"
                              onClick={() => {}}
                              disabled
                            />
                          ) : (
                            <ChamferActionButton
                              label={canAfford ? 'Buy >>' : 'Need Funds'}
                              variant="buy"
                              disabled={!canAfford}
                              onClick={() => {
                                onUnlockShip(ship.id);
                                onPreviewShip(ship.id, save.equippedCosmetic);
                                triggerConfirmation(
                                  `Requisitioned ${ship.name}!`,
                                );
                              }}
                            />
                          )}
                        </div>
                      );
                    },
                  )}

                {activeTab === 'weapons' &&
                  WEAPON_CATALOG.slice(
                    startIdx,
                    startIdx + ITEMS_PER_PAGE,
                  ).map((weapon) => {
                    const owned = save.ownedWeapons.includes(weapon.id);
                    const equipped =
                      save.equippedPrimaryWeapon === weapon.id ||
                      save.equippedSecondaryWeapon === weapon.id;
                    const canAfford =
                      save.salvageCredits >= weapon.costCredits &&
                      save.abyssalMaterials >= weapon.costMaterials;

                    return (
                      <div
                        key={weapon.id}
                        className={`group relative flex flex-col justify-between rounded-xl border p-3 transition-all duration-200 ${
                          equipped
                            ? 'border-cyan-300 bg-gradient-to-b from-[#0d2d57]/85 to-[#061832]/95 shadow-[0_0_22px_rgba(34,211,238,0.45)]'
                            : 'border-cyan-400/30 bg-gradient-to-b from-[#092140]/78 to-[#041225]/92 hover:border-cyan-300/70'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono font-bold">
                          <span
                            className="rounded px-1.5 py-0.5 border border-white/15 bg-slate-950/75"
                            style={{ color: weapon.accentColor }}
                          >
                            {weapon.slot === 'primary' ? 'PRIMARY' : 'TORPEDO'}
                          </span>
                          <span className="text-slate-300">
                            {weapon.damage} DMG
                          </span>
                        </div>

                        <div className="relative my-2 flex h-[92px] sm:h-[112px] items-center justify-center">
                          <div
                            className="pointer-events-none absolute h-20 w-20 rounded-full opacity-30 blur-xl"
                            style={{ backgroundColor: weapon.accentColor }}
                          />
                          <div className="relative z-10 h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                            <WeaponArtSvg
                              slot={weapon.slot}
                              accentColor={weapon.accentColor}
                            />
                          </div>
                        </div>

                        <div className="text-center space-y-0.5">
                          <div className="font-display text-sm sm:text-base font-bold text-white truncate">
                            {weapon.name}
                          </div>
                          <div className="text-[10px] text-slate-300/85 truncate">
                            {weapon.shortTag} · {weapon.cooldownSeconds}s CD
                          </div>
                        </div>

                        <div className="my-2 min-h-[22px] flex items-center justify-center">
                          {equipped ? (
                            <span className="text-[11px] font-bold text-emerald-300">
                              Equipped in Bay
                            </span>
                          ) : owned ? (
                            <span className="text-[11px] font-semibold text-cyan-300">
                              Owned · Ready
                            </span>
                          ) : (
                            <CurrencyRow
                              credits={weapon.costCredits}
                              materials={weapon.costMaterials}
                            />
                          )}
                        </div>

                        {equipped ? (
                          <ChamferActionButton
                            label="Equipped"
                            variant="equipped"
                            onClick={() => {}}
                            disabled
                          />
                        ) : owned ? (
                          <ChamferActionButton
                            label="Equip >>"
                            variant="select"
                            onClick={() => {
                              if (weapon.slot === 'primary') {
                                onSelectPrimaryWeapon(
                                  weapon.id as PrimaryWeaponId,
                                );
                              } else {
                                onSelectSecondaryWeapon(
                                  weapon.id as SecondaryWeaponId,
                                );
                              }
                              triggerConfirmation(`Equipped ${weapon.name}.`);
                            }}
                          />
                        ) : (
                          <ChamferActionButton
                            label={canAfford ? 'Buy >>' : 'Need Funds'}
                            variant="buy"
                            disabled={!canAfford}
                            onClick={() => {
                              onBuyWeapon(weapon.id);
                              triggerConfirmation(
                                `Purchased & equipped ${weapon.name}!`,
                              );
                            }}
                          />
                        )}
                      </div>
                    );
                  })}

                {activeTab === 'resources' && (
                  <>
                    {/* Card 1: Supply Grant */}
                    <div className="group flex flex-col justify-between rounded-xl border border-cyan-400/35 bg-gradient-to-b from-[#092140]/80 to-[#041225]/92 p-3 hover:border-cyan-300/70 transition">
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold">
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300 border border-amber-400/30">
                          LOGISTICS
                        </span>
                        <span className="text-emerald-300">+250 CR · +1 AL</span>
                      </div>

                      <div className="relative my-2 flex h-[92px] sm:h-[112px] items-center justify-center">
                        <div className="relative z-10 h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                          <SpecialOfferChestSvg />
                        </div>
                      </div>

                      <div className="text-center space-y-0.5">
                        <div className="font-display text-sm sm:text-base font-bold text-white truncate">
                          Supply Grant
                        </div>
                        <div className="text-[10px] text-slate-300/85 truncate">
                          Claim when below 3,000 CR
                        </div>
                      </div>

                      <div className="my-2 min-h-[22px] flex items-center justify-center text-[11px] font-semibold">
                        {supplyGrantReady ? (
                          <span className="text-emerald-300">
                            Grant Ready (Free)
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            Reserves ≥ 3,000 CR
                          </span>
                        )}
                      </div>

                      <ChamferActionButton
                        label={supplyGrantReady ? 'Claim >>' : 'Unavailable'}
                        variant="buy"
                        disabled={!supplyGrantReady}
                        onClick={() => {
                          onClaimSupplyGrant();
                          triggerConfirmation(
                            'Claimed +250 CR & +1 Abyssal Alloy!',
                          );
                        }}
                      />
                    </div>

                    {/* Card 2: Abyssal Alloy Core Exchange */}
                    <div className="group flex flex-col justify-between rounded-xl border border-cyan-400/35 bg-gradient-to-b from-[#092140]/80 to-[#041225]/92 p-3 hover:border-cyan-300/70 transition">
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold">
                        <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-cyan-300 border border-cyan-400/30">
                          REFINERY
                        </span>
                        <span className="text-cyan-300">+1 ALLOY</span>
                      </div>

                      <div className="relative my-2 flex h-[92px] sm:h-[112px] items-center justify-center">
                        <div className="pointer-events-none absolute h-20 w-20 rounded-full bg-cyan-400/30 blur-xl" />
                        <div className="relative z-10 h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                          <AlloyCoreSvg />
                        </div>
                      </div>

                      <div className="text-center space-y-0.5">
                        <div className="font-display text-sm sm:text-base font-bold text-white truncate">
                          Alloy Core Exchange
                        </div>
                        <div className="text-[10px] text-slate-300/85 truncate">
                          Refine 300 CR into +1 Alloy
                        </div>
                      </div>

                      <div className="my-2 min-h-[22px] flex items-center justify-center">
                        <CurrencyRow credits={300} />
                      </div>

                      <ChamferActionButton
                        label={canExchangeCore ? 'Buy >>' : 'Need 300 CR'}
                        variant="buy"
                        disabled={!canExchangeCore}
                        onClick={() => {
                          onExchangeCreditsForCore();
                          triggerConfirmation(
                            'Synthesized +1 Abyssal Alloy (300 CR).',
                          );
                        }}
                      />
                    </div>

                    {/* Card 3: Refund / Respec Modules */}
                    <div className="group flex flex-col justify-between rounded-xl border border-cyan-400/35 bg-gradient-to-b from-[#092140]/80 to-[#041225]/92 p-3 hover:border-cyan-300/70 transition">
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold">
                        <span className="rounded bg-fuchsia-500/15 px-1.5 py-0.5 text-fuchsia-300 border border-fuchsia-400/30">
                          RESPEC
                        </span>
                        <span className="text-slate-300">100% REFUND</span>
                      </div>

                      <div className="relative my-2 flex h-[92px] sm:h-[112px] items-center justify-center">
                        <div className="pointer-events-none absolute h-20 w-20 rounded-full bg-fuchsia-400/25 blur-xl" />
                        <div className="relative z-10 h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                          <RespecCoreSvg />
                        </div>
                      </div>

                      <div className="text-center space-y-0.5">
                        <div className="font-display text-sm sm:text-base font-bold text-white truncate">
                          Respec Modules
                        </div>
                        <div className="text-[10px] text-slate-300/85 truncate">
                          Recover all module Credits
                        </div>
                      </div>

                      <div className="my-2 min-h-[22px] flex items-center justify-center text-[11px] font-semibold">
                        <span className="text-cyan-300">
                          {save.ownedUpgrades.length} Owned Modules
                        </span>
                      </div>

                      <ChamferActionButton
                        label={
                          save.ownedUpgrades.length > 0
                            ? 'Refund >>'
                            : 'No Modules'
                        }
                        variant="select"
                        disabled={save.ownedUpgrades.length === 0}
                        onClick={() => {
                          onRefundAllUpgrades();
                          triggerConfirmation(
                            'Refunded 100% of module credits.',
                          );
                        }}
                      />
                    </div>
                  </>
                )}

                {activeTab === 'premium' &&
                  premiumItems
                    .slice(startIdx, startIdx + ITEMS_PER_PAGE)
                    .map((entry) => {
                      if (entry.kind === 'cosmetic') {
                        const cos = entry.cosmetic;
                        const owned = save.ownedCosmetics.includes(cos.id);
                        const active = save.equippedCosmetic === cos.id;
                        const canAfford =
                          save.salvageCredits >= cos.costCredits;

                        return (
                          <div
                            key={cos.id}
                            className={`group flex flex-col justify-between rounded-xl border p-3 transition-all duration-200 ${
                              active
                                ? 'border-cyan-300 bg-gradient-to-b from-[#0d2d57]/85 to-[#061832]/95 shadow-[0_0_22px_rgba(34,211,238,0.45)]'
                                : 'border-cyan-400/30 bg-gradient-to-b from-[#092140]/78 to-[#041225]/92 hover:border-cyan-300/70'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px] font-mono font-bold">
                              <span className="rounded bg-slate-950/70 px-1.5 py-0.5 text-fuchsia-300 border border-fuchsia-400/30">
                                HULL LIVERY
                              </span>
                              <span style={{ color: cos.accentHex }}>
                                COSMETIC
                              </span>
                            </div>

                            <div className="relative my-2 flex h-[92px] sm:h-[112px] items-center justify-center">
                              <div
                                className="pointer-events-none absolute h-20 w-20 rounded-full opacity-40 blur-xl"
                                style={{ backgroundColor: cos.accentHex }}
                              />
                              <div
                                className="relative z-10 h-16 w-16 rounded-full border-2 border-white/60 shadow-[0_0_24px_rgba(255,255,255,0.2)] transition-transform duration-300 group-hover:scale-105"
                                style={{
                                  background: `radial-gradient(circle at 32% 30%, #ffffffaa, ${cos.accentHex} 55%, #020617 100%)`,
                                }}
                              />
                            </div>

                            <div className="text-center space-y-0.5">
                              <div className="font-display text-sm sm:text-base font-bold text-white truncate">
                                {cos.name}
                              </div>
                              <div className="text-[10px] text-slate-300/85 truncate">
                                {cos.shortTag}
                              </div>
                            </div>

                            <div className="my-2 min-h-[22px] flex items-center justify-center">
                              {active ? (
                                <span className="text-[11px] font-bold text-emerald-300">
                                  Equipped Livery
                                </span>
                              ) : owned ? (
                                <span className="text-[11px] font-semibold text-cyan-300">
                                  Owned · Ready
                                </span>
                              ) : (
                                <CurrencyRow credits={cos.costCredits} />
                              )}
                            </div>

                            {active ? (
                              <ChamferActionButton
                                label="Equipped"
                                variant="equipped"
                                onClick={() => {}}
                                disabled
                              />
                            ) : owned ? (
                              <ChamferActionButton
                                label="Select >>"
                                variant="select"
                                onClick={() => {
                                  onSelectCosmetic(cos.id);
                                  onPreviewShip(save.selectedShip, cos.id);
                                  triggerConfirmation(
                                    `Applied ${cos.name} livery.`,
                                  );
                                }}
                              />
                            ) : (
                              <ChamferActionButton
                                label={canAfford ? 'Buy >>' : 'Need Funds'}
                                variant="buy"
                                disabled={!canAfford}
                                onClick={() => {
                                  onUnlockCosmetic(cos.id);
                                  onPreviewShip(save.selectedShip, cos.id);
                                  triggerConfirmation(
                                    `Unlocked ${cos.name}!`,
                                  );
                                }}
                              />
                            )}
                          </div>
                        );
                      }

                      const upg = entry.upgrade;
                      const isOwned = save.ownedUpgrades.includes(upg.id);
                      const isEquipped = save.activeUpgrades.includes(upg.id);
                      const tier = save.upgradeTiers[upg.id] || 1;
                      const canAffordBuy = save.salvageCredits >= upg.cost;
                      const slotsFull =
                        !isEquipped &&
                        save.activeUpgrades.length >= maxModuleSlots;
                      const tuneCostCr = Math.round(upg.cost * 0.65 * tier);
                      const tuneCostMat = tier;
                      const canTune =
                        isOwned &&
                        tier < upg.maxTier &&
                        save.salvageCredits >= tuneCostCr &&
                        save.abyssalMaterials >= tuneCostMat;

                      return (
                        <div
                          key={upg.id}
                          className={`group flex flex-col justify-between rounded-xl border p-3 transition-all duration-200 ${
                            isEquipped
                              ? 'border-cyan-300 bg-gradient-to-b from-[#0d2d57]/85 to-[#061832]/95 shadow-[0_0_22px_rgba(34,211,238,0.45)]'
                              : 'border-cyan-400/30 bg-gradient-to-b from-[#092140]/78 to-[#041225]/92 hover:border-cyan-300/70'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono font-bold">
                            <span
                              className="rounded bg-slate-950/70 px-1.5 py-0.5 border border-white/15"
                              style={{ color: upg.accentColor }}
                            >
                              ELITE MODULE
                            </span>
                            <span className="text-amber-300">
                              {isOwned
                                ? `T${tier}/${upg.maxTier}`
                                : `SLOTS ${save.activeUpgrades.length}/${maxModuleSlots}`}
                            </span>
                          </div>

                          <div className="relative my-2 flex h-[92px] sm:h-[112px] items-center justify-center">
                            <div
                              className="pointer-events-none absolute h-20 w-20 rounded-full opacity-35 blur-xl"
                              style={{ backgroundColor: upg.accentColor }}
                            />
                            <div className="relative z-10 h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                              <EliteModuleSvg accentColor={upg.accentColor} />
                            </div>
                          </div>

                          <div className="text-center space-y-0.5">
                            <div className="font-display text-sm sm:text-base font-bold text-white truncate">
                              {upg.name}
                            </div>
                            <div className="text-[10px] text-slate-300/85 truncate">
                              {upg.statSummary}
                            </div>
                          </div>

                          <div className="my-2 min-h-[22px] flex items-center justify-center gap-2">
                            {isOwned ? (
                              <>
                                <span
                                  className={`text-[11px] font-bold ${
                                    isEquipped
                                      ? 'text-emerald-300'
                                      : 'text-cyan-300'
                                  }`}
                                >
                                  {isEquipped ? 'Equipped' : 'Owned'}
                                </span>
                                {tier < upg.maxTier && (
                                  <button
                                    type="button"
                                    disabled={!canTune}
                                    onClick={() => {
                                      onUpgradeTier(upg.id);
                                      triggerConfirmation(
                                        `Upgraded ${upg.name} to T${tier + 1}!`,
                                      );
                                    }}
                                    className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold transition ${
                                      canTune
                                        ? 'border-amber-300/60 bg-amber-400/20 text-amber-200 hover:bg-amber-400/35 cursor-pointer'
                                        : 'border-white/10 bg-slate-900/70 text-slate-500 cursor-not-allowed'
                                    }`}
                                  >
                                    +T{tier + 1} ({tuneCostCr} CR)
                                  </button>
                                )}
                              </>
                            ) : (
                              <CurrencyRow credits={upg.cost} />
                            )}
                          </div>

                          {!isOwned ? (
                            <ChamferActionButton
                              label={canAffordBuy ? 'Buy >>' : 'Need Funds'}
                              variant="buy"
                              disabled={!canAffordBuy}
                              onClick={() => {
                                onBuyUpgrade(upg.id);
                                triggerConfirmation(
                                  `Purchased ${upg.name} (Tier I)!`,
                                );
                              }}
                            />
                          ) : (
                            <ChamferActionButton
                              label={
                                isEquipped
                                  ? 'Equipped'
                                  : slotsFull
                                    ? `Full (${maxModuleSlots})`
                                    : 'Equip >>'
                              }
                              variant={isEquipped ? 'equipped' : 'select'}
                              disabled={slotsFull}
                              onClick={() => {
                                onToggleEquipUpgrade(upg.id);
                                triggerConfirmation(
                                  isEquipped
                                    ? `Unequipped ${upg.name}.`
                                    : `Equipped ${upg.name}.`,
                                );
                              }}
                            />
                          )}
                        </div>
                      );
                    })}
              </div>

              {/* Right Page Arrow */}
              {totalPages > 1 && (
                <button
                  type="button"
                  onClick={() => stepPage(1)}
                  aria-label="Next page"
                  className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cyan-300/35 bg-slate-950/65 text-cyan-300 hover:border-cyan-300 hover:text-white hover:shadow-[0_0_14px_rgba(34,211,238,0.45)] active:scale-95 transition cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Pagination Footer */}
            {totalPages > 1 && (
              <div className="mt-2.5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => stepPage(-1)}
                  aria-label="Previous page"
                  className="flex sm:hidden h-7 w-7 items-center justify-center rounded-full border border-cyan-300/35 bg-slate-950/70 text-cyan-300"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Page ${idx + 1}`}
                      onClick={() => setPage(idx)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === safePage
                          ? 'w-5 bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.8)]'
                          : 'w-2 bg-slate-600 hover:bg-slate-400'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-mono text-[10px] font-semibold text-slate-300 tabular-nums">
                  {safePage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => stepPage(1)}
                  aria-label="Next page"
                  className="flex sm:hidden h-7 w-7 items-center justify-center rounded-full border border-cyan-300/35 bg-slate-950/70 text-cyan-300"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT-SIDE SPECIAL OFFER · 50% OFF CARD */}
        <aside className="relative flex w-full lg:w-[238px] xl:w-[258px] shrink-0 flex-row lg:flex-col items-center justify-between gap-3 rounded-2xl border border-cyan-300/55 bg-gradient-to-b from-[#082447]/88 via-[#051731]/92 to-[#040f22]/95 p-3.5 sm:p-4 backdrop-blur-md shadow-[0_0_30px_rgba(34,211,238,0.28),inset_0_1px_0_rgba(165,243,252,0.35)]">
          <div className="pointer-events-none absolute top-0 inset-x-8 h-[2px] bg-gradient-to-r from-transparent via-cyan-200 to-transparent shadow-[0_0_12px_rgba(34,211,238,0.9)]" />

          {/* Header */}
          <div className="text-left lg:text-center">
            <div className="font-display text-sm sm:text-lg font-bold tracking-wide text-white drop-shadow">
              Special Offer
            </div>
            <div className="font-display text-xl sm:text-2xl font-black tracking-tight text-amber-400 drop-shadow-[0_0_14px_rgba(251,191,36,0.55)]">
              50% OFF
            </div>
          </div>

          {/* Chest & Gems Artwork */}
          <div className="relative flex h-[88px] sm:h-[135px] w-[112px] lg:w-full items-center justify-center shrink-0">
            <SpecialOfferChestSvg />
          </div>

          {/* Countdown + CTA */}
          <div className="flex flex-col items-end lg:items-center gap-2 lg:w-full">
            <div className="flex items-center justify-center gap-1.5 font-mono text-sm sm:text-lg font-bold text-white tabular-nums">
              <Clock className="h-4 w-4 text-cyan-300" />
              <span>{formatCountdown(offerSeconds)}</span>
            </div>

            <div className="text-[10px] text-cyan-200/85 text-right lg:text-center">
              {supplyGrantReady
                ? 'Command Grant: +250 CR & +1 AL'
                : 'Core Exchange: 300 CR → +1 AL'}
            </div>

            <ChamferActionButton
              label={
                supplyGrantReady
                  ? 'Claim Grant >>'
                  : canExchangeCore
                    ? 'Core Exchange >>'
                    : 'Need 300 CR'
              }
              variant={supplyGrantReady ? 'gold' : 'buy'}
              disabled={!supplyGrantReady && !canExchangeCore}
              onClick={() => {
                if (supplyGrantReady) {
                  onClaimSupplyGrant();
                  triggerConfirmation('Claimed +250 CR & +1 Abyssal Alloy!');
                } else {
                  onExchangeCreditsForCore();
                  triggerConfirmation('Synthesized +1 Abyssal Alloy (300 CR).');
                }
              }}
            />
          </div>
        </aside>
      </div>
    </div>
  );
};
