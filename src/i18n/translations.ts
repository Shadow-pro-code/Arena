import type {
  AppLanguage,
  GearSetId,
  GearSlot,
  MaterialFinish,
  SkillElement,
  StatKey,
  WarriorRank,
} from '../types/game';

export const UI_STRINGS: Record<AppLanguage, Record<string, string>> = {
  ar: {
    brandName: 'ميدان الأبطال',
    navHub: 'الإشعارات والعالم',
    navHubShort: 'العالم',
    navForge: 'الأفتار والمرافق',
    navForgeShort: 'الأفتار',
    navStore: 'المتجر الموحد',
    navStoreShort: 'المتجر',
    navRewards: 'المهام والموسوعة',
    navRewardsShort: 'المهام',
    navPvp: 'التنافس والدردشة',
    navPvpShort: 'التنافس',
    quickFight: 'دخول إيثيريا',
    enterWorldNav: 'استكشاف إيثيريا',
    settingsBtn: 'العرض والإعدادات',
    guideBtn: 'دليل اللعب',
    langSwitch: 'EN',
    themeRoyal: 'النظام الملكي',
    themeAbyss: 'الهاوية البنفسجية',
    gold: 'الذهب',
    gems: 'الجواهر',
    guildMarks: 'أوسمة النقابة',
    stones: 'أحجار الصقل',
    level: 'المستوى',
    rank: 'الرتبة',
    powerRating: 'مؤشر القوة',
    recommendedPower: 'القوة الموصى بها',
    readyStatus: 'جاهز للقتال',
    warningLowPower: 'تحدٍ صعب — يُنصح بترقية العتاد',
    activeEvents: 'الفعاليات الجارية الآن',
    chooseMode: 'اختر طور اللعب',
    chooseArena: 'اختر الساحة أو المغارة',
    chooseDungeon: 'اختر المغارة ومستوى الصعوبة',
    endlessUnlocked: 'البقاء اللانهائي مفتوح',
    endlessToggle: 'وضع البقاء اللانهائي (بعد إنهاء الحلبة)',
    arenaCleared: 'مكتملة',
    stars: 'نجوم',
    companionActive: 'المرافق النشط',
    companionDisabled: 'بدون مرافق',
    loadoutQuick: 'قوالب التجهيز السريعة',
    storyPrologue: 'سِفر وقوانين إيثيريا',
    enterOverworld: 'دخول قارة إيثيريا المفتوحة',
    startSelectedCombat: 'دخول إيثيريا الآن',
    storeTitle: 'المتجر الموحد — أسلحة، دروع، مهارات، ومستلزمات',
    storeSubtitle: 'مكان واحد لشراء وترقية كل ما يحتاجه بطلك من أسلحة وعتاد ومهارات وجرعات وصياغة.',
    tabWeapons: 'الأسلحة',
    tabGear: 'الدروع والسامان',
    tabSkills: 'المهارات والرنّات',
    tabConsumables: 'الجرعات والأدوات',
    tabCrafting: 'الصناديق والصياغة',
    forgeTitle: 'مصمم الأفتار، المرافقين، والشبكة النجمية',
    forgeSubtitle: 'خصص أبعاد البطل ومظهر المرافق، وزّع السمات، واربط مهاراتك في الشبكة العملاقة.',
    forgeBody: 'الجسم والأبعاد',
    forgeHead: 'الرأس والوجه',
    forgeArmor: 'الدرع والألوان',
    forgeCompanion: 'المرافق المساعد',
    forgeStats: 'السمات وإعادة التوزيع',
    forgeSkills: 'تجهيز المهارات والشبكة',
    respecStats: 'إعادة توزيع السمات',
    respecNetwork: 'إعادة ضبط شبكة المهارات',
    respecCostLabel: 'التكلفة',
    companionEnable: 'تفعيل المرافق في القتال والمغارات والعالم المفتوح',
    companionRoleStriker: 'مهاجم خاطف',
    companionRoleHealer: 'روح شافية',
    companionRoleGuardian: 'حارس مدرّع',
    displayTab: 'العرض والجرافيك',
    audioTab: 'الصوت واللغة',
    hudTab: 'واجهة القتال',
    keysTab: 'أزرار التحكم',
    mobileTab: 'تخطيط الهاتف',
    aboutTab: 'عن اللعبة',
    resolutionScale: 'دقة التصيير (Resolution Scale)',
    fovLabel: 'زاوية الرؤية (FOV)',
    cameraDistLabel: 'مسافة الكاميرا',
    bloomLabel: 'شدة التوهج (Bloom)',
    particleLabel: 'كثافة الجسيمات',
    fpsLimitLabel: 'حد الإطارات (FPS Cap)',
    shadowsLabel: 'ظلال ثلاثية الأبعاد (Shadows)',
    sfxVolLabel: 'صوت المؤثرات القتالية',
    ambientVolLabel: 'صوت الأجواء المحيطية',
    bestiaryTab: 'موسوعة الوحوش',
    questsTab: 'العقود والمهام',
    chestsTab: 'صناديق الكنز',
    npcTradeTab: 'سوق النقابة والمقايضة',
    dungeonNorm: 'عادي',
    dungeonHeroic: 'بطولي (×1.45)',
    dungeonMythic: 'أسطوري (×2.1)',
  },
  en: {
    brandName: 'Arena of Heroes',
    navHub: 'Command & Alerts',
    navHubShort: 'Alerts',
    navForge: 'Forge & Ally',
    navForgeShort: 'Forge',
    navStore: 'Unified Store',
    navStoreShort: 'Store',
    navRewards: 'Quests & Codex',
    navRewardsShort: 'Quests',
    navPvp: 'PvP & Chat',
    navPvpShort: 'PvP',
    quickFight: 'Enter World',
    enterWorldNav: 'Explore World',
    settingsBtn: 'Display & Settings',
    guideBtn: 'Game Guide',
    langSwitch: 'AR',
    themeRoyal: 'Royal Cyan',
    themeAbyss: 'Crimson Abyss',
    gold: 'Gold',
    gems: 'Gems',
    guildMarks: 'Guild Marks',
    stones: 'Reforge Stones',
    level: 'Level',
    rank: 'Rank',
    powerRating: 'Power Rating',
    recommendedPower: 'Recommended Power',
    readyStatus: 'Combat Ready',
    warningLowPower: 'High Risk — Upgrade Recommended',
    activeEvents: 'Active Live Events',
    chooseMode: 'Select Game Mode',
    chooseArena: 'Select Arena or Dungeon',
    chooseDungeon: 'Select Dungeon & Difficulty',
    endlessUnlocked: 'Endless Survival Unlocked',
    endlessToggle: 'Endless Survival Mode (Unlocked after clear)',
    arenaCleared: 'Cleared',
    stars: 'Stars',
    companionActive: 'Active Companion',
    companionDisabled: 'No Companion',
    loadoutQuick: 'Quick Loadouts',
    storyPrologue: 'Chronicles & Laws',
    enterOverworld: 'Enter Etheria Open World',
    startSelectedCombat: 'Enter Etheria Now',
    storeTitle: 'Unified Store — Weapons, Armor, Skills & Crafting',
    storeSubtitle: 'One central marketplace to unlock and upgrade weapons, armor sets, skills, runes, potions, and crafting.',
    tabWeapons: 'Weapons',
    tabGear: 'Armor & Sets',
    tabSkills: 'Skills & Runes',
    tabConsumables: 'Potions & Tools',
    tabCrafting: 'Chests & Crafting',
    forgeTitle: 'Hero & Companion Forge & Giant Constellation',
    forgeSubtitle: 'Customize hero proportions and companion appearance, allocate stats, and link skills in the giant network.',
    forgeBody: 'Body & Proportions',
    forgeHead: 'Head & Visor',
    forgeArmor: 'Armor & Cape',
    forgeCompanion: 'Helper Companion',
    forgeStats: 'Stats & Respec',
    forgeSkills: 'Decks & Giant Grid',
    respecStats: 'Respec Stats',
    respecNetwork: 'Reset Skill Network',
    respecCostLabel: 'Cost',
    companionEnable: 'Deploy companion in Arenas, Dungeons & Overworld',
    companionRoleStriker: 'Agile Striker',
    companionRoleHealer: 'Healing Spirit',
    companionRoleGuardian: 'Bastion Guardian',
    displayTab: 'Display & Graphics',
    audioTab: 'Audio & Language',
    hudTab: 'Combat HUD',
    keysTab: 'Key Bindings',
    mobileTab: 'Mobile Touch',
    aboutTab: 'About',
    resolutionScale: 'Render Resolution Scale',
    fovLabel: 'Field of View (FOV)',
    cameraDistLabel: 'Camera Distance',
    bloomLabel: 'Bloom Intensity',
    particleLabel: 'Particle Density',
    fpsLimitLabel: 'Target FPS Limit',
    shadowsLabel: '3D Dynamic Shadows',
    sfxVolLabel: 'Combat SFX Volume',
    ambientVolLabel: 'Ambient Atmosphere Volume',
    bestiaryTab: 'Monster Bestiary',
    questsTab: 'Quests & Contracts',
    chestsTab: 'Treasure Chests',
    npcTradeTab: 'Guild Exchange',
    dungeonNorm: 'Normal',
    dungeonHeroic: 'Heroic (×1.45)',
    dungeonMythic: 'Mythic (×2.1)',
  },
};

const ENTITY_EN: Record<string, string> = {
  // Arenas
  obsidian_citadel: 'Obsidian Citadel',
  magma_caldera: 'Magma Caldera',
  glacier_spire: 'Glacier Spire',
  sunstone_dunes: 'Sunstone Dunes',
  celestial_sanctuary: 'Celestial Sanctuary',
  abyssal_colosseum: 'Abyssal Colosseum',
  soul_sanctum_abyss: 'Abyssal Soul Sanctum',
  etheria_overworld: 'Etheria Continent (14,000m Streamed)',
  // Dungeons
  bone_crypt: 'Crypt of Ancient Bones',
  crystal_cavern: 'Collapsed Crystal Cavern',
  abyss_vault: 'Buried Abyss Vault',
  // Modes
  unified_clash: 'Arena Clash (Waves + Boss Finale)',
  monster_raid: 'Arena Trial (5 Waves + Sovereign)',
  dungeon_raid: 'Dungeon Delve (4 Chambers)',
  world_explore: 'Etheria Open World',
  pvp_ranked: 'Ranked Duel 1v1',
  pvp_local: 'Local Versus 1v1',
  pvp_online: 'Online Multiplayer Room',
  // Monsters
  ash_stalker: 'Ash Stalker Wolf',
  ember_imp: 'Ember Imp',
  venom_crawler: 'Venom Crawler',
  frost_specter: 'Frost Specter',
  frost_wolf: 'Glacial Direwolf',
  sand_scorpion: 'Dune Scorpion',
  mummy_sentinel: 'Sunstone Sentinel',
  crystal_golem: 'Crystal Construct',
  abyssal_mage: 'Abyssal Void Mage',
  obsidian_golem: 'Basalt Guardian',
  wraith_knight: 'Wraith Blade',
  shadow_reaper: 'Shadow Reaper',
  magma_boss: 'Armored Magma Lord',
  glacier_wyrm_boss: 'Glacier Wyrm Sovereign',
  sun_pharaoh_boss: 'Sunstone Pharaoh Sovereign',
  dungeon_overlord: 'Crypt Overlord Sovereign',
  void_colossus: 'Mythic Void Colossus',
  forest_treant: 'Ancient Forest Treant',
  mire_slime: 'Toxic Mire Slime',
  storm_harpy: 'Storm Lightning Harpy',
  crimson_drake: 'Crimson Fire Drake',
  // Safe Cities & Buildings
  crystal_harbor: 'Crystal Harbor',
  ironforge_bastion: 'Ironforge Bastion',
  frostwatch_citadel: 'Frostwatch Citadel',
  bld_haven_guild: 'Adventurers Guild Hall',
  bld_haven_smith: 'Bronn Royal Smithy',
  bld_haven_shop: 'Bag & Potion Outfitter',
  bld_haven_inn: 'Haven Hearth Inn',
  bld_haven_arcane: 'Arcane Ether Tower',
  bld_harbor_exchange: 'Harbor Caravan Exchange',
  bld_harbor_inn: 'Crystal Harbor Inn',
  bld_ironforge_smithy: 'Dragonscale Great Forge',
  bld_frostwatch_hall: 'Frostwatch Guild Hall',
  temple_valor: 'Crimson Temple of Valor',
  temple_ether: 'Celestial Temple of Ether',
  temple_wind: 'Temple of Gale & Pathfinders',
  temple_aegis: 'Sanctuary of the Eternal Aegis',
  // Weapons
  vanguard_sword: 'Vanguard Longsword',
  shadow_daggers: 'Twin Shadow Daggers',
  storm_hammer: 'Stormbreaker Hammer',
  dragon_spear: 'Crimson Dragon Spear',
  solar_bow: 'Sunforged Bow',
  void_staff: 'Darkstar Void Staff',
  arcane_tome: 'Eternal Flame Tome',
  crimson_wand: 'Crimson Storm Wand',
  radiant_scepter: 'Radiant Healing Scepter',
  astral_censer: 'Astral Energy Orb',
  bastion_mace: 'Bastion Bulwark Mace',
  aegis_greatshield: 'Aegis Greatshield',
  soul_reaver_scythe: 'Soul Reaver Scythe',
  celestial_halberd: 'Celestial Dawn Halberd',
  chrono_twinblades: 'Chrono Twinblades',
  abyssal_greatsword: 'Abyssal Greatsword',
  astral_grimoire: 'Astral Soul Grimoire',
  eclipse_catalyst: 'Forbidden Eclipse Catalyst',
  phoenix_totem_staff: 'Phoenix Totem Scepter',
  immortal_prism_shield: 'Immortal Prism Shield',
  // Powers
  inferno_nova: 'Inferno Nova',
  thunder_strike: 'Thunder Strike',
  crystal_aegis: 'Crystal Aegis',
  shadow_blink: 'Shadow Blink',
  frost_vortex: 'Frost Vortex',
  titan_overdrive: 'Titan Overdrive',
  meteor_rain: 'Meteor Rain',
  holy_sanctuary: 'Holy Sanctuary',
  iron_fortress: 'Iron Fortress',
  arcane_beam: 'Arcane Beam',
  mind_overclock: 'Mental Time Overclock',
  soul_tempest: 'Soul Tempest',
  dark_eclipse_slash: 'Dark Eclipse Slash',
  chrono_stasis_field: 'Chrono Stasis Field',
  void_singularity: 'Void Singularity',
  golden_seraph_judgment: 'Golden Seraph Judgment',
  living_thorn_dominion: 'Living Thorn Dominion',
  heavenly_blade_barrage: 'Heavenly Blade Barrage',
  crimson_blood_ritual: 'Crimson Blood Ritual',
  phoenix_rebirth_flare: 'Phoenix Rebirth Flare',
  astral_soul_resonance: 'Astral Soul Resonance',
  fusion_plasma_tempest: 'Plasma Tempest (Fusion)',
  fusion_eternal_glacier: 'Eternal Glacier (Fusion)',
  fusion_void_eclipse: 'Void Eclipse (Fusion)',
  fusion_dragon_bastion: 'Dragon Bastion (Fusion)',
  // Gear Sets & Gear
  dragon: 'Fatal Dragon Set',
  bastion: 'Unbreakable Bastion Set',
  arcane: 'Ether & Wind Set',
  wind: 'Swift Zephyr Set',
  ring_vitality: 'Ring of Renewed Vitality',
  amulet_arcane: 'Amulet of Arcane Wisdom',
  ring_crit: 'Hawkeye Crit Ring',
  core_bastion: 'Armored Bastion Core',
  core_dragon: 'Blazing Dragon Scales',
  core_radiant: 'Blessed Ether Mantle',
  boots_wind: 'Swift Gale Boots',
  gauntlet_fury: 'Golden Fist Gauntlets',
  greaves_titan: 'Heavy Titan Greaves',
  // Runes
  standard: 'Balanced Rune',
  expand: 'Expansion Rune',
  siphon: 'Siphon Rune',
  haste: 'Flow Rune',
  // Consumables
  elixir_heal: 'Royal Healing Elixir',
  scroll_energy: 'Mana & Stamina Scroll',
  tonic_fury: 'Battle Fury Elixir',
  stun_bomb: 'Tactical Stun Bomb',
  healing_ward: 'Sacred Healing Ward',
  loot_elixir: 'Fortune & Loot Elixir',
  treasure_compass: 'Treasure & Event Compass',
  scroll_tp_random: 'Unstable Random Teleport Scroll',
  scroll_tp_targeted: 'Imperial Targeted Teleport Scroll',
  soul_elixir: 'Pure Soul Restoration Elixir',
  phoenix_soul_crystal: 'Phoenix Soul Unfreeze Crystal',
  // Crafting Recipes
  craft_sharpening_stone: 'Blade Reforge Stone',
  craft_elixir_heal: 'Royal Healing Elixir (×2)',
  craft_stun_bomb: 'Tactical Stun Bomb (×2)',
  craft_healing_ward: 'Sacred Healing Ward (×2)',
  craft_loot_elixir: 'Fortune & Loot Elixir (×1)',
  craft_soul_elixir: 'Pure Soul Restoration Elixir (×1)',
  // Modifiers
  frenzy: 'Monster Frenzy',
  no_potions: 'No Potions Challenge',
  elite_swarm: 'Elite Swarm',
  glass_cannon: 'Glass Cannon',
  // Active Game Events
  evt_gold_fever: 'Golden Treasure Rush',
  evt_frost_storm: 'Glacier Spire Tempest',
  evt_crypt_invasion: 'Crypt & Abyss Invasion',
  evt_world_titans: 'Awakening of Etheria Titans',
  // World Event Zones
  evt_ether_storm_east: 'Great Ether Storm',
  evt_meteor_rift_south: 'Blazing Meteor Rift',
  evt_blood_altar_west: 'Ancient Blood Altar',
  evt_celestial_convergence: 'Eternal Crystal Convergence',
  // Secret Bosses
  sb_crimson_ignis: 'Crimson Ignis, Volcano Heir',
  sb_abyss_malakor: 'Malakor of the Silent Abyss',
  sb_glacier_valkor: 'Valkor, Frost Eternity Warden',
  sb_obsidian_kranos: 'Kranos, Ancient Nebula Titan',
  // Overworld Regions
  haven_village: 'Haven Village Sanctuary (Safe Zone)',
  whispering_meadow: 'Whispering Meadow',
  emerald_forest: 'Northern Emerald Forest',
  silver_river: 'Silver River Banks & Mines',
  forgotten_ruins: 'Forgotten Empire Ruins',
  crystal_lake: 'Southern Crystal Lake',
  arcane_observatory: 'Arcane Star Observatory',
  dragon_ridge: 'Volcanic Dragon Ridge',
  frost_peaks: 'Eternal Frost Peaks',
  // Waystones
  ws_haven: 'Haven Village Plaza',
  ws_meadow: 'Whispering Meadow',
  ws_forest: 'Heart of Emerald Forest',
  ws_river: 'Silver River Mines',
  ws_ruins: 'Forgotten Ruins',
  ws_lake: 'Crystal Lake',
  ws_observatory: 'Star Observatory',
  ws_dragon: 'Dragon Ridge',
  ws_frost: 'Frost Peaks',
  // NPCs
  npc_orion: 'Sage Orion',
  npc_kael: 'Commander Kael',
  npc_bronn: 'Blacksmith Bronn',
  npc_lyra: 'Alchemist Lyra',
  npc_salim: 'Merchant Salim',
  npc_tariq: 'Delver Tariq',
  npc_elina: 'Trainer Elina',
  npc_zayd: 'Chronicler Zayd',
  // NPC Jobs
  job_herbs: 'Gather Moon Herbs for Alchemy',
  job_ores: 'Mine Orichalcum Ore',
  job_crystals: 'Charge Ether Crystals for Caravan',
  job_monsters: 'Guild Contract: Clear Trade Roads',
  job_explore: 'Chart the Nine Regions of Etheria',
  job_crypt_clear: 'Purge Ancient Dungeon Entrances',
  job_companion_bond: 'Ether Blooms of Companion Bond',
  // Overworld Resource Nodes
  herb: 'Moon Herb',
  ore: 'Silver & Iron Ore',
  crystal: 'Ether Crystal',
  // Portals
  portal_citadel: 'Obsidian Citadel Gate',
  portal_magma: 'Magma Caldera Gate',
  portal_glacier: 'Glacier Spire Gate',
  portal_sunstone: 'Sunstone Temple Gate',
  portal_celestial: 'Celestial Sanctuary Gate',
  portal_abyssal: 'Abyssal Colosseum Gate',
  portal_soul_sanctum: 'Soul Sanctum Abyss Gate',
  // Quests
  q_slay_10: 'Monster Hunter',
  q_combo_8: 'Unstoppable Rhythm',
  q_pvp_win: 'Proof of Worth',
  q_boss_slayer: 'Titan Vanquisher',
  q_forge_avatar: 'Warrior Identity',
  q_upgrade_weapon: 'Honing the Edge',
  q_buy_gear: 'Equipping Armor',
  q_explore_world: 'Etheria Continent Explorer',
  // Map Challenges
  ch_citadel_slayer: 'Citadel Warden Challenge',
  ch_missions_master: 'Open-Map Explorer',
  ch_boss_chain: 'Boss Chain Breaker',
  ch_glacier_rank: 'Celestial Sanctuary Elite',
  ch_world_explorer: 'Conqueror of Etheria Regions',
  ch_soul_sanctum: 'Sovereign of Soul Sanctum',
  // Daily Challenges
  daily_slay_15: 'Daily Monster Harvest',
  daily_crits_12: 'Precision Critical Edge',
  daily_fusions_3: 'Fusion Burst Surge',
  daily_boss_1: 'Slay a Towering Boss',
  daily_chunks_4: 'Survey Etheria Sectors',
  daily_gather_5: 'Continent Resource Gatherer',
  daily_pvp_1: 'Arena Duel Victory',
  daily_slay_25: 'Borderline Purge',
  // Achievements
  ach_first_blood_50: 'Scourge of Etheria Hordes',
  ach_slayer_250: 'Eternal Blade Tempest',
  ach_crit_master: 'Royal Hunter Precision',
  ach_fusion_architect: 'Celestial Fusion Architect',
  ach_boss_hunter: 'Breaker of Overlords',
  ach_secret_boss_first: 'Discoverer of Forbidden Shrines',
  ach_secret_boss_all: 'Master of the Four Seals',
  ach_world_events: 'Guardian of Ether Balance',
  ach_chunk_explorer: 'Cartographer of Unknown Horizons',
  ach_arena_rating: 'Throne of Legendary Champions',
  // Rival Champions
  champ_zaid: 'Zaid the Tempest',
  champ_layla: 'Layla of Shadows',
  champ_khalid: 'Khalid the Thunderbolt',
  champ_sara: 'Sara of the Sun',
  champ_omar: 'Omar the Mythic',
  // Streamed Chunk Biomes & Skill Slots
  haven_sanctuary: 'Haven Village Sanctuary',
  silver_mines: 'Silver Mines Valley',
  abyssal_frontiers: 'Outer Abyssal Frontiers',
  skill_slot_2: 'Slot 2 [R]',
  skill_slot_3: 'Slot 3 [Z]',
  skill_slot_4: 'Slot 4 [X]',
  // Skin/Armor/Glow Swatches
  sand: 'Warm Sand',
  bronze: 'Bronze',
  fair: 'Fair',
  deep: 'Rich Deep',
  obsidian: 'Obsidian Stone',
  steel: 'Tempered Steel',
  frost: 'Pale Frost',
  ember: 'Volcanic Ash',
};

const DESC_EN: Record<string, string> = {
  // Weapons
  vanguard_sword: 'Balanced longsword with wide sweeping arcs built for open-field combat.',
  shadow_daggers: 'Ultra-fast dual blades with high critical strike chance and rapid lunges.',
  storm_hammer: 'Heavy crushing strikes that shatter monster armor and trigger strong knockback waves.',
  dragon_spear: 'Exceptional thrust reach piercing enemy ranks from a safe distance.',
  solar_bow: 'Fires crisp 3D energy arrows with a three-arrow fan volley on heavy attacks.',
  void_staff: 'Launches homing arcane orbs and wide gravity-burst heavy casts.',
  arcane_tome: 'Fires twin arcane meteors from floating pages and detonates a rune ring on heavy cast.',
  crimson_wand: 'Rapid lightning wand shooting chaining bolts that pierce through crowds.',
  radiant_scepter: 'Support scepter healing 6% HP per hit with a radiant healing wave heavy skill.',
  astral_censer: 'Orbiting energy sphere firing guided beams that charge skill energy and grant a shield.',
  bastion_mace: 'Grants +12% permanent damage reduction and crushes enemies with stunning shield slams.',
  aegis_greatshield: 'Grants +18% extra armor and turns parries into devastating radial shockwaves.',
  soul_reaver_scythe: 'Wide-arc abyssal scythe that harvests souls and heals 5% HP on every sweeping strike.',
  celestial_halberd: 'Imperial long-reach halberd combining piercing thrusts with aerial cleaves.',
  chrono_twinblades: 'Hyper-speed ethereal dual blades offering the highest critical strike synergy.',
  abyssal_greatsword: 'Colossal void greatsword shattering armor with heavy shockwaves and knockback.',
  astral_grimoire: 'Celestial grimoire launching twin homing soul bolts and stellar resonance.',
  eclipse_catalyst: 'Forbidden eclipse crystal firing piercing dual-light-and-shadow chain bolts.',
  phoenix_totem_staff: 'Restores 8% HP per hit while stabilizing Spirit & Mana flow.',
  immortal_prism_shield: 'Grants +22% permanent armor and unleashes stunning prism waves.',
  // Powers
  inferno_nova: 'Unleashes a 3D ring of fire knocking back foes with burning damage.',
  thunder_strike: 'Calls 3D lightning bolts onto the 3 nearest foes, briefly stunning them.',
  crystal_aegis: 'Surrounds you with a spinning crystal shield absorbing 65% damage for 5s and restoring HP.',
  shadow_blink: 'Dashes rapidly across the field, slicing all foes along your path.',
  frost_vortex: 'Summons a 3D frost cyclone freezing and slowing nearby enemies for 4 seconds.',
  titan_overdrive: 'Enlarges your hero in a golden aura for 7s with +55% damage and life-on-hit.',
  meteor_rain: 'Calls 4 successive explosive meteors crashing down with fiery shockwaves.',
  holy_sanctuary: 'Heals 34% HP immediately, pushes enemies back, and boosts energy regen and speed.',
  iron_fortress: 'Activates an iron bastion with brief invulnerability and a radial earth shockwave.',
  arcane_beam: 'Fires a concentrated homing volley of void bolts striking targets from afar.',
  mind_overclock: 'Sharpens focus for 4s, slowing enemies & projectiles to 32% while boosting your speed (max 2 uses/wave, 22s CD).',
  soul_tempest: 'Detonates a dark spiritual vortex tearing through surrounding foes with critical shock.',
  dark_eclipse_slash: 'Shadow-infused dash slicing cleanly across the arena floor.',
  chrono_stasis_field: 'Builds a crystalline time dome freezing attackers while restoring your poise.',
  void_singularity: 'Channels focused space beams pulling foes toward a crushing gravity core.',
  golden_seraph_judgment: 'Rains celestial light meteors purifying curses and crushing monsters.',
  living_thorn_dominion: 'Erupts living roots across the arena to bind enemies and siphon vitality.',
  heavenly_blade_barrage: 'Summons dozens of spectral metal blades piercing distant ranks.',
  crimson_blood_ritual: 'Forbidden crimson burst dealing heavy radial damage while stealing vitality.',
  phoenix_rebirth_flare: 'Restores significant HP, cleanses ailments, and ignites phoenix flames.',
  astral_soul_resonance: 'Channels an astral aura recharging Soul, Mana, and Stamina while repelling foes.',
  fusion_plasma_tempest: 'Fuses Inferno Nova & Thunder Strike into a massive plasma blast with chain lightning.',
  fusion_eternal_glacier: 'Heals 42% HP, grants an instant barrier, and freezes enemies solid for 5 seconds.',
  fusion_void_eclipse: 'High-speed dimensional dash firing guided void bolts that amplify critical hits.',
  fusion_dragon_bastion: 'Raises an impenetrable shield while raining 5 crushing dragon meteors.',
  // Gear
  ring_vitality: 'Increases max HP by +55 and accelerates energy & stamina recovery in long battles.',
  amulet_arcane: 'Boosts skill and fusion power scaling by +20% and raises critical strike focus.',
  ring_crit: 'Grants +12% critical strike chance and +7 flat attack damage.',
  core_bastion: 'Adds +8% damage reduction and +45 max HP for enduring boss fights.',
  core_dragon: 'Blends offense and resilience: +60 HP, +8 damage, and +5% armor.',
  core_radiant: 'Balances +6% defense with +15% healing & arcane skill amplification.',
  boots_wind: 'Increases movement speed by +1.1 and critical chance by +6% for nimble kiting.',
  gauntlet_fury: 'Boosts base weapon damage by +11 and raises movement speed by +0.4.',
  greaves_titan: 'Grants +80 max HP and +7% solid armor for legendary arena durability.',
  // Runes
  standard: 'Standard balanced skill behavior with no modifiers.',
  expand: '+25% skill radius · +15% mana cost',
  siphon: 'Restores +12% HP and +10 stamina on hit',
  haste: '-22% mana cost and -25% cast delay',
  // Consumables
  elixir_heal: 'Immediately restores 40% of your max HP during combat.',
  scroll_energy: 'Refills stamina & mana bars to 100% instantly and clears exhaustion.',
  tonic_fury: 'Triggers battle fury aura (+55% damage & speed) for 6.5 seconds.',
  stun_bomb: 'Radial shock blast stunning nearby foes for 2.4s with lightning damage.',
  healing_ward: 'Plants a sacred ground aura lasting 6s that steadily heals you inside its ring.',
  loot_elixir: 'Boosts gold and XP spoils by +35% for the entire current match.',
  treasure_compass: 'Reveals direction to the nearest chest or world event and grants a burst of speed.',
  scroll_tp_random: 'Cheap chaotic scroll: warps you to a random coordinate (450m-2200m), drains 18 Mana, and causes 1.2s spatial stagger.',
  scroll_tp_targeted: 'Masterwork precision scroll: warp cleanly to any discovered city, waystone, or pin with 0 stagger, 0 gate toll, 3s golden shield, and +20% Mana.',
  soul_elixir: 'Restores +1.5 Soul in battle and shaves 6 hours off Soul Freeze recovery when used from storage.',
  phoenix_soul_crystal: 'Mythic crystal that immediately shatters the 27-hour Soul Freeze and restores Soul to 100%.',
  // Crafting
  craft_sharpening_stone: 'Funds one free weapon or armor upgrade without spending gold.',
  craft_elixir_heal: 'Distills continent herbs into two quick-use healing elixirs.',
  craft_stun_bomb: 'Charges lightning crystals with metal ore to forge two stun bombs.',
  craft_healing_ward: 'Blends herbs and crystals into two deployable field healing wards.',
  craft_loot_elixir: 'Rare brew boosting gold and XP rewards across arenas and delves.',
  craft_soul_elixir: 'Distills Ether Crystals and Moon Herbs into a pure Soul restoration elixir.',
  // Modifiers
  frenzy: 'Monsters move & attack +22% faster · +45% extra rewards',
  no_potions: 'Consumable potions disabled in combat · +55% rewards',
  elite_swarm: '+45% monster HP & extra spawns · +65% rewards',
  glass_cannon: 'Everyone deals 1.85× damage (fast duels) · +85% rewards',
  // Arenas & Dungeons
  obsidian_citadel: '96m royal colosseum featuring a central throne dais (+12% DMG), 3 bastion ledges, speed pad, and dual shrines.',
  magma_caldera: '100m volcanic crater with elevated obsidian peaks, magma pools, fury core, and endurance spring (+28% rewards).',
  glacier_spire: '104m glacial plateau featuring 3 elevated terraces, 2 speed-glide ice lakes, and aurora shrine (+18% rewards).',
  sunstone_dunes: '112m desert temple arena with giant stepped ziggurat, healing oasis, sun altar, and golden obelisks (+15% rewards).',
  celestial_sanctuary: '108m marble island above the clouds with Greek pillars, dual wind/healing circles, and +22% bonus spoils.',
  abyssal_colosseum: 'Largest 120m legendary cave arena with crystal ledges, void portals, 3 shrines, and +35% maximum spoils.',
  soul_sanctum_abyss: '112m astral spirit colosseum with 5 floating terraces, Soul & Mana wellspring, 6 elite waves, and +42% bonus spoils.',
  etheria_overworld: '14,000m open-world continent with smart chunk streaming, Haven safe village, 8 peaceful NPCs, 9 regions, and endless treasure.',
  bone_crypt: 'Dark dungeon (Req Lv.2 + 1 Seal) guarded by sand sentinels & wraith blades, ending at the Crypt Overlord.',
  crystal_cavern: 'Ether-saturated crystal caverns (Req Lv.4 + 1 Seal) ruled by crystal constructs and Glacier Wyrm.',
  abyss_vault: 'Etheria’s deadliest underground stronghold (Req Lv.6 + 1 Seal)—test your hero & companion across 4 brutal chambers.',
  forest_treant: 'Bark-armored ancient tree unleashing root slams while resisting lightning.',
  mire_slime: 'Corrosive bouncing ooze inhabiting damp woods and plains; weak to frost.',
  storm_harpy: 'Winged storm terror firing fast lightning bolts, deadly over water.',
  crimson_drake: 'Elite winged fire drake patrolling Dragon Ridge and breathing scorching fireballs.',
  // Quests, Challenges, Dailies, Achievements, Jobs, World Events
  q_slay_10: 'Defeat 10 monsters in Arena Clash or Trials.',
  q_combo_8: 'Reach an 8-hit combo chain inside a single battle.',
  q_pvp_win: 'Win 1 ranked duel or arena clash match.',
  q_boss_slayer: 'Defeat an Arena Boss (Magma Lord or Void Colossus).',
  q_forge_avatar: 'Customize and save your hero appearance in the Forge.',
  q_upgrade_weapon: 'Upgrade any weapon in the Unified Store to Level 2+.',
  q_buy_gear: 'Purchase and equip any armor or relic gear item.',
  q_explore_world: 'Travel across Etheria Overworld and discover 4 regions.',
  ch_citadel_slayer: 'Defeat 25 monsters across combat arenas to prove mastery of Obsidian Citadel.',
  ch_missions_master: 'Complete 3 live field missions inside large combat arenas.',
  ch_boss_chain: 'Slay 2 towering arena bosses.',
  ch_glacier_rank: 'Climb your competitive PvP rating to 1150 points.',
  ch_world_explorer: 'Explore Etheria Continent and discover 6 major regions.',
  ch_soul_sanctum: 'Conquer the Abyssal Soul Sanctum waves and defeat the Void Sovereign.',
  daily_slay_15: 'Defeat 15 monsters in the Open World or Arenas.',
  daily_crits_12: 'Land 12 critical hits in any combat mode.',
  daily_fusions_3: 'Cast 3 fusion skills or ultimate powers.',
  daily_boss_1: 'Defeat 1 arena boss or secret world boss today.',
  daily_chunks_4: 'Explore 4 new streamed continent sectors.',
  daily_gather_5: 'Gather 5 world resources (ore, crystals, or herbs).',
  daily_pvp_1: 'Win 1 PvP match.',
  daily_slay_25: 'Defeat 25 monsters to secure the trade roads.',
  ach_first_blood_50: 'Defeat 50 monsters across arenas and open world.',
  ach_slayer_250: 'Defeat 250 monsters to cement your combat supremacy.',
  ach_crit_master: 'Land 40 critical strikes using weapons and skills.',
  ach_fusion_architect: 'Cast 15 fusion or ultimate skills in battle.',
  ach_boss_hunter: 'Defeat 5 powerful bosses in delves and arenas.',
  ach_secret_boss_first: 'Defeat your first secret boss on the outer rim of Etheria.',
  ach_secret_boss_all: 'Defeat all four secret world bosses across the continent.',
  ach_world_events: 'Complete 3 dynamic world event zones in Etheria.',
  ach_chunk_explorer: 'Discover and stream 20 vast continent sectors.',
  ach_arena_rating: 'Reach 1450 PvP Arena Rating.',
  job_herbs: 'Gather 3 Moon Herbs in Whispering Meadow or Emerald Forest.',
  job_ores: 'Mine 3 Silver or Orichalcum ores near Silver River & Dragon Ridge.',
  job_crystals: 'Collect 3 glowing Ether Crystals from Crystal Lake & Star Observatory.',
  job_monsters: 'Eliminate 6 wild monsters across Etheria regions to protect caravans.',
  job_explore: 'Discover 4 distinct regions across Etheria Continent.',
  job_crypt_clear: 'Defeat 8 ruins & dungeon monsters in eastern Etheria.',
  job_companion_bond: 'Gather 4 ether herbs to empower your companion’s battle aura.',
  evt_ether_storm_east: 'A magical disturbance drawing two waves of ether monsters in the eastern plains.',
  evt_meteor_rift_south: 'Fallen star shards opening a rift guarded by imps and rock golems.',
  evt_blood_altar_west: 'Cursed ruins summoning wraith knights and venom beasts guarding ancient loot.',
  evt_celestial_convergence: 'High-energy leyline convergence offering intense combat for veteran heroes.',
};

const SUBTITLE_EN: Record<string, string> = {
  obsidian_citadel: '96m royal colosseum with elevated throne dais & twin victory arches',
  magma_caldera: '100m stepped obsidian platforms above molten magma pools',
  glacier_spire: '104m crystal plateau under northern lights & mirror frost lakes',
  sunstone_dunes: '112m grand desert courtyard with ziggurat steps & healing oasis',
  celestial_sanctuary: '108m floating marble island above the clouds with rune speed pads',
  abyssal_colosseum: 'Massive 120m legendary cave colosseum among glowing amethyst spires',
  soul_sanctum_abyss: '112m astral spirit arena floating above eternal ether currents',
  etheria_overworld: '100× streamed Isekai world (14,000m): smart chunk loading, 9 regions & waystones',
  bone_crypt: '4-chamber crypt beneath Forgotten Ruins — Req Lv.2 + 1 Dungeon Seal',
  crystal_cavern: 'Shimmering ether cavern — Req Lv.4 + 1 Dungeon Seal',
  abyss_vault: 'Hardest Etheria dungeon — Req Lv.6 + 1 Dungeon Seal',
  evt_gold_fever: '+40% bonus Gold & XP across all Arenas and Dungeons',
  evt_frost_storm: 'Heavy Glacier Wolf & Wyrm spawns with doubled gem rewards',
  evt_crypt_invasion: 'Dungeon delves grant +50% Guild Marks and double skill grid pace',
  evt_world_titans: 'Secret World Bosses and Rift Events are active across open Etheria',
  haven_village: 'Central sanctuary, Adventurers Guild, 8 peaceful NPCs & 6 arena gates',
  whispering_meadow: 'Peaceful grasslands rich in alchemy herbs and prowling ash wolves',
  emerald_forest: 'Dense northern pinewoods with rare herbs and venom crawlers',
  silver_river: 'Mining valley rich in silver and iron ores for blacksmithing',
  forgotten_ruins: 'Ancient imperial temple guarded by wraith blades and basalt golems',
  crystal_lake: 'Pure aurora lake rich in ether crystals and frost specters',
  arcane_observatory: 'Astronomical ruins overflowing with rare purple ether crystals',
  dragon_ridge: 'Western volcanic highlands home to shadow reapers and mythic chests',
  frost_peaks: 'Towering northern snow peaks filled with pure glacial crystals',
};

const CATEGORY_EN: Record<string, string> = {
  vanguard_sword: 'Longsword · Offense',
  shadow_daggers: 'Dual Daggers · Offense',
  storm_hammer: 'Great Hammer · Offense',
  dragon_spear: 'War Spear · Offense',
  solar_bow: 'Longbow · Ranged',
  void_staff: 'Arcane Staff · Magic',
  arcane_tome: 'Spell Tome · Magic',
  crimson_wand: 'Storm Wand · Magic',
  radiant_scepter: 'Blessed Scepter · Support',
  astral_censer: 'Astral Orb · Support',
  bastion_mace: 'Mace & Shield · Defense',
  aegis_greatshield: 'Heavy Greatshield · Defense',
  soul_reaver_scythe: 'Mythic Scythe · Offense',
  celestial_halberd: 'Royal Halberd · Offense',
  chrono_twinblades: 'Chrono Twinblades · Speed',
  abyssal_greatsword: 'Abyss Greatsword · Heavy',
  astral_grimoire: 'Astral Grimoire · Magic',
  eclipse_catalyst: 'Forbidden Catalyst · Magic',
  phoenix_totem_staff: 'Phoenix Scepter · Support',
  immortal_prism_shield: 'Prism Greatshield · Defense',
};

const HEAVY_SKILL_EN: Record<string, string> = {
  vanguard_sword: 'Crescent Cleave',
  shadow_daggers: 'Phantom Flash',
  storm_hammer: 'Quake Slam',
  dragon_spear: 'Dragon Pierce',
  solar_bow: 'Solar Volley',
  void_staff: 'Gravity Nova',
  arcane_tome: 'Rune Tempest',
  crimson_wand: 'Storm Surge',
  radiant_scepter: 'Healing Pulse',
  astral_censer: 'Astral Aura',
  bastion_mace: 'Iron Shield Bash',
  aegis_greatshield: 'Mountain Bulwark',
  soul_reaver_scythe: 'Abyssal Soul Harvest',
  celestial_halberd: 'Imperial Lance Surge',
  chrono_twinblades: 'Chrono Fracture Vortex',
  abyssal_greatsword: 'Dark Throne Cleave',
  astral_grimoire: 'Stellar Constellation Burst',
  eclipse_catalyst: 'Absolute Eclipse Blast',
  phoenix_totem_staff: 'Phoenix Renewal Wave',
  immortal_prism_shield: 'Prism Bastion Shatter',
};

const TAGLINE_EN: Record<string, string> = {
  inferno_nova: 'Radial Flame Blast',
  thunder_strike: 'Chain Lightning Stun',
  crystal_aegis: '65% Shield & Regen',
  shadow_blink: 'Piercing Shadow Dash',
  frost_vortex: 'Area Freeze Cyclone',
  titan_overdrive: 'Giant Form +55% DMG',
  meteor_rain: '4-Meteor Sky Barrage',
  holy_sanctuary: '34% Heal + Energy Surge',
  iron_fortress: 'Bastion Immunity Slam',
  arcane_beam: 'Homing Void Volley',
  mind_overclock: '32% Enemy World Slow-Mo',
  soul_tempest: 'Abyssal Spirit Vortex',
  dark_eclipse_slash: 'Forbidden Shadow Dash',
  chrono_stasis_field: 'Time Stasis & Ward',
  void_singularity: 'Crushing Gravity Beams',
  golden_seraph_judgment: 'Celestial Meteor Barrage',
  living_thorn_dominion: 'Forbidden Roots & Siphon',
  heavenly_blade_barrage: 'Spectral Blade Volley',
  crimson_blood_ritual: 'Crimson Lifesteal Burst',
  phoenix_rebirth_flare: 'Phoenix Heal & Flame',
  astral_soul_resonance: 'Soul & Mana Recharge',
  fusion_plasma_tempest: 'Fusion: Flame + Lightning',
  fusion_eternal_glacier: 'Fusion: Frost + Sanctuary',
  fusion_void_eclipse: 'Fusion: Shadow + Arcane',
  fusion_dragon_bastion: 'Fusion: Meteor + Fortress',
};

const RANK_META_EN: Record<WarriorRank, { label: string; perkDesc: string }> = {
  E: { label: 'Rank E · Novice', perkDesc: 'Standard baseline combat efficiency' },
  D: { label: 'Rank D · Recruit', perkDesc: '+6% DMG & mastery' },
  C: { label: 'Rank C · Duelist', perkDesc: '+12% DMG & +4% reach' },
  B: { label: 'Rank B · Knight', perkDesc: '+18% DMG & armor pierce' },
  A: { label: 'Rank A · Elite', perkDesc: '+25% DMG & lower mana cost' },
  S: { label: 'Rank S · Mythic', perkDesc: '+34% DMG & elemental resonance' },
  SS: { label: 'Rank SS · Sovereign', perkDesc: '+45% supreme dominance' },
};

const ELEMENT_EN: Record<SkillElement, { label: string; statusLabel: string }> = {
  fire: { label: 'Blazing Flame', statusLabel: 'Burn DoT' },
  frost: { label: 'Glacial Frost', statusLabel: 'Freeze & Slow' },
  lightning: { label: 'Sky Lightning', statusLabel: 'Shock & Stun' },
  void: { label: 'Shadow Void', statusLabel: 'Pierce & Crit' },
  light: { label: 'Radiant Light', statusLabel: 'Purify & Heal' },
  earth: { label: 'Tectonic Earth', statusLabel: 'Quake & Armor' },
};

const NODE_EN: Record<string, { title: string; description: string; bonusLabel: string }> = {
  node_core_awakening: { title: 'System Awakening Core', description: 'Origin star of the constellation; grants +5% global skill damage.', bonusLabel: '+5% Skill DMG' },
  node_core_harmony: { title: 'Inner Ether Balance', description: 'Links body and mind energy for +15 Max Mana & +4% Skill DMG.', bonusLabel: '+15 Mana · +4% DMG' },
  node_core_bastion: { title: 'Solid Core Ward', description: 'Expands skill radius by +6% and lowers cooldowns by 4%.', bonusLabel: '+6% Radius · -4% CD' },
  node_fury_1: { title: 'Fury Ember I', description: 'Refines burst impact and melee skills by +8%.', bonusLabel: '+8% Skill DMG' },
  node_fury_edge: { title: 'Blazing Edge', description: 'Increases dash and offensive skill damage by +9%.', bonusLabel: '+9% DMG' },
  node_fury_sweep: { title: 'Flame Sweep Expansion', description: 'Expands skill AoE radius by +10% and damage by +5%.', bonusLabel: '+10% Radius · +5% DMG' },
  node_fury_2: { title: 'Sovereign Wrath II', description: 'Boosts all active skill damage by an extra +12%.', bonusLabel: '+12% Skill DMG' },
  node_fury_breaker: { title: 'Boss Armor Breaker', description: 'Raises skill damage +11% while lowering mana cost 5%.', bonusLabel: '+11% DMG · -5% Mana' },
  node_fury_inferno: { title: 'Central Storm Flame', description: 'Amplifies Fusion power +12% and global skill DMG +8%.', bonusLabel: '+12% Fusion · +8% DMG' },
  node_fury_keystone: { title: 'Blazing Crown (Keystone)', description: 'Fury Pinnacle: +20% total skill DMG and +14% Fusion potency!', bonusLabel: '+20% DMG · +14% Fusion' },
  node_haste_1: { title: 'Chrono Flow I', description: 'Reduces skill cooldowns by 7%.', bonusLabel: '-7% Cooldown' },
  node_haste_reflex: { title: 'Lightning Reflex', description: 'Accelerates skill recovery by 6% and adds +12 Max Mana.', bonusLabel: '-6% CD · +12 Mana' },
  node_haste_mind: { title: 'Mental Overclock', description: 'Empowers chrono techniques with -7% CD and +6% radius.', bonusLabel: '-7% CD · +6% Radius' },
  node_haste_2: { title: 'Thunder Speed II', description: 'Trims an additional 9% off all skill cooldowns.', bonusLabel: '-9% Cooldown' },
  node_haste_echo: { title: 'Kinetic Echo', description: 'Lowers mana cost by 8% with +6% damage.', bonusLabel: '-8% Mana · +6% DMG' },
  node_haste_chrono: { title: 'Hourglass Vortex', description: 'Expands skill radius +10% and trims cooldowns 6%.', bonusLabel: '+10% Radius · -6% CD' },
  node_haste_keystone: { title: 'Grand Chrono Dial (Keystone)', description: 'Chrono Pinnacle: -14% extra cooldown and +12% DMG!', bonusLabel: '-14% CD · +12% DMG' },
  node_ether_1: { title: 'Ether Fountain I', description: 'Increases maximum mana pool by +25.', bonusLabel: '+25 Max Mana' },
  node_ether_flow: { title: 'Crystal Conduct', description: 'Reduces mana costs by 9% and adds +15 Max Mana.', bonusLabel: '-9% Mana · +15 Cap' },
  node_ether_prism: { title: 'Pure Energy Prism', description: 'Expands skill range +10% and increases damage +7%.', bonusLabel: '+10% Radius · +7% DMG' },
  node_ether_2: { title: 'Crystal Efficiency II', description: 'Cuts mana consumption across all skills by 12%.', bonusLabel: '-12% Mana Cost' },
  node_ether_well: { title: 'Eternal Wellspring', description: 'Grants +35 Max Mana and +8% skill damage.', bonusLabel: '+35 Mana · +8% DMG' },
  node_ether_nova: { title: 'Radiant Ether Star', description: 'Expands spell bursts +12% and trims cooldowns 5%.', bonusLabel: '+12% Radius · -5% CD' },
  node_ether_keystone: { title: 'Heart of Ether Ocean (Keystone)', description: 'Ether Pinnacle: +50 Max Mana, -12% cost, +14% DMG!', bonusLabel: '+50 Mana · -12% Cost' },
  node_fusion_1: { title: 'Skill Resonance I', description: 'Expands all skill area radius by +12%.', bonusLabel: '+12% Radius' },
  node_fusion_link: { title: 'Dual Element Link', description: 'Boosts Fusion skills +14% and overall damage +6%.', bonusLabel: '+14% Fusion · +6% DMG' },
  node_fusion_ward: { title: 'Expanded Rune Bastion', description: 'Increases skill radius +12% and grants +20 Max Mana.', bonusLabel: '+12% Radius · +20 Mana' },
  node_fusion_master: { title: 'Advanced Fusion Mastery II', description: 'Boosts Fusion output +18% and overall skill DMG +8%.', bonusLabel: '+18% Fusion Power' },
  node_fusion_cataclysm: { title: 'Quad Harmony Cataclysm', description: 'Expands aura radius +15% and trims cooldowns 7%.', bonusLabel: '+15% Radius · -7% CD' },
  node_fusion_omni: { title: 'Planetary Alignment', description: 'Reduces mana cost 8% and amplifies Fusion DMG +15%.', bonusLabel: '+15% Fusion · -8% Mana' },
  node_fusion_keystone: { title: 'Throne of Creation (Keystone)', description: 'Fusion Pinnacle: +28% Fusion power, +15% DMG, +15% Radius!', bonusLabel: '+28% Fusion · +15% DMG' },
  node_bridge_north: { title: 'Northern Lightning Arch', description: 'Bridges Fury & Chrono: +8% DMG and -5% cooldown.', bonusLabel: '+8% DMG · -5% CD' },
  node_bridge_south: { title: 'Southern Balance Altar', description: 'Bridges Ether & Fusion: +25 Mana and +12% Fusion DMG.', bonusLabel: '+25 Mana · +12% Fusion' },
};

const MONSTER_ROLE_EN: Record<string, string> = {
  ash_stalker: 'Swift Predator',
  ember_imp: 'Flame Caster',
  venom_crawler: 'Ambush Charger',
  frost_specter: 'Ice Mage',
  obsidian_golem: 'Heavy Juggernaut',
  wraith_knight: 'Elite Duelist',
  shadow_reaper: 'Shadow Assassin',
  magma_boss: 'Tier I Boss',
  frost_wolf: 'Swift Glacier Hunter',
  sand_scorpion: 'Venomous Dune Striker',
  mummy_sentinel: 'Armored Ruin Guard',
  crystal_golem: 'Reflective Crystal Titan',
  abyssal_mage: 'Void Spellcaster',
  glacier_wyrm_boss: 'Glacier Spire Sovereign',
  sun_pharaoh_boss: 'Sunstone Sovereign',
  dungeon_overlord: 'Apex Crypt Overlord',
  void_colossus: 'Apex Mythic Colossus',
  forest_treant: 'Bark Forest Juggernaut',
  mire_slime: 'Corrosive Ooze',
  storm_harpy: 'Winged Storm Caster',
  crimson_drake: 'Elite Fire Drake',
};

const STAT_EN: Record<StatKey, { short: string; label: string; desc: string; bpLabel: string; bpFormula: string; bpExample: string }> = {
  str: { short: 'STR', label: 'Strength (STR)', desc: 'Boosts weapon and heavy attack damage', bpLabel: 'Strength (STR)', bpFormula: '+2.2 DMG + 1.8% Knockback/pt', bpExample: 'Heavier blows and stagger force' },
  agi: { short: 'AGI', label: 'Agility (AGI)', desc: 'Increases sprint speed and jump/dodge reach', bpLabel: 'Agility (AGI)', bpFormula: '+0.2 Speed + 2.4% Jump + Longer Dodge', bpExample: 'Higher leaps & wider dodge rolls' },
  vit: { short: 'VIT', label: 'Vitality (VIT)', desc: 'Increases max HP and out-of-combat regen', bpLabel: 'Vitality (VIT)', bpFormula: '+18 HP + 1.4 Stamina/s + OOC Regen', bpExample: 'Longer stamina sustain for guard & sprint' },
  int: { short: 'INT', label: 'Intelligence (INT)', desc: 'Scales active skills, radius, and mana regen', bpLabel: 'Intelligence (INT)', bpFormula: '+7.5% Skill Power + 1.6% AoE + 0.85 Mana/s', bpExample: 'Larger blasts and faster casting' },
  def: { short: 'DEF', label: 'Defense (DEF)', desc: 'Reduces incoming damage and widens parry window', bpLabel: 'Defense (DEF)', bpFormula: '+1.6% Armor + Wider Perfect Parry', bpExample: 'Reflect hits cleanly with Zero Damage' },
  dex: { short: 'DEX', label: 'Dexterity (DEX)', desc: 'Speeds up swings and trims skill cooldowns', bpLabel: 'Dexterity (DEX)', bpFormula: '+2.2% Attack Speed + 1.1 Stamina/s', bpExample: 'Faster combo chains and lower fatigue' },
  spr: { short: 'SPR', label: 'Spirit (SPR)', desc: 'Expands max mana pool and recovery speed', bpLabel: 'Spirit (SPR)', bpFormula: '+6 Max Mana + 1.35 Mana/s', bpExample: 'Near-continuous skill weaving' },
  lck: { short: 'LCK', label: 'Luck (LCK)', desc: 'Increases crit rate, crit multiplier, and spoils', bpLabel: 'Luck (LCK)', bpFormula: '+1.35% Crit + Crit Multiplier + Extra Loot', bpExample: 'Devastating crits & richer gold drops' },
};

const TITLE_EN: Record<string, string> = {
  'مبارز ناشئ': 'Novice Duelist',
  'البطل المستدعى': 'Summoned Hero',
  'سيف إيثيريا': 'Blade of Etheria',
  'مستدعى إيثيريا': 'Etheria Summoned',
  'جلاد الوحوش': 'Monster Executioner',
  'سيد المذابح': 'Lord of Carnage',
  'عين الصقر الحاسمة': 'Hawkeye Critical',
  'حكيم الدمج الملكي': 'Royal Fusion Sage',
  'مُبيد العمالقة': 'Titan Annihilator',
  'صائد الأساطير السرية': 'Secret Myth Hunter',
  'العاهل المطلق لإيثيريا': 'Supreme Sovereign of Etheria',
  'حارس الصدع الأزلي': 'Eternal Rift Warden',
  'رائد الآفاق المئة': 'Pioneer of 100 Horizons',
  'بطل الميدان المتوّج': 'Crowned Arena Champion',
  'سليل الجحيم القرمزي': 'Heir of Crimson Inferno',
  'قاهر الهاوية الصامتة': 'Conqueror of Silent Abyss',
  'صائد الصقيع الأزلي': 'Hunter of Eternal Frost',
  'فارس البازلت المطلق': 'Supreme Basalt Knight',
  'فارس البرونز': 'Bronze Knight',
  'قاتلة الفضة': 'Silver Assassin',
  'بطل الذهب': 'Gold Champion',
  'ساحرة البلاتين': 'Platinum Sorceress',
  'سيد الميدان': 'Arena Sovereign',
  'حارس البوابة': 'Gatekeeper',
  'خنجر الصقيع': 'Frost Dagger',
  'محطم الدروع': 'Armor Crusher',
  'صقر السماء': 'Sky Falcon',
  'قاهر الهاوية': 'Abyss Vanquisher',
  'مرشد عالم إيثيريا': 'Etheria World Guide',
  'رئيس نقابة المغامرين': 'Adventurers Guildmaster',
  'حرفي الأسلحة والدروع': 'Master Weaponsmith',
  'صانعة الإكسير والأعشاب': 'Master Alchemist',
  'وسيط قوافل إيثيريا': 'Etheria Caravan Broker',
  'مستكشف المغارات العتيقة': 'Ancient Dungeon Delver',
  'مروّضة المرافقين والأرواح': 'Companion & Spirit Tamer',
  'حافظ موسوعة الوحوش': 'Keeper of the Bestiary',
  'سيد الحمم السري': 'Secret Magma Sovereign',
  'تاج الفراغ الأبدي': 'Crown of Eternal Void',
  'شبح القطب الجليدي': 'Glacial Pole Wraith',
  'عملاق البازلت المحرّم': 'Forbidden Basalt Titan',
};

const QUICK_CHAT_EN: Record<string, string> = {
  'هيا نبدأ القتال!': "Let's start the fight!",
  'تجمعوا عند البوابة الآن!': 'Rally at the gate now!',
  'انتبهوا، الزعيم يقترب!': 'Watch out, the boss is approaching!',
  'أحتاج إلى دعم وشفاء!': 'I need healing and support!',
  'كفو! ضربة رائعة!': 'Nice strike! Well played!',
  'من يريد مبارزة 1 ضد 1؟': 'Anyone up for a 1v1 duel?',
};

const NPC_SERVICE_EN: Record<string, string> = {
  npc_orion: 'Free Heal + Exploration Contract',
  npc_kael: 'Guild Contracts + Mark Exchange',
  npc_bronn: 'Ore Mining + Weapon Sharpen (+30% ATK)',
  npc_lyra: 'Herb Gathering + Free Healing Potion',
  npc_salim: 'Resource Trade + Crystal Contracts',
  npc_tariq: 'Dungeon Missions + Crypt Briefing',
  npc_elina: 'Companion Training + Bond Aura',
  npc_zayd: 'Boss Lore & Bestiary Insights',
};

const NPC_FIRST_LINE_EN: Record<string, string> = {
  npc_orion: 'Welcome, Summoned Hero, to Etheria Continent! This open world spans 14,000 meters with 9 regions and fast-travel waystones [M].',
  npc_kael: 'The Etheria Guild rewards every warrior who clears our trade roads with Guild Marks, Gems, and Gold.',
  npc_bronn: 'Bring me Silver or Dragon Ore from Silver River Valley and I will sharpen your blade free for battle!',
  npc_lyra: 'Moon Herbs in Whispering Meadow are the heart of our Royal Healing Elixirs. Bring me a batch and earn instant supplies!',
  npc_salim: 'My caravans buy herbs, ores, and rare Ether Crystals for top Guild Marks across all nine regions.',
  npc_tariq: 'Three 4-chamber Dungeon Gates have opened across East, South, and West Etheria—ready your companion before Heroic delves!',
  npc_elina: 'Customize your companion role in the Forge—Striker, Healer, or Guardian—and empower their bond right here!',
  npc_zayd: 'Each biome fields distinct elemental monsters: Frost Wolves north, Dune Scorpions south, and Abyss Mages in the deep vaults.',
};

const DUNGEON_CHAMBER_EN: Record<string, string[]> = {
  bone_crypt: [
    'Chamber 1: Sentinel Gate',
    'Chamber 2: Ember & Trap Corridor',
    'Chamber 3: Cursed Elite Hall',
    'Chamber 4: Crypt Overlord Throne',
  ],
  crystal_cavern: [
    'Chamber 1: First Crystal Rift',
    'Chamber 2: Mirror Frost Spring',
    'Chamber 3: Crystal Construct Guard',
    'Chamber 4: Glacier Wyrm Lair',
  ],
  abyss_vault: [
    'Chamber 1: Amethyst Gate Guard',
    'Chamber 2: Cursed Meteor Passage',
    'Chamber 3: Abyssal Mage Conclave',
    'Chamber 4: Heart of the Vault',
  ],
};

const FINISH_EN: Record<MaterialFinish, { label: string; desc: string }> = {
  matte: { label: 'Battle Matte', desc: 'Tactical non-reflective armor finish' },
  metallic: { label: 'Polished Steel', desc: 'Crisp metallic specular sheen' },
  runic: { label: 'Runic Ether', desc: 'Subtle enchanted rim glow' },
};

const SLASH_COLOR_EN: Record<string, string> = {
  '': 'Auto Weapon Color',
  '#FDE047': 'Royal Gold',
  '#38BDF8': 'Lightning Blue',
  '#FB7185': 'Crimson Flame',
  '#C084FC': 'Abyss Purple',
  '#34D399': 'Ether Emerald',
};

const EVENT_DUR_EN: Record<string, string> = {
  evt_gold_fever: 'Active Today',
  evt_frost_storm: 'Frost Season',
  evt_crypt_invasion: 'Dungeon Invasion',
  evt_world_titans: 'Open World',
};

const SLOT_LABEL_EN: Record<GearSlot, string> = {
  relic: 'Relic / Ring',
  armor_core: 'Armor Core',
  boots: 'Boots / Gauntlets',
};

const SET_BONUS_EN: Record<GearSetId, { b2: string; b3: string }> = {
  dragon: { b2: '+15% Attack & Skill Damage', b3: '+18% Crit Chance + 5% Lifesteal' },
  bastion: { b2: '+90 Max HP & +8% Armor', b3: '+0.12s Parry Window + 18% Stamina Regen' },
  arcane: { b2: '+25 Max Mana & +20% Mana Regen', b3: '+16% Skill AoE & +10% Move Speed' },
  wind: { b2: '+12% Move Speed & Dodge', b3: '+20% Stamina Recovery' },
};

export function t(lang: AppLanguage, key: string, fallback?: string): string {
  return UI_STRINGS[lang]?.[key] || UI_STRINGS.ar[key] || fallback || key;
}

export function trEntity(lang: AppLanguage, id: string, arabicFallback: string): string {
  if (lang === 'en' && ENTITY_EN[id]) return ENTITY_EN[id];
  return arabicFallback;
}

export function trDesc(lang: AppLanguage, id: string, arabicFallback: string): string {
  if (lang === 'en' && DESC_EN[id]) return DESC_EN[id];
  return arabicFallback;
}

export function trSubtitle(lang: AppLanguage, id: string, arabicFallback: string): string {
  if (lang === 'en' && SUBTITLE_EN[id]) return SUBTITLE_EN[id];
  return arabicFallback;
}

export function trCategory(lang: AppLanguage, id: string, arabicFallback: string): string {
  if (lang === 'en' && CATEGORY_EN[id]) return CATEGORY_EN[id];
  return arabicFallback;
}

export function trHeavySkill(lang: AppLanguage, id: string, arabicFallback: string): string {
  if (lang === 'en' && HEAVY_SKILL_EN[id]) return HEAVY_SKILL_EN[id];
  return arabicFallback;
}

export function trTagline(lang: AppLanguage, id: string, arabicFallback: string): string {
  if (lang === 'en' && TAGLINE_EN[id]) return TAGLINE_EN[id];
  if (lang === 'en' && id.startsWith('custom_')) return 'Custom Synthesized Skill';
  return arabicFallback;
}

export function trSlotLabel(lang: AppLanguage, slot: GearSlot, arabicFallback: string): string {
  if (lang === 'en') return SLOT_LABEL_EN[slot] || arabicFallback;
  return arabicFallback;
}

export function trSetBonus(lang: AppLanguage, setId: GearSetId, part: 2 | 3, arabicFallback: string): string {
  if (lang === 'en' && SET_BONUS_EN[setId]) {
    return part === 2 ? SET_BONUS_EN[setId].b2 : SET_BONUS_EN[setId].b3;
  }
  return arabicFallback;
}

export function trNode(
  lang: AppLanguage,
  id: string,
  field: 'title' | 'description' | 'bonusLabel',
  arabicFallback: string
): string {
  if (lang === 'en' && NODE_EN[id]) return NODE_EN[id][field];
  return arabicFallback;
}

export function trRankLabel(lang: AppLanguage, rank: WarriorRank, arabicFallback: string): string {
  if (lang === 'en' && RANK_META_EN[rank]) return RANK_META_EN[rank].label;
  return arabicFallback;
}

export function trRankPerk(lang: AppLanguage, rank: WarriorRank, arabicFallback: string): string {
  if (lang === 'en' && RANK_META_EN[rank]) return RANK_META_EN[rank].perkDesc;
  return arabicFallback;
}

export function trElement(
  lang: AppLanguage,
  el: SkillElement,
  field: 'label' | 'statusLabel',
  arabicFallback: string
): string {
  if (lang === 'en' && ELEMENT_EN[el]) return ELEMENT_EN[el][field];
  return arabicFallback;
}

export function trMonsterRole(lang: AppLanguage, id: string, arabicFallback: string): string {
  if (lang === 'en' && MONSTER_ROLE_EN[id]) return MONSTER_ROLE_EN[id];
  return arabicFallback;
}

export function trStatDef(
  lang: AppLanguage,
  key: StatKey,
  field: 'short' | 'label' | 'desc',
  arabicFallback: string
): string {
  if (lang === 'en' && STAT_EN[key]) return STAT_EN[key][field];
  return arabicFallback;
}

export function trStatBreakpoint(
  lang: AppLanguage,
  key: StatKey,
  field: 'label' | 'formulaDesc' | 'exampleBonus',
  arabicFallback: string
): string {
  if (lang === 'en' && STAT_EN[key]) {
    if (field === 'label') return STAT_EN[key].bpLabel;
    if (field === 'formulaDesc') return STAT_EN[key].bpFormula;
    return STAT_EN[key].bpExample;
  }
  return arabicFallback;
}

export function trTitleLabel(lang: AppLanguage, rawTitle: string): string {
  if (lang === 'en' && TITLE_EN[rawTitle]) return TITLE_EN[rawTitle];
  return rawTitle;
}

export function trQuickChat(lang: AppLanguage, phrase: string): string {
  if (lang === 'en' && QUICK_CHAT_EN[phrase]) return QUICK_CHAT_EN[phrase];
  return phrase;
}

export function trNpcService(lang: AppLanguage, npcId: string, arabicFallback: string): string {
  if (lang === 'en' && NPC_SERVICE_EN[npcId]) return NPC_SERVICE_EN[npcId];
  return arabicFallback;
}

export function trNpcLine(lang: AppLanguage, npcId: string, arabicFallback: string): string {
  if (lang === 'en' && NPC_FIRST_LINE_EN[npcId]) return NPC_FIRST_LINE_EN[npcId];
  return arabicFallback;
}

export function trChamberTitle(lang: AppLanguage, dungeonId: string, idx: number, arabicFallback: string): string {
  if (lang === 'en' && DUNGEON_CHAMBER_EN[dungeonId]?.[idx]) {
    return DUNGEON_CHAMBER_EN[dungeonId][idx];
  }
  return arabicFallback;
}

export function trFinish(
  lang: AppLanguage,
  id: MaterialFinish,
  field: 'label' | 'desc',
  arabicFallback: string
): string {
  if (lang === 'en' && FINISH_EN[id]) return FINISH_EN[id][field];
  return arabicFallback;
}

export function trSlashColor(lang: AppLanguage, colorHex: string, arabicFallback: string): string {
  if (lang === 'en' && SLASH_COLOR_EN[colorHex] !== undefined) return SLASH_COLOR_EN[colorHex];
  return arabicFallback;
}

export function trEventDuration(lang: AppLanguage, eventId: string, arabicFallback: string): string {
  if (lang === 'en' && EVENT_DUR_EN[eventId]) return EVENT_DUR_EN[eventId];
  return arabicFallback;
}

export function applyDocumentLanguage(lang: AppLanguage) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title =
    lang === 'en'
      ? 'Arena of Heroes — Etherea 3D Action RPG'
      : 'ميدان الأبطال — لعبة قتال واستكشاف ثلاثية الأبعاد';
}
