import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Edit3,
  Eye,
  EyeOff,
  MapPin,
  Plus,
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
import { CHUNK_SIZE } from '../engine/worldStreamer';
import { WORLD_CITIES, WORLD_MANA_STAMINA_LAWS, WORLD_TEMPLES } from '../data/worldLaws';
import { trEntity } from '../i18n/translations';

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
  onToggleCartography: (next?: boolean) => void;
  onTeleportWaystone?: (x: number, z: number, label: string) => void;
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
  onToggleCartography,
  onTeleportWaystone,
  onAddMapPin,
  onUpdateMapPin,
  onDeleteMapPin,
}) => {
  const isEn = language === 'en';
  const [scope, setScope] = useState<'kingdom' | 'continent'>('kingdom');
  const [placingPin, setPlacingPin] = useState(false);
  const [draftCoord, setDraftCoord] = useState<{ x: number; z: number } | null>(null);
  const [editingPinId, setEditingPinId] = useState<string | null>(null);
  const [pinLabel, setPinLabel] = useState('');
  const [pinNote, setPinNote] = useState('');
  const [pinIcon, setPinIcon] = useState<MapPinIcon>('note');
  const [pinColor, setPinColor] = useState('#E6B85C');
  const svgRef = useRef<SVGSVGElement | null>(null);

  const exploredCenters = useMemo(() => {
    return profile.exploredChunks.map((k) => {
      const [cxStr, czStr] = k.split(',');
      return {
        key: k,
        x: Number(cxStr) * CHUNK_SIZE,
        z: Number(czStr) * CHUNK_SIZE,
      };
    }).filter((c) => Number.isFinite(c.x) && Number.isFinite(c.z));
  }, [profile.exploredChunks]);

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
    const span = scope === 'kingdom' ? 1440 : 14300;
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

  const pinRadius = scope === 'kingdom' ? 20 : 190;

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
        className="m-auto w-full max-w-5xl max-h-full landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#38BDF8]/35 overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="landscape-modal-header relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 p-3 sm:px-6 sm:py-4 shrink-0 bg-[#0A1120]">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <Compass className="w-5 h-5 text-[#E6B85C] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-lg font-extrabold text-[#F8FAFC] truncate">
                {isEn
                  ? 'Fog-of-War Cartography & Continent Map'
                  : 'خريطة القارة — الاستكشاف الضبابي والملاحظات الحرة'}
              </h2>
              <p className="text-[11px] text-[#94A3B8] truncate">
                {isEn ? 'Sector' : 'القطاع'}{' '}
                <span dir="ltr" className="inline-block font-mono-num text-[#38BDF8]">[{currentChunkKey}]</span> ·{' '}
                {isEn ? 'Charted Sectors' : 'القطاعات المرسومة'}:{' '}
                <span className="font-mono-num text-[#E6B85C]">{profile.exploredChunks.length}</span> ·{' '}
                {isEn ? 'Custom Pins' : 'العلامات المسجلة'}:{' '}
                <span className="font-mono-num text-[#34D399]">{profile.mapPins.length}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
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

        {/* Body */}
        <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Interactive Fog-of-War SVG Canvas */}
            <div className="lg:col-span-6 bg-[#060B15] border border-white/10 rounded-xl p-3 flex flex-col items-center gap-2.5">
              <div className="w-full flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setScope('kingdom')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-bold border whitespace-nowrap cursor-pointer ${
                    scope === 'kingdom'
                      ? 'system-btn-primary'
                      : 'bg-[#0F172A] border-white/10 text-[#94A3B8]'
                  }`}
                >
                  {isEn ? 'Royal Heart (1,400m)' : 'القلب الملكي (1,400م)'}
                </button>
                <button
                  type="button"
                  onClick={() => setScope('continent')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-bold border whitespace-nowrap cursor-pointer ${
                    scope === 'continent'
                      ? 'system-btn-primary'
                      : 'bg-[#0F172A] border-white/10 text-[#94A3B8]'
                  }`}
                >
                  {isEn ? 'Full Continent (14,000m)' : 'القارة الكاملة (14,000م)'}
                </button>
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
                  className={`w-full max-w-[360px] aspect-square rounded-full ${placingPin ? 'cursor-crosshair' : ''}`}
                >
                  <defs>
                    <mask id="kingdom-fog-mask">
                      <rect x="-720" y="-720" width="1440" height="1440" fill="black" />
                      {OVERWORLD_MAP.regions?.map((reg) =>
                        profile.discoveredRegions.includes(reg.id) ? (
                          <circle key={`mk_${reg.id}`} cx={reg.x} cy={reg.z} r={reg.radius + 40} fill="white" />
                        ) : null
                      )}
                      {exploredCenters.map((c) => (
                        <circle key={`mc_${c.key}`} cx={c.x} cy={c.z} r={CHUNK_SIZE * 0.95} fill="white" />
                      ))}
                      <circle cx={playerX} cy={playerZ} r={170} fill="white" />
                    </mask>
                  </defs>

                  {/* Deep Fog Base */}
                  <circle cx={0} cy={0} r={705} fill="#04070F" stroke="#1E293B" strokeWidth={8} />

                  {/* Masked Revealed Terrain & Landmarks */}
                  <g mask="url(#kingdom-fog-mask)">
                    <circle cx={0} cy={0} r={700} fill="#0F1829" stroke="#E6B85C" strokeOpacity={0.45} strokeWidth={8} />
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
                    {/* Safe Cities inside Heart (Circles) */}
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

                    {/* 4 Qualification Temples */}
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

                    {/* Geographic Arenas */}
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

                  {/* Unlocked Waystones always clickable once region discovered */}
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

                  {/* User Custom Pins (Always visible across Fog) */}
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

                  {/* Revealed City Labels (Crisp unmasked clearance outside circle) */}
                  {WORLD_CITIES.map((city) => {
                    const revealed = city.id === 'haven_sanctuary' || isPointRevealed(city.x, city.z, city.regionId);
                    if (!revealed) return null;
                    const placeBelow = city.z < -340;
                    const labelY = placeBelow
                      ? city.z + city.safeRadius + 46
                      : city.z - city.safeRadius - 30;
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

                  {/* Player Position */}
                  <circle cx={playerX} cy={playerZ} r={26} fill="#38BDF8" fillOpacity={0.3} />
                  <circle cx={playerX} cy={playerZ} r={14} fill="#F8FAFC" stroke="#E6B85C" strokeWidth={6} />
                </svg>
              ) : (
                <svg
                  ref={svgRef}
                  onClick={handleSvgClick}
                  viewBox="-7150 -7150 14300 14300"
                  className={`w-full max-w-[360px] aspect-square rounded-full ${placingPin ? 'cursor-crosshair' : ''}`}
                >
                  <circle cx={0} cy={0} r={7050} fill="#04070F" stroke="#1E293B" strokeWidth={70} />
                  <circle cx={0} cy={0} r={4200} fill="none" stroke="#1E293B" strokeWidth={40} strokeDasharray="180 180" />
                  <circle cx={0} cy={0} r={700} fill="#14233C" fillOpacity={0.55} stroke="#E6B85C" strokeOpacity={0.6} strokeWidth={45} />

                  {/* Charted Chunks Reveal Fog */}
                  {exploredCenters.map((c) => (
                    <rect
                      key={`chk_${c.key}`}
                      x={c.x - CHUNK_SIZE / 2}
                      y={c.z - CHUNK_SIZE / 2}
                      width={CHUNK_SIZE}
                      height={CHUNK_SIZE}
                      fill="#1E3A5F"
                      fillOpacity={0.48}
                      stroke="#38BDF8"
                      strokeOpacity={0.65}
                      strokeWidth={18}
                    />
                  ))}

                  {/* World Events & Secret Bosses only appear once revealed by exploration */}
                  {WORLD_EVENT_ZONES.map((ez) => {
                    if (!isPointRevealed(ez.x, ez.z)) return null;
                    const done = profile.completedWorldEventIds.includes(ez.id);
                    return (
                      <circle
                        key={`ez_${ez.id}`}
                        cx={ez.x}
                        cy={ez.z}
                        r={Math.max(220, ez.radius)}
                        fill={done ? '#475569' : ez.color}
                        fillOpacity={done ? 0.1 : 0.25}
                        stroke={done ? '#64748B' : '#38BDF8'}
                        strokeWidth={45}
                        strokeDasharray="110 70"
                      />
                    );
                  })}

                  {/* Safe Cities & Temples in Continent View */}
                  {WORLD_CITIES.map((city) => {
                    const revealed = city.id === 'haven_sanctuary' || isPointRevealed(city.x, city.z, city.regionId);
                    if (!revealed) return null;
                    const placeBelow = city.z < -260;
                    const labelY = placeBelow ? city.z + 460 : city.z - 280;
                    return (
                      <g key={`cc_${city.id}`}>
                        <circle
                          cx={city.x}
                          cy={city.z}
                          r={140}
                          fill={city.accentColor}
                          stroke="#FFFFFF"
                          strokeWidth={42}
                        />
                        <text
                          x={city.x}
                          y={labelY}
                          textAnchor="middle"
                          fill="#FEF3C7"
                          fontSize={310}
                          fontWeight="800"
                          paintOrder="stroke"
                          stroke="#04070F"
                          strokeWidth={110}
                          strokeLinejoin="round"
                          className="pointer-events-none select-none"
                        >
                          {isEn ? city.nameEn : city.nameAr}
                        </text>
                      </g>
                    );
                  })}

                  {WORLD_TEMPLES.map((temple) => {
                    if (!isPointRevealed(temple.x, temple.z, temple.regionId)) return null;
                    const claimed = profile.claimedTemples.includes(temple.id);
                    return (
                      <rect
                        key={`ct_${temple.id}`}
                        x={temple.x - 135}
                        y={temple.z - 135}
                        width={270}
                        height={270}
                        transform={`rotate(45 ${temple.x} ${temple.z})`}
                        fill={claimed ? '#10B981' : temple.accentColor}
                        stroke="#FEF3C7"
                        strokeWidth={40}
                      />
                    );
                  })}

                  {SECRET_WORLD_BOSSES.map((sb) => {
                    if (!isPointRevealed(sb.x, sb.z)) return null;
                    const defeated = profile.defeatedSecretBossIds.includes(sb.id);
                    return (
                      <rect
                        key={`sb_${sb.id}`}
                        x={sb.x - 165}
                        y={sb.z - 165}
                        width={330}
                        height={330}
                        transform={`rotate(45 ${sb.x} ${sb.z})`}
                        fill={defeated ? '#475569' : '#A855F7'}
                        stroke={defeated ? '#64748B' : '#FDE68A'}
                        strokeWidth={48}
                      />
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
                      <circle cx={pin.x} cy={pin.z} r={pinRadius} fill={pin.color} stroke="#FFFFFF" strokeWidth={40} />
                    </g>
                  ))}

                  <circle cx={playerX} cy={playerZ} r={320} fill="#E6B85C" fillOpacity={0.28} />
                  <circle cx={playerX} cy={playerZ} r={140} fill="#F8FAFC" stroke="#E6B85C" strokeWidth={55} />
                </svg>
              )}

              <p className="text-[11px] text-[#94A3B8] text-center">
                {cartographyActive
                  ? isEn
                    ? `Cartography Skill ON: walking reveals fog (-${WORLD_MANA_STAMINA_LAWS.cartographyManaPerSec} Mana/s).`
                    : `مهارة الرسم مفعّلة: المشي يكشف الضباب ويسجل الخريطة (-${WORLD_MANA_STAMINA_LAWS.cartographyManaPerSec} مانا/ث).`
                  : isEn
                    ? 'Cartography Skill OFF (0 Mana): previously charted areas stay saved, new areas remain veiled in Fog.'
                    : 'مهارة الرسم مغلقة (0 مانا): تبقى المناطق المرسومة محفوظة ولا تُكشف مناطق جديدة.'}
              </p>
            </div>

            {/* Right Column: Map Pin Editor + Pins List + Fast Travel Waystones */}
            <div className="lg:col-span-6 space-y-3.5">
              {/* Inline Pin Editor */}
              {(draftCoord || editingPinId) && (
                <div className="bg-[#0B1222] border border-[#E6B85C]/45 rounded-xl p-3 space-y-2.5">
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
                    placeholder={isEn ? 'Pin title (e.g. Iron Vein, Boss Lair)...' : 'اسم العلامة (مثلاً: منجم خام، وكر زعيم)...'}
                    className="w-full px-3 py-1.5 rounded-lg bg-[#070B14] border border-white/15 text-xs text-[#F8FAFC]"
                  />
                  <input
                    type="text"
                    maxLength={60}
                    value={pinNote}
                    onChange={(e) => setPinNote(e.target.value)}
                    placeholder={isEn ? 'Optional note...' : 'ملاحظة إضافية (اختياري)...'}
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
                  <p className="text-[11px] text-[#64748B] py-2">
                    {isEn
                      ? 'Click "Pin" then tap anywhere on the map to record landmarks, dangers, or resource spots.'
                      : 'اضغط «علامة» ثم انقر في أي موضع على الخريطة لتسجيل الملاحظات أو أماكن الخطر والموارد.'}
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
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

              {/* Safe Cities, Temples & Seals Legend */}
              <div className="bg-[#0B1222] border border-white/10 rounded-xl p-3 space-y-2 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#F8FAFC]">
                    {isEn ? 'Cities, Temples & Dungeon Seals' : 'المدن الآمنة والمعابد والأختام'}
                  </span>
                  <span className="font-mono-num font-bold text-[#C084FC]">
                    {isEn ? 'Dungeon Seals:' : 'أختام المغارات:'} {profile.dungeonKeys}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {WORLD_CITIES.map((city) => {
                    const discovered =
                      city.id === 'haven_sanctuary' || profile.discoveredRegions.includes(city.regionId);
                    return (
                      <div
                        key={`leg_${city.id}`}
                        className="px-2 py-1 rounded bg-[#070B14] border border-white/10 flex items-center justify-between gap-1.5"
                      >
                        <span className="truncate font-semibold text-[#E2E8F0]">
                          {discovered ? (isEn ? city.nameEn : city.nameAr) : '???'}
                        </span>
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: discovered ? city.accentColor : '#475569' }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#94A3B8] pt-0.5">
                  <span>
                    {isEn
                      ? `Temples Claimed: ${profile.claimedTemples.length}/4`
                      : `المعابد المباركة: ${profile.claimedTemples.length}/4`}
                  </span>
                  <span>·</span>
                  <span>
                    {isEn ? 'Diamonds = Temples · Red Circles = Arenas' : 'معيّن = معبد · دوائر حمراء = حلبات'}
                  </span>
                </div>
              </div>

              {/* Waystones Fast Travel Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {OVERWORLD_MAP.worldWaystones?.map((ws) => {
                  const unlocked =
                    ws.regionId === 'haven_village' || profile.discoveredRegions.includes(ws.regionId);
                  const wsLabel = trEntity(language, ws.id, ws.name);
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      disabled={!unlocked || !inCombat || !onTeleportWaystone}
                      onClick={() => {
                        if (!unlocked || !inCombat || !onTeleportWaystone) return;
                        onTeleportWaystone(ws.x, ws.z, wsLabel);
                        onClose();
                      }}
                      className={`p-2.5 rounded-xl border text-start transition-colors flex items-center justify-between gap-2 ${
                        unlocked
                          ? inCombat && onTeleportWaystone
                            ? 'bg-[#101A2F] hover:bg-[#192847] border-[#E6B85C]/30 cursor-pointer'
                            : 'bg-[#101A2F] border-[#E6B85C]/20'
                          : 'bg-[#0C1220] border-white/5 opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-display text-xs font-bold text-[#F1F5F9] truncate">
                          {unlocked ? wsLabel : '???'}
                        </div>
                        <div className="text-[10px] text-[#94A3B8] truncate">
                          {unlocked
                            ? inCombat
                              ? isEn
                                ? 'Click to fast-travel'
                                : 'انقر للانتقال الفوري'
                              : isEn
                                ? 'Waystone unlocked'
                                : 'حجر انتقال مفتوح'
                            : isEn
                              ? 'Hidden in Fog of War'
                              : 'محجوب بضباب الاستكشاف'}
                        </div>
                      </div>
                      <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: unlocked ? ws.color : '#64748B' }} />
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
