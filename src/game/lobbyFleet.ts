import * as THREE from 'three';
import type { ShipClassId } from './types';

// Pad centres and hull widths measured on the 1376 × 768 lobby painting.
// Both layers use the same 16 × 9 plane, including its crop on narrow screens.
const pads = [
  { x: 719, deckY: 585, width: 393, yaw: -107, ship: 'vanguard_interceptor', light: 0xa8e6ff },
  { x: 203, deckY: 550, width: 237, yaw: -103, ship: 'leviathan_assault', light: 0xff516e },
  { x: 410, deckY: 538, width: 128, yaw: -109, ship: 'echo_tactical', light: 0x73cfff },
  { x: 1052, deckY: 539, width: 118, yaw: 108, ship: 'abyssal_talon', light: 0xa494ff },
  { x: 1225, deckY: 555, width: 220, yaw: 106, ship: 'abyssal_sovereign', light: 0xffbf53 },
] as const;

export function createLobbyFleet(
  renderer: THREE.WebGLRenderer,
  backdrop: THREE.Texture,
  glow: THREE.Texture,
  createModel: (shipId: ShipClassId, equipped: boolean) => THREE.Group,
) {
  const group = new THREE.Group();
  const quad = new THREE.PlaneGeometry();
  const contact = new THREE.MeshBasicMaterial({
    map: glow, color: 0x020711, transparent: true, opacity: 0.85, depthWrite: false,
  });

  // Each berth has a fixed view. Photograph the actual meshes when the loadout
  // changes so the five detailed ships cost only a few quads per lobby frame.
  const studio = new THREE.Scene();
  const reflections = backdrop.clone();
  reflections.mapping = THREE.EquirectangularReflectionMapping;
  studio.environment = reflections;
  studio.environmentIntensity = 0.85;
  studio.add(new THREE.HemisphereLight(0x79c2ff, 0x061427, 0.7));
  const key = new THREE.DirectionalLight(0xc9e6ff, 1.5);
  key.position.set(-3, 7, 4);
  const rim = new THREE.DirectionalLight(0x61bfff, 2.6);
  rim.position.set(0, 3, -4);
  const padLight = new THREE.DirectionalLight(0xffffff, 1.35);
  padLight.position.set(-2, -1, 3);
  studio.add(key, rim, padLight);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  camera.position.z = 20;

  const berths = pads.map(pad => {
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType, samples: Math.min(4, renderer.capabilities.maxSamples),
    });
    // The metal receives the same cool, low exposure as the surrounding bay.
    const hullMaterial = new THREE.MeshBasicMaterial({
      map: target.texture, color: 0x6a87a5, transparent: true, depthWrite: false,
    });
    const hull = new THREE.Mesh(quad, hullMaterial);
    const reflection = new THREE.Mesh(quad, hullMaterial.clone());
    reflection.material.opacity = 0.16;
    reflection.material.side = THREE.DoubleSide;
    const shadow = new THREE.Mesh(quad, contact);
    const anchor = new THREE.Group();
    anchor.position.set((pad.x / 1376 - 0.5) * 16, (0.5 - pad.deckY / 768) * 9, 0.012);
    anchor.add(shadow, reflection, hull);
    group.add(anchor);
    return { target, hull, shadow, reflection, lastKey: '' };
  });

  let pending: { shipId: ShipClassId; loadoutKey: string } | undefined;
  function setLoadout(shipId: ShipClassId, loadoutKey: string) {
    pending = { shipId, loadoutKey };
  }

  function update() {
    if (!pending || !backdrop.image) return;
    const { shipId, loadoutKey } = pending;
    pads.forEach((pad, i) => {
      const berth = berths[i];
      const equipped = i === 0;
      // Exchange places when a flanking ship becomes the player's centrepiece.
      const id = equipped ? shipId : pad.ship === shipId ? pads[0].ship : pad.ship;
      const nextKey = equipped ? loadoutKey : id;
      if (berth.lastKey === nextKey) return;

      const model = createModel(id, equipped);
      model.rotation.set(0.23, THREE.MathUtils.degToRad(pad.yaw), 0);
      const bounds = new THREE.Box3().setFromObject(model, true);
      const size = bounds.getSize(new THREE.Vector3());
      model.position.sub(bounds.getCenter(new THREE.Vector3()));
      const width = size.x * 1.025;
      const height = size.y + size.x * 0.025;
      camera.left = -width / 2;
      camera.right = width / 2;
      camera.bottom = -height / 2;
      camera.top = height / 2;
      camera.updateProjectionMatrix();
      padLight.color.setHex(pad.light);
      studio.add(model);
      const pixels = Math.ceil(pad.width * 2);
      berth.target.setSize(pixels, Math.ceil(pixels * height / width));
      const previousTarget = renderer.getRenderTarget();
      const clearColor = renderer.getClearColor(new THREE.Color());
      const clearAlpha = renderer.getClearAlpha();
      try {
        renderer.setRenderTarget(berth.target);
        renderer.setClearColor(0x000000, 0);
        renderer.render(studio, camera);
      } finally {
        renderer.setRenderTarget(previousTarget);
        renderer.setClearColor(clearColor, clearAlpha);
        studio.remove(model);
      }
      const w = pad.width / 1376 * 16;
      const h = w * height / width;
      berth.hull.scale.set(w, h, 1);
      berth.hull.position.set(0, h / 2, 0.003);
      berth.shadow.scale.set(w * 1.06, w * 0.095, 1);
      berth.reflection.scale.set(w, -h * 0.20, 1);
      berth.reflection.position.set(0, -h * 0.10, 0.001);
      berth.lastKey = nextKey;
    });
    pending = undefined;
  }

  function dispose() {
    for (const { target, hull, reflection } of berths) {
      target.dispose();
      hull.material.dispose();
      reflection.material.dispose();
    }
    quad.dispose();
    contact.dispose();
    reflections.dispose();
  }
  return { group, setLoadout, update, dispose };
}
