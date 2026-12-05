import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  Infinity as InfinityIcon,
  KeyRound,
  Shield,
  Sparkles,
  Star,
  Swords,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  ArenaId,
  ArenaModifierId,
  DungeonDifficulty,
  DungeonId,
  PlayerProfile,
} from '../types/game';
import {
  ARENAS,
  ARENA_MODIFIERS,
  DUNGEONS,
  MONSTERS,
  computePowerRating,
} from '../data/gameCatalog';
import {
  t,
  trChamberTitle,
  trDesc,
  trEntity,
  trSubtitle,
} from '../i18n/translations';

export type PendingWorldGate =
  | { kind: 'arena'; arenaId: ArenaId }
  | { kind: 'dungeon'; dungeonId: DungeonId };

interface WorldGateModalProps {
  gate: PendingWorldGate | null;
  profile: PlayerProfile;
  language: AppLanguage;
  endlessMode: boolean;
  activeModifiers: ArenaModifierId[];
  onToggleEndlessMode: (next: boolean) => void;
  onToggleModifier: (id: ArenaModifierId) => void;
  onChangeDungeonDifficulty: (diff: DungeonDifficulty) => void;
  canEnterDungeon?: (dungeonId: DungeonId) => { ok: boolean; reason?: string };
  onEnterArena: (arenaId: ArenaId, mode: 'unified_clash' | 'monster_raid') => void;
  onEnterDungeon: (dungeonId: DungeonId) => void;
  onClose: () => void;
}

export const WorldGateModal: React.FC<WorldGateModalProps> = ({
  gate,
  profile,
  language,
  endlessMode,
  activeModifiers,
  onToggleEndlessMode,
  onToggleModifier,
  onChangeDungeonDifficulty,
  canEnterDungeon,
  onEnterArena,
  onEnterDungeon,
  onClose,
}) => {
  const [arenaMode, setArenaMode] = useState<'unified_clash' | 'monster_raid'>('unified_clash');
  const isEn = language === 'en';
  const heroPower = useMemo(() => computePowerRating(profile), [profile]);

  if (!gate) return null;

  if (gate.kind === 'arena') {
    const arena = ARENAS[gate.arenaId];
    const info = profile.arenaCompletions[arena.id];
    const stars = info?.stars ?? 0;
    const endlessUnlocked = Boolean(profile.arenaEndlessUnlocked[arena.id]);
    const recPower = arena.recommendedPower || 220;
    const ready = heroPower >= recPower;
    const poolLabels = (arena.monsterPool || [])
      .map((mId) => trEntity(language, mId, MONSTERS[mId]?.name || mId))
      .join(' · ');
    const bossName = arena.bossArchetype
      ? trEntity(language, arena.bossArchetype, MONSTERS[arena.bossArchetype]?.name || arena.bossArchetype)
      : '';

    return (
      <div
        dir={isEn ? 'ltr' : 'rtl'}
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute inset-0 z-[55] bg-[#060A14]/94 flex flex-col p-3 sm:p-6 overflow-y-auto overscroll-contain"
        role="dialog"
        aria-modal="true"
      >
        <div className="m-auto w-full max-w-2xl max-h-full landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#38BDF8]/45 overflow-hidden shadow-2xl">
          {/* Header Banner */}
          <div className="relative h-32 sm:h-40 landscape-phone-story-banner bg-[#0B1222] shrink-0">
            <img
              src={arena.imagePath}
              alt={trEntity(language, arena.id, arena.name)}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080D1B] via-[#080D1B]/45 to-transparent" />
            <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-[#080D1B]/90 border border-[#38BDF8]/40 text-[11px] font-bold text-[#7DD3FC] flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                <span>{isEn ? 'Arena Dimension Gate' : 'بوابة ساحة قتال حية'}</span>
              </span>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg bg-[#080D1B]/90 hover:bg-[#16223A] border border-white/15 text-[#CBD5E1] cursor-pointer"
                aria-label={isEn ? 'Close' : 'إغلاق'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="absolute bottom-3 inset-x-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-lg sm:text-2xl font-black text-white">
                  {trEntity(language, arena.id, arena.name)}
                </h2>
                <p className="text-xs text-[#CBD5E1]">
                  {trSubtitle(language, arena.id, arena.subtitle)}
                </p>
              </div>
              {stars > 0 && (
                <div className="flex items-center gap-1 text-[#FDE047] font-mono-num text-sm font-black shrink-0">
                  <Star className="w-4 h-4 fill-current" />
                  <span>{stars}/3</span>
                </div>
              )}
            </div>
          </div>

          <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
            {/* Power & Details */}
            <div className="grid grid-cols-3 gap-2.5 text-xs tabular-nums">
              <div className="p-2.5 rounded-xl bg-[#0B1222] border border-white/10">
                <div className="text-[#94A3B8]">{t(language, 'powerRating')}</div>
                <div className="font-mono font-black text-[#E6B85C] text-base">{heroPower}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#0B1222] border border-white/10">
                <div className="text-[#94A3B8]">{t(language, 'recommendedPower')}</div>
                <div className="font-mono font-black text-white text-base">{recPower}</div>
              </div>
              <div
                className={`p-2.5 rounded-xl border flex items-center gap-1.5 font-bold ${
                  ready
                    ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300'
                    : 'bg-amber-500/12 border-amber-500/35 text-amber-300'
                }`}
              >
                {ready ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                <span>{ready ? (isEn ? 'Ready' : 'جاهز') : isEn ? 'Tough' : 'تحدٍ صعب'}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#0B1222] border border-white/10 space-y-1 text-xs text-[#CBD5E1]">
              {poolLabels && (
                <div>
                  <span className="text-[#94A3B8]">{isEn ? 'Enemy Roster:' : 'الوحوش:'} </span>
                  {poolLabels}
                </div>
              )}
              {bossName && (
                <div className="text-[#F59E0B] font-bold">
                  {isEn ? 'Sovereign Boss:' : 'زعيم الحلبة:'} {bossName}
                </div>
              )}
            </div>

            {/* Mode choice */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-white">
                  {isEn ? 'Combat Protocol' : 'نظام القتال داخل الحلبة'}
                </span>
                {endlessUnlocked && arenaMode === 'unified_clash' && (
                  <button
                    type="button"
                    onClick={() => onToggleEndlessMode(!endlessMode)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-black flex items-center gap-1 cursor-pointer ${
                      endlessMode
                        ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#FDE047]'
                        : 'border-white/15 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <InfinityIcon className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Endless Survival' : 'البقاء اللانهائي'}</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setArenaMode('unified_clash')}
                  className={`p-3 rounded-xl border text-start cursor-pointer transition-colors ${
                    arenaMode === 'unified_clash'
                      ? 'border-[#38BDF8] bg-[#38BDF8]/12 text-white'
                      : 'border-white/10 bg-[#0B1222] text-[#CBD5E1]'
                  }`}
                >
                  <div className="text-xs font-black flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-[#E6B85C]" />
                    <span>{isEn ? '5-Wave Trial + Boss (1–3★)' : '5 موجات + زعيم (تقييم 1–3★)'}</span>
                  </div>
                  <p className="text-[11px] text-[#94A3B8] mt-1">
                    {isEn ? 'Standard finite arena clear with Mastery Stars.' : 'تحرير الحلبة وكسب نجوم الإتقان.'}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setArenaMode('monster_raid')}
                  className={`p-3 rounded-xl border text-start cursor-pointer transition-colors ${
                    arenaMode === 'monster_raid'
                      ? 'border-[#38BDF8] bg-[#38BDF8]/12 text-white'
                      : 'border-white/10 bg-[#0B1222] text-[#CBD5E1]'
                  }`}
                >
                  <div className="text-xs font-black flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>{isEn ? 'Endless Wave Raid' : 'غارة موجات مفتوحة'}</span>
                  </div>
                  <p className="text-[11px] text-[#94A3B8] mt-1">
                    {isEn ? 'Continuous escalation for Gold & XP farming.' : 'قتال متواصل لحصد الذهب والخبرة.'}
                  </p>
                </button>
              </div>
            </div>

            {/* Modifiers */}
            <div className="space-y-2">
              <div className="text-xs font-black text-white">
                {isEn ? 'Optional Trial Modifiers (Bonus Loot)' : 'معدّلات التحدي الاختيارية (غنائم إضافية)'}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ARENA_MODIFIERS.map((mod) => {
                  const active = activeModifiers.includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => onToggleModifier(mod.id)}
                      className={`p-2.5 rounded-xl border text-start cursor-pointer transition-colors ${
                        active
                          ? 'border-[#E6B85C] bg-[#E6B85C]/14 text-white'
                          : 'border-white/10 bg-[#0B1222] text-[#CBD5E1]'
                      }`}
                    >
                      <div className="text-[11px] font-black truncate" style={{ color: mod.color }}>
                        {trEntity(language, mod.id, mod.name)}
                      </div>
                      <div className="text-[10px] font-mono text-[#FDE047] mt-0.5 tabular-nums">
                        +{mod.rewardBonusPct}%
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="landscape-modal-footer px-4 py-3 border-t border-white/10 bg-[#0A101D] flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-[#CBD5E1] cursor-pointer"
            >
              {isEn ? 'Stay in Open World' : 'البقاء في العالم المفتوح'}
            </button>
            <button
              type="button"
              onClick={() => onEnterArena(arena.id, arenaMode)}
              className="system-btn-primary px-5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              <span>{isEn ? 'Enter Arena Gate' : 'عبور بوابة الحلبة'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Dungeon Gate View
  const dg = DUNGEONS[gate.dungeonId];
  const bossDef = MONSTERS[dg.bossArchetype];
  const diffMult =
    profile.dungeonDifficulty === 'mythic'
      ? 1.5
      : profile.dungeonDifficulty === 'heroic'
      ? 1.25
      : 1.0;
  const recPower = Math.round(dg.recommendedPower * diffMult);
  const sealCheck = canEnterDungeon
    ? canEnterDungeon(dg.id)
    : { ok: profile.level >= dg.requiredLevel && profile.dungeonKeys >= dg.entryKeyCost };
  const clearStars = profile.dungeonCompletions[dg.id]?.stars ?? 0;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute inset-0 z-[55] bg-[#060A14]/94 flex flex-col p-3 sm:p-6 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
    >
      <div className="m-auto w-full max-w-2xl max-h-full landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#C084FC]/45 overflow-hidden shadow-2xl">
        <div className="relative h-32 sm:h-40 landscape-phone-story-banner bg-[#0B1222] shrink-0">
          <img
            src={dg.imagePath}
            alt={trEntity(language, dg.id, dg.name)}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080D1B] via-[#080D1B]/45 to-transparent" />
          <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-[#080D1B]/90 border border-[#C084FC]/45 text-[11px] font-bold text-[#E9D5FF] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              <span>{isEn ? 'Sealed 4-Chamber Dungeon' : 'بوابة مغارة مختومة (4 غرف)'}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#080D1B]/90 hover:bg-[#16223A] border border-white/15 text-[#CBD5E1] cursor-pointer"
              aria-label={isEn ? 'Close' : 'إغلاق'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="absolute bottom-3 inset-x-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-lg sm:text-2xl font-black text-white">
                {trEntity(language, dg.id, dg.name)}
              </h2>
              <p className="text-xs text-[#CBD5E1]">
                {trDesc(language, dg.id, dg.description)}
              </p>
            </div>
            {clearStars > 0 && (
              <div className="flex items-center gap-1 text-[#FDE047] font-mono-num text-sm font-black shrink-0">
                <Star className="w-4 h-4 fill-current" />
                <span>{clearStars}/3</span>
              </div>
            )}
          </div>
        </div>

        <div className="landscape-modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-3 gap-2.5 text-xs tabular-nums">
            <div className="p-2.5 rounded-xl bg-[#0B1222] border border-white/10">
              <div className="text-[#94A3B8]">{isEn ? 'Hero / Rec Power' : 'قوتك / الموصى'}</div>
              <div className="font-mono font-black text-white text-sm mt-0.5">
                <span className={heroPower >= recPower ? 'text-[#34D399]' : 'text-[#FBBF24]'}>{heroPower}</span> / {recPower}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0B1222] border border-white/10">
              <div className="text-[#94A3B8]">{isEn ? 'Required Level' : 'المستوى المطلوب'}</div>
              <div className={`font-mono font-black text-sm mt-0.5 ${profile.level >= dg.requiredLevel ? 'text-emerald-300' : 'text-rose-400'}`}>
                Lv.{profile.level} / {dg.requiredLevel}+
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0B1222] border border-white/10">
              <div className="text-[#94A3B8]">{isEn ? 'Dungeon Seals' : 'أختام الدخول'}</div>
              <div className={`font-mono font-black text-sm mt-0.5 ${profile.dungeonKeys >= dg.entryKeyCost ? 'text-[#C084FC]' : 'text-rose-400'}`}>
                {profile.dungeonKeys} / {dg.entryKeyCost}
              </div>
            </div>
          </div>

          {/* Difficulty Picker */}
          <div className="space-y-1.5">
            <span className="text-xs font-black text-white">
              {isEn ? 'Difficulty Tier' : 'مستوى صعوبة المغارة'}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'normal', label: t(language, 'dungeonNorm') },
                  { id: 'heroic', label: t(language, 'dungeonHeroic') },
                  { id: 'mythic', label: t(language, 'dungeonMythic') },
                ] as { id: DungeonDifficulty; label: string }[]
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onChangeDungeonDifficulty(d.id)}
                  className={`py-2 px-3 rounded-xl text-xs font-black cursor-pointer transition-colors ${
                    profile.dungeonDifficulty === d.id
                      ? 'bg-[#C084FC] text-[#06101E]'
                      : 'bg-[#0B1222] border border-white/10 text-[#CBD5E1]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#0B1222] border border-white/10 space-y-1.5 text-xs text-[#CBD5E1]">
            <div>
              <span className="text-[#94A3B8]">{isEn ? 'Chambers:' : 'الغرف الأربع:'} </span>
              {dg.chambers.map((c, idx) => trChamberTitle(language, dg.id, idx, c.title)).join(' → ')}
            </div>
            <div className="text-[#C084FC] font-bold">
              {isEn ? 'Final Boss:' : 'زعيم المغارة:'} {trEntity(language, bossDef.id, bossDef.name)}
            </div>
            <div className="text-[#FDE047] font-mono tabular-nums">
              {isEn ? 'Clear Rewards:' : 'جوائز التحرير:'} +{Math.round(dg.rewardGold * diffMult)}G · +{dg.rewardGems}💎 · +{dg.rewardMarks} {isEn ? 'Marks' : 'وسام'}
            </div>
          </div>

          {!sealCheck.ok && (
            <div className="p-3 rounded-xl bg-[#2A1419] border border-[#EF4444]/40 text-xs font-bold text-[#FCA5A5] flex items-center gap-2">
              <Shield className="w-4 h-4 shrink-0" />
              <span>{sealCheck.reason || (isEn ? 'Entry requirements unmet.' : 'شروط دخول المغارة غير مكتملة.')}</span>
            </div>
          )}
        </div>

        <div className="landscape-modal-footer px-4 py-3 border-t border-white/10 bg-[#0A101D] flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-[#CBD5E1] cursor-pointer"
          >
            {isEn ? 'Stay Outside' : 'البقاء بالخارج'}
          </button>
          <button
            type="button"
            disabled={!sealCheck.ok}
            onClick={() => onEnterDungeon(dg.id)}
            className="px-5 py-2 rounded-xl bg-[#C084FC] hover:bg-[#D8B4FE] disabled:opacity-40 disabled:cursor-not-allowed text-[#06101E] text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {isEn
                ? `Unseal & Enter (-${dg.entryKeyCost} Seal)`
                : `كسر الختم ودخول المغارة (-${dg.entryKeyCost} ختم)`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
