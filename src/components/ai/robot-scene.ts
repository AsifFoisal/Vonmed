import * as THREE from "three";

export type RobotAction = "idle" | "wave" | "scan";

export interface DoctorRobotOptions {
  /** Read on every animation frame so React can drive idle/wave/scan. */
  getAction?: () => RobotAction;
}

/**
 * Mounts the 3D "Medi-Bot" doctor robot into a container element and returns a
 * cleanup function. The scene is self-contained: sizing follows the container
 * (ResizeObserver), pointer look-at follows the mouse across the viewport, and
 * animation loops only while the component is mounted.
 */
export function mountDoctorRobot(
  container: HTMLElement,
  options: DoctorRobotOptions = {}
): () => void {
  const getAction = options.getAction ?? (() => "idle" as RobotAction);

  // ==========================================
  // 1. SCENE, CAMERA & RENDERER SETUP
  // ==========================================
  const scene = new THREE.Scene();
  scene.background = null;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.25, 9.6);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.pointerEvents = "none";
  container.appendChild(renderer.domElement);

  const updateSize = () => {
    const width = Math.max(1, container.clientWidth || 180);
    const height = Math.max(1, container.clientHeight || 180);
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  updateSize();
  const resizeObserver = new ResizeObserver(updateSize);
  resizeObserver.observe(container);

  // ==========================================
  // 2. LIGHTING (BRIGHT, CLEAN STUDIO + SOFT SHADING)
  // ==========================================
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xb8d4dc, 1.05);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
  keyLight.position.set(3.5, 6.5, 7.0);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd9fff3, 0.55);
  rimLight.position.set(-4.5, 3.0, -5.0);
  scene.add(rimLight);

  // ==========================================
  // 3. COLOR PALETTE & MATERIALS (EXACT MATCH)
  // ==========================================
  const INK_COLOR = 0x21242b; // Thick dark charcoal-black outlines
  const WHITE_SHELL = 0xf4f7fa; // Clean robot white
  const COOL_SHADOW = 0xcad6e2; // Cool blue-grey panel & underside shading
  const DARK_SLATE = 0x454e5e; // Dark grey-blue wheel & claw hands
  const MINT_EAR = 0x1fc792; // Mint-emerald side ear domes
  const MIRROR_OUTER = 0xbec7d4; // Silver-grey doctor head mirror outer disc
  const MIRROR_INNER = 0xdce4ee; // Lighter silver inner ring
  const KIT_RED = 0xdc2626; // Bright medical red first-aid box

  function createBodyMaterial(hexColor: number, roughness = 0.38) {
    return new THREE.MeshStandardMaterial({
      color: hexColor,
      roughness,
      metalness: 0.04,
    });
  }

  const whiteMat = createBodyMaterial(WHITE_SHELL, 0.35);
  const greyPanelMat = createBodyMaterial(COOL_SHADOW, 0.42);
  const darkSlateMat = createBodyMaterial(DARK_SLATE, 0.42);
  const mintEarMat = createBodyMaterial(MINT_EAR, 0.32);
  const mirrorOuterMat = createBodyMaterial(MIRROR_OUTER, 0.28);
  const mirrorInnerMat = createBodyMaterial(MIRROR_INNER, 0.25);
  const kitRedMat = createBodyMaterial(KIT_RED, 0.35);

  // Inverted-hull thick ink outline helper so the 3D robot retains the bold
  // illustration look from any angle.
  const inkOutlineMat = new THREE.MeshBasicMaterial({
    color: INK_COLOR,
    side: THREE.BackSide,
  });

  function attachUniformInkOutline(mesh: THREE.Mesh, offset = 0.045) {
    // Compute world-aware scale approximation based on bounding box.
    mesh.geometry.computeBoundingBox();
    const bb = mesh.geometry.boundingBox;
    const sx = Math.max(0.1, (bb?.max.x ?? 1) - (bb?.min.x ?? 0));
    const sy = Math.max(0.1, (bb?.max.y ?? 1) - (bb?.min.y ?? 0));
    const sz = Math.max(0.1, (bb?.max.z ?? 1) - (bb?.min.z ?? 0));

    const outline = new THREE.Mesh(mesh.geometry, inkOutlineMat);
    outline.scale.set(
      1 + (offset * 2) / sx,
      1 + (offset * 2) / sy,
      1 + (offset * 2) / sz
    );
    mesh.add(outline);
    return outline;
  }

  // Helper for rounded box geometry.
  function createRoundedBoxGeometry(
    width: number,
    height: number,
    depth: number,
    radius: number,
    segments = 4
  ) {
    const shape = new THREE.Shape();
    const r = Math.min(radius, width / 2 - 0.001, height / 2 - 0.001);
    const w = width / 2 - r;
    const h = height / 2 - r;

    shape.absarc(w, h, r, 0, Math.PI / 2, false);
    shape.absarc(-w, h, r, Math.PI / 2, Math.PI, false);
    shape.absarc(-w, -h, r, Math.PI, Math.PI * 1.5, false);
    shape.absarc(w, -h, r, Math.PI * 1.5, Math.PI * 2, false);

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.01, depth - r * 2),
      bevelEnabled: true,
      bevelSegments: segments,
      steps: 1,
      bevelSize: r,
      bevelThickness: r,
      curveSegments: segments,
    });
    geom.center();
    return geom;
  }

  // ==========================================
  // 4. BUILD THE EXACT 3D DOCTOR ROBOT
  // ==========================================
  const robotRoot = new THREE.Group();
  robotRoot.position.set(0, 0.12, 0);
  scene.add(robotRoot);

  // ------------------------------------------
  // A. HEAD GROUP (Wide rounded white helmet + Mint ear domes + Forehead Mirror + Face)
  // ------------------------------------------
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0);
  robotRoot.add(headGroup);

  // Main wide rounded oblate head shell (wider horizontally like the 2D art).
  const headGeom = new THREE.SphereGeometry(1.0, 48, 36);
  headGeom.scale(1.22, 0.94, 0.94);
  const headMesh = new THREE.Mesh(headGeom, whiteMat);
  attachUniformInkOutline(headMesh, 0.056);
  headGroup.add(headMesh);

  // Subtle lower-chin cool grey shadow band hugging the bottom curve.
  const chinShadowGeom = new THREE.SphereGeometry(
    1.003,
    48,
    24,
    0,
    Math.PI * 2,
    Math.PI * 0.67,
    Math.PI * 0.33
  );
  chinShadowGeom.scale(1.22, 0.94, 0.94);
  const chinShadowMesh = new THREE.Mesh(chinShadowGeom, greyPanelMat);
  headGroup.add(chinShadowMesh);

  // Vertical recessed panel seam lines on the upper forehead.
  function createForeheadSeam(side: number) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.56, 0.76, 0.25),
      new THREE.Vector3(side * 0.72, 0.52, 0.56),
      new THREE.Vector3(side * 0.76, 0.22, 0.68),
    ]);
    const tubeGeom = new THREE.TubeGeometry(curve, 20, 0.016, 8, false);
    return new THREE.Mesh(tubeGeom, new THREE.MeshBasicMaterial({ color: INK_COLOR }));
  }
  headGroup.add(createForeheadSeam(-1));
  headGroup.add(createForeheadSeam(1));

  // Mint-green side ear domes with bold ink rings (left & right).
  function createEarUnit(side: number) {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 1.15, 0.08, 0.02);
    earGroup.rotation.y = side * (Math.PI / 2);

    // Outer white/grey ear housing collar.
    const housingGeom = new THREE.CylinderGeometry(0.32, 0.38, 0.14, 32);
    housingGeom.rotateX(Math.PI / 2);
    const housingMesh = new THREE.Mesh(housingGeom, greyPanelMat);
    attachUniformInkOutline(housingMesh, 0.042);
    earGroup.add(housingMesh);

    // Mint-teal curved ear cap.
    const capGeom = new THREE.SphereGeometry(0.29, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.45);
    capGeom.rotateX(Math.PI / 2);
    capGeom.scale(0.88, 1.18, 0.52);
    const capMesh = new THREE.Mesh(capGeom, mintEarMat);
    capMesh.position.z = 0.03;
    attachUniformInkOutline(capMesh, 0.036);
    earGroup.add(capMesh);

    return earGroup;
  }
  headGroup.add(createEarUnit(-1));
  headGroup.add(createEarUnit(1));

  // --- DOCTOR HEAD MIRROR (REFLECTOR DISC ON FOREHEAD) ---
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(0, 0.86, 0.56);
  mirrorGroup.rotation.x = -0.34;
  headGroup.add(mirrorGroup);

  // Outer silver reflector disc.
  const mirrorDiscGeom = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 40);
  mirrorDiscGeom.rotateX(Math.PI / 2);
  const mirrorDisc = new THREE.Mesh(mirrorDiscGeom, mirrorOuterMat);
  attachUniformInkOutline(mirrorDisc, 0.048);
  mirrorGroup.add(mirrorDisc);

  // Inner concave mirror ring.
  const mirrorRingGeom = new THREE.CylinderGeometry(0.3, 0.3, 0.04, 36);
  mirrorRingGeom.rotateX(Math.PI / 2);
  const mirrorRing = new THREE.Mesh(mirrorRingGeom, mirrorInnerMat);
  mirrorRing.position.z = 0.065;
  mirrorGroup.add(mirrorRing);

  // Center viewing hole bezel + dark aperture + glossy white specular dot.
  const centerBezelGeom = new THREE.TorusGeometry(0.125, 0.028, 16, 32);
  const centerBezel = new THREE.Mesh(
    centerBezelGeom,
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  centerBezel.position.z = 0.088;
  mirrorGroup.add(centerBezel);

  const centerHole = new THREE.Mesh(
    new THREE.CircleGeometry(0.115, 24),
    mirrorInnerMat
  );
  centerHole.position.z = 0.086;
  mirrorGroup.add(centerHole);

  // Cute white highlight crescent on top-right of mirror.
  const mirrorHighlight = new THREE.Mesh(
    new THREE.CircleGeometry(0.065, 20),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  mirrorHighlight.position.set(0.21, 0.18, 0.092);
  mirrorHighlight.scale.set(1.2, 0.85, 1);
  mirrorHighlight.rotation.z = -0.55;
  mirrorGroup.add(mirrorHighlight);

  // --- 3D EYES & CUTE SMILE ---
  function createDoctorEye(side: number) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.48, -0.05, 0.86);
    eyeGroup.rotation.y = side * 0.34;
    eyeGroup.rotation.x = 0.04;

    // Thick dark outer eye ring.
    const outerRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.265, 0.265, 0.04, 36),
      new THREE.MeshBasicMaterial({ color: INK_COLOR })
    );
    outerRing.rotation.x = Math.PI / 2;
    eyeGroup.add(outerRing);

    // Bright sky-blue iris.
    const iris = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.045, 36),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
    );
    iris.rotation.x = Math.PI / 2;
    iris.position.z = 0.006;
    eyeGroup.add(iris);

    // Slightly deeper blue inner iris.
    const irisInner = new THREE.Mesh(
      new THREE.CircleGeometry(0.185, 32),
      new THREE.MeshBasicMaterial({ color: 0x1d9bf0 })
    );
    irisInner.position.set(0, -0.015, 0.03);
    eyeGroup.add(irisInner);

    // Movable pupil + crisp white catchlight.
    const pupilGroup = new THREE.Group();
    pupilGroup.position.set(0, 0, 0.032);
    eyeGroup.add(pupilGroup);

    const pupil = new THREE.Mesh(
      new THREE.CircleGeometry(0.135, 32),
      new THREE.MeshBasicMaterial({ color: INK_COLOR })
    );
    pupilGroup.add(pupil);

    const catchlight = new THREE.Mesh(
      new THREE.CircleGeometry(0.052, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    catchlight.position.set(-0.045, 0.048, 0.004);
    pupilGroup.add(catchlight);

    return { eyeGroup, pupilGroup };
  }

  const leftEye = createDoctorEye(-1);
  const rightEye = createDoctorEye(1);
  headGroup.add(leftEye.eyeGroup);
  headGroup.add(rightEye.eyeGroup);

  // Cute curved smile arc between the eyes.
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, -0.25, 0.905),
    new THREE.Vector3(-0.11, -0.32, 0.925),
    new THREE.Vector3(0.0, -0.345, 0.932),
    new THREE.Vector3(0.11, -0.32, 0.925),
    new THREE.Vector3(0.22, -0.25, 0.905),
  ]);
  const smileGeom = new THREE.TubeGeometry(smileCurve, 24, 0.024, 10, false);
  const smileMesh = new THREE.Mesh(
    smileGeom,
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  headGroup.add(smileMesh);

  // ------------------------------------------
  // B. TORSO, CHEST ECG MONITOR & LOWER WHEEL
  // ------------------------------------------
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, -0.58, 0);
  robotRoot.add(torsoGroup);

  // Upper rounded white chest capsule.
  const chestGeom = new THREE.SphereGeometry(0.64, 40, 32);
  chestGeom.scale(1.12, 0.96, 0.88);
  const chestMesh = new THREE.Mesh(chestGeom, whiteMat);
  chestMesh.position.set(0, 0.06, 0);
  attachUniformInkOutline(chestMesh, 0.048);
  torsoGroup.add(chestMesh);

  // --- CURVED EMERALD CHEST ECG SCREEN ---
  const ecgCanvas = document.createElement("canvas");
  ecgCanvas.width = 512;
  ecgCanvas.height = 256;
  const ecgCtx = ecgCanvas.getContext("2d");
  const ecgTex = new THREE.CanvasTexture(ecgCanvas);
  ecgTex.colorSpace = THREE.SRGBColorSpace;

  function drawECGScreen(phase: number, boost = 1.0) {
    if (!ecgCtx) return;
    ecgCtx.clearRect(0, 0, 512, 256);

    // Deep emerald background with top dark bezel shadow.
    ecgCtx.fillStyle = "#0f7553";
    ecgCtx.fillRect(0, 0, 512, 256);
    ecgCtx.fillStyle = "rgba(7, 48, 35, 0.55)";
    ecgCtx.fillRect(0, 0, 512, 54);

    // Scrolling twin-peak heartbeat waveform.
    ecgCtx.save();
    ecgCtx.strokeStyle = "#49f2b6";
    ecgCtx.lineWidth = 14;
    ecgCtx.lineCap = "round";
    ecgCtx.lineJoin = "round";
    ecgCtx.shadowColor = "#6effcc";
    ecgCtx.shadowBlur = 14 * boost;

    ecgCtx.beginPath();
    const baseY = 165;
    for (let x = 0; x <= 512; x += 4) {
      const u = (x / 512 + phase) % 1;
      const beat1 = Math.exp(-Math.pow((u - 0.3) / 0.045, 2));
      const dip1 = Math.exp(-Math.pow((u - 0.36) / 0.025, 2));
      const beat2 = Math.exp(-Math.pow((u - 0.68) / 0.045, 2));
      const dip2 = Math.exp(-Math.pow((u - 0.74) / 0.025, 2));

      const offset = (-beat1 * 56 + dip1 * 18 - beat2 * 56 + dip2 * 18) * boost;
      const y = baseY + offset;
      if (x === 0) ecgCtx.moveTo(x, y);
      else ecgCtx.lineTo(x, y);
    }
    ecgCtx.stroke();
    ecgCtx.restore();

    ecgTex.needsUpdate = true;
  }
  drawECGScreen(0);

  // Curved cylinder segment for the chest monitor.
  const screenRadius = 0.665;
  const screenArc = 1.18;
  const screenBezelGeom = new THREE.CylinderGeometry(
    screenRadius,
    screenRadius * 0.94,
    0.46,
    32,
    1,
    true,
    -screenArc / 2,
    screenArc
  );
  screenBezelGeom.scale(1.12, 1, 0.88);
  const screenMesh = new THREE.Mesh(
    screenBezelGeom,
    new THREE.MeshBasicMaterial({ map: ecgTex })
  );
  screenMesh.position.set(0, 0.03, 0.01);
  torsoGroup.add(screenMesh);

  // Bold dark ink border around the curved chest monitor.
  const screenBorderPtsTop: THREE.Vector3[] = [];
  const screenBorderPtsBot: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i += 1) {
    const a = -screenArc / 2 + (i / 24) * screenArc;
    const xTop = Math.sin(a) * screenRadius * 1.125;
    const zTop = Math.cos(a) * screenRadius * 0.885 + 0.01;
    screenBorderPtsTop.push(new THREE.Vector3(xTop, 0.26, zTop));

    const xBot = Math.sin(a) * (screenRadius * 0.94) * 1.125;
    const zBot = Math.cos(a) * (screenRadius * 0.94) * 0.885 + 0.01;
    screenBorderPtsBot.push(new THREE.Vector3(xBot, -0.2, zBot));
  }
  const borderLoopPts = [
    ...screenBorderPtsTop,
    ...screenBorderPtsBot.reverse(),
    screenBorderPtsTop[0]!,
  ];
  const screenBorderGeom = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(borderLoopPts, false),
    64,
    0.022,
    8,
    false
  );
  const screenBorderMesh = new THREE.Mesh(
    screenBorderGeom,
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  torsoGroup.add(screenBorderMesh);

  // --- PELVIS FENDERS & SINGLE CENTER UNICYCLE WHEEL ---
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, -0.58, 0);
  torsoGroup.add(pelvisGroup);

  // White hip/fender skirts flanking the wheel.
  function createFenderFlap(side: number) {
    const flapGeom = new THREE.SphereGeometry(0.28, 24, 20);
    flapGeom.scale(0.65, 1.25, 0.92);
    const flapMesh = new THREE.Mesh(flapGeom, whiteMat);
    flapMesh.position.set(side * 0.3, 0.06, 0.02);
    flapMesh.rotation.z = side * 0.28;
    attachUniformInkOutline(flapMesh, 0.042);
    return flapMesh;
  }
  pelvisGroup.add(createFenderFlap(-1));
  pelvisGroup.add(createFenderFlap(1));

  // Center dark slate unicycle wheel.
  const wheelGeom = new THREE.CylinderGeometry(0.32, 0.32, 0.25, 32);
  wheelGeom.rotateZ(Math.PI / 2);
  const wheelMesh = new THREE.Mesh(wheelGeom, darkSlateMat);
  wheelMesh.position.set(0, -0.22, 0);
  attachUniformInkOutline(wheelMesh, 0.046);
  pelvisGroup.add(wheelMesh);

  // ------------------------------------------
  // C. ARMS, PINCHING CLAW HANDS & RED FIRST-AID KIT
  // ------------------------------------------
  function createDoctorArm(side: number) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.68, 0.14, 0.02);
    torsoGroup.add(shoulderPivot);

    // Round shoulder pauldron joint.
    const shoulderGeom = new THREE.SphereGeometry(0.24, 24, 20);
    shoulderGeom.scale(1.1, 0.95, 0.95);
    const shoulderMesh = new THREE.Mesh(shoulderGeom, whiteMat);
    shoulderMesh.position.set(side * 0.1, -0.04, 0);
    attachUniformInkOutline(shoulderMesh, 0.042);
    shoulderPivot.add(shoulderMesh);

    // Curved white forearm segment.
    const forearmGroup = new THREE.Group();
    forearmGroup.position.set(side * 0.24, -0.18, 0.02);
    forearmGroup.rotation.z = side * 0.36;
    shoulderPivot.add(forearmGroup);

    const forearmGeom = new THREE.CylinderGeometry(0.17, 0.19, 0.36, 24);
    const forearmMesh = new THREE.Mesh(forearmGeom, whiteMat);
    forearmMesh.position.set(0, -0.14, 0);
    attachUniformInkOutline(forearmMesh, 0.042);
    forearmGroup.add(forearmMesh);

    // C-shaped dark slate pincer claw hand.
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.36, 0);
    forearmGroup.add(handGroup);

    const wristMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 20, 16),
      darkSlateMat
    );
    attachUniformInkOutline(wristMesh, 0.036);
    handGroup.add(wristMesh);

    function createClawFinger(fingerSide: number) {
      const fingerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fingerSide * 0.07, -0.02, 0),
        new THREE.Vector3(fingerSide * 0.14, -0.12, 0.01),
        new THREE.Vector3(fingerSide * 0.07, -0.22, 0.02),
      ]);
      const fingerGeom = new THREE.TubeGeometry(fingerCurve, 16, 0.056, 12, false);
      const fingerMesh = new THREE.Mesh(fingerGeom, darkSlateMat);
      attachUniformInkOutline(fingerMesh, 0.032);

      const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 14), darkSlateMat);
      tipCap.position.set(fingerSide * 0.07, -0.22, 0.02);
      attachUniformInkOutline(tipCap, 0.032);
      fingerMesh.add(tipCap);

      return fingerMesh;
    }
    handGroup.add(createClawFinger(-1));
    handGroup.add(createClawFinger(1));

    return { shoulderPivot, forearmGroup, handGroup };
  }

  const leftArm = createDoctorArm(-1);
  const rightArm = createDoctorArm(1);

  // --- RED FIRST-AID KIT HELD IN THE RIGHT CLAW HAND ---
  const firstAidKit = new THREE.Group();
  firstAidKit.position.set(0.02, -0.44, 0.06);
  firstAidKit.rotation.z = -0.36;
  rightArm.handGroup.add(firstAidKit);

  // White top carrying handle arch.
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, 0.24, 0),
    new THREE.Vector3(-0.14, 0.44, 0),
    new THREE.Vector3(0.14, 0.44, 0),
    new THREE.Vector3(0.18, 0.24, 0),
  ]);
  const handleGeom = new THREE.TubeGeometry(handleCurve, 24, 0.042, 12, false);
  const handleMesh = new THREE.Mesh(handleGeom, whiteMat);
  attachUniformInkOutline(handleMesh, 0.036);
  firstAidKit.add(handleMesh);

  // Main rounded red box body.
  const boxGeom = createRoundedBoxGeometry(0.96, 0.68, 0.44, 0.11, 4);
  const boxMesh = new THREE.Mesh(boxGeom, kitRedMat);
  attachUniformInkOutline(boxMesh, 0.044);
  firstAidKit.add(boxMesh);

  // Vertical dark-ink seam line on the left side of the briefcase.
  const boxSeamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.26, 0.34, 0.18),
    new THREE.Vector3(-0.26, 0.0, 0.225),
    new THREE.Vector3(-0.26, -0.34, 0.18),
  ]);
  const boxSeamMesh = new THREE.Mesh(
    new THREE.TubeGeometry(boxSeamCurve, 16, 0.018, 8, false),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  firstAidKit.add(boxSeamMesh);

  // Crisp white medical cross (+) on the front of the red kit.
  const crossGroup = new THREE.Group();
  crossGroup.position.set(0.11, -0.01, 0.224);
  firstAidKit.add(crossGroup);

  const crossMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.015), crossMat);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.015), crossMat);
  crossGroup.add(crossV);
  crossGroup.add(crossH);

  // ==========================================
  // 5. ANIMATION LOOP (idle / wave / scan)
  // ==========================================
  const targetCursor = { x: 0, y: 0 };
  const smoothCursor = { x: 0, y: 0 };
  let rafId = 0;
  let disposed = false;
  const clock = new THREE.Clock();

  function onPointerMove(event: PointerEvent) {
    targetCursor.x = Math.max(
      -1,
      Math.min(1, (event.clientX / window.innerWidth) * 2 - 1)
    );
    targetCursor.y = Math.max(
      -1,
      Math.min(1, -(event.clientY / window.innerHeight) * 2 + 1)
    );
  }
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  function lerp(a: number, b: number, t: number) {
    return a + (b - a) * t;
  }

  function animate() {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const currentAction = getAction();

    // Smooth cursor tracking.
    smoothCursor.x = lerp(smoothCursor.x, targetCursor.x, 0.09);
    smoothCursor.y = lerp(smoothCursor.y, targetCursor.y, 0.09);

    // Gentle hovering / rolling bounce.
    const bounce = Math.sin(t * 2.8) * 0.07;
    robotRoot.position.y = 0.12 + bounce;

    // Wheel spins smoothly.
    wheelMesh.rotation.x += 0.05;

    // Head tilts and follows cursor.
    headGroup.rotation.y = smoothCursor.x * 0.28 + Math.sin(t * 1.4) * 0.03;
    headGroup.rotation.x = -smoothCursor.y * 0.16;
    headGroup.rotation.z = Math.sin(t * 2.0) * 0.025;

    // Eye pupils track cursor subtly.
    leftEye.pupilGroup.position.x = smoothCursor.x * 0.04;
    leftEye.pupilGroup.position.y = smoothCursor.y * 0.04;
    rightEye.pupilGroup.position.x = smoothCursor.x * 0.04;
    rightEye.pupilGroup.position.y = smoothCursor.y * 0.04;

    // Cute periodic blink.
    const blinkCycle = t % 4.2;
    const blinkScaleY =
      blinkCycle < 0.13
        ? Math.max(0.08, 1 - Math.sin((blinkCycle / 0.13) * Math.PI) * 0.92)
        : 1;
    leftEye.eyeGroup.scale.y = blinkScaleY;
    rightEye.eyeGroup.scale.y = blinkScaleY;

    // Action modes.
    let targetLeftArmZ = 0;
    let targetRightArmZ = 0;
    let ecgSpeed = 0.22;
    let ecgBoost = 1.0;

    if (currentAction === "wave") {
      // Friendly wave with left claw and playful lift of the first-aid kit.
      targetLeftArmZ = -1.65 + Math.sin(t * 7.5) * 0.25;
      targetRightArmZ = 0.28 + Math.sin(t * 3.5) * 0.08;
    } else if (currentAction === "scan") {
      // Lean slightly forward with faster ECG pulse check.
      targetLeftArmZ = -0.25;
      targetRightArmZ = 0.18;
      ecgSpeed = 0.55;
      ecgBoost = 1.45;
      headGroup.rotation.x += 0.12;
    } else {
      // Iconic idle pose from the reference image.
      targetLeftArmZ = Math.sin(t * 2.4) * 0.04;
      targetRightArmZ = -Math.sin(t * 2.4) * 0.03;
    }

    leftArm.shoulderPivot.rotation.z = lerp(
      leftArm.shoulderPivot.rotation.z,
      targetLeftArmZ,
      0.12
    );
    rightArm.shoulderPivot.rotation.z = lerp(
      rightArm.shoulderPivot.rotation.z,
      targetRightArmZ,
      0.12
    );

    // Keep the first-aid kit upright and gently swinging from its handle.
    firstAidKit.rotation.z =
      -0.36 - rightArm.shoulderPivot.rotation.z + Math.sin(t * 2.6) * 0.045;

    // Animate the emerald ECG monitor line.
    drawECGScreen((t * ecgSpeed) % 1, ecgBoost);

    renderer.render(scene, camera);
  }

  animate();

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    resizeObserver.disconnect();
    window.removeEventListener("pointermove", onPointerMove);

    const disposedMaterials = new Set<THREE.Material>();
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const material = (mesh as THREE.Mesh).material;
      if (Array.isArray(material)) {
        for (const item of material) {
          if (item && !disposedMaterials.has(item)) {
            disposedMaterials.add(item);
            item.dispose();
          }
        }
      } else if (material && !disposedMaterials.has(material)) {
        disposedMaterials.add(material);
        material.dispose();
      }
    });
    ecgTex.dispose();
    inkOutlineMat.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };
}
