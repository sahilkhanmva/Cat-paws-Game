import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ActivePowerUpHud,
  BIOMES,
  BiomeConfig,
  CHARACTER_SKINS,
  GameHudSnapshot,
  GameMode,
  GameStatus,
  LANE_POSITIONS,
  ObstacleKind,
  POWERUP_META,
  PowerUpType,
  SaveData,
  ToastNotice,
  loadSaveData,
  persistSaveData,
} from './types';
import { gameAudio } from './audio';
import { createProceduralTextureLibrary, ProceduralTextureLibrary } from './textures';
import { CatAnimState, CatCharacterRig, getPowerUpVisualState } from './catModel';
import { ActiveFish, ActiveObstacle, ActivePowerUp, EntityFactory } from './obstacles';
import { EndlessWorld, getBiomeForDistance } from './world';
import { ParticlePool } from './particles';

const _targetSkyColor = new THREE.Color();
const _targetFogColor = new THREE.Color();
const _targetKeyColor = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();

type QueuedAction = 'left' | 'right' | 'jump' | 'slide' | null;

export class CatDashEngine {
  private readonly container: HTMLElement;
  private readonly onHudUpdate: (snapshot: GameHudSnapshot) => void;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textures: ProceduralTextureLibrary;
  private readonly cat: CatCharacterRig;
  private readonly contactShadow: THREE.Mesh;
  private readonly world: EndlessWorld;
  private readonly factory: EntityFactory;
  private readonly particles: ParticlePool;

  // Lighting rig
  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;

  // Dynamic entities
  private obstacles: ActiveObstacle[] = [];
  private fishes: ActiveFish[] = [];
  private powerUps: ActivePowerUp[] = [];

  // Core game state
  private saveData: SaveData;
  private status: GameStatus = 'menu';
  private mode: GameMode = 'classic';
  private characterPreviewMode = false;
  private score = 0;
  private isNewHighScore = false;
  private runFish = 0;
  private distance = 0;
  private nextMilestone = 250;
  private lives = 1;
  private maxLives = 1;
  private currentBiome: BiomeConfig = BIOMES[0];
  private crashReason = '';

  // Player kinematics
  private targetLane = 1; // 0 = left, 1 = center, 2 = right
  private playerX = 0;
  private playerY = 0;
  private velY = 0;
  private isGrounded = true;
  private coyoteTimer = 0;
  private slideTimer = 0;
  private laneLean = 0;
  private speed = 20;
  private invulnTimer = 0;
  private bonkTimer = 0;
  private victoryDanceTimer = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private hitFlash = 0;

  // Input buffer
  private bufferedAction: QueuedAction = null;
  private bufferTimer = 0;

  // Spawner cursor
  private nextSpawnZ = -34;
  private spawnCounter = 0;

  // Power-ups
  private powerTimers: Record<PowerUpType, number> = {
    magnet: 0,
    rocket: 0,
    flying: 0,
    superJump: 0,
    shield: 0,
  };
  private flyingSkyFishTimer = 0;

  // Toasts
  private toast: ToastNotice | null = null;
  private toastTimer = 0;
  private toastSeq = 1;

  // Camera state
  private readonly camLookAt = new THREE.Vector3(0, 1.4, -4);
  private menuOrbitAngle = 0;

  // Loop & lifecycle
  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private hudEmitAccum = 0;
  private pointerStart: { x: number; y: number; time: number } | null = null;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: GameHudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.saveData = loadSaveData();
    gameAudio.setMuted(this.saveData.muted);

    // Detect software WebGL cleanly via GPU renderer string (never UA)
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene + Studio RoomEnvironment for crisp PBR metallic reflections
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.currentBiome.skyColor);
    this.scene.fog = new THREE.Fog(
      this.currentBiome.fogColor,
      this.currentBiome.fogNear,
      this.currentBiome.fogFar,
    );

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Perspective Camera
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(58, aspect, 0.1, 240);
    this.camera.position.set(0, 2.2, 5.2);

    // Warm/cool 3-point lighting rig
    this.hemiLight = new THREE.HemisphereLight(
      this.currentBiome.hemiSkyColor,
      this.currentBiome.hemiGroundColor,
      this.currentBiome.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(
      this.currentBiome.keyLightColor,
      this.currentBiome.keyLightIntensity,
    );
    this.keyLight.position.set(12, 22, 14);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 65;
    const d = 18;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    this.rimLight.position.set(-10, 12, -16);
    this.scene.add(this.rimLight);

    // Procedural Textures, World, Cat Character, Obstacles & Particles
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextureLibrary(maxAniso);

    this.world = new EndlessWorld(this.textures);
    this.scene.add(this.world.root);

    const activeSkin =
      CHARACTER_SKINS.find((s) => s.id === this.saveData.selectedSkinId) || CHARACTER_SKINS[0];
    this.cat = new CatCharacterRig(activeSkin);
    this.cat.setFacingFront(true);
    this.scene.add(this.cat.root);

    // Grounded contact shadow beneath Max (scales with height for crisp depth perception!)
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    this.contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), shadowMat);
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.set(0, 0.03, 0);
    this.scene.add(this.contactShadow);

    this.factory = new EntityFactory(this.textures);
    this.particles = new ParticlePool();
    this.scene.add(this.particles.mesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitHud(true);
    this.lastTimestamp = performance.now();
    this.startLoop();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointercancel', this.handlePointerUp);
    dom.addEventListener('webglcontextlost', this.handleContextLost, false);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointercancel', this.handlePointerUp);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleBlur = (): void => {
    this.bufferedAction = null;
    this.pointerStart = null;
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden && this.status === 'playing') {
      this.pauseGame();
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    if (e.code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.status === 'playing') this.pauseGame();
      else if (this.status === 'paused') this.resumeGame();
      return;
    }

    if (this.status === 'menu') {
      if (e.code === 'Enter' || e.code === 'Space') {
        this.startRun();
      }
      return;
    }

    if (this.status === 'gameover') {
      if (e.code === 'Enter' || e.code === 'Space') {
        this.startRun();
      }
      return;
    }

    if (this.status !== 'playing' || e.repeat) return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.queueAction('left');
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.queueAction('right');
    else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') this.queueAction('jump');
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') this.queueAction('slide');
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.status !== 'playing') return;
    this.pointerStart = { x: e.clientX, y: e.clientY, time: performance.now() };
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.status !== 'playing' || !this.pointerStart) return;
    const dx = e.clientX - this.pointerStart.x;
    const dy = e.clientY - this.pointerStart.y;
    const threshold = 26;
    if (Math.hypot(dx, dy) >= threshold) {
      if (Math.abs(dx) > Math.abs(dy)) {
        this.queueAction(dx < 0 ? 'left' : 'right');
      } else {
        this.queueAction(dy < 0 ? 'jump' : 'slide');
      }
      // Consume swipe immediately for ultra-snappy mobile feel!
      this.pointerStart = null;
    }
  };

  private handlePointerUp = (): void => {
    this.pointerStart = null;
  };

  private queueAction(action: Exclude<QueuedAction, null>): void {
    this.bufferedAction = action;
    this.bufferTimer = 0.15;
    this.tryExecuteBufferedAction();
  }

  private tryExecuteBufferedAction(): void {
    if (!this.bufferedAction) return;
    const action = this.bufferedAction;

    if (action === 'left') {
      if (this.targetLane > 0) {
        this.targetLane -= 1;
        this.laneLean = -1;
        gameAudio.playLaneSwitch();
      }
      this.bufferedAction = null;
      return;
    }

    if (action === 'right') {
      if (this.targetLane < 2) {
        this.targetLane += 1;
        this.laneLean = 1;
        gameAudio.playLaneSwitch();
      }
      this.bufferedAction = null;
      return;
    }

    if (action === 'jump') {
      if (this.powerTimers.flying > 0) {
        this.bufferedAction = null;
        return;
      }
      if (this.isGrounded || this.coyoteTimer > 0) {
        const isSuper = this.powerTimers.superJump > 0;
        this.velY = isSuper ? 18.2 : 12.8;
        this.isGrounded = false;
        this.coyoteTimer = 0;
        this.slideTimer = 0;
        this.cat.triggerSquash(3.8);
        this.particles.burst(this.playerX, this.playerY + 0.1, 0, 8, isSuper ? 0xa3e635 : 0xf8fafc, 3.6, 8, 0.9, 0.35);
        gameAudio.playJump(isSuper);
        this.bufferedAction = null;
      }
      return;
    }

    if (action === 'slide') {
      if (this.powerTimers.flying > 0) {
        this.bufferedAction = null;
        return;
      }
      // Fast-fall slam if mid-air, then crisp slide on landing!
      if (!this.isGrounded) {
        this.velY = Math.min(this.velY, -28);
      }
      this.slideTimer = 0.72;
      this.cat.triggerSquash(-3.2);
      this.particles.burst(this.playerX, this.playerY + 0.15, 0.2, 6, 0xe2e8f0, 3.0, 6, 0.8, 0.3);
      gameAudio.playSlide();
      this.bufferedAction = null;
    }
  }

  // ===== PUBLIC CONTROLS FOR REACT UI =====
  public setGameMode(mode: GameMode): void {
    this.mode = mode;
    this.emitHud(true);
  }

  public setCharacterPreviewMode(active: boolean): void {
    this.characterPreviewMode = active;
    if (active) {
      this.victoryDanceTimer = 1.4;
      gameAudio.playMeow('happy');
    }
  }

  public selectOrUnlockSkin(skinId: string): boolean {
    const skin = CHARACTER_SKINS.find((s) => s.id === skinId);
    if (!skin) return false;

    if (!this.saveData.unlockedSkins.includes(skinId)) {
      if (this.saveData.bankFish < skin.cost) {
        return false;
      }
      this.saveData.bankFish -= skin.cost;
      this.saveData.unlockedSkins = [...this.saveData.unlockedSkins, skinId];
      gameAudio.playMilestone();
      this.particles.burst(0, 1.1, 0, 26, 0xfacc15, 5.5, 9, 1.1, 0.75);
    } else {
      gameAudio.playMeow('excited');
    }

    this.saveData.selectedSkinId = skinId;
    persistSaveData(this.saveData);
    this.cat.applySkin(skin);
    this.victoryDanceTimer = 1.6;
    this.emitHud(true);
    return true;
  }

  public toggleMute(): void {
    const next = !gameAudio.isMuted();
    gameAudio.setMuted(next);
    this.saveData.muted = next;
    persistSaveData(this.saveData);
    this.emitHud(true);
  }

  public startRun(): void {
    gameAudio.init();
    gameAudio.playMeow('excited');
    gameAudio.startMusic();

    this.clearEntities();
    this.particles.clear();

    this.status = 'playing';
    this.characterPreviewMode = false;
    this.score = 0;
    this.isNewHighScore = false;
    this.runFish = 0;
    this.distance = 0;
    this.nextMilestone = 250;
    this.maxLives = this.mode === 'lives' ? 3 : 1;
    this.lives = this.maxLives;
    this.crashReason = '';

    this.targetLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.velY = 0;
    this.isGrounded = true;
    this.coyoteTimer = 0;
    this.slideTimer = 0;
    this.laneLean = 0;
    this.speed = 21;
    this.invulnTimer = 0;
    this.bonkTimer = 0;
    this.victoryDanceTimer = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.hitFlash = 0;
    this.bufferedAction = null;

    this.powerTimers = { magnet: 0, rocket: 0, flying: 0, superJump: 0, shield: 0 };
    this.currentBiome = BIOMES[0];
    this.world.reset(this.currentBiome.id);
    this.cat.setFacingFront(false);
    this.cat.root.position.set(0, 0, 0);

    // Seed initial runway with a welcoming row of Golden Fish & first obstacles
    this.nextSpawnZ = -26;
    this.spawnCounter = 0;
    this.spawnFishLine(1, 0.9, -14, 5, 2.2);
    this.ensureSpawnHorizon();

    this.showToast(this.currentBiome.name, this.currentBiome.subtitle, this.currentBiome.accentHex);
    this.emitHud(true);
  }

  public pauseGame(): void {
    if (this.status !== 'playing') return;
    this.status = 'paused';
    gameAudio.stopMusic();
    this.emitHud(true);
  }

  public resumeGame(): void {
    if (this.status !== 'paused') return;
    this.status = 'playing';
    this.lastTimestamp = performance.now();
    gameAudio.startMusic();
    this.emitHud(true);
  }

  public returnToMenu(): void {
    this.clearEntities();
    this.particles.clear();
    gameAudio.stopMusic();
    this.status = 'menu';
    this.characterPreviewMode = false;
    this.currentBiome = BIOMES[0];
    this.world.reset(this.currentBiome.id);
    this.targetLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.velY = 0;
    this.powerTimers = { magnet: 0, rocket: 0, flying: 0, superJump: 0, shield: 0 };
    this.cat.root.position.set(0, 0, 0);
    this.cat.setFacingFront(true);
    this.contactShadow.position.set(0, 0.03, 0);
    this.contactShadow.scale.setScalar(1);
    this.toast = null;
    this.emitHud(true);
  }

  // ===== ENTITY SPAWNING & FAIR PROCEDURAL PATTERNS =====
  private clearEntities(): void {
    for (const o of this.obstacles) this.scene.remove(o.mesh);
    for (const f of this.fishes) this.scene.remove(f.mesh);
    for (const p of this.powerUps) this.scene.remove(p.mesh);
    this.obstacles = [];
    this.fishes = [];
    this.powerUps = [];
  }

  private spawnFishLine(lane: number, y: number, startZ: number, count: number, spacing = 2.3): void {
    for (let i = 0; i < count; i++) {
      const f = this.factory.createGoldenFish(lane, y, startZ - i * spacing);
      this.fishes.push(f);
      this.scene.add(f.mesh);
    }
  }

  private spawnFishArc(lane: number, centerZ: number, peakY: number, count = 5): void {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1); // 0..1
      const z = centerZ + (0.5 - t) * 7.2;
      const y = 0.85 + Math.sin(t * Math.PI) * (peakY - 0.85);
      const f = this.factory.createGoldenFish(lane, y, z);
      this.fishes.push(f);
      this.scene.add(f.mesh);
    }
  }

  private ensureSpawnHorizon(): void {
    const horizonZ = -138;
    while (this.nextSpawnZ > horizonZ) {
      this.spawnNextPattern(this.nextSpawnZ);
      // Gradually tighten spacing as distance grows, always keeping plenty of reaction room
      const difficulty = Math.min(1, this.distance / 2200);
      const baseGap = THREE.MathUtils.lerp(20, 14.5, difficulty);
      this.nextSpawnZ -= baseGap + Math.random() * 4.5;
    }
  }

  private pickBiomeObstacle(allowHeavy: boolean): ObstacleKind {
    const biomeId = this.currentBiome.id;
    const pool: ObstacleKind[] = ['lowBarrier', 'highBarrier', 'woodenBox', 'trafficCone', 'waterPuddle'];
    if (biomeId === 'railway') {
      pool.push('train', 'trainRamp', 'lowBarrier');
    } else if (biomeId === 'fishMarket') {
      pool.push('fishCart', 'fishCart', 'rollingBarrel', 'woodenBox', 'waterPuddle');
    } else if (biomeId === 'city') {
      pool.push('streetLamp', 'trafficCone', 'lowBarrier', 'highBarrier', 'roboDog');
    } else if (biomeId === 'tunnel') {
      pool.push('train', 'highBarrier', 'rollingBarrel', 'waterPuddle');
    } else if (biomeId === 'rooftop') {
      pool.push('woodenBox', 'highBarrier', 'rollingBarrel', 'roboDog');
    } else if (biomeId === 'neonCity') {
      pool.push('roboDog', 'roboDog', 'train', 'streetLamp', 'highBarrier');
    } else {
      // Crazy Streets: ALL wild obstacles mixed!
      pool.push('train', 'trainRamp', 'fishCart', 'rollingBarrel', 'roboDog', 'streetLamp', 'waterPuddle');
    }
    const filtered = allowHeavy ? pool : pool.filter((k) => k !== 'train' && k !== 'trainRamp');
    return filtered[Math.floor(Math.random() * filtered.length)];
  }

  private spawnNextPattern(z: number): void {
    this.spawnCounter++;
    const difficulty = Math.min(1, this.distance / 2000);
    const lanes = [0, 1, 2];

    // Pick 1 guaranteed passable lane (either open or jumpable/slideable)
    const safeLane = lanes[Math.floor(Math.random() * 3)];
    const otherLanes = lanes.filter((l) => l !== safeLane);

    // 25% chance to spawn a dramatic train + ramp convoy!
    const roll = Math.random();
    if (roll < 0.24 && this.spawnCounter > 2) {
      const trainLane = otherLanes[0];
      const useRamp = Math.random() < 0.52;
      const moving = !useRamp && Math.random() < 0.45 + difficulty * 0.35;
      const train = this.factory.createObstacle(useRamp ? 'trainRamp' : 'train', trainLane, z, moving);
      this.obstacles.push(train);
      this.scene.add(train.mesh);

      if (useRamp) {
        // Reward running up the ramp with Golden Fish along the train roof!
        this.spawnFishLine(trainLane, 3.85, z + 2, 5, 2.2);
      }

      // Second obstacle in the other blocked lane at higher difficulty
      if (Math.random() < 0.45 + difficulty * 0.4) {
        const obs2Kind = this.pickBiomeObstacle(false);
        const obs2 = this.factory.createObstacle(obs2Kind, otherLanes[1], z - 1.5, false);
        this.obstacles.push(obs2);
        this.scene.add(obs2.mesh);
      }

      // Golden fish guide trail down the safe lane!
      if (Math.random() < 0.72) {
        this.spawnFishLine(safeLane, 0.9, z + 3, 5, 2.1);
      }
    } else if (roll < 0.44 && this.spawnCounter > 1) {
      // Robo-Dog patrol or Rolling Barrel lane action!
      const specialKind: ObstacleKind = Math.random() < 0.5 ? 'roboDog' : 'rollingBarrel';
      const specialLane = otherLanes[0];
      const sp = this.factory.createObstacle(specialKind, specialLane, z, false);
      this.obstacles.push(sp);
      this.scene.add(sp.mesh);

      const supportKind: ObstacleKind = Math.random() < 0.5 ? 'lowBarrier' : 'highBarrier';
      const sup = this.factory.createObstacle(supportKind, safeLane, z, false);
      this.obstacles.push(sup);
      this.scene.add(sup.mesh);

      if (supportKind === 'lowBarrier') {
        this.spawnFishArc(safeLane, z, 2.9, 5);
      } else {
        this.spawnFishLine(safeLane, 0.75, z + 3, 4, 2.0);
      }
    } else {
      // Classic 1- or 2-lane varied obstacle formation
      const blockCount = Math.random() < 0.4 + difficulty * 0.45 ? 2 : 1;
      for (let i = 0; i < blockCount; i++) {
        const l = otherLanes[i];
        const kind = this.pickBiomeObstacle(false);
        const obs = this.factory.createObstacle(kind, l, z + (i === 1 ? -1.2 : 0), false);
        this.obstacles.push(obs);
        this.scene.add(obs.mesh);
      }

      // Optionally put a jumpable/slideable challenge on the safe lane for fun rhythm
      if (Math.random() < 0.38) {
        const rhythmKind: ObstacleKind =
          Math.random() < 0.4 ? 'lowBarrier' : Math.random() < 0.7 ? 'highBarrier' : 'waterPuddle';
        const rObs = this.factory.createObstacle(rhythmKind, safeLane, z, false);
        this.obstacles.push(rObs);
        this.scene.add(rObs.mesh);
        if (rhythmKind === 'highBarrier') {
          this.spawnFishLine(safeLane, 0.75, z + 3.2, 4, 2.0);
        } else {
          this.spawnFishArc(safeLane, z, 2.8, 5);
        }
      } else {
        this.spawnFishLine(safeLane, 0.9, z + 3.5, 5, 2.15);
      }
    }

    // Spawn a glowing Power-Up periodically!
    if (this.spawnCounter % 5 === 0) {
      const types: PowerUpType[] = ['magnet', 'rocket', 'flying', 'superJump', 'shield'];
      const chosen = types[Math.floor(Math.random() * types.length)];
      const p = this.factory.createPowerUp(chosen, safeLane, 1.3, z - 6.5);
      this.powerUps.push(p);
      this.scene.add(p.mesh);
    }
  }

  // ===== MAIN LOOP =====
  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number): void {
    // Smooth biome sky, fog & lighting transitions
    this.updateBiomeAtmosphere(dt);

    // Toast decay
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.emitHud(true);
      }
    }

    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 3.8);
    }

    if (this.status === 'menu') {
      this.updateMenuShowcase(dt);
      return;
    }

    if (this.status === 'paused') {
      return;
    }

    if (this.status === 'gameover') {
      this.updateGameOverShowcase(dt);
      return;
    }

    // Hitstop freeze frame on heavy impact for juicy tactile game feel!
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateCamera(dt);
      return;
    }

    // ===== PLAYING SIMULATION =====
    // Input buffer window
    if (this.bufferedAction) {
      this.bufferTimer -= dt;
      this.tryExecuteBufferedAction();
      if (this.bufferTimer <= 0) {
        this.bufferedAction = null;
      }
    }

    // Power-up countdowns
    const wasFlying = this.powerTimers.flying > 0;
    (Object.keys(this.powerTimers) as PowerUpType[]).forEach((k) => {
      if (this.powerTimers[k] > 0) {
        this.powerTimers[k] = Math.max(0, this.powerTimers[k] - dt);
      }
    });
    if (wasFlying && this.powerTimers.flying <= 0) {
      // Safe landing invulnerability cushion when Flying Cat ends
      this.invulnTimer = Math.max(this.invulnTimer, 2.0);
    }

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.bonkTimer > 0) this.bonkTimer = Math.max(0, this.bonkTimer - dt);
    if (this.victoryDanceTimer > 0) this.victoryDanceTimer = Math.max(0, this.victoryDanceTimer - dt);

    // Progressive speed ramp + Rocket Paws / Flying Cat boost!
    const baseSpeed = Math.min(44, 21 + this.distance * 0.0115);
    const targetSpeed =
      this.powerTimers.rocket > 0
        ? baseSpeed * 1.65
        : this.powerTimers.flying > 0
          ? baseSpeed * 1.32
          : baseSpeed;
    this.speed = THREE.MathUtils.damp(this.speed, targetSpeed, 5, dt);
    gameAudio.setSpeedFactor(this.speed / 23);

    const dz = this.speed * dt;
    this.distance += dz * 0.42;
    const multiplier = this.powerTimers.rocket > 0 ? 3 : this.powerTimers.flying > 0 ? 2 : 1;
    this.score += dz * 1.45 * multiplier;

    // Biome progression!
    const nextBiome = getBiomeForDistance(this.distance);
    if (nextBiome.id !== this.currentBiome.id) {
      this.currentBiome = nextBiome;
      this.showToast(nextBiome.name, nextBiome.subtitle, nextBiome.accentHex);
      gameAudio.playMilestone();
    }

    // Distance Milestones & Bonus Golden Fish!
    if (this.distance >= this.nextMilestone) {
      const bonusFish = Math.min(100, 20 + Math.floor(this.nextMilestone / 250) * 10);
      this.runFish += bonusFish;
      this.score += bonusFish * 25;
      this.victoryDanceTimer = 0.85;
      this.showToast(
        `${this.nextMilestone}m Milestone!`,
        `+${bonusFish} Bonus Golden Fish`,
        '#FACC15',
      );
      this.particles.burst(this.playerX, this.playerY + 1.5, -1, 24, 0xfacc15, 6.2, 8, 1.15, 0.8);
      gameAudio.playMilestone();
      this.nextMilestone += 250;
    }

    // Scroll world & update spawn cursor
    this.world.update(dt, dz, this.currentBiome);
    this.nextSpawnZ += dz;
    this.ensureSpawnHorizon();

    // Spawn sky trails of Golden Fish while Flying Cat is active!
    if (this.powerTimers.flying > 0) {
      this.flyingSkyFishTimer -= dt;
      if (this.flyingSkyFishTimer <= 0) {
        this.flyingSkyFishTimer = 0.24;
        const fLane = Math.floor(Math.random() * 3);
        const skyFish = this.factory.createGoldenFish(fLane, 4.7, -38);
        this.fishes.push(skyFish);
        this.scene.add(skyFish.mesh);
      }
    }

    // Horizontal lane glide
    const desiredX = LANE_POSITIONS[this.targetLane];
    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, desiredX, 16, dt);
    const vx = (this.playerX - prevX) / dt;
    this.laneLean = THREE.MathUtils.damp(
      this.laneLean,
      THREE.MathUtils.clamp(vx / 13, -1, 1),
      14,
      dt,
    );

    // Determine dynamic ground height (supports train roofs & ramps!)
    const supportY = this.computeSupportHeight();

    // Vertical physics (normal gravity vs Flying Cat smooth hover)
    if (this.powerTimers.flying > 0) {
      this.playerY = THREE.MathUtils.damp(this.playerY, 4.5, 6, dt);
      this.velY = 0;
      this.isGrounded = false;
      this.slideTimer = 0;
    } else {
      const gravity = this.powerTimers.superJump > 0 ? 34 : 37;
      if (!this.isGrounded) {
        this.velY -= gravity * dt;
      }
      this.playerY += this.velY * dt;

      if (this.playerY <= supportY) {
        if (!this.isGrounded && this.velY < -6) {
          this.cat.triggerSquash(-2.8);
          this.particles.burst(this.playerX, supportY + 0.08, 0, 7, 0xe2e8f0, 3.2, 7, 0.75, 0.28);
        }
        this.playerY = supportY;
        this.velY = 0;
        this.isGrounded = true;
        this.coyoteTimer = 0.09;
      } else {
        if (this.isGrounded && this.playerY > supportY + 0.15) {
          this.isGrounded = false;
        }
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }
    }

    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
      if (this.isGrounded && Math.random() < 0.45) {
        this.particles.burst(this.playerX, this.playerY + 0.12, 0.35, 1, 0xdbeafe, 1.8, 3, 0.65, 0.22);
      }
    }

    // Rocket Paws fiery trail particles!
    if (this.powerTimers.rocket > 0 && Math.random() < 0.75) {
      this.particles.burst(this.playerX, this.playerY + 0.35, 0.55, 2, 0xf97316, 2.5, 2, 0.85, 0.24);
    }

    // Update Max 3D Rig + Contact Shadow
    this.cat.root.position.set(this.playerX, this.playerY, 0);
    const animState: CatAnimState =
      this.bonkTimer > 0
        ? 'bonk'
        : this.powerTimers.flying > 0
          ? 'fly'
          : this.slideTimer > 0 && this.isGrounded
            ? 'slide'
            : !this.isGrounded
              ? 'jump'
              : 'run';

    this.cat.update(
      dt,
      animState,
      this.speed,
      this.laneLean,
      getPowerUpVisualState(this.powerTimers),
      this.invulnTimer > 0,
      (stepIdx) => {
        if (this.isGrounded && this.slideTimer <= 0) {
          gameAudio.playFootstep(stepIdx);
        }
      },
    );

    const shadowH = Math.max(0, this.playerY - supportY);
    this.contactShadow.position.set(this.playerX, supportY + 0.035, 0);
    const shadowScale = Math.max(0.35, 1 - shadowH * 0.14);
    this.contactShadow.scale.setScalar(shadowScale);
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity =
      Math.max(0.14, 0.62 - shadowH * 0.1);

    // Update obstacles, fish, power-ups, collisions, particles & camera
    this.updateObstacles(dt, dz);
    this.updateFishes(dt, dz);
    this.updatePowerUps(dt, dz);
    this.particles.update(dt, dz);
    this.updateCamera(dt);

    // Throttled HUD broadcast (~20fps for React counters)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud(false);
    }
  }

  private computeSupportHeight(): number {
    let support = 0;
    for (const obs of this.obstacles) {
      if (obs.smashed || obs.walkableTopY === undefined) continue;
      if (Math.abs(this.playerX - obs.x) > obs.halfW + 0.28) continue;

      if (obs.rampSlope) {
        // Front slope leads smoothly onto the train roof!
        const frontZ = obs.z + obs.halfD;
        const roofStartZ = obs.z + 6.25;
        const backZ = obs.z - 6.25;
        if (0 <= frontZ && 0 >= roofStartZ) {
          const t = THREE.MathUtils.clamp((frontZ - 0) / Math.max(0.1, frontZ - roofStartZ), 0, 1);
          const rampY = t * obs.walkableTopY;
          if (this.playerY >= rampY - 1.1) {
            support = Math.max(support, rampY);
          }
        } else if (0 < roofStartZ && 0 >= backZ) {
          if (this.playerY >= obs.walkableTopY - 0.9) {
            support = Math.max(support, obs.walkableTopY);
          }
        }
      } else {
        if (Math.abs(obs.z) <= obs.halfD + 0.35 && this.playerY >= obs.walkableTopY - 0.65) {
          support = Math.max(support, obs.walkableTopY);
        }
      }
    }
    return support;
  }

  private updateObstacles(dt: number, dz: number): void {
    const playerHalfW = 0.42;
    const playerHalfD = 0.42;
    const playerHeight = this.slideTimer > 0 && this.isGrounded ? 0.9 : 1.65;
    const playerMinY = this.playerY;
    const playerMaxY = this.playerY + playerHeight;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];

      if (obs.smashed) {
        // Comedic launch fly-away when smashed by Rocket Paws or Shield!
        obs.mesh.position.y += 18 * dt;
        obs.mesh.position.z -= 24 * dt;
        obs.mesh.rotation.x += 9 * dt;
        obs.mesh.rotation.z += 7 * dt;
        if (obs.mesh.position.y > 18) {
          this.scene.remove(obs.mesh);
          this.obstacles.splice(i, 1);
        }
        continue;
      }

      obs.z += dz + obs.speedZ * dt;

      // Animated Rolling Barrels
      if (obs.kind === 'rollingBarrel' && obs.spinPart) {
        obs.spinPart.rotation.x += dt * 11;
      }

      // Patrolling Robo-Dog crossing lanes!
      if (obs.kind === 'roboDog' && obs.patrolDir !== undefined && obs.patrolSpeed !== undefined) {
        obs.x += obs.patrolDir * obs.patrolSpeed * dt;
        if (obs.x > LANE_POSITIONS[2]) {
          obs.x = LANE_POSITIONS[2];
          obs.patrolDir = -1;
        } else if (obs.x < LANE_POSITIONS[0]) {
          obs.x = LANE_POSITIONS[0];
          obs.patrolDir = 1;
        }
        if (obs.spinPart) {
          obs.spinPart.rotation.y = obs.patrolDir > 0 ? Math.PI / 2 : -Math.PI / 2;
          obs.spinPart.position.y = Math.abs(Math.sin(performance.now() * 0.015)) * 0.1;
        }
      }

      obs.mesh.position.set(obs.x, obs.y, obs.z);

      // Recycle past camera
      if (obs.z > 16) {
        this.scene.remove(obs.mesh);
        this.obstacles.splice(i, 1);
        continue;
      }

      // Skip collision if flying high, already processed, or safely standing on ramp/roof
      if (obs.hitProcessed || this.powerTimers.flying > 0) continue;

      const zOverlap = Math.abs(obs.z) < obs.halfD + playerHalfD;
      const xOverlap = Math.abs(this.playerX - obs.x) < obs.halfW + playerHalfW;
      if (!zOverlap || !xOverlap) continue;

      // Allow climbing up train ramps smoothly!
      if (obs.rampSlope) {
        const frontZ = obs.z + obs.halfD;
        if (0 <= frontZ + 0.5 && this.playerY >= 0) {
          continue;
        }
      }

      // Standing safely on top of walkable roof/crate
      if (obs.walkableTopY !== undefined && playerMinY >= obs.walkableTopY - 0.52) {
        continue;
      }

      // Vertical AABB overlap check (respects minY for slide-under high barriers!)
      const yOverlap = playerMaxY > obs.minY + 0.05 && playerMinY < obs.height - 0.08;
      if (!yOverlap) continue;

      this.handleObstacleImpact(obs);
    }
  }

  private handleObstacleImpact(obs: ActiveObstacle): void {
    obs.hitProcessed = true;

    // Rocket Paws smashes straight through obstacles for bonus points!
    if (this.powerTimers.rocket > 0) {
      obs.smashed = true;
      this.score += 120;
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.22);
      this.particles.burst(obs.x, 1.2, obs.z, 18, 0xf97316, 7.5, 10, 1.1, 0.55);
      gameAudio.playShieldBreak();
      return;
    }

    // Invulnerability window after taking a hit
    if (this.invulnTimer > 0) {
      obs.smashed = true;
      return;
    }

    // Fish Shield absorbs 1 full collision!
    if (this.powerTimers.shield > 0) {
      this.powerTimers.shield = 0;
      obs.smashed = true;
      this.invulnTimer = 1.4;
      this.hitstopTimer = 0.045;
      this.shakeIntensity = 0.35;
      this.particles.burst(this.playerX, this.playerY + 1.1, 0, 24, 0x38bdf8, 7.0, 9, 1.15, 0.65);
      this.showToast('Fish Shield Saved You!', 'Obstacle blasted away', '#38BDF8');
      gameAudio.playShieldBreak();
      this.emitHud(true);
      return;
    }

    // Water puddle splash sound
    if (obs.kind === 'waterPuddle') {
      gameAudio.playSplash();
      this.particles.burst(this.playerX, 0.4, 0, 20, 0x38bdf8, 6.0, 12, 0.95, 0.55);
    }

    // Lose 1 life!
    this.lives = Math.max(0, this.lives - 1);
    this.hitstopTimer = 0.06;
    this.shakeIntensity = 0.55;
    this.hitFlash = 1.0;

    if (this.lives > 0) {
      // Non-fatal comedic bonk in 3-Lives Mode!
      obs.smashed = true;
      this.bonkTimer = 0.55;
      this.invulnTimer = 2.0;
      this.speed = Math.max(19, this.speed * 0.78);
      this.cat.triggerSquash(-3.8);
      this.particles.burst(this.playerX, this.playerY + 1.2, 0, 20, 0xfacc15, 6.2, 9, 1.0, 0.6);
      this.showToast(`Bonk! ${this.lives} ${this.lives === 1 ? 'Life' : 'Lives'} Left`, `Bumped ${obs.label}`, '#FB7185');
      gameAudio.playCollision(false);
      this.emitHud(true);
    } else {
      // Game Over!
      this.triggerGameOver(obs.label);
    }
  }

  private triggerGameOver(reason: string): void {
    this.status = 'gameover';
    this.crashReason = reason;
    gameAudio.stopMusic();
    gameAudio.playCollision(true);

    this.particles.burst(this.playerX, this.playerY + 1.2, 0, 30, 0xfacc15, 6.8, 10, 1.1, 0.8);
    this.cat.setFacingFront(true);

    const finalScore = Math.floor(this.score);
    const finalDist = Math.floor(this.distance);
    this.isNewHighScore = finalScore > this.saveData.highScore;
    if (this.isNewHighScore) {
      this.saveData.highScore = finalScore;
    }
    if (finalDist > this.saveData.bestDistance) {
      this.saveData.bestDistance = finalDist;
    }
    this.saveData.bankFish += this.runFish;
    persistSaveData(this.saveData);
    this.emitHud(true);
  }

  private updateFishes(dt: number, dz: number): void {
    const magnetOn = this.powerTimers.magnet > 0;
    const now = performance.now() * 0.004;

    for (let i = this.fishes.length - 1; i >= 0; i--) {
      const f = this.fishes[i];
      if (f.collected) continue;

      f.z += dz;

      // Fish Magnet smoothly pulls nearby Golden Fish across all 3 lanes into Max!
      if (magnetOn && f.z > -18 && f.z < 3.5) {
        f.magnetized = true;
      }

      if (f.magnetized) {
        const pull = 18 * dt;
        f.x = THREE.MathUtils.lerp(f.x, this.playerX, Math.min(1, pull));
        f.y = THREE.MathUtils.lerp(f.y, this.playerY + 1.0, Math.min(1, pull));
        f.z = THREE.MathUtils.lerp(f.z, 0, Math.min(1, pull * 1.1));
      }

      f.mesh.position.set(f.x, f.y + Math.sin(now + f.phase) * 0.14, f.z);
      f.mesh.rotation.y += dt * 3.8;

      if (f.z > 10) {
        this.scene.remove(f.mesh);
        this.fishes.splice(i, 1);
        continue;
      }

      const distSq =
        (f.x - this.playerX) ** 2 +
        (f.y - (this.playerY + 0.95)) ** 2 +
        f.z ** 2;
      if (distSq < 1.55) {
        f.collected = true;
        this.scene.remove(f.mesh);
        this.fishes.splice(i, 1);

        this.runFish += 1;
        this.score += 30;
        this.particles.burst(f.x, f.y, f.z, 7, 0xfacc15, 4.2, 6, 0.8, 0.36);
        gameAudio.playFishPickup();
      }
    }
  }

  private updatePowerUps(dt: number, dz: number): void {
    const now = performance.now() * 0.0045;
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i];
      if (p.collected) continue;

      p.z += dz;
      p.mesh.position.set(p.x, p.y + Math.sin(now + p.phase) * 0.2, p.z);
      p.mesh.rotation.y += dt * 2.8;

      if (p.z > 10) {
        this.scene.remove(p.mesh);
        this.powerUps.splice(i, 1);
        continue;
      }

      const distSq =
        (p.x - this.playerX) ** 2 +
        (p.y - (this.playerY + 0.95)) ** 2 +
        p.z ** 2;
      if (distSq < 2.0) {
        p.collected = true;
        this.scene.remove(p.mesh);
        this.powerUps.splice(i, 1);

        const meta = POWERUP_META[p.type];
        this.powerTimers[p.type] = meta.duration;
        this.score += 150;
        this.particles.burst(p.x, p.y, 0, 22, meta.color, 6.2, 8, 1.15, 0.65);
        this.showToast(meta.label + '!', 'Power-Up Activated', meta.hex);
        gameAudio.playPowerUp(p.type);
        this.emitHud(true);
      }
    }
  }

  private updateBiomeAtmosphere(dt: number): void {
    _targetSkyColor.setHex(this.currentBiome.skyColor);
    _targetFogColor.setHex(this.currentBiome.fogColor);
    _targetKeyColor.setHex(this.currentBiome.keyLightColor);
    _targetHemiSky.setHex(this.currentBiome.hemiSkyColor);
    _targetHemiGround.setHex(this.currentBiome.hemiGroundColor);

    const rate = 2.2;
    (this.scene.background as THREE.Color).lerp(_targetSkyColor, 1 - Math.exp(-rate * dt));
    const fog = this.scene.fog as THREE.Fog;
    fog.color.lerp(_targetFogColor, 1 - Math.exp(-rate * dt));
    fog.near = THREE.MathUtils.damp(fog.near, this.currentBiome.fogNear, rate, dt);
    fog.far = THREE.MathUtils.damp(fog.far, this.currentBiome.fogFar, rate, dt);

    this.keyLight.color.lerp(_targetKeyColor, 1 - Math.exp(-rate * dt));
    this.keyLight.intensity = THREE.MathUtils.damp(
      this.keyLight.intensity,
      this.currentBiome.keyLightIntensity,
      rate,
      dt,
    );
    this.hemiLight.color.lerp(_targetHemiSky, 1 - Math.exp(-rate * dt));
    this.hemiLight.groundColor.lerp(_targetHemiGround, 1 - Math.exp(-rate * dt));
    this.hemiLight.intensity = THREE.MathUtils.damp(
      this.hemiLight.intensity,
      this.currentBiome.hemiIntensity,
      rate,
      dt,
    );
  }

  private updateCamera(dt: number): void {
    const isFlying = this.powerTimers.flying > 0;
    const isRocket = this.powerTimers.rocket > 0;

    // Dynamic FOV widening during high speed & Rocket Paws!
    const targetFov = isRocket ? 72 : isFlying ? 66 : THREE.MathUtils.clamp(57 + (this.speed - 21) * 0.42, 57, 68);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    // Decaying camera shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeIntensity > 0.005) {
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 12, dt);
      shakeX = (Math.random() - 0.5) * this.shakeIntensity * 1.4;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity * 1.1;
    }

    _camTargetPos.set(
      this.playerX * 0.62 + shakeX,
      3.55 + this.playerY * 0.62 + (isFlying ? 1.0 : 0) + shakeY,
      isFlying ? 7.6 : isRocket ? 6.4 : 6.9,
    );
    _camTargetLook.set(this.playerX * 0.42, 1.35 + this.playerY * 0.55, -10);

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 10, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 9, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 8, dt);

    this.camLookAt.lerp(_camTargetLook, 1 - Math.exp(-11 * dt));
    this.camera.lookAt(this.camLookAt);

    // Subtle dynamic roll tilt when banking lanes
    this.camera.rotation.z = THREE.MathUtils.damp(this.camera.rotation.z, -this.laneLean * 0.045, 10, dt);
  }

  private updateMenuShowcase(dt: number): void {
    // Gentle atmospheric track drift behind Max so the title world feels alive!
    this.world.update(dt, dt * 6.5, this.currentBiome);
    this.particles.update(dt, dt * 6.5);
    this.menuOrbitAngle += dt * 0.55;

    if (this.victoryDanceTimer > 0) {
      this.victoryDanceTimer = Math.max(0, this.victoryDanceTimer - dt);
    }

    this.cat.setFacingFront(true);
    this.cat.root.position.set(0, 0, 0);
    this.cat.update(
      dt,
      this.victoryDanceTimer > 0 ? 'victoryDance' : 'idle',
      0,
      0,
      { magnet: false, rocket: false, flying: false, superJump: false, shield: false },
      false,
    );

    const orbitX = this.characterPreviewMode
      ? Math.sin(this.menuOrbitAngle * 1.4) * 1.65
      : Math.sin(this.menuOrbitAngle) * 1.15;
    const camZ = this.characterPreviewMode ? 3.9 : 4.9;
    const camY = this.characterPreviewMode ? 1.55 : 1.95;

    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 50, 6, dt);
    this.camera.updateProjectionMatrix();
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, orbitX, 5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camY, 5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 5, dt);

    // Offset lookAt slightly up/left on wide viewports so Title Lockup breathes cleanly
    _camTargetLook.set(0, this.characterPreviewMode ? 0.95 : 1.05, 0);
    this.camLookAt.lerp(_camTargetLook, 1 - Math.exp(-6 * dt));
    this.camera.lookAt(this.camLookAt);
  }

  private updateGameOverShowcase(dt: number): void {
    this.particles.update(dt, 0);
    this.menuOrbitAngle += dt * 0.7;

    // Max settles onto ground for funny dizzy animation (or victory dance if New High Score!)
    this.playerY = THREE.MathUtils.damp(this.playerY, 0, 10, dt);
    this.cat.root.position.set(this.playerX, this.playerY, 0);
    this.cat.setFacingFront(true);
    this.cat.update(
      dt,
      this.isNewHighScore ? 'victoryDance' : 'gameOver',
      0,
      0,
      { magnet: false, rocket: false, flying: false, superJump: false, shield: false },
      false,
    );

    this.contactShadow.position.set(this.playerX, 0.035, 0);
    this.contactShadow.scale.setScalar(1);

    const camX = this.playerX + Math.sin(this.menuOrbitAngle) * 1.25;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 50, 6, dt);
    this.camera.updateProjectionMatrix();
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 1.85, 5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 4.4, 5, dt);
    _camTargetLook.set(this.playerX, 0.95, 0);
    this.camLookAt.lerp(_camTargetLook, 1 - Math.exp(-6 * dt));
    this.camera.lookAt(this.camLookAt);
  }

  private showToast(title: string, subtitle: string, accentHex: string): void {
    this.toast = {
      id: this.toastSeq++,
      title,
      subtitle,
      accentHex,
    };
    this.toastTimer = 2.6;
  }

  private emitHud(force: boolean): void {
    if (!force && this.disposed) return;
    const activePowerUps: ActivePowerUpHud[] = (Object.keys(this.powerTimers) as PowerUpType[])
      .filter((t) => this.powerTimers[t] > 0)
      .map((t) => ({
        type: t,
        label: POWERUP_META[t].label,
        hex: POWERUP_META[t].hex,
        remaining: this.powerTimers[t],
        duration: POWERUP_META[t].duration,
      }));

    const multiplier = this.powerTimers.rocket > 0 ? 3 : this.powerTimers.flying > 0 ? 2 : 1;

    this.onHudUpdate({
      status: this.status,
      mode: this.mode,
      score: Math.floor(this.score),
      highScore: Math.max(this.saveData.highScore, Math.floor(this.score)),
      isNewHighScore: this.isNewHighScore,
      runFish: this.runFish,
      bankFish: this.saveData.bankFish,
      distance: Math.floor(this.distance),
      bestDistance: Math.max(this.saveData.bestDistance, Math.floor(this.distance)),
      speedKmh: Math.round(this.speed * 2.1),
      multiplier,
      lives: this.lives,
      maxLives: this.maxLives,
      biome: this.currentBiome,
      activePowerUps,
      selectedSkinId: this.saveData.selectedSkinId,
      unlockedSkins: this.saveData.unlockedSkins,
      muted: gameAudio.isMuted(),
      toast: this.toast,
      hitFlash: this.hitFlash,
      crashReason: this.crashReason,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    gameAudio.stopMusic();
    this.unbindEvents();
    this.clearEntities();
    this.world.dispose();
    this.factory.dispose();
    this.particles.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
