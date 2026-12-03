import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Edit3,
  Eye,
  EyeOff,
  Globe,
  Layers,
  Lock,
  MapPin,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  MapPinIcon,
  PlayerProfile,
  WorldMapPin,
} from '../types/game';
import {
  ARENAS,
  DUNGEONS,
  OVERWORLD_MAP,
  SECRET_WORLD_BOSSES,
  WORLD_EVENT_ZONES,
} from '../data/gameCatalog';
import {
  ATLAS_AREA_STATS,
  ATLAS_BRIDGES,
  ATLAS_CITIES,
  ATLAS_FORESTS,
  ATLAS_MAP_TILES,
  ATLAS_MOUNTAINS,
  ATLAS_REALMS,
  ATLAS_RIVERS,
  ATLAS_ROADS,
  ATLAS_SEA_ROUTES,
  ATLAS_VOLCANOES,
  WORLD_ATLAS_RADIUS,
  type AtlasCityDef,
  type AtlasRealmId,
} from '../data/etheriaWorldAtlas';
import { CHUNK_SIZE } from '../engine/worldStreamer';
import {
  GATEKEEPER_FREE_WAYSTONE_ID,
  WORLD_CITIES,
  WORLD_MANA_STAMINA_LAWS,
  WORLD_TEMPLES,
  computeGatekeeperTollGold,
} from '../data/worldLaws';
import { trEntity } from '../i18n/translations';
import { formatEtheriaHourHHMM, getEtheriaClockSnapshot } from '../engine/worldClock';

interface WorldMapModalProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  language: AppLanguage;
  playerX?: number;
  playerZ?: number;
  currentChunkKey?: string;
  cartographyActive: boolean;
  inCombat?: boolean;
  worldTimeHour?: number;
  onToggleCartography: (next?: boolean) => void;
  onTeleportWaystone?: (x: number, z: number, label: string) => void;
  onPayGatekeeperToll?: (costGold: number, destLabel: string) => { ok: boolean; message: string };
  onTargetedScrollTeleport?: (x: number, z: number, label: string) => boolean;
  onAddMapPin: (pin: Omit<WorldMapPin, 'id' | 'createdAt'>) => void;
  onUpdateMapPin: (id: string, patch: Partial<Pick<WorldMapPin, 'label' | 'note' | 'icon' | 'color'>>) => void;
  onDeleteMapPin: (id: string) => void;
}

const PIN_ICONS: { id: MapPinIcon; labelAr: string; labelEn: string }[] = [
  { id: 'note', labelAr: 'ملاحظة', labelEn: 'Note' },
  { id: 'danger', labelAr: 'خطر', labelEn: 'Danger' },
  { id: 'loot', labelAr: 'كنز', labelEn: 'Loot' },
  { id: 'resource', labelAr: 'موارد', labelEn: 'Resource' },
  { id: 'temple', labelAr: 'معبد', labelEn: 'Temple' },
];

const PIN_COLORS = ['#E6B85C', '#38BDF8', '#EF4444', '#10B981', '#A855F7'];

const WORLD_VIEW_SPAN = WORLD_ATLAS_RADIUS * 2 + 400; // 20,400m SVG box

function pointsToSvgPolyline(pts: Array<{ x: number; z: number }>): string {
  return pts.map((p) => `${p.x},${p.z}`).join(' ');
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  open,
  onClose,
  profile,
  language,
  playerX = 0,
  playerZ = 0,
  currentChunkKey = '0,0',
  cartographyActive,
  inCombat = false,
  worldTimeHour,
  onToggleCartography,
  onTeleportWaystone,
  onPayGatekeeperToll,
  onTargetedScrollTeleport,
  onAddMapPin,
  onUpdateMapPin,
  onDeleteMapPin,
}) => {
  const isEn = language === 'en';
  const [scope, setScope] = useState<'kingdom' | 'continent'>('continent');
  const [atlasLayerMode, setAtlasLayerMode] = useState<'atlas' | 'fog'>('fog');
  const [selectedCity, setSelectedCity] = useState<AtlasCityDef | null>(null);
  const [realmFilter, setRealmFilter] = useState<AtlasRealmId | 'all'>('all');
  const [usingTargetedScroll, setUsingTargetedScroll] = useState(false);
  const [mapNotice, setMapNotice] = useState<{ text: string; kind: 'ok' | 'warn' } | null>(null);
  const [placingPin, setPlacingPin] = useState(false);
  const [draftCoord, setDraftCoord] = useState<{ x: number; z: number } | null>(null);
  const [editingPinId, setEditingPinId] = useState<string | null>(null);
  const [pinLabel, setPinLabel] = useState('');
  const [pinNote, setPinNote] = useState('');
  const [pinIcon, setPinIcon] = useState<MapPinIcon>('note');
  const [pinColor, setPinColor] = useState('#E6B85C');
  const svgRef = useRef<SVGSVGElement | null>(null);

  const exploredCenters = useMemo(() => {
    return profile.exploredChunks
      .map((k) => {
        const [cxStr, czStr] = k.split(',');
        return {
          key: k,
          x: Number(cxStr) * CHUNK_SIZE,
          z: Number(czStr) * CHUNK_SIZE,
        };
      })
      .filter((c) => Number.isFinite(c.x) && Number.isFinite(c.z));
  }, [profile.exploredChunks]);

  const discoveredCitiesCount = useMemo(() => {
    return ATLAS_CITIES.filter((city) => {
      if (city.id === 'haven_sanctuary' || profile.discoveredRegions.includes(city.regionId)) return true;
      for (const c of exploredCenters) {
        if (Math.hypot(city.x - c.x, city.z - c.z) <= CHUNK_SIZE * 1.15) return true;
      }
      return false;
    }).length;
  }, [exploredCenters, profile.discoveredRegions]);

  const explorationPct = useMemo(() => {
    const score =
      exploredCenters.length * 1.35 +
      profile.discoveredRegions.length * 3.8 +
      discoveredCitiesCount * 1.1;
    return Math.max(2, Math.min(100, Math.round((score / 150) * 100)));
  }, [exploredCenters.length, profile.discoveredRegions.length, discoveredCitiesCount]);

  const filteredAtlasCities = useMemo(() => {
    if (realmFilter === 'all') return ATLAS_CITIES;
    return ATLAS_CITIES.filter((c) => c.realmId === realmFilter);
  }, [realmFilter]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc, true);
    return () => window.removeEventListener('keydown', handleEsc, true);
  }, [open, onClose]);

  if (!open) return null;

  const isPointRevealed = (x: number, z: number, regionId?: string) => {
    if (regionId && profile.discoveredRegions.includes(regionId)) return true;
    for (const c of exploredCenters) {
      if (Math.hypot(x - c.x, z - c.z) <= CHUNK_SIZE * 1.15) return true;
    }
    return false;
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!placingPin || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const nz = (e.clientY - rect.top) / Math.max(1, rect.height);
    const span = scope === 'kingdom' ? 1440 : WORLD_VIEW_SPAN;
    const min = -span / 2;
    const wx = Math.round(min + nx * span);
    const wz = Math.round(min + nz * span);
    setEditingPinId(null);
    setDraftCoord({ x: wx, z: wz });
    setPinLabel('');
    setPinNote('');
    setPlacingPin(false);
  };

  const handleSavePin = () => {
    const cleanLabel = pinLabel.trim() || (isEn ? 'Map Note' : 'علامة على الخريطة');
    if (editingPinId) {
      onUpdateMapPin(editingPinId, {
        label: cleanLabel,
        note: pinNote.trim(),
        icon: pinIcon,
        color: pinColor,
      });
      setEditingPinId(null);
      setPinLabel('');
      setPinNote('');
      return;
    }
    if (draftCoord) {
      onAddMapPin({
        x: draftCoord.x,
        z: draftCoord.z,
        label: cleanLabel,
        note: pinNote.trim(),
        icon: pinIcon,
        color: pinColor,
      });
      setDraftCoord(null);
      setPinLabel('');
      setPinNote('');
    }
  };

  const startEditPin = (pin: WorldMapPin) => {
    setDraftCoord(null);
    setEditingPinId(pin.id);
    setPinLabel(pin.label);
    setPinNote(pin.note || '');
    setPinIcon(pin.icon);
    setPinColor(pin.color);
  };

  const pinRadius = scope === 'kingdom' ? 20 : 250;
  const halfSpan = WORLD_VIEW_SPAN / 2;
  const targetedScrollQty = profile.consumables.scroll_tp_targeted || 0;
  const randomScrollQty = profile.consumables.scroll_tp_random || 0;

  const handleTravelAttempt = (
    x: number,
    z: number,
    label: string,
    kind: 'free_haven' | 'waystone' | 'port' | 'capital' | 'city' | 'pin'
  ) => {
    if (!inCombat) {
      setMapNotice({
        text: isEn ? 'Enter Etheria World first to use Instant Teleport.' : 'ادخل عالم إيثيريا أولاً لاستخدام الانتقال الآني.',
        kind: 'warn',
      });
      return;
    }

    if (usingTargetedScroll) {
      if (targetedScrollQty <= 0) {
        setMapNotice({
          text: isEn
            ? 'No Targeted Imperial Scroll owned! Buy one from a City Market (480G).'
            : 'لا تملك لفافة انتقال محدّد! اشترها من سوق المدينة (480 ذهب).',
          kind: 'warn',
        });
        return;
      }
      const ok = onTargetedScrollTeleport?.(x, z, label);
      if (ok) {
        onClose();
      } else {
        setMapNotice({
          text: isEn ? 'Could not activate Targeted Imperial Scroll.' : 'تعذّر تفعيل لفافة الانتقال المحدّد.',
          kind: 'warn',
        });
      }
      return;
    }

    if (kind === 'city' || kind === 'pin') {
      setMapNotice({
        text: isEn
          ? 'Gatekeepers only connect capitals, ports & waystones. Enable "Targeted Scroll" to warp to any city or pin!'
          : 'حراس البوابات ينقلون للعواصم والموانئ والأحجار فقط. فعّل «لفافة الانتقال المحدّد» للانتقال لأي مدينة أو علامة!',
        kind: 'warn',
      });
      return;
    }

    if (kind === 'free_haven') {
      onTeleportWaystone?.(x, z, label);
      onClose();
      return;
    }

    const toll = computeGatekeeperTollGold(
      playerX,
      playerZ,
      x,
      z,
      kind === 'capital' ? 'capital' : kind === 'port' ? 'port' : 'waystone'
    );
    if (toll > 0 && onPayGatekeeperToll) {
      const res = onPayGatekeeperToll(toll, label);
      if (!res.ok) {
        setMapNotice({ text: res.message, kind: 'warn' });
        return;
      }
    }
    onTeleportWaystone?.(x, z, label);
    onClose();
  };

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      role="dialog"
      aria-modal="true"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[95] bg-[#050912]/94 backdrop-blur-sm flex flex-col p-2 sm:p-5 overflow-y-auto overscroll-contain"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="m-auto w-full max-w-6xl max-h-full landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#38BDF8]/35 overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="landscape-modal-header relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 p-3 sm:px-6 sm:py-4 shrink-0 bg-[#0A1120]">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <Compass className="w-5 h-5 text-[#E6B85C] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-lg font-extrabold text-[#F8FAFC] truncate">
                {isEn
                  ? 'Etheria Master World Atlas & Exploration Map (20,000m)'
                  : 'الأطلس المرجعي لعالم إيثيريا — القارتان وشبه القارة والأنهار والمدن الـ 100'}
              </h2>
              <p className="landscape-modal-subtitle text-[11px] text-[#94A3B8] truncate tabular-nums">
                {isEn ? 'Sector' : 'القطاع'}{' '}
                <span dir="ltr" className="inline-block font-mono-num text-[#38BDF8]">[{currentChunkKey}]</span> ·{' '}
                {isEn ? 'Explored' : 'المستكشف'}{' '}
                <span className="font-mono-num text-[#E6B85C]">{explorationPct}%</span> ·{' '}
                {isEn ? 'Cities' : 'المدن'}{' '}
                <span className="font-mono-num text-[#34D399]">{discoveredCitiesCount}/100</span>
                {' · '}
                {(() => {
                  const snap = getEtheriaClockSnapshot();
                  const displayTime =
                    worldTimeHour !== undefined ? formatEtheriaHourHHMM(worldTimeHour) : snap.formattedTime;
                  return (
                    <span dir="ltr" className="font-mono-num text-[#FDE68A]">
                      {displayTime} · {isEn ? snap.watchLabelEn : snap.watchLabelAr} ({snap.cycleOfDay}/4)
                    </span>
                  );
                })()}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2 shrink-0 max-w-full overflow-x-auto no-scrollbar">
            {inCombat && onTargetedScrollTeleport && (
              <button
                type="button"
                onClick={() => {
                  setMapNotice(null);
                  setUsingTargetedScroll((v) => !v);
                }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  usingTargetedScroll
                    ? 'bg-[#2C1F09] border-[#E6B85C] text-[#FDE68A]'
                    : targetedScrollQty > 0
                      ? 'bg-[#13192A] border-[#E6B85C]/40 text-[#E6B85C]'
                      : 'bg-[#0F172A] border-white/10 text-[#64748B]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isEn ? 'Targeted Scroll' : 'لفافة محدّدة'} (×{targetedScrollQty})
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleCartography(!cartographyActive)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                cartographyActive
                  ? 'bg-[#0E2B44] border-[#38BDF8] text-[#7DD3FC]'
                  : 'bg-[#0F172A] border-white/15 text-[#94A3B8]'
              }`}
            >
              {cartographyActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>
                {cartographyActive
                  ? isEn
                    ? `Cartography ON (-${WORLD_MANA_STAMINA_LAWS.cartographyManaPerSec} Mana/s)`
                    : `تفعيل الرسم (-${WORLD_MANA_STAMINA_LAWS.cartographyManaPerSec} مانا/ث)`
                  : isEn
                    ? 'Cartography OFF (0 Mana)'
                    : 'الرسم مغلق (0 مانا)'}
              </span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-[#1A2844] hover:bg-[#EF4444]/25 border border-white/20 text-[#F8FAFC] cursor-pointer shrink-0"
              aria-label={isEn ? 'Close Map' : 'إغلاق الخريطة'}
              title={isEn ? 'Close (Esc)' : 'إغلاق (Esc)'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {mapNotice && (
          <div
            className={`px-4 py-2 text-xs font-bold border-b flex items-center justify-between gap-2 ${
              mapNotice.kind === 'warn'
                ? 'bg-[#2A1318] border-rose-500/40 text-rose-200'
                : 'bg-[#0D2821] border-emerald-500/40 text-emerald-200'
            }`}
          >
            <span>{mapNotice.text}</span>
            <button
              type="button"
              onClick={() => setMapNotice(null)}
              className="text-white/70 hover:text-white cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {/* Body */}
        <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 landscape-split-12 gap-4 items-start">
            {/* Interactive World Map Canvas */}
            <div className="lg:col-span-7 landscape-span-7 bg-[#060B15] border border-white/10 rounded-xl p-3 flex flex-col items-center gap-2.5">
              <div className="w-full flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setScope('continent')}
                  className={`flex-1 py-1.5 px-2.5 rounded-lg font-bold border flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    scope === 'continent'
                      ? 'system-btn-primary'
                      : 'bg-[#0F172A] border-white/10 text-[#94A3B8]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Full World Atlas (20,000m)' : 'خريطة العالم الكاملة (20,000م)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScope('kingdom')}
                  className={`flex-1 py-1.5 px-2.5 rounded-lg font-bold border whitespace-nowrap cursor-pointer ${
                    scope === 'kingdom'
                      ? 'system-btn-primary'
                      : 'bg-[#0F172A] border-white/10 text-[#94A3B8]'
                  }`}
                >
                  {isEn ? 'Central Subcontinent (9 Regions)' : 'شبه القارة الوسطى (الأقاليم الـ 9)'}
                </button>

                {scope === 'continent' && (
                  <button
                    type="button"
                    onClick={() => setAtlasLayerMode((m) => (m === 'atlas' ? 'fog' : 'atlas'))}
                    className={`py-1.5 px-2.5 rounded-lg font-bold border flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                      atlasLayerMode === 'atlas'
                        ? 'bg-[#0F2A3F] border-[#38BDF8]/55 text-[#7DD3FC]'
                        : 'bg-[#0F172A] border-white/15 text-[#CBD5E1]'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>
                      {atlasLayerMode === 'atlas'
                        ? isEn
                          ? 'Atlas View'
                          : 'عرض الأطلس'
                        : isEn
                          ? 'Fog-of-War'
                          : 'ضباب الاستكشاف'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setPlacingPin((v) => !v)}
                  className={`py-1.5 px-2.5 rounded-lg font-bold border flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                    placingPin
                      ? 'bg-[#E6B85C] text-[#080D1A] border-[#FDE68A]'
                      : 'bg-[#0F172A] border-[#E6B85C]/40 text-[#E6B85C]'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{placingPin ? (isEn ? 'Click Map' : 'انقر بالخريطة') : isEn ? 'Pin' : 'علامة'}</span>
                </button>
              </div>

              {scope === 'kingdom' ? (
                <svg
                  ref={svgRef}
                  onClick={handleSvgClick}
                  viewBox="-720 -720 1440 1440"
                  className={`w-full max-w-[460px] landscape-map-svg aspect-square rounded-full ${placingPin ? 'cursor-crosshair' : ''}`}
                >
                  <defs>
                    <mask id="kingdom-fog-mask">
                      <rect x="-720" y="-720" width="1440" height="1440" fill="black" />
                      {OVERWORLD_MAP.regions?.map((reg) =>
                        profile.discoveredRegions.includes(reg.id) ? (
                          <circle key={`mk_${reg.id}`} cx={reg.x} cy={reg.z} r={reg.radius + 45} fill="white" />
                        ) : null
                      )}
                      {exploredCenters.map((c) => (
                        <circle key={`mc_${c.key}`} cx={c.x} cy={c.z} r={CHUNK_SIZE * 0.95} fill="white" />
                      ))}
                      <circle cx={playerX} cy={playerZ} r={170} fill="white" />
                    </mask>
                  </defs>

                  <circle cx={0} cy={0} r={705} fill="#04070F" stroke="#1E293B" strokeWidth={8} />

                  <g mask="url(#kingdom-fog-mask)">
                    <circle cx={0} cy={0} r={700} fill="#0F1829" stroke="#E6B85C" strokeOpacity={0.45} strokeWidth={8} />

                    {/* Subcontinent Rivers (Silver & Crystal) */}
                    {ATLAS_RIVERS.slice(0, 2).map((rv) => (
                      <polyline
                        key={`sub_rv_${rv.id}`}
                        points={pointsToSvgPolyline(rv.points)}
                        fill="none"
                        stroke={rv.color}
                        strokeWidth={rv.width}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeOpacity={0.78}
                      />
                    ))}

                    {/* Subcontinent Bridges */}
                    {ATLAS_BRIDGES.filter((b) => Math.hypot(b.x, b.z) <= 720).map((br) => (
                      <rect
                        key={`sub_br_${br.id}`}
                        x={br.x - 18}
                        y={br.z - 10}
                        width={36}
                        height={20}
                        rx={3}
                        fill="#D97706"
                        stroke="#FEF3C7"
                        strokeWidth={4}
                      />
                    ))}

                    {OVERWORLD_MAP.regions?.map((reg) => {
                      const discovered = profile.discoveredRegions.includes(reg.id);
                      const hasCenterCity = reg.id === 'haven_village';
                      return (
                        <g key={reg.id}>
                          <circle
                            cx={reg.x}
                            cy={reg.z}
                            r={reg.radius}
                            fill={reg.color}
                            fillOpacity={discovered ? 0.24 : 0.08}
                            stroke={reg.color}
                            strokeOpacity={discovered ? 0.8 : 0.3}
                            strokeWidth={5}
                          />
                          {discovered && !hasCenterCity && (
                            <text
                              x={reg.x}
                              y={reg.z + reg.radius * 0.52}
                              textAnchor="middle"
                              fill="#CBD5E1"
                              fillOpacity={0.85}
                              fontSize={30}
                              fontWeight="700"
                              paintOrder="stroke"
                              stroke="#04070F"
                              strokeWidth={8}
                              strokeLinejoin="round"
                            >
                              {trEntity(language, reg.id, reg.name)}
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {OVERWORLD_MAP.worldChests?.map((c) => {
                      if (!isPointRevealed(c.x, c.z)) return null;
                      const opened = profile.openedWorldChests.includes(c.id);
                      return (
                        <rect
                          key={c.id}
                          x={c.x - 14}
                          y={c.z - 14}
                          width={28}
                          height={28}
                          rx={4}
                          fill={opened ? '#475569' : '#E6B85C'}
                          opacity={opened ? 0.45 : 0.95}
                        />
                      );
                    })}

                    {OVERWORLD_MAP.sceneryProps
                      ?.filter((p) => p.kind === 'dungeon_gate' && p.dungeonId)
                      .map((dg) => {
                        if (!isPointRevealed(dg.x, dg.z)) return null;
                        const dInfo = DUNGEONS[dg.dungeonId!];
                        return (
                          <g key={dg.id}>
                            <title>{dInfo ? trEntity(language, dInfo.id, dInfo.name) : dg.id}</title>
                            <polygon
                              points={`${dg.x},${dg.z - 22} ${dg.x + 20},${dg.z + 16} ${dg.x - 20},${dg.z + 16}`}
                              fill={dg.accentColor || '#A855F7'}
                              stroke="#FDE68A"
                              strokeWidth={5}
                            />
                          </g>
                        );
                      })}

                    {WORLD_CITIES.map((city) => {
                      const revealed = city.id === 'haven_sanctuary' || isPointRevealed(city.x, city.z, city.regionId);
                      if (!revealed) return null;
                      return (
                        <g key={city.id}>
                          <title>{isEn ? city.nameEn : city.nameAr}</title>
                          <circle
                            cx={city.x}
                            cy={city.z}
                            r={city.safeRadius + 6}
                            fill={city.accentColor}
                            fillOpacity={0.18}
                            stroke={city.accentColor}
                            strokeWidth={6}
                            strokeDasharray="10 6"
                          />
                          <circle cx={city.x} cy={city.z} r={14} fill={city.accentColor} stroke="#FFFFFF" strokeWidth={4} />
                        </g>
                      );
                    })}

                    {WORLD_TEMPLES.map((temple) => {
                      if (!isPointRevealed(temple.x, temple.z, temple.regionId)) return null;
                      const claimed = profile.claimedTemples.includes(temple.id);
                      return (
                        <g key={temple.id}>
                          <title>{isEn ? temple.nameEn : temple.nameAr}</title>
                          <rect
                            x={temple.x - 16}
                            y={temple.z - 16}
                            width={32}
                            height={32}
                            transform={`rotate(45 ${temple.x} ${temple.z})`}
                            fill={claimed ? '#10B981' : temple.accentColor}
                            stroke="#FEF3C7"
                            strokeWidth={5}
                          />
                        </g>
                      );
                    })}

                    {Object.values(ARENAS).map((arena) => {
                      if (!arena.worldCoord) return null;
                      if (!isPointRevealed(arena.worldCoord.x, arena.worldCoord.z, arena.continentRegionId)) return null;
                      return (
                        <g key={`ar_${arena.id}`}>
                          <title>{trEntity(language, arena.id, arena.name)}</title>
                          <circle
                            cx={arena.worldCoord.x}
                            cy={arena.worldCoord.z}
                            r={16}
                            fill="#EF4444"
                            stroke="#FDE68A"
                            strokeWidth={4}
                          />
                        </g>
                      );
                    })}
                  </g>

                  {OVERWORLD_MAP.worldWaystones?.map((ws) => {
                    const unlocked =
                      ws.regionId === 'haven_village' || profile.discoveredRegions.includes(ws.regionId);
                    if (!unlocked) return null;
                    const label = trEntity(language, ws.id, ws.name);
                    return (
                      <g
                        key={ws.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (placingPin || !inCombat || !onTeleportWaystone) return;
                          onTeleportWaystone(ws.x, ws.z, label);
                          onClose();
                        }}
                        className={inCombat && onTeleportWaystone ? 'cursor-pointer' : ''}
                      >
                        <title>{label}</title>
                        <circle cx={ws.x} cy={ws.z} r={34} fill={ws.color} fillOpacity={0.22} />
                        <circle cx={ws.x} cy={ws.z} r={20} fill={ws.color} stroke="#FFFFFF" strokeWidth={5} />
                      </g>
                    );
                  })}

                  {profile.mapPins.map((pin) => (
                    <g
                      key={pin.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditPin(pin);
                      }}
                      className="cursor-pointer"
                    >
                      <title>{pin.label}</title>
                      <circle cx={pin.x} cy={pin.z} r={pinRadius} fill={pin.color} stroke="#FFFFFF" strokeWidth={4} />
                      <circle cx={pin.x} cy={pin.z} r={pinRadius * 0.4} fill="#080D1A" />
                    </g>
                  ))}

                  {WORLD_CITIES.map((city) => {
                    const revealed = city.id === 'haven_sanctuary' || isPointRevealed(city.x, city.z, city.regionId);
                    if (!revealed) return null;
                    const placeBelow = city.z < -340;
                    const labelY = placeBelow ? city.z + city.safeRadius + 46 : city.z - city.safeRadius - 30;
                    return (
                      <text
                        key={`clbl_${city.id}`}
                        x={city.x}
                        y={labelY}
                        textAnchor="middle"
                        fill="#FEF3C7"
                        fontSize={28}
                        fontWeight="800"
                        paintOrder="stroke"
                        stroke="#04070F"
                        strokeWidth={10}
                        strokeLinejoin="round"
                        className="pointer-events-none select-none"
                      >
                        {isEn ? city.nameEn : city.nameAr}
                      </text>
                    );
                  })}

                  <circle cx={playerX} cy={playerZ} r={26} fill="#38BDF8" fillOpacity={0.3} />
                  <circle cx={playerX} cy={playerZ} r={14} fill="#F8FAFC" stroke="#E6B85C" strokeWidth={6} />
                </svg>
              ) : (
                <svg
                  ref={svgRef}
                  onClick={handleSvgClick}
                  viewBox={`${-halfSpan} ${-halfSpan} ${WORLD_VIEW_SPAN} ${WORLD_VIEW_SPAN}`}
                  className={`w-full max-w-[490px] landscape-map-svg aspect-square rounded-full ${placingPin ? 'cursor-crosshair' : ''}`}
                >
                  <defs>
                    <clipPath id="world-circle-clip">
                      <circle cx={0} cy={0} r={WORLD_ATLAS_RADIUS} />
                    </clipPath>
                    <mask id="world-fog-mask">
                      <rect x={-halfSpan} y={-halfSpan} width={WORLD_VIEW_SPAN} height={WORLD_VIEW_SPAN} fill="black" />
                      <circle cx={0} cy={0} r={960} fill="white" />
                      {exploredCenters.map((c) => (
                        <circle key={`wfm_${c.key}`} cx={c.x} cy={c.z} r={CHUNK_SIZE * 1.45} fill="white" />
                      ))}
                      <circle cx={playerX} cy={playerZ} r={420} fill="white" />
                    </mask>
                  </defs>

                  {/* Encircling Great Ocean Base */}
                  <circle cx={0} cy={0} r={WORLD_ATLAS_RADIUS} fill="#05172E" stroke="#1E3A5F" strokeWidth={110} />

                  <g
                    clipPath="url(#world-circle-clip)"
                    opacity={atlasLayerMode === 'fog' ? 0.28 : 1}
                  >
                    {/* Fixed Deterministic Atlas Geography Tiles (Continents, Seas, Forests, Volcanoes, Kingdoms) */}
                    {ATLAS_MAP_TILES.filter((t) => t.isLand || t.color !== '#071B36').map((tile, idx) => (
                      <rect
                        key={`at_${idx}`}
                        x={tile.x}
                        y={tile.z}
                        width={tile.size}
                        height={tile.size}
                        fill={tile.color}
                      />
                    ))}

                    {/* Mountain Spine & Plateaus */}
                    {ATLAS_MOUNTAINS.map((m) => (
                      <polyline
                        key={`mt_${m.id}`}
                        points={pointsToSvgPolyline(m.points)}
                        fill="none"
                        stroke={m.color}
                        strokeWidth={m.isPlateau ? 420 : 280}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeOpacity={m.isPlateau ? 0.34 : 0.65}
                        strokeDasharray={m.isPlateau ? '240 160' : undefined}
                      />
                    ))}

                    {/* 5 Great Forests Highlight Halos (including Elf & Fairy Forests) */}
                    {ATLAS_FORESTS.map((f) => (
                      <g key={`fr_${f.id}`}>
                        <ellipse
                          cx={f.x}
                          cy={f.z}
                          rx={f.rx}
                          ry={f.rz}
                          transform={`rotate(${(f.rot * 180) / Math.PI} ${f.x} ${f.z})`}
                          fill={f.color}
                          fillOpacity={0.22}
                          stroke={f.color}
                          strokeOpacity={0.75}
                          strokeWidth={45}
                        />
                        <text
                          x={f.x}
                          y={f.z - f.rz * 0.25}
                          textAnchor="middle"
                          fill="#ECFDF5"
                          fontSize={320}
                          fontWeight="800"
                          paintOrder="stroke"
                          stroke="#04070F"
                          strokeWidth={95}
                          className="pointer-events-none select-none"
                        >
                          {isEn ? f.nameEn : f.nameAr}
                        </text>
                      </g>
                    ))}

                    {/* Sea Shipping Lanes (Inner Seas, Strait, Enclosed Sea) */}
                    {ATLAS_SEA_ROUTES.map((sr) => (
                      <polyline
                        key={`sr_${sr.id}`}
                        points={pointsToSvgPolyline(sr.points)}
                        fill="none"
                        stroke="#7DD3FC"
                        strokeWidth={45}
                        strokeDasharray="160 140"
                        strokeOpacity={0.65}
                      />
                    ))}

                    {/* Continental Highways */}
                    {ATLAS_ROADS.map((rd) => (
                      <polyline
                        key={`rd_${rd.id}`}
                        points={pointsToSvgPolyline(rd.points)}
                        fill="none"
                        stroke={rd.isImperialHighway ? '#E6B85C' : '#94A3B8'}
                        strokeWidth={rd.isImperialHighway ? 68 : 42}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeOpacity={0.62}
                      />
                    ))}

                    {/* 7 Major Named Rivers */}
                    {ATLAS_RIVERS.map((rv) => (
                      <polyline
                        key={`rv_${rv.id}`}
                        points={pointsToSvgPolyline(rv.points)}
                        fill="none"
                        stroke={rv.color}
                        strokeWidth={Math.max(85, rv.width * 2.6)}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeOpacity={0.94}
                      />
                    ))}

                    {/* River Stone Bridges */}
                    {ATLAS_BRIDGES.map((br) => (
                      <circle
                        key={`br_${br.id}`}
                        cx={br.x}
                        cy={br.z}
                        r={135}
                        fill="#F59E0B"
                        stroke="#FFFBEB"
                        strokeWidth={35}
                      />
                    ))}

                    {/* Two Volcanoes */}
                    {ATLAS_VOLCANOES.map((v) => (
                      <g key={`vol_${v.id}`}>
                        <title>{isEn ? v.nameEn : v.nameAr}</title>
                        <circle cx={v.x} cy={v.z} r={v.slopeRadius} fill="#EA580C" fillOpacity={0.2} />
                        <polygon
                          points={`${v.x},${v.z - 420} ${v.x + 360},${v.z + 290} ${v.x - 360},${v.z + 290}`}
                          fill="#DC2626"
                          stroke="#FDE047"
                          strokeWidth={55}
                        />
                        <text
                          x={v.x}
                          y={v.z + 650}
                          textAnchor="middle"
                          fill="#FED7AA"
                          fontSize={310}
                          fontWeight="800"
                          paintOrder="stroke"
                          stroke="#04070F"
                          strokeWidth={95}
                          className="pointer-events-none select-none"
                        >
                          {isEn ? v.nameEn : v.nameAr}
                        </text>
                      </g>
                    ))}

                    {/* Sea & Geographic Labels */}
                    <text x={0} y={-2650} textAnchor="middle" fill="#7DD3FC" fontSize={360} fontWeight="800" paintOrder="stroke" stroke="#041124" strokeWidth={95} className="pointer-events-none select-none">
                      {isEn ? 'Northern Inner Sea' : 'البحر الداخلي الشمالي'}
                    </text>
                    <text x={0} y={2850} textAnchor="middle" fill="#7DD3FC" fontSize={360} fontWeight="800" paintOrder="stroke" stroke="#041124" strokeWidth={95} className="pointer-events-none select-none">
                      {isEn ? 'Southern Inner Sea' : 'البحر الداخلي الجنوبي'}
                    </text>
                    <text x={0} y={-5550} textAnchor="middle" fill="#BAE6FD" fontSize={310} fontWeight="800" paintOrder="stroke" stroke="#041124" strokeWidth={95} className="pointer-events-none select-none">
                      {isEn ? 'Northern Strait' : 'المضيق الشمالي'}
                    </text>
                    <text x={0} y={5750} textAnchor="middle" fill="#BAE6FD" fontSize={310} fontWeight="800" paintOrder="stroke" stroke="#041124" strokeWidth={95} className="pointer-events-none select-none">
                      {isEn ? 'Southern Strait' : 'المضيق الجنوبي'}
                    </text>
                    <text x={5650} y={-200} textAnchor="middle" fill="#67E8F9" fontSize={310} fontWeight="800" paintOrder="stroke" stroke="#041124" strokeWidth={95} className="pointer-events-none select-none">
                      {isEn ? 'Enclosed East Sea' : 'البحر المغلق الشرقي'}
                    </text>
                    <text x={-7600} y={-6100} textAnchor="middle" fill="#38BDF8" fontSize={340} fontWeight="800" opacity={0.85} className="pointer-events-none select-none">
                      {isEn ? 'Great Ocean' : 'المحيط العظيم'}
                    </text>
                  </g>

                  {/* Fog Reveal Overlay when in Fog Mode */}
                  {atlasLayerMode === 'fog' && (
                    <g mask="url(#world-fog-mask)" clipPath="url(#world-circle-clip)">
                      <rect x={-halfSpan} y={-halfSpan} width={WORLD_VIEW_SPAN} height={WORLD_VIEW_SPAN} fill="#1E3A5F" fillOpacity={0.28} />
                      {ATLAS_RIVERS.map((rv) => (
                        <polyline
                          key={`frv_${rv.id}`}
                          points={pointsToSvgPolyline(rv.points)}
                          fill="none"
                          stroke={rv.color}
                          strokeWidth={95}
                          strokeLinecap="round"
                        />
                      ))}
                    </g>
                  )}

                  {/* Charted Sector Markers */}
                  {exploredCenters.map((c) => (
                    <rect
                      key={`chk_${c.key}`}
                      x={c.x - CHUNK_SIZE / 2}
                      y={c.z - CHUNK_SIZE / 2}
                      width={CHUNK_SIZE}
                      height={CHUNK_SIZE}
                      fill="#38BDF8"
                      fillOpacity={0.28}
                      stroke="#7DD3FC"
                      strokeOpacity={0.7}
                      strokeWidth={24}
                    />
                  ))}

                  {/* World Events & Secret Bosses when revealed */}
                  {WORLD_EVENT_ZONES.map((ez) => {
                    if (atlasLayerMode === 'fog' && !isPointRevealed(ez.x, ez.z)) return null;
                    const done = profile.completedWorldEventIds.includes(ez.id);
                    return (
                      <circle
                        key={`ez_${ez.id}`}
                        cx={ez.x}
                        cy={ez.z}
                        r={Math.max(240, ez.radius)}
                        fill={done ? '#475569' : ez.color}
                        fillOpacity={done ? 0.1 : 0.22}
                        stroke={done ? '#64748B' : '#38BDF8'}
                        strokeWidth={45}
                        strokeDasharray="110 70"
                      />
                    );
                  })}

                  {SECRET_WORLD_BOSSES.map((sb) => {
                    if (atlasLayerMode === 'fog' && !isPointRevealed(sb.x, sb.z)) return null;
                    const defeated = profile.defeatedSecretBossIds.includes(sb.id);
                    return (
                      <rect
                        key={`sb_${sb.id}`}
                        x={sb.x - 190}
                        y={sb.z - 190}
                        width={380}
                        height={380}
                        transform={`rotate(45 ${sb.x} ${sb.z})`}
                        fill={defeated ? '#475569' : '#A855F7'}
                        stroke={defeated ? '#64748B' : '#FDE68A'}
                        strokeWidth={55}
                      />
                    );
                  })}

                  {/* All 100 Fixed Cities */}
                  {filteredAtlasCities.map((city) => {
                    const revealed =
                      atlasLayerMode === 'atlas' ||
                      city.id === 'haven_sanctuary' ||
                      isPointRevealed(city.x, city.z, city.regionId);
                    if (!revealed) return null;
                    const isCap = city.tier === 'capital';
                    const isCitadelOrPort = city.tier === 'citadel' || city.tier === 'port';
                    const rad = isCap ? 225 : isCitadelOrPort ? 145 : 95;
                    const isSelected = selectedCity?.id === city.id;
                    return (
                      <g
                        key={`ac_${city.id}`}
                        onClick={(e) => {
                          if (placingPin) return;
                          e.stopPropagation();
                          setSelectedCity(city);
                        }}
                        className="cursor-pointer"
                      >
                        <title>
                          {`#${city.index} ${isEn ? city.nameEn : city.nameAr} — ${
                            isEn ? ATLAS_REALMS[city.realmId].nameEn : ATLAS_REALMS[city.realmId].nameAr
                          }`}
                        </title>
                        <circle
                          cx={city.x}
                          cy={city.z}
                          r={rad}
                          fill={city.accentColor}
                          stroke={isSelected ? '#FFFFFF' : isCap ? '#FEF3C7' : '#0B1222'}
                          strokeWidth={isSelected ? 70 : isCap ? 55 : 28}
                        />
                        {isCap && (
                          <text
                            x={city.x}
                            y={city.z - 320}
                            textAnchor="middle"
                            fill="#FEF3C7"
                            fontSize={300}
                            fontWeight="800"
                            paintOrder="stroke"
                            stroke="#04070F"
                            strokeWidth={105}
                            strokeLinejoin="round"
                            className="pointer-events-none select-none"
                          >
                            {isEn ? city.nameEn : city.nameAr}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* User Map Pins */}
                  {profile.mapPins.map((pin) => (
                    <g
                      key={pin.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditPin(pin);
                      }}
                      className="cursor-pointer"
                    >
                      <circle cx={pin.x} cy={pin.z} r={pinRadius} fill={pin.color} stroke="#FFFFFF" strokeWidth={55} />
                    </g>
                  ))}

                  {/* Player Marker */}
                  <circle cx={playerX} cy={playerZ} r={420} fill="#E6B85C" fillOpacity={0.28} />
                  <circle cx={playerX} cy={playerZ} r={190} fill="#F8FAFC" stroke="#E6B85C" strokeWidth={65} />
                </svg>
              )}

              <p className="text-[11px] text-[#94A3B8] text-center">
                {scope === 'continent'
                  ? isEn
                    ? 'Tap any of the 100 cities to inspect its kingdom, coordinates, or sail/teleport between unlocked capitals & ports.'
                    : 'انقر على أي مدينة من المدن الـ 100 لعرض مملكتها وإحداثياتها أو الإبحار بين الموانئ والعواصم.'
                  : cartographyActive
                    ? isEn
                      ? `Cartography Skill ON: walking reveals fog (-${WORLD_MANA_STAMINA_LAWS.cartographyManaPerSec} Mana/s).`
                      : `مهارة الرسم مفعّلة: المشي يكشف الضباب ويسجل الخريطة (-${WORLD_MANA_STAMINA_LAWS.cartographyManaPerSec} مانا/ث).`
                    : isEn
                      ? 'Cartography OFF (0 Mana): charted sectors remain saved.'
                      : 'مهارة الرسم مغلقة (0 مانا): تبقى القطاعات المرسومة محفوظة.'}
              </p>
            </div>

            {/* Right Column: World Stats + Realms Filter + City Inspector + Pin Editor + Waystones */}
            <div className="lg:col-span-5 landscape-span-5 space-y-3">
              {/* Exploration Progress & World Stats Card */}
              <div className="bg-[#0B1222] border border-white/10 rounded-xl p-3 space-y-2 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#F8FAFC]">
                    {isEn ? 'Exploration & Guarded Gates' : 'تقدم الاستكشاف وبوابات الانتقال المحروسة'}
                  </span>
                  <span className="font-mono-num font-bold text-[#E6B85C]">
                    {explorationPct}% {isEn ? 'Explored' : 'مُستكشَف'}
                  </span>
                </div>
                <div className="w-full h-2 bg-[#070B14] rounded-full overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-[#38BDF8] via-[#10B981] to-[#E6B85C]"
                    style={{ width: `${explorationPct}%` }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="bg-[#070B14] border border-white/10 rounded-lg p-1.5">
                    <div className="font-mono-num font-extrabold text-[#34D399]">{discoveredCitiesCount}/100</div>
                    <div className="text-[10px] text-[#94A3B8]">{isEn ? 'Cities Found' : 'مدن مكتشفة'}</div>
                  </div>
                  <div className="bg-[#070B14] border border-white/10 rounded-lg p-1.5">
                    <div className="font-mono-num font-extrabold text-[#38BDF8]">{exploredCenters.length}</div>
                    <div className="text-[10px] text-[#94A3B8]">{isEn ? 'Sectors Mapped' : 'قطاعات مرسومة'}</div>
                  </div>
                  <div className="bg-[#070B14] border border-white/10 rounded-lg p-1.5">
                    <div className="font-mono-num font-extrabold text-[#E6B85C]">{profile.gold}G</div>
                    <div className="text-[10px] text-[#94A3B8]">
                      {isEn ? `Scrolls R:${randomScrollQty} T:${targetedScrollQty}` : `لفائف ع:${randomScrollQty} م:${targetedScrollQty}`}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5 text-[10px] text-[#CBD5E1]">
                  <span className="px-2 py-0.5 rounded bg-[#070B14] border border-white/10">
                    {isEn ? `${ATLAS_AREA_STATS.landPct}% Land · ${ATLAS_AREA_STATS.civilizedOfLandPct}% Civilized` : `${ATLAS_AREA_STATS.landPct}% يابسة · ${ATLAS_AREA_STATS.civilizedOfLandPct}% معمورة`}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#070B14] border border-white/10">
                    {isEn ? '1 Empire + 3 Kingdoms' : 'إمبراطورية + 3 ممالك'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#070B14] border border-white/10">
                    {isEn ? '5 Forests · 7 Rivers' : '5 غابات · 7 أنهار'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#070B14] border border-white/10">
                    {isEn ? '2 Volcanoes · 100 Cities' : 'بركانان · 100 مدينة'}
                  </span>
                </div>
              </div>

              {/* Realm Filter & Selected City Card */}
              {scope === 'continent' && (
                <div className="bg-[#0B1222] border border-white/10 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#F8FAFC]">
                      {isEn ? 'Realms & 100 Cities Filter' : 'تصفية القوى والمدن الـ 100'}
                    </span>
                    <span className="font-mono-num text-[11px] text-[#38BDF8]">
                      {filteredAtlasCities.length}/100
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => setRealmFilter('all')}
                      className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer ${
                        realmFilter === 'all'
                          ? 'bg-[#E6B85C]/20 border-[#E6B85C] text-[#FEF3C7]'
                          : 'bg-[#070B14] border-white/10 text-[#94A3B8]'
                      }`}
                    >
                      {isEn ? 'All (100)' : 'الكل (100)'}
                    </button>
                    {(Object.values(ATLAS_REALMS) as Array<(typeof ATLAS_REALMS)[AtlasRealmId]>)
                      .filter((r) => r.id !== 'wilderness')
                      .map((realm) => (
                        <button
                          key={realm.id}
                          type="button"
                          onClick={() => setRealmFilter(realm.id)}
                          className={`px-2 py-1 rounded text-[10px] font-bold border flex items-center gap-1 cursor-pointer ${
                            realmFilter === realm.id
                              ? 'bg-[#16233B] border-white/50 text-white'
                              : 'bg-[#070B14] border-white/10 text-[#94A3B8]'
                          }`}
                        >
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: realm.color }} />
                          <span>{isEn ? realm.nameEn.split(' ')[0] : realm.nameAr.split('(')[0].trim()}</span>
                        </button>
                      ))}
                  </div>

                  {selectedCity && (
                    <div className="bg-[#070B14] border border-[#E6B85C]/40 rounded-lg p-2.5 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-extrabold text-[#FEF3C7] truncate">
                          #{selectedCity.index} {isEn ? selectedCity.nameEn : selectedCity.nameAr}
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0"
                          style={{
                            backgroundColor: `${selectedCity.accentColor}25`,
                            color: selectedCity.accentColor,
                          }}
                        >
                          {selectedCity.tier === 'capital'
                            ? isEn
                              ? 'Capital'
                              : 'عاصمة'
                            : selectedCity.isPort
                              ? isEn
                                ? 'Harbor Port'
                                : 'ميناء بحري'
                              : selectedCity.tier === 'citadel'
                                ? isEn
                                  ? 'Citadel'
                                  : 'قلعة'
                                : isEn
                                  ? 'City'
                                  : 'مدينة'}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#94A3B8] flex flex-wrap items-center justify-between gap-2">
                        <span>
                          {isEn ? ATLAS_REALMS[selectedCity.realmId].nameEn : ATLAS_REALMS[selectedCity.realmId].nameAr}
                        </span>
                        <span dir="ltr" className="font-mono-num text-[#38BDF8]">
                          ({selectedCity.x}, {selectedCity.z})
                        </span>
                      </div>
                      {inCombat && (onTeleportWaystone || onTargetedScrollTeleport) && (() => {
                        const isFreeHaven = selectedCity.id === 'haven_sanctuary';
                        const isGatePortOrCap = selectedCity.tier === 'capital' || selectedCity.isPort;
                        const cityName = isEn ? selectedCity.nameEn : selectedCity.nameAr;
                        const gateToll = isFreeHaven
                          ? 0
                          : computeGatekeeperTollGold(
                              playerX,
                              playerZ,
                              selectedCity.x,
                              selectedCity.z,
                              selectedCity.tier === 'capital' ? 'capital' : 'port'
                            );
                        if (!usingTargetedScroll && !isFreeHaven && !isGatePortOrCap) {
                          return (
                            <div className="text-[10px] text-[#94A3B8] pt-1">
                              {isEn
                                ? 'No Royal Gatekeeper here — enable "Targeted Scroll" above to warp directly.'
                                : 'لا توجد بوابة نقل هنا — فعّل «لفافة محدّدة» بالأعلى للانتقال المباشر لهذه المدينة.'}
                            </div>
                          );
                        }
                        return (
                          <button
                            type="button"
                            onClick={() =>
                              handleTravelAttempt(
                                selectedCity.x,
                                selectedCity.z,
                                cityName,
                                isFreeHaven
                                  ? 'free_haven'
                                  : isGatePortOrCap
                                    ? selectedCity.isPort
                                      ? 'port'
                                      : 'capital'
                                    : 'city'
                              )
                            }
                            className={`w-full py-1.5 rounded-lg text-[11px] font-bold cursor-pointer mt-1 flex items-center justify-center gap-1.5 ${
                              usingTargetedScroll
                                ? 'bg-gradient-to-r from-[#E6B85C] to-[#F5D076] text-[#0A0F1A]'
                                : 'system-btn-primary'
                            }`}
                          >
                            {usingTargetedScroll ? (
                              <>
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>
                                  {isEn
                                    ? 'Imperial Scroll Warp (0G Toll · 3s Shield)'
                                    : 'انتقال باللفافة المحدّدة (بلا رسوم · درع 3ث)'}
                                </span>
                              </>
                            ) : isFreeHaven ? (
                              <span>{isEn ? 'Teleport to Haven Sanctuary (Free)' : 'العودة إلى الملاذ الآمن (مجاني)'}</span>
                            ) : (
                              <>
                                <Shield className="w-3.5 h-3.5" />
                                <span>
                                  {selectedCity.isPort
                                    ? isEn
                                      ? `Gatekeeper Sail / Port Toll (${gateToll}G)`
                                      : `رسوم حارس الميناء (${gateToll} ذهب)`
                                    : isEn
                                      ? `Gatekeeper Capital Warp (${gateToll}G)`
                                      : `رسوم حارس بوابة العاصمة (${gateToll} ذهب)`}
                                </span>
                              </>
                            )}
                          </button>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}

              {/* Inline Pin Editor */}
              {(draftCoord || editingPinId) && (
                <div className="bg-[#0B1222] border border-[#E6B85C]/45 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#E6B85C] flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" />
                      <span>
                        {editingPinId
                          ? isEn
                            ? 'Edit Map Pin'
                            : 'تعديل علامة الخريطة'
                          : isEn
                            ? `New Pin at (${draftCoord?.x}, ${draftCoord?.z})`
                            : `علامة جديدة عند (${draftCoord?.x}, ${draftCoord?.z})`}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftCoord(null);
                        setEditingPinId(null);
                      }}
                      className="text-xs text-[#94A3B8] hover:text-white cursor-pointer"
                    >
                      {isEn ? 'Cancel' : 'إلغاء'}
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={28}
                    value={pinLabel}
                    onChange={(e) => setPinLabel(e.target.value)}
                    placeholder={isEn ? 'Pin title...' : 'اسم العلامة...'}
                    className="w-full px-3 py-1.5 rounded-lg bg-[#070B14] border border-white/15 text-xs text-[#F8FAFC]"
                  />
                  <input
                    type="text"
                    maxLength={60}
                    value={pinNote}
                    onChange={(e) => setPinNote(e.target.value)}
                    placeholder={isEn ? 'Optional note...' : 'ملاحظة إضافية...'}
                    className="w-full px-3 py-1.5 rounded-lg bg-[#070B14] border border-white/15 text-xs text-[#CBD5E1]"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {PIN_ICONS.map((ic) => (
                        <button
                          key={ic.id}
                          type="button"
                          onClick={() => setPinIcon(ic.id)}
                          className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer ${
                            pinIcon === ic.id
                              ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#E0F2FE]'
                              : 'bg-[#070B14] border-white/10 text-[#94A3B8]'
                          }`}
                        >
                          {isEn ? ic.labelEn : ic.labelAr}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {PIN_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setPinColor(c)}
                          className={`w-4 h-4 rounded-full border-2 cursor-pointer ${
                            pinColor === c ? 'border-white scale-110' : 'border-white/20'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSavePin}
                    className="w-full system-btn-primary py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    {editingPinId ? (isEn ? 'Update Pin' : 'حفظ التعديل') : isEn ? 'Save Pin' : 'تثبيت العلامة'}
                  </button>
                </div>
              )}

              {/* Saved Pins List */}
              <div className="bg-[#0B1222] border border-white/10 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#F8FAFC] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#E6B85C]" />
                    <span>{isEn ? 'Your Saved Map Notes' : 'علاماتك وملاحظاتك المسجلة'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPlacingPin(true)}
                    className="text-[11px] font-bold text-[#38BDF8] hover:underline cursor-pointer"
                  >
                    + {isEn ? 'Place on Map' : 'أضف بالخريطة'}
                  </button>
                </div>
                {profile.mapPins.length === 0 ? (
                  <p className="text-[11px] text-[#64748B] py-1">
                    {isEn
                      ? 'Click "Pin" then tap anywhere on the map to mark landmarks, harbors, or resources.'
                      : 'اضغط «علامة» ثم انقر على أي موضع في الخريطة لتسجيل الملاحظات والموانئ والمناجم.'}
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {profile.mapPins.map((pin) => (
                      <div
                        key={pin.id}
                        className="bg-[#070B14] border border-white/10 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: pin.color }} />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#F1F5F9] truncate">{pin.label}</div>
                            <div className="text-[10px] text-[#94A3B8] truncate tabular-nums">
                              ({pin.x}, {pin.z}){pin.note ? ` · ${pin.note}` : ''}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {inCombat && onTargetedScrollTeleport && (
                            <button
                              type="button"
                              onClick={() => {
                                if (targetedScrollQty <= 0) {
                                  setMapNotice({
                                    text: isEn
                                      ? 'Need a Targeted Imperial Scroll to warp to a custom map pin!'
                                      : 'تحتاج إلى لفافة انتقال محدّد للانتقال مباشرة إلى علامة الخريطة!',
                                    kind: 'warn',
                                  });
                                  return;
                                }
                                if (onTargetedScrollTeleport(pin.x, pin.z, pin.label)) {
                                  onClose();
                                }
                              }}
                              className="px-1.5 py-1 rounded bg-[#2A200C] text-[#FDE68A] hover:bg-[#3B2D12] text-[10px] font-bold cursor-pointer"
                              title={isEn ? 'Warp with Targeted Scroll' : 'انتقال باللفافة المحدّدة'}
                            >
                              {isEn ? 'Warp' : 'انتقال'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => startEditPin(pin)}
                            className="p-1 rounded bg-[#162034] text-[#38BDF8] hover:bg-[#1E2E4C] cursor-pointer"
                            title={isEn ? 'Edit' : 'تعديل'}
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMapPin(pin.id)}
                            className="p-1 rounded bg-[#2A1215] text-[#F87171] hover:bg-[#451A1E] cursor-pointer"
                            title={isEn ? 'Delete' : 'حذف'}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Guarded Regional Waystones Fast Travel Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 landscape-grid-2 gap-2">
                {OVERWORLD_MAP.worldWaystones?.map((ws) => {
                  const unlocked =
                    ws.regionId === 'haven_village' || profile.discoveredRegions.includes(ws.regionId);
                  const wsLabel = trEntity(language, ws.id, ws.name);
                  const isFreeGate = ws.id === GATEKEEPER_FREE_WAYSTONE_ID;
                  const toll = isFreeGate ? 0 : computeGatekeeperTollGold(playerX, playerZ, ws.x, ws.z, 'waystone');
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      disabled={!unlocked || !inCombat || (!onTeleportWaystone && !onTargetedScrollTeleport)}
                      onClick={() => {
                        if (!unlocked) return;
                        handleTravelAttempt(
                          ws.x,
                          ws.z,
                          wsLabel,
                          isFreeGate ? 'free_haven' : 'waystone'
                        );
                      }}
                      className={`p-2 rounded-xl border text-start transition-colors flex items-center justify-between gap-2 ${
                        unlocked
                          ? inCombat
                            ? 'bg-[#101A2F] hover:bg-[#192847] border-[#E6B85C]/30 cursor-pointer'
                            : 'bg-[#101A2F] border-[#E6B85C]/20'
                          : 'bg-[#0C1220] border-white/5 opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-display text-[11px] font-bold text-[#F1F5F9] truncate">
                          {unlocked ? wsLabel : '???'}
                        </div>
                        <div className="text-[10px] text-[#94A3B8] truncate tabular-nums">
                          {unlocked
                            ? inCombat
                              ? usingTargetedScroll
                                ? isEn
                                  ? 'Targeted Scroll (0G)'
                                  : 'لفافة محدّدة (مجاناً)'
                                : isFreeGate
                                  ? isEn
                                    ? 'Sanctuary Gate (Free)'
                                    : 'بوابة الملاذ (مجاني)'
                                  : isEn
                                    ? `Gatekeeper Toll: ${toll}G`
                                    : `رسوم الحارس: ${toll} ذهب`
                              : isEn
                                ? 'Waystone unlocked'
                                : 'حجر انتقال مفتوح'
                            : isEn
                              ? 'Hidden in Fog'
                              : 'محجوب بالضباب'}
                        </div>
                      </div>
                      {!unlocked ? (
                        <Lock className="w-3.5 h-3.5 shrink-0 text-[#64748B]" />
                      ) : isFreeGate || usingTargetedScroll ? (
                        <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: ws.color }} />
                      ) : (
                        <Shield className="w-3.5 h-3.5 shrink-0 text-[#E6B85C]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
