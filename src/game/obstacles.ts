import * as THREE from 'three';
import { LANE_POSITIONS, ObstacleKind, POWERUP_META, PowerUpType } from './types';
import { ProceduralTextureLibrary } from './textures';

export interface ActiveObstacle {
  id: number;
  kind: ObstacleKind;
  mesh: THREE.Group;
  lane: number; // 0, 1, 2
  x: number;
  y: number;
  z: number;
  halfW: number;
  height: number;
  halfD: number;
  minY: number; // For high barriers that can be slid under!
  walkableTopY?: number; // For trains & ramps Max can run on top of!
  rampSlope?: boolean;
  speedZ: number; // Extra speed toward player (moving trains, rolling barrels)
  patrolDir?: number; // Robo-dog lateral patrol direction
  patrolSpeed?: number;
  spinPart?: THREE.Object3D;
  label: string;
  smashed: boolean;
  hitProcessed: boolean;
}

export interface ActiveFish {
  mesh: THREE.Group;
  lane: number;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  magnetized: boolean;
  phase: number;
}

export interface ActivePowerUp {
  type: PowerUpType;
  mesh: THREE.Group;
  lane: number;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  phase: number;
}

export class EntityFactory {
  private readonly textures: ProceduralTextureLibrary;
  private readonly sharedMats: Record<string, THREE.MeshStandardMaterial>;
  private readonly fishGeo: THREE.ExtrudeGeometry;
  private nextId = 1;

  constructor(textures: ProceduralTextureLibrary) {
    this.textures = textures;

    this.sharedMats = {
      gold: new THREE.MeshStandardMaterial({
        color: 0xffc82c,
        emissive: 0xd97706,
        emissiveIntensity: 0.28,
        roughness: 0.16,
        metalness: 0.88,
      }),
      goldFin: new THREE.MeshStandardMaterial({
        color: 0xff9f1c,
        emissive: 0xb45309,
        emissiveIntensity: 0.2,
        roughness: 0.25,
        metalness: 0.78,
      }),
      hazard: new THREE.MeshStandardMaterial({
        map: textures.hazardStripes,
        roughness: 0.45,
        metalness: 0.08,
      }),
      crate: new THREE.MeshStandardMaterial({
        map: textures.crateWood,
        roughness: 0.82,
        metalness: 0.02,
      }),
      awning: new THREE.MeshStandardMaterial({
        map: textures.awningStripes,
        roughness: 0.68,
        metalness: 0.02,
      }),
      darkMetal: new THREE.MeshStandardMaterial({
        color: 0x27303f,
        roughness: 0.42,
        metalness: 0.72,
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.2,
        metalness: 0.86,
      }),
      coneOrange: new THREE.MeshStandardMaterial({
        color: 0xff5a1f,
        roughness: 0.42,
        metalness: 0.04,
      }),
      white: new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.35,
        metalness: 0.05,
      }),
      redGlow: new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 0.8,
        roughness: 0.2,
      }),
      headlight: new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xfef08a,
        emissiveIntensity: 0.9,
        roughness: 0.15,
      }),
      water: new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.25,
        roughness: 0.1,
        metalness: 0.2,
        transparent: true,
        opacity: 0.86,
      }),
      barrelWood: new THREE.MeshStandardMaterial({
        color: 0x9a5b2c,
        roughness: 0.78,
        metalness: 0.04,
      }),
      trainBlue: new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        roughness: 0.3,
        metalness: 0.35,
      }),
      trainRed: new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        roughness: 0.3,
        metalness: 0.35,
      }),
      trainTeal: new THREE.MeshStandardMaterial({
        color: 0x0d9488,
        roughness: 0.3,
        metalness: 0.35,
      }),
      trainGlass: new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        roughness: 0.12,
        metalness: 0.65,
      }),
      roboBody: new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.28,
        metalness: 0.78,
      }),
      fishIceBlue: new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        roughness: 0.22,
        metalness: 0.4,
      }),
    };

    // Sculpted 3D Golden Fish profile via ExtrudeGeometry!
    const fishShape = new THREE.Shape();
    fishShape.moveTo(0.32, 0);
    fishShape.quadraticCurveTo(0.14, 0.22, -0.16, 0.12);
    fishShape.lineTo(-0.36, 0.22);
    fishShape.lineTo(-0.28, 0);
    fishShape.lineTo(-0.36, -0.22);
    fishShape.lineTo(-0.16, -0.12);
    fishShape.quadraticCurveTo(0.14, -0.22, 0.32, 0);

    this.fishGeo = new THREE.ExtrudeGeometry(fishShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.035,
      bevelSegments: 3,
    });
    this.fishGeo.center();
  }

  public createGoldenFish(lane: number, y: number, z: number): ActiveFish {
    const group = new THREE.Group();
    const body = new THREE.Mesh(this.fishGeo, this.sharedMats.gold);
    body.castShadow = false;
    group.add(body);

    // Cute tiny fish eye on both sides
    const eyeGeo = new THREE.SphereGeometry(0.035, 8, 8);
    const eyeL = new THREE.Mesh(eyeGeo, this.sharedMats.darkMetal);
    eyeL.position.set(0.16, 0.04, 0.08);
    const eyeR = new THREE.Mesh(eyeGeo, this.sharedMats.darkMetal);
    eyeR.position.set(0.16, 0.04, -0.08);
    group.add(eyeL, eyeR);

    const x = LANE_POSITIONS[lane];
    group.position.set(x, y, z);

    return {
      mesh: group,
      lane,
      x,
      y,
      z,
      collected: false,
      magnetized: false,
      phase: z * 0.25,
    };
  }

  public createPowerUp(type: PowerUpType, lane: number, y: number, z: number): ActivePowerUp {
    const meta = POWERUP_META[type];
    const group = new THREE.Group();

    const mainMat = new THREE.MeshStandardMaterial({
      color: meta.color,
      emissive: meta.color,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.55,
    });

    // Outer glowing halo ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.05, 8, 24),
      new THREE.MeshBasicMaterial({ color: meta.color, transparent: true, opacity: 0.82 }),
    );
    group.add(ring);

    // Distinct 3D emblem for each of the 5 power-ups
    if (type === 'magnet') {
      const uArc = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 10, 18, Math.PI), mainMat);
      uArc.position.y = 0.05;
      const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.18), this.sharedMats.chrome);
      tipL.position.set(-0.28, -0.06, 0);
      const tipR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.18), this.sharedMats.chrome);
      tipR.position.set(0.28, -0.06, 0);
      group.add(uArc, tipL, tipR);
    } else if (type === 'rocket') {
      const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.34, 8, 12), mainMat);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.24, 10), this.sharedMats.gold);
      nose.position.y = 0.32;
      const finL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.05), this.sharedMats.white);
      finL.position.set(-0.18, -0.18, 0);
      const finR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.05), this.sharedMats.white);
      finR.position.set(0.18, -0.18, 0);
      group.add(hull, nose, finL, finR);
    } else if (type === 'flying') {
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), this.sharedMats.gold);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.07), mainMat);
      wingL.position.set(-0.26, 0.04, 0);
      wingL.rotation.z = 0.28;
      const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.07), mainMat);
      wingR.position.set(0.26, 0.04, 0);
      wingR.rotation.z = -0.28;
      group.add(core, wingL, wingR);
    } else if (type === 'superJump') {
      const spring1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 18), mainMat);
      spring1.rotation.x = Math.PI / 2;
      spring1.position.y = -0.15;
      const spring2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 18), mainMat);
      spring2.rotation.x = Math.PI / 2;
      spring2.position.y = 0.02;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.36), this.sharedMats.trainRed);
      shoe.position.y = 0.2;
      group.add(spring1, spring2, shoe);
    } else {
      // Fish Shield emblem
      const bubble = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.34, 1),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.45,
          roughness: 0.15,
          metalness: 0.65,
        }),
      );
      group.add(bubble);
    }

    const x = LANE_POSITIONS[lane];
    group.position.set(x, y, z);

    return {
      type,
      mesh: group,
      lane,
      x,
      y,
      z,
      collected: false,
      phase: Math.random() * Math.PI * 2,
    };
  }

  public createObstacle(
    kind: ObstacleKind,
    lane: number,
    z: number,
    movingTrain = false,
  ): ActiveObstacle {
    const group = new THREE.Group();
    const x = LANE_POSITIONS[lane];
    let halfW = 0.9;
    let height = 1.4;
    let halfD = 0.7;
    let minY = 0;
    let walkableTopY: number | undefined;
    let rampSlope = false;
    let speedZ = 0;
    let patrolDir: number | undefined;
    let patrolSpeed: number | undefined;
    let spinPart: THREE.Object3D | undefined;
    let label = 'Obstacle';

    if (kind === 'train' || kind === 'trainRamp') {
      const length = kind === 'trainRamp' ? 12.5 : 10.5;
      const bodyHeight = 2.65;
      const trainMats = [
        this.sharedMats.trainBlue,
        this.sharedMats.trainRed,
        this.sharedMats.trainTeal,
      ];
      const livery = trainMats[(this.nextId + lane) % trainMats.length];

      // Primary carriage hull
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.12, bodyHeight, length), livery);
      hull.position.set(0, bodyHeight / 2 + 0.35, 0);
      hull.castShadow = true;
      hull.receiveShadow = true;
      group.add(hull);

      // Rounded roof cap + AC pods
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(1.94, 0.24, length - 0.3),
        this.sharedMats.white,
      );
      roof.position.set(0, bodyHeight + 0.42, 0);
      roof.receiveShadow = true;
      group.add(roof);

      for (let acZ = -3.2; acZ <= 3.2; acZ += 3.2) {
        const ac = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.16, 1.35),
          this.sharedMats.darkMetal,
        );
        ac.position.set(0, bodyHeight + 0.56, acZ);
        group.add(ac);
      }

      // Stripe livery band
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.16, 0.36, length + 0.04),
        this.sharedMats.gold,
      );
      stripe.position.set(0, 1.32, 0);
      group.add(stripe);

      // Front windshield facing player (+Z)
      const windshield = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, 0.92, 0.12),
        this.sharedMats.trainGlass,
      );
      windshield.position.set(0, 2.15, length / 2 + 0.02);
      group.add(windshield);

      // Bright glowing headlights
      const hlL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), this.sharedMats.headlight);
      hlL.rotation.x = Math.PI / 2;
      hlL.position.set(-0.62, 1.0, length / 2 + 0.04);
      const hlR = hlL.clone();
      hlR.position.x = 0.62;
      group.add(hlL, hlR);

      // Under-carriage bogie & wheels
      const bogie = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.4, length - 1.0),
        this.sharedMats.darkMetal,
      );
      bogie.position.set(0, 0.22, 0);
      group.add(bogie);

      // Optional front ramp so Max can dash right up onto the train roof!
      if (kind === 'trainRamp') {
        const rampLen = 4.6;
        const rampGeo = new THREE.BoxGeometry(2.04, 0.22, rampLen);
        const rampMesh = new THREE.Mesh(rampGeo, this.sharedMats.hazard);
        rampMesh.position.set(0, 1.48, length / 2 + rampLen * 0.42);
        rampMesh.rotation.x = Math.atan2(bodyHeight + 0.35, rampLen);
        rampMesh.receiveShadow = true;
        group.add(rampMesh);
        rampSlope = true;
        halfD = length / 2 + rampLen * 0.82;
        label = 'Train Ramp';
      } else {
        halfD = length / 2;
        speedZ = movingTrain ? 13.5 : 0;
        label = movingTrain ? 'Express Train' : 'Subway Train';
      }

      halfW = 1.06;
      height = bodyHeight + 0.56;
      walkableTopY = bodyHeight + 0.54;
    } else if (kind === 'lowBarrier') {
      // Jumpable yellow-black road barrier
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.22), this.sharedMats.darkMetal);
      postL.position.set(-0.88, 0.525, 0);
      const postR = postL.clone();
      postR.position.x = 0.88;
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.48, 0.24), this.sharedMats.hazard);
      board.position.set(0, 0.82, 0);
      board.castShadow = true;
      const beaconL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), this.sharedMats.redGlow);
      beaconL.position.set(-0.88, 1.12, 0);
      const beaconR = beaconL.clone();
      beaconR.position.x = 0.88;
      group.add(postL, postR, board, beaconL, beaconR);

      halfW = 1.02;
      height = 1.12;
      halfD = 0.36;
      label = 'Road Barrier';
    } else if (kind === 'highBarrier') {
      // Elevated overhead barrier — SLIDE UNDER!
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.55, 8), this.sharedMats.darkMetal);
      legL.position.set(-1.08, 1.275, 0);
      const legR = legL.clone();
      legR.position.x = 1.08;
      const signBoard = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.85, 0.3), this.sharedMats.hazard);
      signBoard.position.set(0, 1.88, 0);
      signBoard.castShadow = true;
      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 0.36), this.sharedMats.redGlow);
      topTrim.position.set(0, 2.36, 0);
      group.add(legL, legR, signBoard, topTrim);

      halfW = 1.02;
      minY = 1.18; // Max sliding height is ~0.95 -> glides cleanly underneath!
      height = 2.45;
      halfD = 0.35;
      label = 'Overhead Barrier';
    } else if (kind === 'woodenBox') {
      // Reinforced shipping crate (jumpable!)
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.24, 1.42), this.sharedMats.crate);
      crate.position.set(0, 0.62, 0);
      crate.castShadow = true;
      crate.receiveShadow = true;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 1.48), this.sharedMats.barrelWood);
      lid.position.set(0, 1.24, 0);
      group.add(crate, lid);

      halfW = 0.74;
      height = 1.28;
      halfD = 0.74;
      walkableTopY = 1.3;
      label = 'Wooden Crate';
    } else if (kind === 'trafficCone') {
      // Trio of bright safety cones
      const offsets = [-0.48, 0, 0.48];
      for (const ox of offsets) {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.42), this.sharedMats.darkMetal);
        base.position.set(ox, 0.04, 0);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.84, 10), this.sharedMats.coneOrange);
        cone.position.set(ox, 0.48, 0);
        cone.castShadow = true;
        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.148, 0.18, 10), this.sharedMats.white);
        stripe.position.set(ox, 0.56, 0);
        group.add(base, cone, stripe);
      }

      halfW = 0.78;
      height = 0.92;
      halfD = 0.32;
      label = 'Traffic Cones';
    } else if (kind === 'fishCart') {
      // Giant Fish Market Pushcart with awning & giant icy fish!
      const cartBed = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.82, 2.3), this.sharedMats.crate);
      cartBed.position.set(0, 0.76, 0);
      cartBed.castShadow = true;
      group.add(cartBed);

      // Spoked wheels
      for (const sx of [-0.98, 0.98]) {
        for (const sz of [-0.7, 0.7]) {
          const wheel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.36, 0.36, 0.12, 12),
            this.sharedMats.darkMetal,
          );
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(sx, 0.36, sz);
          group.add(wheel);
        }
      }

      // Mound of giant icy silver-blue fish
      for (let i = 0; i < 3; i++) {
        const bigFish = new THREE.Mesh(this.fishGeo, this.sharedMats.fishIceBlue);
        bigFish.scale.set(1.7, 1.7, 1.7);
        bigFish.position.set((i - 1) * 0.45, 1.32 + (i === 1 ? 0.18 : 0), (i - 1) * 0.22);
        bigFish.rotation.y = i * 0.5;
        group.add(bigFish);
      }

      // Awning poles + striped canopy
      for (const sx of [-0.84, 0.84]) {
        for (const sz of [-1.0, 1.0]) {
          const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 1.45, 6),
            this.sharedMats.chrome,
          );
          pole.position.set(sx, 1.85, sz);
          group.add(pole);
        }
      }
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 2.5), this.sharedMats.awning);
      canopy.position.set(0, 2.55, 0);
      canopy.castShadow = true;
      group.add(canopy);

      halfW = 0.98;
      height = 2.65;
      halfD = 1.22;
      label = 'Giant Fish Cart';
    } else if (kind === 'streetLamp') {
      // Tall street lamp with curved arm and glowing lantern
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.55, 10), this.sharedMats.darkMetal);
      base.position.set(0, 0.275, 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.8, 10), this.sharedMats.darkMetal);
      pole.position.set(0, 2.15, 0);
      pole.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.85), this.sharedMats.darkMetal);
      arm.position.set(0, 3.95, 0.38);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), this.sharedMats.headlight);
      lantern.position.set(0, 3.72, 0.72);
      const cautionBand = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.55, 10), this.sharedMats.hazard);
      cautionBand.position.set(0, 1.15, 0);
      group.add(base, pole, arm, lantern, cautionBand);

      halfW = 0.42;
      height = 4.0;
      halfD = 0.42;
      label = 'Street Lamp';
    } else if (kind === 'waterPuddle') {
      // Shimmering water puddle + yellow wet-floor warning cone!
      const puddle = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.14, 0.06, 18), this.sharedMats.water);
      puddle.position.set(0, 0.035, 0);
      puddle.scale.set(0.95, 1, 1.35);
      const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.03, 6, 20), this.sharedMats.white);
      ripple.rotation.x = Math.PI / 2;
      ripple.position.set(0, 0.07, 0);
      const duckBody = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), this.sharedMats.gold);
      duckBody.position.set(0.32, 0.2, 0.18);
      const duckHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), this.sharedMats.gold);
      duckHead.position.set(0.32, 0.4, 0.28);
      group.add(puddle, ripple, duckBody, duckHead);

      halfW = 0.92;
      height = 0.48;
      halfD = 1.25;
      label = 'Slippery Puddle';
    } else if (kind === 'rollingBarrel') {
      // Physically rolling wood-and-iron barrel!
      const barrelGroup = new THREE.Group();
      barrelGroup.position.set(0, 0.68, 0);
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.64, 0.64, 1.56, 14),
        this.sharedMats.barrelWood,
      );
      drum.rotation.z = Math.PI / 2;
      drum.castShadow = true;
      barrelGroup.add(drum);

      for (const ox of [-0.52, 0, 0.52]) {
        const hoop = new THREE.Mesh(
          new THREE.TorusGeometry(0.65, 0.055, 8, 16),
          this.sharedMats.darkMetal,
        );
        hoop.rotation.y = Math.PI / 2;
        hoop.position.x = ox;
        barrelGroup.add(hoop);
      }
      group.add(barrelGroup);
      spinPart = barrelGroup;

      halfW = 0.82;
      height = 1.3;
      halfD = 0.66;
      speedZ = 8.5;
      label = 'Rolling Barrel';
    } else if (kind === 'roboDog') {
      // Mischievous patrolling Robotic Dog!
      const dogGroup = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.58, 1.12), this.sharedMats.roboBody);
      torso.position.set(0, 0.68, 0);
      torso.castShadow = true;
      dogGroup.add(torso);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 0.52), this.sharedMats.chrome);
      head.position.set(0, 1.02, 0.56);
      head.castShadow = true;
      dogGroup.add(head);

      // Glowing red scanner visor
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.12), this.sharedMats.redGlow);
      visor.position.set(0, 1.07, 0.81);
      dogGroup.add(visor);

      // Robo ears + antenna tail
      for (const sx of [-0.22, 0.22]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 4), this.sharedMats.darkMetal);
        ear.position.set(sx, 1.35, 0.52);
        dogGroup.add(ear);
      }
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6), this.sharedMats.chrome);
      tail.position.set(0, 1.05, -0.58);
      tail.rotation.x = -0.5;
      const tailOrb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), this.sharedMats.redGlow);
      tailOrb.position.set(0, 1.24, -0.68);
      dogGroup.add(tail, tailOrb);

      // 4 sturdy mechanical legs
      for (const sx of [-0.28, 0.28]) {
        for (const sz of [-0.36, 0.36]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.48, 8), this.sharedMats.darkMetal);
          leg.position.set(sx, 0.24, sz);
          dogGroup.add(leg);
        }
      }

      // Subtle glowing red patrol warning ring on ground
      const warnRing = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 0.82, 20),
        new THREE.MeshBasicMaterial({
          color: 0xef4444,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        }),
      );
      warnRing.rotation.x = -Math.PI / 2;
      warnRing.position.y = 0.04;
      group.add(dogGroup, warnRing);
      spinPart = dogGroup;

      halfW = 0.62;
      height = 1.38;
      halfD = 0.72;
      patrolDir = Math.random() < 0.5 ? -1 : 1;
      patrolSpeed = 2.9;
      label = 'Robo-Dog Patrol';
    }

    group.position.set(x, 0, z);

    return {
      id: this.nextId++,
      kind,
      mesh: group,
      lane,
      x,
      y: 0,
      z,
      halfW,
      height,
      halfD,
      minY,
      walkableTopY,
      rampSlope,
      speedZ,
      patrolDir,
      patrolSpeed,
      spinPart,
      label,
      smashed: false,
      hitProcessed: false,
    };
  }

  public dispose(): void {
    this.fishGeo.dispose();
    Object.values(this.sharedMats).forEach((m) => m.dispose());
  }
}
