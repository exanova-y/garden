import { prng, topAt } from "./heap.js";
import { heightAt } from "./relief.js";

// Fallen maple leaves, the same scans the maples wear (ambientCG LeafSet027),
// scattered over the floor and over whatever lies on it. One instanced mesh per
// picture keeps a few hundred leaves to nine draw calls.
const PICTURES = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `/assets/woodland/leaves/${n}.webp`);
// Fallen leaves are mostly red and yellow; the green ones (2, 5, 6) are the odd finds.
const SHARE = [0.13, 0.05, 0.16, 0.17, 0.02, 0.05, 0.13, 0.14, 0.15];

function pick(roll) {
  let total = 0;
  for (let i = 0; i < SHARE.length; i++) if (roll < (total += SHARE[i])) return i;
  return 0;
}

export function scatterLeaves(THREE, { poses, centre, radius, count, seed, changed }) {
  const random = prng(seed + 1);
  const group = new THREE.Group();
  group.name = "leaves";
  const lots = PICTURES.map(() => []);
  for (let i = 0; i < count; i++) {
    // Denser underfoot, thinning toward the trees.
    const r = radius * 1.5 * Math.pow(random(), 0.62);
    const angle = random() * Math.PI * 2;
    const x = centre[0] + r * Math.cos(angle);
    const z = centre[1] + r * Math.sin(angle);
    const top = topAt(poses, x, z);
    const covered = top > -Infinity;
    // The picture's side; the blade fills about two thirds of it, 7 to 13 cm.
    const size = 0.11 + random() * 0.08;
    lots[pick(random())].push({
      x, z, size,
      // Each leaf gets its own height so overlapping ones do not flicker; a
      // leaf over a heap rests on top of it, flat, so it does not cut the paper.
      y: (covered ? top + 0.006 : heightAt(x, z) + 0.012) + i * 0.00002,
      yaw: random() * Math.PI * 2,
      pitch: covered ? 0 : (random() * 2 - 1) * 0.14,
      roll: covered ? 0 : (random() * 2 - 1) * 0.14,
      phase: random() * Math.PI * 2,
      stirs: !covered && random() < 0.15,
      shade: 0.72 + random() * 0.28,
    });
  }

  const shape = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const loader = new THREE.TextureLoader();
  const pose = new THREE.Object3D();
  const place = (leaf, lift = 0, turn = 0) => {
    pose.position.set(leaf.x, leaf.y + lift, leaf.z);
    pose.rotation.set(leaf.pitch + turn, leaf.yaw, leaf.roll + turn * 0.6, "YXZ");
    pose.scale.setScalar(leaf.size);
    pose.updateMatrix();
    return pose.matrix;
  };
  const meshes = lots.map((leaves, i) => {
    const map = loader.load(PICTURES[i], () => changed?.());
    map.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
    const mesh = new THREE.InstancedMesh(shape, material, leaves.length);
    const tint = new THREE.Color();
    leaves.forEach((leaf, j) => {
      mesh.setMatrixAt(j, place(leaf));
      mesh.setColorAt(j, tint.setRGB(leaf.shade, leaf.shade * 0.95, leaf.shade * 0.85));
    });
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  });

  // A slow gust crosses the clearing and lifts the edge of a few loose leaves.
  group.update = seconds => {
    lots.forEach((leaves, i) => {
      leaves.forEach((leaf, j) => {
        if (!leaf.stirs) return;
        const gust = Math.max(0, Math.sin(seconds * 0.35 + leaf.x * 0.8));
        const flutter = gust * Math.sin(seconds * 3.1 + leaf.phase);
        meshes[i].setMatrixAt(j, place(leaf, gust * 0.012, flutter * 0.22));
      });
      meshes[i].instanceMatrix.needsUpdate = true;
    });
  };
  return group;
}
