export interface ScreenLabelRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface LabelPlacementResult {
  sx: number;
  sy: number;
}

/**
 * Shared 2D screen-space label de-overlap & horizontal viewport clamping
 * for both Canvas2D (`renderer3d.ts`) and WebGL overlay (`webglRenderer3d.ts`).
 * Prevents safe-city NPC tags from piling atop one another or clipping off the right/left screen edge.
 */
export class FloatingLabelPlacer {
  private readonly placed: ScreenLabelRect[] = [];

  public reset() {
    this.placed.length = 0;
  }

  public tryPlace(
    ctx: CanvasRenderingContext2D,
    rawX: number,
    rawY: number,
    text: string,
    viewportW: number,
    viewportH: number,
    options?: {
      marginX?: number;
      minY?: number;
      maxY?: number;
      maxEdgeSlackPx?: number;
      maxVerticalShifts?: number;
      shiftStepPx?: number;
    }
  ): LabelPlacementResult | null {
    const marginX = options?.marginX ?? 16;
    const minY = options?.minY ?? 84;
    const maxY = options?.maxY ?? Math.max(minY + 28, viewportH - 72);
    const maxEdgeSlackPx = options?.maxEdgeSlackPx ?? 24;
    const maxVerticalShifts = options?.maxVerticalShifts ?? 3;
    const shiftStepPx = options?.shiftStepPx ?? 20;

    // Cull entities that are well off-screen horizontally/vertically instead of sticking at edges
    if (
      rawX < -maxEdgeSlackPx ||
      rawX > viewportW + maxEdgeSlackPx ||
      rawY < -20 ||
      rawY > viewportH + 20
    ) {
      return null;
    }

    const measuredW = ctx.measureText(text).width;
    const halfW = Math.min(viewportW * 0.34, measuredW * 0.5 + 10);
    const minCenterX = halfW + marginX;
    const maxCenterX = viewportW - halfW - marginX;
    const sx =
      minCenterX >= maxCenterX
        ? viewportW * 0.5
        : Math.max(minCenterX, Math.min(maxCenterX, rawX));

    const baseY = Math.max(minY, Math.min(maxY, rawY));

    const offsets: number[] = [0];
    for (let step = 1; step <= maxVerticalShifts; step++) {
      offsets.push(-step * shiftStepPx);
      offsets.push(step * shiftStepPx);
    }

    for (const dy of offsets) {
      const sy = baseY + dy;
      if (sy < minY || sy > maxY) continue;

      const candidate: ScreenLabelRect = {
        x1: sx - halfW,
        y1: sy - 16,
        x2: sx + halfW,
        y2: sy + 6,
      };

      let collides = false;
      for (let i = 0; i < this.placed.length; i++) {
        const b = this.placed[i];
        if (
          candidate.x1 < b.x2 &&
          candidate.x2 > b.x1 &&
          candidate.y1 < b.y2 &&
          candidate.y2 > b.y1
        ) {
          collides = true;
          break;
        }
      }

      if (!collides) {
        this.placed.push(candidate);
        return { sx, sy };
      }
    }

    return null;
  }
}
