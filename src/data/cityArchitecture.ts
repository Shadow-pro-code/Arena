import type { SceneryPropDef, TerrainZoneDef } from '../types/game';
import type { AtlasCityDef, AtlasRealmId } from './etheriaWorldAtlas';

/**
 * Etheria Stage 2+3 — Manhwa-Grade Multi-District City Architecture (Zero Randomness)
 * ----------------------------------------------------------------------------------
 * Upgrades all 100 fixed cities with stone/marble paved ground plazas, twin gatehouse
 * watchtowers framing N/S/E/W boulevards, continuous crenelated curtain walls,
 * multi-building guild & residential quarters, bustling bazaar rows, and harbors.
 */

interface RealmPalette {
  wall: string;
  trim: string;
  roof: string;
  plaza: string;
  innerPlaza: string;
}

const REALM_PALETTES: Record<Exclude<AtlasRealmId, 'wilderness'>, RealmPalette> = {
  empire_etheria: { wall: '#8A92A0', trim: '#E6B85C', roof: '#991B1B', plaza: '#334155', innerPlaza: '#475569' },
  kingdom_solis: { wall: '#CBD5E1', trim: '#38BDF8', roof: '#1E40AF', plaza: '#3B4A62', innerPlaza: '#4B5E7B' },
  kingdom_frostcrown: { wall: '#94A3B8', trim: '#7DD3FC', roof: '#0369A1', plaza: '#37485E', innerPlaza: '#4E6582' },
  kingdom_orient: { wall: '#D6B48C', trim: '#F59E0B', roof: '#C2410C', plaza: '#4A3B31', innerPlaza: '#614B3C' },
  realm_elf: { wall: '#065F46', trim: '#34D399', roof: '#10B981', plaza: '#154233', innerPlaza: '#1C5742' },
  realm_fairy: { wall: '#581C87', trim: '#F472B6', roof: '#EC4899', plaza: '#2F1B4A', innerPlaza: '#44266B' },
};

export function generateAtlasCityFloorZones(city: AtlasCityDef): TerrainZoneDef[] {
  const palette = REALM_PALETTES[city.realmId] || REALM_PALETTES.kingdom_solis;
  const zones: TerrainZoneDef[] = [
    {
      id: `atlas_city_plaza_${city.id}`,
      x: city.x,
      z: city.z,
      radius: Math.max(22, city.safeRadius - 3),
      kind: 'stone_plaza',
      label: city.nameAr,
      color: palette.plaza,
    },
  ];
  if (city.tier === 'capital' || city.tier === 'citadel') {
    zones.push({
      id: `atlas_city_acropolis_${city.id}`,
      x: city.x,
      z: city.z,
      radius: Math.round(city.safeRadius * 0.44),
      kind: 'stone_plaza',
      label: city.nameAr,
      color: palette.innerPlaza,
    });
  }
  return zones;
}

function pushMonumentalFortifications(
  props: SceneryPropDef[],
  city: AtlasCityDef,
  palette: RealmPalette,
  wallRadius: number,
  addCardinalGatehouses = true
) {
  // 8 wide curtain wall segments leaving clean ~15m-wide N/S/E/W cardinal roads open
  const wallAngles = [
    Math.PI * 0.14,
    Math.PI * 0.36,
    Math.PI * 0.64,
    Math.PI * 0.86,
    Math.PI * 1.14,
    Math.PI * 1.36,
    Math.PI * 1.64,
    Math.PI * 1.86,
  ];
  for (let i = 0; i < wallAngles.length; i++) {
    const a = wallAngles[i];
    props.push({
      id: `arch_wall_${city.id}_${i}`,
      kind: 'city_wall_segment',
      x: Math.round(city.x + Math.cos(a) * wallRadius),
      z: Math.round(city.z + Math.sin(a) * wallRadius),
      scale: city.tier === 'capital' ? 1.42 : 1.18,
      rotY: -a + Math.PI / 2,
      color: palette.wall,
      accentColor: palette.trim,
      cityId: city.id,
    });
  }

  // 4 diagonal corner bastion watchtowers
  const cornerAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  for (let i = 0; i < cornerAngles.length; i++) {
    const a = cornerAngles[i];
    props.push({
      id: `arch_tower_${city.id}_${i}`,
      kind: 'watch_tower',
      x: Math.round(city.x + Math.cos(a) * (wallRadius + 2)),
      z: Math.round(city.z + Math.sin(a) * (wallRadius + 2)),
      scale: city.tier === 'capital' ? 1.22 : 1.04,
      rotY: -a,
      color: palette.wall,
      accentColor: palette.trim,
      cityId: city.id,
    });
  }

  // 8 Twin Gatehouse Watchtowers flanking the 4 Cardinal Roads (N, S, E, W) with wide boulevard clearance
  if (addCardinalGatehouses) {
    const gateOffsets = [
      { gx: -13.5, gz: -wallRadius },
      { gx: 13.5, gz: -wallRadius },
      { gx: -13.5, gz: wallRadius },
      { gx: 13.5, gz: wallRadius },
      { gx: -wallRadius, gz: -13.5 },
      { gx: -wallRadius, gz: 13.5 },
      { gx: wallRadius, gz: -13.5 },
      { gx: wallRadius, gz: 13.5 },
    ];
    for (let g = 0; g < gateOffsets.length; g++) {
      const go = gateOffsets[g];
      props.push({
        id: `arch_gate_twr_${city.id}_${g}`,
        kind: 'watch_tower',
        x: Math.round(city.x + go.gx),
        z: Math.round(city.z + go.gz),
        scale: city.tier === 'capital' ? 0.86 : 0.78,
        rotY: 0,
        color: palette.wall,
        accentColor: palette.trim,
        cityId: city.id,
      });
    }
  }
}

export function generateAtlasCityArchitecture(city: AtlasCityDef): SceneryPropDef[] {
  const palette = REALM_PALETTES[city.realmId] || REALM_PALETTES.kingdom_solis;
  const props: SceneryPropDef[] = [];

  // Haven Sanctuary preserves its exact central 5 interactive buildings, spawn (0,0), and 14 core NPC spots;
  // Stage 2+3 adds Monumental Walls, Twin Cardinal Gatehouses, Outer Noble Manors, Bazaar Stalls & Avenue Torches!
  if (city.id === 'haven_sanctuary') {
    pushMonumentalFortifications(props, city, palette, 74, true);
    props.push(
      // Bazaar Rows
      { id: 'haven_market_w', kind: 'market_pavilion', x: -18, z: -2, scale: 1.05, rotY: 0.35, color: '#E2E8F0', accentColor: '#E6B85C', cityId: city.id },
      { id: 'haven_market_e', kind: 'market_pavilion', x: 18, z: -2, scale: 1.05, rotY: -0.35, color: '#E2E8F0', accentColor: '#38BDF8', cityId: city.id },
      { id: 'haven_market_sw', kind: 'market_pavilion', x: -12, z: 32, scale: 1.0, rotY: 0.15, color: '#E2E8F0', accentColor: '#991B1B', cityId: city.id },
      { id: 'haven_market_se', kind: 'market_pavilion', x: 12, z: 32, scale: 1.0, rotY: -0.15, color: '#E2E8F0', accentColor: '#E6B85C', cityId: city.id },
      // Royal North Keep + Outer Garrison & Noble Quarters
      { id: 'haven_north_keep', kind: 'citadel_keep', x: -24, z: -56, scale: 1.15, rotY: 0.2, color: palette.wall, accentColor: palette.trim, cityId: city.id },
      { id: 'haven_east_keep', kind: 'citadel_keep', x: 54, z: 16, scale: 1.02, rotY: -1.4, color: palette.wall, accentColor: '#38BDF8', cityId: city.id },
      { id: 'haven_manor_nw3', kind: 'guild_manor', x: -55, z: -26, scale: 1.12, rotY: 1.1, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: 'haven_manor_ne3', kind: 'guild_manor', x: 55, z: -26, scale: 1.12, rotY: -1.1, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: 'haven_manor_sw3', kind: 'guild_manor', x: -54, z: 28, scale: 1.08, rotY: 2.0, color: palette.wall, accentColor: '#B45309', cityId: city.id },
      // Ceremonial Boulevard Lanterns
      { id: 'haven_torch_n1', kind: 'torch_stand', x: -6, z: -58, scale: 1.2, accentColor: '#E6B85C', cityId: city.id },
      { id: 'haven_torch_n2', kind: 'torch_stand', x: 6, z: -58, scale: 1.2, accentColor: '#E6B85C', cityId: city.id },
      { id: 'haven_torch_s1', kind: 'torch_stand', x: -6, z: 58, scale: 1.2, accentColor: '#38BDF8', cityId: city.id },
      { id: 'haven_torch_s2', kind: 'torch_stand', x: 6, z: 58, scale: 1.2, accentColor: '#38BDF8', cityId: city.id }
    );
    return props;
  }

  // Starter Outer Safe Cities
  if (city.id === 'crystal_harbor') {
    props.push(
      { id: 'arch_ch_dock', kind: 'harbor_dock', x: 32, z: 328, scale: 1.32, rotY: 0.2, color: '#8B5E34', accentColor: '#38BDF8', cityId: city.id },
      { id: 'arch_ch_dock_2', kind: 'harbor_dock', x: 54, z: 334, scale: 1.25, rotY: -0.15, color: '#8B5E34', accentColor: '#38BDF8', cityId: city.id },
      { id: 'arch_ch_manor', kind: 'guild_manor', x: 24, z: 294, scale: 1.18, rotY: 0.6, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: 'arch_ch_market', kind: 'market_pavilion', x: 32, z: 306, scale: 1.1, rotY: 0.4, color: '#E2E8F0', accentColor: '#38BDF8', cityId: city.id },
      { id: 'arch_ch_market_2', kind: 'market_pavilion', x: 52, z: 296, scale: 1.05, rotY: -0.4, color: '#E2E8F0', accentColor: '#E6B85C', cityId: city.id },
      { id: 'arch_ch_tower', kind: 'watch_tower', x: 68, z: 298, scale: 1.18, rotY: -0.5, color: palette.wall, accentColor: palette.trim, cityId: city.id },
      { id: 'arch_ch_tower_w', kind: 'watch_tower', x: 20, z: 318, scale: 1.15, rotY: 0.5, color: palette.wall, accentColor: palette.trim, cityId: city.id }
    );
    return props;
  }
  if (city.id === 'ironforge_bastion') {
    props.push(
      { id: 'arch_if_keep', kind: 'citadel_keep', x: -356, z: 52, scale: 1.2, rotY: 0.6, color: '#57534E', accentColor: '#F97316', cityId: city.id },
      { id: 'arch_if_manor_e', kind: 'guild_manor', x: -316, z: 46, scale: 1.12, rotY: -1.2, color: '#78716C', accentColor: '#EA580C', cityId: city.id },
      { id: 'arch_if_mkt', kind: 'market_pavilion', x: -332, z: 24, scale: 1.05, rotY: 0.2, color: '#D6D3D1', accentColor: '#F97316', cityId: city.id },
      { id: 'arch_if_tower_n', kind: 'watch_tower', x: -318, z: 18, scale: 1.15, rotY: 0, color: '#57534E', accentColor: '#F97316', cityId: city.id },
      { id: 'arch_if_tower_s', kind: 'watch_tower', x: -320, z: 58, scale: 1.15, rotY: 0, color: '#57534E', accentColor: '#F97316', cityId: city.id },
      { id: 'arch_if_wall_w', kind: 'city_wall_segment', x: -355, z: 14, scale: 1.15, rotY: 0.8, color: '#57534E', accentColor: '#F97316', cityId: city.id }
    );
    return props;
  }
  if (city.id === 'frostwatch_citadel') {
    props.push(
      { id: 'arch_fw_keep', kind: 'citadel_keep', x: -264, z: -408, scale: 1.22, rotY: 0.35, color: palette.wall, accentColor: '#7DD3FC', cityId: city.id },
      { id: 'arch_fw_manor', kind: 'guild_manor', x: -226, z: -398, scale: 1.12, rotY: -1.1, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: 'arch_fw_mkt', kind: 'market_pavilion', x: -244, z: -404, scale: 1.05, rotY: 0, color: '#F8FAFC', accentColor: '#7DD3FC', cityId: city.id },
      { id: 'arch_fw_tower_1', kind: 'watch_tower', x: -224, z: -372, scale: 1.18, rotY: -0.4, color: palette.wall, accentColor: '#7DD3FC', cityId: city.id },
      { id: 'arch_fw_tower_2', kind: 'watch_tower', x: -268, z: -372, scale: 1.18, rotY: 0.4, color: palette.wall, accentColor: '#7DD3FC', cityId: city.id },
      { id: 'arch_fw_wall_1', kind: 'city_wall_segment', x: -264, z: -368, scale: 1.15, rotY: 1.1, color: palette.wall, accentColor: '#7DD3FC', cityId: city.id }
    );
    return props;
  }

  // Elf & Fairy Canopy Sanctuaries (Living Tree-Spires + Sacred Bazaar + Starlight Lanterns)
  if (city.realmId === 'realm_elf' || city.realmId === 'realm_fairy') {
    const isCap = city.tier === 'capital';
    const spireCount = isCap ? 8 : city.tier === 'citadel' || city.isPort ? 6 : 4;
    const rad = isCap ? 34 : city.tier === 'citadel' ? 24 : 18;
    props.push({
      id: `arch_plaza_${city.id}`,
      kind: 'fountain',
      x: city.x,
      z: city.z,
      scale: isCap ? 1.55 : 1.12,
      color: palette.wall,
      accentColor: palette.trim,
      cityId: city.id,
    });
    for (let i = 0; i < spireCount; i++) {
      const a = (i / spireCount) * Math.PI * 2 + 0.25;
      props.push({
        id: `arch_spire_${city.id}_${i}`,
        kind: 'elf_canopy_spire',
        x: Math.round(city.x + Math.cos(a) * rad),
        z: Math.round(city.z + Math.sin(a) * rad),
        scale: isCap && i % 2 === 0 ? 1.68 : 1.28,
        rotY: -a,
        color: palette.wall,
        accentColor: palette.trim,
        cityId: city.id,
      });
      if (i % 2 === 0) {
        props.push({
          id: `arch_lantern_${city.id}_${i}`,
          kind: 'torch_stand',
          x: Math.round(city.x + Math.cos(a) * (rad * 0.55)),
          z: Math.round(city.z + Math.sin(a) * (rad * 0.55)),
          scale: 1.15,
          accentColor: palette.trim,
          cityId: city.id,
        });
      }
    }
    props.push(
      { id: `arch_fae_mkt_1_${city.id}`, kind: 'market_pavilion', x: city.x - 11, z: city.z + 8, scale: 1.05, rotY: 0.4, color: '#F8FAFC', accentColor: palette.trim, cityId: city.id },
      { id: `arch_fae_mkt_2_${city.id}`, kind: 'market_pavilion', x: city.x + 11, z: city.z + 8, scale: 1.05, rotY: -0.4, color: '#F8FAFC', accentColor: palette.roof, cityId: city.id }
    );
    if (city.isPort) {
      props.push({
        id: `arch_dock_${city.id}`,
        kind: 'harbor_dock',
        x: city.x,
        z: Math.round(city.z + rad + 12),
        scale: 1.3,
        rotY: 0,
        color: palette.wall,
        accentColor: palette.trim,
        cityId: city.id,
      });
    }
    return props;
  }

  // Grand Human / Imperial / Frostcrown / Orient Multi-District Architecture
  if (city.tier === 'capital') {
    props.push(
      { id: `arch_fnt_${city.id}`, kind: 'fountain', x: city.x, z: city.z, scale: 1.55, color: palette.wall, accentColor: palette.trim, cityId: city.id },
      { id: `arch_keep_${city.id}`, kind: 'citadel_keep', x: city.x, z: city.z - 26, scale: 1.62, rotY: 0, color: palette.wall, accentColor: palette.trim, cityId: city.id },
      // Guild & Noble District Streets
      { id: `arch_manor_w_${city.id}`, kind: 'guild_manor', x: city.x - 24, z: city.z + 4, scale: 1.28, rotY: 1.4, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_e_${city.id}`, kind: 'guild_manor', x: city.x + 24, z: city.z + 4, scale: 1.28, rotY: -1.4, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_sw_${city.id}`, kind: 'guild_manor', x: city.x - 22, z: city.z + 24, scale: 1.18, rotY: 2.1, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_se_${city.id}`, kind: 'guild_manor', x: city.x + 22, z: city.z + 24, scale: 1.18, rotY: -2.1, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_nw_${city.id}`, kind: 'guild_manor', x: city.x - 28, z: city.z - 18, scale: 1.22, rotY: 0.9, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_ne_${city.id}`, kind: 'guild_manor', x: city.x + 28, z: city.z - 18, scale: 1.22, rotY: -0.9, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      // Grand Commercial Bazaar Quarter
      { id: `arch_mkt_w_${city.id}`, kind: 'market_pavilion', x: city.x - 13, z: city.z - 7, scale: 1.12, rotY: 0.4, color: '#F8FAFC', accentColor: palette.trim, cityId: city.id },
      { id: `arch_mkt_e_${city.id}`, kind: 'market_pavilion', x: city.x + 13, z: city.z - 7, scale: 1.12, rotY: -0.4, color: '#F8FAFC', accentColor: palette.roof, cityId: city.id },
      { id: `arch_mkt_sw_${city.id}`, kind: 'market_pavilion', x: city.x - 11, z: city.z + 15, scale: 1.08, rotY: 0.25, color: '#F8FAFC', accentColor: palette.roof, cityId: city.id },
      { id: `arch_mkt_se_${city.id}`, kind: 'market_pavilion', x: city.x + 11, z: city.z + 15, scale: 1.08, rotY: -0.25, color: '#F8FAFC', accentColor: palette.trim, cityId: city.id }
    );
    pushMonumentalFortifications(props, city, palette, city.safeRadius - 6, true);
  } else if (city.tier === 'citadel') {
    props.push(
      { id: `arch_keep_${city.id}`, kind: 'citadel_keep', x: city.x, z: city.z - 14, scale: 1.4, rotY: 0, color: palette.wall, accentColor: palette.trim, cityId: city.id },
      { id: `arch_fnt_${city.id}`, kind: 'fountain', x: city.x, z: city.z + 6, scale: 1.1, color: palette.wall, accentColor: palette.trim, cityId: city.id },
      { id: `arch_manor_w_${city.id}`, kind: 'guild_manor', x: city.x - 18, z: city.z + 8, scale: 1.15, rotY: 1.3, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_e_${city.id}`, kind: 'guild_manor', x: city.x + 18, z: city.z + 8, scale: 1.15, rotY: -1.3, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_sw_${city.id}`, kind: 'guild_manor', x: city.x - 15, z: city.z + 21, scale: 1.05, rotY: 2.2, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_se_${city.id}`, kind: 'guild_manor', x: city.x + 15, z: city.z + 21, scale: 1.05, rotY: -2.2, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_mkt_${city.id}`, kind: 'market_pavilion', x: city.x - 10, z: city.z - 3, scale: 1.05, rotY: 0.3, color: '#F8FAFC', accentColor: palette.trim, cityId: city.id }
    );
    pushMonumentalFortifications(props, city, palette, city.safeRadius - 4, true);
  } else if (city.isPort) {
    props.push(
      { id: `arch_fnt_${city.id}`, kind: 'fountain', x: city.x, z: city.z, scale: 1.18, color: palette.wall, accentColor: palette.trim, cityId: city.id },
      { id: `arch_dock_${city.id}`, kind: 'harbor_dock', x: city.x - 8, z: city.z + 25, scale: 1.35, rotY: 0, color: '#8B5E34', accentColor: palette.trim, cityId: city.id },
      { id: `arch_dock2_${city.id}`, kind: 'harbor_dock', x: city.x + 10, z: city.z + 25, scale: 1.25, rotY: 0, color: '#8B5E34', accentColor: palette.trim, cityId: city.id },
      { id: `arch_manor_nw_${city.id}`, kind: 'guild_manor', x: city.x - 17, z: city.z - 12, scale: 1.2, rotY: 0.7, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_ne_${city.id}`, kind: 'guild_manor', x: city.x + 17, z: city.z - 12, scale: 1.2, rotY: -0.7, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_n_${city.id}`, kind: 'guild_manor', x: city.x, z: city.z - 22, scale: 1.25, rotY: 0, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_mkt_w_${city.id}`, kind: 'market_pavilion', x: city.x - 14, z: city.z + 8, scale: 1.08, rotY: 0.5, color: '#F8FAFC', accentColor: palette.trim, cityId: city.id },
      { id: `arch_mkt_e_${city.id}`, kind: 'market_pavilion', x: city.x + 14, z: city.z + 8, scale: 1.08, rotY: -0.5, color: '#F8FAFC', accentColor: palette.roof, cityId: city.id },
      { id: `arch_twr_w_${city.id}`, kind: 'watch_tower', x: city.x - 24, z: city.z + 18, scale: 1.18, rotY: 0.4, color: palette.wall, accentColor: palette.trim, cityId: city.id },
      { id: `arch_twr_e_${city.id}`, kind: 'watch_tower', x: city.x + 24, z: city.z + 18, scale: 1.18, rotY: -0.4, color: palette.wall, accentColor: palette.trim, cityId: city.id }
    );
  } else {
    // Rich Multi-Building Walled Civic Town
    props.push(
      { id: `arch_fnt_${city.id}`, kind: 'fountain', x: city.x, z: city.z, scale: 1.08, color: palette.wall, accentColor: palette.trim, cityId: city.id },
      { id: `arch_hall_${city.id}`, kind: 'guild_manor', x: city.x, z: city.z - 16, scale: 1.28, rotY: 0, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_l_${city.id}`, kind: 'guild_manor', x: city.x - 17, z: city.z + 2, scale: 1.08, rotY: 1.4, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_r_${city.id}`, kind: 'guild_manor', x: city.x + 17, z: city.z + 2, scale: 1.08, rotY: -1.4, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_sl_${city.id}`, kind: 'guild_manor', x: city.x - 15, z: city.z + 16, scale: 1.0, rotY: 2.3, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_manor_sr_${city.id}`, kind: 'guild_manor', x: city.x + 15, z: city.z + 16, scale: 1.0, rotY: -2.3, color: palette.wall, accentColor: palette.roof, cityId: city.id },
      { id: `arch_mkt_1_${city.id}`, kind: 'market_pavilion', x: city.x - 9, z: city.z - 7, scale: 1.02, rotY: 0.35, color: '#F8FAFC', accentColor: palette.trim, cityId: city.id },
      { id: `arch_mkt_2_${city.id}`, kind: 'market_pavilion', x: city.x + 9, z: city.z - 7, scale: 1.02, rotY: -0.35, color: '#F8FAFC', accentColor: palette.roof, cityId: city.id },
      { id: `arch_twr_n_${city.id}`, kind: 'watch_tower', x: city.x + 19, z: city.z - 17, scale: 1.1, rotY: -0.5, color: palette.wall, accentColor: palette.trim, cityId: city.id },
      { id: `arch_twr_s_${city.id}`, kind: 'watch_tower', x: city.x - 19, z: city.z - 17, scale: 1.1, rotY: 0.5, color: palette.wall, accentColor: palette.trim, cityId: city.id }
    );
  }

  return props;
}
