import type {
  DisplaySettings,
  GraphicsQuality,
  HudCustomizationConfig,
  KeyActionId,
  KeyBindingsConfig,
  RenderEngineMode,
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
];

export const DEFAULT_HUD_CONFIG: HudCustomizationConfig = {
  zenMode: false,
  hudScale: 1,
  hudOpacity: 0.92,
  cameraSensitivity: 1,
  autoDrinkHeal: true,
  mobilePreset: 'standard',
  mobileButtonsScale: 1,
  joystickScale: 1,
  skillsScale: 1,
  touchOpacity: 0.94,
  swapTouchSides: false,
  joystickMode: 'fixed',
  joystickDeadzone: 0.08,
  actionPadLayout: 'rows',
  autoLockOnAttack: true,
  sprintToggleMode: true,
  joystickOffset: { x: 0, y: 0 },
  actionsOffset: { x: 0, y: 0 },
  widgets: {
    radar: true,
    mission: true,
    biomeStrip: true,
    fps: true,
    controlsHint: true,
    floatingDamage: true,
    bossBar: true,
  },
};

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
