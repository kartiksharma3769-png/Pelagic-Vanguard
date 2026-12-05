import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowLeft, ArrowRight, Award, BarChart3, Check, ChevronDown, Clock,
  Copy, Crosshair, Gauge, Heart, Layers3, Monitor, Pencil, Plane, Settings,
  Shield, Star, Trophy, Volume2, X, Zap,
} from 'lucide-react';
import { ACHIEVEMENT_CATALOG, getShipImageSrc, SHIP_CATALOG, WEAPON_CATALOG } from '../game/stages';
import { getAchievementProgress, getXpForNextLevel, validateCallsign } from '../game/saveManager';
import type { GameSettings, PlayerSaveData } from '../game/types';
import './PilotProfile.css';

interface PilotProfileModalProps {
  save: PlayerSaveData;
  onUpdateCallsign: (newCallsign: string) => void;
  onOpenObjectives: () => void;
  onOpenShips?: () => void;
  onUpdateSettings: (settings: Partial<GameSettings>) => void;
  onClose?: () => void;
}

function getPilotRankMeta(level: number): {
  title: string;
  subtitle: string;
} {
  if (level >= 12) {
    return { title: 'Hadal Sovereign', subtitle: 'Master of the abyss' };
  }
  if (level >= 8) {
    return { title: 'Vanguard Ace', subtitle: 'Apex trench commander' };
  }
  if (level >= 5) {
    return { title: 'Abyssal Lieutenant', subtitle: 'Veteran deep-sea pilot' };
  }
  if (level >= 3) {
    return { title: 'Trench Scout', subtitle: 'Into the deeper shelf' };
  }
  return { title: 'Rookie Pilot', subtitle: 'Begin your journey' };
}

function formatPlaytime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

export const PilotProfileModal: React.FC<PilotProfileModalProps> = ({
  save,
  onUpdateCallsign,
  onOpenObjectives,
  onOpenShips,
  onUpdateSettings,
  onClose,
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(save.callsign);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!isEditingName) {
      setDraftName(save.callsign);
    }
  }, [save.callsign, isEditingName]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 2400);
    return () => window.clearTimeout(timer);
  }, [message]);

  const nextLevelXp = getXpForNextLevel(save.pilotLevel);
  const xpPct = Math.min(
    100,
    Math.round((save.pilotXp / Math.max(1, nextLevelXp)) * 100),
  );
  const rankMeta = getPilotRankMeta(save.pilotLevel);

  const totalMissions = save.stats.totalSortiesLaunched;
  const totalWins = save.stats.totalVictories;
  const winRate =
    totalMissions > 0 ? Math.round((totalWins / totalMissions) * 100) : 0;
  const playtimeLabel = formatPlaytime(save.stats.totalPlayTimeSeconds);

  // Player stats relative to starter Vanguard-IX loadout (100% baseline)
  const { shieldPct, hullPct, firepowerPct, speedPct } = useMemo(() => {
    const starterShip = SHIP_CATALOG[0];
    const starterPrimary = WEAPON_CATALOG[0];
    const starterSecondary = WEAPON_CATALOG[3];

    const ship =
      SHIP_CATALOG.find((s) => s.id === save.selectedShip) || starterShip;
    const primary =
      WEAPON_CATALOG.find((w) => w.id === save.equippedPrimaryWeapon) ||
      starterPrimary;
    const secondary =
      WEAPON_CATALOG.find((w) => w.id === save.equippedSecondaryWeapon) ||
      starterSecondary;

    const tierMult = (id: keyof typeof save.upgradeTiers) => {
      if (!save.activeUpgrades.includes(id)) return 0;
      const t = save.upgradeTiers[id] || 1;
      return 1 + (t - 1) * 0.35;
    };

    const effShield =
      ship.baseShield + 40 * tierMult('voltaic_shield_capacitor');
    const effHull =
      ship.baseHull +
      35 * tierMult('piezo_hull_regen') +
      25 * tierMult('hadal_pressure_Bulkhead');
    const effSpeed =
      ship.baseSpeed * (1 + 0.14 * tierMult('hydro_thruster_coil'));

    const calcDps = (
      s: typeof starterShip,
      p: typeof starterPrimary,
      sec: typeof starterSecondary,
      overchargeMult: number,
      salvoMult: number,
    ) => {
      const pDps =
        (p.damage / Math.max(0.05, p.cooldownSeconds)) *
        s.cannonDamageMult *
        s.fireRateMult *
        (1 + 0.18 * overchargeMult);
      const sDps =
        (sec.damage / Math.max(0.5, sec.cooldownSeconds * s.torpedoCooldownMult)) *
        s.secondaryDamageMult *
        (1 + 0.2 * salvoMult);
      return pDps + sDps;
    };

    const baseDps = calcDps(starterShip, starterPrimary, starterSecondary, 0, 0);
    const effDps = calcDps(
      ship,
      primary,
      secondary,
      tierMult('cavitation_overcharge'),
      tierMult('quad_torpedo_salvo'),
    );

    return {
      shieldPct: Math.round((effShield / starterShip.baseShield) * 100),
      hullPct: Math.round((effHull / starterShip.baseHull) * 100),
      firepowerPct: Math.round((effDps / Math.max(1, baseDps)) * 100),
      speedPct: Math.round((effSpeed / starterShip.baseSpeed) * 100),
    };
  }, [save]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateCallsign(draftName);
    if (!res.valid) {
      setErrorMsg(res.error || 'Invalid callsign');
      return;
    }
    setErrorMsg(null);
    onUpdateCallsign(res.sanitized);
    setDraftName(res.sanitized);
    setIsEditingName(false);
    setMessage('Callsign saved');
  };

  const ship = SHIP_CATALOG.find(s => s.id === save.selectedShip) || SHIP_CATALOG[0];
  const highestTier = Math.max(...SHIP_CATALOG.filter(s => save.ownedShips.includes(s.id)).map(s => s.tier));
  const highlights = [
    { id: 'ach_campaign_conqueror', icon: Star, detail: 'Clear 9 campaign missions' },
    { id: 'ach_boss_slayer_3', icon: Crosshair, detail: 'Defeat 3 Leviathan bosses' },
    { id: 'ach_fleet_collector', icon: Shield, detail: 'Own 3 different ships' },
  ];

  async function copyId() {
    try {
      await navigator.clipboard.writeText(save.pilotId);
      setMessage('Player ID copied');
    } catch {
      setMessage('Select the ID to copy it');
    }
  }

  return (
    <section className="pilot-dossier" aria-label="Pilot profile">
      <div className="dossier-layout">
        {onClose && <button className="dossier-action self-start" onClick={onClose}><ArrowLeft /> Back</button>}
        <div className="dossier-main">
          <section className="dossier-card dossier-identity">
            <div className="dossier-portrait">
              <div className="dossier-hex"><img src="/assets/lobby/pilot_avatar.jpg" alt="Pilot portrait" /></div>
            </div>
            <div className="dossier-name">
              {isEditingName ? (
                <form onSubmit={handleSaveName}>
                  <input aria-label="Callsign" autoFocus maxLength={16} value={draftName}
                    onChange={e => setDraftName(e.target.value)} onKeyDown={e => {
                      if (e.key === 'Escape') { e.stopPropagation(); setIsEditingName(false); setErrorMsg(null); }
                    }} />
                  <button aria-label="Save callsign"><Check /></button>
                  <button type="button" aria-label="Cancel edit" onClick={() => { setIsEditingName(false); setErrorMsg(null); }}><X /></button>
                </form>
              ) : (
                <><h2>{save.callsign}</h2><button aria-label="Edit callsign" onClick={() => {
                  setDraftName(save.callsign); setErrorMsg(null); setMessage(''); setIsEditingName(true);
                }}><Pencil /></button></>
              )}
            </div>
            <div className="dossier-id">
              <span>Player ID · {save.pilotId}</span>
              <button aria-label="Copy player ID" onClick={copyId}><Copy /></button>
            </div>
            {(errorMsg || message) && <small role="status" className="dossier-feedback">{errorMsg || message}</small>}
            <div className="dossier-level">
              <strong>Level {save.pilotLevel}</strong>
              <div><progress aria-label="Pilot level progress" max="100" value={xpPct} /><span>{save.pilotXp.toLocaleString()} / {nextLevelXp.toLocaleString()}</span></div>
            </div>
            <div className="dossier-rank"><span className="rank-medal"><Award /></span><div><strong>{rankMeta.title}</strong><small>{rankMeta.subtitle}</small></div></div>
            <div className="dossier-motto">Explore <i>•</i> Fight <i>•</i> Conquer</div>
          </section>

          <section className="dossier-card dossier-overview">
            <h3><Activity /> Account Overview</h3>
            <div className="dossier-metrics">
              {[
                { label: 'Total Missions', value: totalMissions, icon: Trophy, color: '#ffbf32' },
                { label: 'Total Wins', value: totalWins, icon: Star, color: '#28d9ff' },
                { label: 'Win Rate', value: winRate + '%', icon: Crosshair, color: '#2deaca' },
                { label: 'Playtime', value: playtimeLabel, icon: Clock, color: '#2bd6fd' },
              ].map(({ label, value, icon: Icon, color }) => <div key={label}><Icon style={{ color }} /><small>{label}</small><strong>{value.toLocaleString()}</strong></div>)}
            </div>
          </section>

          <section className="dossier-card dossier-fleet">
            <h3><Plane /> Ships &amp; Progress</h3>
            <div className="dossier-fleet-body">
              <div className="dossier-ship"><div className="dossier-platform" /><img src={getShipImageSrc(ship)} alt={ship.classLabel + ' class artwork'} /></div>
              <div className="dossier-fleet-numbers">
                <div><Plane /><span><small>Owned Ships</small><strong>{save.ownedShips.length} / {SHIP_CATALOG.length}</strong></span></div>
                <div><Star /><span><small>Highest Ship Tier</small><strong>Tier {highestTier}</strong></span></div>
                {onOpenShips && <button className="dossier-action" onClick={onOpenShips}>View All Ships <ArrowRight /></button>}
              </div>
            </div>
          </section>

          <section className="dossier-card dossier-achievements">
            <h3><Trophy /> Achievements</h3>
            <div className="dossier-milestones">
              {highlights.map(({ id, icon: Icon, detail }) => {
                const achievement = ACHIEVEMENT_CATALOG.find(a => a.id === id)!;
                const goal = achievement.targetValue;
                const value = save.claimedAchievements.includes(id) ? goal : Math.min(goal, getAchievementProgress(achievement, save));
                return <div className="dossier-milestone" key={id}>
                  <span className="dossier-badge"><Icon /></span>
                  <div><strong>{achievement.title}</strong><small>{detail}</small>
                    <div className="dossier-track"><progress max={goal} value={value} aria-label={achievement.title} /><span>{value} / {goal}</span>{value >= goal && <Check />}</div>
                  </div>
                </div>;
              })}
            </div>
            <button className="dossier-link" onClick={onOpenObjectives}>View All Achievements <ArrowRight /></button>
          </section>
        </div>

        <div className="dossier-lower">
          <section className="dossier-card dossier-stats">
            <h3><BarChart3 /> Player Stats</h3>
            <div className="dossier-gauges" title="Relative to the starter Vanguard loadout">
              {[
                { label: 'Shield', value: shieldPct, icon: Shield, color: '#25dc87' },
                { label: 'Hull', value: hullPct, icon: Heart, color: '#ff5063' },
                { label: 'Firepower', value: firepowerPct, icon: Zap, color: '#ffc444' },
                { label: 'Speed', value: speedPct, icon: Gauge, color: '#bf6aff' },
              ].map(({ label, value, icon: Icon, color }) => <div key={label}>
                <span className="dossier-ring" style={{ color, background: `conic-gradient(${color} ${Math.min(100, value)}%, #17334a 0)` }}><Icon /></span>
                <small>{label}</small><strong>{value}%</strong>
              </div>)}
            </div>
          </section>
          <section className="dossier-card dossier-prefs">
            <h3><Settings /> Settings &amp; Preferences</h3>
            <div className="dossier-options">
              <label><Monitor /> Graphics Quality <span><select value={save.settings.graphicsQuality} onChange={e => onUpdateSettings({ graphicsQuality: e.target.value as GameSettings['graphicsQuality'] })}>
                <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
              </select><ChevronDown /></span></label>
              <label><Layers3 /> Frame Rate <span><select value={save.settings.fpsCap} onChange={e => onUpdateSettings({ fpsCap: e.target.value === '30' ? 30 : 60 })}>
                <option value="30">30 FPS</option><option value="60">60 FPS</option>
              </select><ChevronDown /></span></label>
              <div><Volume2 /> Game Audio <button className="dossier-toggle" role="switch" aria-label="Game audio" aria-checked={!save.settings.muted}
                onClick={() => onUpdateSettings({ muted: !save.settings.muted })}><span /></button></div>
            </div>
          </section>
          <div className="dossier-card dossier-brand">
            <strong>Pelagic Vanguard</strong><small>Dive Deeper. Fight Stronger.</small>
            <img src="/assets/lobby/whale_layer.png" alt="" />
          </div>
        </div>
      </div>
    </section>
  );
};

