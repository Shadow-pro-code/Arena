import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { VignetteShader } from 'three/addons/shaders/VignetteShader.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import type {
  ArenaDef,
  AvatarConfig,
  DisplaySettings,
  GraphicsQuality,
  MonsterArchetype,
  WeaponId,
} from '../types/game';
import { MONSTERS, WEAPONS } from '../data/gameCatalog';
import { WORLD_BUILDINGS, WORLD_REPLICATORS, WORLD_TEMPLES } from '../data/worldLaws';
import type {
  Camera3D,
  RenderFighter,
  RenderMonster,
  RenderScenePayload,
} from './renderer3d';
import { detectWebGLCapability, type WebGLHardwareTier } from './webglCapability';
import { FloatingLabelPlacer } from './floatingLabelPlacer';

const _v3 = new THREE.Vector3();
const _v3b = new THREE.Vector3();
const _c1 = new THREE.Color();
const _c2 = new THREE.Color();
const _c3 = new THREE.Color();
const _dummy = new THREE.Object3D();

interface LightingPreset {
  keyColor: string;
  keyIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  sunDir: [number, number, number];
  exposure: number;
}

const ARENA_LIGHTING: Record<string, LightingPreset> = {
  obsidian_citadel: {
    keyColor: '#FFE0B5',
    keyIntensity: 2.35,
    hemiSky: '#6D8EC5',
    hemiGround: '#1E2436',
    hemiIntensity: 1.05,
    rimColor: '#38BDF8',
    rimIntensity: 0.9,
    sunDir: [26, 38, 18],
    exposure: 1.08,
  },
  magma_caldera: {
    keyColor: '#FF9E5E',
    keyIntensity: 2.45,
    hemiSky: '#7C3E38',
    hemiGround: '#3A140C',
    hemiIntensity: 1.0,
    rimColor: '#F97316',
    rimIntensity: 1.15,
    sunDir: [-22, 34, 24],
    exposure: 1.05,
  },
  glacier_spire: {
    keyColor: '#E8F7FF',
    keyIntensity: 2.25,
    hemiSky: '#A5E3FF',
    hemiGround: '#243B55',
    hemiIntensity: 1.15,
    rimColor: '#67E8F9',
    rimIntensity: 0.95,
    sunDir: [28, 42, -16],
    exposure: 1.04,
  },
  sunstone_dunes: {
    keyColor: '#FFF0C2',
    keyIntensity: 2.65,
    hemiSky: '#FCD34D',
    hemiGround: '#5C3A21',
    hemiIntensity: 1.12,
    rimColor: '#FB923C',
    rimIntensity: 0.85,
    sunDir: [30, 44, 20],
    exposure: 1.06,
  },
  celestial_sanctuary: {
    keyColor: '#FFF5DB',
    keyIntensity: 2.35,
    hemiSky: '#A5B4FC',
    hemiGround: '#2E1E4A',
    hemiIntensity: 1.1,
    rimColor: '#C084FC',
    rimIntensity: 1.05,
    sunDir: [-18, 40, 26],
    exposure: 1.08,
  },
  abyssal_colosseum: {
    keyColor: '#E0C3FC',
    keyIntensity: 2.2,
    hemiSky: '#6366F1',
    hemiGround: '#141225',
    hemiIntensity: 1.0,
    rimColor: '#F43F5E',
    rimIntensity: 1.1,
    sunDir: [20, 32, -22],
    exposure: 1.05,
  },
  etheria_overworld: {
    keyColor: '#FFE7BD',
    keyIntensity: 2.45,
    hemiSky: '#8AD0FF',
    hemiGround: '#2F4636',
    hemiIntensity: 1.18,
    rimColor: '#FDA4AF',
    rimIntensity: 0.8,
    sunDir: [34, 46, 26],
    exposure: 1.1,
  },
  soul_sanctum_abyss: {
    keyColor: '#D8F3FF',
    keyIntensity: 2.38,
    hemiSky: '#2DD4BF',
    hemiGround: '#13162D',
    hemiIntensity: 1.14,
    rimColor: '#C084FC',
    rimIntensity: 1.2,
    sunDir: [22, 36, -18],
    exposure: 1.1,
  },
};

function createProceduralSurfaceTexture(
  kind: 'stone' | 'meadow' | 'sand' | 'lava' | 'ice' | 'wood',
  baseHex: string,
  altHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    // Smooth GTA-Vice stylized brushwork: clean large tonal patches + soft bevel lines (never harsh noisy grit)
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, 'rgba(255,255,255,0.06)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.02)');
    grad.addColorStop(1, 'rgba(255,255,255,0.04)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    if (kind === 'stone') {
      const tile = 64;
      for (let y = 0; y < size; y += tile) {
        for (let x = 0; x < size; x += tile) {
          ctx.fillStyle = ((x / tile + y / tile) & 1) === 0 ? baseHex : altHex;
          ctx.globalAlpha = 0.28;
          ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
          ctx.globalAlpha = 0.16;
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = 0.08;
          ctx.strokeRect(x + 3, y + 3, tile - 6, tile - 6);
        }
      }
      ctx.globalAlpha = 1;
    } else if (kind === 'meadow') {
      ctx.globalAlpha = 0.22;
      for (let i = 0; i < 42; i++) {
        const rx = ((i * 53) % 230) + 12;
        const ry = ((i * 97) % 230) + 12;
        ctx.fillStyle = i % 2 === 0 ? altHex : '#4ADE80';
        ctx.beginPath();
        ctx.ellipse(rx, ry, 18, 9, (i % 5) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (kind === 'sand') {
      ctx.strokeStyle = altHex;
      ctx.lineWidth = 6;
      ctx.globalAlpha = 0.24;
      for (let y = 16; y < size; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(size * 0.33, y - 10, size * 0.66, y + 10, size, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (kind === 'lava') {
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.4;
      for (let i = 0; i < 10; i++) {
        const sy = i * 26;
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.quadraticCurveTo(size * 0.5, sy + ((i & 1) === 0 ? 18 : -18), size, sy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (kind === 'ice') {
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.28;
      for (let i = 0; i < 14; i++) {
        const sx = (i * 37) % size;
        const sy = (i * 61) % size;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 48, sy + 28);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.strokeStyle = altHex;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.22;
      for (let y = 10; y < size; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(3, 6, 16, 0.65)');
    g.addColorStop(0.55, 'rgba(3, 6, 16, 0.28)');
    g.addColorStop(1, 'rgba(3, 6, 16, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface FighterVisualRig {
  signature: string;
  root: THREE.Group;
  squashGroup: THREE.Group;
  tiltGroup: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  backAnchor: THREE.Group;
  weaponGroup: THREE.Group;
  offhandGroup?: THREE.Group;
  shadowDisc: THREE.Mesh;
  auraRing: THREE.Mesh;
  shieldSphere: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
}

interface MonsterVisualRig {
  signature: string;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg?: THREE.Group;
  rightLeg?: THREE.Group;
  leftArm?: THREE.Group;
  rightArm?: THREE.Group;
  shadowDisc: THREE.Mesh;
  telegraphDisc: THREE.Mesh;
  primaryMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
}

export class WebGLRenderer3D {
  public readonly isSoftwareGl: boolean;
  public readonly isLowEndDevice: boolean;
  public readonly hardwareTier: WebGLHardwareTier;
  public readonly webglVersion: 1 | 2;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private fxaaPass: ShaderPass | null = null;
  private envTexture: THREE.Texture | null = null;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private fillLight: THREE.PointLight;
  private skyDomeGeo: THREE.SphereGeometry;
  private skyDomeMat: THREE.ShaderMaterial;
  private skyDome: THREE.Mesh;

  private worldGroup = new THREE.Group();
  private chunkGroup = new THREE.Group();
  private entitiesGroup = new THREE.Group();
  private vfxGroup = new THREE.Group();

  private staticWorldSignature = '';
  private streamedSignature = '';
  private activeQuality: GraphicsQuality = 'impossible';
  private displaySettings: DisplaySettings | null = null;

  // Runtime Dynamic Resolution Scaling (DRS)
  private adaptiveDrsScale = 1.0;
  private drsFrameMsEma = 16.6;
  private drsEvalTimer = 0;
  private currentAppliedPr = 1.0;

  private sharedShadowTex: THREE.CanvasTexture;
  private surfaceTextures = new Map<string, THREE.CanvasTexture>();
  private reusableGeos: THREE.BufferGeometry[] = [];
  private disposableStaticGeos: THREE.BufferGeometry[] = [];
  private disposableStaticMats: THREE.Material[] = [];
  private disposableChunkGeos: THREE.BufferGeometry[] = [];
  private disposableChunkMats: THREE.Material[] = [];
  private sharedChunkGeos: {
    pineTrunk: THREE.CylinderGeometry;
    pineCrown: THREE.ConeGeometry;
    oakTrunk: THREE.CylinderGeometry;
    oakCrown: THREE.DodecahedronGeometry;
    oakSideCrown: THREE.DodecahedronGeometry;
    frostTrunk: THREE.CylinderGeometry;
    frostCrown: THREE.ConeGeometry;
    crystal: THREE.OctahedronGeometry;
    pillar: THREE.CylinderGeometry;
    torchPost: THREE.CylinderGeometry;
    torchFlame: THREE.OctahedronGeometry;
    boulder: THREE.DodecahedronGeometry;
    node: THREE.OctahedronGeometry;
    chest: THREE.BoxGeometry;
    waystone: THREE.CylinderGeometry;
  } | null = null;
  private animatedOrbs: { obj: THREE.Object3D; baseY: number; amp: number; speed: number; spin: number }[] = [];
  private animatedLiquidMats: { mat: THREE.MeshStandardMaterial; baseEmissive: number; speed: number }[] = [];

  private fighterRigs = new Map<string, FighterVisualRig>();
  private monsterRigs = new Map<string, MonsterVisualRig>();
  private dynamicNpcRigs = new Map<string, { root: THREE.Group; body: THREE.Mesh; halo: THREE.Mesh }>();
  private projectilePool: THREE.Mesh[] = [];
  private ringPool: THREE.Mesh[] = [];
  private slashPool: THREE.Mesh[] = [];
  private lightningPool: THREE.Mesh[] = [];
  private dashTrailPool: THREE.Group[] = [];
  private pickupPool: THREE.Group[] = [];
  private particleInstanced: THREE.InstancedMesh;
  private maxParticles = 320;

  private sharedParticleGeo = new THREE.IcosahedronGeometry(0.14, 0);
  private sharedParticleMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
  private sharedProjGeo = new THREE.SphereGeometry(1, 10, 10);
  private sharedRingGeo = new THREE.RingGeometry(0.84, 1.0, 32);
  private sharedSlashGeo = new THREE.RingGeometry(0.42, 1.0, 24, 1, -Math.PI * 0.42, Math.PI * 0.84);
  private sharedBoltGeo = new THREE.CylinderGeometry(0.14, 0.24, 14, 6);
  private sharedPickupGeo = new THREE.OctahedronGeometry(0.42, 0);
  private sharedShadowGeo = new THREE.PlaneGeometry(2.1, 2.1);
  private lockOnGroup = new THREE.Group();
  private lockOnOuterMat = new THREE.MeshBasicMaterial({
    color: '#38BDF8',
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  private lockOnInnerMat = new THREE.MeshBasicMaterial({
    color: '#FDE047',
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  private currentWidth = 1280;
  private currentHeight = 720;
  private lastRenderTime = performance.now();
  private contextLost = false;
  private disposed = false;
  private labelPlacer = new FloatingLabelPlacer();

  private onContextLostCb?: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    initialQuality: GraphicsQuality,
    onContextLost?: () => void
  ) {
    const cap = detectWebGLCapability();
    this.isSoftwareGl = cap.isSoftwareGl;
    this.isLowEndDevice = cap.isLowEndDevice;
    this.hardwareTier = cap.hardwareTier;
    this.webglVersion = cap.version === 1 ? 1 : 2;
    this.onContextLostCb = onContextLost;
    this.activeQuality = initialQuality;

    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    const rendererOpts: THREE.WebGLRendererParameters = {
      canvas,
      antialias: !this.isSoftwareGl && !this.isLowEndDevice,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    };

    if (this.webglVersion === 1) {
      this.renderer = new THREE.WebGL1Renderer(rendererOpts) as unknown as THREE.WebGLRenderer;
    } else {
      this.renderer = new THREE.WebGLRenderer(rendererOpts);
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0C1324');
    this.scene.fog = new THREE.FogExp2('#0C1324', 0.0085);

    this.camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.45, 520);

    // Lightweight procedural atmospheric gradient sky dome (1 draw call, zero external textures)
    this.skyDomeGeo = new THREE.SphereGeometry(420, 24, 16);
    this.skyDomeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTopColor: { value: new THREE.Color('#091022') },
        uHorizonColor: { value: new THREE.Color('#1B2D4B') },
        uBottomColor: { value: new THREE.Color('#0A0F1A') },
        uSunDir: { value: new THREE.Vector3(0.4, 0.7, -0.5).normalize() },
        uSunAlpha: { value: 0.9 },
        uMoonAlpha: { value: 0.0 },
        uStarAlpha: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uBottomColor;
        uniform vec3 uSunDir;
        uniform float uSunAlpha;
        uniform float uMoonAlpha;
        uniform float uStarAlpha;
        varying vec3 vLocalPos;
        void main() {
          vec3 dir = normalize(vLocalPos);
          float h = clamp(dir.y, -1.0, 1.0);
          vec3 col = h >= 0.0
            ? mix(uHorizonColor, uTopColor, pow(h, 0.58))
            : mix(uHorizonColor, uBottomColor, pow(-h, 0.65));

          // Procedural stars (strictly when uStarAlpha > 0.02 & above horizon)
          if (uStarAlpha > 0.02 && h > 0.06) {
            vec2 starCell = floor(vec2(atan(dir.z, dir.x) * 42.0, dir.y * 84.0));
            float rnd = fract(sin(dot(starCell, vec2(127.1, 311.7))) * 43758.5453);
            if (rnd > 0.985) {
              float tw = smoothstep(0.985, 0.999, rnd);
              col += vec3(0.75, 0.88, 1.0) * tw * uStarAlpha * smoothstep(0.06, 0.28, h);
            }
          }

          // Solar Disc + Atmospheric Halo
          if (uSunAlpha > 0.02) {
            float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
            float halo = pow(sunDot, 20.0) * 0.42 + smoothstep(0.9965, 0.9992, sunDot) * 1.15;
            col += vec3(1.0, 0.88, 0.62) * halo * uSunAlpha;
          }

          // Silver Moon opposite Sun when Night / Dusk / Dawn
          if (uMoonAlpha > 0.02) {
            vec3 moonDir = normalize(vec3(-uSunDir.x, max(0.24, abs(uSunDir.y) * 0.7 + 0.18), -uSunDir.z));
            float moonDot = max(0.0, dot(dir, moonDir));
            float moonHalo = pow(moonDot, 36.0) * 0.25 + smoothstep(0.9978, 0.9993, moonDot) * 0.95;
            col += vec3(0.84, 0.94, 1.0) * moonHalo * uMoonAlpha;
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(this.skyDomeGeo, this.skyDomeMat);
    this.skyDome.frustumCulled = false;
    this.skyDome.renderOrder = -10;
    this.scene.add(this.skyDome);

    // Mandatory procedural studio environment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    // Three-point + Hemisphere lighting rig
    this.hemiLight = new THREE.HemisphereLight('#8AB4F8', '#1E293B', 1.15);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFE7BD', 2.45);
    this.keyLight.position.set(28, 42, 22);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 120;
    const sBounds = 34;
    this.keyLight.shadow.camera.left = -sBounds;
    this.keyLight.shadow.camera.right = sBounds;
    this.keyLight.shadow.camera.top = sBounds;
    this.keyLight.shadow.camera.bottom = -sBounds;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.025;
    this.keyLight.shadow.radius = 2.6;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight('#38BDF8', 0.95);
    this.rimLight.position.set(-24, 18, -26);
    this.scene.add(this.rimLight);

    // Lightweight dynamic hero aura fill light (shadowless, active on High+ hardware GPUs)
    this.fillLight = new THREE.PointLight('#38BDF8', 0, 18, 1.6);
    this.scene.add(this.fillLight);

    this.scene.add(this.worldGroup);
    this.scene.add(this.chunkGroup);
    this.scene.add(this.entitiesGroup);
    this.scene.add(this.vfxGroup);

    this.sharedShadowTex = createContactShadowTexture();

    this.particleInstanced = new THREE.InstancedMesh(
      this.sharedParticleGeo,
      this.sharedParticleMat,
      this.maxParticles
    );
    this.particleInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleInstanced.frustumCulled = false;
    this.particleInstanced.count = 0;
    this.vfxGroup.add(this.particleInstanced);

    const outerLock = new THREE.Mesh(this.sharedRingGeo, this.lockOnOuterMat);
    outerLock.rotation.x = -Math.PI / 2;
    const innerLock = new THREE.Mesh(this.sharedRingGeo, this.lockOnInnerMat);
    innerLock.rotation.x = -Math.PI / 2;
    innerLock.scale.setScalar(0.72);
    this.lockOnGroup.add(outerLock, innerLock);
    this.lockOnGroup.visible = false;
    this.vfxGroup.add(this.lockOnGroup);

    this.applyQualityRenderSettings(initialQuality);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLostCb?.();
  };

  private handleContextRestored = () => {
    this.contextLost = false;
  };

  private setupPostProcessing(quality: GraphicsQuality) {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.bloomPass = null;
      this.fxaaPass = null;
    }

    const bloomUser = this.displaySettings?.bloomIntensity ?? 1.0;
    const allowHighBloom = !this.isLowEndDevice || bloomUser >= 1.25;
    const useComposer =
      !this.isSoftwareGl &&
      bloomUser > 0.02 &&
      (quality === 'ultra' || quality === 'mythic' || quality === 'impossible' || (quality === 'high' && bloomUser > 0.2 && allowHighBloom));
    if (!useComposer) return;

    const composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    composer.addPass(renderPass);

    const baseBloom = quality === 'impossible' ? 0.42 : quality === 'mythic' ? 0.34 : quality === 'ultra' ? 0.24 : 0.16;
    const bloomStrength = baseBloom * Math.max(0, Math.min(2, bloomUser));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(16, Math.floor(this.currentWidth / 2)), Math.max(16, Math.floor(this.currentHeight / 2))),
      bloomStrength,
      0.42,
      0.85
    );
    composer.addPass(bloomPass);
    this.bloomPass = bloomPass;

    if (quality === 'impossible') {
      const vignettePass = new ShaderPass(VignetteShader);
      vignettePass.uniforms['offset'].value = 0.96;
      vignettePass.uniforms['darkness'].value = 0.38;
      composer.addPass(vignettePass);
    }

    const fxaaPass = new ShaderPass(FXAAShader);
    const pr = this.renderer.getPixelRatio();
    fxaaPass.material.uniforms['resolution'].value.set(
      1 / Math.max(1, this.currentWidth * pr),
      1 / Math.max(1, this.currentHeight * pr)
    );
    composer.addPass(fxaaPass);
    this.fxaaPass = fxaaPass;

    this.composer = composer;
  }

  public setSize(width: number, height: number, force = false) {
    const w = Math.max(160, Math.floor(width));
    const h = Math.max(120, Math.floor(height));
    if (!force && w === this.currentWidth && h === this.currentHeight) return;
    this.currentWidth = w;
    this.currentHeight = h;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);

    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(w, h);
      const pr = this.renderer.getPixelRatio();
      if (this.fxaaPass) {
        this.fxaaPass.material.uniforms['resolution'].value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr));
      }
      if (this.bloomPass) {
        this.bloomPass.resolution.set(Math.max(16, Math.floor(w / 2)), Math.max(16, Math.floor(h / 2)));
      }
    }
  }

  private getSurfaceTexture(
    kind: 'stone' | 'meadow' | 'sand' | 'lava' | 'ice' | 'wood',
    baseHex: string,
    altHex: string
  ): THREE.CanvasTexture {
    const key = `${kind}:${baseHex}:${altHex}`;
    const existing = this.surfaceTextures.get(key);
    if (existing) return existing;
    const tex = createProceduralSurfaceTexture(
      kind,
      baseHex,
      altHex,
      this.renderer.capabilities.getMaxAnisotropy()
    );
    this.surfaceTextures.set(key, tex);
    return tex;
  }

  private clearGroupDisposables(
    group: THREE.Group,
    matsList: THREE.Material[],
    geosList?: THREE.BufferGeometry[]
  ) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
    for (const m of matsList) m.dispose();
    matsList.length = 0;
    if (geosList) {
      for (const g of geosList) g.dispose();
      geosList.length = 0;
    }
  }

  private computeTargetPixelRatio(quality: GraphicsQuality): number {
    const devDpr = window.devicePixelRatio || 1;
    const basePr = this.isSoftwareGl
      ? quality === 'eco'
        ? 0.85
        : 1.0
      : quality === 'eco'
        ? this.isLowEndDevice
          ? 0.72
          : 0.78
        : quality === 'balanced'
          ? this.isLowEndDevice
            ? 0.84
            : Math.min(devDpr, 1.05)
          : quality === 'high'
            ? this.isLowEndDevice
              ? 0.98
              : Math.min(devDpr, 1.35)
            : quality === 'ultra'
              ? Math.min(devDpr, 1.6)
              : quality === 'mythic'
                ? Math.min(devDpr, 1.85)
                : Math.min(devDpr, 2.0);
    const resScale = this.displaySettings?.resolutionScale ?? 1.0;
    return Math.max(0.5, Math.min(2.2, basePr * resScale * this.adaptiveDrsScale));
  }

  private updateEffectivePixelRatio() {
    const targetPr = this.computeTargetPixelRatio(this.activeQuality);
    if (Math.abs(targetPr - this.currentAppliedPr) < 0.025) return;
    this.currentAppliedPr = targetPr;
    this.renderer.setPixelRatio(targetPr);
    this.setSize(this.currentWidth, this.currentHeight, true);
  }

  private applyQualityRenderSettings(quality: GraphicsQuality) {
    this.adaptiveDrsScale = 1.0;
    this.drsEvalTimer = 0;
    const targetPr = this.computeTargetPixelRatio(quality);
    this.currentAppliedPr = targetPr;

    this.renderer.setPixelRatio(targetPr);
    this.renderer.toneMappingExposure =
      quality === 'impossible' ? 1.14 : quality === 'mythic' ? 1.1 : 1.06;

    const shadowsPref = this.displaySettings?.shadowsEnabled ?? true;
    const shadowsOn = !this.isSoftwareGl && quality !== 'eco' && shadowsPref;
    this.renderer.shadowMap.enabled = shadowsOn;
    this.keyLight.castShadow = shadowsOn;
    this.keyLight.shadow.radius = quality === 'impossible' || quality === 'mythic' ? 3.2 : 2.0;

    const mapDim =
      quality === 'impossible' || quality === 'mythic'
        ? 2048
        : quality === 'ultra'
          ? 1536
          : quality === 'high'
            ? 1024
            : quality === 'balanced'
              ? this.isLowEndDevice
                ? 512
                : 1024
              : 512;
    if (this.keyLight.shadow.mapSize.x !== mapDim) {
      this.keyLight.shadow.mapSize.set(mapDim, mapDim);
      if (this.keyLight.shadow.map) {
        this.keyLight.shadow.map.dispose();
        this.keyLight.shadow.map = null;
      }
    }

    this.setupPostProcessing(quality);
    this.setSize(this.currentWidth, this.currentHeight, true);
  }

  public setDisplaySettings(ds: DisplaySettings) {
    const prev = this.displaySettings;
    const changed =
      !prev ||
      prev.resolutionScale !== ds.resolutionScale ||
      prev.shadowsEnabled !== ds.shadowsEnabled ||
      prev.bloomIntensity !== ds.bloomIntensity;
    this.displaySettings = { ...ds };
    if (changed) {
      this.applyQualityRenderSettings(this.activeQuality);
    }
  }

  private ensureQualityMode(quality: GraphicsQuality) {
    if (this.activeQuality === quality) return;
    this.activeQuality = quality;
    this.applyQualityRenderSettings(quality);
  }

  private syncStaticWorld(payload: RenderScenePayload) {
    const arena = payload.arena;
    const sig = `${arena.id}|${payload.quality}|${arena.platforms.length}|${arena.pillars.length}|${arena.shrines.length}`;
    if (this.staticWorldSignature === sig) return;
    this.staticWorldSignature = sig;

    this.clearGroupDisposables(this.worldGroup, this.disposableStaticMats, this.disposableStaticGeos);
    this.animatedOrbs.length = 0;
    this.animatedLiquidMats.length = 0;

    const floorKind: 'stone' | 'meadow' | 'sand' | 'lava' | 'ice' =
      arena.isOverworld
        ? 'meadow'
        : arena.id === 'magma_caldera'
          ? 'lava'
          : arena.id === 'glacier_spire'
            ? 'ice'
            : arena.id === 'sunstone_dunes'
              ? 'sand'
              : 'stone';

    const floorTex = this.getSurfaceTexture(floorKind, arena.floorMain, arena.floorAlt);
    floorTex.repeat.set(arena.isOverworld ? 64 : 10, arena.isOverworld ? 64 : 10);

    const isStylizedMax = payload.quality === 'impossible' || payload.quality === 'mythic';
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: isStylizedMax ? 0.72 : 0.85,
      metalness: 0.08,
      envMapIntensity: isStylizedMax ? 0.38 : 0.25,
    });
    this.disposableStaticMats.push(floorMat);

    // Main arena ground cylinder (extends smoothly into fog on overworld!)
    const groundGeo = new THREE.CylinderGeometry(arena.radius, arena.radius * 1.04, 1.4, 48);
    this.disposableStaticGeos.push(groundGeo);
    const groundMesh = new THREE.Mesh(groundGeo, floorMat);
    groundMesh.position.y = -0.7;
    groundMesh.receiveShadow = true;
    this.worldGroup.add(groundMesh);

    // Outer natural skirt beyond playable radius so horizon blends into fog cleanly
    const skirtGeo = new THREE.RingGeometry(arena.radius * 0.98, arena.radius + (arena.isOverworld ? 260 : 80), 48);
    this.disposableStaticGeos.push(skirtGeo);
    const skirtMat = new THREE.MeshStandardMaterial({
      color: arena.floorAlt,
      roughness: 0.92,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    this.disposableStaticMats.push(skirtMat);
    const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
    skirtMesh.rotation.x = -Math.PI / 2;
    skirtMesh.position.y = -0.05;
    skirtMesh.receiveShadow = true;
    this.worldGroup.add(skirtMesh);

    // Perimeter rim ring
    if (!arena.isOverworld) {
      const trimGeo = new THREE.TorusGeometry(arena.radius, 0.35, 10, 64);
      this.disposableStaticGeos.push(trimGeo);
      const trimMat = new THREE.MeshStandardMaterial({
        color: arena.floorTrim,
        roughness: 0.32,
        metalness: 0.65,
        emissive: arena.floorTrim,
        emissiveIntensity: 0.22,
      });
      this.disposableStaticMats.push(trimMat);
      const trimMesh = new THREE.Mesh(trimGeo, trimMat);
      trimMesh.rotation.x = Math.PI / 2;
      trimMesh.position.y = 0.05;
      this.worldGroup.add(trimMesh);
    }

    // Terrain Zones (water lakes, lava pools, meadows, ice patches, rune pads)
    for (const tz of arena.terrainZones) {
      const tzGeo = new THREE.CircleGeometry(tz.radius, 32);
      this.disposableStaticGeos.push(tzGeo);
      const isLiquid = tz.kind === 'magma_pool' || tz.kind === 'water_lake' || tz.kind === 'healing_spring';
      const baseEmissive = tz.kind === 'magma_pool' ? 0.62 : tz.kind === 'rune_pad' ? 0.45 : tz.kind === 'healing_spring' ? 0.24 : 0;
      const tzMat = isLiquid
        ? new THREE.MeshPhysicalMaterial({
            color: tz.color,
            roughness: 0.12,
            metalness: 0.28,
            clearcoat: 0.88,
            clearcoatRoughness: 0.08,
            ior: 1.33,
            envMapIntensity: 1.35,
            emissive: tz.kind === 'magma_pool' || tz.kind === 'healing_spring' ? tz.color : '#000000',
            emissiveIntensity: baseEmissive,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          })
        : new THREE.MeshStandardMaterial({
            color: tz.color,
            roughness: 0.78,
            metalness: 0.08,
            emissive: tz.kind === 'rune_pad' ? tz.color : '#000000',
            emissiveIntensity: baseEmissive,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          });
      this.disposableStaticMats.push(tzMat);
      if (baseEmissive > 0) {
        this.animatedLiquidMats.push({
          mat: tzMat,
          baseEmissive,
          speed: tz.kind === 'magma_pool' ? 2.4 : 1.7,
        });
      }
      const tzMesh = new THREE.Mesh(tzGeo, tzMat);
      tzMesh.rotation.x = -Math.PI / 2;
      tzMesh.position.set(tz.x, 0.03, tz.z);
      tzMesh.receiveShadow = true;
      this.worldGroup.add(tzMesh);
    }

    // Elevated Platforms
    const platMat = new THREE.MeshStandardMaterial({
      map: this.getSurfaceTexture('stone', arena.platformWall, arena.floorTrim),
      roughness: 0.62,
      metalness: 0.22,
    });
    const platCapMat = new THREE.MeshStandardMaterial({
      color: arena.floorAlt,
      roughness: 0.52,
      metalness: 0.25,
    });
    this.disposableStaticMats.push(platMat, platCapMat);

    for (const plat of arena.platforms) {
      const bodyGeo = new THREE.CylinderGeometry(plat.radius * 0.98, plat.radius * 1.05, plat.height, 24);
      const capGeo = new THREE.CylinderGeometry(plat.radius, plat.radius, 0.16, 24);
      this.disposableStaticGeos.push(bodyGeo, capGeo);
      const body = new THREE.Mesh(bodyGeo, platMat);
      body.position.set(plat.x, plat.height * 0.5, plat.z);
      body.castShadow = true;
      body.receiveShadow = true;
      this.worldGroup.add(body);

      const cap = new THREE.Mesh(capGeo, platCapMat);
      cap.position.set(plat.x, plat.height - 0.06, plat.z);
      cap.receiveShadow = true;
      this.worldGroup.add(cap);
    }

    // Sculpted Pillars (composite base + shaft + glowing crystal cap)
    const pilMat = new THREE.MeshStandardMaterial({
      color: arena.pillarColor,
      roughness: 0.48,
      metalness: 0.35,
    });
    const pilAccMat = new THREE.MeshStandardMaterial({
      color: arena.pillarAccent,
      emissive: arena.pillarAccent,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.6,
    });
    this.disposableStaticMats.push(pilMat, pilAccMat);

    for (const p of arena.pillars) {
      const grp = new THREE.Group();
      grp.position.set(p.x, 0, p.z);

      const baseGeo = new THREE.CylinderGeometry(p.radius * 1.18, p.radius * 1.3, 0.7, 8);
      const shaftGeo = new THREE.CylinderGeometry(p.radius * 0.88, p.radius * 1.02, p.height, 8);
      const capGeo = new THREE.OctahedronGeometry(p.radius * 0.85, 0);
      this.disposableStaticGeos.push(baseGeo, shaftGeo, capGeo);

      const bMesh = new THREE.Mesh(baseGeo, pilMat);
      bMesh.position.y = 0.35;
      bMesh.castShadow = true;
      bMesh.receiveShadow = true;
      grp.add(bMesh);

      const sMesh = new THREE.Mesh(shaftGeo, pilMat);
      sMesh.position.y = p.height * 0.5;
      sMesh.castShadow = true;
      sMesh.receiveShadow = true;
      grp.add(sMesh);

      const cMesh = new THREE.Mesh(capGeo, pilAccMat);
      cMesh.position.y = p.height + p.radius * 0.75;
      grp.add(cMesh);

      this.worldGroup.add(grp);
    }

    // Grand Arches
    for (const arch of arena.arches) {
      const grp = new THREE.Group();
      grp.position.set(arch.x, 0, arch.z);
      grp.rotation.y = arch.rotY;
      const colGeo = new THREE.BoxGeometry(0.95, arch.height, 0.95);
      const lintelGeo = new THREE.BoxGeometry(arch.width + 1.4, 0.9, 1.15);
      this.disposableStaticGeos.push(colGeo, lintelGeo);

      const leftCol = new THREE.Mesh(colGeo, pilMat);
      leftCol.position.set(-arch.width * 0.5, arch.height * 0.5, 0);
      leftCol.castShadow = true;
      grp.add(leftCol);

      const rightCol = new THREE.Mesh(colGeo, pilMat);
      rightCol.position.set(arch.width * 0.5, arch.height * 0.5, 0);
      rightCol.castShadow = true;
      grp.add(rightCol);

      const lintel = new THREE.Mesh(lintelGeo, pilAccMat);
      lintel.position.set(0, arch.height + 0.35, 0);
      lintel.castShadow = true;
      grp.add(lintel);

      this.worldGroup.add(grp);
    }

    // Shrines (pedestal + floating rotating rune crystal)
    for (const sh of arena.shrines) {
      const baseH = this.samplePlatformHeight(arena, sh.x, sh.z);
      const grp = new THREE.Group();
      grp.position.set(sh.x, baseH, sh.z);

      const pedGeo = new THREE.CylinderGeometry(0.95, 1.2, 0.45, 12);
      const orbGeo = new THREE.OctahedronGeometry(0.55, 0);
      this.disposableStaticGeos.push(pedGeo, orbGeo);

      const shMat = new THREE.MeshStandardMaterial({
        color: sh.color,
        emissive: sh.color,
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.5,
      });
      this.disposableStaticMats.push(shMat);

      const ped = new THREE.Mesh(pedGeo, pilMat);
      ped.position.y = 0.22;
      ped.castShadow = true;
      grp.add(ped);

      const orb = new THREE.Mesh(orbGeo, shMat);
      orb.position.y = 1.65;
      grp.add(orb);
      this.animatedOrbs.push({ obj: orb, baseY: 1.65, amp: 0.16, speed: 2.3, spin: 1.4 });

      this.worldGroup.add(grp);
    }

    // Overworld Fixed Landmarks (Portals + NPCs + Secret Boss Shrines + Event Zones)
    if (arena.worldPortals) {
      for (const wp of arena.worldPortals) {
        const grp = new THREE.Group();
        grp.position.set(wp.x, 0, wp.z);
        const torusGeo = new THREE.TorusGeometry(1.75, 0.22, 10, 28);
        const pedGeo = new THREE.CylinderGeometry(2.1, 2.3, 0.35, 16);
        this.disposableStaticGeos.push(torusGeo, pedGeo);
        const portMat = new THREE.MeshStandardMaterial({
          color: wp.color,
          emissive: wp.color,
          emissiveIntensity: 0.9,
          roughness: 0.2,
          metalness: 0.65,
        });
        this.disposableStaticMats.push(portMat);
        const ped = new THREE.Mesh(pedGeo, pilMat);
        ped.position.y = 0.17;
        grp.add(ped);
        const ring = new THREE.Mesh(torusGeo, portMat);
        ring.position.y = 2.15;
        grp.add(ring);
        this.animatedOrbs.push({ obj: ring, baseY: 2.15, amp: 0.1, speed: 1.6, spin: 0.75 });
        this.worldGroup.add(grp);
      }
    }
  }

  private getChunkBaseGeos() {
    if (!this.sharedChunkGeos) {
      this.sharedChunkGeos = {
        pineTrunk: new THREE.CylinderGeometry(0.22, 0.36, 2.6, 7),
        pineCrown: new THREE.ConeGeometry(1.55, 3.4, 8),
        oakTrunk: new THREE.CylinderGeometry(0.3, 0.45, 2.6, 8),
        oakCrown: new THREE.DodecahedronGeometry(1.75, 1),
        oakSideCrown: new THREE.DodecahedronGeometry(1.15, 1),
        frostTrunk: new THREE.CylinderGeometry(0.2, 0.34, 2.4, 7),
        frostCrown: new THREE.ConeGeometry(1.48, 3.3, 8),
        crystal: new THREE.OctahedronGeometry(0.85, 0),
        pillar: new THREE.CylinderGeometry(0.45, 0.58, 3.6, 8),
        torchPost: new THREE.CylinderGeometry(0.14, 0.22, 2.6, 7),
        torchFlame: new THREE.OctahedronGeometry(0.32, 0),
        boulder: new THREE.DodecahedronGeometry(1.1, 0),
        node: new THREE.OctahedronGeometry(0.55, 0),
        chest: new THREE.BoxGeometry(1.15, 0.75, 0.85),
        waystone: new THREE.CylinderGeometry(0.35, 0.6, 2.8, 6),
      };
    }
    return this.sharedChunkGeos;
  }

  private syncStreamedChunks(payload: RenderScenePayload) {
    const arena = payload.arena;
    const props = arena.sceneryProps || [];
    const nodes = arena.worldNodes || [];
    const chests = arena.worldChests || [];
    const waystones = arena.worldWaystones || [];
    const openedSet = new Set(payload.openedChests || []);
    const gatheredSet = new Set(payload.gatheredNodeIds || []);
    const bossShrines = payload.secretBossShrines || [];
    const defeatedBosses = new Set(payload.defeatedSecretBossIds || []);
    const eventZones = payload.worldEventZones || [];
    const completedEvents = new Set(payload.completedWorldEventIds || []);
    const claimedTemplesSet = new Set(payload.claimedTemples || []);
    const heavyShadows = !this.isLowEndDevice && this.activeQuality !== 'eco' && this.activeQuality !== 'balanced';

    const atlasZones = arena.isOverworld ? arena.terrainZones.filter((tz) => tz.id.startsWith('atlas_')) : [];
    const sig = `${props.length}|${atlasZones.length}|${atlasZones[0]?.id ?? ''}|${nodes.length}|${chests.length}|${waystones.length}|${openedSet.size}|${gatheredSet.size}|${defeatedBosses.size}|${completedEvents.size}|${claimedTemplesSet.size}|${arena.isOverworld ? 1 : 0}|${heavyShadows ? 1 : 0}|${props[0]?.x ?? 0}`;
    if (this.streamedSignature === sig) return;
    this.streamedSignature = sig;

    this.clearGroupDisposables(this.chunkGroup, this.disposableChunkMats, this.disposableChunkGeos);

    const baseGeos = this.getChunkBaseGeos();
    const woodMat = new THREE.MeshStandardMaterial({ color: '#6B4423', roughness: 0.82 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#22C55E', roughness: 0.62 });
    const oakMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.65 });
    const frostMat = new THREE.MeshStandardMaterial({ color: '#7DD3FC', roughness: 0.35 });
    const tintedLeafMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.62 });
    const tintedFlameMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
    const tintedNodeMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: '#0F172A',
      emissiveIntensity: 0.18,
      roughness: 0.25,
      metalness: 0.42,
    });
    const rockMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.85, metalness: 0.1 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#0284C7',
      emissiveIntensity: 0.65,
      roughness: 0.18,
      metalness: 0.5,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#F59E0B',
      emissive: '#D97706',
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.82,
    });
    this.disposableChunkMats.push(
      woodMat,
      leafMat,
      oakMat,
      frostMat,
      tintedLeafMat,
      tintedFlameMat,
      tintedNodeMat,
      rockMat,
      crystalMat,
      goldMat
    );

    // Streamed Atlas Terrain Zones (Rivers, Ocean/Sea Shores, Volcanic Ash/Lava, Great Forests)
    for (const tz of atlasZones) {
      const tzGeo = new THREE.CircleGeometry(tz.radius, 22);
      const isLiquid = tz.kind === 'water_lake' || tz.kind === 'magma_pool';
      const tzMat = new THREE.MeshStandardMaterial({
        color: tz.color,
        roughness: isLiquid ? 0.16 : tz.kind === 'stone_plaza' ? 0.92 : 0.84,
        metalness: isLiquid ? 0.34 : 0.06,
        emissive: tz.kind === 'magma_pool' ? tz.color : '#000000',
        emissiveIntensity: tz.kind === 'magma_pool' ? 0.55 : 0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      this.disposableChunkGeos.push(tzGeo);
      this.disposableChunkMats.push(tzMat);
      const tzMesh = new THREE.Mesh(tzGeo, tzMat);
      tzMesh.rotation.x = -Math.PI / 2;
      tzMesh.position.set(tz.x, tz.kind === 'water_lake' ? 0.02 : tz.kind === 'stone_plaza' ? 0.017 : 0.015, tz.z);
      tzMesh.receiveShadow = true;
      this.chunkGroup.add(tzMesh);
    }

    // Bucket repeatable props so hundreds of meshes render in ~10 InstancedMesh draw calls
    const pines: typeof props = [];
    const oaks: typeof props = [];
    const frosts: typeof props = [];
    const crystals: typeof props = [];
    const pillars: typeof props = [];
    const torches: typeof props = [];
    const boulders: typeof props = [];

    for (const sp of props) {
      if (sp.kind === 'pine_tree') pines.push(sp);
      else if (sp.kind === 'oak_tree') oaks.push(sp);
      else if (sp.kind === 'frost_pine') frosts.push(sp);
      else if (sp.kind === 'crystal_cluster') crystals.push(sp);
      else if (sp.kind === 'ruin_pillar') pillars.push(sp);
      else if (sp.kind === 'torch_stand') torches.push(sp);
      else if (
        sp.kind !== 'cottage' &&
        sp.kind !== 'guild_manor' &&
        sp.kind !== 'citadel_keep' &&
        sp.kind !== 'city_wall_segment' &&
        sp.kind !== 'watch_tower' &&
        sp.kind !== 'market_pavilion' &&
        sp.kind !== 'harbor_dock' &&
        sp.kind !== 'elf_canopy_spire' &&
        sp.kind !== 'fountain' &&
        sp.kind !== 'campfire' &&
        sp.kind !== 'stone_bridge' &&
        sp.kind !== 'cliff_spire' &&
        sp.kind !== 'dungeon_gate'
      ) {
        boulders.push(sp);
      } else {
        const s = sp.scale || 1;
        const grp = new THREE.Group();
        grp.position.set(sp.x, 0, sp.z);
        if (sp.rotY) grp.rotation.y = sp.rotY;

        if (sp.kind === 'cottage') {
          const h = 3.2 * s;
          const w = 3.8 * s;
          const wallGeo = new THREE.BoxGeometry(w, h, w);
          const roofGeo = new THREE.ConeGeometry(w * 0.85, 1.8 * s, 4);
          this.disposableChunkGeos.push(wallGeo, roofGeo);
          const houseMat = new THREE.MeshStandardMaterial({
            color: sp.color || '#CBD5E1',
            roughness: 0.72,
          });
          this.disposableChunkMats.push(houseMat);
          const wall = new THREE.Mesh(wallGeo, houseMat);
          wall.position.y = h * 0.5;
          wall.castShadow = true;
          wall.receiveShadow = true;
          grp.add(wall);
          const roof = new THREE.Mesh(roofGeo, woodMat);
          roof.rotation.y = Math.PI / 4;
          roof.position.y = h + 0.9 * s;
          roof.castShadow = true;
          grp.add(roof);
          if (sp.buildingId) {
            const doorGeo = new THREE.BoxGeometry(1.1 * s, 1.85 * s, 0.16 * s);
            const doorMat = new THREE.MeshBasicMaterial({ color: '#FDE68A' });
            this.disposableChunkGeos.push(doorGeo);
            this.disposableChunkMats.push(doorMat);
            const door = new THREE.Mesh(doorGeo, doorMat);
            door.position.set(0, 0.95 * s, w * 0.51);
            grp.add(door);
          }
        } else if (sp.kind === 'guild_manor') {
          const wallMat = new THREE.MeshStandardMaterial({ color: sp.color || '#E2D9C8', roughness: 0.74 });
          const roofMat = new THREE.MeshStandardMaterial({ color: sp.accentColor || '#991B1B', roughness: 0.65 });
          const trimMat = new THREE.MeshStandardMaterial({ color: '#5C3A21', roughness: 0.82 });
          const glowMat = new THREE.MeshBasicMaterial({ color: '#FDE68A' });
          const plinthGeo = new THREE.BoxGeometry(4.6 * s, 0.45 * s, 4.2 * s);
          const lowerGeo = new THREE.BoxGeometry(4.2 * s, 2.4 * s, 3.8 * s);
          const upperGeo = new THREE.BoxGeometry(4.65 * s, 1.75 * s, 4.25 * s);
          const beltGeo = new THREE.BoxGeometry(4.8 * s, 0.24 * s, 4.4 * s);
          const roofGeo = new THREE.ConeGeometry(3.45 * s, 2.05 * s, 4);
          const chimneyGeo = new THREE.BoxGeometry(0.55 * s, 1.65 * s, 0.55 * s);
          const doorGeo = new THREE.BoxGeometry(1.15 * s, 1.95 * s, 0.18 * s);
          const winGeo = new THREE.BoxGeometry(0.66 * s, 0.72 * s, 0.14 * s);
          this.disposableChunkGeos.push(plinthGeo, lowerGeo, upperGeo, beltGeo, roofGeo, chimneyGeo, doorGeo, winGeo);
          this.disposableChunkMats.push(wallMat, roofMat, trimMat, glowMat);

          const plinth = new THREE.Mesh(plinthGeo, rockMat);
          plinth.position.y = 0.225 * s;
          plinth.receiveShadow = true;
          const lower = new THREE.Mesh(lowerGeo, wallMat);
          lower.position.y = 1.65 * s;
          lower.castShadow = true;
          lower.receiveShadow = true;
          const belt = new THREE.Mesh(beltGeo, trimMat);
          belt.position.y = 2.85 * s;
          const upper = new THREE.Mesh(upperGeo, wallMat);
          upper.position.y = 3.725 * s;
          upper.castShadow = true;
          upper.receiveShadow = true;
          const roof = new THREE.Mesh(roofGeo, roofMat);
          roof.rotation.y = Math.PI / 4;
          roof.position.y = 5.62 * s;
          roof.castShadow = true;
          const chimney = new THREE.Mesh(chimneyGeo, rockMat);
          chimney.position.set(1.25 * s, 5.45 * s, -0.85 * s);
          chimney.castShadow = heavyShadows;
          grp.add(plinth, lower, belt, upper, roof, chimney);

          const door = new THREE.Mesh(doorGeo, sp.buildingId ? glowMat : trimMat);
          door.position.set(0, 1.2 * s, 1.94 * s);
          grp.add(door);

          for (const sx of [-1.2 * s, 1.2 * s]) {
            const winUp = new THREE.Mesh(winGeo, glowMat);
            winUp.position.set(sx, 3.75 * s, 2.15 * s);
            const winLow = new THREE.Mesh(winGeo, glowMat);
            winLow.position.set(sx, 1.7 * s, 1.93 * s);
            grp.add(winUp, winLow);
          }

          if (sp.buildingId) {
            const signBeam = new THREE.Mesh(new THREE.BoxGeometry(1.6 * s, 0.28 * s, 0.16 * s), glowMat);
            this.disposableChunkGeos.push(signBeam.geometry);
            signBeam.position.set(0, 2.48 * s, 2.02 * s);
            grp.add(signBeam);
          }
        } else if (sp.kind === 'citadel_keep') {
          const wallMat = new THREE.MeshStandardMaterial({ color: sp.color || '#CBD5E1', roughness: 0.78 });
          const accentMat = new THREE.MeshStandardMaterial({
            color: sp.accentColor || '#E6B85C',
            emissive: sp.accentColor || '#E6B85C',
            emissiveIntensity: 0.28,
            roughness: 0.36,
            metalness: 0.45,
          });
          const gateMat = new THREE.MeshBasicMaterial({ color: '#FDE68A' });
          const baseGeo = new THREE.BoxGeometry(8.0 * s, 0.7 * s, 8.0 * s);
          const bodyGeo = new THREE.BoxGeometry(6.4 * s, 5.4 * s, 6.4 * s);
          const donjonGeo = new THREE.BoxGeometry(3.6 * s, 2.6 * s, 3.6 * s);
          const donjonRoofGeo = new THREE.ConeGeometry(2.85 * s, 2.1 * s, 4);
          const turretGeo = new THREE.CylinderGeometry(0.95 * s, 1.05 * s, 6.8 * s, 8);
          const turretCapGeo = new THREE.ConeGeometry(1.18 * s, 1.55 * s, 8);
          const gateGeo = new THREE.BoxGeometry(1.8 * s, 2.6 * s, 0.2 * s);
          const bannerGeo = new THREE.BoxGeometry(1.5 * s, 1.9 * s, 0.16 * s);
          this.disposableChunkGeos.push(baseGeo, bodyGeo, donjonGeo, donjonRoofGeo, turretGeo, turretCapGeo, gateGeo, bannerGeo);
          this.disposableChunkMats.push(wallMat, accentMat, gateMat);

          const base = new THREE.Mesh(baseGeo, rockMat);
          base.position.y = 0.35 * s;
          base.receiveShadow = true;
          const body = new THREE.Mesh(bodyGeo, wallMat);
          body.position.y = 3.4 * s;
          body.castShadow = true;
          body.receiveShadow = true;
          const donjon = new THREE.Mesh(donjonGeo, wallMat);
          donjon.position.y = 7.4 * s;
          donjon.castShadow = true;
          const donjonRoof = new THREE.Mesh(donjonRoofGeo, accentMat);
          donjonRoof.rotation.y = Math.PI / 4;
          donjonRoof.position.y = 9.75 * s;
          donjonRoof.castShadow = heavyShadows;
          const gate = new THREE.Mesh(gateGeo, sp.buildingId ? gateMat : woodMat);
          gate.position.set(0, 1.8 * s, 3.24 * s);
          const banner = new THREE.Mesh(bannerGeo, accentMat);
          banner.position.set(0, 4.55 * s, 3.26 * s);
          grp.add(base, body, donjon, donjonRoof, gate, banner);

          for (const sx of [-3.15 * s, 3.15 * s]) {
            for (const sz of [-3.15 * s, 3.15 * s]) {
              const turret = new THREE.Mesh(turretGeo, wallMat);
              turret.position.set(sx, 3.4 * s, sz);
              turret.castShadow = heavyShadows;
              const cap = new THREE.Mesh(turretCapGeo, accentMat);
              cap.position.set(sx, 7.57 * s, sz);
              grp.add(turret, cap);
            }
          }
        } else if (sp.kind === 'city_wall_segment') {
          const wallMat = new THREE.MeshStandardMaterial({ color: sp.color || '#CBD5E1', roughness: 0.82 });
          const trimMat = new THREE.MeshStandardMaterial({ color: sp.accentColor || '#E6B85C', roughness: 0.45, metalness: 0.38 });
          const wallGeo = new THREE.BoxGeometry(18.0 * s, 4.6 * s, 2.4 * s);
          const ledgeGeo = new THREE.BoxGeometry(18.0 * s, 0.45 * s, 1.2 * s);
          const trimBandGeo = new THREE.BoxGeometry(18.05 * s, 0.34 * s, 0.14 * s);
          const merlonGeo = new THREE.BoxGeometry(1.7 * s, 0.95 * s, 0.72 * s);
          this.disposableChunkGeos.push(wallGeo, ledgeGeo, trimBandGeo, merlonGeo);
          this.disposableChunkMats.push(wallMat, trimMat);

          const wall = new THREE.Mesh(wallGeo, wallMat);
          wall.position.y = 2.3 * s;
          wall.castShadow = true;
          wall.receiveShadow = true;
          const ledge = new THREE.Mesh(ledgeGeo, rockMat);
          ledge.position.set(0, 3.2 * s, -1.3 * s);
          const band = new THREE.Mesh(trimBandGeo, trimMat);
          band.position.set(0, 4.05 * s, 1.22 * s);
          grp.add(wall, ledge, band);

          for (let i = -2; i <= 2; i++) {
            const merlon = new THREE.Mesh(merlonGeo, wallMat);
            merlon.position.set(i * 3.6 * s, 5.05 * s, 0.85 * s);
            merlon.castShadow = heavyShadows;
            grp.add(merlon);
          }
        } else if (sp.kind === 'watch_tower') {
          const wallMat = new THREE.MeshStandardMaterial({ color: sp.color || '#CBD5E1', roughness: 0.78 });
          const trimMat = new THREE.MeshStandardMaterial({ color: sp.accentColor || '#E6B85C', roughness: 0.42, metalness: 0.4 });
          const beaconMat = new THREE.MeshBasicMaterial({ color: sp.accentColor || '#FDE68A' });
          const baseGeo = new THREE.CylinderGeometry(2.25 * s, 2.45 * s, 0.7 * s, 10);
          const shaftGeo = new THREE.CylinderGeometry(1.7 * s, 2.05 * s, 6.2 * s, 10);
          const crownGeo = new THREE.CylinderGeometry(2.3 * s, 1.95 * s, 1.1 * s, 10);
          const roofGeo = new THREE.ConeGeometry(2.55 * s, 2.4 * s, 10);
          const orbGeo = new THREE.SphereGeometry(0.42 * s, 8, 6);
          this.disposableChunkGeos.push(baseGeo, shaftGeo, crownGeo, roofGeo, orbGeo);
          this.disposableChunkMats.push(wallMat, trimMat, beaconMat);

          const base = new THREE.Mesh(baseGeo, rockMat);
          base.position.y = 0.35 * s;
          const shaft = new THREE.Mesh(shaftGeo, wallMat);
          shaft.position.y = 3.4 * s;
          shaft.castShadow = true;
          shaft.receiveShadow = true;
          const crown = new THREE.Mesh(crownGeo, woodMat);
          crown.position.y = 6.9 * s;
          crown.castShadow = heavyShadows;
          const roof = new THREE.Mesh(roofGeo, trimMat);
          roof.position.y = 8.65 * s;
          roof.castShadow = heavyShadows;
          const orb = new THREE.Mesh(orbGeo, beaconMat);
          orb.position.y = 10.05 * s;
          grp.add(base, shaft, crown, roof, orb);
        } else if (sp.kind === 'market_pavilion') {
          const clothMat = new THREE.MeshStandardMaterial({ color: sp.accentColor || '#E6B85C', roughness: 0.65 });
          const frameMat = new THREE.MeshStandardMaterial({ color: sp.color || '#F8FAFC', roughness: 0.72 });
          const postGeo = new THREE.BoxGeometry(0.18 * s, 2.7 * s, 0.18 * s);
          const canopyGeo = new THREE.BoxGeometry(3.9 * s, 0.22 * s, 3.1 * s);
          const counterGeo = new THREE.BoxGeometry(2.8 * s, 0.95 * s, 0.85 * s);
          const crateGeo = new THREE.BoxGeometry(0.65 * s, 0.65 * s, 0.65 * s);
          this.disposableChunkGeos.push(postGeo, canopyGeo, counterGeo, crateGeo);
          this.disposableChunkMats.push(clothMat, frameMat);

          for (const px of [-1.65 * s, 1.65 * s]) {
            for (const pz of [-1.25 * s, 1.25 * s]) {
              const post = new THREE.Mesh(postGeo, woodMat);
              post.position.set(px, 1.35 * s, pz);
              post.castShadow = heavyShadows;
              grp.add(post);
            }
          }
          const canopy = new THREE.Mesh(canopyGeo, clothMat);
          canopy.position.set(0, 2.75 * s, 0);
          canopy.rotation.x = 0.14;
          canopy.castShadow = true;
          const counter = new THREE.Mesh(counterGeo, frameMat);
          counter.position.set(0, 0.48 * s, -0.35 * s);
          counter.castShadow = heavyShadows;
          const crate = new THREE.Mesh(crateGeo, woodMat);
          crate.position.set(1.15 * s, 0.33 * s, 0.55 * s);
          grp.add(canopy, counter, crate);
        } else if (sp.kind === 'harbor_dock') {
          const pierMat = new THREE.MeshStandardMaterial({ color: sp.color || '#8B5E34', roughness: 0.85 });
          const beaconMat = new THREE.MeshBasicMaterial({ color: sp.accentColor || '#38BDF8' });
          const bulkheadGeo = new THREE.BoxGeometry(4.4 * s, 1.0 * s, 2.4 * s);
          const deckGeo = new THREE.BoxGeometry(3.4 * s, 0.36 * s, 9.6 * s);
          const postGeo = new THREE.CylinderGeometry(0.16 * s, 0.18 * s, 0.9 * s, 6);
          const lighthouseGeo = new THREE.CylinderGeometry(0.78 * s, 1.02 * s, 5.2 * s, 10);
          const domeGeo = new THREE.SphereGeometry(0.78 * s, 10, 8);
          this.disposableChunkGeos.push(bulkheadGeo, deckGeo, postGeo, lighthouseGeo, domeGeo);
          this.disposableChunkMats.push(pierMat, beaconMat);

          const bulkhead = new THREE.Mesh(bulkheadGeo, rockMat);
          bulkhead.position.set(0, 0.5 * s, -3.4 * s);
          bulkhead.receiveShadow = true;
          const deck = new THREE.Mesh(deckGeo, pierMat);
          deck.position.set(0, 0.42 * s, 1.8 * s);
          deck.receiveShadow = true;
          deck.castShadow = heavyShadows;
          const tower = new THREE.Mesh(lighthouseGeo, rockMat);
          tower.position.set(2.2 * s, 2.6 * s, -2.8 * s);
          tower.castShadow = true;
          const beacon = new THREE.Mesh(domeGeo, beaconMat);
          beacon.position.set(2.2 * s, 5.45 * s, -2.8 * s);
          grp.add(bulkhead, deck, tower, beacon);

          for (const px of [-1.45 * s, 1.45 * s]) {
            for (const pz of [2.0 * s, 5.5 * s]) {
              const bollard = new THREE.Mesh(postGeo, pierMat);
              bollard.position.set(px, 0.8 * s, pz);
              grp.add(bollard);
            }
          }
        } else if (sp.kind === 'elf_canopy_spire') {
          const barkMat = new THREE.MeshStandardMaterial({ color: sp.color || '#065F46', roughness: 0.72 });
          const crystalGlowMat = new THREE.MeshStandardMaterial({
            color: sp.accentColor || '#34D399',
            emissive: sp.accentColor || '#34D399',
            emissiveIntensity: 0.52,
            roughness: 0.22,
          });
          const trunkGeo = new THREE.CylinderGeometry(1.15 * s, 1.95 * s, 5.4 * s, 9);
          const terraceGeo = new THREE.CylinderGeometry(2.85 * s, 2.4 * s, 0.55 * s, 12);
          const chamberGeo = new THREE.CylinderGeometry(1.4 * s, 1.6 * s, 2.4 * s, 9);
          const spireGeo = new THREE.ConeGeometry(2.7 * s, 3.8 * s, 9);
          const orbGeo = new THREE.SphereGeometry(0.28 * s, 7, 6);
          this.disposableChunkGeos.push(trunkGeo, terraceGeo, chamberGeo, spireGeo, orbGeo);
          this.disposableChunkMats.push(barkMat, crystalGlowMat);

          const trunk = new THREE.Mesh(trunkGeo, barkMat);
          trunk.position.y = 2.7 * s;
          trunk.castShadow = true;
          trunk.receiveShadow = true;
          const terrace = new THREE.Mesh(terraceGeo, woodMat);
          terrace.position.y = 4.1 * s;
          terrace.castShadow = heavyShadows;
          const chamber = new THREE.Mesh(chamberGeo, barkMat);
          chamber.position.y = 5.55 * s;
          const spire = new THREE.Mesh(spireGeo, crystalGlowMat);
          spire.position.y = 8.4 * s;
          spire.castShadow = heavyShadows;
          grp.add(trunk, terrace, chamber, spire);

          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2;
            const lantern = new THREE.Mesh(orbGeo, crystalGlowMat);
            lantern.position.set(Math.cos(a) * 2.55 * s, 3.6 * s, Math.sin(a) * 2.55 * s);
            grp.add(lantern);
          }
        } else if (sp.kind === 'fountain') {
          const basinGeo = new THREE.CylinderGeometry(1.7 * s, 1.9 * s, 0.55 * s, 14);
          const colGeo = new THREE.CylinderGeometry(0.32 * s, 0.44 * s, 1.6 * s, 10);
          this.disposableChunkGeos.push(basinGeo, colGeo);
          const basin = new THREE.Mesh(basinGeo, rockMat);
          basin.position.y = 0.28 * s;
          basin.receiveShadow = true;
          const col = new THREE.Mesh(colGeo, crystalMat);
          col.position.y = 1.0 * s;
          grp.add(basin, col);
        } else if (sp.kind === 'campfire') {
          const logGeo = new THREE.CylinderGeometry(0.14 * s, 0.14 * s, 1.2 * s, 6);
          const emberGeo = new THREE.ConeGeometry(0.38 * s, 0.85 * s, 7);
          this.disposableChunkGeos.push(logGeo, emberGeo);
          const emberMat = new THREE.MeshBasicMaterial({ color: '#FB923C' });
          this.disposableChunkMats.push(emberMat);
          const log1 = new THREE.Mesh(logGeo, woodMat);
          log1.rotation.z = Math.PI / 2;
          log1.position.y = 0.14 * s;
          const flame = new THREE.Mesh(emberGeo, emberMat);
          flame.position.y = 0.55 * s;
          grp.add(log1, flame);
        } else if (sp.kind === 'stone_bridge') {
          const deckGeo = new THREE.BoxGeometry(4.8 * s, 0.42 * s, 10.2 * s);
          const railGeo = new THREE.BoxGeometry(0.32 * s, 0.88 * s, 10.2 * s);
          this.disposableChunkGeos.push(deckGeo, railGeo);
          const bMat = sp.color
            ? (() => {
                const m = new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.8 });
                this.disposableChunkMats.push(m);
                return m;
              })()
            : rockMat;
          const deck = new THREE.Mesh(deckGeo, bMat);
          deck.position.y = 0.25 * s;
          deck.receiveShadow = true;
          deck.castShadow = true;
          grp.add(deck);
          for (const side of [-1, 1]) {
            const rail = new THREE.Mesh(railGeo, bMat);
            rail.position.set(side * 2.24 * s, 0.72 * s, 0);
            rail.castShadow = heavyShadows;
            grp.add(rail);
          }
        } else if (sp.kind === 'cliff_spire') {
          const spireGeo = new THREE.ConeGeometry(2.2 * s, 7.6 * s, 7);
          const shelfGeo = new THREE.CylinderGeometry(1.5 * s, 2.5 * s, 2.2 * s, 7);
          this.disposableChunkGeos.push(spireGeo, shelfGeo);
          const cMat = sp.color
            ? (() => {
                const m = new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.88 });
                this.disposableChunkMats.push(m);
                return m;
              })()
            : rockMat;
          const spire = new THREE.Mesh(spireGeo, cMat);
          spire.position.y = 3.8 * s;
          spire.castShadow = true;
          spire.receiveShadow = true;
          const shelf = new THREE.Mesh(shelfGeo, cMat);
          shelf.position.set(1.3 * s, 1.1 * s, 0.7 * s);
          shelf.castShadow = heavyShadows;
          grp.add(spire, shelf);
        } else if (sp.kind === 'dungeon_gate') {
          const colGeo = new THREE.BoxGeometry(0.85 * s, 4.4 * s, 0.9 * s);
          const archGeo = new THREE.BoxGeometry(4.4 * s, 0.85 * s, 1.05 * s);
          const portalGeo = new THREE.PlaneGeometry(2.4 * s, 3.6 * s);
          this.disposableChunkGeos.push(colGeo, archGeo, portalGeo);
          const pColor = sp.accentColor || '#A855F7';
          const pMat = new THREE.MeshBasicMaterial({
            color: pColor,
            transparent: true,
            opacity: 0.62,
            side: THREE.DoubleSide,
          });
          this.disposableChunkMats.push(pMat);
          for (const side of [-1, 1]) {
            const col = new THREE.Mesh(colGeo, rockMat);
            col.position.set(side * 1.65 * s, 2.2 * s, 0);
            col.castShadow = true;
            grp.add(col);
          }
          const arch = new THREE.Mesh(archGeo, rockMat);
          arch.position.y = 4.4 * s;
          arch.castShadow = true;
          const portal = new THREE.Mesh(portalGeo, pMat);
          portal.position.y = 2.0 * s;
          grp.add(arch, portal);
        }
        this.chunkGroup.add(grp);
      }
    }

    // Instanced Pine Trees
    if (pines.length > 0) {
      const trunkInst = new THREE.InstancedMesh(baseGeos.pineTrunk, woodMat, pines.length);
      const crownInst = new THREE.InstancedMesh(baseGeos.pineCrown, tintedLeafMat, pines.length);
      trunkInst.castShadow = heavyShadows;
      crownInst.castShadow = heavyShadows;
      for (let i = 0; i < pines.length; i++) {
        const sp = pines[i];
        const s = sp.scale || 1;
        _dummy.rotation.set(0, sp.rotY || 0, 0);
        _dummy.scale.setScalar(s);
        _dummy.position.set(sp.x, 1.3 * s, sp.z);
        _dummy.updateMatrix();
        trunkInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(sp.x, 3.5 * s, sp.z);
        _dummy.updateMatrix();
        crownInst.setMatrixAt(i, _dummy.matrix);
        _c1.set(sp.color || '#22C55E');
        crownInst.setColorAt(i, _c1);
      }
      trunkInst.instanceMatrix.needsUpdate = true;
      crownInst.instanceMatrix.needsUpdate = true;
      if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
      trunkInst.computeBoundingSphere();
      crownInst.computeBoundingSphere();
      this.chunkGroup.add(trunkInst, crownInst);
    }

    // Instanced Oak Trees
    if (oaks.length > 0) {
      const trunkInst = new THREE.InstancedMesh(baseGeos.oakTrunk, woodMat, oaks.length);
      const crownInst = new THREE.InstancedMesh(baseGeos.oakCrown, oakMat, oaks.length);
      const sideInst = new THREE.InstancedMesh(baseGeos.oakSideCrown, leafMat, oaks.length);
      trunkInst.castShadow = heavyShadows;
      crownInst.castShadow = heavyShadows;
      sideInst.castShadow = heavyShadows;
      for (let i = 0; i < oaks.length; i++) {
        const sp = oaks[i];
        const s = sp.scale || 1;
        const rotY = sp.rotY || 0;
        _dummy.rotation.set(0, rotY, 0);
        _dummy.scale.setScalar(s);
        _dummy.position.set(sp.x, 1.3 * s, sp.z);
        _dummy.updateMatrix();
        trunkInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(sp.x, 3.25 * s, sp.z);
        _dummy.updateMatrix();
        crownInst.setMatrixAt(i, _dummy.matrix);

        const cosR = Math.cos(rotY);
        const sinR = Math.sin(rotY);
        const ox = 0.85 * s;
        const oz = -0.5 * s;
        _dummy.position.set(sp.x + ox * cosR + oz * sinR, 2.8 * s, sp.z - ox * sinR + oz * cosR);
        _dummy.updateMatrix();
        sideInst.setMatrixAt(i, _dummy.matrix);
      }
      trunkInst.instanceMatrix.needsUpdate = true;
      crownInst.instanceMatrix.needsUpdate = true;
      sideInst.instanceMatrix.needsUpdate = true;
      trunkInst.computeBoundingSphere();
      crownInst.computeBoundingSphere();
      sideInst.computeBoundingSphere();
      this.chunkGroup.add(trunkInst, crownInst, sideInst);
    }

    // Instanced Frost Pines
    if (frosts.length > 0) {
      const trunkInst = new THREE.InstancedMesh(baseGeos.frostTrunk, rockMat, frosts.length);
      const crownInst = new THREE.InstancedMesh(baseGeos.frostCrown, frostMat, frosts.length);
      crownInst.castShadow = heavyShadows;
      for (let i = 0; i < frosts.length; i++) {
        const sp = frosts[i];
        const s = sp.scale || 1;
        _dummy.rotation.set(0, sp.rotY || 0, 0);
        _dummy.scale.setScalar(s);
        _dummy.position.set(sp.x, 1.2 * s, sp.z);
        _dummy.updateMatrix();
        trunkInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(sp.x, 3.4 * s, sp.z);
        _dummy.updateMatrix();
        crownInst.setMatrixAt(i, _dummy.matrix);
      }
      trunkInst.instanceMatrix.needsUpdate = true;
      crownInst.instanceMatrix.needsUpdate = true;
      trunkInst.computeBoundingSphere();
      crownInst.computeBoundingSphere();
      this.chunkGroup.add(trunkInst, crownInst);
    }

    // Instanced Crystal Clusters
    if (crystals.length > 0) {
      const crysInst = new THREE.InstancedMesh(baseGeos.crystal, crystalMat, crystals.length);
      for (let i = 0; i < crystals.length; i++) {
        const sp = crystals[i];
        const s = sp.scale || 1;
        _dummy.rotation.set(0, sp.rotY || 0, 0);
        _dummy.scale.set(0.75 * s, 1.9 * s, 0.75 * s);
        _dummy.position.set(sp.x, 1.1 * s, sp.z);
        _dummy.updateMatrix();
        crysInst.setMatrixAt(i, _dummy.matrix);
      }
      crysInst.instanceMatrix.needsUpdate = true;
      crysInst.computeBoundingSphere();
      this.chunkGroup.add(crysInst);
    }

    // Instanced Ruin Pillars
    if (pillars.length > 0) {
      const pilInst = new THREE.InstancedMesh(baseGeos.pillar, rockMat, pillars.length);
      pilInst.castShadow = true;
      for (let i = 0; i < pillars.length; i++) {
        const sp = pillars[i];
        const s = sp.scale || 1;
        _dummy.rotation.set(0, sp.rotY || 0, 0);
        _dummy.scale.setScalar(s);
        _dummy.position.set(sp.x, 1.8 * s, sp.z);
        _dummy.updateMatrix();
        pilInst.setMatrixAt(i, _dummy.matrix);
      }
      pilInst.instanceMatrix.needsUpdate = true;
      pilInst.computeBoundingSphere();
      this.chunkGroup.add(pilInst);
    }

    // Instanced Torch Stands
    if (torches.length > 0) {
      const postInst = new THREE.InstancedMesh(baseGeos.torchPost, rockMat, torches.length);
      const flameInst = new THREE.InstancedMesh(baseGeos.torchFlame, tintedFlameMat, torches.length);
      postInst.castShadow = heavyShadows;
      for (let i = 0; i < torches.length; i++) {
        const sp = torches[i];
        const s = sp.scale || 1;
        _dummy.rotation.set(0, sp.rotY || 0, 0);
        _dummy.scale.setScalar(s);
        _dummy.position.set(sp.x, 1.3 * s, sp.z);
        _dummy.updateMatrix();
        postInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(sp.x, 2.75 * s, sp.z);
        _dummy.updateMatrix();
        flameInst.setMatrixAt(i, _dummy.matrix);
        _c1.set(sp.accentColor || '#F59E0B');
        flameInst.setColorAt(i, _c1);
      }
      postInst.instanceMatrix.needsUpdate = true;
      flameInst.instanceMatrix.needsUpdate = true;
      if (flameInst.instanceColor) flameInst.instanceColor.needsUpdate = true;
      postInst.computeBoundingSphere();
      flameInst.computeBoundingSphere();
      this.chunkGroup.add(postInst, flameInst);
    }

    // Instanced Boulders / Fallback Rocks
    if (boulders.length > 0) {
      const rockInst = new THREE.InstancedMesh(baseGeos.boulder, rockMat, boulders.length);
      rockInst.castShadow = heavyShadows;
      rockInst.receiveShadow = true;
      for (let i = 0; i < boulders.length; i++) {
        const sp = boulders[i];
        const s = sp.scale || 1;
        _dummy.rotation.set(0, sp.rotY || 0, 0);
        _dummy.scale.setScalar(s);
        _dummy.position.set(sp.x, 0.65 * s, sp.z);
        _dummy.updateMatrix();
        rockInst.setMatrixAt(i, _dummy.matrix);
      }
      rockInst.instanceMatrix.needsUpdate = true;
      rockInst.computeBoundingSphere();
      this.chunkGroup.add(rockInst);
    }

    // Instanced Gatherable Nodes
    const activeNodes = nodes.filter((nd) => !gatheredSet.has(nd.id));
    if (activeNodes.length > 0) {
      const nodeInst = new THREE.InstancedMesh(baseGeos.node, tintedNodeMat, activeNodes.length);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      for (let i = 0; i < activeNodes.length; i++) {
        const nd = activeNodes[i];
        _dummy.position.set(nd.x, 0.7, nd.z);
        _dummy.updateMatrix();
        nodeInst.setMatrixAt(i, _dummy.matrix);
        const color =
          nd.color ||
          (nd.kind === 'crystal' ? '#38BDF8' : nd.kind === 'ore' ? '#94A3B8' : '#22C55E');
        _c1.set(color);
        nodeInst.setColorAt(i, _c1);
      }
      nodeInst.instanceMatrix.needsUpdate = true;
      if (nodeInst.instanceColor) nodeInst.instanceColor.needsUpdate = true;
      nodeInst.computeBoundingSphere();
      this.chunkGroup.add(nodeInst);
    }

    // Instanced World Chests (split unopened gold vs opened stone)
    const closedChests = chests.filter((ch) => !openedSet.has(ch.id));
    const openedChestsList = chests.filter((ch) => openedSet.has(ch.id));
    if (closedChests.length > 0) {
      const closedInst = new THREE.InstancedMesh(baseGeos.chest, goldMat, closedChests.length);
      closedInst.castShadow = true;
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      for (let i = 0; i < closedChests.length; i++) {
        _dummy.position.set(closedChests[i].x, 0.38, closedChests[i].z);
        _dummy.updateMatrix();
        closedInst.setMatrixAt(i, _dummy.matrix);
      }
      closedInst.instanceMatrix.needsUpdate = true;
      closedInst.computeBoundingSphere();
      this.chunkGroup.add(closedInst);
    }
    if (openedChestsList.length > 0) {
      const openInst = new THREE.InstancedMesh(baseGeos.chest, rockMat, openedChestsList.length);
      openInst.castShadow = heavyShadows;
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      for (let i = 0; i < openedChestsList.length; i++) {
        _dummy.position.set(openedChestsList[i].x, 0.38, openedChestsList[i].z);
        _dummy.updateMatrix();
        openInst.setMatrixAt(i, _dummy.matrix);
      }
      openInst.instanceMatrix.needsUpdate = true;
      openInst.computeBoundingSphere();
      this.chunkGroup.add(openInst);
    }

    // Instanced Waystones
    if (waystones.length > 0) {
      const wsInst = new THREE.InstancedMesh(baseGeos.waystone, crystalMat, waystones.length);
      wsInst.castShadow = heavyShadows;
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      for (let i = 0; i < waystones.length; i++) {
        _dummy.position.set(waystones[i].x, 1.4, waystones[i].z);
        _dummy.updateMatrix();
        wsInst.setMatrixAt(i, _dummy.matrix);
      }
      wsInst.instanceMatrix.needsUpdate = true;
      wsInst.computeBoundingSphere();
      this.chunkGroup.add(wsInst);
    }

    // Secret Boss Shrines
    for (const sb of bossShrines) {
      if (defeatedBosses.has(sb.id)) continue;
      const grp = new THREE.Group();
      grp.position.set(sb.x, 0, sb.z);
      const ringGeo = new THREE.TorusGeometry(2.6, 0.14, 8, 28);
      const spireGeo = new THREE.ConeGeometry(0.65, 3.2, 6);
      this.disposableChunkGeos.push(ringGeo, spireGeo);
      const sbMat = new THREE.MeshStandardMaterial({
        color: sb.accentColor,
        emissive: sb.accentColor,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      });
      this.disposableChunkMats.push(sbMat);
      const ring = new THREE.Mesh(ringGeo, sbMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.12;
      grp.add(ring);
      const spire = new THREE.Mesh(spireGeo, sbMat);
      spire.position.y = 1.6;
      grp.add(spire);
      this.chunkGroup.add(grp);
    }

    // World Event Zones
    for (const ez of eventZones) {
      if (completedEvents.has(ez.id)) continue;
      const ringGeo = new THREE.TorusGeometry(ez.radius * 0.45, 0.16, 8, 36);
      this.disposableChunkGeos.push(ringGeo);
      const ezMat = new THREE.MeshStandardMaterial({
        color: ez.color,
        emissive: ez.color,
        emissiveIntensity: 0.75,
      });
      this.disposableChunkMats.push(ezMat);
      const mesh = new THREE.Mesh(ringGeo, ezMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(ez.x, 0.15, ez.z);
      this.chunkGroup.add(mesh);
    }

    // Physical World Temples Shrines (Overworld)
    if (arena.isOverworld) {
      for (const temple of WORLD_TEMPLES) {
        const claimed = claimedTemplesSet.has(temple.id);
        const grp = new THREE.Group();
        grp.position.set(temple.x, 0, temple.z);
        const baseGeo = new THREE.CylinderGeometry(2.0, 2.5, 0.85, 8);
        const altarGeo = new THREE.CylinderGeometry(0.55, 0.82, 1.65, 6);
        const crysGeo = new THREE.OctahedronGeometry(0.72, 0);
        const haloGeo = new THREE.TorusGeometry(1.35, 0.09, 8, 24);
        this.disposableChunkGeos.push(baseGeo, altarGeo, crysGeo, haloGeo);
        const tCol = claimed ? '#64748B' : temple.accentColor;
        const tMat = new THREE.MeshStandardMaterial({
          color: tCol,
          emissive: tCol,
          emissiveIntensity: claimed ? 0.12 : 0.85,
          roughness: 0.2,
          metalness: 0.5,
        });
        this.disposableChunkMats.push(tMat);
        const base = new THREE.Mesh(baseGeo, rockMat);
        base.position.y = 0.42;
        const altar = new THREE.Mesh(altarGeo, rockMat);
        altar.position.y = 1.6;
        const crystal = new THREE.Mesh(crysGeo, tMat);
        crystal.position.y = 3.15;
        const halo = new THREE.Mesh(haloGeo, tMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 3.15;
        grp.add(base, altar, crystal, halo);
        this.chunkGroup.add(grp);
      }

      // Material Replication Altars (Overworld)
      for (const rep of WORLD_REPLICATORS) {
        const grp = new THREE.Group();
        grp.position.set(rep.x, 0, rep.z);
        const baseGeo = new THREE.CylinderGeometry(1.5, 1.85, 0.72, 8);
        const slabGeo = new THREE.BoxGeometry(1.25, 0.72, 0.78);
        const crysGeo = new THREE.OctahedronGeometry(0.5, 0);
        const haloGeo = new THREE.TorusGeometry(0.95, 0.075, 8, 22);
        this.disposableChunkGeos.push(baseGeo, slabGeo, crysGeo, haloGeo);
        const rMat = new THREE.MeshStandardMaterial({
          color: rep.color,
          emissive: rep.color,
          emissiveIntensity: 0.9,
          roughness: 0.18,
          metalness: 0.65,
        });
        this.disposableChunkMats.push(rMat);
        const base = new THREE.Mesh(baseGeo, rockMat);
        base.position.y = 0.36;
        const slab = new THREE.Mesh(slabGeo, rockMat);
        slab.position.y = 1.05;
        slab.rotation.y = 0.35;
        const crystal = new THREE.Mesh(crysGeo, rMat);
        crystal.position.y = 2.25;
        const halo = new THREE.Mesh(haloGeo, rMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 2.25;
        grp.add(base, slab, crystal, halo);
        this.chunkGroup.add(grp);
        this.animatedOrbs.push({ obj: crystal, baseY: 2.25, amp: 0.16, speed: 2.8, spin: 1.5 });
      }
    }
  }

  private samplePlatformHeight(arena: ArenaDef, x: number, z: number): number {
    let h = 0;
    for (const plat of arena.platforms) {
      if (Math.hypot(x - plat.x, z - plat.z) <= plat.radius && plat.height > h) {
        h = plat.height;
      }
    }
    return h;
  }

  private createSculptedTorsoGeometry(widthScale: number, depthScale: number, height: number): THREE.LatheGeometry {
    return buildSculptedTorsoGeometry(widthScale, depthScale, height);
  }

  private createFighterRig(f: RenderFighter): FighterVisualRig {
    const rig = buildUnifiedFighterRig(
      f.avatar,
      this.sharedShadowGeo,
      this.sharedShadowTex,
      f.weaponLevel || 1,
      Boolean(f.isCompanion)
    );
    this.entitiesGroup.add(rig.root);
    return rig;
  }

  private createMonsterRig(m: RenderMonster): MonsterVisualRig {
    const def = MONSTERS[m.archetype] || MONSTERS.ash_stalker;
    const s = def.scale * (m.scaleMult || 1);
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.sharedShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    const shadowDisc = new THREE.Mesh(this.sharedShadowGeo, shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.03;
    shadowDisc.scale.setScalar(s * 0.95);
    root.add(shadowDisc);

    const teleMat = new THREE.MeshBasicMaterial({
      color: '#EF4444',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const telegraphDisc = new THREE.Mesh(this.sharedRingGeo, teleMat);
    telegraphDisc.rotation.x = -Math.PI / 2;
    telegraphDisc.position.y = 0.06;
    telegraphDisc.visible = false;
    root.add(telegraphDisc);

    const primaryColor = m.customBodyColor || def.bodyColor;
    const accentColor = m.customAccentColor || def.accentColor;

    const primaryMat = new THREE.MeshStandardMaterial({
      color: primaryColor,
      roughness: 0.52,
      metalness: m.isBoss ? 0.55 : 0.24,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: m.isBoss ? 0.72 : 0.38,
      roughness: 0.25,
      metalness: 0.45,
    });

    let leftLeg: THREE.Group | undefined;
    let rightLeg: THREE.Group | undefined;
    let leftArm: THREE.Group | undefined;
    let rightArm: THREE.Group | undefined;

    if (m.archetype === 'ash_stalker' || m.archetype === 'frost_wolf') {
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.3 * s, 0.78 * s, 4, 10), primaryMat);
      torso.rotation.x = Math.PI / 2;
      torso.position.y = 0.62 * s;
      torso.castShadow = true;
      bodyGroup.add(torso);

      const neckChest = new THREE.Mesh(new THREE.SphereGeometry(0.28 * s, 10, 8), primaryMat);
      neckChest.position.set(0, 0.74 * s, 0.44 * s);
      neckChest.castShadow = true;
      bodyGroup.add(neckChest);

      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.2 * s, 0.22 * s, 4, 8), primaryMat);
      head.rotation.x = Math.PI * 0.42;
      head.position.set(0, 0.84 * s, 0.68 * s);
      head.castShadow = true;
      bodyGroup.add(head);

      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14 * s, 0.42 * s, 6), accentMat);
      spike.position.set(0, 0.96 * s, -0.06 * s);
      spike.rotation.x = -0.35;
      bodyGroup.add(spike);

      if (m.archetype === 'frost_wolf') {
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16 * s, 0.64 * s, 6), accentMat);
        tail.position.set(0, 0.74 * s, -0.66 * s);
        tail.rotation.x = -0.75;
        bodyGroup.add(tail);
      }

      for (const [lx, lz] of [[-0.22, 0.34], [0.22, 0.34], [-0.22, -0.34], [0.22, -0.34]]) {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.095 * s, 0.42 * s, 4, 8), primaryMat);
        leg.position.set(lx * s, 0.32 * s, lz * s);
        leg.castShadow = true;
        bodyGroup.add(leg);
      }
    } else if (m.archetype === 'venom_crawler' || m.archetype === 'sand_scorpion') {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.55 * s, 12, 10), primaryMat);
      shell.scale.set(1.2, 0.68, 1.4);
      shell.position.y = 0.45 * s;
      shell.castShadow = true;
      bodyGroup.add(shell);
      const venomSac = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 10, 8), accentMat);
      venomSac.position.set(0, 0.66 * s, -0.26 * s);
      bodyGroup.add(venomSac);
      if (m.archetype === 'sand_scorpion') {
        const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.14 * s, 0.95 * s, 6), accentMat);
        stinger.position.set(0, 1.05 * s, -0.45 * s);
        stinger.rotation.x = 0.6;
        bodyGroup.add(stinger);
      }
      for (const sSide of [-1, 1]) {
        const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.11 * s, 0.44 * s, 6), accentMat);
        tusk.position.set(sSide * 0.24 * s, 0.48 * s, 0.68 * s);
        tusk.rotation.x = Math.PI * 0.45;
        bodyGroup.add(tusk);
        for (let l = -1; l <= 1; l++) {
          const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065 * s, 0.38 * s, 4, 8), primaryMat);
          leg.position.set(sSide * 0.52 * s, 0.28 * s, l * 0.32 * s);
          leg.rotation.z = sSide * 0.72;
          leg.castShadow = true;
          bodyGroup.add(leg);
        }
      }
    } else if (
      m.archetype === 'frost_specter' ||
      m.archetype === 'ember_imp' ||
      m.archetype === 'wraith_knight' ||
      m.archetype === 'shadow_reaper' ||
      m.archetype === 'abyssal_mage'
    ) {
      const cloakGeo = this.createSculptedTorsoGeometry(1.1 * s, 0.9 * s, 1.45 * s);
      const cloak = new THREE.Mesh(cloakGeo, primaryMat);
      cloak.position.y = 0.32 * s;
      cloak.castShadow = true;
      bodyGroup.add(cloak);

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.25 * s, 12, 10), primaryMat);
      skull.position.y = 1.78 * s;
      skull.castShadow = true;
      bodyGroup.add(skull);

      const eyeVisor = new THREE.Mesh(new THREE.BoxGeometry(0.26 * s, 0.07 * s, 0.08 * s), accentMat);
      eyeVisor.position.set(0, 1.8 * s, 0.22 * s);
      bodyGroup.add(eyeVisor);

      if (m.archetype === 'abyssal_mage') {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.38 * s, 0.05 * s, 6, 16), accentMat);
        halo.position.set(0, 2.02 * s, -0.05 * s);
        bodyGroup.add(halo);
      }

      rightArm = new THREE.Group();
      rightArm.position.set(0.38 * s, 1.46 * s, 0);
      const rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.14 * s, 8, 8), primaryMat);
      rightArm.add(rShoulder);
      const rLimb = new THREE.Mesh(new THREE.CapsuleGeometry(0.095 * s, 0.42 * s, 4, 8), primaryMat);
      rLimb.position.y = -0.26 * s;
      rightArm.add(rLimb);

      if (m.archetype === 'wraith_knight' || m.archetype === 'shadow_reaper' || m.archetype === 'abyssal_mage') {
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.09 * s, 1.45 * s, 5), accentMat);
        blade.position.set(0, 0.16 * s, 0.38 * s);
        blade.rotation.x = Math.PI * 0.38;
        rightArm.add(blade);
      }
      bodyGroup.add(rightArm);
    } else if (m.archetype === 'mire_slime') {
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.46 * s, 14, 12), primaryMat);
      core.scale.set(1.2, 0.85, 1.2);
      core.position.y = 0.42 * s;
      core.castShadow = true;
      const gelMat = new THREE.MeshStandardMaterial({
        color: def.accentColor,
        emissive: def.accentColor,
        emissiveIntensity: 0.32,
        transparent: true,
        opacity: 0.56,
        roughness: 0.15,
      });
      const gel = new THREE.Mesh(new THREE.SphereGeometry(0.62 * s, 14, 12), gelMat);
      gel.scale.set(1.18, 0.88, 1.18);
      gel.position.y = 0.46 * s;
      const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.34 * s, 0.09 * s, 0.08 * s), accentMat);
      eyes.position.set(0, 0.56 * s, 0.52 * s);
      bodyGroup.add(core, gel, eyes);
    } else if (m.archetype === 'forest_treant') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * s, 0.56 * s, 1.45 * s, 8), primaryMat);
      trunk.position.y = 1.15 * s;
      trunk.castShadow = true;
      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75 * s, 1), accentMat);
      canopy.position.y = 2.02 * s;
      canopy.castShadow = true;
      const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.32 * s, 0.08 * s, 0.1 * s), accentMat);
      eyes.position.set(0, 1.48 * s, 0.42 * s);
      bodyGroup.add(trunk, canopy, eyes);
      leftArm = new THREE.Group();
      leftArm.position.set(-0.56 * s, 1.48 * s, 0);
      const lBranch = new THREE.Mesh(new THREE.CapsuleGeometry(0.14 * s, 0.72 * s, 4, 8), primaryMat);
      lBranch.position.y = -0.38 * s;
      leftArm.add(lBranch);
      rightArm = new THREE.Group();
      rightArm.position.set(0.56 * s, 1.48 * s, 0);
      const rBranch = new THREE.Mesh(new THREE.CapsuleGeometry(0.14 * s, 0.72 * s, 4, 8), primaryMat);
      rBranch.position.y = -0.38 * s;
      rightArm.add(rBranch);
      bodyGroup.add(leftArm, rightArm);
    } else if (m.archetype === 'storm_harpy') {
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24 * s, 0.65 * s, 4, 10), primaryMat);
      torso.position.y = 1.25 * s;
      torso.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 10, 8), primaryMat);
      head.position.y = 1.85 * s;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26 * s, 0.07 * s, 0.08 * s), accentMat);
      visor.position.set(0, 1.86 * s, 0.21 * s);
      bodyGroup.add(torso, head, visor);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.34 * s, 1.4 * s, 4), accentMat);
        wing.position.set(side * 0.72 * s, 1.48 * s, -0.1 * s);
        wing.rotation.z = side * 1.15;
        bodyGroup.add(wing);
      }
    } else if (m.archetype === 'crimson_drake') {
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36 * s, 0.85 * s, 4, 10), primaryMat);
      torso.rotation.x = Math.PI / 2;
      torso.position.y = 1.32 * s;
      torso.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28 * s, 10, 8), primaryMat);
      head.position.set(0, 1.62 * s, 0.65 * s);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28 * s, 0.08 * s, 0.1 * s), accentMat);
      visor.position.set(0, 1.64 * s, 0.88 * s);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14 * s, 0.95 * s, 6), accentMat);
      tail.position.set(0, 1.25 * s, -0.78 * s);
      tail.rotation.x = -0.8;
      bodyGroup.add(torso, head, visor, tail);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.45 * s, 1.75 * s, 4), accentMat);
        wing.position.set(side * 0.88 * s, 1.56 * s, -0.08 * s);
        wing.rotation.z = side * 1.05;
        bodyGroup.add(wing);
      }
    } else {
      // Unified Sculpted Golem / Titan / Epic Boss
      const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.42 * s, 12, 10), primaryMat);
      pelvis.scale.set(1.12, 0.52, 0.88);
      pelvis.position.y = 0.86 * s;
      pelvis.castShadow = true;
      bodyGroup.add(pelvis);

      leftLeg = new THREE.Group();
      leftLeg.position.set(-0.28 * s, 0.84 * s, 0);
      const lLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.21 * s, 0.62 * s, 4, 10), primaryMat);
      lLegMesh.position.y = -0.4 * s;
      lLegMesh.castShadow = true;
      leftLeg.add(lLegMesh);

      rightLeg = new THREE.Group();
      rightLeg.position.set(0.28 * s, 0.84 * s, 0);
      const rLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.21 * s, 0.62 * s, 4, 10), primaryMat);
      rLegMesh.position.y = -0.4 * s;
      rLegMesh.castShadow = true;
      rightLeg.add(rLegMesh);
      bodyGroup.add(leftLeg, rightLeg);

      const torsoGeo = this.createSculptedTorsoGeometry(1.48 * s, 1.15 * s, 1.15 * s);
      const torso = new THREE.Mesh(torsoGeo, primaryMat);
      torso.position.y = 0.84 * s;
      torso.castShadow = true;
      bodyGroup.add(torso);

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22 * s, 0), accentMat);
      core.position.set(0, 1.48 * s, 0.42 * s);
      bodyGroup.add(core);

      const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 * s, 1), primaryMat);
      head.position.y = 2.02 * s;
      head.castShadow = true;
      bodyGroup.add(head);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32 * s, 0.08 * s, 0.1 * s), accentMat);
      visor.position.set(0, 2.04 * s, 0.24 * s);
      bodyGroup.add(visor);

      const buildMonsterArm = (side: -1 | 1) => {
        const arm = new THREE.Group();
        arm.position.set(side * 0.54 * s, 1.66 * s, 0);
        const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.26 * s, 10, 8), primaryMat);
        arm.add(pauldron);
        const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.2 * s, 0.66 * s, 4, 10), primaryMat);
        limb.position.y = -0.44 * s;
        limb.castShadow = true;
        arm.add(limb);
        if (m.isBoss) {
          const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14 * s, 0.48 * s, 6), accentMat);
          spire.position.y = 0.34 * s;
          arm.add(spire);
        }
        return arm;
      };
      leftArm = buildMonsterArm(-1);
      rightArm = buildMonsterArm(1);

      if (m.archetype === 'crystal_golem') {
        for (const sSide of [-1, 1]) {
          const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.26 * s, 0), accentMat);
          shard.position.set(sSide * 0.56 * s, 2.02 * s, -0.05 * s);
          bodyGroup.add(shard);
        }
      } else if (m.archetype === 'glacier_wyrm_boss') {
        for (const sSide of [-1, 1]) {
          const wing = new THREE.Mesh(new THREE.ConeGeometry(0.45 * s, 1.8 * s, 4), accentMat);
          wing.position.set(sSide * 0.9 * s, 1.75 * s, -0.35 * s);
          wing.rotation.z = sSide * 0.95;
          bodyGroup.add(wing);
        }
      } else if (m.archetype === 'sun_pharaoh_boss') {
        const disc = new THREE.Mesh(new THREE.TorusGeometry(0.32 * s, 0.06 * s, 8, 16), accentMat);
        disc.position.set(0, 2.55 * s, 0);
        bodyGroup.add(disc);
      } else if (m.archetype === 'dungeon_overlord') {
        for (const sSide of [-1, 1]) {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.15 * s, 0.72 * s, 5), accentMat);
          horn.position.set(sSide * 0.34 * s, 2.38 * s, 0);
          horn.rotation.z = -sSide * 0.45;
          bodyGroup.add(horn);
        }
      } else if (m.archetype === 'mummy_sentinel') {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.32 * s, 0.05 * s, 6, 12), accentMat);
        band.rotation.x = Math.PI / 2;
        band.position.y = 1.48 * s;
        bodyGroup.add(band);
      }

      if (m.isBoss) {
        const cleaver = new THREE.Mesh(new THREE.ConeGeometry(0.16 * s, 1.85 * s, 5), accentMat);
        cleaver.position.set(0, -0.42 * s, 0.55 * s);
        cleaver.rotation.x = Math.PI * 0.38;
        rightArm.add(cleaver);

        const crown = new THREE.Mesh(new THREE.TorusGeometry(0.45 * s, 0.075 * s, 8, 16), accentMat);
        crown.rotation.x = Math.PI / 2;
        crown.position.y = 2.48 * s;
        bodyGroup.add(crown);
      }
      bodyGroup.add(leftArm, rightArm);
    }

    this.entitiesGroup.add(root);
    return {
      signature: `${m.archetype}|${m.isBoss}`,
      root,
      bodyGroup,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      shadowDisc,
      telegraphDisc,
      primaryMat,
      accentMat,
    };
  }

  private disposeObjectTree(obj: THREE.Object3D) {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });
  }

  private updateDynamicLighting(payload: RenderScenePayload, dt: number) {
    const preset = ARENA_LIGHTING[payload.arena.id] || ARENA_LIGHTING.obsidian_citadel;
    const damp = 1 - Math.exp(-3.2 * dt);

    // Horizon Fog & Sky Color (smooth continuous interpolation across Overworld Day/Night cycle)
    const hour = ((payload.worldTimeHour ?? 12) % 24 + 24) % 24;
    const isOverworldDiurnal = Boolean(payload.isOverworld);
    const smoothBand = (edge0: number, edge1: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.001, edge1 - edge0)));
      return t * t * (3 - 2 * t);
    };
    const sunTheta = ((hour - 6) / 24) * Math.PI * 2;
    const rawSunSin = Math.sin(sunTheta);
    const nightWeight = !isOverworldDiurnal
      ? 0
      : hour >= 20 || hour < 4.5
        ? 1
        : hour >= 18.2
          ? smoothBand(18.2, 20.0, hour)
          : hour < 6.0
            ? 1 - smoothBand(4.5, 6.0, hour)
            : 0;
    const dawnWeight = !isOverworldDiurnal ? 0 : Math.max(0, 1 - Math.abs(hour - 6.2) / 1.8);
    const duskWeight = !isOverworldDiurnal ? 0 : Math.max(0, 1 - Math.abs(hour - 18.2) / 1.8);
    const dayWeight = !isOverworldDiurnal ? 1 : Math.max(0, 1 - Math.min(1, nightWeight + dawnWeight * 0.65 + duskWeight * 0.65));

    const skyTargetHex =
      payload.isOverworld && payload.biomeSkyTint ? payload.biomeSkyTint : payload.arena.skyHorizon;
    const fogTargetHex =
      payload.isOverworld && payload.biomeSkyTint ? payload.biomeSkyTint : payload.arena.fogColor;

    _c1.set(skyTargetHex);
    if (isOverworldDiurnal) {
      _c3.set('#7DD3FC').multiplyScalar(dayWeight);
      const _tmpCol = new THREE.Color('#09112A').multiplyScalar(nightWeight);
      _c3.add(_tmpCol);
      _tmpCol.set('#FDBA74').multiplyScalar(dawnWeight * 0.72);
      _c3.add(_tmpCol);
      _tmpCol.set('#FB7185').multiplyScalar(duskWeight * 0.72);
      _c3.add(_tmpCol);
      _c1.lerp(_c3, 0.42 + nightWeight * 0.44);
    }
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_c1, damp);
    }
    this.skyDomeMat.uniforms.uHorizonColor.value.lerp(_c1, damp);
    _c3.copy(_c1).multiplyScalar(0.36 - nightWeight * 0.22);
    this.skyDomeMat.uniforms.uTopColor.value.lerp(_c3, damp);
    _c3.copy(_c1).multiplyScalar(0.22 - nightWeight * 0.1);
    this.skyDomeMat.uniforms.uBottomColor.value.lerp(_c3, damp);

    // Update skyDome solar arc, moon & starfield uniforms
    const sunY = Math.max(0.06, rawSunSin);
    this.skyDomeMat.uniforms.uSunDir.value.set(Math.cos(sunTheta) * 0.85, sunY, -0.45).normalize();
    const targetSunA = !isOverworldDiurnal ? 0.85 : Math.max(0, Math.min(1, 1 - nightWeight * 1.05));
    const targetMoonA = !isOverworldDiurnal ? 0.0 : Math.max(0, Math.min(0.95, nightWeight * 0.95 + duskWeight * 0.35 + dawnWeight * 0.22));
    const targetStarA = !isOverworldDiurnal ? 0.15 : Math.max(0, Math.min(0.95, nightWeight * 0.95 + (duskWeight + dawnWeight) * 0.28));
    this.skyDomeMat.uniforms.uSunAlpha.value += (targetSunA - this.skyDomeMat.uniforms.uSunAlpha.value) * damp;
    this.skyDomeMat.uniforms.uMoonAlpha.value += (targetMoonA - this.skyDomeMat.uniforms.uMoonAlpha.value) * damp;
    this.skyDomeMat.uniforms.uStarAlpha.value += (targetStarA - this.skyDomeMat.uniforms.uStarAlpha.value) * damp;

    if (this.scene.fog instanceof THREE.FogExp2) {
      _c2.set(fogTargetHex);
      if (isOverworldDiurnal) {
        _c2.lerp(_c3.set('#09112A'), nightWeight * 0.78);
        _c2.lerp(_c3.set('#FDBA74'), dawnWeight * 0.34);
        _c2.lerp(_c3.set('#FB7185'), duskWeight * 0.34);
      }
      this.scene.fog.color.lerp(_c2, damp);
      const targetDensity =
        payload.quality === 'impossible'
          ? payload.isOverworld
            ? 0.0052
            : 0.0095
          : payload.isOverworld
            ? 0.0068
            : 0.011;
      this.scene.fog.density += (targetDensity - this.scene.fog.density) * damp;
    }

    // Key Sun Light + Tight Moving Shadow Frustum centered near focus target
    const sunArc = isOverworldDiurnal
      ? Math.max(0.36, Math.min(1.15, 0.72 + rawSunSin * 0.42)) * (1 - nightWeight * 0.5)
      : 1.0;

    _c1.set(preset.keyColor);
    if (isOverworldDiurnal) {
      _c3.set('#FFFBEB').lerp(_c2.set('#FDBA74'), Math.min(1, dawnWeight + duskWeight)).lerp(_c2.set('#7DD3FC'), nightWeight);
      _c1.lerp(_c3, 0.42 + nightWeight * 0.24);
    }
    if (payload.isOverworld && payload.biomeSkyTint) {
      _c3.set(payload.biomeSkyTint);
      _c1.lerp(_c3, 0.22);
    }
    this.keyLight.color.lerp(_c1, damp);
    const qualBoost = payload.quality === 'impossible' ? 1.12 : payload.quality === 'mythic' ? 1.06 : 1.0;
    this.keyLight.intensity += (preset.keyIntensity * qualBoost * sunArc - this.keyLight.intensity) * damp;

    // Hemisphere Light
    _c1.set(preset.hemiSky);
    if (isOverworldDiurnal) {
      _c3.set('#7DD3FC').lerp(_c2.set('#FDBA74'), Math.min(1, dawnWeight + duskWeight)).lerp(_c2.set('#09112A'), nightWeight);
      _c1.lerp(_c3, 0.36 + nightWeight * 0.26);
    }
    if (payload.isOverworld && payload.biomeSkyTint) {
      _c3.set(payload.biomeSkyTint);
      _c1.lerp(_c3, 0.32);
    }
    this.hemiLight.color.lerp(_c1, damp);
    _c2.set(preset.hemiGround);
    this.hemiLight.groundColor.lerp(_c2, damp);
    const hemiNightScale = isOverworldDiurnal ? Math.max(0.54, 0.72 + rawSunSin * 0.28 - nightWeight * 0.22) : 1.0;
    this.hemiLight.intensity +=
      (preset.hemiIntensity * qualBoost * hemiNightScale - this.hemiLight.intensity) * damp;

    // Rim Light
    _c1.set(preset.rimColor).lerp(_c2.set('#38BDF8'), nightWeight * 0.85);
    this.rimLight.color.lerp(_c1, damp);
    this.rimLight.intensity += (preset.rimIntensity - this.rimLight.intensity) * damp;

    const exposureBoost = payload.quality === 'impossible' ? 1.06 : payload.quality === 'mythic' ? 1.02 : 0.98;
    const diurnalExpScale = isOverworldDiurnal ? 1.0 - nightWeight * 0.08 : 1.0;
    this.renderer.toneMappingExposure +=
      (preset.exposure * exposureBoost * diurnalExpScale - this.renderer.toneMappingExposure) * damp;

    const p1 = payload.fighters.find((f) => f.team === 'player1');
    const fx = p1 ? p1.x : 0;
    const fz = p1 ? p1.z : 0;
    this.keyLight.target.position.set(fx, 0, fz);
    if (isOverworldDiurnal) {
      const arcRadius = 38;
      const sunOx = Math.cos(sunTheta) * arcRadius;
      const sunOy = 16 + Math.max(0.15, Math.abs(rawSunSin)) * 28;
      const sunOz = Math.sin(sunTheta + 0.5) * 16;
      this.keyLight.position.set(fx + sunOx, sunOy, fz + sunOz);
      this.rimLight.position.set(fx - sunOx * 0.7, 19, fz - sunOz * 0.7);
    } else {
      this.keyLight.position.set(fx + preset.sunDir[0], preset.sunDir[1], fz + preset.sunDir[2]);
      this.rimLight.position.set(fx - preset.sunDir[0] * 0.8, 18, fz - preset.sunDir[2] * 0.8);
    }

    const highFx =
      !this.isSoftwareGl &&
      (payload.quality === 'high' ||
        payload.quality === 'ultra' ||
        payload.quality === 'mythic' ||
        payload.quality === 'impossible');
    if (highFx && p1) {
      this.fillLight.position.set(fx, p1.y + 2.5, fz);
      _c1.set(p1.overdriveActive ? '#F59E0B' : nightWeight > 0.4 ? '#60A5FA' : p1.avatar.accentColor || preset.rimColor);
      this.fillLight.color.lerp(_c1, damp);
      const targetFill = p1.overdriveActive
        ? 2.4
        : payload.quality === 'impossible'
          ? 1.55 + nightWeight * 0.45
          : 1.1 + nightWeight * 0.35;
      this.fillLight.intensity += (targetFill - this.fillLight.intensity) * damp;
    } else {
      this.fillLight.intensity = 0;
    }
  }

  public renderScene(payload: RenderScenePayload, cam: Camera3D, overlayCtx?: CanvasRenderingContext2D | null) {
    if (this.disposed || this.contextLost) return;

    const now = performance.now();
    const rawFrameMs = Math.min(120, Math.max(4, now - this.lastRenderTime));
    const dt = Math.min(0.05, Math.max(0.001, rawFrameMs / 1000));
    this.lastRenderTime = now;

    if (payload.displaySettings) {
      this.setDisplaySettings(payload.displaySettings);
    }
    this.ensureQualityMode(payload.quality);

    // Runtime Dynamic Resolution Scaling (DRS) — protects weak GPUs without penalizing high-end PCs
    if (!this.isSoftwareGl) {
      this.drsFrameMsEma = this.drsFrameMsEma * 0.9 + rawFrameMs * 0.1;
      this.drsEvalTimer += dt;
      if (this.drsEvalTimer >= 1.1) {
        this.drsEvalTimer = 0;
        const fpsCap = this.displaySettings?.fpsLimit || 60;
        const downMs = fpsCap <= 35 ? 36.5 : 27.5;
        const upMs = fpsCap <= 35 ? 24.5 : 18.2;
        const minDrs = this.isLowEndDevice ? 0.58 : 0.72;
        if (this.drsFrameMsEma > downMs && this.adaptiveDrsScale > minDrs) {
          this.adaptiveDrsScale = Math.max(minDrs, Number((this.adaptiveDrsScale - 0.1).toFixed(2)));
          this.updateEffectivePixelRatio();
        } else if (this.drsFrameMsEma < upMs && this.adaptiveDrsScale < 1.0) {
          this.adaptiveDrsScale = Math.min(1.0, Number((this.adaptiveDrsScale + 0.06).toFixed(2)));
          this.updateEffectivePixelRatio();
        }
      }
    }

    this.syncStaticWorld(payload);
    this.syncStreamedChunks(payload);
    this.updateDynamicLighting(payload, dt);

    // Sync Camera3D -> THREE.PerspectiveCamera
    if (Math.abs(this.camera.fov - cam.fov) > 0.1) {
      this.camera.fov = cam.fov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.set(cam.pos.x, cam.pos.y, cam.pos.z);
    this.camera.lookAt(cam.target.x, cam.target.y, cam.target.z);
    this.skyDome.position.copy(this.camera.position);

    // Animate shrine crystals, portals & glowing liquids at zero extra draw calls
    for (let i = 0; i < this.animatedOrbs.length; i++) {
      const item = this.animatedOrbs[i];
      item.obj.position.y = item.baseY + Math.sin(payload.time * item.speed + i) * item.amp;
      item.obj.rotation.y = payload.time * item.spin;
    }
    for (let i = 0; i < this.animatedLiquidMats.length; i++) {
      const lm = this.animatedLiquidMats[i];
      lm.mat.emissiveIntensity = lm.baseEmissive * (0.86 + Math.sin(payload.time * lm.speed + i) * 0.18);
    }

    // 1. Fighters
    const activeFighters = new Set<string>();
    for (const f of payload.fighters) {
      activeFighters.add(f.id);
      let rig = this.fighterRigs.get(f.id);
      const expectedSig = `${f.avatar.weaponId}|${f.weaponLevel || 1}|${f.avatar.headStyle}|${f.avatar.armorStyle}|${f.avatar.backGear}|${f.avatar.primaryColor}|${f.avatar.secondaryColor}|${f.avatar.accentColor}|${f.avatar.skinTone}|${f.avatar.heightScale}|${f.avatar.shoulderScale}|${f.avatar.torsoScale || 1}|${f.avatar.weaponScale || 1}|${f.avatar.hairColor || ''}|${f.avatar.capeColor || ''}|${f.avatar.build}|${f.avatar.eyeGlow}|${f.avatar.helmetColor}|${f.avatar.materialFinish || 'matte'}|${f.isCompanion ? 'c' : 'p'}`;
      if (!rig || rig.signature !== expectedSig) {
        if (rig) {
          this.entitiesGroup.remove(rig.root);
          this.disposeObjectTree(rig.root);
        }
        rig = this.createFighterRig(f);
        this.fighterRigs.set(f.id, rig);
      }

      rig.root.position.set(f.x, f.y, f.z);
      rig.root.rotation.y = f.yaw;

      const sq = f.squash ?? 1;
      const invSq = 1 / Math.sqrt(Math.max(0.45, sq));
      rig.squashGroup.scale.set(invSq, sq, invSq);

      const bank = f.bankAngle ?? 0;
      rig.tiltGroup.rotation.z = -bank;
      rig.tiltGroup.rotation.x =
        f.animState === 'dodge' ? 0.52 : f.animState === 'run' ? 0.12 : f.isAirborne ? -0.08 : 0;

      // Ground contact shadow stays anchored near terrain beneath fighter even while jumping!
      const gy = this.samplePlatformHeight(payload.arena, f.x, f.z);
      const heightAbove = Math.max(0, f.y - gy);
      rig.shadowDisc.position.y = -heightAbove + 0.03;
      rig.shadowDisc.scale.setScalar(Math.max(0.48, 1 - heightAbove * 0.14));
      rig.auraRing.position.y = -heightAbove + 0.04;
      rig.auraRing.rotation.z = payload.time * 0.8;

      // Aura Mastery & Paralysis ring feedback (zero per-frame allocations)
      const auraMat = rig.auraRing.material as THREE.MeshBasicMaterial;
      if ((f.paralysisTimer ?? 0) > 0) {
        auraMat.color.set('#A855F7');
        auraMat.opacity = 0.72;
        rig.auraRing.scale.setScalar(1.35 + Math.sin(payload.time * 16) * 0.12);
      } else if (f.auraColor) {
        auraMat.color.set(f.auraColor);
        auraMat.opacity = 0.68;
        rig.auraRing.scale.setScalar(1.18 + Math.sin(payload.time * 7) * 0.08);
      } else {
        auraMat.color.set(f.avatar.accentColor || '#38BDF8');
        auraMat.opacity = 0.36;
        rig.auraRing.scale.setScalar(1.0);
      }

      // 360° Spin martial modifier rotation
      if (f.martialSpin360 && f.martialPhase === 'active') {
        rig.bodyGroup.rotation.y = ((f.martialTimer ?? f.animTime) * 18) % (Math.PI * 2);
      } else {
        rig.bodyGroup.rotation.y = 0;
      }

      // Procedural 2-Segment Articulated Limb Animation + Martial Node Poses
      const stride = f.animState === 'run' ? Math.sin(f.walkPhase * 10) * (f.isAirborne ? 0.32 : 0.66) : 0;
      rig.leftLeg.rotation.x = stride;
      rig.rightLeg.rotation.x = -stride;
      rig.leftKnee.rotation.x = f.animState === 'run' ? Math.max(0, -stride) * 0.65 : 0.06;
      rig.rightKnee.rotation.x = f.animState === 'run' ? Math.max(0, stride) * 0.65 : 0.06;

      if ((f.paralysisTimer ?? 0) > 0) {
        rig.tiltGroup.rotation.x = 0.38;
        rig.rightArm.rotation.x = 0.25;
        rig.leftArm.rotation.x = 0.25;
        rig.rightElbow.rotation.x = -0.8;
        rig.leftElbow.rotation.x = -0.8;
      } else if (f.martialPart && f.martialPhase && f.martialPhase !== 'idle') {
        const mSwing = Math.sin(Math.min(1, (f.martialTimer ?? f.animTime) * 7.5) * Math.PI);
        if (f.martialPart === 'right_foot' || f.martialPart === 'left_foot') {
          const isR = f.martialPart === 'right_foot';
          if (isR) {
            rig.rightLeg.rotation.x = -1.65 * mSwing;
            rig.rightKnee.rotation.x = 0.15;
          } else {
            rig.leftLeg.rotation.x = -1.65 * mSwing;
            rig.leftKnee.rotation.x = 0.15;
          }
          rig.rightArm.rotation.x = -0.45;
          rig.leftArm.rotation.x = -0.45;
        } else if (f.martialPart === 'left_hand') {
          rig.leftArm.rotation.x = -1.75 * mSwing;
          rig.leftElbow.rotation.x = -0.15;
          rig.rightArm.rotation.x = 0.35 * mSwing;
        } else if (f.martialPart === 'head_neck') {
          rig.tiltGroup.rotation.x = 0.58 * mSwing;
          rig.rightArm.rotation.x = 0.45;
          rig.leftArm.rotation.x = 0.45;
        } else {
          rig.rightArm.rotation.x = -1.65 * mSwing;
          rig.rightArm.rotation.y = (f.comboStep % 2 === 0 ? -0.9 : 0.9) * mSwing;
          rig.rightElbow.rotation.x = -0.2 - mSwing * 0.3;
          rig.leftArm.rotation.x = -0.95 * mSwing;
        }
      } else if (f.animState === 'attack' || f.animState === 'heavy') {
        const swing = Math.sin(Math.min(1, f.animTime * 6.5) * Math.PI);
        rig.rightArm.rotation.x = -1.45 * swing;
        rig.rightArm.rotation.y = (f.comboStep % 2 === 0 ? -0.85 : 0.85) * swing;
        rig.rightElbow.rotation.x = -0.35 - swing * 0.4;
        rig.leftArm.rotation.x = 0.42 * swing;
        rig.leftElbow.rotation.x = -0.35;
      } else if (f.animState === 'power') {
        rig.rightArm.rotation.x = -2.25;
        rig.leftArm.rotation.x = -2.25;
        rig.rightArm.rotation.y = 0;
        rig.rightElbow.rotation.x = -0.25;
        rig.leftElbow.rotation.x = -0.25;
      } else if (f.animState === 'block') {
        rig.rightArm.rotation.x = -0.9;
        rig.leftArm.rotation.x = -1.05;
        rig.rightElbow.rotation.x = -0.65;
        rig.leftElbow.rotation.x = -0.75;
      } else if (f.isAirborne) {
        rig.rightArm.rotation.x = -0.65;
        rig.leftArm.rotation.x = -0.65;
        rig.rightElbow.rotation.x = -0.45;
        rig.leftElbow.rotation.x = -0.45;
      } else {
        const stance = (f.avatar.idleStance || 'warrior') as string;
        const stanceBias =
          stance === 'warrior' || stance === 'aggressive'
            ? -0.34
            : stance === 'mage' || stance === 'relaxed'
              ? 0.06
              : -0.22;
        const elbowBias =
          stance === 'warrior' || stance === 'aggressive'
            ? -0.48
            : stance === 'mage' || stance === 'relaxed'
              ? -0.16
              : -0.36;
        rig.rightArm.rotation.x = stanceBias - stride * 0.55;
        rig.leftArm.rotation.x = stanceBias * 0.8 + stride * 0.55;
        rig.rightArm.rotation.y = 0;
        rig.rightElbow.rotation.x = elbowBias;
        rig.leftElbow.rotation.x = elbowBias;
      }

      rig.backAnchor.rotation.x = Math.sin(payload.time * 4.5) * 0.08 + (f.animState === 'run' ? 0.25 : 0);
      const hideSheathed =
        Boolean(f.weaponSheathed) &&
        f.animState !== 'attack' &&
        f.animState !== 'heavy' &&
        f.animState !== 'power';
      rig.weaponGroup.visible = !hideSheathed;
      if (rig.offhandGroup) rig.offhandGroup.visible = !hideSheathed;
      rig.shieldSphere.visible = f.shieldActive;
      if (f.shieldActive) rig.shieldSphere.rotation.y = payload.time * 1.4;

      // Hit flash / Parry / Overdrive / Aura / Elemental emissive
      if (f.hitFlash > 0) {
        rig.bodyMat.emissive.setHex(0xffffff);
        rig.bodyMat.emissiveIntensity = f.hitFlash * 0.8;
      } else if ((f.paralysisTimer ?? 0) > 0) {
        rig.bodyMat.emissive.set('#9333EA');
        rig.bodyMat.emissiveIntensity = 0.55;
      } else if ((f.parryFlash ?? 0) > 0) {
        rig.bodyMat.emissive.set('#FDE047');
        rig.bodyMat.emissiveIntensity = 0.72 * (f.parryFlash ?? 0);
      } else if (f.overdriveActive) {
        rig.bodyMat.emissive.set('#F59E0B');
        rig.bodyMat.emissiveIntensity = 0.32;
      } else if (f.auraColor) {
        rig.bodyMat.emissive.set(f.auraColor);
        rig.bodyMat.emissiveIntensity = 0.26;
      } else if (f.frozenTimer > 0) {
        rig.bodyMat.emissive.set('#38BDF8');
        rig.bodyMat.emissiveIntensity = 0.35;
      } else if ((f.burningTimer ?? 0) > 0) {
        rig.bodyMat.emissive.set('#F97316');
        rig.bodyMat.emissiveIntensity = 0.38;
      } else if ((f.shockedTimer ?? 0) > 0) {
        rig.bodyMat.emissive.set('#67E8F9');
        rig.bodyMat.emissiveIntensity = 0.34;
      } else if (f.avatar.materialFinish === 'runic') {
        rig.bodyMat.emissive.set(f.avatar.accentColor || '#38BDF8');
        rig.bodyMat.emissiveIntensity = 0.16;
      } else {
        rig.bodyMat.emissive.setHex(0x000000);
        rig.bodyMat.emissiveIntensity = 0;
      }

      rig.root.visible = f.hp > 0;
    }

    for (const [id, rig] of this.fighterRigs.entries()) {
      if (!activeFighters.has(id)) {
        this.entitiesGroup.remove(rig.root);
        this.disposeObjectTree(rig.root);
        this.fighterRigs.delete(id);
      }
    }

    // 2. Monsters
    const activeMonsters = new Set<string>();
    for (const m of payload.monsters) {
      if (m.hp <= 0) continue;
      activeMonsters.add(m.id);
      let rig = this.monsterRigs.get(m.id);
      const sig = `${m.archetype}|${m.isBoss}`;
      if (!rig || rig.signature !== sig) {
        if (rig) {
          this.entitiesGroup.remove(rig.root);
          this.disposeObjectTree(rig.root);
        }
        rig = this.createMonsterRig(m);
        this.monsterRigs.set(m.id, rig);
      }
      rig.root.position.set(m.x, m.y, m.z);
      rig.root.rotation.y = m.yaw;
      rig.bodyGroup.position.y = Math.abs(Math.sin(m.walkPhase * 9)) * 0.08;
      rig.bodyGroup.rotation.x = m.attackTimer > 0 ? 0.14 : 0;

      const mStride = Math.sin(m.walkPhase * 9) * 0.42;
      if (rig.leftLeg) rig.leftLeg.rotation.x = mStride;
      if (rig.rightLeg) rig.rightLeg.rotation.x = -mStride;
      const mAtk = m.attackTimer > 0 ? Math.sin(Math.min(1, m.attackTimer * 4) * Math.PI) * 1.2 : 0;
      if (rig.rightArm) rig.rightArm.rotation.x = -0.25 - mAtk;
      if (rig.leftArm) rig.leftArm.rotation.x = -0.2 - mAtk * 0.6;

      if (m.telegraphTimer > 0) {
        rig.telegraphDisc.visible = true;
        rig.telegraphDisc.scale.setScalar(m.telegraphRadius);
      } else {
        rig.telegraphDisc.visible = false;
      }

      if (m.hitFlash > 0) {
        rig.primaryMat.emissive.setHex(0xffffff);
        rig.primaryMat.emissiveIntensity = m.hitFlash * 0.85;
      } else if (m.frozenTimer > 0) {
        rig.primaryMat.emissive.set('#38BDF8');
        rig.primaryMat.emissiveIntensity = 0.45;
      } else if ((m.burningTimer ?? 0) > 0) {
        rig.primaryMat.emissive.set('#EA580C');
        rig.primaryMat.emissiveIntensity = 0.48;
      } else if ((m.shockedTimer ?? 0) > 0) {
        rig.primaryMat.emissive.set('#38BDF8');
        rig.primaryMat.emissiveIntensity = 0.42;
      } else if (m.enraged) {
        rig.primaryMat.emissive.set('#DC2626');
        rig.primaryMat.emissiveIntensity = 0.28 + Math.sin(payload.time * 8) * 0.12;
      } else {
        rig.primaryMat.emissive.setHex(0x000000);
        rig.primaryMat.emissiveIntensity = 0;
      }
    }

    if (payload.lockedTargetPos) {
      const lp = payload.lockedTargetPos;
      this.lockOnGroup.visible = true;
      this.lockOnGroup.position.set(lp.x, lp.y + 0.08, lp.z);
      this.lockOnGroup.rotation.y = payload.time * 2.1;
      const pulse = lp.radius + Math.sin(payload.time * 6) * 0.12;
      this.lockOnGroup.scale.setScalar(Math.max(0.5, pulse));
    } else {
      this.lockOnGroup.visible = false;
    }

    // 2b. Dynamic Overworld Villagers, Guards & Caravan Traders
    const npcList = payload.isOverworld ? payload.dynamicNpcs || payload.arena.worldNpcs || [] : [];
    const activeNpcs = new Set<string>();
    for (const npc of npcList) {
      activeNpcs.add(npc.id);
      let rig = this.dynamicNpcRigs.get(npc.id);
      if (!rig) {
        const grp = new THREE.Group();
        const isChild = npc.role === 'child';
        const isWoman = npc.role === 'woman';
        const isGatekeeper = npc.role === 'gatekeeper';
        const bodyMat = new THREE.MeshStandardMaterial({
          color: npc.robeColor || '#1E3A5F',
          roughness: 0.52,
          metalness: npc.role === 'guard' || isGatekeeper ? 0.58 : 0.18,
        });
        const skinMat = new THREE.MeshStandardMaterial({ color: '#F1C27D', roughness: 0.6 });
        const haloMat = new THREE.MeshBasicMaterial({ color: isGatekeeper ? '#E6B85C' : npc.accentColor || '#38BDF8' });
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(isWoman ? 0.28 : 0.36, isWoman ? 0.6 : 0.48, 1.35, 10),
          bodyMat
        );
        body.position.y = 0.68;
        body.castShadow = true;
        grp.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), skinMat);
        head.position.y = 1.6;
        grp.add(head);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 8, 18), haloMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 2.08;
        grp.add(halo);
        if (npc.role === 'guard' || isGatekeeper) {
          const spear = new THREE.Mesh(
            new THREE.CylinderGeometry(0.04, 0.04, isGatekeeper ? 2.55 : 2.2, 6),
            new THREE.MeshStandardMaterial({ color: isGatekeeper ? '#38BDF8' : '#94A3B8', metalness: 0.65, roughness: 0.3 })
          );
          spear.position.set(0.45, 1.25, 0.2);
          grp.add(spear);
        } else if (isWoman) {
          const basket = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.15, 0.28, 8),
            new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.7 })
          );
          basket.position.set(0.42, 0.9, 0.18);
          grp.add(basket);
        }
        if (isChild) grp.scale.setScalar(0.68);
        else if (isGatekeeper) grp.scale.setScalar(1.12);
        this.entitiesGroup.add(grp);
        rig = { root: grp, body, halo };
        this.dynamicNpcRigs.set(npc.id, rig);
      }
      const isDead = 'dead' in npc && Boolean(npc.dead);
      const isHostile = 'isHostile' in npc && Boolean(npc.isHostile);
      const hitFlash = 'hitFlash' in npc && typeof npc.hitFlash === 'number' ? npc.hitFlash : 0;
      const isMoving = !isDead && 'isMoving' in npc && Boolean(npc.isMoving);
      const walkPhase =
        'walkPhase' in npc && typeof npc.walkPhase === 'number' ? npc.walkPhase : 0;
      if (isDead) {
        rig.root.position.set(npc.x, 0.28, npc.z);
        rig.root.rotation.set(Math.PI / 2, npc.yaw, 0);
        rig.halo.visible = false;
      } else {
        const bounce = isMoving ? Math.abs(Math.sin(walkPhase * (npc.role === 'child' ? 11 : 8))) * 0.08 : Math.sin(payload.time * 2 + npc.x) * 0.025;
        rig.root.position.set(npc.x, bounce, npc.z);
        rig.root.rotation.set(0, npc.yaw, 0);
        rig.halo.visible = true;
        rig.halo.rotation.z = payload.time * (isHostile ? 4.5 : 1.4);
        const haloMat = rig.halo.material as THREE.MeshBasicMaterial;
        haloMat.color.set(isHostile ? '#EF4444' : npc.role === 'gatekeeper' ? '#E6B85C' : npc.accentColor || '#38BDF8');
        rig.halo.scale.setScalar(isHostile ? 1.25 + Math.sin(payload.time * 8) * 0.14 : 1);
      }
      const bMat = rig.body.material as THREE.MeshStandardMaterial;
      if (hitFlash > 0) {
        bMat.emissive.set('#FFFFFF');
        bMat.emissiveIntensity = hitFlash * 0.85;
      } else if (isHostile) {
        bMat.emissive.set('#DC2626');
        bMat.emissiveIntensity = 0.28;
      } else {
        bMat.emissive.setHex(0x000000);
        bMat.emissiveIntensity = 0;
      }
    }
    for (const [id, rig] of this.dynamicNpcRigs.entries()) {
      if (!activeNpcs.has(id)) {
        this.entitiesGroup.remove(rig.root);
        this.disposeObjectTree(rig.root);
        this.dynamicNpcRigs.delete(id);
      }
    }

    for (const [id, rig] of this.monsterRigs.entries()) {
      if (!activeMonsters.has(id)) {
        this.entitiesGroup.remove(rig.root);
        this.disposeObjectTree(rig.root);
        this.monsterRigs.delete(id);
      }
    }

    // 3. Pooled VFX: Projectiles
    this.syncPooledMeshes(
      payload.projectiles.length,
      this.projectilePool,
      () => {
        const m = new THREE.Mesh(
          this.sharedProjGeo,
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        this.vfxGroup.add(m);
        return m;
      },
      (mesh, idx) => {
        const p = payload.projectiles[idx];
        mesh.position.set(p.x, p.y, p.z);
        mesh.scale.setScalar(p.radius);
        (mesh.material as THREE.MeshBasicMaterial).color.set(p.color);
      }
    );

    // 4. Pooled VFX: Ground Rings
    this.syncPooledMeshes(
      payload.rings.length,
      this.ringPool,
      () => {
        const m = new THREE.Mesh(
          this.sharedRingGeo,
          new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        m.rotation.x = -Math.PI / 2;
        this.vfxGroup.add(m);
        return m;
      },
      (mesh, idx) => {
        const r = payload.rings[idx];
        mesh.position.set(r.x, r.y + 0.05, r.z);
        mesh.scale.setScalar(Math.max(0.1, r.radius));
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.color.set(r.color);
        mat.opacity = Math.max(0, Math.min(1, r.alpha));
      }
    );

    // 5. Pooled VFX: Slashes
    this.syncPooledMeshes(
      payload.slashes.length,
      this.slashPool,
      () => {
        const m = new THREE.Mesh(
          this.sharedSlashGeo,
          new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        this.vfxGroup.add(m);
        return m;
      },
      (mesh, idx) => {
        const s = payload.slashes[idx];
        mesh.position.set(s.x, s.y, s.z);
        mesh.rotation.set(Math.PI / 2 + s.tilt, 0, -s.yaw + Math.PI / 2);
        mesh.scale.setScalar(s.radius);
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.color.set(s.critical ? '#FDE047' : s.color);
        mat.opacity = Math.max(0, Math.min(1, s.alpha));
      }
    );

    // 6. Pooled VFX: Lightning Strikes
    this.syncPooledMeshes(
      payload.lightnings.length,
      this.lightningPool,
      () => {
        const m = new THREE.Mesh(
          this.sharedBoltGeo,
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })
        );
        this.vfxGroup.add(m);
        return m;
      },
      (mesh, idx) => {
        const l = payload.lightnings[idx];
        mesh.position.set(l.x, 7, l.z);
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.color.set(l.color);
        mat.opacity = Math.max(0, Math.min(1, l.alpha));
      }
    );

    // 7. Pooled VFX: Pickups
    while (this.pickupPool.length < payload.pickups.length) {
      const grp = new THREE.Group();
      const mesh = new THREE.Mesh(
        this.sharedPickupGeo,
        new THREE.MeshStandardMaterial({
          color: '#10B981',
          emissive: '#10B981',
          emissiveIntensity: 0.75,
          roughness: 0.15,
        })
      );
      grp.add(mesh);
      this.vfxGroup.add(grp);
      this.pickupPool.push(grp);
    }
    for (let i = 0; i < this.pickupPool.length; i++) {
      const grp = this.pickupPool[i];
      if (i >= payload.pickups.length) {
        grp.visible = false;
        continue;
      }
      const pk = payload.pickups[i];
      const gy = this.samplePlatformHeight(payload.arena, pk.x, pk.z);
      grp.visible = true;
      grp.position.set(pk.x, gy + 0.85 + Math.sin(payload.time * 3.5 + pk.bobPhase) * 0.22, pk.z);
      grp.rotation.y = payload.time * 2.2;
      const col = pk.kind === 'heal' ? '#10B981' : pk.kind === 'energy' ? '#38BDF8' : '#F59E0B';
      const mat = (grp.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
      mat.color.set(col);
      mat.emissive.set(col);
    }

    // 8. Pooled VFX: Dash Afterimages
    const dashList = payload.dashTrails || [];
    while (this.dashTrailPool.length < dashList.length) {
      const grp = new THREE.Group();
      const ghost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.22, 1.35, 8),
        new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.5, depthWrite: false })
      );
      ghost.position.y = 0.8;
      grp.add(ghost);
      this.vfxGroup.add(grp);
      this.dashTrailPool.push(grp);
    }
    for (let i = 0; i < this.dashTrailPool.length; i++) {
      const grp = this.dashTrailPool[i];
      if (i >= dashList.length) {
        grp.visible = false;
        continue;
      }
      const d = dashList[i];
      grp.visible = true;
      grp.position.set(d.x, d.y, d.z);
      grp.rotation.y = d.yaw;
      grp.scale.set(1, d.hScale, 1);
      const mat = (grp.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.color.set(d.color);
      mat.opacity = Math.max(0, d.alpha * 0.55);
    }

    // 9. Instanced Particles (zero allocations, honors particleDensity + hardware tier!)
    const ptDensity = payload.displaySettings?.particleDensity || 'high';
    const ptMult = ptDensity === 'low' ? 0.35 : ptDensity === 'medium' ? 0.65 : 1.0;
    const particleCap =
      this.isLowEndDevice && (this.activeQuality === 'eco' || this.activeQuality === 'balanced')
        ? 140
        : this.maxParticles;
    const pCount = Math.min(particleCap, Math.ceil(payload.particles.length * ptMult));
    this.particleInstanced.count = pCount;
    for (let i = 0; i < pCount; i++) {
      const pt = payload.particles[i];
      _dummy.position.set(pt.x, pt.y, pt.z);
      const s = Math.max(0.35, pt.size * 0.25) * Math.max(0.2, pt.alpha);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      this.particleInstanced.setMatrixAt(i, _dummy.matrix);
      _c1.set(pt.color);
      this.particleInstanced.setColorAt(i, _c1);
    }
    this.particleInstanced.instanceMatrix.needsUpdate = true;
    if (this.particleInstanced.instanceColor) {
      this.particleInstanced.instanceColor.needsUpdate = true;
    }

    // Render frame
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    // Optional projected 2D HUD Canvas Overlay (Nameplates, Boss Bars, Floating Damage)
    if (overlayCtx) {
      this.renderOverlay2D(overlayCtx, this.currentWidth, this.currentHeight, payload);
    }
  }

  public scheduleNextFrame(cb: () => void): { cancel: () => void } {
    if (!this.isSoftwareGl) {
      const rafId = requestAnimationFrame(cb);
      return { cancel: () => cancelAnimationFrame(rafId) };
    }
    let timerId = 0;
    let cancelled = false;
    const gl = this.renderer.getContext();
    if ('fenceSync' in gl && typeof (gl as WebGL2RenderingContext).fenceSync === 'function') {
      const gl2 = gl as WebGL2RenderingContext;
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
      const poll = () => {
        if (cancelled) {
          if (sync) gl2.deleteSync(sync);
          return;
        }
        const status = sync ? gl2.getSyncParameter(sync, gl2.SYNC_STATUS) : gl2.SIGNALED;
        if (status === gl2.UNSIGNALED) {
          timerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl2.deleteSync(sync);
          timerId = window.setTimeout(() => {
            if (!cancelled) cb();
          }, 80);
        }
      };
      timerId = window.setTimeout(poll, 5);
    } else {
      timerId = window.setTimeout(() => {
        if (!cancelled) cb();
      }, 80);
    }
    return {
      cancel: () => {
        cancelled = true;
        clearTimeout(timerId);
      },
    };
  }

  private syncPooledMeshes(
    needed: number,
    pool: THREE.Mesh[],
    factory: () => THREE.Mesh,
    updater: (m: THREE.Mesh, idx: number) => void
  ) {
    while (pool.length < needed) {
      pool.push(factory());
    }
    for (let i = 0; i < pool.length; i++) {
      const mesh = pool[i];
      if (i < needed) {
        mesh.visible = true;
        updater(mesh, i);
      } else {
        mesh.visible = false;
      }
    }
  }

  private projectToScreen(x: number, y: number, z: number, w: number, h: number): [number, number] | null {
    _v3.set(x, y, z);
    // Check in front of camera
    _v3b.copy(_v3).sub(this.camera.position);
    const camDir = _v3b;
    // Project using camera matrix
    _v3.project(this.camera);
    if (_v3.z < -1 || _v3.z > 1) return null;
    if (camDir.lengthSq() > 140 * 140) return null;
    const sx = (_v3.x * 0.5 + 0.5) * w;
    const sy = (-_v3.y * 0.5 + 0.5) * h;
    if (sx < -80 || sx > w + 80 || sy < -60 || sy > h + 60) return null;
    return [sx, sy];
  }

  private renderOverlay2D(ctx: CanvasRenderingContext2D, w: number, h: number, payload: RenderScenePayload) {
    const scaleX = ctx.canvas.width / Math.max(1, w);
    const scaleY = ctx.canvas.height / Math.max(1, h);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    if (scaleX !== 1 || scaleY !== 1) {
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    }

    // Reset de-overlap label placer for all floating tags
    this.labelPlacer.reset();
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = 'rgba(5, 9, 18, 0.88)';
    const drawClampedLabel = (
      rawX: number,
      rawY: number,
      text: string,
      color: string,
      maxShifts = 3
    ) => {
      const placed = this.labelPlacer.tryPlace(ctx, rawX, rawY, text, w, h, {
        maxVerticalShifts: maxShifts,
      });
      if (!placed) return false;
      ctx.strokeText(text, placed.sx, placed.sy);
      ctx.fillStyle = color;
      ctx.fillText(text, placed.sx, placed.sy);
      return true;
    };

    // Fighter & Dimension Explorer HP bars & names
    for (const f of payload.fighters) {
      if (f.hp <= 0) continue;
      const pt = this.projectToScreen(f.x, f.y + 2.3 * f.avatar.heightScale, f.z, w, h);
      if (!pt) continue;
      const [sx, sy] = pt;
      if (f.isDimensionExplorer) {
        ctx.font = 'bold 11.5px Tajawal, sans-serif';
        drawClampedLabel(sx, sy - 6, `[بُعد] ${f.name}`, '#38BDF8', 3);
        continue;
      }
      const bw = 64;
      ctx.fillStyle = 'rgba(8, 12, 22, 0.82)';
      ctx.fillRect(sx - bw / 2, sy - 6, bw, 7);
      const ratio = Math.max(0, Math.min(1, f.hp / Math.max(1, f.maxHp)));
      ctx.fillStyle = f.isCompanion
        ? '#10B981'
        : f.team === 'player1'
          ? '#22C55E'
          : f.team === 'player2'
            ? '#38BDF8'
            : '#EF4444';
      ctx.fillRect(sx - bw / 2 + 1, sy - 5, (bw - 2) * ratio, 5);
      ctx.font = 'bold 11px Tajawal, sans-serif';
      drawClampedLabel(
        sx,
        sy - 11,
        f.isCompanion ? `★ ${f.name}` : f.name,
        f.isCompanion ? '#6EE7B7' : '#F8FAFC',
        2
      );
    }

    // Monster & Boss HP bars + [Lv.X] tags
    for (const m of payload.monsters) {
      if (m.hp <= 0) continue;
      const def = MONSTERS[m.archetype];
      const scale = def?.scale || 1;
      const pt = this.projectToScreen(m.x, m.y + 2.25 * scale, m.z, w, h);
      if (!pt) continue;
      const [sx, sy] = pt;
      const bw = m.isBoss ? 86 : 48;
      ctx.fillStyle = 'rgba(8, 12, 22, 0.84)';
      ctx.fillRect(sx - bw / 2, sy - 5, bw, 6);
      const ratio = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
      ctx.fillStyle = m.isBoss ? '#F59E0B' : '#F43F5E';
      ctx.fillRect(sx - bw / 2 + 1, sy - 4, (bw - 2) * ratio, 4);
      if (payload.eyeOfTruthActive || m.hp < m.maxHp || m.isBoss || m.hitFlash > 0) {
        const lv = m.level || Math.max(1, def?.tier || 1);
        const labelColor = m.isBoss ? '#FDE047' : lv <= 4 ? '#A7F3D0' : '#F8FAFC';
        ctx.font = m.isBoss ? 'bold 12px Tajawal, sans-serif' : 'bold 10.5px Tajawal, sans-serif';
        const labelText = m.isBoss ? `★ [Lv.${lv}] ${m.name}` : `[Lv.${lv}] ${m.name}`;
        drawClampedLabel(sx, sy - 10, labelText, labelColor, 2);
      }
    }

    const p1Pos = payload.fighters.find((f) => f.team === 'player1');
    const labelNpcs = payload.dynamicNpcs || payload.arena.worldNpcs;
    if (payload.arena.isOverworld && labelNpcs) {
      const knownNpcSet = new Set(payload.knownNpcIds || []);
      ctx.font = 'bold 11px Tajawal, sans-serif';
      const nearbyNpcs: { npc: (typeof labelNpcs)[number]; dist: number }[] = [];
      for (const npc of labelNpcs) {
        if ('dead' in npc && npc.dead) continue;
        if (!payload.eyeOfTruthActive && !knownNpcSet.has(npc.id)) continue;
        const dist = p1Pos ? Math.hypot(npc.x - p1Pos.x, npc.z - p1Pos.z) : 0;
        const isAmbientCitizen =
          npc.role === 'villager' ||
          npc.role === 'woman' ||
          npc.role === 'child' ||
          npc.role === 'merchant' ||
          npc.role === 'guard';
        const hasJobs = Boolean(npc.jobIds && npc.jobIds.length > 0);
        const limit = isAmbientCitizen && !hasJobs ? 15 : 23;
        if (p1Pos && dist > limit) continue;
        nearbyNpcs.push({ npc, dist });
      }
      nearbyNpcs.sort((a, b) => a.dist - b.dist);
      let drawnNpcCount = 0;
      for (const { npc } of nearbyNpcs) {
        if (drawnNpcCount >= 5) break;
        const pt = this.projectToScreen(npc.x, 2.35, npc.z, w, h);
        if (!pt) continue;
        const rankTag = npc.rankGrade ? `[${npc.rankGrade}] ` : '';
        if (drawClampedLabel(pt[0], pt[1], `${rankTag}${npc.name}`, npc.accentColor || '#38BDF8', 3)) {
          drawnNpcCount += 1;
        }
      }
    }

    if (payload.eyeOfTruthActive && payload.arena.worldPortals) {
      ctx.font = 'bold 12px Tajawal, sans-serif';
      for (const wp of payload.arena.worldPortals) {
        if (p1Pos && Math.hypot(wp.x - p1Pos.x, wp.z - p1Pos.z) > 36) continue;
        const pt = this.projectToScreen(wp.x, 3.6, wp.z, w, h);
        if (!pt) continue;
        drawClampedLabel(pt[0], pt[1], wp.label, wp.color, 2);
      }
    }

    if (payload.eyeOfTruthActive && payload.arena.sceneryProps) {
      ctx.font = 'bold 12px Tajawal, sans-serif';
      for (const sp of payload.arena.sceneryProps) {
        if (sp.kind === 'dungeon_gate') {
          if (p1Pos && Math.hypot(sp.x - p1Pos.x, sp.z - p1Pos.z) > 36) continue;
          const pt = this.projectToScreen(sp.x, 4.9 * (sp.scale || 1), sp.z, w, h);
          if (!pt) continue;
          drawClampedLabel(pt[0], pt[1], 'بوابة مغارة [G]', sp.accentColor || '#A855F7', 2);
        } else if (sp.buildingId) {
          if (p1Pos && Math.hypot(sp.x - p1Pos.x, sp.z - p1Pos.z) > 30) continue;
          const bld = WORLD_BUILDINGS.find((b) => b.id === sp.buildingId);
          if (!bld) continue;
          const pt = this.projectToScreen(sp.x, 6.2 * (sp.scale || 1), sp.z, w, h);
          if (!pt) continue;
          drawClampedLabel(pt[0], pt[1], `🏛️ ${bld.nameAr} [G]`, bld.accentColor || '#FDE68A', 2);
        }
      }
    }

    if (payload.eyeOfTruthActive && payload.arena.isOverworld) {
      ctx.font = 'bold 12px Tajawal, sans-serif';
      const claimedSet = new Set(payload.claimedTemples || []);
      for (const temple of WORLD_TEMPLES) {
        if (p1Pos && Math.hypot(temple.x - p1Pos.x, temple.z - p1Pos.z) > 42) continue;
        const pt = this.projectToScreen(temple.x, 4.6, temple.z, w, h);
        if (!pt) continue;
        const claimed = claimedSet.has(temple.id);
        drawClampedLabel(
          pt[0],
          pt[1],
          claimed ? `✓ ${temple.nameAr}` : `⛩️ ${temple.nameAr} [G]`,
          claimed ? '#94A3B8' : temple.accentColor,
          2
        );
      }
      for (const rep of WORLD_REPLICATORS) {
        if (p1Pos && Math.hypot(rep.x - p1Pos.x, rep.z - p1Pos.z) > 36) continue;
        const pt = this.projectToScreen(rep.x, 3.6, rep.z, w, h);
        if (!pt) continue;
        drawClampedLabel(pt[0], pt[1], `⚗️ ${rep.nameAr} [G]`, rep.color, 2);
      }
    }

    // Floating Damage / Crit / Status Texts
    if (payload.showFloatingDamage !== false) {
      ctx.textAlign = 'center';
      for (const ft of payload.floatingTexts) {
        const pt = this.projectToScreen(ft.x, ft.y, ft.z, w, h);
        if (!pt) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.alpha));
        const pxSize = Math.round(14 * (ft.scale || 1));
        ctx.font = `900 ${pxSize}px Changa, Tajawal, sans-serif`;
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(4, 7, 15, 0.9)';
        ctx.strokeText(ft.text, pt[0], pt[1]);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, pt[0], pt[1]);
        ctx.restore();
      }
    }
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;

    const dom = this.renderer.domElement;
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.clearGroupDisposables(this.worldGroup, this.disposableStaticMats, this.disposableStaticGeos);
    this.clearGroupDisposables(this.chunkGroup, this.disposableChunkMats, this.disposableChunkGeos);
    this.animatedOrbs.length = 0;
    this.animatedLiquidMats.length = 0;

    for (const rig of this.fighterRigs.values()) this.disposeObjectTree(rig.root);
    this.fighterRigs.clear();
    for (const rig of this.monsterRigs.values()) this.disposeObjectTree(rig.root);
    this.monsterRigs.clear();

    for (const m of this.projectilePool) this.disposeObjectTree(m);
    for (const m of this.ringPool) this.disposeObjectTree(m);
    for (const m of this.slashPool) this.disposeObjectTree(m);
    for (const m of this.lightningPool) this.disposeObjectTree(m);
    for (const g of this.dashTrailPool) this.disposeObjectTree(g);
    for (const g of this.pickupPool) this.disposeObjectTree(g);

    for (const g of this.reusableGeos) g.dispose();
    this.reusableGeos = [];
    if (this.sharedChunkGeos) {
      for (const g of Object.values(this.sharedChunkGeos)) g.dispose();
      this.sharedChunkGeos = null;
    }

    this.skyDomeGeo.dispose();
    this.skyDomeMat.dispose();
    this.sharedParticleGeo.dispose();
    this.sharedParticleMat.dispose();
    this.sharedProjGeo.dispose();
    this.sharedRingGeo.dispose();
    this.sharedSlashGeo.dispose();
    this.sharedBoltGeo.dispose();
    this.sharedPickupGeo.dispose();
    this.sharedShadowGeo.dispose();
    this.sharedShadowTex.dispose();
    this.lockOnOuterMat.dispose();
    this.lockOnInnerMat.dispose();

    for (const tex of this.surfaceTextures.values()) tex.dispose();
    this.surfaceTextures.clear();

    this.envTexture?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
  }
}

function buildSculptedTorsoGeometry(widthScale: number, depthScale: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.24 * widthScale, 0.0),
    new THREE.Vector2(0.21 * widthScale, 0.14 * height),
    new THREE.Vector2(0.23 * widthScale, 0.34 * height),
    new THREE.Vector2(0.32 * widthScale, 0.62 * height),
    new THREE.Vector2(0.34 * widthScale, 0.78 * height),
    new THREE.Vector2(0.24 * widthScale, 0.89 * height),
    new THREE.Vector2(0.125 * widthScale, 0.94 * height),
    new THREE.Vector2(0.115 * widthScale, 1.06 * height),
    new THREE.Vector2(0.0, 1.08 * height),
  ];
  const geo = new THREE.LatheGeometry(pts, 14);
  geo.scale(1, 1, depthScale / Math.max(0.4, widthScale));
  geo.computeVertexNormals();
  return geo;
}

function buildWeaponGroupShared(
  weaponId: WeaponId,
  accentColor: string,
  offhandOnly = false,
  weaponLevel = 1
): THREE.Group {
  const w = WEAPONS[weaponId] || WEAPONS.vanguard_sword;
  const lvlBoost = Math.max(0, weaponLevel - 1) * 0.12;
  const grp = new THREE.Group();
  const metalMat = new THREE.MeshPhysicalMaterial({
    color: w.bladeColor,
    metalness: 0.88,
    roughness: Math.max(0.08, 0.2 - lvlBoost * 0.03),
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.35,
    emissive: w.energyColor,
    emissiveIntensity: 0.28 + lvlBoost,
  });
  const hiltMat = new THREE.MeshStandardMaterial({
    color: w.hiltColor,
    metalness: 0.62,
    roughness: 0.34,
  });
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: accentColor || w.energyColor,
    emissive: w.energyColor,
    emissiveIntensity: 0.95 + lvlBoost * 0.35,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 0.92,
    clearcoatRoughness: 0.05,
    iridescence: 0.55,
    envMapIntensity: 1.5,
  });

  if (offhandOnly) {
    if (weaponId === 'bastion_mace' || weaponId === 'aegis_greatshield' || weaponId === 'immortal_prism_shield') {
      const shScale = weaponId === 'aegis_greatshield' ? 1.2 : weaponId === 'immortal_prism_shield' ? 1.28 : 0.92;
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.46 * shScale, 0.42 * shScale, 0.1, 8), metalMat);
      shield.rotation.x = Math.PI / 2;
      shield.scale.set(0.85, 1, 1.25);
      shield.position.set(-0.08, 0.06, 0.14);
      grp.add(shield);
      const boss = new THREE.Mesh(new THREE.OctahedronGeometry(0.16 * shScale, 0), gemMat);
      boss.position.set(-0.08, 0.06, 0.21);
      grp.add(boss);
    } else if (weaponId === 'shadow_daggers' || weaponId === 'chrono_twinblades') {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.22, 8), hiltMat);
      grip.position.y = 0.04;
      grp.add(grip);
      const bladeLen = weaponId === 'chrono_twinblades' ? 0.86 : 0.68;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.065, bladeLen, 4), metalMat);
      blade.position.y = 0.2 + bladeLen * 0.5;
      grp.add(blade);
    }
    grp.rotation.x = Math.PI * 0.32;
    return grp;
  }

  if (weaponId === 'solar_bow') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 8, 18, Math.PI), metalMat);
    arc.rotation.z = -Math.PI / 2;
    grp.add(arc);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.24, 8), hiltMat);
    grp.add(grip);
  } else if (weaponId === 'soul_reaver_scythe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 1.65, 8), hiltMat);
    shaft.position.y = 0.68;
    grp.add(shaft);
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 6, 16, Math.PI * 0.85), metalMat);
    crescent.position.set(0.28, 1.46, 0);
    crescent.rotation.z = Math.PI * 0.65;
    grp.add(crescent);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), gemMat);
    core.position.y = 1.48;
    grp.add(core);
  } else if (weaponId === 'celestial_halberd') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.046, 1.72, 8), hiltMat);
    pole.position.y = 0.72;
    grp.add(pole);
    const spear = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.62, 4), metalMat);
    spear.position.y = 1.76;
    grp.add(spear);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.05), gemMat);
    wing.position.set(0.14, 1.42, 0);
    grp.add(wing);
  } else if (weaponId === 'storm_hammer' || weaponId === 'bastion_mace' || weaponId === 'aegis_greatshield' || weaponId === 'immortal_prism_shield') {
    const len = weaponId === 'storm_hammer' ? 1.18 : 0.88;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, len, 8), hiltMat);
    shaft.position.y = len * 0.42;
    grp.add(shaft);
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), gemMat);
    pommel.position.y = -0.06;
    grp.add(pommel);
    if (weaponId === 'storm_hammer') {
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.46, 8), metalMat);
      head.rotation.z = Math.PI / 2;
      head.position.y = 0.96;
      grp.add(head);
    } else {
      const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), gemMat);
      head.position.y = 0.86;
      grp.add(head);
    }
  } else if (
    weaponId === 'void_staff' ||
    weaponId === 'crimson_wand' ||
    weaponId === 'radiant_scepter' ||
    weaponId === 'astral_censer' ||
    weaponId === 'eclipse_catalyst' ||
    weaponId === 'phoenix_totem_staff'
  ) {
    const staffLen = weaponId === 'crimson_wand' ? 1.05 : 1.54;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, staffLen, 8), hiltMat);
    shaft.position.y = staffLen * 0.42;
    grp.add(shaft);
    const socket = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 6, 12), hiltMat);
    socket.position.y = staffLen * 0.86;
    grp.add(socket);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), gemMat);
    orb.position.y = staffLen * 0.92;
    grp.add(orb);
  } else if (weaponId === 'arcane_tome' || weaponId === 'astral_grimoire') {
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.12), metalMat);
    book.position.set(0, 0.14, 0.14);
    grp.add(book);
    const seal = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), gemMat);
    seal.position.set(0, 0.14, 0.23);
    grp.add(seal);
  } else {
    const len =
      weaponId === 'dragon_spear'
        ? 1.75
        : weaponId === 'abyssal_greatsword'
          ? 1.62
          : weaponId === 'chrono_twinblades'
            ? 0.86
            : weaponId === 'shadow_daggers'
              ? 0.68
              : 1.22;
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), gemMat);
    pommel.position.y = -0.07;
    grp.add(pommel);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.26, 8), hiltMat);
    grip.position.y = 0.06;
    grp.add(grip);
    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(weaponId === 'abyssal_greatsword' ? 0.42 : 0.3, 0.06, 0.095),
      hiltMat
    );
    guard.position.y = 0.21;
    grp.add(guard);
    const blade = new THREE.Mesh(
      new THREE.ConeGeometry(weaponId === 'abyssal_greatsword' ? 0.11 : 0.075, len, 4),
      metalMat
    );
    blade.scale.set(1.15, 1, 0.36);
    blade.position.y = 0.22 + len * 0.5;
    grp.add(blade);
  }

  grp.rotation.x = Math.PI * 0.35;
  return grp;
}

function buildUnifiedFighterRig(
  av: AvatarConfig,
  shadowGeo: THREE.BufferGeometry,
  shadowTex: THREE.Texture,
  weaponLevel = 1,
  isCompanion = false
): FighterVisualRig {
  const h = av.heightScale;
  const torsoMul = av.torsoScale ?? 1.0;
  const weapMul = av.weaponScale ?? 1.0;
  const wScale = (av.build === 'heavy' ? 1.22 : av.build === 'agile' ? 0.88 : 1.0) * av.shoulderScale * torsoMul;
  const dScale = (av.armorStyle === 'titan_mail' || av.armorStyle === 'paladin_aegis' ? wScale * 0.82 : wScale * 0.7);

  const root = new THREE.Group();
  const squashGroup = new THREE.Group();
  const tiltGroup = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(squashGroup);
  squashGroup.add(tiltGroup);
  tiltGroup.add(bodyGroup);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.58,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  const auraGeo = new THREE.RingGeometry(0.75, 0.92, 24);
  const auraMat = new THREE.MeshBasicMaterial({
    color: isCompanion ? '#10B981' : av.accentColor,
    transparent: true,
    opacity: isCompanion ? 0.62 : av.auraStyle === 'none' ? 0.18 : 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(auraGeo, auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.04;
  root.add(auraRing);

  const finish = av.materialFinish || 'matte';
  const baseMetal = av.armorStyle === 'plate' || av.armorStyle === 'paladin_aegis' ? 0.65 : 0.25;
  const isCloth =
    av.armorStyle === 'mystic' || av.armorStyle === 'arcane_robe' || av.armorStyle === 'nomad_cloak';
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: av.primaryColor,
    roughness: finish === 'metallic' ? 0.16 : finish === 'runic' ? 0.26 : 0.54,
    metalness: finish === 'metallic' ? 0.88 : finish === 'runic' ? 0.54 : baseMetal * 0.65,
    clearcoat: finish === 'metallic' ? 0.55 : finish === 'runic' ? 0.32 : 0.12,
    clearcoatRoughness: 0.2,
    sheen: isCloth ? 0.65 : 0,
    sheenColor: new THREE.Color(av.accentColor || '#38BDF8'),
    envMapIntensity: 1.2,
    emissive: finish === 'runic' ? av.accentColor || '#38BDF8' : '#000000',
    emissiveIntensity: finish === 'runic' ? 0.18 : 0,
  });
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: av.secondaryColor,
    roughness: finish === 'metallic' ? 0.14 : 0.28,
    metalness: finish === 'metallic' ? 0.9 : 0.64,
    clearcoat: 0.5,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.25,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: av.accentColor,
    emissive: av.accentColor,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.58,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: av.skinTone,
    roughness: 0.65,
    metalness: 0.05,
  });

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), bodyMat);
  pelvis.scale.set(wScale * 1.02, 0.56 * h, dScale * 0.92);
  pelvis.position.y = 0.68 * h;
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  if (av.armorStyle === 'mystic' || av.armorStyle === 'nomad_cloak' || av.armorStyle === 'arcane_robe' || av.armorStyle === 'paladin_aegis') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * wScale, 0.38 * wScale, 0.44 * h, 12), trimMat);
    skirt.position.y = 0.52 * h;
    skirt.castShadow = true;
    bodyGroup.add(skirt);
  }

  const makeLeg = (xOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.68 * h, 0);

    const hipSocket = new THREE.Mesh(new THREE.SphereGeometry(0.135 * wScale, 10, 8), bodyMat);
    hipSocket.castShadow = true;
    leg.add(hipSocket);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115 * wScale, 0.24 * h, 4, 10), bodyMat);
    thigh.position.y = -0.17 * h;
    thigh.castShadow = true;
    leg.add(thigh);

    const kneeGrp = new THREE.Group();
    kneeGrp.position.set(0, -0.34 * h, 0);
    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.108 * wScale, 10, 8), trimMat);
    kneeJoint.castShadow = true;
    kneeGrp.add(kneeJoint);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.095 * wScale, 0.23 * h, 4, 10), bodyMat);
    shin.position.y = -0.15 * h;
    shin.castShadow = true;
    kneeGrp.add(shin);

    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.11 * wScale, 0.14 * wScale, 4, 8), trimMat);
    boot.rotation.x = Math.PI * 0.48;
    boot.position.set(0, -0.29 * h, 0.05);
    boot.castShadow = true;
    kneeGrp.add(boot);

    leg.add(kneeGrp);
    return { leg, kneeGrp };
  };
  const leftLegBuilt = makeLeg(-0.17 * wScale);
  const rightLegBuilt = makeLeg(0.17 * wScale);
  bodyGroup.add(leftLegBuilt.leg, rightLegBuilt.leg);

  const torsoHeight = 0.78 * h;
  const torsoGeo = buildSculptedTorsoGeometry(wScale, dScale, torsoHeight);
  const sculptedTorso = new THREE.Mesh(torsoGeo, bodyMat);
  sculptedTorso.position.y = 0.68 * h;
  sculptedTorso.castShadow = true;
  bodyGroup.add(sculptedTorso);

  if (av.armorStyle === 'plate' || av.armorStyle === 'titan_mail' || av.armorStyle === 'dragon_scale' || av.armorStyle === 'paladin_aegis') {
    const chestPlate = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), trimMat);
    chestPlate.scale.set(wScale * 1.02, 0.68 * h, dScale * 0.96);
    chestPlate.position.set(0, 1.15 * h, 0.04);
    chestPlate.castShadow = true;
    bodyGroup.add(chestPlate);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.095 * wScale, 0), accentMat);
    core.position.set(0, 1.16 * h, dScale * 0.34);
    bodyGroup.add(core);
  }

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * wScale, 0.25 * wScale, 0.11 * h, 12), accentMat);
  belt.scale.set(1, 1, dScale / Math.max(0.4, wScale));
  belt.position.y = 0.73 * h;
  bodyGroup.add(belt);

  const headGrp = new THREE.Group();
  headGrp.position.y = 1.54 * h;
  const headSkin =
    av.headStyle === 'spiky_hair' || av.headStyle === 'war_crown'
      ? skinMat
      : new THREE.MeshStandardMaterial({
          color: av.helmetColor,
          roughness: 0.32,
          metalness: 0.52,
        });
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.225 * h, 14, 12), headSkin);
  headMesh.scale.set(1, 1.08, 1.02);
  headMesh.castShadow = true;
  headGrp.add(headMesh);

  const helmMat = new THREE.MeshStandardMaterial({
    color: av.helmetColor,
    roughness: 0.28,
    metalness: 0.62,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: av.hairColor || av.helmetColor,
    roughness: 0.48,
    metalness: 0.2,
  });
  if (av.headStyle === 'knight_helm' || av.headStyle === 'shadow_hood' || av.headStyle === 'tech_visor') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.248 * h, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.66), helmMat);
    headGrp.add(dome);
  } else if (av.headStyle === 'war_crown' || av.headStyle === 'royal_crown_helm') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.235 * h, 0.205 * h, 0.16 * h, 7), accentMat);
    crown.position.y = 0.21 * h;
    headGrp.add(crown);
  } else if (av.headStyle === 'horned_helm' || av.headStyle === 'phoenix_crest') {
    for (const sSide of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.075 * h, 0.36 * h, 7), trimMat);
      horn.position.set(sSide * 0.21 * h, 0.18 * h, 0);
      horn.rotation.z = -sSide * 0.42;
      headGrp.add(horn);
    }
    if (av.headStyle === 'phoenix_crest') {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.1 * h, 0.34 * h, 6), accentMat);
      crest.position.set(0, 0.27 * h, -0.04 * h);
      crest.rotation.x = -0.3;
      headGrp.add(crest);
    }
  } else if (av.headStyle === 'void_mask') {
    const haloOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11 * h, 0), accentMat);
    haloOrb.position.y = 0.32 * h;
    headGrp.add(haloOrb);
  } else {
    const hair = new THREE.Mesh(new THREE.ConeGeometry(0.25 * h, 0.3 * h, 7), hairMat);
    hair.position.set(0, 0.2 * h, -0.03 * h);
    hair.rotation.x = -0.18;
    headGrp.add(hair);
  }

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.25 * h, 0.055 * h, 0.08 * h),
    new THREE.MeshBasicMaterial({ color: av.eyeGlow })
  );
  visor.position.set(0, 0.02 * h, 0.205 * h);
  headGrp.add(visor);
  bodyGroup.add(headGrp);

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.35 * wScale, 1.3 * h, 0);

    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.155 * wScale, 12, 10), trimMat);
    pauldron.scale.set(1.12, 0.94, 1.06);
    pauldron.castShadow = true;
    arm.add(pauldron);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.086 * wScale, 0.2 * h, 4, 10), bodyMat);
    upperArm.position.y = -0.14 * h;
    upperArm.castShadow = true;
    arm.add(upperArm);

    const elbowGrp = new THREE.Group();
    elbowGrp.position.set(0, -0.27 * h, 0);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.08 * wScale, 10, 8), trimMat);
    elbowJoint.castShadow = true;
    elbowGrp.add(elbowJoint);

    const foreArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.076 * wScale, 0.19 * h, 4, 10), skinMat);
    foreArm.position.y = -0.125 * h;
    foreArm.castShadow = true;
    elbowGrp.add(foreArm);

    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.088 * wScale, 10, 8), trimMat);
    fist.position.y = -0.24 * h;
    fist.castShadow = true;
    elbowGrp.add(fist);

    arm.add(elbowGrp);
    return { arm, elbowGrp };
  };

  const leftArmBuilt = makeArm(-1);
  const rightArmBuilt = makeArm(1);

  const weaponGroup = buildWeaponGroupShared(av.weaponId, av.accentColor, false, weaponLevel);
  weaponGroup.scale.setScalar(weapMul);
  weaponGroup.position.set(0, -0.24 * h, 0.02);
  rightArmBuilt.elbowGrp.add(weaponGroup);

  let offhandGroup: THREE.Group | undefined;
  if (
    av.weaponId === 'bastion_mace' ||
    av.weaponId === 'aegis_greatshield' ||
    av.weaponId === 'immortal_prism_shield' ||
    av.weaponId === 'shadow_daggers' ||
    av.weaponId === 'chrono_twinblades'
  ) {
    offhandGroup = buildWeaponGroupShared(av.weaponId, av.accentColor, true, weaponLevel);
    offhandGroup.scale.setScalar(weapMul);
    offhandGroup.position.set(0, -0.24 * h, 0.02);
    leftArmBuilt.elbowGrp.add(offhandGroup);
  }

  bodyGroup.add(leftArmBuilt.arm, rightArmBuilt.arm);

  const backAnchor = new THREE.Group();
  backAnchor.position.set(0, 1.18 * h, -dScale * 0.28);
  const capeMat = new THREE.MeshStandardMaterial({
    color: av.capeColor || av.accentColor,
    emissive: av.capeColor || av.accentColor,
    emissiveIntensity: 0.22,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  if (av.backGear === 'battle_cape' || av.backGear === 'war_banner') {
    const cape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 * wScale, 0.38 * wScale, 0.92 * h, 8, 1, true, Math.PI * 0.65, Math.PI * 0.7),
      capeMat
    );
    cape.position.y = -0.32 * h;
    cape.rotation.x = 0.18;
    backAnchor.add(cape);
  } else if (av.backGear === 'energy_wings' || av.backGear === 'frost_wings') {
    for (const sSide of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.CapsuleGeometry(0.11 * h, 0.56 * h, 4, 8), accentMat);
      wing.position.set(sSide * 0.42 * wScale, 0.14 * h, -0.05);
      wing.rotation.z = sSide * 1.12;
      backAnchor.add(wing);
    }
  } else if (av.backGear === 'flame_halo' || av.backGear === 'arcane_orbit') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.45 * h, 0.045, 8, 22), accentMat);
    halo.position.y = 0.24 * h;
    backAnchor.add(halo);
  } else if (av.backGear === 'back_scabbard') {
    const scab = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.96 * h, 8), trimMat);
    scab.rotation.z = 0.52;
    backAnchor.add(scab);
  }
  bodyGroup.add(backAnchor);

  const shieldSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.18 * h, 18, 14),
    new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.22,
      wireframe: true,
      depthWrite: false,
    })
  );
  const shieldShell = new THREE.Mesh(
    new THREE.SphereGeometry(1.15 * h, 18, 14),
    new THREE.MeshPhysicalMaterial({
      color: '#38BDF8',
      emissive: '#0284C7',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.16,
      roughness: 0.08,
      clearcoat: 0.9,
      depthWrite: false,
    })
  );
  shieldSphere.add(shieldShell);
  shieldSphere.position.y = 1.0 * h;
  shieldSphere.visible = false;
  tiltGroup.add(shieldSphere);

  const sig = `${av.weaponId}|${weaponLevel}|${av.headStyle}|${av.armorStyle}|${av.backGear}|${av.primaryColor}|${av.secondaryColor}|${av.accentColor}|${av.skinTone}|${av.heightScale}|${av.shoulderScale}|${torsoMul}|${weapMul}|${av.hairColor || ''}|${av.capeColor || ''}|${av.build}|${av.eyeGlow}|${av.helmetColor}|${av.materialFinish || 'matte'}|${isCompanion ? 'c' : 'p'}`;
  return {
    signature: sig,
    root,
    squashGroup,
    tiltGroup,
    bodyGroup,
    leftLeg: leftLegBuilt.leg,
    rightLeg: rightLegBuilt.leg,
    leftKnee: leftLegBuilt.kneeGrp,
    rightKnee: rightLegBuilt.kneeGrp,
    leftArm: leftArmBuilt.arm,
    rightArm: rightArmBuilt.arm,
    leftElbow: leftArmBuilt.elbowGrp,
    rightElbow: rightArmBuilt.elbowGrp,
    backAnchor,
    weaponGroup,
    offhandGroup,
    shadowDisc,
    auraRing,
    shieldSphere,
    bodyMat,
    trimMat,
  };
}

export class WebGLAvatarShowcase {
  public readonly isSoftwareGl: boolean;
  public readonly webglVersion: 1 | 2;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private fxaaPass: ShaderPass | null = null;
  private envTexture: THREE.Texture | null = null;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private pedestalMesh: THREE.Mesh;
  private pedestalMat: THREE.MeshStandardMaterial;
  private pedestalRing: THREE.Mesh;
  private pedestalRingMat: THREE.MeshBasicMaterial;
  private slashMesh: THREE.Mesh;
  private slashMat: THREE.MeshBasicMaterial;
  private powerRing: THREE.Mesh;
  private powerRingMat: THREE.MeshBasicMaterial;
  private auraInstanced: THREE.InstancedMesh;
  private auraMoteGeo = new THREE.OctahedronGeometry(0.05, 0);
  private auraMoteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });

  private sharedShadowGeo = new THREE.PlaneGeometry(2.1, 2.1);
  private sharedShadowTex: THREE.CanvasTexture;
  private rig: FighterVisualRig | null = null;

  private activeQuality: GraphicsQuality;
  private isLowEndDevice = false;
  private currentWidth = 360;
  private currentHeight = 320;
  private disposed = false;
  private contextLost = false;
  private onContextLostCb?: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    initialQuality: GraphicsQuality,
    onContextLost?: () => void
  ) {
    const cap = detectWebGLCapability();
    this.isSoftwareGl = cap.isSoftwareGl;
    this.isLowEndDevice = cap.isLowEndDevice;
    this.webglVersion = cap.version === 1 ? 1 : 2;
    this.activeQuality = initialQuality;
    this.onContextLostCb = onContextLost;

    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);

    const opts: THREE.WebGLRendererParameters = {
      canvas,
      antialias: !this.isSoftwareGl && !this.isLowEndDevice,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    };

    this.renderer =
      this.webglVersion === 1
        ? (new THREE.WebGL1Renderer(opts) as unknown as THREE.WebGLRenderer)
        : new THREE.WebGLRenderer(opts);

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0E1629');

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.25, 60);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight('#93C5FD', '#182032', 1.15);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFE7BD', 2.45);
    this.keyLight.position.set(3.5, 6.2, 4.5);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 20;
    this.keyLight.shadow.camera.left = -2.8;
    this.keyLight.shadow.camera.right = 2.8;
    this.keyLight.shadow.camera.top = 2.8;
    this.keyLight.shadow.camera.bottom = -2.8;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.02;
    this.keyLight.shadow.radius = 2.8;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#38BDF8', 1.25);
    this.rimLight.position.set(-3.2, 3.6, -4.0);
    this.scene.add(this.rimLight);

    this.sharedShadowTex = createContactShadowTexture();

    this.pedestalMat = new THREE.MeshPhysicalMaterial({
      color: '#17233B',
      roughness: 0.28,
      metalness: 0.68,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.25,
    });
    this.pedestalMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.82, 0.28, 36), this.pedestalMat);
    this.pedestalMesh.position.y = -0.14;
    this.pedestalMesh.receiveShadow = true;
    this.scene.add(this.pedestalMesh);

    this.pedestalRingMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    this.pedestalRing = new THREE.Mesh(new THREE.RingGeometry(1.52, 1.62, 40), this.pedestalRingMat);
    this.pedestalRing.rotation.x = -Math.PI / 2;
    this.pedestalRing.position.y = 0.01;
    this.scene.add(this.pedestalRing);

    this.slashMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.slashMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.85, 28, 1, -Math.PI * 0.45, Math.PI * 0.9),
      this.slashMat
    );
    this.slashMesh.rotation.x = -Math.PI / 2;
    this.slashMesh.visible = false;
    this.scene.add(this.slashMesh);

    this.powerRingMat = new THREE.MeshBasicMaterial({
      color: '#E6B85C',
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.powerRing = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 32), this.powerRingMat);
    this.powerRing.rotation.x = -Math.PI / 2;
    this.powerRing.position.y = 0.03;
    this.powerRing.visible = false;
    this.scene.add(this.powerRing);

    this.auraInstanced = new THREE.InstancedMesh(this.auraMoteGeo, this.auraMoteMat, 20);
    this.auraInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.auraInstanced.count = 0;
    this.scene.add(this.auraInstanced);

    this.applyQualitySettings(initialQuality);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLostCb?.();
  };

  public setQuality(quality: GraphicsQuality) {
    if (this.activeQuality === quality) return;
    this.activeQuality = quality;
    this.applyQualitySettings(quality);
  }

  private applyQualitySettings(quality: GraphicsQuality) {
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const dpr = this.isSoftwareGl
      ? 1
      : quality === 'eco'
        ? 0.82
        : quality === 'balanced'
          ? this.isLowEndDevice
            ? 0.92
            : Math.min(rawDpr, 1.2)
          : quality === 'high'
            ? Math.min(rawDpr, this.isLowEndDevice ? 1.15 : 1.5)
            : quality === 'ultra'
              ? Math.min(rawDpr, 1.75)
              : Math.min(rawDpr, 2);
    this.renderer.setPixelRatio(dpr);

    const shadowsOn = !this.isSoftwareGl && quality !== 'eco';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.keyLight.castShadow = shadowsOn;

    const shadowDim =
      quality === 'impossible' || quality === 'mythic'
        ? 2048
        : quality === 'ultra' || (quality === 'high' && !this.isLowEndDevice)
          ? 1024
          : 512;
    if (this.keyLight.shadow.mapSize.width !== shadowDim) {
      this.keyLight.shadow.mapSize.set(shadowDim, shadowDim);
      if (this.keyLight.shadow.map) {
        this.keyLight.shadow.map.dispose();
        this.keyLight.shadow.map = null;
      }
    }

    if (quality === 'impossible') {
      this.scene.background = new THREE.Color('#13112A');
      this.renderer.toneMappingExposure = 1.16;
      this.keyLight.intensity = 2.65;
      this.rimLight.intensity = 1.55;
      this.pedestalMat.roughness = 0.22;
    } else if (quality === 'mythic' || quality === 'ultra') {
      this.scene.background = new THREE.Color('#0E162B');
      this.renderer.toneMappingExposure = 1.1;
      this.keyLight.intensity = 2.45;
      this.rimLight.intensity = 1.3;
      this.pedestalMat.roughness = 0.28;
    } else if (quality === 'eco') {
      this.scene.background = new THREE.Color('#0B101D');
      this.renderer.toneMappingExposure = 0.98;
      this.keyLight.intensity = 2.0;
      this.rimLight.intensity = 0.6;
      this.pedestalMat.roughness = 0.58;
    } else {
      this.scene.background = new THREE.Color('#0C1426');
      this.renderer.toneMappingExposure = 1.04;
      this.keyLight.intensity = 2.25;
      this.rimLight.intensity = 1.0;
      this.pedestalMat.roughness = 0.38;
    }

    this.setupComposer(quality);
    if (this.currentWidth > 0 && this.currentHeight > 0) {
      this.renderer.setSize(this.currentWidth, this.currentHeight, false);
      this.composer?.setSize(this.currentWidth, this.currentHeight);
    }
  }

  private setupComposer(quality: GraphicsQuality) {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.bloomPass = null;
      this.fxaaPass = null;
    }
    const useComposer =
      !this.isSoftwareGl &&
      ((!this.isLowEndDevice && quality === 'high') ||
        quality === 'ultra' ||
        quality === 'mythic' ||
        quality === 'impossible');
    if (!useComposer) return;

    const composer = new EffectComposer(this.renderer);
    composer.addPass(new RenderPass(this.scene, this.camera));

    const bloomStrength =
      quality === 'impossible' ? 0.52 : quality === 'mythic' ? 0.42 : quality === 'ultra' ? 0.3 : 0.16;
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(16, Math.floor(this.currentWidth / 2)), Math.max(16, Math.floor(this.currentHeight / 2))),
      bloomStrength,
      0.45,
      0.8
    );
    composer.addPass(bloomPass);
    this.bloomPass = bloomPass;

    if (quality === 'impossible') {
      const vig = new ShaderPass(VignetteShader);
      vig.uniforms['offset'].value = 0.94;
      vig.uniforms['darkness'].value = 0.38;
      composer.addPass(vig);
    }

    const fxaa = new ShaderPass(FXAAShader);
    const pr = this.renderer.getPixelRatio();
    fxaa.material.uniforms['resolution'].value.set(
      1 / Math.max(1, this.currentWidth * pr),
      1 / Math.max(1, this.currentHeight * pr)
    );
    composer.addPass(fxaa);
    this.fxaaPass = fxaa;

    this.composer = composer;
  }

  public setSize(width: number, height: number) {
    const w = Math.max(160, Math.floor(width));
    const h = Math.max(120, Math.floor(height));
    if (w === this.currentWidth && h === this.currentHeight) return;
    this.currentWidth = w;
    this.currentHeight = h;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);

    if (this.composer) {
      this.composer.setSize(w, h);
      const pr = this.renderer.getPixelRatio();
      if (this.fxaaPass) {
        this.fxaaPass.material.uniforms['resolution'].value.set(1 / (w * pr), 1 / (h * pr));
      }
      if (this.bloomPass) {
        this.bloomPass.resolution.set(Math.max(16, Math.floor(w / 2)), Math.max(16, Math.floor(h / 2)));
      }
    }
  }

  public render(
    avatar: AvatarConfig,
    orbitYaw: number,
    time: number,
    previewAction: 'idle' | 'attack' | 'power',
    weaponLevel = 1
  ) {
    if (this.disposed || this.contextLost) return;

    const sig = `${avatar.weaponId}|${weaponLevel}|${avatar.headStyle}|${avatar.armorStyle}|${avatar.backGear}|${avatar.primaryColor}|${avatar.secondaryColor}|${avatar.accentColor}|${avatar.skinTone}|${avatar.heightScale}|${avatar.shoulderScale}|${avatar.torsoScale || 1}|${avatar.weaponScale || 1}|${avatar.hairColor || ''}|${avatar.capeColor || ''}|${avatar.build}|${avatar.eyeGlow}|${avatar.helmetColor}|${avatar.materialFinish || 'matte'}|p`;
    if (!this.rig || this.rig.signature !== sig) {
      if (this.rig) {
        this.scene.remove(this.rig.root);
        this.disposeTree(this.rig.root);
      }
      this.rig = buildUnifiedFighterRig(avatar, this.sharedShadowGeo, this.sharedShadowTex, weaponLevel, false);
      this.scene.add(this.rig.root);
    }

    const rig = this.rig;
    const h = avatar.heightScale;

    this.camera.position.set(Math.sin(orbitYaw) * 4.85, 1.95 * h, Math.cos(orbitYaw) * 4.85);
    this.camera.lookAt(0, 1.18 * h, 0);

    this.rimLight.color.set(avatar.accentColor || '#38BDF8');
    this.pedestalRingMat.color.set(avatar.accentColor || '#38BDF8');
    this.pedestalRingMat.opacity = this.activeQuality === 'eco' ? 0.38 : this.activeQuality === 'impossible' ? 0.92 : 0.68;

    const animTime = previewAction === 'attack' ? (time * 1.4) % 0.34 : time;
    rig.bodyGroup.position.y = Math.sin(time * 2.5) * 0.025;
    rig.auraRing.rotation.z = time * 0.85;
    rig.backAnchor.rotation.x = Math.sin(time * 4) * 0.07;

    if (previewAction === 'attack') {
      const swing = Math.sin(Math.min(1, animTime * 6.5) * Math.PI);
      rig.rightArm.rotation.x = -1.45 * swing;
      rig.rightArm.rotation.y = -0.8 * swing;
      rig.rightElbow.rotation.x = -0.35 - swing * 0.4;
      rig.leftArm.rotation.x = 0.4 * swing;
      rig.leftElbow.rotation.x = -0.35;
      rig.tiltGroup.rotation.x = 0.1;

      const alpha = Math.max(0, 0.75 - animTime * 2.1);
      this.slashMesh.visible = alpha > 0.05;
      this.slashMesh.position.y = 1.18 * h;
      this.slashMesh.rotation.z = Math.sin(animTime * 12) * 0.2;
      this.slashMat.color.set(avatar.slashColor || (WEAPONS[avatar.weaponId] || WEAPONS.vanguard_sword).energyColor);
      this.slashMat.opacity = alpha;
      this.powerRing.visible = false;
      rig.shieldSphere.visible = false;
    } else if (previewAction === 'power') {
      rig.rightArm.rotation.x = -2.2;
      rig.leftArm.rotation.x = -2.2;
      rig.rightArm.rotation.y = 0;
      rig.rightElbow.rotation.x = -0.25;
      rig.leftElbow.rotation.x = -0.25;
      rig.tiltGroup.rotation.x = 0;

      this.slashMesh.visible = false;
      const ringR = 0.65 + ((time * 2.1) % 1.65);
      this.powerRing.visible = true;
      this.powerRing.scale.setScalar(ringR);
      this.powerRingMat.color.set(avatar.accentColor || '#E6B85C');
      this.powerRingMat.opacity = Math.max(0.08, 0.9 - ringR / 2.4);
      rig.shieldSphere.visible = avatar.powerId === 'crystal_aegis' || avatar.powerId === 'iron_fortress';
      if (rig.shieldSphere.visible) rig.shieldSphere.rotation.y = time * 1.4;
    } else {
      const stance = (avatar.idleStance || 'warrior') as string;
      const stanceBias =
        stance === 'warrior' || stance === 'aggressive'
          ? -0.34
          : stance === 'mage' || stance === 'relaxed'
            ? 0.06
            : -0.22;
      const elbowBias =
        stance === 'warrior' || stance === 'aggressive'
          ? -0.48
          : stance === 'mage' || stance === 'relaxed'
            ? -0.16
            : -0.36;
      rig.rightArm.rotation.x = stanceBias + Math.sin(time * 1.8) * 0.08;
      rig.leftArm.rotation.x = stanceBias * 0.8 - Math.sin(time * 1.8) * 0.08;
      rig.rightArm.rotation.y = 0;
      rig.rightElbow.rotation.x = elbowBias;
      rig.leftElbow.rotation.x = elbowBias;
      rig.tiltGroup.rotation.x = 0;
      this.slashMesh.visible = false;
      this.powerRing.visible = false;
      rig.shieldSphere.visible = false;
    }

    // Orbiting Aura Motes on High+ when Aura enabled
    if (
      avatar.auraStyle !== 'none' &&
      (this.activeQuality === 'high' ||
        this.activeQuality === 'ultra' ||
        this.activeQuality === 'mythic' ||
        this.activeQuality === 'impossible')
    ) {
      const moteCount =
        this.activeQuality === 'impossible'
          ? 20
          : this.activeQuality === 'mythic'
            ? 14
            : this.activeQuality === 'ultra'
              ? 10
              : 6;
      const auraCol =
        avatar.auraStyle === 'ember_sparks'
          ? '#F97316'
          : avatar.auraStyle === 'frost_mist'
            ? '#38BDF8'
            : avatar.auraStyle === 'royal_gold'
              ? '#F59E0B'
              : '#A855F7';
      this.auraMoteMat.color.set(auraCol);
      this.auraInstanced.count = moteCount;
      for (let i = 0; i < moteCount; i++) {
        const ang = time * 1.65 + (i / moteCount) * Math.PI * 2;
        const py = (((time * 0.65 + i * 0.27) % 1.9) + 0.14) * h;
        const rad = 0.85 + Math.sin(time * 2.1 + i) * 0.24;
        _dummy.position.set(Math.cos(ang) * rad, py, Math.sin(ang) * rad);
        _dummy.rotation.set(time * 2, ang, 0);
        _dummy.scale.setScalar(this.activeQuality === 'impossible' ? 1.25 : 0.9);
        _dummy.updateMatrix();
        this.auraInstanced.setMatrixAt(i, _dummy.matrix);
      }
      this.auraInstanced.instanceMatrix.needsUpdate = true;
    } else {
      this.auraInstanced.count = 0;
    }

    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private disposeTree(obj: THREE.Object3D) {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    if (this.rig) {
      this.disposeTree(this.rig.root);
      this.rig = null;
    }
    this.pedestalMesh.geometry.dispose();
    this.pedestalMat.dispose();
    this.pedestalRing.geometry.dispose();
    this.pedestalRingMat.dispose();
    this.slashMesh.geometry.dispose();
    this.slashMat.dispose();
    this.powerRing.geometry.dispose();
    this.powerRingMat.dispose();
    this.auraMoteGeo.dispose();
    this.auraMoteMat.dispose();
    this.sharedShadowGeo.dispose();
    this.sharedShadowTex.dispose();
    this.envTexture?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
  }
}
