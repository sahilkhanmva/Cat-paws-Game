import * as THREE from 'three';
import { CatCharacterSkin, PowerUpType } from './types';

export type CatAnimState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'slide'
  | 'fly'
  | 'bonk'
  | 'victoryDance'
  | 'gameOver';

export interface CatPowerVisuals {
  magnet: boolean;
  rocket: boolean;
  flying: boolean;
  superJump: boolean;
  shield: boolean;
}

export class CatCharacterRig {
  public readonly root = new THREE.Group();
  private readonly bodyPivot = new THREE.Group();
  private readonly torsoGroup = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly leftArmPivot = new THREE.Group();
  private readonly rightArmPivot = new THREE.Group();
  private readonly leftLegPivot = new THREE.Group();
  private readonly rightLegPivot = new THREE.Group();
  private readonly tailSegments: THREE.Group[] = [];
  private readonly leftEarPivot = new THREE.Group();
  private readonly rightEarPivot = new THREE.Group();

  // Facial expression parts
  private readonly leftEyeGroup = new THREE.Group();
  private readonly rightEyeGroup = new THREE.Group();
  private readonly leftEyelid: THREE.Mesh;
  private readonly rightEyelid: THREE.Mesh;
  private readonly mouthHappy: THREE.Mesh;
  private readonly mouthSurprised: THREE.Mesh;

  // Power-up visual attachments
  private readonly shieldMesh: THREE.Mesh;
  private readonly leftRocketFlame: THREE.Mesh;
  private readonly rightRocketFlame: THREE.Mesh;
  private readonly wingsGroup = new THREE.Group();
  private readonly leftWingPivot = new THREE.Group();
  private readonly rightWingPivot = new THREE.Group();
  private readonly capeMesh: THREE.Mesh;
  private readonly magnetRing: THREE.Mesh;
  private readonly superJumpRingL: THREE.Mesh;
  private readonly superJumpRingR: THREE.Mesh;
  private readonly dizzyHalo = new THREE.Group();

  // Dynamic skin materials
  private readonly furMat: THREE.MeshStandardMaterial;
  private readonly stripeMat: THREE.MeshStandardMaterial;
  private readonly bellyMat: THREE.MeshStandardMaterial;
  private readonly hoodieMat: THREE.MeshStandardMaterial;
  private readonly hoodieAccentMat: THREE.MeshStandardMaterial;
  private readonly sneakerMat: THREE.MeshStandardMaterial;
  private readonly irisMat: THREE.MeshStandardMaterial;
  private readonly noseMat: THREE.MeshStandardMaterial;

  // Animation timers
  private runPhase = 0;
  private lastStepIndex = -1;
  private blinkTimer = 2.4;
  private blinkAmount = 0;
  private squashY = 1;
  private squashVel = 0;
  private animTime = 0;

  constructor(initialSkin: CatCharacterSkin) {
    this.furMat = new THREE.MeshStandardMaterial({
      color: initialSkin.furColor,
      roughness: 0.72,
      metalness: 0.02,
    });
    this.stripeMat = new THREE.MeshStandardMaterial({
      color: initialSkin.furStripeColor,
      roughness: 0.78,
      metalness: 0.02,
    });
    this.bellyMat = new THREE.MeshStandardMaterial({
      color: initialSkin.bellyColor,
      roughness: 0.75,
      metalness: 0.0,
    });
    this.hoodieMat = new THREE.MeshStandardMaterial({
      color: initialSkin.hoodieColor,
      roughness: 0.58,
      metalness: 0.05,
    });
    this.hoodieAccentMat = new THREE.MeshStandardMaterial({
      color: initialSkin.hoodieAccentColor,
      roughness: 0.5,
      metalness: 0.08,
    });
    this.sneakerMat = new THREE.MeshStandardMaterial({
      color: initialSkin.sneakerColor,
      roughness: 0.34,
      metalness: 0.12,
    });
    this.irisMat = new THREE.MeshStandardMaterial({
      color: initialSkin.eyeColor,
      roughness: 0.14,
      metalness: 0.1,
      emissive: initialSkin.eyeColor,
      emissiveIntensity: 0.18,
    });
    this.noseMat = new THREE.MeshStandardMaterial({
      color: initialSkin.noseColor,
      roughness: 0.35,
      metalness: 0.05,
    });

    const whiteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.05,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x161922,
      roughness: 0.2,
      metalness: 0.15,
    });
    const soleMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.48,
      metalness: 0.04,
    });
    const innerEarMat = new THREE.MeshStandardMaterial({
      color: 0xffadc6,
      roughness: 0.65,
      metalness: 0.0,
    });

    // Root sits at bottom-center (y = 0 at sneaker soles)
    this.root.add(this.bodyPivot);

    // ===== TORSO & BLUE HOODIE =====
    this.torsoGroup.position.set(0, 0.78, 0);
    this.bodyPivot.add(this.torsoGroup);

    const torsoGeo = new THREE.CapsuleGeometry(0.27, 0.34, 8, 16);
    const torsoMesh = new THREE.Mesh(torsoGeo, this.hoodieMat);
    torsoMesh.scale.set(1.06, 1.0, 0.94);
    torsoMesh.castShadow = true;
    this.torsoGroup.add(torsoMesh);

    // White belly patch peeking out from front hoodie opening
    const bellyGeo = new THREE.SphereGeometry(0.22, 16, 14);
    const bellyMesh = new THREE.Mesh(bellyGeo, this.bellyMat);
    bellyMesh.position.set(0, -0.02, 0.13);
    bellyMesh.scale.set(0.82, 1.15, 0.65);
    this.torsoGroup.add(bellyMesh);

    // Hoodie front kangaroo pocket
    const pocketGeo = new THREE.BoxGeometry(0.32, 0.16, 0.1);
    const pocketMesh = new THREE.Mesh(pocketGeo, this.hoodieAccentMat);
    pocketMesh.position.set(0, -0.14, 0.21);
    this.torsoGroup.add(pocketMesh);

    // Hoodie bottom rib hem
    const hemGeo = new THREE.CylinderGeometry(0.28, 0.27, 0.09, 16);
    const hemMesh = new THREE.Mesh(hemGeo, this.hoodieAccentMat);
    hemMesh.position.set(0, -0.24, 0);
    this.torsoGroup.add(hemMesh);

    // Hoodie collar & bunched hood resting behind neck (great silhouette from chase cam!)
    const collarGeo = new THREE.TorusGeometry(0.22, 0.075, 10, 18);
    const collarMesh = new THREE.Mesh(collarGeo, this.hoodieMat);
    collarMesh.rotation.x = Math.PI / 2;
    collarMesh.position.set(0, 0.27, 0);
    this.torsoGroup.add(collarMesh);

    const hoodBackGeo = new THREE.SphereGeometry(0.22, 14, 12);
    const hoodBackMesh = new THREE.Mesh(hoodBackGeo, this.hoodieMat);
    hoodBackMesh.position.set(0, 0.24, -0.18);
    hoodBackMesh.scale.set(1.22, 0.72, 0.85);
    hoodBackMesh.castShadow = true;
    this.torsoGroup.add(hoodBackMesh);

    // Hoodie drawstrings on front
    const stringGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.2, 6);
    const leftString = new THREE.Mesh(stringGeo, whiteMat);
    leftString.position.set(-0.08, 0.13, 0.24);
    leftString.rotation.z = 0.08;
    const rightString = new THREE.Mesh(stringGeo, whiteMat);
    rightString.position.set(0.08, 0.13, 0.24);
    rightString.rotation.z = -0.08;
    this.torsoGroup.add(leftString, rightString);

    // ===== EXPRESSIVE CAT HEAD =====
    this.headGroup.position.set(0, 0.56, 0.02);
    this.torsoGroup.add(this.headGroup);

    // Main head sphere (slightly wider than tall like a Pixar/animated movie cat)
    const headGeo = new THREE.SphereGeometry(0.36, 22, 18);
    const headMesh = new THREE.Mesh(headGeo, this.furMat);
    headMesh.scale.set(1.12, 0.96, 1.0);
    headMesh.castShadow = true;
    this.headGroup.add(headMesh);

    // Fluffy side cheek tufts
    const cheekGeo = new THREE.ConeGeometry(0.11, 0.2, 8);
    const leftCheek = new THREE.Mesh(cheekGeo, this.furMat);
    leftCheek.position.set(-0.38, -0.06, 0.02);
    leftCheek.rotation.z = Math.PI / 2 + 0.25;
    const rightCheek = new THREE.Mesh(cheekGeo, this.furMat);
    rightCheek.position.set(0.38, -0.06, 0.02);
    rightCheek.rotation.z = -Math.PI / 2 - 0.25;
    this.headGroup.add(leftCheek, rightCheek);

    // Tabby forehead stripes (3 bold cute stripes!)
    const stripeGeo = new THREE.CapsuleGeometry(0.026, 0.11, 4, 8);
    for (let i = -1; i <= 1; i++) {
      const stripe = new THREE.Mesh(stripeGeo, this.stripeMat);
      stripe.position.set(i * 0.085, 0.28, 0.17 - Math.abs(i) * 0.03);
      stripe.rotation.x = 0.55;
      stripe.rotation.z = -i * 0.15;
      this.headGroup.add(stripe);
    }

    // Back-of-head tabby stripes (looks awesome from behind while running!)
    for (let i = -1; i <= 1; i++) {
      const bStripe = new THREE.Mesh(stripeGeo, this.stripeMat);
      bStripe.position.set(i * 0.1, 0.18, -0.29);
      bStripe.rotation.x = -0.35;
      bStripe.rotation.z = i * 0.18;
      this.headGroup.add(bStripe);
    }

    // White muzzle puffs
    const muzzleGeo = new THREE.SphereGeometry(0.11, 12, 10);
    const muzzleL = new THREE.Mesh(muzzleGeo, this.bellyMat);
    muzzleL.position.set(-0.075, -0.075, 0.31);
    muzzleL.scale.set(1.05, 0.85, 0.85);
    const muzzleR = new THREE.Mesh(muzzleGeo, this.bellyMat);
    muzzleR.position.set(0.075, -0.075, 0.31);
    muzzleR.scale.set(1.05, 0.85, 0.85);
    this.headGroup.add(muzzleL, muzzleR);

    // Cute small pink triangular nose
    const noseGeo = new THREE.ConeGeometry(0.055, 0.06, 3);
    const noseMesh = new THREE.Mesh(noseGeo, this.noseMat);
    noseMesh.position.set(0, -0.02, 0.375);
    noseMesh.rotation.x = Math.PI / 2;
    noseMesh.rotation.z = Math.PI;
    this.headGroup.add(noseMesh);

    // Mouth expressions (happy grin & surprised O)
    const smileGeo = new THREE.TorusGeometry(0.065, 0.014, 6, 14, Math.PI);
    this.mouthHappy = new THREE.Mesh(smileGeo, darkMat);
    this.mouthHappy.position.set(0, -0.105, 0.355);
    this.mouthHappy.rotation.z = Math.PI;
    this.headGroup.add(this.mouthHappy);

    const oMouthGeo = new THREE.SphereGeometry(0.055, 10, 10);
    this.mouthSurprised = new THREE.Mesh(oMouthGeo, darkMat);
    this.mouthSurprised.position.set(0, -0.135, 0.345);
    this.mouthSurprised.scale.set(0.95, 1.25, 0.6);
    this.mouthSurprised.visible = false;
    this.headGroup.add(this.mouthSurprised);

    // Whiskers (3 per side)
    const whiskerGeo = new THREE.CylinderGeometry(0.006, 0.003, 0.24, 5);
    for (const side of [-1, 1]) {
      for (let w = -1; w <= 1; w++) {
        const whisker = new THREE.Mesh(whiskerGeo, whiteMat);
        whisker.position.set(side * 0.24, -0.07 + w * 0.032, 0.28);
        whisker.rotation.z = side * (Math.PI / 2 + w * 0.16);
        whisker.rotation.y = -side * 0.22;
        this.headGroup.add(whisker);
      }
    }

    // Big expressive green eyes with specular catchlights + eyelids
    const buildEye = (side: -1 | 1, group: THREE.Group): THREE.Mesh => {
      group.position.set(side * 0.145, 0.075, 0.285);
      group.rotation.y = side * 0.18;
      this.headGroup.add(group);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 14), whiteMat);
      sclera.scale.set(0.95, 1.12, 0.65);
      group.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 14), this.irisMat);
      iris.position.set(0, 0, 0.048);
      iris.scale.set(0.92, 1.08, 0.55);
      group.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), darkMat);
      pupil.position.set(0, 0, 0.075);
      pupil.scale.set(0.82, 1.1, 0.45);
      group.add(pupil);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), whiteMat);
      glint.position.set(0.024, 0.032, 0.095);
      group.add(glint);

      const lidGeo = new THREE.SphereGeometry(0.122, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
      const lid = new THREE.Mesh(lidGeo, this.furMat);
      lid.scale.set(0.96, 1.12, 0.72);
      lid.rotation.x = -Math.PI * 0.48;
      group.add(lid);
      return lid;
    };

    this.leftEyelid = buildEye(-1, this.leftEyeGroup);
    this.rightEyelid = buildEye(1, this.rightEyeGroup);

    // Pointed cat ears with pink inner triangles
    const buildEar = (side: -1 | 1, pivot: THREE.Group) => {
      pivot.position.set(side * 0.24, 0.29, -0.02);
      pivot.rotation.z = -side * 0.26;
      this.headGroup.add(pivot);

      const outerEar = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.28, 4), this.furMat);
      outerEar.position.set(0, 0.11, 0);
      outerEar.rotation.y = Math.PI / 4;
      outerEar.castShadow = true;
      pivot.add(outerEar);

      const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.18, 4), innerEarMat);
      innerEar.position.set(0, 0.09, 0.045);
      innerEar.rotation.y = Math.PI / 4;
      pivot.add(innerEar);
    };
    buildEar(-1, this.leftEarPivot);
    buildEar(1, this.rightEarPivot);

    // ===== ARMS (HOODIE SLEEVES + FLUFFY PAWS) =====
    const buildArm = (side: -1 | 1, pivot: THREE.Group) => {
      pivot.position.set(side * 0.34, 0.19, 0);
      this.torsoGroup.add(pivot);

      const sleeve = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.088, 0.22, 6, 10),
        this.hoodieMat,
      );
      sleeve.position.set(0, -0.14, 0);
      sleeve.castShadow = true;
      pivot.add(sleeve);

      const cuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.092, 0.088, 0.06, 10),
        this.hoodieAccentMat,
      );
      cuff.position.set(0, -0.26, 0);
      pivot.add(cuff);

      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), this.furMat);
      paw.position.set(0, -0.34, 0.02);
      paw.scale.set(0.95, 0.85, 1.08);
      pivot.add(paw);
    };
    buildArm(-1, this.leftArmPivot);
    buildArm(1, this.rightArmPivot);

    // ===== LEGS & RED SNEAKERS =====
    const buildLeg = (side: -1 | 1, pivot: THREE.Group): THREE.Mesh => {
      pivot.position.set(side * 0.155, 0.52, 0);
      this.bodyPivot.add(pivot);

      // Cute shorts/furry upper leg
      const legMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.092, 0.2, 6, 10),
        this.furMat,
      );
      legMesh.position.set(0, -0.16, 0);
      legMesh.castShadow = true;
      pivot.add(legMesh);

      // Stylized chunky red sneaker!
      const sneakerGroup = new THREE.Group();
      sneakerGroup.position.set(0, -0.39, 0.06);
      pivot.add(sneakerGroup);

      const shoeUpper = new THREE.Mesh(
        new THREE.BoxGeometry(0.21, 0.14, 0.34),
        this.sneakerMat,
      );
      shoeUpper.position.set(0, 0.01, 0.02);
      shoeUpper.castShadow = true;
      sneakerGroup.add(shoeUpper);

      const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), whiteMat);
      toeCap.position.set(0, -0.005, 0.17);
      toeCap.scale.set(1.0, 0.66, 0.85);
      sneakerGroup.add(toeCap);

      const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.055, 0.39), soleMat);
      shoeSole.position.set(0, -0.075, 0.035);
      sneakerGroup.add(shoeSole);

      const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.08), whiteMat);
      tongue.position.set(0, 0.08, 0.06);
      tongue.rotation.x = -0.35;
      sneakerGroup.add(tongue);

      // Rocket Paw Jet Cone (attached to heel)
      const flameMat = new THREE.MeshBasicMaterial({
        color: 0xff6b00,
        transparent: true,
        opacity: 0.92,
      });
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 8), flameMat);
      flame.position.set(0, -0.01, -0.36);
      flame.rotation.x = -Math.PI / 2;
      flame.visible = false;
      sneakerGroup.add(flame);

      return flame;
    };

    this.leftRocketFlame = buildLeg(-1, this.leftLegPivot);
    this.rightRocketFlame = buildLeg(1, this.rightLegPivot);

    // Super Jump glowing spring rings under sneakers
    const jumpRingMat = new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      transparent: true,
      opacity: 0.85,
    });
    this.superJumpRingL = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 8, 16), jumpRingMat);
    this.superJumpRingL.rotation.x = Math.PI / 2;
    this.superJumpRingL.position.set(0, -0.49, 0.08);
    this.superJumpRingL.visible = false;
    this.leftLegPivot.add(this.superJumpRingL);

    this.superJumpRingR = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 8, 16), jumpRingMat);
    this.superJumpRingR.rotation.x = Math.PI / 2;
    this.superJumpRingR.position.set(0, -0.49, 0.08);
    this.superJumpRingR.visible = false;
    this.rightLegPivot.add(this.superJumpRingR);

    // ===== ARTICULATED 4-SEGMENT FLUFFY TAIL =====
    let parentTail: THREE.Object3D = this.torsoGroup;
    for (let i = 0; i < 4; i++) {
      const segPivot = new THREE.Group();
      if (i === 0) {
        segPivot.position.set(0, -0.18, -0.24);
        segPivot.rotation.x = 0.65;
      } else {
        segPivot.position.set(0, 0, -0.2);
      }
      const radius = i === 3 ? 0.072 : 0.062 - i * 0.004;
      const mat = i === 3 ? this.bellyMat : i % 2 === 1 ? this.stripeMat : this.furMat;
      const segMesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, 0.16, 6, 8), mat);
      segMesh.rotation.x = Math.PI / 2;
      segMesh.position.set(0, 0, -0.1);
      segMesh.castShadow = true;
      segPivot.add(segMesh);
      parentTail.add(segPivot);
      this.tailSegments.push(segPivot);
      parentTail = segPivot;
    }

    // ===== POWER-UP VISUAL ATTACHMENTS =====
    // 1. Fish Shield translucent energy dome (zero extra transmission pass for silky 60fps)
    const shieldMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0xfacc15,
      emissiveIntensity: 0.35,
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1.08, 22, 18), shieldMat);
    this.shieldMesh.position.set(0, 0.96, 0);
    this.shieldMesh.renderOrder = 5;
    this.shieldMesh.visible = false;
    this.root.add(this.shieldMesh);

    // 2. Flying Cat Aero Wings + Hero Cape
    this.wingsGroup.position.set(0, 0.15, -0.26);
    this.wingsGroup.visible = false;
    this.torsoGroup.add(this.wingsGroup);

    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.4,
      roughness: 0.25,
      metalness: 0.35,
    });
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(0.45, 0.35, 0.95, 0.22);
    wingShape.quadraticCurveTo(0.75, -0.18, 0.22, -0.24);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 2,
    });

    const rightWingMesh = new THREE.Mesh(wingGeo, wingMat);
    this.rightWingPivot.position.set(0.14, 0, 0);
    this.rightWingPivot.add(rightWingMesh);
    this.wingsGroup.add(this.rightWingPivot);

    const leftWingMesh = new THREE.Mesh(wingGeo, wingMat);
    leftWingMesh.scale.x = -1;
    this.leftWingPivot.position.set(-0.14, 0, 0);
    this.leftWingPivot.add(leftWingMesh);
    this.wingsGroup.add(this.leftWingPivot);

    const capeMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    this.capeMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.95), capeMat);
    this.capeMesh.position.set(0, -0.35, -0.12);
    this.capeMesh.rotation.x = 0.65;
    this.wingsGroup.add(this.capeMesh);

    // 3. Fish Magnet orbiting energy ring
    const magnetMat = new THREE.MeshBasicMaterial({
      color: 0xf472b6,
      transparent: true,
      opacity: 0.72,
    });
    this.magnetRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.04, 8, 28), magnetMat);
    this.magnetRing.rotation.x = Math.PI / 2;
    this.magnetRing.position.set(0, 0.9, 0);
    this.magnetRing.visible = false;
    this.root.add(this.magnetRing);

    // 4. Funny Dizzy Stars Halo (bonk & game over!)
    this.dizzyHalo.position.set(0, 0.55, 0);
    this.dizzyHalo.visible = false;
    this.headGroup.add(this.dizzyHalo);
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.7,
    });
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), starMat);
      star.position.set(Math.cos(angle) * 0.42, 0, Math.sin(angle) * 0.42);
      this.dizzyHalo.add(star);
    }

    // Orient Max so he faces -Z (down the track) during gameplay
    this.bodyPivot.rotation.y = Math.PI;
  }

  public applySkin(skin: CatCharacterSkin): void {
    this.furMat.color.setHex(skin.furColor);
    this.stripeMat.color.setHex(skin.furStripeColor);
    this.bellyMat.color.setHex(skin.bellyColor);
    this.hoodieMat.color.setHex(skin.hoodieColor);
    this.hoodieAccentMat.color.setHex(skin.hoodieAccentColor);
    this.sneakerMat.color.setHex(skin.sneakerColor);
    this.irisMat.color.setHex(skin.eyeColor);
    this.irisMat.emissive.setHex(skin.eyeColor);
    this.noseMat.color.setHex(skin.noseColor);
  }

  public triggerSquash(impulse: number): void {
    this.squashVel += impulse;
  }

  public setFacingFront(front: boolean): void {
    // front=true faces +Z (towards camera in menu showcase), front=false faces -Z (running down track)
    this.bodyPivot.rotation.y = front ? 0 : Math.PI;
  }

  public update(
    dt: number,
    state: CatAnimState,
    runSpeed: number,
    laneLean: number,
    powerVisuals: CatPowerVisuals,
    invulnBlink: boolean,
    onFootstep?: (stepIdx: number) => void,
  ): void {
    this.animTime += dt;

    // Springy squash & stretch recovery
    const springK = 140;
    const damp = 14;
    const force = (1 - this.squashY) * springK - this.squashVel * damp;
    this.squashVel += force * dt;
    this.squashY = THREE.MathUtils.clamp(this.squashY + this.squashVel * dt, 0.72, 1.32);
    const invSquash = 1 / Math.sqrt(this.squashY);

    // Blinking & facial expressions
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 2.2 + Math.random() * 2.6;
      this.blinkAmount = 1;
    }
    this.blinkAmount = Math.max(0, this.blinkAmount - dt * 7.5);

    const isSurprised = state === 'jump' || state === 'bonk' || state === 'gameOver';
    this.mouthHappy.visible = !isSurprised;
    this.mouthSurprised.visible = isSurprised;

    const lidClose =
      state === 'victoryDance'
        ? 0.45
        : state === 'bonk' || state === 'gameOver'
          ? 0.38
          : Math.sin(this.blinkAmount * Math.PI) * 0.92;
    this.leftEyelid.rotation.x = -Math.PI * 0.48 + lidClose * 0.95;
    this.rightEyelid.rotation.x = -Math.PI * 0.48 + lidClose * 0.95;

    // Invulnerability visibility blink after non-fatal bonk
    this.bodyPivot.visible = !invulnBlink || Math.floor(this.animTime * 18) % 2 === 0;

    // Reset base pose smoothly before applying state pose
    let targetBodyY = 0;
    let targetBodyRotX = 0;
    let targetBodyRotZ = -laneLean * 0.32;
    let targetScaleY = this.squashY;
    let targetScaleXZ = invSquash;

    if (state === 'idle') {
      const breathe = Math.sin(this.animTime * 3.1);
      targetBodyY = Math.max(0, breathe * 0.03);
      this.torsoGroup.rotation.x = 0.04;
      this.torsoGroup.rotation.y = Math.sin(this.animTime * 1.4) * 0.1;
      this.headGroup.rotation.y = Math.sin(this.animTime * 1.6) * 0.16;
      this.headGroup.rotation.z = Math.sin(this.animTime * 2.1) * 0.07;
      this.headGroup.rotation.x = 0;

      // Cute occasional paw wave in menu
      const waveCycle = this.animTime % 4.2;
      if (waveCycle > 2.6 && waveCycle < 3.8) {
        this.rightArmPivot.rotation.z = -2.35 + Math.sin(this.animTime * 15) * 0.35;
        this.rightArmPivot.rotation.x = -0.3;
      } else {
        this.rightArmPivot.rotation.z = THREE.MathUtils.damp(this.rightArmPivot.rotation.z, -0.18, 8, dt);
        this.rightArmPivot.rotation.x = THREE.MathUtils.damp(this.rightArmPivot.rotation.x, 0.08, 8, dt);
      }
      this.leftArmPivot.rotation.z = 0.18;
      this.leftArmPivot.rotation.x = -0.05;
      this.leftLegPivot.rotation.x = 0;
      this.rightLegPivot.rotation.x = 0;
    } else if (state === 'run') {
      const strideRate = THREE.MathUtils.clamp(runSpeed * 0.48, 10, 22);
      this.runPhase += dt * strideRate;
      const swing = Math.sin(this.runPhase);
      const bounce = Math.abs(Math.cos(this.runPhase));

      // Trigger crisp footstep callback on zero-crossings
      const stepIdx = Math.floor(this.runPhase / Math.PI);
      if (stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        onFootstep?.(stepIdx);
      }

      targetBodyY = bounce * 0.14;
      targetBodyRotX = powerVisuals.rocket ? 0.36 : 0.18;
      this.torsoGroup.rotation.x = 0.06;
      this.torsoGroup.rotation.y = swing * 0.16;
      this.headGroup.rotation.y = -laneLean * 0.22;
      this.headGroup.rotation.z = laneLean * 0.14;
      this.headGroup.rotation.x = -0.08;

      this.leftLegPivot.rotation.x = swing * 1.08;
      this.rightLegPivot.rotation.x = -swing * 1.08;
      this.leftArmPivot.rotation.x = -swing * 1.15;
      this.rightArmPivot.rotation.x = swing * 1.15;
      this.leftArmPivot.rotation.z = 0.22;
      this.rightArmPivot.rotation.z = -0.22;
    } else if (state === 'jump') {
      targetBodyRotX = -0.14;
      this.torsoGroup.rotation.x = 0.12;
      this.torsoGroup.rotation.y = 0;
      this.headGroup.rotation.x = -0.18;
      this.headGroup.rotation.y = -laneLean * 0.25;
      this.headGroup.rotation.z = 0;

      // Athletic tucked jump pose
      this.leftLegPivot.rotation.x = -0.78;
      this.rightLegPivot.rotation.x = 0.55;
      this.leftArmPivot.rotation.x = -1.65;
      this.rightArmPivot.rotation.x = -1.45;
      this.leftArmPivot.rotation.z = 0.55;
      this.rightArmPivot.rotation.z = -0.55;
    } else if (state === 'slide') {
      // Low baseball belly-slide pose to zip smoothly under high barriers!
      targetBodyY = -0.34;
      targetBodyRotX = -1.12;
      targetScaleY = 0.72;
      targetScaleXZ = 1.14;
      this.torsoGroup.rotation.x = 0.2;
      this.torsoGroup.rotation.y = 0;
      this.headGroup.rotation.x = 0.65;
      this.headGroup.rotation.y = 0;
      this.leftLegPivot.rotation.x = -0.25;
      this.rightLegPivot.rotation.x = 0.45;
      this.leftArmPivot.rotation.x = 0.85;
      this.rightArmPivot.rotation.x = 0.85;
      this.leftArmPivot.rotation.z = 0.45;
      this.rightArmPivot.rotation.z = -0.45;
    } else if (state === 'fly') {
      // Superman Flying Cat pose!
      targetBodyY = Math.sin(this.animTime * 6) * 0.14;
      targetBodyRotX = 1.05;
      targetBodyRotZ = -laneLean * 0.52;
      this.torsoGroup.rotation.x = 0;
      this.headGroup.rotation.x = -0.75;
      this.headGroup.rotation.y = -laneLean * 0.25;
      this.leftArmPivot.rotation.x = -2.65;
      this.rightArmPivot.rotation.x = -2.65;
      this.leftArmPivot.rotation.z = 0.15;
      this.rightArmPivot.rotation.z = -0.15;
      this.leftLegPivot.rotation.x = 0.28 + Math.sin(this.animTime * 10) * 0.15;
      this.rightLegPivot.rotation.x = 0.28 - Math.sin(this.animTime * 10) * 0.15;
    } else if (state === 'bonk') {
      // Comedic recoil stumble!
      targetBodyRotX = -0.42;
      targetBodyRotZ = Math.sin(this.animTime * 28) * 0.28;
      this.headGroup.rotation.z = Math.sin(this.animTime * 24) * 0.32;
      this.leftArmPivot.rotation.z = 1.25;
      this.rightArmPivot.rotation.z = -1.25;
      this.leftArmPivot.rotation.x = -0.8;
      this.rightArmPivot.rotation.x = -0.8;
    } else if (state === 'victoryDance') {
      // Joyful victory groove!
      const groove = Math.sin(this.animTime * 9.5);
      targetBodyY = Math.abs(groove) * 0.24;
      targetBodyRotZ = groove * 0.18;
      this.torsoGroup.rotation.y = groove * 0.35;
      this.headGroup.rotation.z = -groove * 0.22;
      this.headGroup.rotation.y = groove * 0.25;
      this.leftArmPivot.rotation.z = 1.6 + groove * 0.65;
      this.rightArmPivot.rotation.z = -1.6 + groove * 0.65;
      this.leftArmPivot.rotation.x = -0.4;
      this.rightArmPivot.rotation.x = -0.4;
      this.leftLegPivot.rotation.x = groove * 0.45;
      this.rightLegPivot.rotation.x = -groove * 0.45;
    } else if (state === 'gameOver') {
      // Hilarious dazed sit-down rubbing head with orbiting dizzy stars!
      targetBodyY = -0.26;
      targetBodyRotX = -0.35;
      targetBodyRotZ = Math.sin(this.animTime * 4.5) * 0.14;
      this.torsoGroup.rotation.y = Math.sin(this.animTime * 2.5) * 0.18;
      this.headGroup.rotation.z = Math.sin(this.animTime * 5.2) * 0.26;
      this.headGroup.rotation.x = 0.18;
      // Right paw rubbing head, left paw flopped out
      this.rightArmPivot.rotation.z = -2.15;
      this.rightArmPivot.rotation.x = -0.55 + Math.sin(this.animTime * 8) * 0.18;
      this.leftArmPivot.rotation.z = 0.72;
      this.leftArmPivot.rotation.x = 0.3;
      // Legs kicked forward sitting on ground
      this.leftLegPivot.rotation.x = -1.22;
      this.rightLegPivot.rotation.x = -1.12;
    }

    // Apply smoothed body transforms
    this.bodyPivot.position.y = THREE.MathUtils.damp(this.bodyPivot.position.y, targetBodyY, 16, dt);
    this.bodyPivot.rotation.x = THREE.MathUtils.damp(this.bodyPivot.rotation.x, targetBodyRotX, 14, dt);
    this.bodyPivot.rotation.z = THREE.MathUtils.damp(this.bodyPivot.rotation.z, targetBodyRotZ, 16, dt);
    this.bodyPivot.scale.set(
      THREE.MathUtils.damp(this.bodyPivot.scale.x, targetScaleXZ, 16, dt),
      THREE.MathUtils.damp(this.bodyPivot.scale.y, targetScaleY, 16, dt),
      THREE.MathUtils.damp(this.bodyPivot.scale.z, targetScaleXZ, 16, dt),
    );

    // Cute ear twitch & momentum sweep
    const earSweep = state === 'jump' || state === 'fly' ? 0.35 : 0;
    const twitch = Math.sin(this.animTime * 2.3) > 0.96 ? 0.18 : 0;
    this.leftEarPivot.rotation.x = -earSweep;
    this.rightEarPivot.rotation.x = -earSweep;
    this.leftEarPivot.rotation.z = 0.26 + twitch;
    this.rightEarPivot.rotation.z = -0.26 - twitch;

    // Dynamic articulated S-curve tail wave!
    const tailFreq = state === 'run' ? 9.5 : state === 'victoryDance' ? 12 : 4.2;
    const tailAmp = state === 'gameOver' ? 0.08 : 0.28;
    for (let i = 0; i < this.tailSegments.length; i++) {
      const seg = this.tailSegments[i];
      seg.rotation.y =
        Math.sin(this.animTime * tailFreq - i * 0.75) * tailAmp + laneLean * 0.18;
      seg.rotation.x =
        (i === 0 ? 0.62 : 0.18) + Math.cos(this.animTime * (tailFreq * 0.6) - i * 0.5) * 0.09;
    }

    // Power-up visuals
    this.shieldMesh.visible = powerVisuals.shield;
    if (powerVisuals.shield) {
      this.shieldMesh.rotation.y += dt * 1.4;
      const pulse = 1 + Math.sin(this.animTime * 6) * 0.03;
      this.shieldMesh.scale.setScalar(pulse);
    }

    this.leftRocketFlame.visible = powerVisuals.rocket;
    this.rightRocketFlame.visible = powerVisuals.rocket;
    if (powerVisuals.rocket) {
      const flicker = 0.85 + Math.sin(this.animTime * 42) * 0.35;
      this.leftRocketFlame.scale.set(1, flicker, 1);
      this.rightRocketFlame.scale.set(1, flicker * 1.05, 1);
    }

    this.wingsGroup.visible = powerVisuals.flying;
    if (powerVisuals.flying) {
      const flap = Math.sin(this.animTime * 16) * 0.42;
      this.leftWingPivot.rotation.y = -0.25 + flap;
      this.rightWingPivot.rotation.y = 0.25 - flap;
      this.capeMesh.rotation.x = 0.72 + Math.sin(this.animTime * 18) * 0.15;
    }

    this.magnetRing.visible = powerVisuals.magnet;
    if (powerVisuals.magnet) {
      this.magnetRing.rotation.z += dt * 4.5;
      this.magnetRing.position.y = 0.85 + Math.sin(this.animTime * 7) * 0.16;
    }

    this.superJumpRingL.visible = powerVisuals.superJump;
    this.superJumpRingR.visible = powerVisuals.superJump;

    // Dizzy halo on bonk or gameOver
    const showDizzy = state === 'bonk' || state === 'gameOver';
    this.dizzyHalo.visible = showDizzy;
    if (showDizzy) {
      this.dizzyHalo.rotation.y += dt * 5.2;
      this.dizzyHalo.position.y = 0.54 + Math.sin(this.animTime * 6) * 0.04;
    }
  }
}

export function getPowerUpVisualState(timers: Record<PowerUpType, number>): CatPowerVisuals {
  return {
    magnet: timers.magnet > 0,
    rocket: timers.rocket > 0,
    flying: timers.flying > 0,
    superJump: timers.superJump > 0,
    shield: timers.shield > 0,
  };
}
