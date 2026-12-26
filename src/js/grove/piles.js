import { heap } from "./heap.js";
import { pin } from "./bark.js";
import { motion } from "./motion.js";
import { sheetTexture } from "./sheet.js";
import { blankBack, bow, wornSheet, wrapped } from "./weather.js";
import { contact } from "./contact.js";
import { shadePaper } from "./paper.js";
import { readable } from "./reader.js";
import { scatterLeaves } from "./leaves.js";

// The front page, fallen to the forest floor: every print, sheet and cut-out
// on the desk is in the forest at /. data/positions-3d.js says where:
// "bark" wraps each pile round the trunk of a tree of its own; "ground" spreads the
// pages where the visitor first looks, with the pictures and cut-outs in
// heaps. Ginkgo leaves lie over the ground either way.
//
//   const ground = await layGround(THREE);   // a THREE.Group on y = 0
//   scene.add(ground);  ...  ground.update(seconds) each frame
//
// THREE is passed in so this folder does not care how the page loads it.
// Options: grove (default: /grove.json, built by data/grove.js), centre [x, z],
// radius of the leaf scatter in metres, scale (metres per desk em), leaves
// (how many), seed, and from the forest trunkAt(tree, y) for the bark's surface
// and boughsOf(tree) for points on its branches.

const BORDER = "#f1ead6"; // the paper edge of a print, as in src/css/garden.css

export async function layGround(THREE, options = {}) {
  const { centre = [0, -1.5], radius = 4, scale = 0.02, leaves = 700, seed = 2026 } = options;
  const grove = options.grove || (await (await fetch("/grove.json")).json());
  const shaded = await shadePaper();
  const waiting = [];
  const bark = { scale, trunkAt: options.trunkAt, boughsOf: options.boughsOf, available: options.available };
  const poses = grove.lay === "bark"
    ? pin(grove.piles, { ...bark, waiting })
    : heap(grove.piles.flatMap(pile => pile.things), { centre, scale, seed });

  const ground = new THREE.Group();
  ground.name = "grove";
  const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const loader = new THREE.TextureLoader();
  const edge = new THREE.MeshStandardMaterial({ color: BORDER, roughness: 1 });
  // A thread is a unit-tall sliver, stretched each frame from its branch to its thing.
  const strand = new THREE.CylinderGeometry(0.003, 0.003, 1, 5).translate(0, -0.5, 0);
  const twine = new THREE.MeshStandardMaterial({ color: "#3a2f20", roughness: 1 });
  const swinging = [];
  const linked = [];
  const pages = [];
  const bookmarks = new Map();
  const shade = contact(THREE, options.depth);

  function place(pose) {
    const { item, width } = pose;
    const thing = new THREE.Group();
    thing.name = item.name;
    thing.userData = { name: item.name, kind: item.kind, upright: Boolean(pose.upright), hanging: Boolean(pose.hanging) };
    thing.position.set(pose.x, pose.y, pose.z);
    // Upright, a roll turns the sheet in its own plane, to lean sideways with its trunk.
    if (pose.upright) thing.rotation.set(pose.pitch, pose.yaw, pose.roll, "YZX");
    else thing.rotation.set(pose.pitch, pose.yaw, pose.roll, "YXZ");
    // The shadow behind a sheet `across` metres wide, which wrapped is narrower and falls back further.
    const shadow = (across, down) => {
      if (!pose.bend) return shade(thing, across, down, item.kind === "paper" ? -4 * bow(0.5) : 0);
      const half = across / 2 / pose.bend;
      return shade(thing, 2 * pose.bend * Math.sin(half), down, 4 * pose.bend * (1 - Math.cos(half)));
    };

    const material = new THREE.MeshStandardMaterial({ roughness: 0.95 });
    const face = new THREE.Mesh(flat, material);
    face.receiveShadow = true;
    // A thing hanging free is far enough from any surface for the sun's shadow map.
    face.castShadow = Boolean(pose.hanging);
    thing.add(face);

    if (item.kind === "paper") {
      material.map = sheetTexture(THREE, item, shaded);
      face.userData.links = material.map.userData.links;
      if (face.userData.links.length) linked.push(face);
      face.userData.item = item;
      pages.push(face);
      face.scale.set(width, 1, (width * item.height) / item.width);
      // The worn edge is cut out of the sheet's picture (weather.js); a curled corner shows its back.
      Object.assign(material, { alphaTest: 0.5, side: THREE.DoubleSide });
      blankBack(material);
      if (pose.upright) {
        face.geometry = wornSheet(THREE, item, width, pose.bend);
        shadow(face.scale.x, face.scale.z);
        if (item.bookmark) bookmarks.set(item.bookmark, face);
      }
    } else {
      // Square until the picture arrives and gives its true proportions.
      face.scale.set(width, 1, width);
      const mount = item.kind === "print" && new THREE.Mesh(flat, edge);
      if (mount) {
        mount.position.y = -0.001;
        mount.visible = false; // until the picture gives it its size
        mount.receiveShadow = true;
        thing.add(mount);
      } else {
        // Cut-outs keep their outline. Two-sided, since a feather may be seen from below a tilt.
        material.alphaTest = 0.5;
        material.side = THREE.DoubleSide;
      }
      material.visible = false;
      loader.load(item.src, map => {
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 8;
        material.map = map;
        material.visible = true;
        material.needsUpdate = true;
        let depth = (width * map.image.height) / map.image.width;
        // On a trunk a tall picture is shrunk to fit the square it was given.
        if (pose.cell && depth > pose.cell.height) {
          face.scale.x *= pose.cell.height / depth;
          depth = pose.cell.height;
        }
        face.scale.z = depth;
        if (pose.bend) face.geometry = wrapped(THREE, face.scale.x, pose.bend);
        // Reuse the cut-out's texture and material, even when it lives on a
        // distant tree. Its quill rests in the blank margin beside the title.
        const page = bookmarks.get(item.name);
        if (page) {
          const feather = face.clone();
          feather.geometry = flat;
          const length = page.scale.x * 0.28;
          feather.scale.multiplyScalar(length / depth);
          feather.rotation.set(0, -1.12, -0.11, "ZYX");
          feather.position.set(page.scale.x * 0.34, -0.007, -page.scale.z * 0.43);
          page.parent.add(feather);
        }
        // The desk's print has 0.6em of paper around the picture and 1.6em below it.
        if (mount) {
          mount.visible = true;
          mount.scale.set(face.scale.x + 1.2 * scale, 1, depth + 2.2 * scale);
          mount.position.z = 0.5 * scale;
          if (pose.bend) {
            mount.geometry = wrapped(THREE, mount.scale.x, pose.bend);
            mount.position.y = -0.002;
          }
          const under = pose.upright && shadow(mount.scale.x, mount.scale.z);
          if (under) under.position.z = mount.position.z;
        }
        options.changed?.(face.castShadow);
      });
    }
    ground.add(thing);
    if (pose.hanging) {
      const thread = new THREE.Mesh(strand, twine);
      ground.add(thread);
      swinging.push({ pose, thing, thread });
    }
  }

  poses.forEach(place);
  const litter = scatterLeaves(THREE, { poses: poses.filter(pose => !pose.upright), centre, radius, count: leaves, seed, changed: options.changed });
  ground.add(litter);
  // The link written under a tap or the pointer, or null. The scene opens it
  // instead of walking there.
  ground.linkAt = raycaster => {
    const [hit] = raycaster.intersectObjects(linked, false);
    if (!hit) return null;
    const [across, down] = [hit.uv.x, 1 - hit.uv.y];
    const spot = hit.object.userData.links.find(link => across >= link.left && across <= link.right && down >= link.top && down <= link.bottom);
    return spot ? spot.href : null;
  };
  readable(ground, pages, shaded?.blank);
  ground.update = motion(THREE, litter, swinging, centre, radius);
  // Keep the first sheets, their hit targets and their bookmarks alive as other trunks arrive.
  if (!waiting.length) shaded?.dispose();
  else ground.finish = () => {
    pin(waiting.splice(0), bark).forEach(place);
    shaded?.dispose();
    ground.update = motion(THREE, litter, swinging, centre, radius);
  };
  return ground;
}
