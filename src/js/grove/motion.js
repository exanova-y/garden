import { sway } from "./hang.js";

// Each box covers the whole motion, so a paused group can always come back into view.
export function motion(THREE, litter, swinging, centre, radius) {
  const [down, along] = [new THREE.Vector3(0, -1, 0), new THREE.Vector3()];
  const frustum = new THREE.Frustum();
  const clip = new THREE.Matrix4();
  const leaves = new THREE.Box3().setFromCenterAndSize(
    new THREE.Vector3(centre[0], 0, centre[1]),
    new THREE.Vector3(3 * radius + 0.5, 1.5, 3 * radius + 0.5),
  );
  const hanging = new THREE.Box3();
  for (const { pose } of swinging) {
    const span = pose.width + 0.05 * (pose.bough.y - pose.y);
    hanging.expandByPoint(new THREE.Vector3(pose.x - span, pose.y - span, pose.z - span));
    hanging.expandByPoint(new THREE.Vector3(pose.x + span, pose.bough.y, pose.z + span));
  }

  function swing(seconds) {
    for (const { pose, thing, thread } of swinging) {
      const now = sway(pose, seconds);
      thing.position.set(now.x, now.y, now.z);
      thing.rotation.y = now.yaw;
      // Tied at the thing's upper edge.
      along.set(now.x - pose.bough.x, now.y + pose.width * 0.42 - pose.bough.y, now.z - pose.bough.z);
      thread.position.copy(pose.bough);
      thread.scale.y = along.length();
      thread.quaternion.setFromUnitVectors(down, along.normalize());
    }
  }

  swing(0);
  return (seconds, camera) => {
    if (camera) {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    }
    const flutter = !camera || frustum.intersectsBox(leaves);
    const moving = swinging.length > 0 && (!camera || frustum.intersectsBox(hanging));
    if (flutter) litter.update(seconds);
    if (moving) swing(seconds);
    return { flutter, sway: moving };
  };
}
