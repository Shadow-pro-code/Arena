import type { DeviceMode, HudCustomizationConfig } from '../types/game';

export type UiTier =
  | 'xs_portrait'
  | 'sm_portrait'
  | 'phone_landscape'
  | 'tablet'
  | 'laptop'
  | 'desktop_wide';

export type TopBarDensity = 'minimal_drawer' | 'compact' | 'full';
export type TouchDeckLayout = 'narrow_portrait' | 'portrait' | 'landscape' | 'tablet';

export interface AdaptiveUiInput {
  rawWidth: number;
  rawHeight: number;
  hasCoarsePointer: boolean;
  deviceMode: DeviceMode;
  landscapeLocked: boolean;
  hudConfig?: HudCustomizationConfig;
}

export interface AdaptiveUiMetrics {
  tier: UiTier;
  rawWidth: number;
  rawHeight: number;
  effectiveWidth: number;
  effectiveHeight: number;
  hasCoarsePointer: boolean;
  isTouchEffective: boolean;
  useCssLandscapeRotation: boolean;
  isPortrait: boolean;
  isShortLandscape: boolean;
  topBarDensity: TopBarDensity;
  touchDeckLayout: TouchDeckLayout;
  showTouchControls: boolean;
  showDesktopShortcutLine: boolean;
  hudAutoScale: number;
  touchDeckAutoScale: number;
  joystickAutoScale: number;
  playerCardWidthPx: number;
  radarSizePx: number;
  centerStripMaxPx: number;
  joystickSizePx: number;
  skillTileWidthPx: number;
  skillTileHeightPx: number;
  actionBtnSizePx: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeAdaptiveUiMetrics(input: AdaptiveUiInput): AdaptiveUiMetrics {
  const rawWidth = Math.max(280, Math.round(input.rawWidth || 1280));
  const rawHeight = Math.max(280, Math.round(input.rawHeight || 720));

  const isTouchEffective = input.deviceMode === 'mobile' || input.hasCoarsePointer;
  const useCssLandscapeRotation =
    input.deviceMode === 'mobile' && input.landscapeLocked && rawHeight > rawWidth;

  const effectiveWidth = useCssLandscapeRotation ? rawHeight : rawWidth;
  const effectiveHeight = useCssLandscapeRotation ? rawWidth : rawHeight;
  const isPortrait = effectiveHeight > effectiveWidth;
  const isShortLandscape = !isPortrait && effectiveHeight <= 540;

  let tier: UiTier;
  if (isShortLandscape) {
    tier = 'phone_landscape';
  } else if (effectiveWidth < 390 && isPortrait) {
    tier = 'xs_portrait';
  } else if (effectiveWidth < 640) {
    tier = isPortrait ? 'sm_portrait' : 'phone_landscape';
  } else if (effectiveWidth < 1024) {
    tier = 'tablet';
  } else if (effectiveWidth < 1440) {
    tier = 'laptop';
  } else {
    tier = 'desktop_wide';
  }

  const topBarDensity: TopBarDensity =
    tier === 'xs_portrait' || tier === 'sm_portrait' || tier === 'phone_landscape'
      ? 'minimal_drawer'
      : tier === 'tablet'
        ? 'compact'
        : 'full';

  const touchDeckLayout: TouchDeckLayout =
    tier === 'phone_landscape'
      ? 'landscape'
      : effectiveWidth < 450 && isPortrait
        ? 'narrow_portrait'
        : effectiveWidth < 680
          ? 'portrait'
          : 'tablet';

  const showTouchControls = input.deviceMode === 'mobile';
  const showDesktopShortcutLine = !showTouchControls && (tier === 'laptop' || tier === 'desktop_wide');

  // Preserve crisp 1:1 native pixel rendering by default; apply only user-configured HUD scale
  const userHudScale = input.hudConfig?.hudScale ?? 1;
  const hudAutoScale = Number(clamp(userHudScale, 0.72, 1.25).toFixed(2));

  const radarEnabled = input.hudConfig?.widgets.radar !== false;
  const isCompactLandscapeTop = isShortLandscape || useCssLandscapeRotation;

  const radarSizePx =
    tier === 'xs_portrait'
      ? 46
      : tier === 'sm_portrait'
        ? 54
        : tier === 'phone_landscape'
          ? effectiveHeight <= 375
            ? 42
            : 48
          : tier === 'tablet'
            ? 68
            : 80;

  // Matches actual rendered Col 3 width across breakpoints (with responsive label hiding)
  const estimatedCol3Px =
    tier === 'phone_landscape'
      ? effectiveWidth >= 760
        ? 216
        : 148
      : topBarDensity === 'minimal_drawer'
        ? 148
        : topBarDensity === 'compact'
          ? effectiveWidth >= 768
            ? 250
            : 184
          : effectiveWidth >= 1280
            ? 316
            : 292;

  let playerCardWidthPx = Math.round(
    tier === 'xs_portrait'
      ? clamp(effectiveWidth * 0.42, 136, 166)
      : tier === 'sm_portrait'
        ? clamp(effectiveWidth * 0.4, 156, 200)
        : tier === 'phone_landscape'
          ? clamp(effectiveWidth * 0.22, 128, 186)
          : tier === 'tablet'
            ? 216
            : 258
  );

  // Side-by-side player card + radar in compact landscape consumes both widths on the start edge
  let col1WidthPx = isCompactLandscapeTop
    ? playerCardWidthPx + (radarEnabled ? radarSizePx + 8 : 0)
    : Math.max(playerCardWidthPx, radarEnabled ? radarSizePx + 8 : 0);

  let centerStripMaxPx: number;
  if (!isCompactLandscapeTop && effectiveWidth < 560) {
    centerStripMaxPx = clamp(effectiveWidth - 20, 220, 440);
  } else {
    let maxSideTrackPx = Math.max(col1WidthPx, estimatedCol3Px);
    centerStripMaxPx = Math.round(effectiveWidth - maxSideTrackPx * 2 - 28);
    if (centerStripMaxPx < 146 && isCompactLandscapeTop) {
      const deficit = 146 - centerStripMaxPx;
      const shrink = Math.min(deficit, Math.max(0, playerCardWidthPx - 118));
      playerCardWidthPx -= shrink;
      col1WidthPx -= shrink;
      maxSideTrackPx = Math.max(col1WidthPx, estimatedCol3Px);
      centerStripMaxPx = Math.round(effectiveWidth - maxSideTrackPx * 2 - 28);
    }
    const maxDesktopCap =
      effectiveWidth >= 1024 ? 600 : effectiveWidth >= 768 ? 480 : 440;
    centerStripMaxPx = clamp(centerStripMaxPx, 118, maxDesktopCap);
  }

  // Bottom touch controls sizing: support independent joystick & action scaling
  const baseTouchScale = input.hudConfig?.mobileButtonsScale ?? 1;
  const userSkillsScale = input.hudConfig?.skillsScale ?? baseTouchScale;
  const userJoyScale = input.hudConfig?.joystickScale ?? baseTouchScale;
  const preset = input.hudConfig?.mobilePreset ?? 'standard';
  const presetDelta =
    preset === 'compact'
      ? -3
      : preset === 'spread' || preset === 'ergonomic'
        ? 2
        : preset === 'moba_arc'
          ? 1
          : 0;

  // Slightly auto-temper oversized touch clusters on ultra-short landscape screens (<385px height)
  const landscapeTightFactor =
    isCompactLandscapeTop && effectiveHeight < 385 ? 0.9 : 1;

  const touchDeckAutoScale = Number(clamp(userSkillsScale * landscapeTightFactor, 0.68, 1.35).toFixed(2));
  const joystickAutoScale = Number(clamp(userJoyScale * landscapeTightFactor, 0.68, 1.4).toFixed(2));

  const joystickSizePx = Math.round(
    (tier === 'xs_portrait'
      ? effectiveWidth < 360
        ? 76
        : 84
      : tier === 'sm_portrait'
        ? 94
        : tier === 'phone_landscape'
          ? clamp(effectiveHeight * 0.22, 72, 92)
          : 112) +
      presetDelta * 2
  );

  const skillTileWidthPx =
    (touchDeckLayout === 'narrow_portrait'
      ? Math.round(clamp(effectiveWidth * 0.155, 54, 62))
      : touchDeckLayout === 'landscape'
        ? Math.round(clamp(effectiveWidth * 0.088, 54, 66))
        : touchDeckLayout === 'portrait'
          ? 62
          : 72) + presetDelta;

  const skillTileHeightPx =
    (touchDeckLayout === 'narrow_portrait'
      ? 42
      : touchDeckLayout === 'landscape'
        ? effectiveHeight <= 385
          ? 36
          : 42
        : 48) + presetDelta;

  const actionBtnSizePx =
    (tier === 'xs_portrait'
      ? effectiveWidth < 360
        ? 34
        : 36
      : tier === 'phone_landscape'
        ? effectiveHeight <= 385
          ? 34
          : 38
        : tier === 'sm_portrait'
          ? 42
          : 48) + presetDelta;

  return {
    tier,
    rawWidth,
    rawHeight,
    effectiveWidth,
    effectiveHeight,
    hasCoarsePointer: input.hasCoarsePointer,
    isTouchEffective,
    useCssLandscapeRotation,
    isPortrait,
    isShortLandscape,
    topBarDensity,
    touchDeckLayout,
    showTouchControls,
    showDesktopShortcutLine,
    hudAutoScale,
    touchDeckAutoScale,
    joystickAutoScale,
    playerCardWidthPx,
    radarSizePx,
    centerStripMaxPx,
    joystickSizePx,
    skillTileWidthPx,
    skillTileHeightPx,
    actionBtnSizePx,
  };
}
