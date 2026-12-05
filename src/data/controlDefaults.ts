import type {
  DesktopLayoutPreset,
  DisplaySettings,
  GraphicsQuality,
  HudCustomizationConfig,
  HudPresetId,
  KeyActionId,
  KeyBindingsConfig,
  RenderEngineMode,
  TacticalQuickActionId,
} from '../types/game';

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  resolutionScale: 1.0,
  fov: 58,
  cameraDistance: 1.0,
  shadowsEnabled: true,
  bloomIntensity: 0.42,
  particleDensity: 'high',
  fpsLimit: 60,
  sfxVolume: 0.8,
  ambientVolume: 0.35,
};

export const DEFAULT_KEY_BINDINGS: KeyBindingsConfig = {
  moveForward: 'KeyW',
  moveBackward: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  attack: 'KeyJ',
  heavy: 'KeyE',
  jump: 'Space',
  dodge: 'ShiftLeft',
  block: 'KeyF',
  skill0: 'KeyQ',
  skill1: 'KeyR',
  skill2: 'KeyZ',
  skill3: 'KeyX',
  sprint: 'KeyC',
  interact: 'KeyG',
  map: 'KeyM',
  camera: 'KeyV',
  toggleHud: 'KeyH',
  potion1: 'Digit1',
  potion2: 'Digit2',
  potion3: 'Digit3',
  potion4: 'Digit4',
  quickSwap: 'KeyB',
  swapDeck: 'KeyN',
  lockOn: 'KeyT',
  manaInfusion: 'KeyY',
  energyTransmute: 'KeyU',
  manaBreathing: 'KeyP',
  eyeOfTruth: 'KeyO',
  forbiddenConvert: 'KeyK',
  martialNode0: 'Digit5',
  martialNode1: 'Digit6',
  martialNode2: 'Digit7',
  sheatheWeapon: 'KeyL',
};

export const KEY_ACTION_LABELS: { id: KeyActionId; label: string; labelEn: string; group: 'movement' | 'combat' | 'utility' }[] = [
  { id: 'moveForward', label: 'تقدّم للأمام', labelEn: 'Move Forward', group: 'movement' },
  { id: 'moveBackward', label: 'تراجع للخلف', labelEn: 'Move Backward', group: 'movement' },
  { id: 'moveLeft', label: 'حركة لليسار', labelEn: 'Move Left', group: 'movement' },
  { id: 'moveRight', label: 'حركة لليمين', labelEn: 'Move Right', group: 'movement' },
  { id: 'jump', label: 'قفز حر وتحكم بالهواء', labelEn: 'Free Jump / Air Control', group: 'movement' },
  { id: 'sprint', label: 'ركض سريع (اندفاع)', labelEn: 'Sprint', group: 'movement' },
  { id: 'dodge', label: 'مراوغة / دحرجة (تُدمج مع الهجوم)', labelEn: 'Dodge Roll', group: 'combat' },
  { id: 'attack', label: 'هجوم أساسي (+ نقر الفأرة الأيسر)', labelEn: 'Primary Attack (LMB)', group: 'combat' },
  { id: 'heavy', label: 'ضربة الوضعية (+ نقر الفأرة الأيمن)', labelEn: 'Stance Strike (RMB)', group: 'combat' },
  { id: 'block', label: 'صدّ ودفاع / صدّ مثالي', labelEn: 'Guard / Perfect Parry', group: 'combat' },
  { id: 'lockOn', label: 'تثبيت الهدف القريب', labelEn: 'Lock-On Nearest Target', group: 'combat' },
  { id: 'manaInfusion', label: 'شحن السلاح بالهالة (مهارة الهالة)', labelEn: 'Aura Weapon Infusion', group: 'combat' },
  { id: 'energyTransmute', label: 'تحويل المانا ↔ التحمل', labelEn: 'Mana ↔ Stamina Transmute', group: 'combat' },
  { id: 'manaBreathing', label: 'تفعيل/إيقاف تنفس المانا (10x)', labelEn: 'Toggle Mana Breathing (10x)', group: 'combat' },
  { id: 'eyeOfTruth', label: 'تفعيل/إيقاف عين الحقيقة', labelEn: 'Toggle Eye of Truth', group: 'combat' },
  { id: 'forbiddenConvert', label: 'التحويل المحرم (دم ↔ مانا/روح)', labelEn: 'Forbidden Conversion', group: 'combat' },
  { id: 'martialNode0', label: 'مغيّر وضعية القتال والحركة (1↔2↔3)', labelEn: 'Cycle Combat Stance (1↔2↔3)', group: 'combat' },
  { id: 'martialNode1', label: 'تثبيت الوضعية 2 مباشرة', labelEn: 'Select Stance 2', group: 'combat' },
  { id: 'martialNode2', label: 'تثبيت الوضعية 3 مباشرة', labelEn: 'Select Stance 3', group: 'combat' },
  { id: 'quickSwap', label: 'التبديل السريع (الأطقم والوضعيات)', labelEn: 'Quick Swap (Decks & Stances)', group: 'combat' },
  { id: 'swapDeck', label: 'تبديل الأطقم القتالية (1–6)', labelEn: 'Cycle Combat Decks (1–6)', group: 'combat' },
  { id: 'skill0', label: 'المهارة 1', labelEn: 'Skill Slot 1', group: 'combat' },
  { id: 'skill1', label: 'المهارة 2', labelEn: 'Skill Slot 2', group: 'combat' },
  { id: 'skill2', label: 'المهارة 3', labelEn: 'Skill Slot 3', group: 'combat' },
  { id: 'skill3', label: 'المهارة 4', labelEn: 'Skill Slot 4', group: 'combat' },
  { id: 'interact', label: 'تفاعل / جمع / فتح كنز', labelEn: 'Interact / Gather / Chest', group: 'utility' },
  { id: 'map', label: 'خريطة إيثيريا', labelEn: 'Etheria World Map', group: 'utility' },
  { id: 'camera', label: 'تبديل زاوية الكاميرا', labelEn: 'Cycle Camera View', group: 'utility' },
  { id: 'toggleHud', label: 'إخفاء/إظهار واجهة القتال', labelEn: 'Toggle Zen HUD', group: 'utility' },
  { id: 'potion1', label: 'جرعة الشفاء', labelEn: 'Healing Potion', group: 'utility' },
  { id: 'potion2', label: 'لفيفة الطاقة والمانا', labelEn: 'Mana & Stamina Scroll', group: 'utility' },
  { id: 'potion3', label: 'إكسير الغضب', labelEn: 'Fury Elixir', group: 'utility' },
  { id: 'potion4', label: 'الأداة التكتيكية السريعة', labelEn: 'Tactical Gadget', group: 'utility' },
  { id: 'sheatheWeapon', label: 'إخفاء / إظهار السلاح (بالمدن)', labelEn: 'Sheathe / Draw Weapon', group: 'utility' },
];

export const DEFAULT_PINNED_TACTICAL_ACTIONS: TacticalQuickActionId[] = [
  'sheathe',
  'infuse',
];

export const TACTICAL_ACTION_CATALOG: {
  id: TacticalQuickActionId;
  ar: string;
  en: string;
}[] = [
  { id: 'sheathe', ar: 'إخفاء السلاح', en: 'Sheathe Weapon' },
  { id: 'infuse', ar: 'شحن السلاح', en: 'Aura Infuse' },
  { id: 'transmute', ar: 'تحويل الطاقة', en: 'Transmute' },
  { id: 'mana_breath', ar: 'تنفس المانا 10x', en: 'Mana Breath' },
  { id: 'eye_of_truth', ar: 'عين الحقيقة', en: 'Eye of Truth' },
  { id: 'forbidden_convert', ar: 'التحويل المحرم', en: 'Forbidden Convert' },
  { id: 'warp', ar: 'بوابة الانتقال', en: 'Teleport' },
  { id: 'chart', ar: 'رسم الخريطة', en: 'Cartography' },
  { id: 'map', ar: 'خريطة إيثيريا', en: 'World Map' },
];

export const HUD_PRESET_OPTIONS: {
  id: HudPresetId;
  ar: string;
  en: string;
  descAr: string;
  descEn: string;
}[] = [
  {
    id: 'clean',
    ar: 'وضع التحسين (مبسّط أنيق)',
    en: 'Clean Ergonomic Mode',
    descAr: 'يزيل التكدس والأزرار الثانوية داخل قائمة أدوات ذكية مع إبقاء القتال والرادار واضحين',
    descEn: 'Removes clutter and tucks secondary controls into a sleek Tactical Drawer while keeping combat crisp',
  },
  {
    id: 'balanced',
    ar: 'متوازن (قياسي)',
    en: 'Balanced Standard',
    descAr: 'توازن عملي بين وضوح الشاشة وعناصر القتال الأساسية والمرافق',
    descEn: 'Balanced visibility for core combat bars, companion panel, and quick actions',
  },
  {
    id: 'tactical_pro',
    ar: 'تكتيكي متقدم (كامل)',
    en: 'Tactical Pro (Full HUD)',
    descAr: 'يعرض كل الأشرطة والوضعيات والتلميحات والأدوات مباشرة على الشاشة',
    descEn: 'Displays secondary stance bar, status ticker, FPS, and expanded tactical controls on-screen',
  },
];

export const DESKTOP_LAYOUT_OPTIONS: {
  id: DesktopLayoutPreset;
  ar: string;
  en: string;
  descAr: string;
  descEn: string;
}[] = [
  {
    id: 'minimal_arpg',
    ar: 'طراز ARPG حديث (مبسّط)',
    en: 'Minimal ARPG Deck',
    descAr: 'شريط مهارات نقي في أسفل المنتصف مع جرعات جانبية هادئة ومساحة رؤية قصوى للمشهد',
    descEn: 'Sleek bottom-center 4-skill deck with quiet corner consumables and maximum battlefield visibility',
  },
  {
    id: 'classic_corner',
    ar: 'الزوايا المتوازنة (قياسي)',
    en: 'Balanced Corner Dock',
    descAr: 'يفصل المهارات عن الجرعات وشريط الحالة بوضوح بدون تكدّس',
    descEn: 'Separates the skill bar, status feed, and consumables across dedicated bottom anchors',
  },
  {
    id: 'tactical_focus',
    ar: 'تكتيكي متقدّم (كامل)',
    en: 'Tactical Pro Focus',
    descAr: 'يُظهر شريط الوضعيات الثانوي والأزرار المثبتة ومؤشر FPS مباشرة',
    descEn: 'Displays the secondary stance bar, pinned tactical slots, and FPS counter on-screen',
  },
];

export const DEFAULT_HUD_CONFIG: HudCustomizationConfig = {
  zenMode: false,
  hudPreset: 'clean',
  desktopPreset: 'minimal_arpg',
  desktopDockAlign: 'center',
  cleanHubMode: true,
  compactPlayerCard: true,
  compactBottomBar: true,
  uiTextScale: 1,
  pinnedTacticalActions: [...DEFAULT_PINNED_TACTICAL_ACTIONS],
  hudScale: 1,
  hudOpacity: 0.92,
  cameraSensitivity: 1,
  autoDrinkHeal: true,
  showOnboardingHints: true,
  mobilePreset: 'standard',
  mobileButtonsScale: 1,
  joystickScale: 1,
  skillsScale: 1,
  attackScale: 1,
  radarScale: 1,
  touchOpacity: 0.94,
  topHudOpacity: 0.92,
  touchButtonsGap: 6,
  touchButtonShape: 'rounded',
  touchLabelMode: 'compact',
  touchCooldownStyle: 'timer_bar',
  touchCameraSensitivity: 1,
  swapTouchSides: false,
  joystickMode: 'fixed',
  joystickDeadzone: 0.08,
  actionPadLayout: 'rows',
  mobileShowQuickPotions: true,
  mobileShowDeckButtons: true,
  mobileShowLockButton: true,
  mobileShowSprintButton: true,
  hapticFeedback: true,
  autoLockOnAttack: true,
  sprintToggleMode: true,
  joystickOffset: { x: 0, y: 0 },
  skillsOffset: { x: 0, y: 0 },
  actionsOffset: { x: 0, y: 0 },
  widgets: {
    radar: true,
    mission: true,
    biomeStrip: true,
    fps: false,
    controlsHint: false,
    floatingDamage: true,
    bossBar: true,
    companionPanel: true,
    worldClock: true,
    potionsBar: true,
    stanceBar: false,
    worldLabels: false,
    statusTicker: false,
  },
};

export function applyHudPresetConfig(
  current: HudCustomizationConfig,
  preset: HudPresetId
): HudCustomizationConfig {
  if (preset === 'clean') {
    return {
      ...current,
      hudPreset: 'clean',
      desktopPreset: 'minimal_arpg',
      desktopDockAlign: 'center',
      zenMode: false,
      cleanHubMode: true,
      compactPlayerCard: true,
      compactBottomBar: true,
      pinnedTacticalActions: ['sheathe', 'infuse'],
      widgets: {
        ...current.widgets,
        radar: true,
        mission: false,
        biomeStrip: true,
        fps: false,
        controlsHint: false,
        floatingDamage: true,
        bossBar: true,
        companionPanel: true,
        worldClock: true,
        potionsBar: true,
        stanceBar: false,
        worldLabels: false,
        statusTicker: false,
      },
    };
  }
  if (preset === 'balanced') {
    return {
      ...current,
      hudPreset: 'balanced',
      desktopPreset: 'classic_corner',
      desktopDockAlign: 'split_corners',
      zenMode: false,
      cleanHubMode: false,
      compactPlayerCard: true,
      compactBottomBar: true,
      pinnedTacticalActions: ['sheathe', 'infuse', 'transmute'],
      widgets: {
        ...current.widgets,
        radar: true,
        mission: true,
        biomeStrip: true,
        fps: false,
        controlsHint: false,
        floatingDamage: true,
        bossBar: true,
        companionPanel: true,
        worldClock: true,
        potionsBar: true,
        stanceBar: true,
        worldLabels: false,
        statusTicker: true,
      },
    };
  }
  return {
    ...current,
    hudPreset: 'tactical_pro',
    desktopPreset: 'tactical_focus',
    desktopDockAlign: 'split_corners',
    zenMode: false,
    cleanHubMode: false,
    compactPlayerCard: false,
    compactBottomBar: false,
    pinnedTacticalActions: ['sheathe', 'infuse', 'transmute', 'warp'],
    widgets: {
      ...current.widgets,
      radar: true,
      mission: true,
      biomeStrip: true,
      fps: true,
      controlsHint: true,
      floatingDamage: true,
      bossBar: true,
      companionPanel: true,
      worldClock: true,
      potionsBar: true,
      stanceBar: true,
      worldLabels: false,
      statusTicker: true,
    },
  };
}

export const QUALITY_LEVELS: {
  id: GraphicsQuality;
  label: string;
  labelEn: string;
  shortDesc: string;
  shortDescEn: string;
}[] = [
  { id: 'eco', label: 'اقتصادي', labelEn: 'Eco', shortDesc: 'أخف استهلاك للأجهزة الضعيفة والبطارية', shortDescEn: 'Lowest GPU load for older devices and battery saving' },
  { id: 'balanced', label: 'متوازن', labelEn: 'Balanced', shortDesc: 'سلاسة عالية مع تفاصيل متكاملة', shortDescEn: 'Smooth frame pacing with crisp core details' },
  { id: 'high', label: 'عالي', labelEn: 'High', shortDesc: 'إضاءة أغنى وظلال ناعمة ومسافة رؤية أوسع', shortDescEn: 'Richer lighting, soft shadows, and longer draw distance' },
  { id: 'ultra', label: 'فائق', labelEn: 'Ultra', shortDesc: 'توهّج ناعم وضباب قاري وانعكاسات خفيفة', shortDescEn: 'Soft bloom, atmospheric fog, and subtle reflections' },
  { id: 'mythic', label: 'أسطوري', labelEn: 'Mythic', shortDesc: 'أقصى تفاصيل للمشاهد والسيوف والجسيمات', shortDescEn: 'Maximum scene density, weapon trails, and particles' },
  {
    id: 'impossible',
    label: 'الجودة المستحيلة',
    labelEn: 'Impossible',
    shortDesc: 'طابع واقعي ناعم (GTA Vice Stylized) + إضاءة ديناميكية وتوهّج سينمائي',
    shortDescEn: 'Stylized soft lighting + dynamic rims and cinematic bloom',
  },
];

export const RENDER_ENGINE_OPTIONS: {
  id: RenderEngineMode;
  label: string;
  labelEn: string;
  desc: string;
  descEn: string;
}[] = [
  {
    id: 'hybrid',
    label: 'المحرك المزدوج (الأساسي + WebGL)',
    labelEn: 'Hybrid Dual-Engine (Native + WebGL)',
    desc: 'محركنا الأساسي يعرض كل العناصر بضمان 100%، ويدعمه WebGL تلقائياً بالإضاءة والأجواء والتوهج',
    descEn: 'Our native 3D engine renders 100% of world geometry, automatically enhanced by a WebGL lighting & shader pass',
  },
  {
    id: 'auto',
    label: 'تلقائي (ذكي)',
    labelEn: 'Auto (Smart)',
    desc: 'يختار المحرك المزدوج عند توفر WebGL أو المحرك الخفيف تلقائياً على الأجهزة الضعيفة',
    descEn: 'Selects Hybrid Dual-Engine when WebGL is available or lightweight Canvas2D on low-end GPUs',
  },
  {
    id: 'webgl',
    label: 'WebGL 1/2 الخالص',
    labelEn: 'Pure WebGL 1/2',
    desc: 'محرك Three.js ثلاثي الأبعاد بخامات ناعمة وإضاءة تلقائية لكل ساحة وإقليم',
    descEn: 'Three.js 3D hardware renderer with stylized shaders and dynamic lighting',
  },
  {
    id: 'canvas2d',
    label: 'محركنا الأساسي الخفيف (Canvas2D)',
    labelEn: 'Native Core (Canvas2D)',
    desc: 'محرك البرمجيات السريع بدون WebGL المتوافق مع كل المتصفحات',
    descEn: 'Zero-WebGL fast native software 3D renderer compatible with all browsers',
  },
];

export function formatKeyCodeLabel(code: string, lang: 'ar' | 'en' = 'ar'): string {
  if (!code) return '-';
  if (code === 'Space') return 'Space';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
  if (code === 'AltLeft' || code === 'AltRight') return 'Alt';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Arrow')) return code.replace('Arrow', lang === 'en' ? 'Arrow ' : 'سهم ');
  return code;
}
