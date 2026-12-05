import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Camera,
  Check,
  Cpu,
  Crosshair,
  Eye,
  Gamepad2,
  Globe,
  Info,
  Keyboard,
  Monitor,
  Move,
  Palette,
  RotateCcw,
  Shield,
  Sliders,
  Smartphone,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  CameraViewMode,
  DesktopLayoutPreset,
  DeviceMode,
  DisplaySettings,
  GraphicsQuality,
  HudCustomizationConfig,
  KeyActionId,
  KeyBindingsConfig,
  MobileLayoutPreset,
  ParticleDensity,
  RenderEngineMode,
  SystemTheme,
  TacticalQuickActionId,
} from '../types/game';
import {
  DEFAULT_HUD_CONFIG,
  DEFAULT_PINNED_TACTICAL_ACTIONS,
  DESKTOP_LAYOUT_OPTIONS,
  HUD_PRESET_OPTIONS,
  KEY_ACTION_LABELS,
  QUALITY_LEVELS,
  RENDER_ENGINE_OPTIONS,
  TACTICAL_ACTION_CATALOG,
  applyHudPresetConfig,
  formatKeyCodeLabel,
} from '../data/controlDefaults';
import { APP_VERSION, getAppAboutInfo } from '../data/appMeta';
import gameLogoUrl from '../assets/images/maydan_game_logo_1796041459262.jpg';
import { detectWebGLCapability } from '../engine/webglCapability';
import { t } from '../i18n/translations';

interface HudCustomizerModalProps {
  open: boolean;
  onClose: () => void;
  language?: AppLanguage;
  onChangeLanguage?: (lang: AppLanguage) => void;
  systemTheme?: SystemTheme;
  onToggleSystemTheme?: () => void;
  hudConfig: HudCustomizationConfig;
  keyBindings: KeyBindingsConfig;
  renderEngine: RenderEngineMode;
  quality: GraphicsQuality;
  displaySettings?: DisplaySettings;
  soundEnabled?: boolean;
  deviceMode?: DeviceMode;
  landscapeLocked?: boolean;
  cameraView?: CameraViewMode;
  onChangeRenderEngine: (engine: RenderEngineMode) => void;
  onChangeQuality: (quality: GraphicsQuality) => void;
  onChangeDisplaySettings?: (
    updater: DisplaySettings | ((prev: DisplaySettings) => DisplaySettings)
  ) => void;
  onResetDisplaySettings?: () => void;
  onToggleSound?: () => void;
  onChangeDeviceMode?: (mode: DeviceMode) => void;
  onToggleLandscape?: () => void;
  onChangeCamera?: (view: CameraViewMode) => void;
  onChangeHudConfig: (next: HudCustomizationConfig) => void;
  onResetHudConfig: () => void;
  onChangeKeyBindings: (next: KeyBindingsConfig) => void;
  onResetKeyBindings: () => void;
  onOpenTouchLayoutEditor?: () => void;
  onOpenAccountsModal?: () => void;
}

type SettingsTab = 'display' | 'audio_lang' | 'hud' | 'keys' | 'mobile' | 'about';

const FALLBACK_DISPLAY: DisplaySettings = {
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

const CAMERA_MODES: { id: CameraViewMode; ar: string; en: string }[] = [
  { id: 'third_person', ar: 'الشخص الثالث', en: 'Third Person' },
  { id: 'over_shoulder', ar: 'خلف الكتف', en: 'Over Shoulder' },
  { id: 'isometric_3d', ar: 'إيزومتري 3D', en: 'Isometric 3D' },
  { id: 'side_fighter', ar: 'جانبي قتالي', en: 'Side Fighter' },
  { id: 'top_tactical', ar: 'علوي تكتيكي', en: 'Top Tactical' },
  { id: 'cinematic_free', ar: 'سينمائي حر', en: 'Cinematic Free' },
];

export const HudCustomizerModal: React.FC<HudCustomizerModalProps> = ({
  open,
  onClose,
  language = 'ar',
  onChangeLanguage,
  systemTheme = 'royal_cyan',
  onToggleSystemTheme,
  hudConfig,
  keyBindings,
  renderEngine,
  quality,
  displaySettings = FALLBACK_DISPLAY,
  soundEnabled = true,
  deviceMode = 'desktop',
  landscapeLocked = false,
  cameraView = 'third_person',
  onChangeRenderEngine,
  onChangeQuality,
  onChangeDisplaySettings,
  onResetDisplaySettings,
  onToggleSound,
  onChangeDeviceMode,
  onToggleLandscape,
  onChangeCamera,
  onChangeHudConfig,
  onResetHudConfig,
  onChangeKeyBindings,
  onResetKeyBindings,
  onOpenTouchLayoutEditor,
  onOpenAccountsModal,
}) => {
  const [tab, setTab] = useState<SettingsTab>('display');
  const [listeningAction, setListeningAction] = useState<KeyActionId | null>(null);
  const [previewOrientation, setPreviewOrientation] = useState<'landscape' | 'portrait'>(
    landscapeLocked ? 'landscape' : 'portrait'
  );
  const [previewSelectedZone, setPreviewSelectedZone] = useState<'joystick' | 'skills' | 'actions'>('skills');
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const previewDragRef = useRef<{
    target: 'joystick' | 'skills' | 'actions' | null;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ target: null, startX: 0, startY: 0, origX: 0, origY: 0 });
  const isEn = language === 'en';
  const aboutInfo = getAppAboutInfo(language);

  const cap = detectWebGLCapability();

  const patchDisplay = (patch: Partial<DisplaySettings>) => {
    onChangeDisplaySettings?.((prev) => ({ ...prev, ...patch }));
  };

  const patchHud = (patch: Partial<HudCustomizationConfig>) => {
    onChangeHudConfig({ ...hudConfig, ...patch });
  };

  const applyMobilePreset = (preset: MobileLayoutPreset) => {
    if (preset === 'compact') {
      patchHud({
        mobilePreset: 'compact',
        mobileButtonsScale: 0.9,
        joystickScale: 0.9,
        skillsScale: 0.88,
        attackScale: 0.94,
        touchButtonsGap: 4,
        actionPadLayout: 'rows',
        joystickOffset: { x: 0, y: 0 },
        skillsOffset: { x: 0, y: 0 },
        actionsOffset: { x: 0, y: 0 },
      });
    } else if (preset === 'spread') {
      patchHud({
        mobilePreset: 'spread',
        mobileButtonsScale: 1.05,
        joystickScale: 1.05,
        skillsScale: 1.04,
        attackScale: 1.06,
        touchButtonsGap: 8,
        actionPadLayout: 'rows',
        joystickOffset: { x: 0, y: 0 },
        skillsOffset: { x: 0, y: 0 },
        actionsOffset: { x: 0, y: 0 },
      });
    } else if (preset === 'moba_arc') {
      patchHud({
        mobilePreset: 'moba_arc',
        mobileButtonsScale: 1.0,
        joystickScale: 1.02,
        skillsScale: 0.98,
        attackScale: 1.08,
        touchButtonsGap: 7,
        actionPadLayout: 'arc',
        joystickOffset: { x: 0, y: 0 },
        skillsOffset: { x: 0, y: 0 },
        actionsOffset: { x: 0, y: 0 },
      });
    } else if (preset === 'ergonomic') {
      patchHud({
        mobilePreset: 'ergonomic',
        mobileButtonsScale: 1.04,
        joystickScale: 1.08,
        skillsScale: 0.96,
        attackScale: 1.06,
        touchButtonsGap: 7,
        actionPadLayout: 'arc',
        joystickOffset: { x: 0, y: -12 },
        skillsOffset: { x: 0, y: -6 },
        actionsOffset: { x: 0, y: -12 },
      });
    } else if (preset === 'claw_4finger') {
      patchHud({
        mobilePreset: 'claw_4finger',
        mobileButtonsScale: 0.96,
        joystickScale: 0.96,
        skillsScale: 0.94,
        attackScale: 1.0,
        touchButtonsGap: 6,
        actionPadLayout: 'arc',
        joystickOffset: { x: 0, y: -16 },
        skillsOffset: { x: 0, y: -28 },
        actionsOffset: { x: 0, y: -16 },
        mobileShowQuickPotions: true,
        hapticFeedback: true,
      });
    } else {
      patchHud({
        mobilePreset: 'standard',
        mobileButtonsScale: 1.0,
        joystickScale: 1.0,
        skillsScale: 1.0,
        attackScale: 1.0,
        touchButtonsGap: 6,
        actionPadLayout: 'rows',
        joystickOffset: { x: 0, y: 0 },
        skillsOffset: { x: 0, y: 0 },
        actionsOffset: { x: 0, y: 0 },
      });
    }
  };

  const keyBindingsRef = useRef(keyBindings);
  keyBindingsRef.current = keyBindings;
  const onChangeKeyBindingsRef = useRef(onChangeKeyBindings);
  onChangeKeyBindingsRef.current = onChangeKeyBindings;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) {
      setListeningAction((prev) => (prev !== null ? null : prev));
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (listeningAction) {
        e.preventDefault();
        e.stopPropagation();
        if (e.code !== 'Escape') {
          const next = { ...keyBindingsRef.current };
          const prevCode = next[listeningAction];
          for (const k of Object.keys(next) as KeyActionId[]) {
            if (k !== listeningAction && next[k] === e.code) {
              next[k] = prevCode;
            }
          }
          next[listeningAction] = e.code;
          onChangeKeyBindingsRef.current(next);
        }
        setListeningAction(null);
        return;
      }
      if (e.key === 'Escape') {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, listeningAction]);

  if (!open) return null;

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'display', label: t(language, 'displayTab'), icon: <Monitor className="w-4 h-4" /> },
    { id: 'audio_lang', label: t(language, 'audioTab'), icon: <Volume2 className="w-4 h-4" /> },
    { id: 'hud', label: t(language, 'hudTab'), icon: <Eye className="w-4 h-4" /> },
    { id: 'keys', label: t(language, 'keysTab'), icon: <Keyboard className="w-4 h-4" /> },
    { id: 'mobile', label: t(language, 'mobileTab'), icon: <Smartphone className="w-4 h-4" /> },
    { id: 'about', label: t(language, 'aboutTab'), icon: <Info className="w-4 h-4" /> },
  ];

  const widgetLabels: { key: keyof HudCustomizationConfig['widgets']; ar: string; en: string }[] = [
    { key: 'radar', ar: 'الرادار والخريطة المصغّرة', en: 'Mini Radar & Nearby Pings' },
    { key: 'biomeStrip', ar: 'شريط الإقليم والموقع', en: 'Region & Biome Strip' },
    { key: 'worldClock', ar: 'الساعة واليوم والفصل', en: 'World Clock & Cycle' },
    { key: 'companionPanel', ar: 'لوحة المرافق المصغرة', en: 'Companion Mini Panel' },
    { key: 'potionsBar', ar: 'شريط الجرعات السريع', en: 'Quick Potions Strip' },
    { key: 'stanceBar', ar: 'شريط الوضعيات القتالية الثانوي', en: 'Secondary Stance Strip' },
    { key: 'mission', ar: 'صندوق المهمة الفورية', en: 'Active Mission Tracker' },
    { key: 'statusTicker', ar: 'شريط الحالة والتفاعل السفلي', en: 'Bottom Status Ticker' },
    { key: 'bossBar', ar: 'شريط صحة الزعيم', en: 'Boss Health Bar' },
    { key: 'floatingDamage', ar: 'أرقام الضرر العائمة', en: 'Floating Damage Numbers' },
    { key: 'fps', ar: 'عداد الإطارات FPS', en: 'FPS Performance Counter' },
    { key: 'controlsHint', ar: 'تلميحات الأزرار', en: 'Controls Shortcut Hints' },
  ];

  const isWidgetEnabled = (key: keyof HudCustomizationConfig['widgets']): boolean => {
    const val = hudConfig.widgets[key];
    if (key === 'fps' || key === 'controlsHint' || key === 'stanceBar') {
      return Boolean(val);
    }
    if (key === 'statusTicker') {
      return val ?? (hudConfig.hudPreset !== 'clean');
    }
    return val !== false;
  };

  const particleOptions: { id: ParticleDensity; ar: string; en: string }[] = [
    { id: 'low', ar: 'منخفضة', en: 'Low' },
    { id: 'medium', ar: 'متوسطة', en: 'Medium' },
    { id: 'high', ar: 'عالية', en: 'High' },
  ];

  const fpsOptions: (30 | 60 | 120)[] = [30, 60, 120];

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5 overflow-hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92%] landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#38BDF8]/35 bg-[#080E1B]/95 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="landscape-modal-header flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10 bg-[#0B1325]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/35 flex items-center justify-center text-[#38BDF8] shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-white truncate">
                  {t(language, 'settingsBtn')}
                </h2>
                <span dir="ltr" className="px-2 py-0.5 rounded bg-[#E6B85C]/15 border border-[#E6B85C]/35 text-[#E6B85C] text-[10px] font-mono font-bold tabular-nums shrink-0">
                  {APP_VERSION}
                </span>
              </div>
              <p className="landscape-modal-subtitle text-xs text-[#94A3B8] truncate">
                {isEn
                  ? 'Unified Graphics, Display, Audio, Language, HUD & Input Customizer'
                  : 'التحكم الموحّد بالجرافيك، دقة العرض، الصوت، اللغة، الواجهة والأزرار'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close settings' : 'إغلاق الإعدادات'}
            className="w-9 h-9 rounded-lg border border-white/10 bg-white/5 hover:bg-white/15 text-[#CBD5E1] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="landscape-modal-tabs flex items-center gap-1.5 px-5 py-3 border-b border-white/10 bg-[#0A1120] overflow-x-auto no-scrollbar">
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#38BDF8] text-[#06101E]'
                    : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="landscape-modal-body flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'display' && (
            <div className="space-y-5">
              {/* Detected GPU Info */}
              <div className="isekai-card p-3.5 rounded-xl border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 text-[#CBD5E1]">
                  <Cpu className="w-4 h-4 text-[#38BDF8] shrink-0" />
                  <span>
                    {isEn ? 'Detected GPU:' : 'بطاقة الرسوميات المكتشفة:'}{' '}
                    <strong className="text-white">{cap.rendererName || 'Browser GPU'}</strong>
                  </span>
                </div>
                <span className="text-[#94A3B8] tabular-nums">
                  {cap.version > 0
                    ? `WebGL ${cap.version} ${cap.isSoftwareGl ? '(Software)' : '(Hardware)'}`
                    : 'Canvas2D Only'}
                </span>
              </div>

              {/* Engine & Quality */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-3">
                  <div className="text-xs font-black text-[#38BDF8]">
                    {isEn ? 'Render Engine' : 'محرك التصيير (Engine)'}
                  </div>
                  <div className="space-y-2">
                    {RENDER_ENGINE_OPTIONS.map((opt) => {
                      const active = renderEngine === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeRenderEngine(opt.id)}
                          className={`w-full text-start p-3 rounded-lg border transition-colors ${
                            active
                              ? 'border-[#38BDF8] bg-[#38BDF8]/12 text-white'
                              : 'border-white/10 bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                          }`}
                        >
                          <div className="text-xs font-bold">{isEn ? opt.labelEn : opt.label}</div>
                          <div className="text-[11px] text-[#94A3B8] mt-0.5">
                            {isEn ? opt.descEn : opt.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-3">
                  <div className="text-xs font-black text-[#E6B85C]">
                    {isEn ? 'Graphics Quality Preset' : 'مستوى الجودة الرسومية'}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {QUALITY_LEVELS.map((q) => {
                      const active = quality === q.id;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => onChangeQuality(q.id)}
                          className={`p-2.5 rounded-lg border text-start transition-colors ${
                            active
                              ? 'border-[#E6B85C] bg-[#E6B85C]/15 text-white'
                              : 'border-white/10 bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                          }`}
                        >
                          <div className="text-xs font-black whitespace-nowrap">
                            {isEn ? q.labelEn : q.label}
                          </div>
                          <div className="text-[10px] text-[#94A3B8] mt-0.5 line-clamp-2">
                            {isEn ? q.shortDescEn : q.shortDesc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Camera Mode */}
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-black text-white">
                  <Camera className="w-4 h-4 text-[#38BDF8]" />
                  <span>{isEn ? 'Default Combat Camera Angle' : 'زاوية الكاميرا الافتراضية'}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {CAMERA_MODES.map((cam) => {
                    const active = cameraView === cam.id;
                    return (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => onChangeCamera?.(cam.id)}
                        className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-[#38BDF8] text-[#06101E]'
                            : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10 border border-white/10'
                        }`}
                      >
                        {isEn ? cam.en : cam.ar}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fine-Grain Display Sliders */}
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white">
                    {isEn ? 'Advanced Display & Performance Controls' : 'ضبط العرض الدقيق والأداء'}
                  </span>
                  <button
                    type="button"
                    onClick={onResetDisplaySettings}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#CBD5E1] whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Reset Display' : 'استعادة الافتراضي'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">{t(language, 'resolutionScale')}</span>
                      <span className="font-mono text-[#38BDF8] tabular-nums">
                        {displaySettings.resolutionScale.toFixed(2)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={1.5}
                      step={0.05}
                      value={displaySettings.resolutionScale}
                      onChange={(e) =>
                        patchDisplay({ resolutionScale: Number(e.target.value) })
                      }
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">{t(language, 'fovLabel')}</span>
                      <span className="font-mono text-[#38BDF8] tabular-nums">
                        {displaySettings.fov}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={48}
                      max={82}
                      step={1}
                      value={displaySettings.fov}
                      onChange={(e) => patchDisplay({ fov: Number(e.target.value) })}
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">{t(language, 'cameraDistLabel')}</span>
                      <span className="font-mono text-[#38BDF8] tabular-nums">
                        {displaySettings.cameraDistance.toFixed(2)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.75}
                      max={1.45}
                      step={0.05}
                      value={displaySettings.cameraDistance}
                      onChange={(e) =>
                        patchDisplay({ cameraDistance: Number(e.target.value) })
                      }
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">{t(language, 'bloomLabel')}</span>
                      <span className="font-mono text-[#E6B85C] tabular-nums">
                        {Math.round(displaySettings.bloomIntensity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1.5}
                      step={0.05}
                      value={displaySettings.bloomIntensity}
                      onChange={(e) =>
                        patchDisplay({ bloomIntensity: Number(e.target.value) })
                      }
                      className="w-full accent-[#E6B85C]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-2">
                    <div className="text-xs font-bold text-[#CBD5E1]">
                      {t(language, 'particleLabel')}
                    </div>
                    <div className="flex gap-1.5">
                      {particleOptions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => patchDisplay({ particleDensity: opt.id })}
                          className={`flex-1 py-1.5 rounded text-xs font-bold transition-colors ${
                            displaySettings.particleDensity === opt.id
                              ? 'bg-[#38BDF8] text-[#06101E]'
                              : 'bg-black/30 text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          {isEn ? opt.en : opt.ar}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-2">
                    <div className="text-xs font-bold text-[#CBD5E1]">
                      {t(language, 'fpsLimitLabel')}
                    </div>
                    <div className="flex gap-1.5">
                      {fpsOptions.map((fps) => (
                        <button
                          key={fps}
                          type="button"
                          onClick={() => patchDisplay({ fpsLimit: fps })}
                          className={`flex-1 py-1.5 rounded text-xs font-mono font-bold tabular-nums transition-colors ${
                            displaySettings.fpsLimit === fps
                              ? 'bg-[#E6B85C] text-[#06101E]'
                              : 'bg-black/30 text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          {fps}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-[#CBD5E1]">
                      {t(language, 'shadowsLabel')}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patchDisplay({ shadowsEnabled: !displaySettings.shadowsEnabled })
                      }
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-black whitespace-nowrap shrink-0 transition-colors ${
                        displaySettings.shadowsEnabled
                          ? 'bg-emerald-500 text-[#052e16]'
                          : 'bg-white/10 text-[#94A3B8]'
                      }`}
                    >
                      {displaySettings.shadowsEnabled
                        ? isEn
                          ? 'Enabled'
                          : 'مفعّلة'
                        : isEn
                        ? 'Off'
                        : 'معطلة'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'audio_lang' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-4">
                <div className="flex items-center gap-2 text-xs font-black text-[#38BDF8]">
                  <Globe className="w-4 h-4" />
                  <span>{isEn ? 'Interface Language' : 'لغة الواجهة والقوائم'}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onChangeLanguage?.('ar')}
                    className={`p-3 rounded-xl border text-start transition-colors ${
                      language === 'ar'
                        ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                    }`}
                  >
                    <div className="text-sm font-black">العربية</div>
                    <div className="text-[11px] text-[#94A3B8]">اتجاه يمين-ليسار (RTL)</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeLanguage?.('en')}
                    className={`p-3 rounded-xl border text-start transition-colors ${
                      language === 'en'
                        ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                    }`}
                  >
                    <div className="text-sm font-black">English</div>
                    <div className="text-[11px] text-[#94A3B8]">Left-to-Right (LTR)</div>
                  </button>
                </div>

                {onToggleSystemTheme && (
                  <div className="pt-3 border-t border-white/10 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-black text-[#E6B85C]">
                      <Palette className="w-4 h-4" />
                      <span>{isEn ? 'System Interface Theme' : 'سمة واجهة النظام والألوان'}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (systemTheme !== 'royal_cyan') onToggleSystemTheme();
                        }}
                        className={`p-3 rounded-xl border text-start transition-colors ${
                          systemTheme === 'royal_cyan'
                            ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                            : 'border-white/10 bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                        }`}
                      >
                        <div className="text-xs font-black">{t(language, 'themeRoyal')}</div>
                        <div className="text-[10px] text-[#94A3B8]">
                          {isEn ? 'Azure & Gold Aura' : 'سماوي ملكي وذهبي'}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (systemTheme !== 'crimson_abyss') onToggleSystemTheme();
                        }}
                        className={`p-3 rounded-xl border text-start transition-colors ${
                          systemTheme === 'crimson_abyss'
                            ? 'border-[#A855F7] bg-[#A855F7]/15 text-white'
                            : 'border-white/10 bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                        }`}
                      >
                        <div className="text-xs font-black">{t(language, 'themeAbyss')}</div>
                        <div className="text-[10px] text-[#94A3B8]">
                          {isEn ? 'Violet & Crimson Shadow' : 'بنفسجي وياقوتي قرمزي'}
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-black text-[#E6B85C]">
                    <Volume2 className="w-4 h-4" />
                    <span>{isEn ? 'Audio Mixer' : 'ضبط الصوت والمؤثرات'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleSound}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black whitespace-nowrap shrink-0 ${
                      soundEnabled
                        ? 'bg-emerald-500 text-[#052e16]'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    }`}
                  >
                    {soundEnabled
                      ? isEn
                        ? 'Sound On'
                        : 'الصوت مفعّل'
                      : isEn
                      ? 'Muted'
                      : 'مكتوم'}
                  </button>
                </div>

                <label className="block space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#CBD5E1]">{t(language, 'sfxVolLabel')}</span>
                    <span className="font-mono text-[#38BDF8] tabular-nums">
                      {Math.round(displaySettings.sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={displaySettings.sfxVolume}
                    onChange={(e) =>
                      patchDisplay({ sfxVolume: Number(e.target.value) })
                    }
                    className="w-full accent-[#38BDF8]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#CBD5E1]">{t(language, 'ambientVolLabel')}</span>
                    <span className="font-mono text-[#E6B85C] tabular-nums">
                      {Math.round(displaySettings.ambientVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={displaySettings.ambientVolume}
                    onChange={(e) =>
                      patchDisplay({ ambientVolume: Number(e.target.value) })
                    }
                    className="w-full accent-[#E6B85C]"
                  />
                </label>
              </div>
            </div>
          )}

          {tab === 'hud' && (() => {
            const activePreset = hudConfig.hudPreset ?? 'clean';
            const activeDesktopPreset: DesktopLayoutPreset =
              hudConfig.desktopPreset ??
              (activePreset === 'tactical_pro'
                ? 'tactical_focus'
                : activePreset === 'balanced'
                ? 'classic_corner'
                : 'minimal_arpg');
            const cleanHubEnabled = hudConfig.cleanHubMode !== false;
            const compactCardEnabled = hudConfig.compactPlayerCard ?? (activePreset !== 'tactical_pro');
            const compactDockEnabled = hudConfig.compactBottomBar ?? (activePreset !== 'tactical_pro');
            const onboardingHintsEnabled = hudConfig.showOnboardingHints !== false;
            const textScale = hudConfig.uiTextScale ?? 1;
            const pinnedList = (
              hudConfig.pinnedTacticalActions && hudConfig.pinnedTacticalActions.length > 0
                ? hudConfig.pinnedTacticalActions
                : DEFAULT_PINNED_TACTICAL_ACTIONS
            );

            const togglePinnedAction = (actionId: TacticalQuickActionId) => {
              const exists = pinnedList.includes(actionId);
              if (exists) {
                patchHud({
                  pinnedTacticalActions: pinnedList.filter((id) => id !== actionId),
                });
              } else {
                const next = [...pinnedList, actionId].slice(-4);
                patchHud({ pinnedTacticalActions: next });
              }
            };

            return (
            <div className="space-y-4">
              {/* Per-Device Customization Switcher */}
              <div className="isekai-card p-3.5 rounded-xl border border-emerald-400/30 bg-emerald-500/5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {deviceMode === 'mobile' ? (
                    <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Monitor className="w-4 h-4 text-[#38BDF8] shrink-0" />
                  )}
                  <div>
                    <div className="text-xs font-black text-white">
                      {isEn
                        ? 'Per-Device Independent Profiles (PC & Mobile)'
                        : 'تخصيص مستقل لكل جهاز (الحاسوب والهاتف)'}
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">
                      {isEn
                        ? 'Your Desktop HUD deck and Mobile Touch thumb layout are stored independently so each screen feels native.'
                        : 'إعدادات واجهة الحاسوب وأزرار اللمس للهاتف تُحفظ وتُضبط بشكل مستقل تماماً لتناسب شاشة كل جهاز.'}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeDeviceMode?.('desktop')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black whitespace-nowrap cursor-pointer ${
                      deviceMode === 'desktop'
                        ? 'bg-[#38BDF8] text-[#06101E]'
                        : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                    }`}
                  >
                    {isEn ? 'Desktop Profile' : 'ملف الحاسوب'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeDeviceMode?.('mobile');
                      setTab('mobile');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black whitespace-nowrap cursor-pointer ${
                      deviceMode === 'mobile'
                        ? 'bg-emerald-400 text-[#052E16]'
                        : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                    }`}
                  >
                    {isEn ? 'Mobile Touch Profile' : 'ملف الهاتف واللمس'}
                  </button>
                </div>
              </div>

              {/* Desktop ARPG Combat Layout Selector */}
              <div className="isekai-card p-4 rounded-xl border border-[#E6B85C]/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-[#E6B85C]">
                      {isEn ? 'Desktop Combat HUD Style' : 'تصميم واجهة القتال على الحاسوب'}
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">
                      {isEn
                        ? 'Choose between Minimal ARPG (Genshin/WuWa center deck), Balanced Corners, or Full Tactical Focus.'
                        : 'اختر بين طراز ARPG الحديث النقي في المنتصف أو الزوايا المتوازنة أو التركيز التكتيكي الكامل.'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {DESKTOP_LAYOUT_OPTIONS.map((opt) => {
                    const active = activeDesktopPreset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          patchHud({
                            desktopPreset: opt.id,
                            desktopDockAlign: opt.id === 'minimal_arpg' ? 'center' : 'split_corners',
                          })
                        }
                        className={`p-3 rounded-xl border text-start transition-colors cursor-pointer ${
                          active
                            ? 'border-[#E6B85C] bg-[#E6B85C]/15 text-white shadow-[0_0_20px_rgba(230,184,92,0.12)]'
                            : 'border-white/10 bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black">{isEn ? opt.en : opt.ar}</span>
                          {active && <Check className="w-4 h-4 text-[#E6B85C] shrink-0" />}
                        </div>
                        <p className="text-[11px] text-[#94A3B8] mt-1 leading-relaxed">
                          {isEn ? opt.descEn : opt.descAr}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* UI Cleanliness & Layout Presets */}
              <div className="isekai-card p-4 rounded-xl border border-[#38BDF8]/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-[#38BDF8]">
                      {isEn ? 'UI & HUD Cleanliness Mode' : 'أوضاع تنظيم الواجهة وتقليل التكدس'}
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">
                      {isEn
                        ? 'Switch instantly between Clean Ergonomic Mode, Balanced, or Full Tactical Pro.'
                        : 'اختر فوراً بين وضع التحسين المبسّط أو المتوازن أو العرض التكتيكي الكامل.'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onResetHudConfig}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#CBD5E1] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Reset Defaults' : 'إعادة الضبط الافتراضي'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {HUD_PRESET_OPTIONS.map((opt) => {
                    const active = activePreset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeHudConfig(applyHudPresetConfig(hudConfig, opt.id))}
                        className={`p-3 rounded-xl border text-start transition-colors cursor-pointer ${
                          active
                            ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white shadow-[0_0_20px_rgba(56,189,248,0.12)]'
                            : 'border-white/10 bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black">{isEn ? opt.en : opt.ar}</span>
                          {active && <Check className="w-4 h-4 text-[#38BDF8] shrink-0" />}
                        </div>
                        <p className="text-[11px] text-[#94A3B8] mt-1 leading-relaxed">
                          {isEn ? opt.descEn : opt.descAr}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scale, Text Size & Ergonomics */}
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-4">
                <div className="text-xs font-black text-white">
                  {isEn ? 'HUD Scale, Font Size & Ergonomic Controls' : 'حجم الواجهة والخط والتحكم المريح'}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">{isEn ? 'HUD Scale' : 'حجم عناصر القتال'}</span>
                      <span className="font-mono text-[#38BDF8] tabular-nums">
                        {Math.round(hudConfig.hudScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.75}
                      max={1.25}
                      step={0.05}
                      value={hudConfig.hudScale}
                      onChange={(e) => patchHud({ hudScale: Number(e.target.value) })}
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">{isEn ? 'UI Text Scale' : 'حجم خط الواجهة'}</span>
                      <span className="font-mono text-[#A78BFA] tabular-nums">
                        {Math.round(textScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.88}
                      max={1.18}
                      step={0.02}
                      value={textScale}
                      onChange={(e) => patchHud({ uiTextScale: Number(e.target.value) })}
                      className="w-full accent-[#A78BFA]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Console Opacity' : 'شفافية الشريط السفلي'}
                      </span>
                      <span className="font-mono text-[#38BDF8] tabular-nums">
                        {Math.round(hudConfig.hudOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={1}
                      step={0.05}
                      value={hudConfig.hudOpacity}
                      onChange={(e) => patchHud({ hudOpacity: Number(e.target.value) })}
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Top HUD Opacity' : 'شفافية الشريط العلوي'}
                      </span>
                      <span className="font-mono text-[#38BDF8] tabular-nums">
                        {Math.round((hudConfig.topHudOpacity ?? hudConfig.hudOpacity) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={1}
                      step={0.05}
                      value={hudConfig.topHudOpacity ?? hudConfig.hudOpacity}
                      onChange={(e) => patchHud({ topHudOpacity: Number(e.target.value) })}
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Mini Radar Scale' : 'حجم الخريطة المصغرة'}
                      </span>
                      <span className="font-mono text-[#34D399] tabular-nums">
                        {Math.round((hudConfig.radarScale ?? 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.75}
                      max={1.4}
                      step={0.05}
                      value={hudConfig.radarScale ?? 1}
                      onChange={(e) => patchHud({ radarScale: Number(e.target.value) })}
                      className="w-full accent-[#34D399]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Camera Sensitivity' : 'حساسية الكاميرا'}
                      </span>
                      <span className="font-mono text-[#E6B85C] tabular-nums">
                        {(hudConfig.cameraSensitivity ?? 1).toFixed(2)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={2}
                      step={0.05}
                      value={hudConfig.cameraSensitivity ?? 1}
                      onChange={(e) =>
                        patchHud({ cameraSensitivity: Number(e.target.value) })
                      }
                      className="w-full accent-[#E6B85C]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => patchHud({ cleanHubMode: !cleanHubEnabled })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      cleanHubEnabled
                        ? 'border-emerald-400/60 bg-emerald-500/12 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {isEn ? 'Clean Hub & Menu Mode' : 'وضع المركز النظيف (تقليل الأزرار)'}
                    </span>
                    <span className="text-xs font-black shrink-0">
                      {cleanHubEnabled ? (isEn ? 'ON' : 'مفعّل') : isEn ? 'OFF' : 'معطّل'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patchHud({ compactPlayerCard: !compactCardEnabled })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      compactCardEnabled
                        ? 'border-[#38BDF8]/60 bg-[#38BDF8]/12 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {isEn ? 'Compact Hero Card' : 'بطاقة بطل مضغوطة'}
                    </span>
                    <span className="text-xs font-black shrink-0">
                      {compactCardEnabled ? (isEn ? 'ON' : 'مفعّل') : isEn ? 'OFF' : 'معطّل'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patchHud({ compactBottomBar: !compactDockEnabled })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      compactDockEnabled
                        ? 'border-[#38BDF8]/60 bg-[#38BDF8]/12 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {isEn ? 'Compact Skill Dock' : 'شريط مهارات سفلي مضغوط'}
                    </span>
                    <span className="text-xs font-black shrink-0">
                      {compactDockEnabled ? (isEn ? 'ON' : 'مفعّل') : isEn ? 'OFF' : 'معطّل'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patchHud({ zenMode: !hudConfig.zenMode })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      hudConfig.zenMode
                        ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {isEn ? 'Zen Cinema Mode [H]' : 'وضع الهدوء السينمائي [H]'}
                    </span>
                    <span className="text-xs font-black shrink-0">
                      {hudConfig.zenMode ? (isEn ? 'ON' : 'مفعّل') : isEn ? 'OFF' : 'معطّل'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      patchHud({ autoDrinkHeal: !(hudConfig.autoDrinkHeal ?? true) })
                    }
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      hudConfig.autoDrinkHeal ?? true
                        ? 'border-emerald-400/50 bg-emerald-500/12 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {isEn
                        ? 'Auto-Drink Heal (<28% HP)'
                        : 'شرب الشفاء تلقائياً (<28% صحة)'}
                    </span>
                    <span className="text-xs font-black shrink-0">
                      {hudConfig.autoDrinkHeal ?? true
                        ? isEn
                          ? 'ON'
                          : 'مفعّل'
                        : isEn
                        ? 'OFF'
                        : 'معطّل'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patchHud({ showOnboardingHints: !onboardingHintsEnabled })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      onboardingHintsEnabled
                        ? 'border-[#E6B85C]/50 bg-[#E6B85C]/12 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {isEn
                        ? '3-Step Explorer Hints'
                        : 'دليل الاستكشاف الخفيف (3 خطوات)'}
                    </span>
                    <span className="text-xs font-black shrink-0">
                      {onboardingHintsEnabled
                        ? isEn
                          ? 'ON'
                          : 'مفعّل'
                        : isEn
                        ? 'OFF'
                        : 'معطّل'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Pinned Quick Tactical Actions */}
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-[#E6B85C]">
                      {isEn ? 'Pinned Quick-Action Slots (Max 4)' : 'الأزرار التكتيكية المثبتة خارج الدرج (حتى 4)'}
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">
                      {isEn
                        ? 'Choose which quick actions stay directly visible on your bar. All other tools remain neatly inside the [+] Tactical Drawer.'
                        : 'اختر الأزرار التي تريد بقاءها مباشرة على الشريط؛ وتبقى بقية الأدوات منظمة داخل درج [+] التكتيكي.'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      patchHud({ pinnedTacticalActions: [...DEFAULT_PINNED_TACTICAL_ACTIONS] })
                    }
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-[#CBD5E1] cursor-pointer"
                  >
                    {isEn ? 'Default Pins' : 'التثبيت الافتراضي'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {TACTICAL_ACTION_CATALOG.map((act) => {
                    const isPinned = pinnedList.includes(act.id);
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => togglePinnedAction(act.id)}
                        className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-2 text-xs font-bold transition-colors cursor-pointer ${
                          isPinned
                            ? 'border-[#E6B85C] bg-[#E6B85C]/15 text-[#FDE68A]'
                            : 'border-white/10 bg-white/5 text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        <span className="truncate">{isEn ? act.en : act.ar}</span>
                        <span className="text-[10px] font-black shrink-0">
                          {isPinned ? (isEn ? 'Pinned' : 'مثبت') : (isEn ? 'Drawer' : 'بالدرج')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* All Combat Widgets */}
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-3">
                <div className="text-xs font-black text-white">
                  {isEn ? 'Visible Combat & World Elements (13)' : 'إظهار وإخفاء عناصر الواجهة والعالم (13 عنصراً)'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {widgetLabels.map((w) => {
                    const enabled = isWidgetEnabled(w.key);
                    return (
                      <button
                        key={w.key}
                        type="button"
                        onClick={() =>
                          onChangeHudConfig({
                            ...hudConfig,
                            widgets: {
                              ...hudConfig.widgets,
                              [w.key]: !enabled,
                            },
                          })
                        }
                        className={`p-3 rounded-lg border flex items-center justify-between gap-2 text-xs font-bold transition-colors cursor-pointer ${
                          enabled
                            ? 'border-[#38BDF8]/45 bg-[#38BDF8]/10 text-white'
                            : 'border-white/10 bg-white/5 text-[#94A3B8]'
                        }`}
                      >
                        <span className="truncate">{isEn ? w.en : w.ar}</span>
                        <span className={enabled ? 'text-[#38BDF8]' : 'text-[#64748B]'}>
                          {enabled ? (isEn ? 'Shown' : 'ظاهر') : isEn ? 'Hidden' : 'مخفي'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            );
          })()}

          {tab === 'keys' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#94A3B8]">
                  {listeningAction
                    ? isEn
                      ? 'Press any key on your keyboard now (ESC to cancel)...'
                      : 'اضغط على أي زر في لوحة المفاتيح الآن (أو ESC للإلغاء)...'
                    : isEn
                    ? 'Click any action to rebind its keyboard key. Conflicts swap automatically.'
                    : 'انقر على أي أمر لتغيير مفتاحه. يتم تبديل التعارضات تلقائياً.'}
                </p>
                <button
                  type="button"
                  onClick={onResetKeyBindings}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#CBD5E1] whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Reset Key Bindings' : 'إعادة الأزرار الافتراضية'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {KEY_ACTION_LABELS.map((item) => {
                  const isListening = listeningAction === item.id;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
                    >
                      <span className="text-xs font-bold text-[#E2E8F0] truncate">
                        {isEn ? item.labelEn : item.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setListeningAction(isListening ? null : item.id)}
                        className={`min-w-[84px] min-h-[36px] px-3 py-1.5 rounded-lg font-mono text-xs font-black whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          isListening
                            ? 'bg-[#F59E0B] text-[#090D16] ring-2 ring-[#FDE68A]/70'
                            : 'bg-[#0D1628] border border-[#38BDF8]/35 text-[#38BDF8] hover:border-[#38BDF8]'
                        }`}
                      >
                        {isListening
                          ? isEn
                            ? 'Press...'
                            : 'اضغط...'
                          : formatKeyCodeLabel(keyBindings[item.id], language)}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'mobile' && (() => {
            const joyScale = hudConfig.joystickScale ?? hudConfig.mobileButtonsScale ?? 1;
            const skScale = hudConfig.skillsScale ?? hudConfig.mobileButtonsScale ?? 1;
            const btnScale = hudConfig.mobileButtonsScale ?? 1;
            const atkScale = hudConfig.attackScale ?? 1;
            const rScale = hudConfig.radarScale ?? 1;
            const tOpacity = hudConfig.touchOpacity ?? hudConfig.hudOpacity ?? 0.94;
            const topOpacity = hudConfig.topHudOpacity ?? hudConfig.hudOpacity ?? 0.92;
            const btnGap = hudConfig.touchButtonsGap ?? 6;
            const btnShape = hudConfig.touchButtonShape ?? 'rounded';
            const labelMode = hudConfig.touchLabelMode ?? 'compact';
            const cdStyle = hudConfig.touchCooldownStyle ?? 'timer_bar';
            const touchCamSens = hudConfig.touchCameraSensitivity ?? hudConfig.cameraSensitivity ?? 1;
            const deadzone = hudConfig.joystickDeadzone ?? 0.08;
            const swapSides = Boolean(hudConfig.swapTouchSides);
            const joyMode = hudConfig.joystickMode ?? 'fixed';
            const padLayout = hudConfig.actionPadLayout ?? 'rows';
            const autoLock = hudConfig.autoLockOnAttack ?? true;
            const sprintToggle = hudConfig.sprintToggleMode ?? true;
            const showQuickHeal = hudConfig.mobileShowQuickPotions !== false;
            const showDeckBtns = hudConfig.mobileShowDeckButtons !== false;
            const showLockChip = hudConfig.mobileShowLockButton !== false;
            const showSprintChip = hudConfig.mobileShowSprintButton !== false;
            const hapticOn = hudConfig.hapticFeedback !== false;
            const skillsOff = hudConfig.skillsOffset ?? { x: 0, y: 0 };
            const actionsOff = hudConfig.actionsOffset ?? { x: 0, y: 0 };

            const clampOff = (v: number) => Math.max(-200, Math.min(200, Math.round(v)));
            const startPreviewDrag = (
              target: 'joystick' | 'skills' | 'actions',
              e: React.PointerEvent<HTMLDivElement>
            ) => {
              e.stopPropagation();
              setPreviewSelectedZone(target);
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              const orig =
                target === 'joystick'
                  ? hudConfig.joystickOffset
                  : target === 'skills'
                    ? skillsOff
                    : actionsOff;
              previewDragRef.current = {
                target,
                startX: e.clientX,
                startY: e.clientY,
                origX: orig.x,
                origY: orig.y,
              };
            };
            const movePreviewDrag = (e: React.PointerEvent<HTMLDivElement>) => {
              const st = previewDragRef.current;
              if (!st.target) return;
              e.stopPropagation();
              const scaleFactor = 1.65;
              const nextX = clampOff(st.origX + (e.clientX - st.startX) * scaleFactor);
              const nextY = clampOff(st.origY + (e.clientY - st.startY) * scaleFactor);
              if (st.target === 'joystick') {
                patchHud({ joystickOffset: { x: nextX, y: nextY } });
              } else if (st.target === 'skills') {
                patchHud({ skillsOffset: { x: nextX, y: nextY } });
              } else {
                patchHud({ actionsOffset: { x: nextX, y: nextY } });
              }
            };
            const endPreviewDrag = () => {
              previewDragRef.current.target = null;
            };

            const nudgeSelectedZone = (dx: number, dy: number) => {
              if (previewSelectedZone === 'joystick') {
                patchHud({
                  joystickOffset: {
                    x: clampOff(hudConfig.joystickOffset.x + dx),
                    y: clampOff(hudConfig.joystickOffset.y + dy),
                  },
                });
              } else if (previewSelectedZone === 'skills') {
                patchHud({
                  skillsOffset: {
                    x: clampOff(skillsOff.x + dx),
                    y: clampOff(skillsOff.y + dy),
                  },
                });
              } else {
                patchHud({
                  actionsOffset: {
                    x: clampOff(actionsOff.x + dx),
                    y: clampOff(actionsOff.y + dy),
                  },
                });
              }
            };

            const resetSelectedZoneOffset = () => {
              if (previewSelectedZone === 'joystick') {
                patchHud({ joystickOffset: { x: 0, y: 0 } });
              } else if (previewSelectedZone === 'skills') {
                patchHud({ skillsOffset: { x: 0, y: 0 } });
              } else {
                patchHud({ actionsOffset: { x: 0, y: 0 } });
              }
            };

            const currentZoneOffset =
              previewSelectedZone === 'joystick'
                ? hudConfig.joystickOffset
                : previewSelectedZone === 'skills'
                  ? skillsOff
                  : actionsOff;

            const presetsMeta: { id: MobileLayoutPreset; ar: string; en: string }[] = [
              { id: 'standard', ar: 'قياسي متوازن', en: 'Standard' },
              { id: 'compact', ar: 'مضغوط صغير', en: 'Compact' },
              { id: 'spread', ar: 'موزّع واسع', en: 'Spread' },
              { id: 'moba_arc', ar: 'قوس MOBA', en: 'MOBA Arc' },
              { id: 'ergonomic', ar: 'مريح لليدين', en: 'Ergonomic' },
              { id: 'claw_4finger', ar: 'قبضة 4 أصابع', en: '4-Finger Claw' },
            ];

            const previewBtnRadius =
              btnShape === 'circle'
                ? 'rounded-full'
                : btnShape === 'sharp'
                  ? 'rounded-sm'
                  : 'rounded';

            return (
            <div className="space-y-4">
              {/* Device Mode + Live Combat 3-Pad Arranger CTA */}
              <div className="isekai-card p-4 rounded-xl border border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Gamepad2 className="w-4 h-4 text-[#38BDF8]" />
                  <div>
                    <div className="text-xs font-black text-white">
                      {isEn ? 'Input Device Mode' : 'نمط جهاز التحكم'}
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">
                      {isEn
                        ? 'Desktop shows spacious PC HUD; Mobile unlocks granular 3-pad touch customization & Landscape Mode.'
                        : 'الحاسوب يعرض واجهة واسعة مريحة؛ الهاتف يفتح التخصيص الدقيق لـ 3 مجموعات لمس مع دعم الوضع الأفقي الكامل.'}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeDeviceMode?.('desktop')}
                    className={`px-3 py-2 rounded-lg text-xs font-black whitespace-nowrap cursor-pointer ${
                      deviceMode === 'desktop'
                        ? 'bg-[#38BDF8] text-[#06101E]'
                        : 'bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    {isEn ? 'Desktop' : 'حاسوب'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeDeviceMode?.('mobile')}
                    className={`px-3 py-2 rounded-lg text-xs font-black whitespace-nowrap cursor-pointer ${
                      deviceMode === 'mobile'
                        ? 'bg-[#38BDF8] text-[#06101E]'
                        : 'bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    {isEn ? 'Mobile Touch' : 'هاتف لمسي'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLandscape?.()}
                    className={`px-3 py-2 rounded-lg text-xs font-black whitespace-nowrap cursor-pointer ${
                      landscapeLocked
                        ? 'bg-[#E6B85C] text-[#06101E]'
                        : 'bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    {landscapeLocked
                      ? isEn
                        ? 'Landscape On'
                        : 'الوضع الأفقي مفعّل'
                      : isEn
                      ? 'Landscape Off'
                      : 'الوضع الأفقي'}
                  </button>
                  {onOpenTouchLayoutEditor && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenTouchLayoutEditor();
                      }}
                      className="px-3 py-2 rounded-lg text-xs font-black bg-emerald-500 text-[#052e16] hover:bg-emerald-400 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Move className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Live 3-Pad Editor' : 'محرر 3 مجموعات المباشر'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Interactive 3-Pad Touch Layout Preview + Pixel Nudge */}
              <div className="isekai-card p-4 rounded-xl border border-[#38BDF8]/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-black text-white">
                    <Move className="w-4 h-4 text-[#38BDF8]" />
                    <span>
                      {isEn
                        ? '3-Zone Interactive Touch Preview (Drag Stick, Skills, or Actions)'
                        : 'معاينة التخصيص الدقيقة (اسحب العصا أو المهارات أو أزرار القتال منفصلة)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewOrientation('landscape')}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                        previewOrientation === 'landscape'
                          ? 'bg-[#38BDF8] text-[#06101E]'
                          : 'bg-white/5 text-[#94A3B8]'
                      }`}
                    >
                      {isEn ? 'Landscape' : 'أفقي'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewOrientation('portrait')}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                        previewOrientation === 'portrait'
                          ? 'bg-[#38BDF8] text-[#06101E]'
                          : 'bg-white/5 text-[#94A3B8]'
                      }`}
                    >
                      {isEn ? 'Portrait' : 'عمودي'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patchHud({
                          mobilePreset: 'standard',
                          joystickOffset: { ...DEFAULT_HUD_CONFIG.joystickOffset },
                          skillsOffset: { x: 0, y: 0 },
                          actionsOffset: { ...DEFAULT_HUD_CONFIG.actionsOffset },
                          joystickScale: 1,
                          skillsScale: 1,
                          mobileButtonsScale: 1,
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
                          actionPadLayout: 'rows',
                          mobileShowQuickPotions: true,
                          mobileShowDeckButtons: true,
                          mobileShowLockButton: true,
                          mobileShowSprintButton: true,
                          hapticFeedback: true,
                        })
                      }
                      className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-[11px] font-bold text-[#CBD5E1] flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isEn ? 'Reset All' : 'تصفير الكل'}</span>
                    </button>
                  </div>
                </div>

                {/* Preview Canvas */}
                <div className="flex flex-col md:flex-row items-center justify-center gap-4">
                  <div
                    dir="ltr"
                    onPointerMove={movePreviewDrag}
                    onPointerUp={endPreviewDrag}
                    onPointerCancel={endPreviewDrag}
                    className={`relative rounded-xl border border-white/20 bg-gradient-to-b from-[#0C172B] via-[#091220] to-[#070B14] overflow-hidden select-none touch-none shrink-0 ${
                      previewOrientation === 'landscape'
                        ? 'w-full max-w-[450px] h-[205px]'
                        : 'w-[235px] h-[305px]'
                    }`}
                  >
                    {/* Faint Alignment Grid */}
                    <div
                      className="absolute inset-0 pointer-events-none opacity-20"
                      style={{
                        backgroundImage:
                          'linear-gradient(to right, rgba(56,189,248,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.22) 1px, transparent 1px)',
                        backgroundSize: '28px 28px',
                      }}
                    />

                    {/* Mock Top Bar Reflecting topHudOpacity & radarScale */}
                    <div
                      style={{ opacity: topOpacity }}
                      className="absolute top-2 inset-x-2 flex items-start justify-between pointer-events-none"
                    >
                      <div className="flex items-start gap-1">
                        <div className="px-2 py-1 rounded bg-[#0B101D] border border-[#E6B85C]/40 text-[8.5px] font-mono text-[#E6B85C]">
                          HP 100%
                        </div>
                        <div
                          style={{
                            width: `${Math.round(22 * rScale)}px`,
                            height: `${Math.round(22 * rScale)}px`,
                          }}
                          className="rounded-full bg-[#0B101D] border border-[#38BDF8]/50 flex items-center justify-center text-[7px] text-[#38BDF8]"
                        >
                          R
                        </div>
                      </div>
                      <div className="px-2 py-0.5 rounded bg-[#0B101D] border border-white/15 text-[8px] text-[#94A3B8]">
                        {joyMode === 'floating' ? (isEn ? 'Dynamic Stick' : 'عصا حرة') : isEn ? 'Fixed Stick' : 'عصا ثابتة'}
                      </div>
                      <div className="px-2 py-1 rounded bg-[#0B101D] border border-[#38BDF8]/40 text-[8.5px] text-[#38BDF8] flex items-center gap-1">
                        <span className="text-emerald-300 font-bold">+</span>
                        <span>⚙ ⏸</span>
                      </div>
                    </div>

                    {/* Pad 1: Draggable Joystick Preview */}
                    <div
                      onPointerDown={(e) => startPreviewDrag('joystick', e)}
                      style={{
                        opacity: tOpacity,
                        bottom: '10px',
                        ...(swapSides ? { left: '12px' } : { right: '12px' }),
                        transform: `translate(${(hudConfig.joystickOffset.x * 0.42).toFixed(1)}px, ${(
                          hudConfig.joystickOffset.y * 0.42
                        ).toFixed(1)}px) scale(${(joyScale * 0.86).toFixed(2)})`,
                        transformOrigin: swapSides ? 'bottom left' : 'bottom right',
                      }}
                      className={`absolute cursor-grab active:cursor-grabbing flex flex-col items-center gap-1 p-1 rounded-xl border border-dashed ${
                        previewSelectedZone === 'joystick'
                          ? 'border-[#FDE047] bg-[#E6B85C]/15 ring-1 ring-[#FDE047]/40'
                          : 'border-[#E6B85C]/55 bg-[#E6B85C]/5'
                      }`}
                    >
                      {(showQuickHeal || showLockChip || showSprintChip) && (
                        <div className="flex flex-nowrap gap-0.5 text-[7px] font-bold text-[#94A3B8]">
                          {showQuickHeal && (
                            <span className={`px-1 py-0.5 ${previewBtnRadius} bg-[#0B101D] border border-emerald-400/50 text-emerald-300`}>♥</span>
                          )}
                          {showLockChip && (
                            <span className={`px-1 py-0.5 ${previewBtnRadius} bg-[#0B101D] border border-amber-400/40`}>⌖</span>
                          )}
                          {showSprintChip && (
                            <span className={`px-1 py-0.5 ${previewBtnRadius} bg-[#0B101D] border border-sky-400/40`}>⚡</span>
                          )}
                        </div>
                      )}
                      <div className="w-13 h-13 rounded-full bg-[#0B101D]/90 border-2 border-[#E6B85C]/70 flex items-center justify-center relative">
                        <div className="w-6 h-6 rounded-full bg-[#E6B85C] border border-[#FEF3C7]" />
                      </div>
                    </div>

                    {/* Pad 2 & Pad 3 Independent Stack Wrapper */}
                    <div
                      style={{
                        opacity: tOpacity,
                        bottom: '10px',
                        ...(swapSides ? { right: '12px' } : { left: '12px' }),
                        gap: `${Math.max(2, Math.round(btnGap * 0.5))}px`,
                      }}
                      className={`pointer-events-none absolute flex flex-col ${swapSides ? 'items-end' : 'items-start'}`}
                    >
                      {/* Pad 2: Independent Draggable Skills Preview */}
                      <div
                        onPointerDown={(e) => startPreviewDrag('skills', e)}
                        style={{
                          transform: `translate(${(skillsOff.x * 0.42).toFixed(1)}px, ${(
                            skillsOff.y * 0.42
                          ).toFixed(1)}px) scale(${(skScale * 0.86).toFixed(2)})`,
                          transformOrigin: swapSides ? 'bottom right' : 'bottom left',
                        }}
                        className={`pointer-events-auto cursor-grab active:cursor-grabbing p-1 rounded-xl border border-dashed ${
                          previewSelectedZone === 'skills'
                            ? 'border-[#38BDF8] bg-[#38BDF8]/18 ring-1 ring-[#38BDF8]/40'
                            : 'border-[#38BDF8]/55 bg-[#38BDF8]/5'
                        }`}
                      >
                        <div className={previewOrientation === 'portrait' ? 'grid grid-cols-2 gap-0.5' : 'flex gap-0.5'}>
                          {showDeckBtns && (
                            <div className={`w-4 h-4 ${previewBtnRadius} bg-[#231B0E] border border-[#E6B85C]/60 text-[6px] flex items-center justify-center text-[#E6B85C] font-bold`}>
                              D
                            </div>
                          )}
                          {['Q', 'R', 'Z', 'X'].map((k) => (
                            <div
                              key={k}
                              className={`w-5 h-4 ${previewBtnRadius} bg-[#101A2F] border border-[#38BDF8]/60 text-[7px] flex items-center justify-center text-white font-bold`}
                            >
                              {labelMode === 'icons_only' ? '✦' : k}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Pad 3: Independent Draggable Action & Attack Preview */}
                      <div
                        onPointerDown={(e) => startPreviewDrag('actions', e)}
                        style={{
                          transform: `translate(${(actionsOff.x * 0.42).toFixed(1)}px, ${(
                            actionsOff.y * 0.42
                          ).toFixed(1)}px) scale(${(btnScale * 0.86).toFixed(2)})`,
                          transformOrigin: swapSides ? 'bottom right' : 'bottom left',
                        }}
                        className={`pointer-events-auto cursor-grab active:cursor-grabbing p-1 rounded-xl border border-dashed ${
                          previewSelectedZone === 'actions'
                            ? 'border-[#A78BFA] bg-[#A78BFA]/18 ring-1 ring-[#A78BFA]/40'
                            : 'border-[#A78BFA]/55 bg-[#A78BFA]/5'
                        }`}
                      >
                        {previewOrientation === 'portrait' ? (
                          <div className="space-y-0.5">
                            <div className="flex gap-1">
                              <div className={`w-4 h-4 ${previewBtnRadius} bg-[#0F2438] border border-cyan-400/60 text-[6px] flex items-center justify-center text-cyan-200`}>↑</div>
                              <div className={`w-4 h-4 ${previewBtnRadius} bg-[#121B2D] border border-white/30 text-[6px] flex items-center justify-center text-emerald-300`}>⇄</div>
                              <div className={`w-4 h-4 ${previewBtnRadius} bg-[#121B2D] border border-white/30 text-[6px] flex items-center justify-center text-slate-300`}>🛡</div>
                            </div>
                            <div className="flex items-end gap-1">
                              <div className={`w-5 h-5 ${previewBtnRadius} bg-[#16223A] border border-[#E6B85C]/65 text-[7px] flex items-center justify-center text-[#E6B85C]`}>⚡</div>
                              <div
                                style={{
                                  width: `${Math.round(26 * atkScale)}px`,
                                  height: `${Math.round(26 * atkScale)}px`,
                                }}
                                className="rounded-full bg-[#E6B85C] border border-[#FEF3C7] text-[6.5px] font-black flex items-center justify-center text-[#0A0F1A]"
                              >
                                ATK
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-end gap-1">
                            <div className={`w-4 h-4 ${padLayout === 'arc' ? '-translate-y-1 rounded-full' : previewBtnRadius} bg-[#0F2438] border border-cyan-400/60 text-[6.5px] flex items-center justify-center text-cyan-200`}>↑</div>
                            <div className={`w-4 h-4 ${padLayout === 'arc' ? '-translate-y-1.5 rounded-full' : previewBtnRadius} bg-[#121B2D] border border-white/30 text-[6.5px] flex items-center justify-center text-emerald-300`}>⇄</div>
                            <div className={`w-4 h-4 ${padLayout === 'arc' ? '-translate-y-1 rounded-full' : previewBtnRadius} bg-[#121B2D] border border-white/30 text-[6.5px] flex items-center justify-center text-slate-300`}>🛡</div>
                            <div className={`w-5 h-5 ${previewBtnRadius} bg-[#16223A] border border-[#E6B85C]/65 text-[7px] flex items-center justify-center text-[#E6B85C]`}>⚡</div>
                            <div
                              style={{
                                width: `${Math.round(26 * atkScale)}px`,
                                height: `${Math.round(26 * atkScale)}px`,
                              }}
                              className="rounded-full bg-[#E6B85C] border border-[#FEF3C7] text-[6.5px] font-black flex items-center justify-center text-[#0A0F1A]"
                            >
                              ATK
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Fine Pixel Nudge Pad & Zone Selector */}
                  <div className="flex-1 w-full max-w-[290px] bg-[#091120]/85 border border-white/10 rounded-xl p-3 space-y-2.5">
                    <div className="text-[11px] font-black text-[#F8FAFC]">
                      {isEn ? 'Select Pad to Adjust (±4px Precision)' : 'اختر المجموعة للتحريك الدقيق (±4px)'}
                    </div>
                    <div className="grid grid-cols-3 gap-1 text-[10.5px] font-black">
                      <button
                        type="button"
                        onClick={() => setPreviewSelectedZone('joystick')}
                        className={`py-1.5 px-2 rounded-lg cursor-pointer ${
                          previewSelectedZone === 'joystick'
                            ? 'bg-[#E6B85C] text-[#06101E]'
                            : 'bg-white/5 text-[#CBD5E1]'
                        }`}
                      >
                        {isEn ? 'Joystick' : 'العصا'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewSelectedZone('skills')}
                        className={`py-1.5 px-2 rounded-lg cursor-pointer ${
                          previewSelectedZone === 'skills'
                            ? 'bg-[#38BDF8] text-[#06101E]'
                            : 'bg-white/5 text-[#CBD5E1]'
                        }`}
                      >
                        {isEn ? 'Skills' : 'المهارات'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewSelectedZone('actions')}
                        className={`py-1.5 px-2 rounded-lg cursor-pointer ${
                          previewSelectedZone === 'actions'
                            ? 'bg-[#A78BFA] text-[#06101E]'
                            : 'bg-white/5 text-[#CBD5E1]'
                        }`}
                      >
                        {isEn ? 'Actions' : 'القتال'}
                      </button>
                    </div>

                    <div dir="ltr" className="text-center font-mono text-[11px] text-[#94A3B8]">
                      X: <strong className="text-white">{currentZoneOffset.x}px</strong> · Y:{' '}
                      <strong className="text-white">{currentZoneOffset.y}px</strong>
                    </div>

                    <div dir="ltr" className="grid grid-cols-3 gap-1.5 max-w-[150px] mx-auto">
                      <div />
                      <button
                        type="button"
                        onClick={() => nudgeSelectedZone(0, -4)}
                        className="h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-black cursor-pointer"
                      >
                        ↑
                      </button>
                      <div />
                      <button
                        type="button"
                        onClick={() => nudgeSelectedZone(-4, 0)}
                        className="h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-black cursor-pointer"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        onClick={resetSelectedZoneOffset}
                        title={isEn ? 'Center Zone' : 'إعادة تمركز المجموعة'}
                        className="h-8 rounded-lg bg-[#E6B85C]/20 hover:bg-[#E6B85C]/35 text-[#FDE68A] text-[10px] font-black cursor-pointer"
                      >
                        0,0
                      </button>
                      <button
                        type="button"
                        onClick={() => nudgeSelectedZone(4, 0)}
                        className="h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-black cursor-pointer"
                      >
                        →
                      </button>
                      <div />
                      <button
                        type="button"
                        onClick={() => nudgeSelectedZone(0, 4)}
                        className="h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-black cursor-pointer"
                      >
                        ↓
                      </button>
                      <div />
                    </div>
                  </div>
                </div>
              </div>

              {/* Presets, Micro Visual Styles & Touch Behaviors */}
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-4">
                <div className="text-xs font-black text-white">
                  {isEn ? 'Touch Layout Presets & Granular Visual Styling' : 'قوالب اللمس الجاهزة وأنماط الأزرار التفصيلية'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {presetsMeta.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyMobilePreset(preset.id)}
                      className={`py-2 px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                        hudConfig.mobilePreset === preset.id
                          ? 'bg-[#38BDF8] text-[#06101E]'
                          : 'bg-white/5 text-[#CBD5E1] border border-white/10 hover:bg-white/10'
                      }`}
                    >
                      {isEn ? preset.en : preset.ar}
                    </button>
                  ))}
                </div>

                {/* 3 Granular Visual Style Selectors: Button Shape, Label Density, Cooldown Display */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-white/10">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-[#CBD5E1]">
                      {isEn ? 'Button Shape Style' : 'شكل أزرار اللمس'}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'rounded', ar: 'دائري مريح', en: 'Rounded' },
                          { id: 'circle', ar: 'كروي كامل', en: 'Circle' },
                          { id: 'sharp', ar: 'حواف حادة', en: 'Sharp' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => patchHud({ touchButtonShape: opt.id })}
                          className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                            btnShape === opt.id
                              ? 'bg-[#38BDF8] text-[#06101E]'
                              : 'bg-white/5 text-[#94A3B8] hover:bg-white/10'
                          }`}
                        >
                          {isEn ? opt.en : opt.ar}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-[#CBD5E1]">
                      {isEn ? 'Button Labels Density' : 'كثافة النصوص على الأزرار'}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'full', ar: 'كامل', en: 'Full' },
                          { id: 'compact', ar: 'مختصر', en: 'Compact' },
                          { id: 'icons_only', ar: 'أيقونات', en: 'Icons' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => patchHud({ touchLabelMode: opt.id })}
                          className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                            labelMode === opt.id
                              ? 'bg-[#E6B85C] text-[#06101E]'
                              : 'bg-white/5 text-[#94A3B8] hover:bg-white/10'
                          }`}
                        >
                          {isEn ? opt.en : opt.ar}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-[#CBD5E1]">
                      {isEn ? 'Cooldown Overlay Style' : 'نمط مؤقّت الانتظار'}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'timer_bar', ar: 'شريط + ث', en: 'Bar + Sec' },
                          { id: 'big_seconds', ar: 'أرقام كبيرة', en: 'Big Sec' },
                          { id: 'minimal', ar: 'هادئ مبسط', en: 'Minimal' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => patchHud({ touchCooldownStyle: opt.id })}
                          className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                            cdStyle === opt.id
                              ? 'bg-[#A78BFA] text-[#06101E]'
                              : 'bg-white/5 text-[#94A3B8] hover:bg-white/10'
                          }`}
                        >
                          {isEn ? opt.en : opt.ar}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Behavioral & Utility Rim Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => patchHud({ swapTouchSides: !swapSides })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 cursor-pointer ${
                      swapSides
                        ? 'border-[#E6B85C] bg-[#E6B85C]/15 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-xs font-bold">
                      <ArrowLeftRight className="w-3.5 h-3.5 text-[#E6B85C]" />
                      <span>{isEn ? 'Handedness Swap' : 'عكس أماكن اليدين'}</span>
                    </span>
                    <span className="text-[11px] font-black text-[#E6B85C]">
                      {swapSides
                        ? isEn
                          ? 'Stick Left'
                          : 'العصا يساراً'
                        : isEn
                        ? 'Stick Right'
                        : 'العصا يميناً'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      patchHud({ joystickMode: joyMode === 'fixed' ? 'floating' : 'fixed' })
                    }
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 cursor-pointer ${
                      joyMode === 'floating'
                        ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-xs font-bold">
                      <Gamepad2 className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>{isEn ? 'Joystick Anchor' : 'ثبات عصا الحركة'}</span>
                    </span>
                    <span className="text-[11px] font-black text-[#38BDF8]">
                      {joyMode === 'floating'
                        ? isEn
                          ? 'Floating'
                          : 'تلقائي (عائم)'
                        : isEn
                        ? 'Fixed'
                        : 'ثابت'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      patchHud({ actionPadLayout: padLayout === 'rows' ? 'arc' : 'rows' })
                    }
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 cursor-pointer ${
                      padLayout === 'arc'
                        ? 'border-[#C084FC] bg-[#C084FC]/15 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-xs font-bold">
                      <Sparkles className="w-3.5 h-3.5 text-[#C084FC]" />
                      <span>{isEn ? 'Action Pad Shape' : 'توزيع أزرار القتال'}</span>
                    </span>
                    <span className="text-[11px] font-black text-[#C084FC]">
                      {padLayout === 'arc'
                        ? isEn
                          ? 'Ergonomic Arc'
                          : 'قوس متدرج'
                        : isEn
                        ? 'Classic Rows'
                        : 'صفوف منظمة'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patchHud({ autoLockOnAttack: !autoLock })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 cursor-pointer ${
                      autoLock
                        ? 'border-emerald-400/50 bg-emerald-500/12 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-xs font-bold">
                      <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{isEn ? 'Auto-Aim Assist' : 'توجيه تلقائي للهجوم'}</span>
                    </span>
                    <span className="text-[11px] font-black">
                      {autoLock ? (isEn ? 'ON' : 'مفعّل') : isEn ? 'OFF' : 'معطّل'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patchHud({ sprintToggleMode: !sprintToggle })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 cursor-pointer ${
                      sprintToggle
                        ? 'border-[#38BDF8]/50 bg-[#38BDF8]/12 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-xs font-bold">
                      <Shield className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>{isEn ? 'Sprint Button Mode' : 'أسلوب زر الركض'}</span>
                    </span>
                    <span className="text-[11px] font-black">
                      {sprintToggle ? (isEn ? 'Tap Toggle' : 'تبديل بنقرة') : isEn ? 'Hold' : 'ضغط مستمر'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patchHud({ hapticFeedback: !hapticOn })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 cursor-pointer ${
                      hapticOn
                        ? 'border-[#E6B85C]/50 bg-[#E6B85C]/12 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-xs font-bold">
                      <Smartphone className="w-3.5 h-3.5 text-[#E6B85C]" />
                      <span>{isEn ? 'Touch Haptic Feedback' : 'اهتزاز لمسي للضربات'}</span>
                    </span>
                    <span className="text-[11px] font-black">
                      {hapticOn ? (isEn ? 'ON' : 'مفعّل') : isEn ? 'OFF' : 'معطّل'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patchHud({ mobileShowQuickPotions: !showQuickHeal })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 cursor-pointer ${
                      showQuickHeal
                        ? 'border-emerald-400/50 bg-emerald-500/12 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {isEn ? 'Quick-Heal Rim Chip' : 'زر الشفاء بجانب العصا'}
                    </span>
                    <span className="text-[11px] font-black">
                      {showQuickHeal ? (isEn ? 'Shown' : 'ظاهر') : isEn ? 'Hidden' : 'مخفي'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patchHud({ mobileShowLockButton: !showLockChip })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 cursor-pointer ${
                      showLockChip
                        ? 'border-amber-400/50 bg-amber-500/12 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {isEn ? 'Lock-On Rim Chip' : 'زر تثبيت الهدف'}
                    </span>
                    <span className="text-[11px] font-black">
                      {showLockChip ? (isEn ? 'Shown' : 'ظاهر') : isEn ? 'Hidden' : 'مخفي'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patchHud({ mobileShowSprintButton: !showSprintChip })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 cursor-pointer ${
                      showSprintChip
                        ? 'border-sky-400/50 bg-sky-500/12 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {isEn ? 'Sprint Rim Chip' : 'زر الركض بجانب العصا'}
                    </span>
                    <span className="text-[11px] font-black">
                      {showSprintChip ? (isEn ? 'Shown' : 'ظاهر') : isEn ? 'Hidden' : 'مخفي'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patchHud({ mobileShowDeckButtons: !showDeckBtns })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between gap-2 cursor-pointer ${
                      showDeckBtns
                        ? 'border-[#38BDF8]/50 bg-[#38BDF8]/12 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {isEn ? 'Deck & Quick Swap Chips' : 'أزرار تبديل الطقم والسلاح'}
                    </span>
                    <span className="text-[11px] font-black">
                      {showDeckBtns ? (isEn ? 'Shown' : 'ظاهر') : isEn ? 'Hidden' : 'مخفي'}
                    </span>
                  </button>
                </div>

                {/* Independent Granular Scales, Spacing, Opacity, Touch Camera Sensitivity & Deadzone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-3 border-t border-white/10">
                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Joystick Size' : 'حجم عصا الحركة'}
                      </span>
                      <span className="font-mono text-[#E6B85C] tabular-nums">
                        {Math.round(joyScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.65}
                      max={1.45}
                      step={0.05}
                      value={joyScale}
                      onChange={(e) => patchHud({ joystickScale: Number(e.target.value) })}
                      className="w-full accent-[#E6B85C]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Skill Cards Size' : 'حجم بطاقات المهارات'}
                      </span>
                      <span className="font-mono text-[#38BDF8] tabular-nums">
                        {Math.round(skScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.65}
                      max={1.45}
                      step={0.05}
                      value={skScale}
                      onChange={(e) => patchHud({ skillsScale: Number(e.target.value) })}
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Action Buttons Size' : 'حجم أزرار القفز والمراوغة'}
                      </span>
                      <span className="font-mono text-[#A78BFA] tabular-nums">
                        {Math.round(btnScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.65}
                      max={1.45}
                      step={0.05}
                      value={btnScale}
                      onChange={(e) => patchHud({ mobileButtonsScale: Number(e.target.value) })}
                      className="w-full accent-[#A78BFA]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Primary Attack Size' : 'حجم زر الهجوم الأساسي'}
                      </span>
                      <span className="font-mono text-[#FDE047] tabular-nums">
                        {Math.round(atkScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.72}
                      max={1.5}
                      step={0.04}
                      value={atkScale}
                      onChange={(e) => patchHud({ attackScale: Number(e.target.value) })}
                      className="w-full accent-[#FDE047]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Buttons Spacing (Gap)' : 'تباعد أزرار اللمس'}
                      </span>
                      <span className="font-mono text-[#34D399] tabular-nums">
                        {btnGap}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={14}
                      step={1}
                      value={btnGap}
                      onChange={(e) => patchHud({ touchButtonsGap: Number(e.target.value) })}
                      className="w-full accent-[#34D399]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Mini Radar Size' : 'حجم الخريطة المصغرة'}
                      </span>
                      <span className="font-mono text-[#34D399] tabular-nums">
                        {Math.round(rScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.75}
                      max={1.4}
                      step={0.05}
                      value={rScale}
                      onChange={(e) => patchHud({ radarScale: Number(e.target.value) })}
                      className="w-full accent-[#34D399]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Touch Pads Opacity' : 'شفافية أزرار اللمس'}
                      </span>
                      <span className="font-mono text-[#38BDF8] tabular-nums">
                        {Math.round(tOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.35}
                      max={1}
                      step={0.05}
                      value={tOpacity}
                      onChange={(e) => patchHud({ touchOpacity: Number(e.target.value) })}
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Top HUD Opacity' : 'شفافية الشريط العلوي'}
                      </span>
                      <span className="font-mono text-[#38BDF8] tabular-nums">
                        {Math.round(topOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.35}
                      max={1}
                      step={0.05}
                      value={topOpacity}
                      onChange={(e) => patchHud({ topHudOpacity: Number(e.target.value) })}
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Touch Camera Sensitivity' : 'حساسية تدوير الكاميرا باللمس'}
                      </span>
                      <span className="font-mono text-[#E6B85C] tabular-nums">
                        {touchCamSens.toFixed(2)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={2.2}
                      step={0.05}
                      value={touchCamSens}
                      onChange={(e) => patchHud({ touchCameraSensitivity: Number(e.target.value) })}
                      className="w-full accent-[#E6B85C]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Joystick Deadzone' : 'منطقة السكون (Deadzone)'}
                      </span>
                      <span className="font-mono text-[#E6B85C] tabular-nums">
                        {Math.round(deadzone * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.04}
                      max={0.24}
                      step={0.02}
                      value={deadzone}
                      onChange={(e) => patchHud({ joystickDeadzone: Number(e.target.value) })}
                      className="w-full accent-[#E6B85C]"
                    />
                  </label>
                </div>

                {/* Fine-Grain Independent X & Y Offsets for All 3 Pads */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-white/10">
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#CBD5E1]">{isEn ? 'Joystick X' : 'عصا الحركة X'}</span>
                      <span dir="ltr" className="font-mono text-[#E6B85C] tabular-nums">{hudConfig.joystickOffset.x}px</span>
                    </div>
                    <input
                      type="range"
                      min={-200}
                      max={200}
                      step={4}
                      value={hudConfig.joystickOffset.x}
                      onChange={(e) =>
                        patchHud({ joystickOffset: { ...hudConfig.joystickOffset, x: Number(e.target.value) } })
                      }
                      className="w-full accent-[#E6B85C]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#CBD5E1]">{isEn ? 'Joystick Y' : 'عصا الحركة Y'}</span>
                      <span dir="ltr" className="font-mono text-[#E6B85C] tabular-nums">{hudConfig.joystickOffset.y}px</span>
                    </div>
                    <input
                      type="range"
                      min={-200}
                      max={200}
                      step={4}
                      value={hudConfig.joystickOffset.y}
                      onChange={(e) =>
                        patchHud({ joystickOffset: { ...hudConfig.joystickOffset, y: Number(e.target.value) } })
                      }
                      className="w-full accent-[#E6B85C]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#CBD5E1]">{isEn ? 'Skills X' : 'شريط المهارات X'}</span>
                      <span dir="ltr" className="font-mono text-[#38BDF8] tabular-nums">{skillsOff.x}px</span>
                    </div>
                    <input
                      type="range"
                      min={-200}
                      max={200}
                      step={4}
                      value={skillsOff.x}
                      onChange={(e) =>
                        patchHud({ skillsOffset: { ...skillsOff, x: Number(e.target.value) } })
                      }
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#CBD5E1]">{isEn ? 'Skills Y' : 'شريط المهارات Y'}</span>
                      <span dir="ltr" className="font-mono text-[#38BDF8] tabular-nums">{skillsOff.y}px</span>
                    </div>
                    <input
                      type="range"
                      min={-200}
                      max={200}
                      step={4}
                      value={skillsOff.y}
                      onChange={(e) =>
                        patchHud({ skillsOffset: { ...skillsOff, y: Number(e.target.value) } })
                      }
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#CBD5E1]">{isEn ? 'Actions X' : 'أزرار القتال X'}</span>
                      <span dir="ltr" className="font-mono text-[#A78BFA] tabular-nums">{actionsOff.x}px</span>
                    </div>
                    <input
                      type="range"
                      min={-200}
                      max={200}
                      step={4}
                      value={actionsOff.x}
                      onChange={(e) =>
                        patchHud({ actionsOffset: { ...actionsOff, x: Number(e.target.value) } })
                      }
                      className="w-full accent-[#A78BFA]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#CBD5E1]">{isEn ? 'Actions Y' : 'أزرار القتال Y'}</span>
                      <span dir="ltr" className="font-mono text-[#A78BFA] tabular-nums">{actionsOff.y}px</span>
                    </div>
                    <input
                      type="range"
                      min={-200}
                      max={200}
                      step={4}
                      value={actionsOff.y}
                      onChange={(e) =>
                        patchHud({ actionsOffset: { ...actionsOff, y: Number(e.target.value) } })
                      }
                      className="w-full accent-[#A78BFA]"
                    />
                  </label>
                </div>
              </div>
            </div>
            );
          })()}

          {tab === 'about' && (
            <div className="space-y-4">
              {/* Brand Emblem Header + Version */}
              <div className="isekai-card p-5 rounded-2xl border border-[#E6B85C]/35 flex flex-col sm:flex-row items-center sm:items-start gap-4">
                <div className="w-20 h-20 rounded-2xl border-2 border-[#E6B85C]/60 bg-[#0A1120] overflow-hidden shrink-0 shadow-lg flex items-center justify-center">
                  {!logoImgFailed ? (
                    <img
                      src={gameLogoUrl}
                      alt={aboutInfo.title}
                      onError={() => setLogoImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <svg viewBox="0 0 64 64" className="w-14 h-14 text-[#E6B85C]" fill="none">
                      <path
                        d="M32 6L52 14V30C52 43 43.5 53.5 32 58C20.5 53.5 12 43 12 30V14L32 6Z"
                        stroke="currentColor"
                        strokeWidth="3"
                        fill="#0F172A"
                      />
                      <path d="M22 42L42 22M42 42L22 22" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
                    </svg>
                  )}
                </div>

                <div className="min-w-0 flex-1 text-center sm:text-start space-y-2">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                    <h3 className="text-lg sm:text-xl font-black text-white">
                      {aboutInfo.title}
                    </h3>
                    <span
                      dir="ltr"
                      className="px-2.5 py-0.5 rounded-lg bg-[#E6B85C]/20 border border-[#E6B85C]/45 text-[#E6B85C] text-xs font-mono font-black tabular-nums"
                    >
                      {aboutInfo.version}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#38BDF8]">
                    {aboutInfo.tagline}
                  </div>
                  <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                    {aboutInfo.summary}
                  </p>
                </div>
              </div>

              {/* Concise Core Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {aboutInfo.highlights.map((text, idx) => {
                  const colonIdx = text.indexOf(':');
                  const heading = colonIdx > 0 ? text.slice(0, colonIdx) : '';
                  const detail = colonIdx > 0 ? text.slice(colonIdx + 1).trim() : text;
                  return (
                    <div
                      key={idx}
                      className="isekai-card p-3.5 rounded-xl border border-white/10 space-y-1"
                    >
                      {heading && (
                        <div className="flex items-center gap-2 text-xs font-black text-[#E6B85C]">
                          <Check className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                          <span>{heading}</span>
                        </div>
                      )}
                      <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                        {detail}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Character Accounts & Slots Management Shortcut */}
              {onOpenAccountsModal && (
                <div className="isekai-card p-4 rounded-xl border border-[#34D399]/35 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-black text-[#A7F3D0]">
                      {isEn ? 'Hero Accounts, Switching & Fresh Restart' : 'إدارة حسابات الشخصيات والبدء من جديد'}
                    </div>
                    <p className="text-[11px] text-[#94A3B8]">
                      {isEn
                        ? 'Create new heroes, switch between saved slots, delete characters, or reset your current account.'
                        : 'أنشئ شخصيات جديدة، بدّل بين الحسابات، احذف شخصية قديمة، أو أعد حسابك للبداية.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAccountsModal();
                    }}
                    className="px-4 py-2 rounded-lg bg-[#34D399] hover:bg-[#6EE7B7] text-[#052E16] font-black whitespace-nowrap cursor-pointer"
                  >
                    {isEn ? 'Manage Hero Accounts' : 'إدارة الحسابات'}
                  </button>
                </div>
              )}

              {/* Release & Controls Note */}
              <div className="isekai-card p-4 rounded-xl border border-[#38BDF8]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <span className="text-[#CBD5E1]">{aboutInfo.controlsTip}</span>
                <span dir="ltr" className="font-mono text-[#E6B85C] font-bold shrink-0 tabular-nums">
                  {APP_VERSION} · +0.001 / release
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="landscape-modal-footer px-5 py-3 border-t border-white/10 bg-[#0B1325] flex items-center justify-between gap-3">
          <span className="text-xs text-[#94A3B8] flex items-center gap-2">
            <span dir="ltr" className="font-mono text-[#E6B85C] font-bold tabular-nums">{APP_VERSION}</span>
            <span aria-hidden="true">·</span>
            <span>{isEn ? 'All changes save automatically.' : 'يتم حفظ جميع الإعدادات تلقائياً.'}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="system-btn-primary px-5 py-2 rounded-lg text-xs font-black whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isEn ? 'Done' : 'حفظ وإغلاق'}
          </button>
        </div>
      </div>
    </div>
  );
};
