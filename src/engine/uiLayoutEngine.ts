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
  actionsAutoScale: number;
  attackAutoScale: number;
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
    input.landscapeLocked && rawHeight > rawWidth && (input.deviceMode === 'mobile' || rawWidth < 960);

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
      : effectiveWidth < 500 && isPortrait
        ? 'narrow_portrait'
        : effectiveWidth < 720
          ? 'portrait'
          : 'tablet';

  const showTouchControls = input.deviceMode === 'mobile';
  const showDesktopShortcutLine = !showTouchControls && effectiveWidth >= 768;

  // Preserve crisp 1:1 native pixel rendering by default; apply only user-configured HUD scale
  const userHudScale = input.hudConfig?.hudScale ?? 1;
  const hudAutoScale = Number(clamp(userHudScale, 0.72, 1.25).toFixed(2));

  const radarEnabled = input.hudConfig?.widgets.radar !== false;
  const isCompactLandscapeTop = isShortLandscape || useCssLandscapeRotation;

  const baseRadarPx =
    tier === 'xs_portrait'
      ? 42
      : tier === 'sm_portrait'
        ? 48
        : tier === 'phone_landscape'
          ? effectiveHeight <= 375
            ? 40
            : 46
          : tier === 'tablet'
            ? 68
            : tier === 'laptop'
              ? 80
              : 90;
  const userRadarScale = clamp(input.hudConfig?.radarScale ?? 1, 0.72, 1.45);
  const radarSizePx = Math.round(baseRadarPx * userRadarScale);

  // Matches actual rendered Col 3 width across breakpoints (with responsive label hiding)
  const estimatedCol3Px =
    tier === 'phone_landscape'
      ? effectiveWidth >= 760
        ? 210
        : 150
      : topBarDensity === 'minimal_drawer'
        ? 148
        : topBarDensity === 'compact'
          ? effectiveWidth >= 768
            ? 244
            : 186
          : effectiveWidth >= 1440
            ? 324
            : effectiveWidth >= 1280
              ? 304
              : 280;

  let playerCardWidthPx = Math.round(
    tier === 'xs_portrait'
      ? clamp(effectiveWidth * 0.43, 140, 170)
      : tier === 'sm_portrait'
        ? clamp(effectiveWidth * 0.41, 158, 198)
        : tier === 'phone_landscape'
          ? clamp(effectiveWidth * 0.21, 130, 180)
          : tier === 'tablet'
            ? 212
            : tier === 'laptop'
              ? 252
              : 280
  );

  // Side-by-side player card + radar in compact landscape consumes both widths on the start edge
  let col1WidthPx = isCompactLandscapeTop
    ? playerCardWidthPx + (radarEnabled ? radarSizePx + 8 : 0)
    : Math.max(playerCardWidthPx, radarEnabled ? radarSizePx + 8 : 0);

  let centerStripMaxPx: number;
  if (isCompactLandscapeTop) {
    // Grid uses grid-cols-[auto_minmax(0,1fr)_auto] so Col 2 receives the real remaining gap
    let availableCenter = Math.round(effectiveWidth - col1WidthPx - estimatedCol3Px - 20);
    if (availableCenter < 180) {
      const deficit = 180 - availableCenter;
      const shrink = Math.min(deficit, Math.max(0, playerCardWidthPx - 116));
      playerCardWidthPx -= shrink;
      col1WidthPx -= shrink;
      availableCenter = Math.round(effectiveWidth - col1WidthPx - estimatedCol3Px - 20);
    }
    centerStripMaxPx = clamp(availableCenter, 176, 480);
  } else if (effectiveWidth < 560) {
    centerStripMaxPx = clamp(effectiveWidth - 20, 220, 440);
  } else {
    const maxSideTrackPx = Math.max(col1WidthPx, estimatedCol3Px);
    const maxDesktopCap =
      effectiveWidth >= 1600
        ? 1020
        : effectiveWidth >= 1280
          ? 840
          : effectiveWidth >= 1024
            ? 680
            : effectiveWidth >= 768
              ? 500
              : 440;
    centerStripMaxPx = clamp(Math.round(effectiveWidth - maxSideTrackPx * 2 - 28), 160, maxDesktopCap);
  }

  // Bottom touch controls sizing: support independent joystick, skill deck, action buttons, and primary attack scaling
  const baseTouchScale = input.hudConfig?.mobileButtonsScale ?? 1;
  const userSkillsScale = input.hudConfig?.skillsScale ?? baseTouchScale;
  const userJoyScale = input.hudConfig?.joystickScale ?? baseTouchScale;
  const userAttackScale = input.hudConfig?.attackScale ?? 1;
  const preset = input.hudConfig?.mobilePreset ?? 'standard';
  const presetDelta =
    preset === 'compact'
      ? -3
      : preset === 'spread' || preset === 'ergonomic'
        ? 2
        : preset === 'moba_arc' || preset === 'claw_4finger'
          ? 1
          : 0;

  // Slightly auto-temper oversized touch clusters on ultra-short landscape screens (<385px height)
  const landscapeTightFactor =
    isCompactLandscapeTop && effectiveHeight < 385 ? 0.9 : 1;

  const touchDeckAutoScale = Number(clamp(userSkillsScale * landscapeTightFactor, 0.65, 1.45).toFixed(2));
  const actionsAutoScale = Number(clamp(baseTouchScale * landscapeTightFactor, 0.65, 1.45).toFixed(2));
  const attackAutoScale = Number(clamp(userAttackScale * landscapeTightFactor, 0.72, 1.5).toFixed(2));
  const joystickAutoScale = Number(clamp(userJoyScale * landscapeTightFactor, 0.65, 1.45).toFixed(2));

  const joystickSizePx = Math.round(
    (tier === 'xs_portrait'
      ? effectiveWidth < 360
        ? 74
        : 82
      : tier === 'sm_portrait'
        ? 88
        : tier === 'phone_landscape'
          ? clamp(effectiveHeight * 0.21, 72, 88)
          : 104) +
      presetDelta * 2
  );

  const skillTileWidthPx =
    (touchDeckLayout === 'narrow_portrait'
      ? Math.round(clamp(effectiveWidth * 0.155, 54, 64))
      : touchDeckLayout === 'landscape'
        ? Math.round(clamp(effectiveWidth * 0.082, 52, 62))
        : touchDeckLayout === 'portrait'
          ? 58
          : 66) + presetDelta;

  const skillTileHeightPx =
    (touchDeckLayout === 'narrow_portrait'
      ? 36
      : touchDeckLayout === 'landscape'
        ? effectiveHeight <= 385
          ? 35
          : 38
        : 42) + presetDelta;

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
          ? 39
          : 43) + presetDelta;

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
    actionsAutoScale,
    attackAutoScale,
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
