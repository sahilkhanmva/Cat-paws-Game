import * as THREE from 'three';
import { ACTIVE_CHUNKS, BIOMES, BiomeConfig, BiomeId, CHUNK_LENGTH } from './types';
import { ProceduralTextureLibrary } from './textures';

interface TrackChunk {
  group: THREE.Group;
  groundMesh: THREE.Mesh;
  biomeGroups: Record<BiomeId, THREE.Group>;
  z: number;
  biomeId: BiomeId;
}

export class EndlessWorld {
  public readonly root = new THREE.Group();
  private readonly chunks: TrackChunk[] = [];
  private readonly groundMats: Record<BiomeId, THREE.MeshStandardMaterial>;
  private readonly sharedMats: THREE.Material[] = [];
  private readonly skyObjects = new THREE.Group();
  private readonly blimpGroup = new THREE.Group();
  private readonly clouds: THREE.Group[] = [];

  constructor(textures: ProceduralTextureLibrary) {
    this.groundMats = {
      railway: new THREE.MeshStandardMaterial({
        map: textures.groundTextures.railway,
        roughness: 0.84,
        metalness: 0.14,
      }),
      city: new THREE.MeshStandardMaterial({
        map: textures.groundTextures.city,
        roughness: 0.78,
        metalness: 0.08,
      }),
      fishMarket: new THREE.MeshStandardMaterial({
        map: textures.groundTextures.fishMarket,
        roughness: 0.82,
        metalness: 0.05,
      }),
      tunnel: new THREE.MeshStandardMaterial({
        map: textures.groundTextures.tunnel,
        roughness: 0.65,
        metalness: 0.22,
      }),
      rooftop: new THREE.MeshStandardMaterial({
        map: textures.groundTextures.rooftop,
        roughness: 0.85,
        metalness: 0.08,
      }),
      neonCity: new THREE.MeshStandardMaterial({
        map: textures.groundTextures.neonCity,
        roughness: 0.35,
        metalness: 0.55,
      }),
      crazyStreets: new THREE.MeshStandardMaterial({
        map: textures.groundTextures.crazyStreets,
        roughness: 0.62,
        metalness: 0.12,
      }),
    };

    const mat = (opts: THREE.MeshStandardMaterialParameters) => {
      const m = new THREE.MeshStandardMaterial(opts);
      this.sharedMats.push(m);
      return m;
    };

    const steelMat = mat({ color: 0x64748b, roughness: 0.45, metalness: 0.68 });
    const darkSteelMat = mat({ color: 0x334155, roughness: 0.52, metalness: 0.58 });
    const concreteMat = mat({ color: 0xcbd5e1, roughness: 0.86, metalness: 0.02 });
    const sidewalkMat = mat({ color: 0xe2e8f0, roughness: 0.84, metalness: 0.02 });
    const woodMat = mat({ color: 0x9a6235, roughness: 0.82, metalness: 0.02 });
    const treeTrunkMat = mat({ color: 0x7c4a26, roughness: 0.9, metalness: 0 });
    const foliageMat = mat({ color: 0x22c55e, roughness: 0.78, metalness: 0 });
    const foliageAltMat = mat({ color: 0x16a34a, roughness: 0.78, metalness: 0 });
    const awningMat = mat({ map: textures.awningStripes, roughness: 0.7, metalness: 0.02 });
    const buildingWindowMat = mat({ map: textures.buildingWindows, roughness: 0.55, metalness: 0.15 });
    const neonWindowMat = mat({
      map: textures.neonWindows,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.25,
      roughness: 0.3,
      metalness: 0.5,
    });
    const neonCyanMat = mat({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    const neonPinkMat = mat({
      color: 0xf472b6,
      emissive: 0xec4899,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    const warmGlowMat = mat({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    const tunnelWallMat = mat({ color: 0x1e293b, roughness: 0.72, metalness: 0.25 });
    const harborWaterMat = mat({
      color: 0x0284c7,
      roughness: 0.22,
      metalness: 0.35,
    });
    const brightColors = [
      mat({ color: 0xfb7185, roughness: 0.65 }),
      mat({ color: 0x38bdf8, roughness: 0.65 }),
      mat({ color: 0xfbbf24, roughness: 0.65 }),
      mat({ color: 0x34d399, roughness: 0.65 }),
      mat({ color: 0xa78bfa, roughness: 0.65 }),
      mat({ color: 0xfb923c, roughness: 0.65 }),
    ];

    const trackWidth = 8.8;
    const groundGeo = new THREE.BoxGeometry(trackWidth, 0.5, CHUNK_LENGTH);

    // Pre-build reusable scenery groups per biome inside each pooled chunk
    for (let i = 0; i < ACTIVE_CHUNKS; i++) {
      const group = new THREE.Group();
      const groundMesh = new THREE.Mesh(groundGeo, this.groundMats.railway);
      groundMesh.position.set(0, -0.25, 0);
      groundMesh.receiveShadow = true;
      group.add(groundMesh);

      const buildRailwayDecor = (): THREE.Group => {
        const g = new THREE.Group();
        // Side platforms
        for (const side of [-1, 1]) {
          const plat = new THREE.Mesh(
            new THREE.BoxGeometry(4.5, 1.1, CHUNK_LENGTH),
            concreteMat,
          );
          plat.position.set(side * 6.75, 0.3, 0);
          plat.receiveShadow = true;
          g.add(plat);

          // Colored city backdrop buildings beyond platform
          const bH = 9 + ((i * 5 + (side > 0 ? 3 : 0)) % 11);
          const bld = new THREE.Mesh(
            new THREE.BoxGeometry(6.5, bH, 10.5),
            brightColors[(i + (side > 0 ? 2 : 0)) % brightColors.length],
          );
          bld.position.set(side * 12.2, bH / 2 - 0.5, -4);
          g.add(bld);

          const winPanel = new THREE.Mesh(
            new THREE.BoxGeometry(6.6, bH - 1.5, 10.6),
            buildingWindowMat,
          );
          winPanel.position.set(side * 12.2, bH / 2, 7.5);
          g.add(winPanel);
        }

        // Overhead railway catenary gantry arch
        const postL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 6.8, 0.42), steelMat);
        postL.position.set(-4.75, 3.4, 0);
        const postR = postL.clone();
        postR.position.x = 4.75;
        const beam = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.45, 0.45), steelMat);
        beam.position.set(0, 6.65, 0);
        const signal = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.35), warmGlowMat);
        signal.position.set(0, 6.18, 0.25);
        g.add(postL, postR, beam, signal);
        return g;
      };

      const buildCityDecor = (): THREE.Group => {
        const g = new THREE.Group();
        for (const side of [-1, 1]) {
          // Sidewalk
          const sw = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, CHUNK_LENGTH), sidewalkMat);
          sw.position.set(side * 7.5, -0.02, 0);
          sw.receiveShadow = true;
          g.add(sw);

          // Two vibrant cartoon storefronts per chunk side
          for (let s = 0; s < 2; s++) {
            const zOff = s === 0 ? -6 : 6;
            const h = 7.5 + ((i * 3 + s * 4 + (side > 0 ? 2 : 0)) % 9);
            const colMat = brightColors[(i * 2 + s + (side > 0 ? 1 : 0)) % brightColors.length];
            const house = new THREE.Mesh(new THREE.BoxGeometry(6.2, h, 10.6), colMat);
            house.position.set(side * 11.4, h / 2, zOff);
            g.add(house);

            const facade = new THREE.Mesh(new THREE.PlaneGeometry(9.2, h - 2.2), buildingWindowMat);
            facade.position.set(side * 8.26, h / 2 + 0.6, zOff);
            facade.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
            g.add(facade);

            // Shop awning
            const awning = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 8.2), awningMat);
            awning.position.set(side * 7.6, 2.9, zOff);
            awning.rotation.z = side * 0.28;
            g.add(awning);
          }

          // Cute roadside tree
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 8), treeTrunkMat);
          trunk.position.set(side * 5.3, 1.1, 0);
          const crown1 = new THREE.Mesh(
            new THREE.SphereGeometry(1.15, 10, 10),
            i % 2 === 0 ? foliageMat : foliageAltMat,
          );
          crown1.position.set(side * 5.3, 2.8, 0);
          g.add(trunk, crown1);
        }
        return g;
      };

      const buildFishMarketDecor = (): THREE.Group => {
        const g = new THREE.Group();
        // Coastal water on both sides
        for (const side of [-1, 1]) {
          const water = new THREE.Mesh(
            new THREE.BoxGeometry(24, 0.4, CHUNK_LENGTH),
            harborWaterMat,
          );
          water.position.set(side * 17.5, -1.2, 0);
          g.add(water);

          // Wooden pier deck edge
          const pier = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.55, CHUNK_LENGTH), woodMat);
          pier.position.set(side * 6.7, -0.15, 0);
          g.add(pier);

          // Market stall with striped canopy & fish crates
          for (const zOff of [-6, 6]) {
            const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 6.2), woodMat);
            counter.position.set(side * 6.4, 0.65, zOff);
            const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 6.8), awningMat);
            roof.position.set(side * 6.3, 3.1, zOff);
            roof.rotation.z = side * 0.18;
            g.add(counter, roof);

            for (const pz of [-2.8, 2.8]) {
              const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.0, 6), woodMat);
              p.position.set(side * 5.4, 1.5, zOff + pz);
              g.add(p);
            }
          }
        }
        // Overhead market lantern string
        const timber = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.26, 0.26), woodMat);
        timber.position.set(0, 5.4, 0);
        g.add(timber);
        for (let lx = -3.6; lx <= 3.6; lx += 1.8) {
          const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), warmGlowMat);
          lantern.position.set(lx, 4.95, 0);
          g.add(lantern);
        }
        return g;
      };

      const buildTunnelDecor = (): THREE.Group => {
        const g = new THREE.Group();
        // Enclosed subway tunnel walls & vaulted ceiling arches
        for (const side of [-1, 1]) {
          const wall = new THREE.Mesh(
            new THREE.BoxGeometry(1.4, 7.6, CHUNK_LENGTH),
            tunnelWallMat,
          );
          wall.position.set(side * 5.2, 3.5, 0);
          g.add(wall);

          // Glowing side safety rail strip
          const strip = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.22, CHUNK_LENGTH),
            neonCyanMat,
          );
          strip.position.set(side * 4.42, 1.5, 0);
          g.add(strip);
        }

        // Ceiling slab + glowing overhead fluorescent strips
        const ceiling = new THREE.Mesh(
          new THREE.BoxGeometry(11.8, 1.0, CHUNK_LENGTH),
          tunnelWallMat,
        );
        ceiling.position.set(0, 7.4, 0);
        g.add(ceiling);

        for (const zOff of [-6, 6]) {
          const arch = new THREE.Mesh(
            new THREE.TorusGeometry(5.1, 0.34, 8, 18, Math.PI),
            darkSteelMat,
          );
          arch.position.set(0, 2.2, zOff);
          g.add(arch);

          const lightTube = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 0.55), warmGlowMat);
          lightTube.position.set(0, 6.82, zOff);
          g.add(lightTube);
        }
        return g;
      };

      const buildRooftopDecor = (): THREE.Group => {
        const g = new THREE.Group();
        for (const side of [-1, 1]) {
          // Low concrete parapet + safety railing
          const parapet = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 0.75, CHUNK_LENGTH),
            concreteMat,
          );
          parapet.position.set(side * 4.65, 0.38, 0);
          g.add(parapet);

          // Deep building facade dropping down beneath the rooftop!
          const dropWall = new THREE.Mesh(
            new THREE.BoxGeometry(0.6, 16, CHUNK_LENGTH),
            darkSteelMat,
          );
          dropWall.position.set(side * 4.7, -8.1, 0);
          g.add(dropWall);

          // Rooftop AC unit / water tower props on flank ledges
          const ac = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 2.2), steelMat);
          ac.position.set(side * 5.7, 0.6, -5);
          g.add(ac);

          // Distant skyline skyscraper rising from below
          const skyH = 18 + ((i * 7 + (side > 0 ? 5 : 0)) % 14);
          const tower = new THREE.Mesh(
            new THREE.BoxGeometry(7.2, skyH, 9.5),
            buildingWindowMat,
          );
          tower.position.set(side * 14.5, skyH / 2 - 14, 2);
          g.add(tower);
        }
        return g;
      };

      const buildNeonCityDecor = (): THREE.Group => {
        const g = new THREE.Group();
        for (const side of [-1, 1]) {
          const curb = new THREE.Mesh(
            new THREE.BoxGeometry(0.35, 0.5, CHUNK_LENGTH),
            side > 0 ? neonCyanMat : neonPinkMat,
          );
          curb.position.set(side * 4.65, 0.22, 0);
          g.add(curb);

          // Towering cyber-city skyscrapers
          for (const zOff of [-6, 6]) {
            const h = 14 + ((i * 5 + (zOff > 0 ? 4 : 0) + (side > 0 ? 3 : 0)) % 14);
            const tower = new THREE.Mesh(new THREE.BoxGeometry(6.8, h, 10.2), neonWindowMat);
            tower.position.set(side * 10.6, h / 2 - 1.0, zOff);
            g.add(tower);

            const trim = new THREE.Mesh(
              new THREE.BoxGeometry(0.28, h, 0.28),
              (i + (side > 0 ? 1 : 0)) % 2 === 0 ? neonCyanMat : neonPinkMat,
            );
            trim.position.set(side * 7.15, h / 2 - 1.0, zOff);
            g.add(trim);
          }
        }

        // Futuristic glowing highway arch
        const archPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 0.45), darkSteelMat);
        archPillarL.position.set(-4.8, 3.6, 0);
        const archPillarR = archPillarL.clone();
        archPillarR.position.x = 4.8;
        const archTop = new THREE.Mesh(
          new THREE.BoxGeometry(10.2, 0.35, 0.35),
          i % 2 === 0 ? neonPinkMat : neonCyanMat,
        );
        archTop.position.set(0, 7.1, 0);
        g.add(archPillarL, archPillarR, archTop);
        return g;
      };

      const buildCrazyStreetsDecor = (): THREE.Group => {
        const g = new THREE.Group();
        for (const side of [-1, 1]) {
          const curb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, CHUNK_LENGTH), sidewalkMat);
          curb.position.set(side * 6.0, -0.02, 0);
          g.add(curb);

          // Festive striped pillars & glowing globes
          const pillar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.42, 0.48, 5.4, 10),
            brightColors[(i + (side > 0 ? 3 : 0)) % brightColors.length],
          );
          pillar.position.set(side * 5.0, 2.7, 0);
          const globe = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 10), warmGlowMat);
          globe.position.set(side * 5.0, 5.75, 0);
          g.add(pillar, globe);

          // Carnival tents / whimsical tilted towers
          const tent = new THREE.Mesh(new THREE.ConeGeometry(3.8, 6.2, 8), awningMat);
          tent.position.set(side * 10.8, 5.8, 0);
          const tentBase = new THREE.Mesh(
            new THREE.CylinderGeometry(3.5, 3.6, 3.2, 8),
            brightColors[(i * 2 + (side > 0 ? 1 : 0)) % brightColors.length],
          );
          tentBase.position.set(side * 10.8, 1.6, 0);
          g.add(tentBase, tent);
        }

        // Overhead carnival pennant arch
        for (let bx = -3.8; bx <= 3.8; bx += 1.25) {
          const flag = new THREE.Mesh(
            new THREE.ConeGeometry(0.36, 0.68, 3),
            brightColors[Math.abs(Math.round(bx * 2) + i) % brightColors.length],
          );
          flag.rotation.z = Math.PI;
          flag.position.set(bx, 5.65 - Math.abs(bx) * 0.14, 0);
          g.add(flag);
        }
        return g;
      };

      const biomeGroups: Record<BiomeId, THREE.Group> = {
        railway: buildRailwayDecor(),
        city: buildCityDecor(),
        fishMarket: buildFishMarketDecor(),
        tunnel: buildTunnelDecor(),
        rooftop: buildRooftopDecor(),
        neonCity: buildNeonCityDecor(),
        crazyStreets: buildCrazyStreetsDecor(),
      };

      Object.entries(biomeGroups).forEach(([id, grp]) => {
        grp.visible = id === 'railway';
        group.add(grp);
      });

      const z = 12 - i * CHUNK_LENGTH;
      group.position.z = z;
      this.root.add(group);
      this.chunks.push({
        group,
        groundMesh,
        biomeGroups,
        z,
        biomeId: 'railway',
      });
    }

    // ===== MOVING BACKGROUND SKY SCENERY (CLOUDS + GOLDEN FISH BLIMP!) =====
    const cloudMat = mat({ color: 0xffffff, roughness: 0.92, metalness: 0 });
    for (let c = 0; c < 8; c++) {
      const cg = new THREE.Group();
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), cloudMat);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(2.0, 10, 8), cloudMat);
      s2.position.set(2.1, -0.35, 0);
      const s3 = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 8), cloudMat);
      s3.position.set(-2.0, -0.4, 0.3);
      cg.add(s1, s2, s3);
      cg.position.set(
        (c % 2 === 0 ? -1 : 1) * (14 + (c * 5) % 22),
        18 + (c * 3) % 10,
        -25 - c * 16,
      );
      this.clouds.push(cg);
      this.skyObjects.add(cg);
    }

    // Cheerful floating Cat-Dash Blimp drifting gently across the sky
    const blimpHull = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 16, 12),
      mat({ color: 0xf59e0b, roughness: 0.35, metalness: 0.25 }),
    );
    blimpHull.scale.set(2.2, 1.0, 1.0);
    const blimpStripe = new THREE.Mesh(
      new THREE.TorusGeometry(3.15, 0.35, 8, 20),
      mat({ color: 0x2563eb, roughness: 0.4 }),
    );
    blimpStripe.rotation.y = Math.PI / 2;
    const blimpGondola = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 1.3), darkSteelMat);
    blimpGondola.position.set(0, -3.2, 0);
    this.blimpGroup.add(blimpHull, blimpStripe, blimpGondola);
    this.blimpGroup.position.set(-22, 26, -82);
    this.skyObjects.add(this.blimpGroup);
    this.root.add(this.skyObjects);
  }

  private setChunkBiome(chunk: TrackChunk, biomeId: BiomeId): void {
    if (chunk.biomeId === biomeId) return;
    chunk.biomeGroups[chunk.biomeId].visible = false;
    chunk.biomeGroups[biomeId].visible = true;
    chunk.groundMesh.material = this.groundMats[biomeId];
    chunk.biomeId = biomeId;
  }

  public reset(initialBiome: BiomeId = 'railway'): void {
    for (let i = 0; i < this.chunks.length; i++) {
      const chunk = this.chunks[i];
      chunk.z = 12 - i * CHUNK_LENGTH;
      chunk.group.position.z = chunk.z;
      this.setChunkBiome(chunk, initialBiome);
    }
  }

  public update(dt: number, dz: number, currentBiome: BiomeConfig): void {
    // Scroll track chunks toward +Z and recycle farthest behind camera
    let minZ = Infinity;
    for (const chunk of this.chunks) {
      chunk.z += dz;
      if (chunk.z < minZ) minZ = chunk.z;
    }

    for (const chunk of this.chunks) {
      if (chunk.z > 28) {
        minZ -= CHUNK_LENGTH;
        chunk.z = minZ;
        this.setChunkBiome(chunk, currentBiome.id);
      }
      chunk.group.position.z = chunk.z;
    }

    // Hide sky clouds/blimp inside the Underground Tunnel biome
    const outdoor = currentBiome.id !== 'tunnel';
    this.skyObjects.visible = outdoor;
    if (outdoor) {
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        c.position.z += dz * 0.22 + dt * 1.4;
        if (c.position.z > 22) {
          c.position.z = -140 - Math.random() * 25;
        }
      }
      this.blimpGroup.position.x += dt * 2.2;
      if (this.blimpGroup.position.x > 46) {
        this.blimpGroup.position.x = -46;
      }
      this.blimpGroup.position.y = 25 + Math.sin(performance.now() * 0.0012) * 1.2;
    }
  }

  public dispose(): void {
    Object.values(this.groundMats).forEach((m) => m.dispose());
    this.sharedMats.forEach((m) => m.dispose());
  }
}

export function getBiomeForDistance(distanceMeters: number): BiomeConfig {
  const segmentLength = 260;
  const idx = Math.floor(distanceMeters / segmentLength) % BIOMES.length;
  return BIOMES[idx];
}
