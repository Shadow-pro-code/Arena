import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Cpu,
  Eye,
  Gamepad2,
  Globe,
  Keyboard,
  Monitor,
  Palette,
  RotateCcw,
  Sliders,
  Smartphone,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  CameraViewMode,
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
} from '../types/game';
import {
  KEY_ACTION_LABELS,
  QUALITY_LEVELS,
  RENDER_ENGINE_OPTIONS,
  formatKeyCodeLabel,
} from '../data/controlDefaults';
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
}

type SettingsTab = 'display' | 'audio_lang' | 'hud' | 'keys' | 'mobile';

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
}) => {
  const [tab, setTab] = useState<SettingsTab>('display');
  const [listeningAction, setListeningAction] = useState<KeyActionId | null>(null);
  const isEn = language === 'en';

  const cap = detectWebGLCapability();

  const patchDisplay = (patch: Partial<DisplaySettings>) => {
    onChangeDisplaySettings?.((prev) => ({ ...prev, ...patch }));
  };

  const patchHud = (patch: Partial<HudCustomizationConfig>) => {
    onChangeHudConfig({ ...hudConfig, ...patch });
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
  ];

  const widgetLabels: { key: keyof HudCustomizationConfig['widgets']; ar: string; en: string }[] = [
    { key: 'radar', ar: 'الرادار والخريطة المصغّرة', en: 'Mini Radar & Nearby Pings' },
    { key: 'mission', ar: 'صندوق المهمة الفورية', en: 'Active Mission Tracker' },
    { key: 'biomeStrip', ar: 'شريط الإقليم والموقع', en: 'Region & Biome Strip' },
    { key: 'fps', ar: 'عداد الإطارات FPS', en: 'FPS Performance Counter' },
    { key: 'controlsHint', ar: 'تلميحات الأزرار', en: 'Controls Shortcut Hints' },
    { key: 'floatingDamage', ar: 'أرقام الضرر العائمة', en: 'Floating Damage Numbers' },
    { key: 'bossBar', ar: 'شريط صحة الزعيم', en: 'Boss Health Bar' },
  ];

  const particleOptions: { id: ParticleDensity; ar: string; en: string }[] = [
    { id: 'low', ar: 'منخفضة', en: 'Low' },
    { id: 'medium', ar: 'متوسطة', en: 'Medium' },
    { id: 'high', ar: 'عالية', en: 'High' },
  ];

  const fpsOptions: (30 | 60 | 120)[] = [30, 60, 120];

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] landscape-modal-card flex flex-col isekai-panel rounded-2xl border border-[#38BDF8]/35 bg-[#080E1B]/95 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="landscape-modal-header flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10 bg-[#0B1325]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/35 flex items-center justify-center text-[#38BDF8] shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-white truncate">
                {t(language, 'settingsBtn')}
              </h2>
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

          {tab === 'hud' && (
            <div className="space-y-4">
              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-black text-white">
                    {isEn ? 'HUD Scale, Opacity & Zen Mode' : 'حجم وشفافية واجهة القتال'}
                  </span>
                  <button
                    type="button"
                    onClick={onResetHudConfig}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#CBD5E1] whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Reset HUD' : 'إعادة ضبط الواجهة'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">{isEn ? 'HUD Scale' : 'حجم الواجهة'}</span>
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
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'HUD Opacity' : 'شفافية الواجهة'}
                      </span>
                      <span className="font-mono text-[#38BDF8] tabular-nums">
                        {Math.round(hudConfig.hudOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.45}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => patchHud({ zenMode: !hudConfig.zenMode })}
                    className={`p-3 rounded-lg border text-start flex items-center justify-between transition-colors ${
                      hudConfig.zenMode
                        ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {isEn ? 'Zen Cinema Mode [H]' : 'وضع الهدوء السينمائي [H]'}
                    </span>
                    <span className="text-xs font-black">
                      {hudConfig.zenMode ? (isEn ? 'ON' : 'مفعّل') : isEn ? 'OFF' : 'معطّل'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      patchHud({ autoDrinkHeal: !(hudConfig.autoDrinkHeal ?? true) })
                    }
                    className={`p-3 rounded-lg border text-start flex items-center justify-between transition-colors ${
                      hudConfig.autoDrinkHeal ?? true
                        ? 'border-emerald-400/50 bg-emerald-500/12 text-white'
                        : 'border-white/10 bg-white/5 text-[#CBD5E1]'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {isEn
                        ? 'Auto-Drink Healing Potion (<28% HP)'
                        : 'شرب جرعة الشفاء تلقائياً (<28% صحة)'}
                    </span>
                    <span className="text-xs font-black">
                      {hudConfig.autoDrinkHeal ?? true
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

              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-3">
                <div className="text-xs font-black text-white">
                  {isEn ? 'Visible Combat Widgets' : 'عناصر الواجهة القتالية'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {widgetLabels.map((w) => {
                    const enabled = hudConfig.widgets[w.key];
                    return (
                      <button
                        key={w.key}
                        type="button"
                        onClick={() =>
                          onChangeHudConfig({
                            ...hudConfig,
                            widgets: {
                              ...hudConfig.widgets,
                              [w.key]: !hudConfig.widgets[w.key],
                            },
                          })
                        }
                        className={`p-3 rounded-lg border flex items-center justify-between gap-2 text-xs font-bold transition-colors ${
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
          )}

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
                        className={`min-w-[84px] px-3 py-1.5 rounded-lg font-mono text-xs font-black whitespace-nowrap shrink-0 transition-colors ${
                          isListening
                            ? 'bg-[#F59E0B] text-[#090D16] animate-pulse'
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

          {tab === 'mobile' && (
            <div className="space-y-4">
              <div className="isekai-card p-4 rounded-xl border border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Gamepad2 className="w-4 h-4 text-[#38BDF8]" />
                  <div>
                    <div className="text-xs font-black text-white">
                      {isEn ? 'Input Device Mode' : 'نمط جهاز التحكم'}
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">
                      {isEn
                        ? 'Desktop shows a clean bottom HUD; Mobile enables touch joystick & action pad.'
                        : 'الحاسوب يعرض شريطاً سفلياً نظيفاً؛ الهاتف يفعّل عصا التحكم وأزرار اللمس.'}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeDeviceMode?.('desktop')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-black whitespace-nowrap ${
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
                    className={`px-3.5 py-2 rounded-lg text-xs font-black whitespace-nowrap ${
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
                    className={`px-3.5 py-2 rounded-lg text-xs font-black whitespace-nowrap ${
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
                </div>
              </div>

              <div className="isekai-card p-4 rounded-xl border border-white/10 space-y-4">
                <div className="text-xs font-black text-white">
                  {isEn ? 'Touch Layout Preset & Scaling' : 'قالب أزرار اللمس وتحديد الموضع'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['standard', 'compact', 'spread'] as MobileLayoutPreset[]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => patchHud({ mobilePreset: preset })}
                      className={`py-2.5 px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                        hudConfig.mobilePreset === preset
                          ? 'bg-[#38BDF8] text-[#06101E]'
                          : 'bg-white/5 text-[#CBD5E1] border border-white/10'
                      }`}
                    >
                      {preset === 'standard'
                        ? isEn
                          ? 'Standard'
                          : 'قياسي متوازن'
                        : preset === 'compact'
                        ? isEn
                          ? 'Compact'
                          : 'مضغوط'
                        : isEn
                        ? 'Spread'
                        : 'موزّع واسع'}
                    </button>
                  ))}
                </div>

                <label className="block space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#CBD5E1]">
                      {isEn ? 'Touch Buttons Scale' : 'حجم أزرار اللمس'}
                    </span>
                    <span className="font-mono text-[#38BDF8] tabular-nums">
                      {Math.round(hudConfig.mobileButtonsScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.35}
                    step={0.05}
                    value={hudConfig.mobileButtonsScale}
                    onChange={(e) =>
                      patchHud({ mobileButtonsScale: Number(e.target.value) })
                    }
                    className="w-full accent-[#38BDF8]"
                  />
                </label>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Joystick Horizontal Offset' : 'إزاحة عصا الحركة أفقياً'}
                      </span>
                      <span className="font-mono text-[#38BDF8] tabular-nums">
                        {hudConfig.joystickOffset.x}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-60}
                      max={60}
                      step={4}
                      value={hudConfig.joystickOffset.x}
                      onChange={(e) =>
                        onChangeHudConfig({
                          ...hudConfig,
                          joystickOffset: { ...hudConfig.joystickOffset, x: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">
                        {isEn ? 'Action Pad Horizontal Offset' : 'إزاحة أزرار القتال أفقياً'}
                      </span>
                      <span className="font-mono text-[#38BDF8] tabular-nums">
                        {hudConfig.actionsOffset.x}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-60}
                      max={60}
                      step={4}
                      value={hudConfig.actionsOffset.x}
                      onChange={(e) =>
                        onChangeHudConfig({
                          ...hudConfig,
                          actionsOffset: { ...hudConfig.actionsOffset, x: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="landscape-modal-footer px-5 py-3 border-t border-white/10 bg-[#0B1325] flex items-center justify-between gap-3">
          <span className="text-xs text-[#94A3B8]">
            {isEn ? 'All changes save automatically.' : 'يتم حفظ جميع الإعدادات تلقائياً.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="system-btn-primary px-5 py-2 rounded-lg text-xs font-black whitespace-nowrap shrink-0"
          >
            {isEn ? 'Done' : 'حفظ وإغلاق'}
          </button>
        </div>
      </div>
    </div>
  );
};
