import React, { useMemo, useState } from 'react';
import { Check, RotateCcw, Shield, Sparkles, Swords, User } from 'lucide-react';
import type {
  AppLanguage,
  ArmorStyle,
  AvatarConfig,
  AvatarStats,
  BasePowerId,
  BodyBuild,
  HeadStyle,
  PlayerProfile,
  PowerId,
  StatKey,
  WeaponId,
} from '../types/game';
import {
  ARMOR_SWATCHES,
  DEFAULT_AVATAR,
  POWERS,
  SKIN_TONES,
  STAT_DEFINITIONS,
  WEAPONS,
  computeFighterDerivedStats,
} from '../data/gameCatalog';
import { AvatarPreview3D } from './AvatarPreview3D';
import { trEntity, trStatDef } from '../i18n/translations';
import { MATRIX_ELEMENTS, type AffinityRollOutcome } from '../data/elementsMatrix';
import { computeFourBarCapacity } from '../engine/energyCascadeEngine';

interface HeroCreationModalProps {
  open: boolean;
  profile: PlayerProfile;
  language: AppLanguage;
  onRollAffinity?: (isReroll?: boolean, lckOverride?: number) => { ok: boolean; message: string; outcome?: AffinityRollOutcome };
  onComplete: (avatar: AvatarConfig, stats: AvatarStats, remainingPoints: number, starterPowerId?: PowerId) => void;
}

const STARTER_WEAPONS: { id: WeaponId; roleAr: string; roleEn: string }[] = [
  { id: 'vanguard_sword', roleAr: 'متوازن وهجومي', roleEn: 'Balanced Blade' },
  { id: 'shadow_daggers', roleAr: 'سرعة وحاسمة', roleEn: 'Swift Assassin' },
  { id: 'arcane_tome', roleAr: 'سحر ومانا', roleEn: 'Arcane Caster' },
  { id: 'bastion_mace', roleAr: 'صمود ودفاع', roleEn: 'Shield Bastion' },
  { id: 'solar_bow', roleAr: 'رمي بعيد المدى', roleEn: 'Ranged Archer' },
];

const HERO_BUILDS: { id: BodyBuild; ar: string; en: string }[] = [
  { id: 'agile', ar: 'رشيق', en: 'Agile' },
  { id: 'balanced', ar: 'متوازن', en: 'Balanced' },
  { id: 'heavy', ar: 'ضخم', en: 'Titan' },
];

const HERO_HEADS: { id: HeadStyle; ar: string; en: string }[] = [
  { id: 'spiky_hair', ar: 'شعر قتالي', en: 'Spiky Hair' },
  { id: 'knight_helm', ar: 'خوذة فارس', en: 'Knight Helm' },
  { id: 'shadow_hood', ar: 'قلنسوة ظل', en: 'Shadow Hood' },
  { id: 'war_crown', ar: 'تاج حرب', en: 'War Crown' },
];

const HERO_ARMORS: { id: ArmorStyle; ar: string; en: string }[] = [
  { id: 'tunic', ar: 'رداء خفيف', en: 'Agile Tunic' },
  { id: 'plate', ar: 'درع فولاذي', en: 'Steel Plate' },
  { id: 'mystic', ar: 'درع سحري', en: 'Mystic Coat' },
  { id: 'nomad_cloak', ar: 'عباءة رحّال', en: 'Nomad Cloak' },
];

const BASE_ONES: AvatarStats = {
  str: 1,
  def: 1,
  agi: 1,
  int: 1,
  spr: 1,
  vit: 1,
  dex: 1,
  lck: 1,
};

const STARTING_POINTS = 8;

const STARTER_SKILLS: { id: BasePowerId; roleAr: string; roleEn: string }[] = [
  { id: 'inferno_nova', roleAr: 'انفجار ناري محيطي', roleEn: 'Fire AoE Burst' },
  { id: 'holy_sanctuary', roleAr: 'شفاء وحماية مباركة', roleEn: 'Healing Sanctuary' },
  { id: 'thunder_strike', roleAr: 'صاعقة سحرية متسلسلة', roleEn: 'Lightning Chain' },
  { id: 'shadow_blink', roleAr: 'اندفاع ظل خاطف', roleEn: 'Swift Shadow Dash' },
];

export const HeroCreationModal: React.FC<HeroCreationModalProps> = ({
  open,
  profile,
  language,
  onRollAffinity,
  onComplete,
}) => {
  const isEn = language === 'en';
  const [name, setName] = useState(profile.avatar.name || (isEn ? 'Wanderer' : 'الرحّال'));
  const [build, setBuild] = useState<BodyBuild>(profile.avatar.build || 'balanced');
  const [headStyle, setHeadStyle] = useState<HeadStyle>(profile.avatar.headStyle || 'spiky_hair');
  const [armorStyle, setArmorStyle] = useState<ArmorStyle>(profile.avatar.armorStyle || 'tunic');
  const [skinTone, setSkinTone] = useState(profile.avatar.skinTone || SKIN_TONES[0].color);
  const [primaryColor, setPrimaryColor] = useState(profile.avatar.primaryColor || DEFAULT_AVATAR.primaryColor);
  const [accentColor, setAccentColor] = useState(profile.avatar.accentColor || DEFAULT_AVATAR.accentColor);
  const [weaponId, setWeaponId] = useState<WeaponId>(profile.avatar.weaponId || 'vanguard_sword');
  const [starterPowerId, setStarterPowerId] = useState<BasePowerId>('inferno_nova');
  const [stats, setStats] = useState<AvatarStats>({ ...BASE_ONES });
  const [pointsLeft, setPointsLeft] = useState<number>(STARTING_POINTS);

  const draftAvatar: AvatarConfig = useMemo(
    () => ({
      ...profile.avatar,
      name: name.trim() || (isEn ? 'Wanderer' : 'الرحّال'),
      build,
      headStyle,
      armorStyle,
      skinTone,
      primaryColor,
      accentColor,
      weaponId,
      powerId: starterPowerId,
      stats,
    }),
    [profile.avatar, name, build, headStyle, armorStyle, skinTone, primaryColor, accentColor, weaponId, starterPowerId, stats, isEn]
  );

  const previewStats = useMemo(
    () => computeFighterDerivedStats(draftAvatar, 1),
    [draftAvatar]
  );

  const fourBars = useMemo(
    () =>
      computeFourBarCapacity({
        stats,
        bodyLevels: profile.martialBodyLevels,
        unlockedMentalSkills: profile.unlockedMentalSkills,
        mentalSkillLevels: profile.mentalSkillLevels,
      }),
    [stats, profile.martialBodyLevels, profile.unlockedMentalSkills, profile.mentalSkillLevels]
  );

  if (!open) return null;

  const adjustStat = (key: StatKey, delta: 1 | -1) => {
    if (delta === 1 && pointsLeft <= 0) return;
    if (delta === -1 && stats[key] <= 1) return;
    setStats((prev) => ({ ...prev, [key]: prev[key] + delta }));
    setPointsLeft((prev) => prev - delta);
  };

  const handleResetStats = () => {
    setStats({ ...BASE_ONES });
    setPointsLeft(STARTING_POINTS);
  };

  const handleSubmit = () => {
    onComplete(draftAvatar, stats, pointsLeft, starterPowerId);
  };

  const innateDef = MATRIX_ELEMENTS[profile.innateElement];
  const weakDef = MATRIX_ELEMENTS[profile.weakElement];

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-[60] bg-[#040812]/95 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
    >
      <div className="my-auto w-full max-w-5xl isekai-panel rounded-2xl border border-[#E6B85C]/40 overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#0A1120] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E6B85C]/15 border border-[#E6B85C]/40 flex items-center justify-center text-[#E6B85C]">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-base sm:text-xl font-extrabold text-[#F8FAFC]">
                {isEn ? 'Awaken Your Hero — Character Creation' : 'تأسيس بطلك — بداية الرحلة في قارة إيثيريا'}
              </h1>
              <p className="text-[11px] sm:text-xs text-[#94A3B8]">
                {isEn
                  ? 'All 8 base attributes start at 1 (uncapped). Shape your appearance, roll elemental affinity, and allocate 8 points.'
                  : 'تبدأ جميع السمات الثماني من (1) بلا سقف أقصى. اختر المظهر واسحب سمتك العنصرية ووزّع نقاطك الثماني.'}
              </p>
            </div>
          </div>
          <div className="px-3 py-1 rounded-lg bg-[#0F172A] border border-[#38BDF8]/40 text-xs font-bold text-[#38BDF8] tabular-nums whitespace-nowrap shrink-0">
            {isEn ? `Points Left: ${pointsLeft}` : `النقاط المتاحة: ${pointsLeft}`}
          </div>
        </div>

        {/* Body Split */}
        <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 max-h-[82dvh] overflow-y-auto">
          {/* Left: Live 3D Avatar + Derived 4-Bar Combat Preview */}
          <div className="lg:col-span-4 space-y-3">
            <div className="bg-[#080D19] border border-white/10 rounded-xl p-3 flex flex-col items-center">
              <div className="w-full h-56 sm:h-64 rounded-lg overflow-hidden bg-[#050912]">
                <AvatarPreview3D
                  avatar={draftAvatar}
                  quality={profile.quality}
                  renderEngine={profile.renderEngine}
                  weaponLevel={1}
                  previewAction="idle"
                  autoRotate
                />
              </div>
              <div className="w-full mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="bg-[#1A0E12] border border-rose-500/30 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-rose-200">{isEn ? 'Blood' : 'الدم'}</span>
                  <span className="font-mono-num font-bold text-[#FB7185] tabular-nums">{fourBars.maxBlood}</span>
                </div>
                <div className="bg-[#1D160B] border border-amber-500/30 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-amber-200">{isEn ? 'Stamina' : 'التحمل'}</span>
                  <span className="font-mono-num font-bold text-[#FBBF24] tabular-nums">{fourBars.maxStamina}</span>
                </div>
                <div className="bg-[#0D1A2B] border border-cyan-500/30 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-cyan-200">{isEn ? 'Mana' : 'المانا'}</span>
                  <span className="font-mono-num font-bold text-[#38BDF8] tabular-nums">{fourBars.maxMana}</span>
                </div>
                <div className="bg-[#171127] border border-purple-500/35 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-purple-200">{isEn ? 'Soul' : 'الروح'}</span>
                  <span className="font-mono-num font-bold text-[#C084FC] tabular-nums">{fourBars.maxSoul}</span>
                </div>
              </div>
              <div className="w-full mt-2 bg-[#0F172A] border border-white/10 rounded-lg px-2.5 py-1.5 flex items-center justify-between text-xs">
                <span className="text-[#94A3B8]">{isEn ? 'Base ATK' : 'ضرر الهجوم'}</span>
                <span className="font-mono-num font-bold text-[#F87171] tabular-nums">{previewStats.attackDamage}</span>
              </div>

              {/* Innate Affinity Awakening Card */}
              <div className="w-full mt-2.5 p-2.5 rounded-xl bg-[#0B1222] border border-[#E6B85C]/30 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#E6B85C]">
                    {isEn ? '12-Element Affinity' : 'السمة العنصرية الفطرية'}
                  </span>
                  {onRollAffinity && (
                    <button
                      type="button"
                      onClick={() => onRollAffinity(profile.hasRolledAffinity, stats.lck)}
                      className="px-2.5 py-1 rounded-lg bg-[#E6B85C]/20 hover:bg-[#E6B85C]/35 border border-[#E6B85C]/50 text-[11px] font-black text-[#FDE68A] cursor-pointer whitespace-nowrap"
                    >
                      {profile.hasRolledAffinity
                        ? isEn ? 'Re-roll' : 'إعادة سحب'
                        : isEn ? 'Roll (LCK)' : 'سحب (LCK)'}
                    </button>
                  )}
                </div>
                {profile.hasRolledAffinity ? (
                  <div className="flex items-center justify-between text-[11px] gap-2">
                    <span className="font-bold text-emerald-300">
                      ✓ {isEn ? innateDef.nameEn : innateDef.nameAr} (+25%)
                    </span>
                    <span className="text-rose-300">
                      ✕ {isEn ? weakDef.nameEn : weakDef.nameAr} (-25%)
                    </span>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#94A3B8]">
                    {isEn
                      ? 'Roll your innate element before entering Etheria (free roll on confirmation).'
                      : 'اسحب عنصرك الفطري الآن أو سيتم إيقاظه تلقائياً عند التأكيد.'}
                  </p>
                )}
              </div>

              <p className="mt-2.5 text-[11px] text-[#94A3B8] text-center leading-relaxed">
                {isEn
                  ? 'You begin solo with zero free blessings or companions. Explore Etheria to earn contracts, seals, and hidden strength!'
                  : 'ستبدأ رحلتك منفرداً بدون بركات أو مرافق مجاني — شقّ طريقك داخل قارة إيثيريا لتكتشف قوتك ومرافقك بنفسك!'}
              </p>
            </div>
          </div>

          {/* Right: Name, Appearance, Weapon, and Base-1 Stat Allocator */}
          <div className="lg:col-span-8 space-y-4">
            {/* Name & Build */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#0B1222] border border-white/10 rounded-xl p-3 space-y-1.5">
                <label className="text-xs font-bold text-[#CBD5E1] block">
                  {isEn ? 'Hero Name' : 'اسم البطل'}
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isEn ? 'Enter your name...' : 'اكتب اسم بطلك...'}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-white/15 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#E6B85C]"
                />
              </div>

              <div className="bg-[#0B1222] border border-white/10 rounded-xl p-3 space-y-1.5">
                <span className="text-xs font-bold text-[#CBD5E1] block">
                  {isEn ? 'Body Build & Armor Color' : 'البنية الجسدية ولون الدرع'}
                </span>
                <div className="flex items-center gap-1.5">
                  {HERO_BUILDS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setBuild(b.id)}
                      className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold border whitespace-nowrap cursor-pointer ${
                        build === b.id
                          ? 'bg-[#E6B85C]/20 border-[#E6B85C] text-[#FDE68A]'
                          : 'bg-[#070B14] border-white/10 text-[#94A3B8]'
                      }`}
                    >
                      {isEn ? b.en : b.ar}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 pt-1">
                  {ARMOR_SWATCHES.slice(0, 7).map((c) => (
                    <button
                      key={c.color}
                      type="button"
                      onClick={() => setPrimaryColor(c.color)}
                      className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                        primaryColor === c.color ? 'border-white scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: c.color }}
                      aria-label={c.label}
                    />
                  ))}
                  {ARMOR_SWATCHES.slice(0, 3).map((c) => (
                    <button
                      key={`acc_${c.color}`}
                      type="button"
                      onClick={() => setAccentColor(c.color)}
                      className={`w-4 h-4 rounded-sm border cursor-pointer ms-auto ${
                        accentColor === c.color ? 'border-[#E6B85C]' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: c.color }}
                      title={isEn ? 'Accent Trim' : 'لون ثانوي'}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5 pt-1 border-t border-white/10">
                  <span className="text-[11px] text-[#94A3B8] me-1">
                    {isEn ? 'Skin Tone:' : 'لون البشرة:'}
                  </span>
                  {SKIN_TONES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSkinTone(st.color)}
                      className={`w-4 h-4 rounded-full border-2 cursor-pointer ${
                        skinTone === st.color ? 'border-[#38BDF8] scale-115' : 'border-white/25'
                      }`}
                      style={{ backgroundColor: st.color }}
                      title={st.label}
                      aria-label={st.label}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Head & Armor quick picks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#0B1222] border border-white/10 rounded-xl p-3 space-y-1.5">
                <span className="text-xs font-bold text-[#CBD5E1] block">
                  {isEn ? 'Head / Helm Style' : 'تصميم الرأس / الخوذة'}
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {HERO_HEADS.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setHeadStyle(h.id)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border whitespace-nowrap truncate cursor-pointer ${
                        headStyle === h.id
                          ? 'bg-[#38BDF8]/18 border-[#38BDF8] text-[#E0F2FE]'
                          : 'bg-[#070B14] border-white/10 text-[#94A3B8]'
                      }`}
                    >
                      {isEn ? h.en : h.ar}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#0B1222] border border-white/10 rounded-xl p-3 space-y-1.5">
                <span className="text-xs font-bold text-[#CBD5E1] block">
                  {isEn ? 'Armor Silhouette' : 'نمط الدرع المبدئي'}
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {HERO_ARMORS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setArmorStyle(a.id)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border whitespace-nowrap truncate cursor-pointer ${
                        armorStyle === a.id
                          ? 'bg-[#38BDF8]/18 border-[#38BDF8] text-[#E0F2FE]'
                          : 'bg-[#070B14] border-white/10 text-[#94A3B8]'
                      }`}
                    >
                      {isEn ? a.en : a.ar}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Starter Weapon & Starter Skill Selection */}
            <div className="bg-[#0B1222] border border-white/10 rounded-xl p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#E6B85C]">
                <Swords className="w-4 h-4" />
                <span>{isEn ? 'Starter Weapon Choice' : 'سلاح البداية المختار'}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {STARTER_WEAPONS.map((sw) => {
                  const wDef = WEAPONS[sw.id];
                  const active = weaponId === sw.id;
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => setWeaponId(sw.id)}
                      className={`p-2 rounded-lg border text-start transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E6B85C]/18 border-[#E6B85C] text-[#F8FAFC]'
                          : 'bg-[#070B14] border-white/10 text-[#94A3B8] hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-bold truncate">
                        {trEntity(language, sw.id, wDef.name)}
                      </div>
                      <div className="text-[10px] opacity-80 truncate mt-0.5">
                        {isEn ? sw.roleEn : sw.roleAr}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-[#0B1222] border border-white/10 rounded-xl p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#38BDF8]">
                <Sparkles className="w-4 h-4" />
                <span>{isEn ? 'Starter Active Skill (Slot 1)' : 'مهارة البداية الأولى (الخانة 1)'}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STARTER_SKILLS.map((sk) => {
                  const pDef = POWERS[sk.id];
                  const active = starterPowerId === sk.id;
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => setStarterPowerId(sk.id)}
                      className={`p-2 rounded-lg border text-start transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#38BDF8]/18 border-[#38BDF8] text-[#F8FAFC]'
                          : 'bg-[#070B14] border-white/10 text-[#94A3B8] hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-bold truncate" style={{ color: active ? pDef.color : undefined }}>
                        {trEntity(language, sk.id, pDef.name)}
                      </div>
                      <div className="text-[10px] opacity-80 truncate mt-0.5">
                        {isEn ? sk.roleEn : sk.roleAr}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 8 Attributes Starting at 1 */}
            <div className="bg-[#0B1222] border border-[#E6B85C]/30 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#E6B85C]" />
                  <span className="text-xs sm:text-sm font-bold text-[#F8FAFC]">
                    {isEn ? 'Base Attributes (Start at 1)' : 'السمات الثماني (تبدأ جميعها من 1)'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResetStats}
                  className="px-2.5 py-1 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] border border-white/15 text-[11px] font-bold text-[#CBD5E1] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{isEn ? 'Reset to 1' : 'إرجاع الكل لـ 1'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STAT_DEFINITIONS.map((def) => {
                  const statLabel = trStatDef(language, def.key, 'label', def.label);
                  const statDesc = trStatDef(language, def.key, 'desc', def.desc);
                  const val = stats[def.key];
                  return (
                    <div
                      key={def.key}
                      className="bg-[#070B14] border border-white/10 rounded-lg px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#F1F5F9] truncate">{statLabel}</div>
                        <div className="text-[10px] text-[#94A3B8] truncate">{statDesc}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={val <= 1}
                          onClick={() => adjustStat(def.key, -1)}
                          className="w-6 h-6 rounded bg-[#162034] hover:bg-[#22314F] disabled:opacity-35 text-xs font-bold text-[#F8FAFC] cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-6 text-center font-mono-num text-sm font-extrabold text-[#E6B85C] tabular-nums">
                          {val}
                        </span>
                        <button
                          type="button"
                          disabled={pointsLeft <= 0}
                          onClick={() => adjustStat(def.key, 1)}
                          className="w-6 h-6 rounded bg-[#162034] hover:bg-[#22314F] disabled:opacity-35 text-xs font-bold text-[#38BDF8] cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-white/10 bg-[#0A1120] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
            <Shield className="w-4 h-4 text-[#10B981] shrink-0" />
            <span>
              {pointsLeft > 0
                ? isEn
                  ? `You still have ${pointsLeft} unspent point(s) — you can spend them now or later.`
                  : `لديك ${pointsLeft} نقطة غير موزعة — يمكنك توزيعها الآن أو الاحتفاظ بها لاحقاً.`
                : isEn
                  ? 'All 8 starting points allocated. Ready to enter Etheria!'
                  : 'تم توزيع جميع نقاط البداية الثماني. بطلك جاهز لدخول إيثيريا!'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleSubmit}
            className="system-btn-primary px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{isEn ? 'Confirm Hero & Begin' : 'تأكيد الهوية وبداية الرحلة'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
