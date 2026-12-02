import type {
  MatrixElementId,
  MonsterArchetype,
  SpeciesCodexEntry,
  SpeciesFamilyId,
  SpeciesRankGrade,
} from '../types/game';
import type { AtlasRealmId } from './etheriaWorldAtlas';

export interface SpeciesFamilyMeta {
  id: SpeciesFamilyId;
  nameAr: string;
  nameEn: string;
  color: string;
  descriptionAr: string;
  descriptionEn: string;
}

export const SPECIES_FAMILIES: SpeciesFamilyMeta[] = [
  {
    id: 'human',
    nameAr: 'البشر والمماليك',
    nameEn: 'Humans & Militias',
    color: '#E6B85C',
    descriptionAr: 'فرسان، سحرة معركة، مرتزقة نقابات، قتلة مأجورون، وعصابات طرق المماليك.',
    descriptionEn: 'Knights, battle mages, guild mercenaries, assassins, and highwaymen across human realms.',
  },
  {
    id: 'elf',
    nameAr: 'شعب الإلف',
    nameEn: 'Elvenkin',
    color: '#10B981',
    descriptionAr: 'حراس الغابات المقدسة، رماة القمر الفضي، وحكماء الشجرة الأم في غابة الإلف.',
    descriptionEn: 'Sacred forest wardens, silver-moon archers, and elder sages of the Elven canopy.',
  },
  {
    id: 'fairy',
    nameAr: 'الجنيات والأرواح المجنحة',
    nameEn: 'Fae & Sylphs',
    color: '#F472B6',
    descriptionAr: 'أرواح الضياء، الدرياد، جنيات السراب، وحارسات مملكة الجنيات الساحرة.',
    descriptionEn: 'Lumina pixies, dryads, mirage nymphs, and royal sylph guardians of Tir-na-Nog.',
  },
  {
    id: 'demon',
    nameAr: 'الشياطين وأسياد الهاوية',
    nameEn: 'Demonic & Abyssal',
    color: '#EF4444',
    descriptionAr: 'شياطين الرماد، فرسان الجحيم، كهنة الفوضى، وأسياد الشقوق الأثيرية.',
    descriptionEn: 'Ash imps, hellfire knights, void cultists, and rift archfiends.',
  },
  {
    id: 'beast',
    nameAr: 'الوحوش والضواري البرية',
    nameEn: 'Wild Beasts & Dire Packs',
    color: '#F59E0B',
    descriptionAr: 'ذئاب الصقيع، أسود الرعد، فهود الظلال، ووحوش البراري والعقارب العملاقة.',
    descriptionEn: 'Dire frost wolves, thunder lions, shadow panthers, and giant desert predators.',
  },
  {
    id: 'dragon',
    nameAr: 'التنانين والزواحف العظمى',
    nameEn: 'Draconic & Wyrms',
    color: '#FB923C',
    descriptionAr: 'تنانين البركان، أفاعي الجليد المجنحة، الويفيرن، وسلالات التنانين القديمة.',
    descriptionEn: 'Volcanic drakes, glacier wyrms, sky wyverns, and ancient elder dragons.',
  },
  {
    id: 'elemental',
    nameAr: 'أرواح العناصر والطاقة',
    nameEn: 'Elemental Spirits',
    color: '#38BDF8',
    descriptionAr: 'عمالقة البلور والصهارة، جن العواصف، وأرواح الأثير الخام في الأعماق.',
    descriptionEn: 'Crystal sentinels, magma cores, storm djinn, and raw ether spirits.',
  },
  {
    id: 'undead',
    nameAr: 'الأموات الأحياء والملعونون',
    nameEn: 'Undead Legions',
    color: '#A855F7',
    descriptionAr: 'فرسان الأشباح، حراس الفراعنة، حاصدو الأرواح، وملوك السراديب المنسية.',
    descriptionEn: 'Wraith knights, pharaoh sentinels, bone reapers, and crypt lords.',
  },
  {
    id: 'construct',
    nameAr: 'العمالقة والآلات الرونية',
    nameEn: 'Titans & Constructs',
    color: '#94A3B8',
    descriptionAr: 'حراس السبج، آلات الميثريل الرونية، وتماثيل الحصون العتيقة.',
    descriptionEn: 'Obsidian golems, mithril automata, siege titans, and ancient wardens.',
  },
  {
    id: 'mythic_sea',
    nameAr: 'كائنات البحار والأساطير',
    nameEn: 'Sea & Mythic Beasts',
    color: '#0EA5E9',
    descriptionAr: 'ثعابين المحيط، حراشف البحر المغلق، عرائس العاصفة، وعنقاء الأثير الأسطورية.',
    descriptionEn: 'Tidal serpents, enclosed-sea krakens, storm sirens, and mythic phoenixes.',
  },
];

interface CladeTemplate {
  nameAr: string;
  nameEn: string;
  archetype: MonsterArchetype;
  element: MatrixElementId;
  biomes: string[];
  bodyColor: string;
  accentColor: string;
  dropAr: string;
  dropEn: string;
}

interface RankTierMeta {
  rank: SpeciesRankGrade;
  prefixAr: string;
  prefixEn: string;
  titleAr: string;
  titleEn: string;
  hpMult: number;
  dmgMult: number;
  scaleMult: number;
}

const RANK_TIERS: RankTierMeta[] = [
  { rank: 'F', prefixAr: 'صغير', prefixEn: 'Lesser', titleAr: 'رتبة F · طليعة برية', titleEn: 'Rank F · Wild Fledgling', hpMult: 0.72, dmgMult: 0.76, scaleMult: 0.86 },
  { rank: 'E', prefixAr: 'شاب', prefixEn: 'Young', titleAr: 'رتبة E · مفترس شائع', titleEn: 'Rank E · Common Stalker', hpMult: 0.88, dmgMult: 0.88, scaleMult: 0.94 },
  { rank: 'D', prefixAr: 'متمرس', prefixEn: 'Feral', titleAr: 'رتبة D · قناص إقليمي', titleEn: 'Rank D · Regional Prowler', hpMult: 1.02, dmgMult: 1.0, scaleMult: 1.0 },
  { rank: 'C', prefixAr: 'مدرع', prefixEn: 'Armored', titleAr: 'رتبة C · محارب مخضرم', titleEn: 'Rank C · Veteran Hunter', hpMult: 1.24, dmgMult: 1.12, scaleMult: 1.06 },
  { rank: 'B', prefixAr: 'نخبة', prefixEn: 'Elite', titleAr: 'رتبة B · نخبة القطيع', titleEn: 'Rank B · Pack Elite', hpMult: 1.48, dmgMult: 1.26, scaleMult: 1.12 },
  { rank: 'A', prefixAr: 'قائد', prefixEn: 'Vanguard', titleAr: 'رتبة A · تهديد مملكة', titleEn: 'Rank A · Kingdom Threat', hpMult: 1.78, dmgMult: 1.4, scaleMult: 1.18 },
  { rank: 'S', prefixAr: 'سامٍ', prefixEn: 'High', titleAr: 'رتبة S · كارثة متنقلة', titleEn: 'Rank S · Calamity Class', hpMult: 2.15, dmgMult: 1.56, scaleMult: 1.25 },
  { rank: 'SS', prefixAr: 'أصلي', prefixEn: 'Elder', titleAr: 'رتبة SS · سيد قديم', titleEn: 'Rank SS · Ancient Sovereign', hpMult: 2.55, dmgMult: 1.74, scaleMult: 1.32 },
  { rank: 'S', prefixAr: 'عاصف', prefixEn: 'Apex', titleAr: 'رتبة S · مفترس قمة', titleEn: 'Rank S · Apex Predator', hpMult: 2.25, dmgMult: 1.62, scaleMult: 1.27 },
  { rank: 'SSS', prefixAr: 'أسطوري', prefixEn: 'Mythic', titleAr: 'رتبة SSS · أسطورة القارة', titleEn: 'Rank SSS · Continental Myth', hpMult: 3.1, dmgMult: 1.95, scaleMult: 1.4 },
];

const FAMILY_CLADES: Record<SpeciesFamilyId, CladeTemplate[]> = {
  human: [
    { nameAr: 'قاطع طريق السهول', nameEn: 'Plains Brigand', archetype: 'ash_stalker', element: 'earth', biomes: ['whispering_meadow', 'haven_village', 'solis_plains'], bodyColor: '#78716C', accentColor: '#F59E0B', dropAr: 'خنجر حديدي وعملة ذهبية', dropEn: 'Iron Dagger & Coin Pouch' },
    { nameAr: 'فارس التاج المنشق', nameEn: 'Renegade Crown Knight', archetype: 'wraith_knight', element: 'metal', biomes: ['empire_etheria', 'solis_plains', 'dragon_ridge'], bodyColor: '#475569', accentColor: '#E6B85C', dropAr: 'شعار فارس مكسور ومعدن', dropEn: 'Broken Crest & Steel Ingot' },
    { nameAr: 'ساحر المعركة المارق', nameEn: 'Rogue Battlemage', archetype: 'abyssal_mage', element: 'fire', biomes: ['arcane_observatory', 'orient_steppe'], bodyColor: '#1E3A8A', accentColor: '#38BDF8', dropAr: 'لفافة مانا وغبار نجمي', dropEn: 'Mana Scroll & Star Dust' },
    { nameAr: 'قاتل الظل الملكي', nameEn: 'Shadow Guild Assassin', archetype: 'shadow_reaper', element: 'darkness', biomes: ['forgotten_ruins', 'orient_steppe'], bodyColor: '#1F2937', accentColor: '#EC4899', dropAr: 'نصل مسموم وعباءة ليل', dropEn: 'Venom Blade & Night Cloak' },
    { nameAr: 'حارس قافلة الشرق', nameEn: 'Orient Caravan Ronin', archetype: 'wraith_knight', element: 'wind', biomes: ['orient_steppe', 'silver_river'], bodyColor: '#9A3412', accentColor: '#FBBF24', dropAr: 'سيف شرقي وخام فضة', dropEn: 'Eastern Sabre & Silver Ore' },
    { nameAr: 'رامي جبال الشمال', nameEn: 'Frostcrown Outrider', archetype: 'frost_wolf', element: 'ice', biomes: ['frost_peaks', 'kingdom_frostcrown'], bodyColor: '#334155', accentColor: '#7DD3FC', dropAr: 'فرو ذئب وسهم صقيعي', dropEn: 'Wolf Pelt & Frost Arrow' },
    { nameAr: 'مرتزق الرمح الذهبي', nameEn: 'Gilded Spear Mercenary', archetype: 'mummy_sentinel', element: 'light', biomes: ['solis_plains', 'silver_river'], bodyColor: '#B45309', accentColor: '#FDE047', dropAr: 'رأس رمح مذهب وشارة', dropEn: 'Gilded Spearhead & Seal' },
    { nameAr: 'كاهن الشعلة القرمزية', nameEn: 'Crimson Flame Zealot', archetype: 'abyssal_mage', element: 'fire', biomes: ['dragon_ridge', 'volcano_slopes'], bodyColor: '#7F1D1D', accentColor: '#FB923C', dropAr: 'جمرة نقية ورماد سحري', dropEn: 'Pure Ember & Arcane Ash' },
    { nameAr: 'صياد جوائز الحدود', nameEn: 'Frontier Bounty Hunter', archetype: 'ash_stalker', element: 'lightning', biomes: ['whispering_meadow', 'forgotten_ruins'], bodyColor: '#3F3F46', accentColor: '#38BDF8', dropAr: 'عقد صيد وأداة صقل', dropEn: 'Bounty Writ & Whetstone' },
    { nameAr: 'قائد الفيلق الإمبراطوري', nameEn: 'Imperial Legion Champion', archetype: 'wraith_knight', element: 'light', biomes: ['empire_etheria', 'haven_village'], bodyColor: '#991B1B', accentColor: '#E6B85C', dropAr: 'درع إمبراطوري وختم مجد', dropEn: 'Imperial Plate & Valor Seal' },
  ],
  elf: [
    { nameAr: 'رامي الغسق الفضي', nameEn: 'Silverleaf Ranger', archetype: 'storm_harpy', element: 'wind', biomes: ['elf_sanctuary', 'emerald_forest'], bodyColor: '#065F46', accentColor: '#34D399', dropAr: 'ريشة ريح وقوس خشبي', dropEn: 'Wind Feather & Yew Bow' },
    { nameAr: 'حارس الشجرة الأم', nameEn: 'Mother-Tree Warden', archetype: 'forest_treant', element: 'wood', biomes: ['elf_sanctuary', 'emerald_forest'], bodyColor: '#14532D', accentColor: '#10B981', dropAr: 'نسغ خالد ولحاء زمردي', dropEn: 'Eternal Sap & Emerald Bark' },
    { nameAr: 'نصل القمر الخفي', nameEn: 'Moonblade Stalker', archetype: 'shadow_reaper', element: 'space', biomes: ['elf_sanctuary', 'arcane_observatory'], bodyColor: '#1E293B', accentColor: '#A7F3D0', dropAr: 'شظية قمر وعباءة خضراء', dropEn: 'Moon Shard & Verdant Cloak' },
    { nameAr: 'عراف غابة الزمرد', nameEn: 'Emerald Grove Oracle', archetype: 'abyssal_mage', element: 'light', biomes: ['emerald_forest', 'elf_sanctuary'], bodyColor: '#047857', accentColor: '#FDE68A', dropAr: 'بذرة نور وعشبة قمر', dropEn: 'Light Seed & Moon Herb' },
    { nameAr: 'فارس الندى السامق', nameEn: 'Highborn Dew Knight', archetype: 'wraith_knight', element: 'water', biomes: ['elf_sanctuary', 'silver_river'], bodyColor: '#0F766E', accentColor: '#38BDF8', dropAr: 'نصل مائي وبلورة ندى', dropEn: 'Tidal Blade & Dew Crystal' },
    { nameAr: 'مروض عنقاء الأوراق', nameEn: 'Canopy Falconer', archetype: 'storm_harpy', element: 'wind', biomes: ['elf_sanctuary', 'emerald_forest'], bodyColor: '#166534', accentColor: '#FBBF24', dropAr: 'جرس ريح وأعشاب', dropEn: 'Wind Chime & Forest Herbs' },
    { nameAr: 'ناسك الجذور المنسية', nameEn: 'Ancient Root Hermit', archetype: 'forest_treant', element: 'earth', biomes: ['emerald_forest', 'forgotten_ruins'], bodyColor: '#365314', accentColor: '#84CC16', dropAr: 'جذر متحجر وترياق', dropEn: 'Fossil Root & Elixir' },
    { nameAr: 'ساحر نجوم سيلفانور', nameEn: 'Sylvanor Star-Weaver', archetype: 'abyssal_mage', element: 'time', biomes: ['elf_sanctuary', 'arcane_observatory'], bodyColor: '#115E59', accentColor: '#C084FC', dropAr: 'نسيج زمني وبلورة', dropEn: 'Time Weave & Ether Gem' },
    { nameAr: 'ظل إلف الليل', nameEn: 'Night-Elf Duskblade', archetype: 'shadow_reaper', element: 'darkness', biomes: ['elf_sanctuary', 'forgotten_ruins'], bodyColor: '#312E81', accentColor: '#34D399', dropAr: 'سم الظلال وخام داكن', dropEn: 'Dusk Venom & Dark Ore' },
    { nameAr: 'بطل التاج النباتي', nameEn: 'Verdant Crown Sovereign', archetype: 'wraith_knight', element: 'wood', biomes: ['elf_sanctuary'], bodyColor: '#064E3B', accentColor: '#FDE047', dropAr: 'تاج الأثير الأخضر', dropEn: 'Crown of Living Ether' },
  ],
  fairy: [
    { nameAr: 'جنية الشرر المضيء', nameEn: 'Lumina Pixie', archetype: 'storm_harpy', element: 'light', biomes: ['fairy_glade', 'whispering_meadow'], bodyColor: '#9D174D', accentColor: '#F472B6', dropAr: 'غبار جنيات مضيء', dropEn: 'Luminous Fairy Dust' },
    { nameAr: 'روح البتلات الوردية', nameEn: 'Rose-Petal Sylph', archetype: 'abyssal_mage', element: 'wind', biomes: ['fairy_glade', 'emerald_forest'], bodyColor: '#BE185D', accentColor: '#FBCFE8', dropAr: 'بتلة مسحورة وزهرة', dropEn: 'Enchanted Petal & Bloom' },
    { nameAr: 'درياد الينابيع الصافية', nameEn: 'Springwater Dryad', archetype: 'forest_treant', element: 'water', biomes: ['fairy_glade', 'crystal_lake'], bodyColor: '#0F766E', accentColor: '#67E8F9', dropAr: 'ندى أثيري وعشبة شفاء', dropEn: 'Ether Dew & Healing Herb' },
    { nameAr: 'مخادعة السراب الفضي', nameEn: 'Mirage Nymph', archetype: 'frost_specter', element: 'space', biomes: ['fairy_glade', 'arcane_observatory'], bodyColor: '#7E22CE', accentColor: '#E879F9', dropAr: 'بلورة وهم وسراب', dropEn: 'Mirage Prism Shard' },
    { nameAr: 'حارسة الملكة تيرنانوغ', nameEn: 'Tir-na-Nog Royal Fae', archetype: 'wraith_knight', element: 'light', biomes: ['fairy_glade'], bodyColor: '#86198F', accentColor: '#FDE047', dropAr: 'جناح بلوري وشارة نور', dropEn: 'Crystal Wing & Light Seal' },
    { nameAr: 'شعلة الفراشة الأثيرية', nameEn: 'Ether-Moth Sprite', archetype: 'ember_imp', element: 'fire', biomes: ['fairy_glade', 'whispering_meadow'], bodyColor: '#A21CAF', accentColor: '#FB923C', dropAr: 'رماد أرجواني دافئ', dropEn: 'Warm Violet Ember' },
    { nameAr: 'عازفة صدى الغيوم', nameEn: 'Cloud-Echo Banshee', archetype: 'frost_specter', element: 'wind', biomes: ['fairy_glade', 'frost_peaks'], bodyColor: '#6D28D9', accentColor: '#A5F3FC', dropAr: 'نغمة ريح متجمدة', dropEn: 'Frozen Wind Chime' },
    { nameAr: 'راقصة القمر البنفسجي', nameEn: 'Violet Moon Dancer', archetype: 'shadow_reaper', element: 'darkness', biomes: ['fairy_glade', 'forgotten_ruins'], bodyColor: '#4C1D95', accentColor: '#F472B6', dropAr: 'حرير القمر وبلورة', dropEn: 'Moon Silk & Gem' },
    { nameAr: 'نسمة الفجر البلورية', nameEn: 'Dawnlight Cherub', archetype: 'storm_harpy', element: 'time', biomes: ['fairy_glade', 'arcane_observatory'], bodyColor: '#DB2777', accentColor: '#FEF08A', dropAr: 'شظية فجر مقدسة', dropEn: 'Sacred Dawn Shard' },
    { nameAr: 'إمبراطورة الغصن المسحور', nameEn: 'Archfey Sovereign', archetype: 'abyssal_mage', element: 'wood', biomes: ['fairy_glade'], bodyColor: '#701A75', accentColor: '#34D399', dropAr: 'قلب الغابة السحرية', dropEn: 'Heart of the Fae Wild' },
  ],
  demon: [
    { nameAr: 'عفريت الجمر الصغير', nameEn: 'Cinder Imp', archetype: 'ember_imp', element: 'fire', biomes: ['dragon_ridge', 'volcano_slopes'], bodyColor: '#991B1B', accentColor: '#FB923C', dropAr: 'قرن جمر وكبريت', dropEn: 'Cinder Horn & Brimstone' },
    { nameAr: 'فارس الرماد الملعون', nameEn: 'Hellfire Dreadknight', archetype: 'wraith_knight', element: 'fire', biomes: ['volcano_slopes', 'forgotten_ruins'], bodyColor: '#450A0A', accentColor: '#EF4444', dropAr: 'فولاذ جحيمي وجمجمة', dropEn: 'Hellsteel & Dread Seal' },
    { nameAr: 'كاهن الشق المظلم', nameEn: 'Abyss Rift Warlock', archetype: 'abyssal_mage', element: 'darkness', biomes: ['forgotten_ruins', 'arcane_observatory'], bodyColor: '#311042', accentColor: '#C084FC', dropAr: 'نواة هاوية ولفافة', dropEn: 'Abyss Core & Forbidden Scroll' },
    { nameAr: 'شيطانة الوهم القرمزي', nameEn: 'Crimson Illusion Fiend', archetype: 'shadow_reaper', element: 'space', biomes: ['orient_steppe', 'forgotten_ruins'], bodyColor: '#881337', accentColor: '#FB7185', dropAr: 'مرآة ظل وعقيق أحمر', dropEn: 'Shadow Mirror & Ruby' },
    { nameAr: 'سفاح المخلب الأسود', nameEn: 'Blackclaw Ravager', archetype: 'ash_stalker', element: 'darkness', biomes: ['dragon_ridge', 'volcano_slopes'], bodyColor: '#18181B', accentColor: '#DC2626', dropAr: 'مخلب شيطاني حاد', dropEn: 'Obsidian Demon Claw' },
    { nameAr: 'شيطان السموم الخبيث', nameEn: 'Blight Venom Fiend', archetype: 'venom_crawler', element: 'wood', biomes: ['emerald_forest', 'forgotten_ruins'], bodyColor: '#3F6212', accentColor: '#A3E635', dropAr: 'غدة سموم أثيرية', dropEn: 'Abyssal Venom Gland' },
    { nameAr: 'مطرقة الجحيم البركانية', nameEn: 'Infernal Siege Demon', archetype: 'obsidian_golem', element: 'fire', biomes: ['volcano_slopes', 'dragon_ridge'], bodyColor: '#292524', accentColor: '#EA580C', dropAr: 'حجر لافا مصهور', dropEn: 'Molten Lava Core' },
    { nameAr: 'لورد الصدع الفضائي', nameEn: 'Void-Rift Archfiend', archetype: 'dungeon_overlord', element: 'space', biomes: ['forgotten_ruins', 'volcano_slopes'], bodyColor: '#1E1B4B', accentColor: '#A855F7', dropAr: 'جوهرة صدع أسطورية', dropEn: 'Mythic Rift Jewel' },
    { nameAr: 'جندي جحيم الصقيع', nameEn: 'Rime-Hell Tormentor', archetype: 'frost_specter', element: 'ice', biomes: ['frost_peaks'], bodyColor: '#1E3A8A', accentColor: '#F43F5E', dropAr: 'جليد محترق غريب', dropEn: 'Black-Flame Rime Shard' },
    { nameAr: 'دوق الشياطين السبعة', nameEn: 'Demon Duke of Caldera', archetype: 'magma_boss', element: 'fire', biomes: ['volcano_slopes'], bodyColor: '#7C2D12', accentColor: '#FDE047', dropAr: 'تاج اللورد الجحيمي', dropEn: 'Archfiend Crown Core' },
  ],
  beast: [
    { nameAr: 'ذئب السهول الضاري', nameEn: 'Dire Plains Wolf', archetype: 'ash_stalker', element: 'wind', biomes: ['whispering_meadow', 'solis_plains'], bodyColor: '#57534E', accentColor: '#FBBF24', dropAr: 'ناب ذئب وفرو متين', dropEn: 'Wolf Fang & Tough Hide' },
    { nameAr: 'ذئب الصقيع الأبيض', nameEn: 'Glacier Direwolf', archetype: 'frost_wolf', element: 'ice', biomes: ['frost_peaks', 'kingdom_frostcrown'], bodyColor: '#CBD5E1', accentColor: '#38BDF8', dropAr: 'فرو صقيعي ومخلب', dropEn: 'Frost Pelt & Ice Claw' },
    { nameAr: 'عقرب الرمال الذهبية', nameEn: 'Dune Emperor Scorpion', archetype: 'sand_scorpion', element: 'earth', biomes: ['orient_steppe', 'dragon_ridge'], bodyColor: '#B45309', accentColor: '#FDE047', dropAr: 'ذيل عقرب سام ودرع', dropEn: 'Venom Stinger & Carapace' },
    { nameAr: 'عنكبوت الكهوف السام', nameEn: 'Crypt Venom Crawler', archetype: 'venom_crawler', element: 'wood', biomes: ['emerald_forest', 'forgotten_ruins'], bodyColor: '#1E293B', accentColor: '#22C55E', dropAr: 'حرير قوي وكيس سم', dropEn: 'Tough Silk & Toxin Sac' },
    { nameAr: 'هلام المستنقع الآكل', nameEn: 'Mire Acid Slime', archetype: 'mire_slime', element: 'water', biomes: ['silver_river', 'crystal_lake'], bodyColor: '#047857', accentColor: '#34D399', dropAr: 'هلام نقي وجوهر مائي', dropEn: 'Pure Gel & Aqua Essence' },
    { nameAr: 'هاربي عاصفة السماء', nameEn: 'Tempest Sky Harpy', archetype: 'storm_harpy', element: 'lightning', biomes: ['frost_peaks', 'solis_plains'], bodyColor: '#4338CA', accentColor: '#38BDF8', dropAr: 'ريش صاعقة ومخلب', dropEn: 'Storm Feather & Talon' },
    { nameAr: 'نمر الظلال الخاطف', nameEn: 'Umbral Prowler Panther', archetype: 'ash_stalker', element: 'darkness', biomes: ['emerald_forest', 'elf_sanctuary'], bodyColor: '#18181B', accentColor: '#A855F7', dropAr: 'جلد أسود وعين ليلية', dropEn: 'Shadow Hide & Night Eye' },
    { nameAr: 'خنزير خشب الحديد', nameEn: 'Ironwood Tusker Boar', archetype: 'obsidian_golem', element: 'earth', biomes: ['emerald_forest', 'dragon_ridge'], bodyColor: '#44403C', accentColor: '#EA580C', dropAr: 'ناب عاجي ولحم صلب', dropEn: 'Iron Tusk & Prime Hide' },
    { nameAr: 'أسد الرعد المذهّب', nameEn: 'Thunder-Mane Lion', archetype: 'frost_wolf', element: 'lightning', biomes: ['solis_plains', 'orient_steppe'], bodyColor: '#D97706', accentColor: '#FEF08A', dropAr: 'بدة رعدية وناب مذهب', dropEn: 'Thunder Mane & Gold Fang' },
    { nameAr: 'بيهموث البراري العتيق', nameEn: 'Primal Wilds Behemoth', archetype: 'void_colossus', element: 'earth', biomes: ['dragon_ridge', 'orient_steppe'], bodyColor: '#3F3F46', accentColor: '#F97316', dropAr: 'قلب الوحش البدائي', dropEn: 'Primal Behemoth Heart' },
  ],
  dragon: [
    { nameAr: 'ويفيرن الجبل الصغير', nameEn: 'Crag Sky-Wyvern', archetype: 'storm_harpy', element: 'wind', biomes: ['dragon_ridge', 'frost_peaks'], bodyColor: '#64748B', accentColor: '#F59E0B', dropAr: 'جناح ويفرن وحراشف', dropEn: 'Wyvern Wing & Scales' },
    { nameAr: 'دريك اللهب القرمزي', nameEn: 'Crimson Ignis Drake', archetype: 'crimson_drake', element: 'fire', biomes: ['dragon_ridge', 'volcano_slopes'], bodyColor: '#991B1B', accentColor: '#F97316', dropAr: 'حراشف تنين وناب ناري', dropEn: 'Drake Scale & Fire Fang' },
    { nameAr: 'ثعبان الصقيع المجنح', nameEn: 'Glacier Frost-Wyrm', archetype: 'glacier_wyrm_boss', element: 'ice', biomes: ['frost_peaks', 'kingdom_frostcrown'], bodyColor: '#0284C7', accentColor: '#E0F2FE', dropAr: 'قرن جليدي وبلورة تنين', dropEn: 'Glacier Horn & Dragon Gem' },
    { nameAr: 'تنين الرمال الذهبي', nameEn: 'Sunstone Sand-Drake', archetype: 'crimson_drake', element: 'earth', biomes: ['orient_steppe', 'solis_plains'], bodyColor: '#B45309', accentColor: '#FDE047', dropAr: 'حراشف شمسية وذهب', dropEn: 'Sun Scale & Gold Dust' },
    { nameAr: 'تنين البرق السماوي', nameEn: 'Stormcrest Sky Dragon', archetype: 'crimson_drake', element: 'lightning', biomes: ['arcane_observatory', 'frost_peaks'], bodyColor: '#1E3A8A', accentColor: '#38BDF8', dropAr: 'نواة صاعقة تنينية', dropEn: 'Dragon Storm Core' },
    { nameAr: 'تنين الزمرد الحارس', nameEn: 'Verdant Canopy Drake', archetype: 'crimson_drake', element: 'wood', biomes: ['emerald_forest', 'elf_sanctuary'], bodyColor: '#065F46', accentColor: '#34D399', dropAr: 'حراشف خضراء ونسغ', dropEn: 'Verdant Scale & Sap' },
    { nameAr: 'تنين الكريستال المضيء', nameEn: 'Prismatic Crystal Wyrm', archetype: 'glacier_wyrm_boss', element: 'light', biomes: ['crystal_lake', 'arcane_observatory'], bodyColor: '#0F766E', accentColor: '#FDE68A', dropAr: 'منشور تنيني نقي', dropEn: 'Prism Dragon Heart' },
    { nameAr: 'تنين الكالديرا المنصهر', nameEn: 'Caldera Magma Wyrm', archetype: 'magma_boss', element: 'fire', biomes: ['volcano_slopes'], bodyColor: '#450A0A', accentColor: '#FB923C', dropAr: 'قلب الكالديرا المشتعل', dropEn: 'Caldera Dragon Core' },
    { nameAr: 'تنين العدم الفضائي', nameEn: 'Abyssal Void Dragon', archetype: 'void_colossus', element: 'space', biomes: ['forgotten_ruins', 'volcano_slopes'], bodyColor: '#1E1B4B', accentColor: '#C084FC', dropAr: 'حراشف الزمكان المظلم', dropEn: 'Void-Dragon Scale' },
    { nameAr: 'إمبراطور التنانين الأول', nameEn: 'Primordial Elder Dragon', archetype: 'crimson_drake', element: 'fire', biomes: ['dragon_ridge', 'volcano_slopes'], bodyColor: '#7F1D1D', accentColor: '#FEF08A', dropAr: 'دم التنين الأسطوري', dropEn: 'Primordial Dragonblood' },
  ],
  elemental: [
    { nameAr: 'شرارة اللهب المتجسدة', nameEn: 'Living Ember Spirit', archetype: 'ember_imp', element: 'fire', biomes: ['volcano_slopes', 'dragon_ridge'], bodyColor: '#EA580C', accentColor: '#FDE047', dropAr: 'جوهر نار خالص', dropEn: 'Pure Fire Essence' },
    { nameAr: 'روح الصقيع الشفافة', nameEn: 'Glacial Wisp Specter', archetype: 'frost_specter', element: 'ice', biomes: ['frost_peaks', 'crystal_lake'], bodyColor: '#38BDF8', accentColor: '#FFFFFF', dropAr: 'بلورة جليد أبدية', dropEn: 'Eternal Ice Crystal' },
    { nameAr: 'عملاق الكريستال السماوي', nameEn: 'Azure Crystal Sentinel', archetype: 'crystal_golem', element: 'water', biomes: ['crystal_lake', 'silver_river'], bodyColor: '#0284C7', accentColor: '#7DD3FC', dropAr: 'بلورة أثير مصقولة', dropEn: 'Refined Ether Crystal' },
    { nameAr: 'جن العاصفة المكهربة', nameEn: 'Tempest Volt Djinn', archetype: 'abyssal_mage', element: 'lightning', biomes: ['arcane_observatory', 'whispering_meadow'], bodyColor: '#4338CA', accentColor: '#38BDF8', dropAr: 'شحنة برق محبوسة', dropEn: 'Bottled Tempest Spark' },
    { nameAr: 'حارس الغبار الذهبي', nameEn: 'Golden Sand Elemental', archetype: 'mummy_sentinel', element: 'earth', biomes: ['orient_steppe', 'solis_plains'], bodyColor: '#D97706', accentColor: '#FEF08A', dropAr: 'رمال الزمن وتبر', dropEn: 'Chrono-Sand & Gold Dust' },
    { nameAr: 'روح الغابة النقية', nameEn: 'Verdant Flora Spirit', archetype: 'forest_treant', element: 'wood', biomes: ['emerald_forest', 'elf_sanctuary'], bodyColor: '#15803D', accentColor: '#86EFAC', dropAr: 'قلب عشبي متوهج', dropEn: 'Glowing Flora Core' },
    { nameAr: 'شبح السديم الساحر', nameEn: 'Astral Nebula Spirit', archetype: 'frost_specter', element: 'space', biomes: ['arcane_observatory', 'fairy_glade'], bodyColor: '#6D28D9', accentColor: '#F472B6', dropAr: 'غبار مجرات أثيري', dropEn: 'Astral Nebula Dust' },
    { nameAr: 'بركان الصهارة الحي', nameEn: 'Living Magma Titan', archetype: 'magma_boss', element: 'fire', biomes: ['volcano_slopes'], bodyColor: '#7C2D12', accentColor: '#F97316', dropAr: 'صهارة حية نقية', dropEn: 'Living Magma Heart' },
    { nameAr: 'ساعة الرمل الزمنية', nameEn: 'Chronos Echo Spirit', archetype: 'crystal_golem', element: 'time', biomes: ['arcane_observatory', 'forgotten_ruins'], bodyColor: '#1E293B', accentColor: '#FDE047', dropAr: 'رمل الزمن الخالد', dropEn: 'Eternal Time Sand' },
    { nameAr: 'جوهر إيثيريا الخالص', nameEn: 'World-Ether Avatar', archetype: 'void_colossus', element: 'light', biomes: ['arcane_observatory', 'crystal_lake'], bodyColor: '#0EA5E9', accentColor: '#FEF08A', dropAr: 'نواة الأثير الأعظم', dropEn: 'Grand Ether Core' },
  ],
  undead: [
    { nameAr: 'جندي العظام الحارس', nameEn: 'Crypt Bone Sentinel', archetype: 'mummy_sentinel', element: 'earth', biomes: ['forgotten_ruins', 'silver_river'], bodyColor: '#A8A29E', accentColor: '#10B981', dropAr: 'عظم عتيق وعملة قديمة', dropEn: 'Ancient Bone & Old Coin' },
    { nameAr: 'فارس الأشباح المنسي', nameEn: 'Forgotten Wraith Knight', archetype: 'wraith_knight', element: 'darkness', biomes: ['forgotten_ruins', 'whispering_meadow'], bodyColor: '#334155', accentColor: '#A855F7', dropAr: 'درع شبحي وسيف', dropEn: 'Spectral Plate & Blade' },
    { nameAr: 'حاصد الأرواح الصامت', nameEn: 'Silent Soul Reaper', archetype: 'shadow_reaper', element: 'darkness', biomes: ['forgotten_ruins', 'arcane_observatory'], bodyColor: '#0F172A', accentColor: '#38BDF8', dropAr: 'منجل روح ورماد', dropEn: 'Soul Scythe & Ash' },
    { nameAr: 'كاهن السراديب الملعون', nameEn: 'Crypt Lich Arcanist', archetype: 'abyssal_mage', element: 'darkness', biomes: ['forgotten_ruins', 'dragon_ridge'], bodyColor: '#3B0764', accentColor: '#22C55E', dropAr: 'مخطوطة ميتة وياقوت', dropEn: 'Necro Tome & Onyx' },
    { nameAr: 'حارس الفرعون الشمسي', nameEn: 'Sun-Tomb Mummy Guard', archetype: 'mummy_sentinel', element: 'light', biomes: ['orient_steppe', 'solis_plains'], bodyColor: '#92400E', accentColor: '#FDE047', dropAr: 'ضمادة مذهبة وجعران', dropEn: 'Gilded Linen & Scarab' },
    { nameAr: 'شبح البرد الأزلي', nameEn: 'Banshee of Frozen Tombs', archetype: 'frost_specter', element: 'ice', biomes: ['frost_peaks', 'forgotten_ruins'], bodyColor: '#1E293B', accentColor: '#7DD3FC', dropAr: 'دمعة صقيع شبحية', dropEn: 'Spectral Frost Tear' },
    { nameAr: 'تنين العظام المنبعث', nameEn: 'Risen Bone Wyvern', archetype: 'crimson_drake', element: 'darkness', biomes: ['forgotten_ruins', 'dragon_ridge'], bodyColor: '#D6D3D1', accentColor: '#A855F7', dropAr: 'ضلع تنين ميت', dropEn: 'Ossified Dragon Rib' },
    { nameAr: 'مارشال الفيلق الميت', nameEn: 'Death-Legion Marshal', archetype: 'dungeon_overlord', element: 'metal', biomes: ['forgotten_ruins', 'empire_etheria'], bodyColor: '#1F2937', accentColor: '#EF4444', dropAr: 'خاتم قائد الموتى', dropEn: 'Death Marshal Ring' },
    { nameAr: 'فرعون الشمس المبعوث', nameEn: 'Risen Sun Sovereign', archetype: 'sun_pharaoh_boss', element: 'light', biomes: ['orient_steppe'], bodyColor: '#78350F', accentColor: '#FDE047', dropAr: 'صولجان الفرعون الذهبي', dropEn: 'Golden Pharaoh Sceptre' },
    { nameAr: 'ملك السراديب الخالد', nameEn: 'Immortal Crypt Overlord', archetype: 'dungeon_overlord', element: 'darkness', biomes: ['forgotten_ruins'], bodyColor: '#090D16', accentColor: '#C084FC', dropAr: 'تاج السرداب الأبدي', dropEn: 'Eternal Crypt Crown' },
  ],
  construct: [
    { nameAr: 'حارس الحجر الروني', nameEn: 'Runestone Sentinel', archetype: 'crystal_golem', element: 'earth', biomes: ['forgotten_ruins', 'silver_river'], bodyColor: '#64748B', accentColor: '#38BDF8', dropAr: 'حجر روني منقوش', dropEn: 'Carved Runestone' },
    { nameAr: 'عملاق السبج الثقيل', nameEn: 'Heavy Obsidian Golem', archetype: 'obsidian_golem', element: 'metal', biomes: ['dragon_ridge', 'volcano_slopes'], bodyColor: '#1C1917', accentColor: '#F97316', dropAr: 'سبج مصهور وحديد', dropEn: 'Molten Obsidian & Iron' },
    { nameAr: 'فارس الميثريل الآلي', nameEn: 'Mithril Automaton', archetype: 'wraith_knight', element: 'metal', biomes: ['silver_river', 'arcane_observatory'], bodyColor: '#94A3B8', accentColor: '#38BDF8', dropAr: 'تروس ميثريل ونواة', dropEn: 'Mithril Gear & Core' },
    { nameAr: 'مدفع الحصار البرونزي', nameEn: 'Bronze Siege Walker', archetype: 'obsidian_golem', element: 'fire', biomes: ['empire_etheria', 'dragon_ridge'], bodyColor: '#92400E', accentColor: '#FB923C', dropAr: 'سبائك برونز ونار', dropEn: 'Bronze Ingot & Fuel' },
    { nameAr: 'تمثال المرصد السماوي', nameEn: 'Observatory Star-Golem', archetype: 'crystal_golem', element: 'space', biomes: ['arcane_observatory'], bodyColor: '#312E81', accentColor: '#FDE047', dropAr: 'عدسة نجمية رونية', dropEn: 'Runic Star Lens' },
    { nameAr: 'حارس الثلج الحديدي', nameEn: 'Frostiron Bastion Mech', archetype: 'obsidian_golem', element: 'ice', biomes: ['frost_peaks', 'kingdom_frostcrown'], bodyColor: '#475569', accentColor: '#7DD3FC', dropAr: 'فولاذ متجمد وترس', dropEn: 'Frostiron Plate & Cog' },
    { nameAr: 'دمية القمر الخشبية', nameEn: 'Moonwood Marionette', archetype: 'forest_treant', element: 'wood', biomes: ['elf_sanctuary', 'fairy_glade'], bodyColor: '#166534', accentColor: '#F472B6', dropAr: 'خشب مسحور وخيط', dropEn: 'Enchanted Wood & Thread' },
    { nameAr: 'درع الحصن المتحرك', nameEn: 'Citadel Aegis Colossus', archetype: 'obsidian_golem', element: 'earth', biomes: ['solis_plains', 'empire_etheria'], bodyColor: '#57534E', accentColor: '#E6B85C', dropAr: 'قلب حجر القلعة', dropEn: 'Citadel Stone Heart' },
    { nameAr: 'آلة الزمن العتيقة', nameEn: 'Clockwork Chronos Titan', archetype: 'void_colossus', element: 'time', biomes: ['arcane_observatory', 'forgotten_ruins'], bodyColor: '#44403C', accentColor: '#FBBF24', dropAr: 'بندول الزمن الأثيري', dropEn: 'Ether Clockwork Pendulum' },
    { nameAr: 'كولوسوس العوالم القديم', nameEn: 'Astral World-Colossus', archetype: 'void_colossus', element: 'metal', biomes: ['dragon_ridge', 'arcane_observatory'], bodyColor: '#1E293B', accentColor: '#38BDF8', dropAr: 'نواة التيتان الأسطوري', dropEn: 'Mythic Titan Reactor' },
  ],
  mythic_sea: [
    { nameAr: 'ثعبان المد الساحلي', nameEn: 'Coastal Tidal Serpent', archetype: 'mire_slime', element: 'water', biomes: ['crystal_lake', 'ocean_coast'], bodyColor: '#0369A1', accentColor: '#38BDF8', dropAr: 'حراشف بحرية ولؤلؤ', dropEn: 'Sea Scale & Pearl' },
    { nameAr: 'عروس العواصف الصارخة', nameEn: 'Storm-Shore Siren', archetype: 'storm_harpy', element: 'lightning', biomes: ['ocean_coast', 'crystal_lake'], bodyColor: '#1D4ED8', accentColor: '#67E8F9', dropAr: 'صوت موجة ومرجان', dropEn: 'Storm Coral & Tear' },
    { nameAr: 'سلطعون المرجان المدرع', nameEn: 'Armored Reef Leviathan', archetype: 'sand_scorpion', element: 'water', biomes: ['ocean_coast', 'crystal_lake'], bodyColor: '#0F766E', accentColor: '#F43F5E', dropAr: 'صدفة مرجانية صلبة', dropEn: 'Armored Coral Shell' },
    { nameAr: 'شبح البحار الغارقة', nameEn: 'Sunken Mariner Wraith', archetype: 'wraith_knight', element: 'water', biomes: ['ocean_coast', 'forgotten_ruins'], bodyColor: '#1E3A8A', accentColor: '#2DD4BF', dropAr: 'بوصلة غارقة وذهب', dropEn: 'Sunken Compass & Gold' },
    { nameAr: 'حبار الهاوية المظلمة', nameEn: 'Abyssal Trench Kraken', archetype: 'venom_crawler', element: 'space', biomes: ['ocean_coast'], bodyColor: '#1E1B4B', accentColor: '#38BDF8', dropAr: 'حبر هاوية وبلورة بحر', dropEn: 'Abyss Ink & Sea Gem' },
    { nameAr: 'وحيد قرن البحيرات', nameEn: 'Crystal-Lake Hydra', archetype: 'crimson_drake', element: 'water', biomes: ['crystal_lake', 'silver_river'], bodyColor: '#0284C7', accentColor: '#A7F3D0', dropAr: 'ناب هيدرا مائي', dropEn: 'Hydra Aqua Fang' },
    { nameAr: 'حوت الأنهار الجليدي', nameEn: 'Arctic Sea-Behemoth', archetype: 'glacier_wyrm_boss', element: 'ice', biomes: ['ocean_coast', 'frost_peaks'], bodyColor: '#075985', accentColor: '#E0F2FE', dropAr: 'عنبر متجمد وعاج بحري', dropEn: 'Frozen Amber & Sea Ivory' },
    { nameAr: 'حارس البحر المغلق', nameEn: 'Enclosed-Sea Leviathan', archetype: 'glacier_wyrm_boss', element: 'water', biomes: ['ocean_coast', 'orient_steppe'], bodyColor: '#0E7490', accentColor: '#FDE047', dropAr: 'لؤلؤة البحر الشرقي', dropEn: 'Pearl of the Enclosed Sea' },
    { nameAr: 'عنقاء الأثير المجنحة', nameEn: 'Celestial Ether Phoenix', archetype: 'crimson_drake', element: 'light', biomes: ['arcane_observatory', 'solis_plains'], bodyColor: '#DC2626', accentColor: '#FEF08A', dropAr: 'ريشة العنقاء الخالدة', dropEn: 'Immortal Phoenix Plume' },
    { nameAr: 'تنين المحيط الأزلي', nameEn: 'Primordial Ocean Sovereign', archetype: 'void_colossus', element: 'water', biomes: ['ocean_coast', 'crystal_lake'], bodyColor: '#0C4A6E', accentColor: '#38BDF8', dropAr: 'تاج المحيط الكبير', dropEn: 'Crown of the Great Ocean' },
  ],
};

function build1000SpeciesCodex(): SpeciesCodexEntry[] {
  const entries: SpeciesCodexEntry[] = [];
  let idx = 1;

  for (const fam of SPECIES_FAMILIES) {
    const clades = FAMILY_CLADES[fam.id];
    for (let c = 0; c < clades.length; c++) {
      const clade = clades[c];
      for (let t = 0; t < RANK_TIERS.length; t++) {
        const tier = RANK_TIERS[t];
        const id = `sp_${String(idx).padStart(4, '0')}`;
        const nameAr = `${clade.nameAr} (${tier.prefixAr})`;
        const nameEn = `${tier.prefixEn} ${clade.nameEn}`;
        entries.push({
          id,
          index: idx,
          family: fam.id,
          rank: tier.rank,
          nameAr,
          nameEn,
          titleAr: `${fam.nameAr} · ${tier.titleAr}`,
          titleEn: `${fam.nameEn} · ${tier.titleEn}`,
          baseArchetype: clade.archetype,
          element: clade.element,
          biomeIds: clade.biomes,
          hpMult: Number(tier.hpMult.toFixed(2)),
          dmgMult: Number(tier.dmgMult.toFixed(2)),
          scaleMult: Number(tier.scaleMult.toFixed(2)),
          bodyColor: clade.bodyColor,
          accentColor: clade.accentColor,
          dropHintAr: clade.dropAr,
          dropHintEn: clade.dropEn,
          loreAr: `${nameAr} ينتمي إلى فصيلة ${fam.nameAr} وينشط في ${clade.biomes.join('، ')} بطاقة عنصر (${clade.element}).`,
          loreEn: `${nameEn} belongs to ${fam.nameEn}, prowling ${clade.biomes.join(', ')} attuned to ${clade.element}.`,
        });
        idx++;
      }
    }
  }

  return entries;
}

export const SPECIES_CODEX_1000: SpeciesCodexEntry[] = build1000SpeciesCodex();

export const SPECIES_BY_ID: Record<string, SpeciesCodexEntry> = Object.fromEntries(
  SPECIES_CODEX_1000.map((s) => [s.id, s])
);

const REALM_BIOME_HINTS: Record<AtlasRealmId, string[]> = {
  empire_etheria: ['empire_etheria', 'haven_village', 'whispering_meadow', 'silver_river'],
  kingdom_solis: ['solis_plains', 'crystal_lake', 'whispering_meadow'],
  kingdom_frostcrown: ['frost_peaks', 'kingdom_frostcrown', 'dragon_ridge'],
  kingdom_orient: ['orient_steppe', 'ocean_coast', 'forgotten_ruins'],
  realm_elf: ['elf_sanctuary', 'emerald_forest'],
  realm_fairy: ['fairy_glade', 'arcane_observatory'],
  wilderness: ['dragon_ridge', 'volcano_slopes', 'forgotten_ruins', 'ocean_coast'],
};

export function pickOverworldSpecies(
  x: number,
  z: number,
  biomeId: string,
  realmId: AtlasRealmId,
  baseArchetype: MonsterArchetype,
  salt = 0
): SpeciesCodexEntry {
  const dist = Math.hypot(x, z);
  // Threat grade scales smoothly with distance from Haven Sanctuary (0,0)
  const targetMaxRankIdx =
    dist < 500
      ? 2
      : dist < 1400
        ? 4
        : dist < 3000
          ? 6
          : dist < 5600
            ? 8
            : 9;
  const targetMinRankIdx = dist < 900 ? 0 : dist < 2600 ? 2 : dist < 5000 ? 4 : 6;
  const allowedRanks = new Set(RANK_TIERS.slice(targetMinRankIdx, targetMaxRankIdx + 1).map((r) => r.rank));

  const realmHints = REALM_BIOME_HINTS[realmId] || [];
  let candidates = SPECIES_CODEX_1000.filter(
    (sp) =>
      allowedRanks.has(sp.rank) &&
      (sp.biomeIds.includes(biomeId) || sp.biomeIds.some((b) => realmHints.includes(b)))
  );

  if (candidates.length === 0) {
    candidates = SPECIES_CODEX_1000.filter((sp) => sp.baseArchetype === baseArchetype);
  }
  if (candidates.length === 0) {
    candidates = SPECIES_CODEX_1000;
  }

  // Prefer matching combat rig archetype when available
  const archMatched = candidates.filter((sp) => sp.baseArchetype === baseArchetype);
  const pool = archMatched.length > 0 ? archMatched : candidates;

  let h = Math.imul(Math.round(x) + 12345, 73856093) ^ Math.imul(Math.round(z) + 54321, 19349663) ^ Math.imul(salt + 17, 83492791);
  h = ((h ^ (h >>> 15)) >>> 0);
  return pool[h % pool.length];
}
