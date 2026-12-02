import type { GraphicsQuality } from '../types/game';

/**
 * Dual-Engine Hybrid WebGL Enhancement Pass
 * -----------------------------------------
 * Layers on top of our foundational native 3D Software Renderer (SoftwareRenderer3D)
 * to inject dynamic GPU shader atmosphere, diurnal sun/moon shafts, warm lantern/city
 * radiance at night, and combat aura bloom without risking missing WebGL meshes.
 */

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;
varying vec2 v_uv;

uniform float u_time;
uniform float u_hour;
uniform float u_sunPosX;
uniform float u_sunPosY;
uniform float u_strength;
uniform float u_overdrive;
uniform vec3 u_horizonCol;
uniform vec3 u_accentCol;

void main() {
  vec2 uv = v_uv;

  // Compute Dawn / Day / Dusk / Night weights from 0..24 hour clock
  float dawnW = smoothstep(4.5, 6.5, u_hour) * (1.0 - smoothstep(7.5, 9.2, u_hour));
  float duskW = smoothstep(16.8, 18.6, u_hour) * (1.0 - smoothstep(19.6, 21.2, u_hour));
  float dayW = smoothstep(6.2, 8.8, u_hour) * (1.0 - smoothstep(17.2, 19.4, u_hour));
  float nightW = clamp(1.0 - dayW - dawnW * 0.7 - duskW * 0.7, 0.0, 1.0);

  // Subtle screen-space radial distance from solar/lunar azimuth
  vec2 sunUv = vec2(u_sunPosX, u_sunPosY);
  float dSun = length((uv - sunUv) * vec2(1.45, 1.0));
  float sunShaft = exp(-dSun * 3.1) * (0.38 * dayW + 0.62 * dawnW + 0.68 * duskW);
  float moonGlow = exp(-dSun * 3.8) * 0.34 * nightW;

  // Horizon scatter band around y = 0.52 (WebGL uv.y goes bottom->top: 0..1)
  float horizonBand = exp(-abs(uv.y - 0.54) * 5.2);

  vec3 warmGold = vec3(1.0, 0.74, 0.38);
  vec3 dawnCol  = vec3(0.98, 0.62, 0.42);
  vec3 duskCol  = vec3(0.96, 0.45, 0.32);
  vec3 nightRim = vec3(0.24, 0.48, 0.88);

  vec3 lightCol =
      dayW   * mix(u_horizonCol, warmGold, 0.45)
    + dawnW  * dawnCol
    + duskW  * duskCol
    + nightW * nightRim;

  vec3 glow =
      lightCol * (sunShaft * 0.58 + horizonBand * (0.14 * dayW + 0.24 * dawnW + 0.28 * duskW + 0.14 * nightW))
    + vec3(0.68, 0.86, 1.0) * moonGlow;

  // Subtle warm ground torch/hearth bounce during night
  float lowerWarmth = smoothstep(0.45, 0.0, uv.y) * nightW * 0.18;
  glow += vec3(0.95, 0.64, 0.25) * lowerWarmth;

  // Hero overdrive / combat energy edge aura
  float edge = smoothstep(0.32, 0.85, length(uv - vec2(0.5, 0.5)));
  glow += u_accentCol * (edge * (0.12 + u_overdrive * 0.36));

  float alpha = clamp((length(glow) * 0.48 + 0.04) * u_strength, 0.0, 0.42);
  gl_FragColor = vec4(glow * alpha, alpha);
}
`;

function hexToVec3(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) / 255;
    const g = parseInt(clean[1] + clean[1], 16) / 255;
    const b = parseInt(clean[2] + clean[2], 16) / 255;
    return [Number.isFinite(r) ? r : 0.4, Number.isFinite(g) ? g : 0.7, Number.isFinite(b) ? b : 0.95];
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return [Number.isFinite(r) ? r : 0.4, Number.isFinite(g) ? g : 0.7, Number.isFinite(b) ? b : 0.95];
  }
  return [0.4, 0.7, 0.95];
}

export class WebGLHybridAtmospherePass {
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private buffer: WebGLBuffer | null = null;
  private disposed = false;
  private lost = false;

  private uTime: WebGLUniformLocation | null = null;
  private uHour: WebGLUniformLocation | null = null;
  private uSunPosX: WebGLUniformLocation | null = null;
  private uSunPosY: WebGLUniformLocation | null = null;
  private uStrength: WebGLUniformLocation | null = null;
  private uOverdrive: WebGLUniformLocation | null = null;
  private uHorizonCol: WebGLUniformLocation | null = null;
  private uAccentCol: WebGLUniformLocation | null = null;
  private onContextLostCb?: () => void;

  constructor(private canvas: HTMLCanvasElement, onContextLost?: () => void) {
    this.onContextLostCb = onContextLost;
    const gl =
      (canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }) as WebGLRenderingContext | null) ||
      (canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }) as WebGLRenderingContext | null);
    if (!gl) {
      throw new Error('WebGL unavailable for Hybrid Atmosphere Pass');
    }
    this.gl = gl;

    const vs = this.compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      throw new Error('Failed to compile Hybrid shader');
    }

    const prog = gl.createProgram();
    if (!prog) throw new Error('Failed to create WebGL program');
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error('Hybrid shader link error');
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    this.program = prog;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.buffer = buf;

    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    this.uTime = gl.getUniformLocation(prog, 'u_time');
    this.uHour = gl.getUniformLocation(prog, 'u_hour');
    this.uSunPosX = gl.getUniformLocation(prog, 'u_sunPosX');
    this.uSunPosY = gl.getUniformLocation(prog, 'u_sunPosY');
    this.uStrength = gl.getUniformLocation(prog, 'u_strength');
    this.uOverdrive = gl.getUniformLocation(prog, 'u_overdrive');
    this.uHorizonCol = gl.getUniformLocation(prog, 'u_horizonCol');
    this.uAccentCol = gl.getUniformLocation(prog, 'u_accentCol');

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    canvas.addEventListener('webglcontextlost', this.handleLost);
  }

  private handleLost = (e: Event) => {
    e.preventDefault();
    this.lost = true;
    this.onContextLostCb?.();
  };

  private compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  public isAvailable(): boolean {
    return !this.disposed && !this.lost && Boolean(this.gl && this.program);
  }

  public renderPass(opts: {
    width: number;
    height: number;
    time: number;
    worldTimeHour: number;
    camYaw: number;
    quality: GraphicsQuality;
    horizonHex: string;
    accentHex: string;
    overdrive: boolean;
    bloomIntensity?: number;
  }) {
    if (!this.isAvailable() || !this.gl || !this.program) return;
    const gl = this.gl;

    const targetW = Math.max(120, Math.floor(opts.width * 0.5));
    const targetH = Math.max(80, Math.floor(opts.height * 0.5));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    gl.viewport(0, 0, targetW, targetH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this.program);
    const sunX = 0.72 - (((opts.camYaw * 0.08) % 0.4 + 0.4) % 0.4);
    const hourArc = Math.sin(((opts.worldTimeHour - 6) / 24) * Math.PI * 2);
    const sunY = Math.max(0.56, Math.min(0.88, 0.68 + hourArc * 0.18));
    const qMult =
      opts.quality === 'eco'
        ? 0.42
        : opts.quality === 'balanced'
          ? 0.68
          : opts.quality === 'high'
            ? 0.85
            : 1.05;
    const strength = Math.max(0.25, Math.min(1.35, qMult * (0.75 + (opts.bloomIntensity ?? 0.42) * 0.6)));
    const hCol = hexToVec3(opts.horizonHex);
    const aCol = hexToVec3(opts.accentHex);

    gl.uniform1f(this.uTime, opts.time);
    gl.uniform1f(this.uHour, opts.worldTimeHour);
    gl.uniform1f(this.uSunPosX, sunX);
    gl.uniform1f(this.uSunPosY, sunY);
    gl.uniform1f(this.uStrength, strength);
    gl.uniform1f(this.uOverdrive, opts.overdrive ? 1.0 : 0.0);
    gl.uniform3f(this.uHorizonCol, hCol[0], hCol[1], hCol[2]);
    gl.uniform3f(this.uAccentCol, aCol[0], aCol[1], aCol[2]);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener('webglcontextlost', this.handleLost);
    if (this.gl) {
      if (this.buffer) this.gl.deleteBuffer(this.buffer);
      if (this.program) this.gl.deleteProgram(this.program);
      this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    this.gl = null;
    this.program = null;
    this.buffer = null;
  }
}
