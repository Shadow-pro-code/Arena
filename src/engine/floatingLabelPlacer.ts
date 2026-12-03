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
    const marginX = options?.marginX ?? 12;
    const minY = options?.minY ?? 46;
    const maxY = options?.maxY ?? Math.max(minY + 20, viewportH - 34);
    const maxEdgeSlackPx = options?.maxEdgeSlackPx ?? 34;
    const maxVerticalShifts = options?.maxVerticalShifts ?? 3;
    const shiftStepPx = options?.shiftStepPx ?? 17;

    // Cull entities that are well off-screen horizontally/vertically instead of sticking at edges
    if (
      rawX < -maxEdgeSlackPx ||
      rawX > viewportW + maxEdgeSlackPx ||
      rawY < -24 ||
      rawY > viewportH + 24
    ) {
      return null;
    }

    const measuredW = ctx.measureText(text).width;
    const halfW = Math.min(viewportW * 0.36, measuredW * 0.5 + 8);
    const minCenterX = halfW + marginX;
    const maxCenterX = viewportW - halfW - marginX;
    const sx =
      minCenterX >= maxCenterX
        ? viewportW * 0.5
        : Math.max(minCenterX, Math.min(maxCenterX, rawX));

    const baseY = Math.max(minY, Math.min(maxY, rawY));

    for (let attempt = 0; attempt <= maxVerticalShifts; attempt++) {
      // Alternate upward nudges first so stacked city NPCs separate upward cleanly above heads
      const sy = baseY - attempt * shiftStepPx;
      if (sy < minY - 12) continue;

      const candidate: ScreenLabelRect = {
        x1: sx - halfW,
        y1: sy - 13,
        x2: sx + halfW,
        y2: sy + 4,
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
