import type { NpcRole, SpeciesFamilyId, WorldNpcDef } from '../types/game';
import { ATLAS_CITIES, ATLAS_REALMS, type AtlasCityDef, type AtlasRealmId } from './etheriaWorldAtlas';

/**
 * Etheria Stage 3 — Deterministic Living Population Generator (All 100 Cities)
 * -----------------------------------------------------------------------------
 * Generates ~620 named, ranked citizens, guild knights, bazaar merchants,
 * nobles, scholars, elf wardens, fairy elders, dockmasters, and wandering
 * adventurers across all 100 fixed cities in the Master Atlas.
 */

const REALM_NAMES: Record<Exclude<AtlasRealmId, 'wilderness'>, { male: string[]; female: string[]; childMale: string[]; childFemale: string[]; titles: Record<string, string[]> }> = {
  empire_etheria: {
    male: ['أوريليوس', 'ليون', 'ديمتريوس', 'سيف الدين', 'فاليان', 'ماركوس', 'رافاييل', 'كاسيوس'],
    female: ['سيلينا', 'إيزابيلا', 'أوريليا', 'ليليا', 'فاليريا', 'كلارا'],
    childMale: ['تيو', 'لوقا', 'سليم', 'نديم'],
    childFemale: ['ميا', 'نور', 'ليان', 'تالا'],
    titles: {
      guild_master: ['نقيب الإمبراطورية', 'مفوضة النقابة العليا'],
      guard: ['فارس الحرس الإمبراطوري', 'حارس الأسوار الذهبية'],
      gatekeeper: ['قيّم بوابة الانتقال الإمبراطورية', 'حارسة أختام البوابة'],
      merchant: ['تاجر السوق المركزي', 'بائعة اللفائف والتوابل'],
      woman: ['سيدة الحي الإمبراطوري', 'نسّاجة الساحة'],
      child: ['طفل الساحة النشيط', 'صغيرة البازار'],
      villager: ['مواطن إمبراطوري', 'صانعة سجاد العرش'],
      dungeoneer: ['مغامر مصنّف A', 'كشاف الشقوق'],
    },
  },
  kingdom_solis: {
    male: ['سولاريس', 'إدوارد', 'جوليان', 'هيكتور', 'طارق', 'راينر', 'آرثر'],
    female: ['سولانا', 'إلينا', 'مايا', 'ديانا', 'فيفيان'],
    childMale: ['رامي', 'يونس', 'عمر', 'كريم'],
    childFemale: ['سلمى', 'ريما', 'يارا', 'جنى'],
    titles: {
      guild_master: ['أمير نقابة سوليس', 'مبعوثة التاج السماوي'],
      guard: ['فارس الشمس المضيئة', 'حارس ميناء سوليس'],
      gatekeeper: ['حارس بوابة ميناء الشمس', 'قيمة ختم الانتقال البحري'],
      merchant: ['تاجر سوق الميناء', 'بائعة اللفائف والحرير'],
      woman: ['سيدة شاطئ سوليس', 'عازفة القيثارة'],
      child: ['صبي الأرصفة', 'بنت الشمس المرحة'],
      villager: ['سكان مملكة سوليس', 'ناسجة الأشرعة'],
      dungeoneer: ['فارس رحّال', 'صائدة الوحوش البحرية'],
    },
  },
  kingdom_frostcrown: {
    male: ['تورفالد', 'بيورن', 'راغنار', 'سيغورد', 'هالفدان', 'ثورين', 'إريك'],
    female: ['أستريد', 'فرييا', 'سيغريد', 'إيلدا', 'هيلغا'],
    childMale: ['تور', 'أولاف', 'فارس', 'سفين'],
    childFemale: ['إلسا', 'سيغني', 'فرح', 'نورا'],
    titles: {
      guild_master: ['ثاين الصقيع الأعظم', 'قائدة فرسان الجليد'],
      guard: ['حارس التاج الجليدي', 'رامية القمم المتجمدة'],
      gatekeeper: ['حارس بوابة الصقيع', 'قيّمة معبر التاج الجليدي'],
      merchant: ['تاجر فراء البازار', 'بائعة اللفائف والفحم'],
      woman: ['أميرة الموقد الدافئ', 'راعية الشمال'],
      child: ['طفل الثلج المرح', 'صغيرة الفراء'],
      villager: ['نحات ثلج', 'حطاب الشمال'],
      dungeoneer: ['صائد تنانين الجليد', 'رحّالة الأنهار المتجمدة'],
    },
  },
  kingdom_orient: {
    male: ['ليانغ', 'كازوما', 'زينو', 'حسان', 'رايدن', 'كاين', 'سوبارو'],
    female: ['ساكورا', 'ياسمين', 'لين', 'أميرة', 'ميكا'],
    childMale: ['كين', 'زين', 'جود', 'تومو'],
    childFemale: ['هانا', 'سوزو', 'مي', 'شمس'],
    titles: {
      guild_master: ['سيد طائفة السيف', 'حاكمة قافلة المشرق'],
      guard: ['رونين الحرس الشرقي', 'حارسة البوابة القرمزية'],
      gatekeeper: ['حارس بوابة المشرق', 'قيّمة أختام الانتقال'],
      merchant: ['تاجر بازار الحرير واللفائف', 'عطارة الشرق الذهبي'],
      woman: ['سيدة حدائق المشرق', 'صانعة الفوانيس'],
      child: ['طفل سوق الفوانيس', 'طفلة الزهور'],
      villager: ['صانع فوانيس', 'خطاطة الديوان'],
      dungeoneer: ['سياف متجول', 'صيادة العجائب الشرقية'],
    },
  },
  realm_elf: {
    male: ['إيلروند', 'ثوريندل', 'سيليان', 'فايرون', 'لورين', 'أريل'],
    female: ['أروين', 'سيلفيا', 'غالا', 'ليليثيل', 'إيلينا'],
    childMale: ['ليرون', 'كيل', 'سيل', 'أوران'],
    childFemale: ['ليلين', 'أريا', 'تاليا', 'إيلا'],
    titles: {
      guild_master: ['كبير حكماء الشجرة الأم', 'حارسة التاج النباتي'],
      guard: ['رامي القمر الفضي', 'طليعة غابة الإلف'],
      gatekeeper: ['حارس بوابة الجذور', 'قيّمة معبر الغابة'],
      merchant: ['تاجر سوق الغابة واللفائف', 'ناسجة أردية الزمرد'],
      woman: ['أمينة نبع الإلف', 'راعية الغزلان البيضاء'],
      child: ['وليد الشجرة المقدسة', 'صغيرة الغصن الأخضر'],
      villager: ['مغني الشجر', 'راعية الغزلان البيضاء'],
      dungeoneer: ['متتبع آثار الشياطين', 'كشافة أعماق الغابة'],
    },
  },
  realm_fairy: {
    male: ['أوبيرون', 'بووك', 'لومين', 'زيفير', 'كاي'],
    female: ['تيتانيا', 'إيريس', 'فلورينا', 'أورا', 'ترايسيا', 'سيلفي'],
    childMale: ['بيب', 'نجم', 'وميض', 'رين'],
    childFemale: ['بتلة', 'ندى', 'فراشة', 'سنا'],
    titles: {
      guild_master: ['مستشارة ملكة الجنيات', 'سيد الأجنحة الأثيرية'],
      guard: ['حارس بتلات الضياء', 'فارس الغصن المسحور'],
      gatekeeper: ['حارس بوابة النجوم', 'حافظة ختم الجنيات'],
      merchant: ['بائعة رحيق النجوم واللفائف', 'تاجر قوارير السراب'],
      woman: ['سيدة أزهار السراب', 'عازفة صدى الغيوم'],
      child: ['جنية صغيرة ضاحكة', 'طيف النور الصغير'],
      villager: ['روح الزهور', 'عازفة صدى الغيوم'],
      dungeoneer: ['جوالة المرايا الأثيرية', 'كشاف البوابات النجمية'],
    },
  },
};

const REALM_ROBES: Record<Exclude<AtlasRealmId, 'wilderness'>, { citizen: string; woman: string; child: string; guard: string; gatekeeper: string; merchant: string; adventurer: string }> = {
  empire_etheria: { citizen: '#334155', woman: '#9D174D', child: '#0284C7', guard: '#7F1D1D', gatekeeper: '#1E293B', merchant: '#5B21B6', adventurer: '#1E3A8A' },
  kingdom_solis: { citizen: '#1E3A5F', woman: '#0F766E', child: '#EA580C', guard: '#1D4ED8', gatekeeper: '#0C4A6E', merchant: '#0369A1', adventurer: '#0F766E' },
  kingdom_frostcrown: { citizen: '#475569', woman: '#6D28D9', child: '#0EA5E9', guard: '#075985', gatekeeper: '#0F172A', merchant: '#334155', adventurer: '#1E293B' },
  kingdom_orient: { citizen: '#78350F', woman: '#BE123C', child: '#D97706', guard: '#991B1B', gatekeeper: '#451A03', merchant: '#B45309', adventurer: '#44403C' },
  realm_elf: { citizen: '#065F46', woman: '#047857', child: '#10B981', guard: '#064E3B', gatekeeper: '#134E4A', merchant: '#0F766E', adventurer: '#14532D' },
  realm_fairy: { citizen: '#701A75', woman: '#C026D3', child: '#EC4899', guard: '#86198F', gatekeeper: '#4C1D95', merchant: '#9D174D', adventurer: '#4C1D95' },
};

const ROLE_SLOTS: Array<{
  role: NpcRole;
  schedule: 'citizen' | 'guard' | 'caravan';
  family: SpeciesFamilyId;
  rank: string;
  ox: number;
  oz: number;
}> = [
  { role: 'guard', schedule: 'guard', family: 'human', rank: 'B', ox: 0, oz: -22 },
  { role: 'gatekeeper', schedule: 'guard', family: 'human', rank: 'A', ox: 4, oz: 22 },
  { role: 'merchant', schedule: 'citizen', family: 'human', rank: 'D', ox: -10, oz: 4 },
  { role: 'woman', schedule: 'citizen', family: 'human', rank: 'E', ox: -7, oz: -5 },
  { role: 'child', schedule: 'citizen', family: 'human', rank: 'F', ox: 6, oz: 7 },
  { role: 'guild_master', schedule: 'citizen', family: 'human', rank: 'A', ox: 8, oz: -10 },
  { role: 'woman', schedule: 'citizen', family: 'human', rank: 'E', ox: 12, oz: 5 },
  { role: 'child', schedule: 'citizen', family: 'human', rank: 'F', ox: -4, oz: 10 },
  { role: 'merchant', schedule: 'citizen', family: 'human', rank: 'D', ox: -14, oz: 12 },
  { role: 'dungeoneer', schedule: 'caravan', family: 'human', rank: 'A', ox: 18, oz: 14 },
  { role: 'guard', schedule: 'guard', family: 'human', rank: 'A', ox: 22, oz: 0 },
  { role: 'alchemist', schedule: 'citizen', family: 'human', rank: 'C', ox: -16, oz: -12 },
  { role: 'caravan', schedule: 'caravan', family: 'human', rank: 'C', ox: -16, oz: 16 },
  { role: 'blacksmith', schedule: 'citizen', family: 'human', rank: 'C', ox: 16, oz: -14 },
];

export function generateCityNpcs(city: AtlasCityDef): WorldNpcDef[] {
  const realmKey = city.realmId;
  const names = REALM_NAMES[realmKey];
  const robes = REALM_ROBES[realmKey];
  const realmMeta = ATLAS_REALMS[city.realmId];
  const speciesFam: SpeciesFamilyId =
    city.realmId === 'realm_elf' ? 'elf' : city.realmId === 'realm_fairy' ? 'fairy' : 'human';

  // Haven Sanctuary already has handcrafted core NPCs; add outer-quarter guards, families & merchants!
  const targetCount =
    city.id === 'haven_sanctuary'
      ? 10
      : city.tier === 'capital'
        ? 14
        : city.tier === 'citadel'
          ? 10
          : city.isPort
            ? 9
            : 7;

  const list: WorldNpcDef[] = [];
  const cityNum = Math.abs(Math.round(city.x * 7 + city.z * 13));

  for (let i = 0; i < targetCount; i++) {
    const slot = ROLE_SLOTS[(i + (city.id === 'haven_sanctuary' ? 3 : 0)) % ROLE_SLOTS.length];
    const isFemale =
      slot.role === 'woman'
        ? true
        : (cityNum + i) % 2 === 1;
    const pool =
      slot.role === 'child'
        ? isFemale
          ? names.childFemale
          : names.childMale
        : isFemale
          ? names.female
          : names.male;
    const baseName = pool[(cityNum + i * 3) % pool.length];

    const titleCat =
      slot.role === 'guard'
        ? 'guard'
        : slot.role === 'gatekeeper'
          ? 'gatekeeper'
          : slot.role === 'woman'
            ? 'woman'
            : slot.role === 'child'
              ? 'child'
              : slot.role === 'merchant' || slot.role === 'caravan'
                ? 'merchant'
                : slot.role === 'guild_master'
                  ? 'guild_master'
                  : slot.role === 'dungeoneer'
                    ? 'dungeoneer'
                    : 'villager';
    const titlePool = names.titles[titleCat] || names.titles.villager;
    const baseTitle =
      slot.role === 'blacksmith'
        ? `حدّاد ${city.nameAr}`
        : slot.role === 'alchemist'
          ? `خيميائية ${city.nameAr}`
          : titlePool[(cityNum + i) % titlePool.length];

    // Keep Haven Sanctuary's central core clear; place extra Haven NPCs along outer gates & bazaar
    const scaleRadius = city.id === 'haven_sanctuary' ? 1.85 : Math.max(0.75, city.safeRadius / 34);
    const nx = Math.round(city.x + slot.ox * scaleRadius);
    const nz = Math.round(city.z + slot.oz * scaleRadius);

    const robeColor =
      slot.role === 'guard'
        ? robes.guard
        : slot.role === 'gatekeeper'
          ? robes.gatekeeper
          : slot.role === 'woman'
            ? robes.woman
            : slot.role === 'child'
              ? robes.child
              : slot.role === 'merchant' || slot.role === 'caravan'
                ? robes.merchant
                : slot.role === 'blacksmith'
                  ? '#44403C'
                  : slot.role === 'alchemist'
                    ? '#065F46'
                    : slot.role === 'dungeoneer' || slot.role === 'guild_master'
                      ? robes.adventurer
                      : robes.citizen;

    const lines = [
      slot.role === 'blacksmith'
        ? `نار المطرقة في ${city.nameAr} لا تنطفئ! أستطيع ترقية سلاحك وشحنه بالخام والبلور ليرتفع ضرره فوراً.`
        : slot.role === 'alchemist'
          ? `أحضِر الأعشاب والبلورات إلى مرجل ${city.nameAr} لأقطّر لك جرعات الشفاء والطاقة وإكسير الروح.`
          : slot.role === 'guild_master'
            ? `ديوان نقابة ${city.nameAr} يصرف شارات البطولة، العقود الرسمية، ورفع الحظر عن المدن لمن يلتزم بالقانون.`
            : slot.role === 'gatekeeper'
              ? `أنا قيّم بوابة ${city.nameAr}؛ أمنحك عبوراً فورياً إلى الملاذ أو العواصم المفتوحة برسوم عبور أو بلفافة إمبراطورية.`
              : slot.role === 'guard'
                ? `حرس ${city.nameAr} يراقبون الأسوار والأسلحة المشهرة! أغمد سلاحك داخل المدينة حتى لا يتأهب الحراس.`
                : slot.role === 'child'
                  ? `نلعب في ساحة ${city.nameAr} نهاراً ونستمع لحكايات الكنوز المخفية خلف التلال عند الغروب!`
                  : slot.role === 'woman'
                    ? `أهالي ${city.nameAr} يعرفون مواسم السماء وتقلبات الطرق؛ استرح قرب نافورتنا وسأهديك بركة عافية.`
                    : slot.role === 'dungeoneer'
                      ? `من أروقة ${city.nameAr} أزوّد المغامرين بأختام السراديب وخرائط الوحوش المحيطة بهذا الإقليم.`
                      : slot.role === 'merchant' || slot.role === 'caravan'
                        ? `قوافل ${city.nameAr} (${realmMeta.nameAr}) تشتري خاماتك وأعشابك وتبيع اللفائف والمؤن النادرة.`
                        : `أهلاً بك في ${city.nameAr}! نتبادل أخبار القارة والتوقيت السماوي في هذا الحي الهادئ.`,
    ];

    list.push({
      id: `npc_dyn_${city.id}_${i}`,
      name: `${baseName}`,
      title: `${baseTitle} · ${city.nameAr}`,
      role: slot.role,
      serviceLabel:
        slot.role === 'blacksmith'
          ? `سندان حدادة وترقية أسلحة`
          : slot.role === 'alchemist'
            ? `تقطير جرعات وخيمياء`
            : slot.role === 'guild_master'
              ? `ديوان النقابة والعفو`
              : slot.role === 'gatekeeper'
                ? `بوابة السفر والانتقال`
                : slot.role === 'guard'
                  ? `حراسة وأمن ${city.nameAr}`
                  : slot.role === 'merchant' || slot.role === 'caravan'
                    ? `بازار القوافل والمؤن`
                    : slot.role === 'woman'
                      ? `شائعات وأخبار المدينة`
                      : slot.role === 'child'
                        ? `أسرار الساحة والكنوز`
                        : slot.role === 'dungeoneer'
                          ? `أختام ومهام السراديب`
                          : `حكيم وإرشاد محلي`,
      x: nx,
      z: nz,
      yaw: Math.atan2(-slot.ox, -slot.oz),
      robeColor,
      accentColor: city.accentColor,
      jobIds: [],
      lines,
      worldSchedule: slot.schedule,
      cityId: city.id,
      rankGrade: slot.rank,
      speciesFamily: speciesFam,
    });
  }

  return list;
}

let cachedAllCityNpcs: WorldNpcDef[] | null = null;
let cachedNpcById: Map<string, WorldNpcDef> | null = null;

export function getAllGeneratedCityNpcs(): WorldNpcDef[] {
  if (!cachedAllCityNpcs) {
    const all: WorldNpcDef[] = [];
    for (const city of ATLAS_CITIES) {
      for (const npc of generateCityNpcs(city)) {
        all.push(npc);
      }
    }
    cachedAllCityNpcs = all;
    cachedNpcById = new Map(all.map((n) => [n.id, n]));
  }
  return cachedAllCityNpcs;
}

export function findGeneratedCityNpcById(id: string): WorldNpcDef | null {
  if (!cachedNpcById) {
    getAllGeneratedCityNpcs();
  }
  return cachedNpcById?.get(id) ?? null;
}
