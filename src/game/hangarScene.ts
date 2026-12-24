import * as THREE from 'three';
import { ShipClassId } from './types';
import { createLobbyFleet } from './lobbyFleet';

export interface AbyssalDomeHangar {
  group: THREE.Group;
  lobbyDioramaGroup: THREE.Group;
  hangarBayGroup: THREE.Group;
  berth3DGroup: THREE.Group;
  dockPlatformGroup: THREE.Group;
  dockRingInner: THREE.Mesh;
  dockRingOuter: THREE.Mesh;
  dockRingInnerMat: THREE.MeshBasicMaterial;
  dockRingOuterMat: THREE.MeshBasicMaterial;
  volumetricConeMat: THREE.MeshBasicMaterial;
  updateLobbyFleet: (shipId: ShipClassId, loadoutKey: string) => void;
  updateLobbyDiorama: (
    elapsed: number,
    dt: number,
    thrusterSurgeTimer: number,
    camera: THREE.PerspectiveCamera,
    aimX: number,
    aimY: number,
  ) => number;
  updateHangarBay: (
    elapsed: number,
    dt: number,
    camera: THREE.PerspectiveCamera,
    shipId: ShipClassId,
    hangarUserYaw: number,
    hangarUserPitch: number,
    accentHex: number,
  ) => void;
  updateMissionSelectBg: (
    elapsed: number,
    dt: number,
    camera: THREE.PerspectiveCamera,
    aimX: number,
    aimY: number,
  ) => void;
  updateBerth3D: (
    elapsed: number,
    dt: number,
    thrusterSurgeTimer: number,
  ) => void;
  dispose: () => void;
}

function createSoftGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.28, 'rgba(125, 211, 252, 0.72)');
    grad.addColorStop(0.62, 'rgba(14, 165, 233, 0.22)');
    grad.addColorStop(1.0, 'rgba(2, 132, 199, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAbyssalDomeHangar(
  renderer: THREE.WebGLRenderer,
  createDockedModel: (shipId: ShipClassId, equipped: boolean) => THREE.Group,
): AbyssalDomeHangar {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // ===========================================================================
  // PART A: FULL-SCREEN ANIMATED LOBBY DIORAMA (mode === 'title')
  // ===========================================================================
  const lobbyDioramaGroup = new THREE.Group();
  group.add(lobbyDioramaGroup);

  const texLoader = new THREE.TextureLoader();
  const hangarBgTex = track(texLoader.load('/assets/lobby/hangar_bg.jpg'));
  hangarBgTex.colorSpace = THREE.SRGBColorSpace;
  hangarBgTex.minFilter = THREE.LinearFilter;
  hangarBgTex.magFilter = THREE.LinearFilter;

  const whaleTex = track(texLoader.load('/assets/lobby/whale_layer.png'));
  whaleTex.colorSpace = THREE.SRGBColorSpace;
  whaleTex.minFilter = THREE.LinearFilter;
  whaleTex.magFilter = THREE.LinearFilter;

  const glowTex = track(createSoftGlowTexture());
  const fleet = track(createLobbyFleet(renderer, hangarBgTex, glowTex, createDockedModel));
  lobbyDioramaGroup.add(fleet.group);

  // 1. Animated Underwater Glass Dome Hangar Backdrop (Caustics + Wet Floor Shimmer)
  const bgUniforms = {
    uMap: { value: hangarBgTex },
    uTime: { value: 0 },
    uSurge: { value: 0 },
  };
  const bgMat = track(
    new THREE.ShaderMaterial({
      uniforms: bgUniforms,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uTime;
        uniform float uSurge;
        varying vec2 vUv;

        void main() {
          vec2 uv = vUv;

          // Subtle oceanic water refraction shimmer through the upper glass dome
          float domeMask = smoothstep(0.42, 0.72, uv.y) * (1.0 - smoothstep(0.88, 0.99, abs(uv.x - 0.5) * 2.0));
          float wave1 = sin(uv.x * 26.0 + uTime * 1.35 + sin(uv.y * 14.0 - uTime * 0.8));
          float wave2 = cos(uv.y * 22.0 - uTime * 1.15 + uv.x * 12.0);
          float caustic = max(0.0, wave1 * wave2) * domeMask;

          // Subtle wet hangar floor specular ripple
          float floorMask = smoothstep(0.28, 0.03, uv.y);
          float floorShimmer = pow(max(0.0, sin(uv.x * 34.0 - uTime * 1.8) * cos(uv.y * 42.0 + uTime * 1.4)), 2.0) * floorMask;

          vec2 sampleUv = uv + vec2(caustic * 0.0018, floorShimmer * 0.0012);
          vec4 tex = texture2D(uMap, clamp(sampleUv, 0.001, 0.999));

          tex.rgb += vec3(0.08, 0.34, 0.52) * caustic * 0.22;
          tex.rgb += vec3(0.06, 0.28, 0.48) * floorShimmer * 0.16;

          // Central pad surge pulse during Mission Launch
          float distCenter = length((uv - vec2(0.5, 0.28)) * vec2(1.4, 2.2));
          float padPulse = smoothstep(0.55, 0.0, distCenter) * (0.04 + 0.04 * sin(uTime * 2.6) + uSurge * 0.28);
          tex.rgb += vec3(0.08, 0.45, 0.72) * padPulse;

          gl_FragColor = tex;
        }
      `,
    }),
  );
  const bgPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(16, 9)),
    bgMat,
  );
  bgPlane.position.z = 0;
  lobbyDioramaGroup.add(bgPlane);

  // 2. Solid Opaque-Body Animated Whale (using flood-filled PNG alpha channel!)
  const whaleUniforms = {
    uMap: { value: whaleTex },
    uTime: { value: 0 },
    uAlpha: { value: 0.96 },
    uOffsetX: { value: 0 },
  };
  const whaleMat = track(
    new THREE.ShaderMaterial({
      uniforms: whaleUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 pos = position;
          // Sinuous tail & body swimming undulation (stronger toward left tail)
          float tailFactor = 1.0 - uv.x;
          pos.y += sin(uv.x * 7.5 - uTime * 2.6) * 0.14 * pow(tailFactor, 1.35);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uAlpha;
        uniform float uOffsetX;
        varying vec2 vUv;

        void main() {
          vec4 c = texture2D(uMap, vUv);
          // Solid body from real PNG alpha + subtle cyan underwater atmospheric integration
          vec3 submerged = mix(c.rgb, vec3(0.07, 0.34, 0.58), 0.16);
          float windowFade = smoothstep(-5.2, -3.8, uOffsetX) * smoothstep(0.95, -0.35, uOffsetX);
          gl_FragColor = vec4(submerged, c.a * uAlpha * windowFade);
        }
      `,
    }),
  );
  const whalePlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4.1, 2.3, 20, 4)),
    whaleMat,
  );
  whalePlane.position.set(-2.6, 1.55, 0.14);
  lobbyDioramaGroup.add(whalePlane);

  // 3. Animated Holographic Globe Rings (pixel-aligned at x=+2.78, y=-0.42)
  const holoGlobeGroup = new THREE.Group();
  holoGlobeGroup.position.set(2.78, -0.42, 0.28);
  lobbyDioramaGroup.add(holoGlobeGroup);

  const holoRingMat1 = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const holoRing1 = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.12, 0.018, 8, 48)),
    holoRingMat1,
  );
  holoRing1.rotation.set(1.22, 0.25, 0.15);
  holoGlobeGroup.add(holoRing1);

  const holoRing2 = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.92, 0.014, 8, 48)),
    holoRingMat1,
  );
  holoRing2.rotation.set(1.38, -0.35, -0.1);
  holoGlobeGroup.add(holoRing2);

  const holoCoreSpriteMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const holoCoreSprite = new THREE.Sprite(holoCoreSpriteMat);
  holoCoreSprite.scale.set(2.2, 2.2, 1);
  holoGlobeGroup.add(holoCoreSprite);

  // 4. Turntable & Flanking Ship Glow Sprites
  const makeGlowSprite = (
    x: number,
    y: number,
    sx: number,
    sy: number,
    color: number,
    opacity: number,
  ) => {
    const mat = track(
      new THREE.SpriteMaterial({
        map: glowTex,
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, 0.006);
    sp.scale.set(sx, sy, 1);
    lobbyDioramaGroup.add(sp);
    return { sp, mat, baseOpacity: opacity, baseSx: sx, baseSy: sy };
  };

  const heroPadGlow = makeGlowSprite(0.36, -2.38, 5.4, 0.52, 0x0ea5e9, 0.32);
  const leftShipGlow = makeGlowSprite(-5.64, -1.95, 2.1, 0.28, 0xf43f5e, 0.25);
  const rightShipGlow = makeGlowSprite(6.24, -2.0, 2.0, 0.28, 0xfbbf24, 0.25);

  // 5. Volumetric Ocean Light Shafts streaming across the dome
  const godRayMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const godRays: THREE.Mesh[] = [];
  const rayGeo = track(new THREE.PlaneGeometry(1.7, 9.5));
  [-2.8, -0.4, 2.1].forEach((rx, idx) => {
    const ray = new THREE.Mesh(rayGeo, godRayMat);
    ray.position.set(rx, 1.2, 0.42);
    ray.rotation.z = -0.24 + idx * 0.08;
    lobbyDioramaGroup.add(ray);
    godRays.push(ray);
  });

  // 6. Floating Bioluminescent Plankton & Hangar Motes
  const MOTE_COUNT = 150;
  const motePositions = new Float32Array(MOTE_COUNT * 3);
  const moteSpeeds = new Float32Array(MOTE_COUNT);
  const moteDrift = new Float32Array(MOTE_COUNT);
  for (let i = 0; i < MOTE_COUNT; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 16;
    motePositions[i * 3 + 1] = (Math.random() - 0.5) * 9;
    motePositions[i * 3 + 2] = 0.55 + Math.random() * 2.4;
    moteSpeeds[i] = 0.16 + Math.random() * 0.42;
    moteDrift[i] = Math.random() * Math.PI * 2;
  }
  const moteGeo = track(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = track(
    new THREE.PointsMaterial({
      map: glowTex,
      color: 0xbae6fd,
      size: 0.16,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const motes = new THREE.Points(moteGeo, moteMat);
  lobbyDioramaGroup.add(motes);

  // ===========================================================================
  // PART B: HANGAR BAY SHIP SHOWCASE DIORAMA (mode === 'hangar')
  // ===========================================================================
  const hangarBayGroup = new THREE.Group();
  hangarBayGroup.visible = false;
  group.add(hangarBayGroup);

  const hangarBayBgTex = track(texLoader.load('/assets/lobby/hangar_bay_bg.jpg'));
  hangarBayBgTex.colorSpace = THREE.SRGBColorSpace;
  hangarBayBgTex.minFilter = THREE.LinearFilter;
  hangarBayBgTex.magFilter = THREE.LinearFilter;

  const bayBgUniforms = {
    uMap: { value: hangarBayBgTex },
    uTime: { value: 0 },
    uMissionMode: { value: 0 },
  };
  const bayBgMat = track(
    new THREE.ShaderMaterial({
      uniforms: bayBgUniforms,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uTime;
        uniform float uMissionMode;
        varying vec2 vUv;

        void main() {
          vec2 uv = vUv;
          // Water caustics in the wide panoramic underwater bay window (broadened in Mission Select)
          float winMask = smoothstep(0.46, 0.66, uv.y) * smoothstep(0.92, 0.72, uv.y)
            * smoothstep(0.22, 0.34, uv.x) * smoothstep(0.84, 0.70, uv.x);
          float missionMask = smoothstep(0.08, 0.88, uv.y);
          float causticMask = mix(winMask, missionMask, uMissionMode);

          float w1 = sin(uv.x * 24.0 + uTime * 1.2 + sin(uv.y * 12.0 - uTime * 0.75));
          float w2 = cos(uv.y * 20.0 - uTime * 1.05 + uv.x * 10.0);
          float caustic = max(0.0, w1 * w2) * causticMask;

          // Wet floor reflection shimmer around the turntable (hidden in Mission Select)
          float floorMask = smoothstep(0.32, 0.04, uv.y) * (1.0 - uMissionMode);
          float floorShimmer = pow(max(0.0, sin(uv.x * 32.0 - uTime * 1.6) * cos(uv.y * 40.0 + uTime * 1.3)), 2.0) * floorMask;

          vec2 sampleUv = uv + vec2(caustic * (0.0018 + 0.0014 * uMissionMode), floorShimmer * 0.0012);
          vec4 tex = texture2D(uMap, clamp(sampleUv, 0.001, 0.999));

          if (uMissionMode > 0.001) {
            // Darken and tint into moody abyssal ocean blue so Mission cards pop cleanly
            float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
            vec3 abyssal = mix(tex.rgb, vec3(luma), 0.32) * vec3(0.18, 0.44, 0.72);
            abyssal += vec3(0.015, 0.075, 0.15) * (1.0 - smoothstep(0.1, 0.9, uv.y));
            float floorSuppress = mix(0.42, 1.0, smoothstep(0.12, 0.62, uv.y));
            abyssal *= floorSuppress;
            float distEdge = length((uv - vec2(0.5, 0.5)) * vec2(1.15, 1.05));
            abyssal *= mix(1.0, 0.48, smoothstep(0.28, 0.85, distEdge));
            tex.rgb = mix(tex.rgb, abyssal, uMissionMode);
          }

          tex.rgb += vec3(0.08, 0.36, 0.56) * caustic * mix(0.22, 0.18, uMissionMode);
          tex.rgb += vec3(0.06, 0.28, 0.50) * floorShimmer * 0.16;
          gl_FragColor = tex;
        }
      `,
    }),
  );
  const bayBgPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(16, 9)),
    bayBgMat,
  );
  bayBgPlane.position.z = 0;
  hangarBayGroup.add(bayBgPlane);

  // Solid whale gliding behind panoramic Hangar Bay window
  const bayWhaleUniforms = {
    uMap: { value: whaleTex },
    uTime: { value: 0 },
    uAlpha: { value: 0.92 },
    uOffsetX: { value: 0 },
  };
  const bayWhaleMat = track(
    new THREE.ShaderMaterial({
      uniforms: bayWhaleUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float tailFactor = 1.0 - uv.x;
          pos.y += sin(uv.x * 7.5 - uTime * 2.5) * 0.13 * pow(tailFactor, 1.35);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uAlpha;
        uniform float uOffsetX;
        varying vec2 vUv;

        void main() {
          vec4 c = texture2D(uMap, vUv);
          vec3 submerged = mix(c.rgb, vec3(0.06, 0.34, 0.58), 0.22);
          float windowFade = smoothstep(-3.6, -2.2, uOffsetX) * smoothstep(3.8, 2.1, uOffsetX);
          gl_FragColor = vec4(submerged, c.a * uAlpha * windowFade);
        }
      `,
    }),
  );
  const bayWhalePlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(3.85, 2.16, 20, 4)),
    bayWhaleMat,
  );
  bayWhalePlane.position.set(-0.6, 1.52, 0.14);
  hangarBayGroup.add(bayWhalePlane);

  // Ship PNG textures for AAA Hangar Ship Selection
  const loadShipTex = (path: string) => {
    const t = track(texLoader.load(path));
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  };
  const shipTexBank = {
    vanguard: loadShipTex('/assets/lobby/ships/vanguard.png'),
    maelstrom: loadShipTex('/assets/lobby/ships/maelstrom.png'),
    spectre: loadShipTex('/assets/lobby/ships/spectre.png'),
    bastion: loadShipTex('/assets/lobby/ships/bastion.png'),
  };

  const shipVisualMap: Record<
    ShipClassId,
    { key: keyof typeof shipTexBank; tint: number }
  > = {
    vanguard_interceptor: { key: 'vanguard', tint: 0xffffff },
    leviathan_assault: { key: 'maelstrom', tint: 0xffffff },
    echo_tactical: { key: 'spectre', tint: 0xffffff },
    aegis_guardian: { key: 'bastion', tint: 0xffffff },
    abyssal_talon: { key: 'maelstrom', tint: 0xbef264 },
    tempest_corsair: { key: 'vanguard', tint: 0xbae6fd },
    rift_manta: { key: 'spectre', tint: 0xe9d5ff },
    leviathan_breaker: { key: 'bastion', tint: 0xfde68a },
    trench_warden: { key: 'bastion', tint: 0xa7f3d0 },
    kraken_reaper: { key: 'maelstrom', tint: 0xd8b4fe },
    abyssal_sovereign: { key: 'bastion', tint: 0xfca5a5 },
    pelagic_ascendant: { key: 'vanguard', tint: 0xfef08a },
  };

  // Turntable glow aura + dark contact shadow under the showcase ship
  const bayTurntableGlowMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const bayTurntableGlow = new THREE.Sprite(bayTurntableGlowMat);
  bayTurntableGlow.position.set(0.08, -1.84, 0.22);
  bayTurntableGlow.scale.set(6.8, 1.85, 1);
  hangarBayGroup.add(bayTurntableGlow);

  const bayShipShadowMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x01040c,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  const bayShipShadow = new THREE.Sprite(bayShipShadowMat);
  bayShipShadow.position.set(0.05, -1.68, 0.24);
  bayShipShadow.scale.set(5.4, 0.95, 1);
  hangarBayGroup.add(bayShipShadow);

  const bayShipMat = track(
    new THREE.MeshBasicMaterial({
      map: shipTexBank.vanguard,
      transparent: true,
      depthWrite: false,
    }),
  );
  const bayShipPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(7.2, 4.02)),
    bayShipMat,
  );
  bayShipPlane.position.set(0.06, -0.78, 0.34);
  hangarBayGroup.add(bayShipPlane);

  // Subtle volumetric light shafts & rising motes in Hangar Bay
  const bayRays: THREE.Mesh[] = [];
  [-1.8, 0.4, 2.5].forEach((rx, idx) => {
    const ray = new THREE.Mesh(rayGeo, godRayMat);
    ray.position.set(rx, 1.35, 0.45);
    ray.rotation.z = -0.2 + idx * 0.08;
    hangarBayGroup.add(ray);
    bayRays.push(ray);
  });
  const bayMotes = new THREE.Points(moteGeo, moteMat);
  hangarBayGroup.add(bayMotes);

  let lastBayShipId: ShipClassId | null = null;
  let baySwitchPop = 0;

  // ===========================================================================
  // PART C: FULL 3D INSPECTION BERTH (Upgrades / Market / Campaign / Profile)
  // ===========================================================================
  const berth3DGroup = new THREE.Group();
  berth3DGroup.visible = false;
  group.add(berth3DGroup);

  const dockPlatformGroup = new THREE.Group();
  dockPlatformGroup.position.set(0, -1.65, 0);
  berth3DGroup.add(dockPlatformGroup);

  const dockShadowMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x01040a,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
  );
  const dockShadowPlane = new THREE.Mesh(
    track(new THREE.CircleGeometry(3.2, 48)),
    dockShadowMat,
  );
  dockShadowPlane.rotation.x = -Math.PI / 2;
  dockShadowPlane.position.y = -0.02;
  dockPlatformGroup.add(dockShadowPlane);

  const dockRingInnerMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const dockRingInner = new THREE.Mesh(
    track(new THREE.RingGeometry(2.55, 2.72, 64)),
    dockRingInnerMat,
  );
  dockRingInner.rotation.x = -Math.PI / 2;
  dockPlatformGroup.add(dockRingInner);

  const dockRingOuterMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const dockRingOuter = new THREE.Mesh(
    track(new THREE.RingGeometry(3.65, 3.74, 48)),
    dockRingOuterMat,
  );
  dockRingOuter.rotation.x = -Math.PI / 2;
  dockPlatformGroup.add(dockRingOuter);

  const volumetricConeGeo = track(
    new THREE.ConeGeometry(3.8, 14, 24, 1, true),
  );
  const volumetricConeMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.055,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const volumetricCones: THREE.Mesh[] = [];
  [-3.2, 0, 3.2].forEach((cx, idx) => {
    const cone = new THREE.Mesh(volumetricConeGeo, volumetricConeMat);
    cone.position.set(cx, 5.2, idx === 1 ? -0.5 : -2.2);
    cone.rotation.z = cx * -0.04;
    berth3DGroup.add(cone);
    volumetricCones.push(cone);
  });

  const gantryArchGeo = track(
    new THREE.TorusGeometry(11.5, 0.28, 8, 36, Math.PI),
  );
  const gantryArchMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0a192f,
      roughness: 0.5,
      metalness: 0.75,
    }),
  );
  [-7.5, -16.5].forEach((gz) => {
    const arch = new THREE.Mesh(gantryArchGeo, gantryArchMat);
    arch.position.set(0, -3.5, gz);
    berth3DGroup.add(arch);
  });

  const computeCoverScale = (camera: THREE.PerspectiveCamera, overscan: number) => {
    const dist = Math.max(4, camera.position.z);
    const frustumH =
      2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5) * dist;
    const frustumW = frustumH * camera.aspect;
    return Math.max(frustumW / 16, frustumH / 9) * overscan;
  };

  const animateMotes = (elapsed: number, dt: number) => {
    const posAttr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < MOTE_COUNT; i++) {
      let y = posAttr.getY(i) + moteSpeeds[i] * dt;
      const x =
        posAttr.getX(i) +
        Math.sin(elapsed * 0.7 + moteDrift[i]) * 0.12 * dt;
      if (y > 4.5) y = -4.5;
      posAttr.setXY(i, x, y);
    }
    posAttr.needsUpdate = true;
  };

  return {
    group,
    lobbyDioramaGroup,
    hangarBayGroup,
    berth3DGroup,
    dockPlatformGroup,
    dockRingInner,
    dockRingOuter,
    dockRingInnerMat,
    dockRingOuterMat,
    volumetricConeMat,
    updateLobbyFleet: fleet.setLoadout,

    updateLobbyDiorama(
      elapsed: number,
      dt: number,
      thrusterSurgeTimer: number,
      camera: THREE.PerspectiveCamera,
      _aimX: number,
      _aimY: number,
    ): number {
      fleet.update();
      lobbyDioramaGroup.visible = true;
      hangarBayGroup.visible = false;
      berth3DGroup.visible = false;

      // Keep 16:9 diorama filling 100% of any viewport (zero letterboxing)
      const dist = Math.max(4, camera.position.z);
      const frustumH =
        2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5) * dist;
      const frustumW = frustumH * camera.aspect;
      const coverScale = Math.max(frustumW / 16, frustumH / 9) * 1.08;
      lobbyDioramaGroup.scale.setScalar(coverScale);

      const surge = thrusterSurgeTimer > 0 ? 1 : 0;
      bgUniforms.uTime.value = elapsed;
      bgUniforms.uSurge.value = THREE.MathUtils.damp(
        bgUniforms.uSurge.value,
        surge,
        8,
        dt,
      );

      // Solid opaque whale smooth patrol across the upper-left glass dome
      const cycle = (elapsed * 0.035 + 0.38) % 1;
      const wx = THREE.MathUtils.lerp(-5.1, 0.85, cycle);
      const wy = 1.48 + Math.sin(elapsed * 0.85) * 0.14;
      whalePlane.position.set(wx, wy, 0.14);
      whaleUniforms.uTime.value = elapsed;
      whaleUniforms.uOffsetX.value = wx;

      // Holographic globe orbital rings
      holoRing1.rotation.z = elapsed * 0.55;
      holoRing2.rotation.z = -elapsed * 0.42;
      holoCoreSpriteMat.opacity = 0.32 + Math.sin(elapsed * 2.5) * 0.12;

      // Pad lighting pulses through the damp floor beneath the hulls.
      const surgeBoost = thrusterSurgeTimer > 0 ? 0.65 : 0;
      heroPadGlow.mat.opacity =
        heroPadGlow.baseOpacity +
        Math.sin(elapsed * 2.0) * 0.08 +
        surgeBoost * 0.35;
      leftShipGlow.mat.opacity =
        leftShipGlow.baseOpacity + Math.sin(elapsed * 2.4 + 1.0) * 0.08;
      rightShipGlow.mat.opacity =
        rightShipGlow.baseOpacity + Math.sin(elapsed * 2.4 + 2.2) * 0.08;

      // Sweeping volumetric ocean god-rays
      godRays.forEach((ray, idx) => {
        ray.rotation.z =
          -0.22 + idx * 0.08 + Math.sin(elapsed * 0.4 + idx) * 0.04;
      });
      godRayMat.opacity = 0.042 + Math.sin(elapsed * 1.1) * 0.015;

      // Drifting bioluminescent plankton & dust motes
      animateMotes(elapsed, dt);

      return coverScale;
    },

    updateHangarBay(
      elapsed: number,
      dt: number,
      camera: THREE.PerspectiveCamera,
      shipId: ShipClassId,
      hangarUserYaw: number,
      hangarUserPitch: number,
      accentHex: number,
    ) {
      lobbyDioramaGroup.visible = false;
      hangarBayGroup.visible = true;
      berth3DGroup.visible = false;

      bayShipPlane.visible = true;
      bayTurntableGlow.visible = true;
      bayShipShadow.visible = true;
      bayBgPlane.position.set(0, 0, 0);
      bayMotes.position.set(0, 0, 0);
      bayBgUniforms.uMissionMode.value = 0;
      bayWhaleUniforms.uAlpha.value = 0.92;
      godRayMat.opacity = 0.045;

      const coverScale = computeCoverScale(camera, 1.07);
      hangarBayGroup.scale.setScalar(coverScale);

      bayBgUniforms.uTime.value = elapsed;

      // Whale gliding behind wide panoramic underwater bay window
      const cycle = (elapsed * 0.036 + 0.42) % 1;
      const wx = THREE.MathUtils.lerp(-3.4, 3.6, cycle);
      const wy = 1.48 + Math.sin(elapsed * 0.8) * 0.12;
      bayWhalePlane.position.set(wx, wy, 0.14);
      bayWhaleUniforms.uTime.value = elapsed;
      bayWhaleUniforms.uOffsetX.value = wx;

      // Update showcased ship sprite & pop transition
      const vis = shipVisualMap[shipId] || shipVisualMap.vanguard_interceptor;
      if (lastBayShipId !== shipId) {
        lastBayShipId = shipId;
        bayShipMat.map = shipTexBank[vis.key];
        bayShipMat.color.setHex(vis.tint);
        bayShipMat.needsUpdate = true;
        baySwitchPop = 1.0;
      }
      baySwitchPop = Math.max(0, baySwitchPop - dt * 3.2);

      // Gentle hover bob + interactive tilt from user pointer drag
      const hoverY = Math.sin(elapsed * 1.55) * 0.055;
      bayShipPlane.position.y = -0.78 + hoverY + baySwitchPop * 0.12;
      const popScale = 1.0 - baySwitchPop * 0.08;
      bayShipPlane.scale.setScalar(popScale);
      bayShipPlane.rotation.y = Math.sin(hangarUserYaw) * 0.18;
      bayShipPlane.rotation.x = hangarUserPitch * 0.14;

      // Turntable accent aura & pulse
      bayTurntableGlowMat.color.setHex(accentHex);
      bayTurntableGlowMat.opacity =
        0.48 + Math.sin(elapsed * 2.4) * 0.1 + baySwitchPop * 0.38;

      bayRays.forEach((ray, idx) => {
        ray.rotation.z =
          -0.18 + idx * 0.08 + Math.sin(elapsed * 0.4 + idx) * 0.04;
      });

      animateMotes(elapsed, dt);
    },

    updateMissionSelectBg(
      elapsed: number,
      dt: number,
      camera: THREE.PerspectiveCamera,
      aimX: number,
      aimY: number,
    ) {
      lobbyDioramaGroup.visible = false;
      hangarBayGroup.visible = true;
      berth3DGroup.visible = false;

      // Hide hangar ship & turntable spotlights so the 3 Mission cards pop cleanly
      bayShipPlane.visible = false;
      bayTurntableGlow.visible = false;
      bayShipShadow.visible = false;

      const coverScale = computeCoverScale(camera, 1.08);
      hangarBayGroup.scale.setScalar(coverScale);

      bayBgUniforms.uTime.value = elapsed;
      bayBgUniforms.uMissionMode.value = 1;

      const clampedAimX = THREE.MathUtils.clamp(aimX, -1, 1);
      const clampedAimY = THREE.MathUtils.clamp(aimY, -1, 1);
      bayBgPlane.position.x = THREE.MathUtils.damp(
        bayBgPlane.position.x,
        -clampedAimX * 0.14,
        4.5,
        dt,
      );
      bayBgPlane.position.y = THREE.MathUtils.damp(
        bayBgPlane.position.y,
        -clampedAimY * 0.08,
        4.5,
        dt,
      );

      // Subtle deep-ocean whale silhouette drifting in the background
      const cycle = (elapsed * 0.028 + 0.25) % 1;
      const wx = THREE.MathUtils.lerp(-4.2, 4.2, cycle) - clampedAimX * 0.24;
      const wy = 1.65 + Math.sin(elapsed * 0.72) * 0.12 - clampedAimY * 0.12;
      bayWhalePlane.position.set(wx, wy, 0.14);
      bayWhaleUniforms.uTime.value = elapsed;
      bayWhaleUniforms.uOffsetX.value = wx;
      bayWhaleUniforms.uAlpha.value = 0.42;

      // Sweeping abyssal god-rays
      bayRays.forEach((ray, idx) => {
        ray.rotation.z =
          -0.22 +
          idx * 0.09 +
          Math.sin(elapsed * 0.35 + idx) * 0.045 +
          clampedAimX * 0.03;
      });
      godRayMat.opacity = 0.032 + Math.sin(elapsed * 0.9) * 0.01;

      // Floating bioluminescent motes with multi-plane parallax
      bayMotes.position.x = THREE.MathUtils.damp(
        bayMotes.position.x,
        clampedAimX * 0.32,
        4.5,
        dt,
      );
      bayMotes.position.y = THREE.MathUtils.damp(
        bayMotes.position.y,
        clampedAimY * 0.18,
        4.5,
        dt,
      );
      animateMotes(elapsed, dt);
    },

    updateBerth3D(elapsed: number, _dt: number, thrusterSurgeTimer: number) {
      lobbyDioramaGroup.visible = false;
      hangarBayGroup.visible = false;
      berth3DGroup.visible = true;
      dockRingInner.rotation.z = elapsed * (thrusterSurgeTimer > 0 ? 1.1 : 0.3);
      dockRingOuter.rotation.z = -elapsed * 0.18;
      volumetricCones.forEach((cone, idx) => {
        cone.rotation.x = Math.sin(elapsed * 0.5 + idx) * 0.05;
      });
    },

    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
