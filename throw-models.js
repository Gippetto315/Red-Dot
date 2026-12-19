import * as THREE from 'three';

const colors = [0xff7529, 0xd7e8f2, 0x39e9ff];

function material(color, glow = 0) {
  return new THREE.MeshStandardMaterial({
    color, roughness: .48, metalness: .25, emissive: color, emissiveIntensity: glow
  });
}

// Each type has its own silhouette. All instances share geometry and materials.
function build(kind) {
  const root = new THREE.Group();
  const body = material([0x525942, 0x485668, 0x132943][kind]);
  const dark = material(0x10161d);
  const metal = material(0xabaea3);
  const stripe = material(colors[kind], .86);
  function part(geometry, finish, x, y, z) {
    const mesh = new THREE.Mesh(geometry, finish);
    mesh.position.set(x, y, z);
    root.add(mesh);
    return mesh;
  }
  function band(radius, y, height, finish) {
    return part(new THREE.CylinderGeometry(radius, radius, height, 20), finish, 0, y, 0);
  }
  if (kind === 0) {
    part(new THREE.SphereGeometry(.85, 18, 12), dark, 0, 0, 0).scale.y = 1.06;
    for (let i = 0; i < 5; i++) {
      const y = (i - 2) * .32;
      const radius = Math.sqrt(.86 ** 2 - y * y);
      const block = new THREE.BoxGeometry(radius * .46, .275, .17);
      for (let j = 0; j < 12; j++) {
        const angle = j * Math.PI / 6;
        const tile = part(block, i === 3 ? stripe : body, radius * Math.sin(angle), y, radius * Math.cos(angle));
        tile.rotation.y = angle;
      }
    }
  } else if (kind === 1) {
    band(.62, 0, 1.68, body);
    for (const side of [-1, 1]) {
      band(.66, side * .8, .105, metal);
      band(.63, side * .54, .17, stripe);
    }
    band(.64, 0, .42, dark);
  } else {
    part(new THREE.IcosahedronGeometry(.84, 1), body, 0, 0, 0);
    for (let i = 0; i < 3; i++) {
      const ring = part(new THREE.TorusGeometry(.83, .075, 7, 22), stripe, 0, 0, 0);
      ring.rotation.y = i * Math.PI / 3;
    }
    band(.88, 0, .19, metal);
    return root;
  }
  band(.32, .94, .34, dark);
  part(new THREE.BoxGeometry(.94, .14, .27), metal, .18, 1.13, 0);
  part(new THREE.BoxGeometry(.13, .87, .23), metal, .79, .79, 0).rotation.z = .48;
  part(new THREE.TorusGeometry(.23, .042, 8, 16), metal, -.46, 1.09, .13);
  return root;
}

export function createThrowLayer() {
  const models = colors.map((_, i) => build(i));
  const objects = new Map();
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 1600);
  camera.position.z = 800;
  const key = new THREE.DirectionalLight(0xfff0d8, 3);
  key.position.set(-2, 4, 3);
  scene.add(key, new THREE.HemisphereLight(0xdbe8ff, 0x746954, 1.9));

  return function renderThrows(renderer, width, height, items) {
    for (const [key, model] of objects) {
      if (!items.some(item => item.key === key)) {
        scene.remove(model);
        objects.delete(key);
      }
    }
    if (!items.length) return;
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    for (const item of items) {
      let model = objects.get(item.key);
      if (!model) {
        model = models[item.kind].clone();
        scene.add(model);
        objects.set(item.key, model);
      }
      model.position.set(item.x - width / 2, height / 2 - item.y, item.radius * 3);
      model.rotation.set(item.spin, item.spin * .63, item.spin * .43);
      model.scale.setScalar(item.radius);
    }
    renderer.clearDepth();
    renderer.render(scene, camera);
  };
}

