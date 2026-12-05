import type {
  ArenaDef,
  GraphicsQuality,
  MonsterArchetype,
  OverworldNodeDef,
  SceneryPropDef,
  TerrainZoneDef,
  WorldChestDef,
  WorldFastTravelDef,
  WorldNpcDef,
} from '../types/game';
import {
  ATLAS_BRIDGES,
  ATLAS_CITIES,
  WORLD_ATLAS_RADIUS,
  getAtlasChunkTerrainZones,
  isOnAtlasRoad,
  sampleAtlasPoint,
} from '../data/etheriaWorldAtlas';
import { generateAtlasCityArchitecture, generateAtlasCityFloorZones } from '../data/cityArchitecture';
import { generateCityNpcs } from '../data/worldPopulation';

export const CHUNK_SIZE = 240;
export const OVERWORLD_STREAM_RADIUS_M = WORLD_ATLAS_RADIUS;

export interface StreamedChunk {
  key: string;
  cx: number;
  cz: number;
  biomeId: string;
  biomeName: string;
  biomeColor: string;
  skyTint: string;
  monsterPool: MonsterArchetype[];
  props: SceneryPropDef[];
  terrainZones: TerrainZoneDef[];
  nodes: OverworldNodeDef[];
  chests: WorldChestDef[];
  waystones: WorldFastTravelDef[];
  npcs: WorldNpcDef[];
  patrolSpots: Array<{ archetype: MonsterArchetype; x: number; z: number }>;
}

export interface StreamUpdateResult {
  changed: boolean;
  currentChunkKey: string;
  currentChunkCoord: { cx: number; cz: number };
  currentBiomeName: string;
  currentBiomeColor: string;
  activeChunksCount: number;
  streamRadiusChunks: number;
  newlyEnteredKeys: string[];
  activeProps: SceneryPropDef[];
  activeTerrainZones: TerrainZoneDef[];
  activeNodes: OverworldNodeDef[];
  activeChests: WorldChestDef[];
  activeWaystones: WorldFastTravelDef[];
  activeNpcs: WorldNpcDef[];
  pendingPatrols: Array<{ chunkKey: string; archetype: MonsterArchetype; x: number; z: number }>;
}

// Deterministic coordinate hash (zero runtime randomness; always produces identical placement)
function detCoord(cx: number, cz: number, salt: number): number {
  let h = Math.imul(cx + 4096, 374761393) ^ Math.imul(cz + 4096, 668265263) ^ Math.imul(salt, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function getChunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

export function worldToChunkCoord(x: number, z: number): { cx: number; cz: number } {
  return {
    cx: Math.round(x / CHUNK_SIZE),
    cz: Math.round(z / CHUNK_SIZE),
  };
}

export interface BiomeSpec {
  id: string;
  name: string;
  color: string;
  skyTint: string;
  props: SceneryPropDef['kind'][];
  monsters: MonsterArchetype[];
}

export function classifyChunkBiome(cx: number, cz: number): BiomeSpec {
  const sample = sampleAtlasPoint(cx * CHUNK_SIZE, cz * CHUNK_SIZE);
  return {
    id: sample.biomeId,
    name: sample.biomeNameAr,
    color: sample.biomeColor,
    skyTint: sample.skyTint,
    props: sample.props,
    monsters: sample.monsters,
  };
}

function isInsideAnyAtlasCity(x: number, z: number): boolean {
  for (const c of ATLAS_CITIES) {
    if (Math.hypot(x - c.x, z - c.z) <= c.safeRadius + 6) return true;
  }
  return false;
}

function createAtlasChunk(cx: number, cz: number, baseArena: ArenaDef): StreamedChunk {
  const key = getChunkKey(cx, cz);
  const centerX = cx * CHUNK_SIZE;
  const centerZ = cz * CHUNK_SIZE;
  const centerSample = sampleAtlasPoint(centerX, centerZ);
  const isCenterChunk = cx === 0 && cz === 0;
  const distCenter = Math.hypot(centerX, centerZ);

  const props: SceneryPropDef[] = [];
  const terrainZones = getAtlasChunkTerrainZones(cx, cz, CHUNK_SIZE);
  const nodes: OverworldNodeDef[] = [];
  const chests: WorldChestDef[] = [];
  const waystones: WorldFastTravelDef[] = [];
  const npcs: WorldNpcDef[] = [];
  const patrolSpots: Array<{ archetype: MonsterArchetype; x: number; z: number }> = [];

  // Handcrafted starter village & landmark props
  if (isCenterChunk) {
    for (const p of baseArena.sceneryProps || []) {
      if (Math.abs(p.x) <= CHUNK_SIZE * 0.65 && Math.abs(p.z) <= CHUNK_SIZE * 0.65) {
        props.push(p);
      }
    }
    for (const hn of baseArena.worldNpcs || []) {
      npcs.push(hn);
    }
    // Stage 2+3: Haven Sanctuary's stone plaza, rampart walls, gatehouse towers, keeps, bazaars & outer citizens
    const havenCity = ATLAS_CITIES.find((c) => c.id === 'haven_sanctuary');
    if (havenCity) {
      for (const fz of generateAtlasCityFloorZones(havenCity)) {
        terrainZones.push(fz);
      }
      for (const ap of generateAtlasCityArchitecture(havenCity)) {
        props.push(ap);
      }
      for (const dn of generateCityNpcs(havenCity)) {
        npcs.push(dn);
      }
    }
    // Novice Starter Camps just outside Haven Sanctuary walls (Lv.1-Lv.4 safe training ring)
    const noviceCandidates: Array<{ archetype: MonsterArchetype; x: number; z: number }> = [
      { archetype: 'ash_stalker', x: 0, z: -98 },
      { archetype: 'ember_imp', x: -92, z: -48 },
      { archetype: 'venom_crawler', x: 94, z: -46 },
      { archetype: 'ash_stalker', x: -64, z: 92 },
      { archetype: 'ash_stalker', x: 24, z: 108 },
      { archetype: 'ember_imp', x: -24, z: 128 },
      { archetype: 'venom_crawler', x: 46, z: 168 },
    ];
    for (const nc of noviceCandidates) {
      const samplePt = sampleAtlasPoint(nc.x, nc.z);
      if (samplePt.isLand && !isInsideAnyAtlasCity(nc.x, nc.z) && (!samplePt.riverHit || samplePt.bridgeHit)) {
        patrolSpots.push(nc);
      }
    }
  } else {
    for (const p of baseArena.sceneryProps || []) {
      const pc = worldToChunkCoord(p.x, p.z);
      if (pc.cx === cx && pc.cz === cz) props.push(p);
    }

    // 1. Canonical Stone Bridges crossing Rivers along Highways
    for (const br of ATLAS_BRIDGES) {
      const bc = worldToChunkCoord(br.x, br.z);
      if (bc.cx === cx && bc.cz === cz && !props.some((p) => p.id === br.id)) {
        props.push({
          id: br.id,
          kind: 'stone_bridge',
          x: br.x,
          z: br.z,
          scale: Math.max(1.2, Math.min(2.2, br.length / 24)),
          rotY: br.rotY,
          color: '#94A3B8',
          accentColor: '#E6B85C',
        });
      }
    }

    // 2. Stage 2+3 Multi-District City Architecture, Stone Plazas & Living Population for ALL 100 Atlas Cities
    for (const city of ATLAS_CITIES) {
      if (city.id === 'haven_sanctuary') continue;
      if (Math.hypot(city.x - centerX, city.z - centerZ) > city.safeRadius + CHUNK_SIZE * 0.85) continue;

      const archProps = generateAtlasCityArchitecture(city);
      for (const ap of archProps) {
        const pc = worldToChunkCoord(ap.x, ap.z);
        if (pc.cx === cx && pc.cz === cz) {
          props.push(ap);
        }
      }
      for (const fz of generateAtlasCityFloorZones(city)) {
        const fc = worldToChunkCoord(fz.x, fz.z);
        if (fc.cx === cx && fc.cz === cz) {
          terrainZones.push(fz);
        }
      }
      for (const dn of generateCityNpcs(city)) {
        const nc = worldToChunkCoord(dn.x, dn.z);
        if (nc.cx === cx && nc.cz === cz) {
          npcs.push(dn);
        }
      }

      const cc = worldToChunkCoord(city.x, city.z);
      if (cc.cx === cx && cc.cz === cz) {
        for (let k = 0; k < 4; k++) {
          const ang = (k / 4) * Math.PI * 2 + Math.PI / 4;
          const rOff = city.safeRadius * 0.52;
          props.push({
            id: `atlas_city_torch_${city.id}_${k}`,
            kind: 'torch_stand',
            x: Math.round(city.x + Math.cos(ang) * rOff),
            z: Math.round(city.z + Math.sin(ang) * rOff),
            scale: 1.15,
            color: city.accentColor,
            accentColor: city.accentColor,
            cityId: city.id,
          });
        }
        if (city.tier === 'capital' || city.isPort) {
          waystones.push({
            id: `ws_${city.id}`,
            name: city.nameAr,
            x: Math.round(city.x + 12),
            z: Math.round(city.z + 12),
            regionId: city.regionId,
            color: city.accentColor,
          });
        }
      }
    }

    // 3. Deterministic Atlas Scenery (Trees inside 5 Forests, Volcanic Spires, Shore Rocks — never in deep ocean/roads/cities)
    if (centerSample.isLand || centerSample.isShallowShore) {
      const propCount = centerSample.forestHit
        ? 11
        : centerSample.volcanoHit || centerSample.terrainKind === 'mountain'
          ? 8
          : centerSample.isLand
            ? 6
            : 3;

      for (let i = 0; i < propCount; i++) {
        const rx = (detCoord(cx, cz, 100 + i * 3) - 0.5) * (CHUNK_SIZE - 26);
        const rz = (detCoord(cx, cz, 101 + i * 3) - 0.5) * (CHUNK_SIZE - 26);
        const px = Math.round(centerX + rx);
        const pz = Math.round(centerZ + rz);
        if (Math.hypot(px, pz) < 86 || Math.hypot(px, pz) > OVERWORLD_STREAM_RADIUS_M - 40) continue;
        if (isInsideAnyAtlasCity(px, pz) || isOnAtlasRoad(px, pz, 11)) continue;

        const ptSample = sampleAtlasPoint(px, pz);
        if (!ptSample.isLand && !ptSample.isShallowShore) continue;
        if (ptSample.riverHit && !ptSample.bridgeHit) continue;

        const kindIdx = Math.floor(detCoord(cx, cz, 102 + i * 3) * ptSample.props.length);
        const kind = ptSample.props[kindIdx];
        props.push({
          id: `chk_${key}_p_${i}`,
          kind,
          x: px,
          z: pz,
          scale: 0.95 + detCoord(cx, cz, 200 + i) * 0.65,
          rotY: detCoord(cx, cz, 300 + i) * Math.PI * 2,
          color: ptSample.biomeColor,
          accentColor: ptSample.biomeColor,
        });
      }
    }

    // 4. Deterministic Resource Nodes on Dry Land outside Safe Cities & Roads
    if (centerSample.isLand) {
      const nodeCount = centerSample.forestHit || centerSample.volcanoHit ? 2 : 1;
      for (let i = 0; i < nodeCount; i++) {
        const rx = (detCoord(cx, cz, 420 + i * 5) - 0.5) * (CHUNK_SIZE - 45);
        const rz = (detCoord(cx, cz, 421 + i * 5) - 0.5) * (CHUNK_SIZE - 45);
        const nx = Math.round(centerX + rx);
        const nz = Math.round(centerZ + rz);
        if (Math.hypot(nx, nz) < 88 || Math.hypot(nx, nz) > OVERWORLD_STREAM_RADIUS_M - 40) continue;
        if (isInsideAnyAtlasCity(nx, nz)) continue;

        const ptSample = sampleAtlasPoint(nx, nz);
        if (!ptSample.isLand || (ptSample.riverHit && !ptSample.bridgeHit)) continue;

        const nKind = ptSample.nodeKinds[Math.floor(detCoord(cx, cz, 422 + i * 5) * ptSample.nodeKinds.length)];
        nodes.push({
          id: `chk_${key}_node_${i}`,
          kind: nKind,
          label:
            nKind === 'herb'
              ? 'عشبة برية نادرة'
              : nKind === 'ore'
                ? 'خام معدني نادر'
                : 'بلورة أثير متدفقة',
          x: nx,
          z: nz,
          regionId: ptSample.biomeId,
          color: nKind === 'herb' ? '#10B981' : nKind === 'ore' ? '#F59E0B' : '#38BDF8',
        });
      }
    }

    // 5. Balanced Fixed Treasure Caches on Wild/Outer Land Chunks (exploit-safe spawn rate)
    if (centerSample.isLand && !centerSample.isCivilized && detCoord(cx, cz, 701) > 0.78 && distCenter < OVERWORLD_STREAM_RADIUS_M - 60) {
      const tx = Math.round(centerX + (detCoord(cx, cz, 702) - 0.5) * 90);
      const tz = Math.round(centerZ + (detCoord(cx, cz, 703) - 0.5) * 90);
      const tSample = sampleAtlasPoint(tx, tz);
      if (tSample.isLand && !isInsideAnyAtlasCity(tx, tz)) {
        const isMythic = distCenter > 2600 || detCoord(cx, cz, 704) > 0.8;
        chests.push({
          id: `chk_${key}_chest`,
          x: tx,
          z: tz,
          tier: isMythic ? 'mythic' : 'standard',
          regionId: tSample.biomeId,
          gold: isMythic ? 240 : 120,
          gems: isMythic ? 6 : 2,
          xp: isMythic ? 160 : 80,
        });
      }
    }

    // 6. Monster Patrol Spots on Land Chunks outside Safe Cities
    if (centerSample.isLand && centerSample.monsters.length > 0) {
      const mCount = !centerSample.isCivilized && distCenter > 2200 ? 3 : 2;
      for (let i = 0; i < mCount; i++) {
        const mx = Math.round(centerX + (detCoord(cx, cz, 800 + i * 4) - 0.5) * (CHUNK_SIZE - 55));
        const mz = Math.round(centerZ + (detCoord(cx, cz, 801 + i * 4) - 0.5) * (CHUNK_SIZE - 55));
        if (Math.hypot(mx, mz) < 90 || Math.hypot(mx, mz) > OVERWORLD_STREAM_RADIUS_M - 40) continue;
        if (isInsideAnyAtlasCity(mx, mz)) continue;
        const mSample = sampleAtlasPoint(mx, mz);
        if (!mSample.isLand || mSample.monsters.length === 0) continue;
        const mPoolIdx = Math.floor(detCoord(cx, cz, 802 + i * 4) * mSample.monsters.length);
        patrolSpots.push({
          archetype: mSample.monsters[mPoolIdx],
          x: mx,
          z: mz,
        });
      }
    }
  }

  // Merge handcrafted nodes, chests & waystones located inside this chunk
  for (const hn of baseArena.worldNodes || []) {
    const nc = worldToChunkCoord(hn.x, hn.z);
    if (nc.cx === cx && nc.cz === cz && !nodes.some((n) => n.id === hn.id)) {
      nodes.push(hn);
    }
  }
  for (const hc of baseArena.worldChests || []) {
    const cc = worldToChunkCoord(hc.x, hc.z);
    if (cc.cx === cx && cc.cz === cz && !chests.some((c) => c.id === hc.id)) {
      chests.push(hc);
    }
  }
  for (const ws of baseArena.worldWaystones || []) {
    const wc = worldToChunkCoord(ws.x, ws.z);
    if (wc.cx === cx && wc.cz === cz && !waystones.some((w) => w.id === ws.id)) {
      waystones.push(ws);
    }
  }

  return {
    key,
    cx,
    cz,
    biomeId: centerSample.biomeId,
    biomeName: centerSample.biomeNameAr,
    biomeColor: centerSample.biomeColor,
    skyTint: centerSample.skyTint,
    monsterPool: centerSample.monsters,
    props,
    terrainZones,
    nodes,
    chests,
    waystones,
    npcs,
    patrolSpots,
  };
}

export class ChunkWorldStreamer {
  private baseArena: ArenaDef;
  private activeChunks = new Map<string, StreamedChunk>();
  private visitedKeys = new Set<string>(['0,0']);
  private spawnedChunkMonsters = new Set<string>();
  private lastCenterKey = '';
  private lastQuality: GraphicsQuality = 'balanced';

  constructor(baseArena: ArenaDef, initialExploredChunks: string[] = ['0,0']) {
    this.baseArena = baseArena;
    for (const k of initialExploredChunks) {
      this.visitedKeys.add(k);
    }
  }

  public getExploredCount(): number {
    return this.visitedKeys.size;
  }

  public isChunkLoaded(x: number, z: number): boolean {
    const { cx, cz } = worldToChunkCoord(x, z);
    return this.activeChunks.has(getChunkKey(cx, cz));
  }

  public update(playerX: number, playerZ: number, quality: GraphicsQuality, canChartChunk = true): StreamUpdateResult {
    const coord = worldToChunkCoord(playerX, playerZ);
    const centerKey = getChunkKey(coord.cx, coord.cz);
    const streamRadius = quality === 'eco' || quality === 'balanced' ? 1 : quality === 'impossible' ? 3 : 2;

    const changed = centerKey !== this.lastCenterKey || quality !== this.lastQuality || this.activeChunks.size === 0;
    const newlyEnteredKeys: string[] = [];

    if (changed) {
      this.lastCenterKey = centerKey;
      this.lastQuality = quality;

      const wanted = new Set<string>();
      for (let dx = -streamRadius; dx <= streamRadius; dx++) {
        for (let dz = -streamRadius; dz <= streamRadius; dz++) {
          const ncx = coord.cx + dx;
          const ncz = coord.cz + dz;
          const dist = Math.hypot(ncx * CHUNK_SIZE, ncz * CHUNK_SIZE);
          if (dist > OVERWORLD_STREAM_RADIUS_M + CHUNK_SIZE) continue;
          const k = getChunkKey(ncx, ncz);
          wanted.add(k);
          if (!this.activeChunks.has(k)) {
            this.activeChunks.set(k, createAtlasChunk(ncx, ncz, this.baseArena));
          }
        }
      }

      for (const existingKey of Array.from(this.activeChunks.keys())) {
        if (!wanted.has(existingKey)) {
          this.activeChunks.delete(existingKey);
          this.spawnedChunkMonsters.delete(existingKey);
        }
      }
    }

    if ((canChartChunk || centerKey === '0,0') && !this.visitedKeys.has(centerKey)) {
      this.visitedKeys.add(centerKey);
      newlyEnteredKeys.push(centerKey);
    }

    const activeProps: SceneryPropDef[] = [];
    const activeTerrainZones: TerrainZoneDef[] = [];
    const activeNodes: OverworldNodeDef[] = [];
    const activeChests: WorldChestDef[] = [];
    const activeWaystones: WorldFastTravelDef[] = [];
    const activeNpcs: WorldNpcDef[] = [];
    const pendingPatrols: Array<{ chunkKey: string; archetype: MonsterArchetype; x: number; z: number }> = [];

    for (const chunk of this.activeChunks.values()) {
      for (const p of chunk.props) activeProps.push(p);
      for (const tz of chunk.terrainZones) activeTerrainZones.push(tz);
      for (const n of chunk.nodes) activeNodes.push(n);
      for (const c of chunk.chests) activeChests.push(c);
      for (const w of chunk.waystones) activeWaystones.push(w);
      for (const npc of chunk.npcs) activeNpcs.push(npc);
      if (!this.spawnedChunkMonsters.has(chunk.key)) {
        this.spawnedChunkMonsters.add(chunk.key);
        for (const spot of chunk.patrolSpots) {
          pendingPatrols.push({ chunkKey: chunk.key, ...spot });
        }
      }
    }

    const currentChunk = this.activeChunks.get(centerKey) || createAtlasChunk(coord.cx, coord.cz, this.baseArena);

    return {
      changed,
      currentChunkKey: centerKey,
      currentChunkCoord: coord,
      currentBiomeName: currentChunk.biomeName,
      currentBiomeColor: currentChunk.biomeColor,
      activeChunksCount: this.activeChunks.size,
      streamRadiusChunks: streamRadius,
      newlyEnteredKeys,
      activeProps,
      activeTerrainZones,
      activeNodes,
      activeChests,
      activeWaystones,
      activeNpcs,
      pendingPatrols,
    };
  }
}
