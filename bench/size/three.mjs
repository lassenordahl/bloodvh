// The same program as `bench/size/blood`, with three-mesh-bvh.
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from "three";
import { MeshBVH, SAH } from "three-mesh-bvh";

export function query(triangles, x, y) {
  const positions = [], indices = [];
  for (let i = 0; i < triangles; i++) {
    positions.push(i, 0, 0, i + 1, 0, 0, i, 1, i);
    indices.push(i * 3, i * 3 + 1, i * 3 + 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(new BufferAttribute(new Uint32Array(indices), 1));
  const bvh = new MeshBVH(geometry, { strategy: SAH });
  const from = new Vector3(x, y, -5);
  const hit = bvh.raycastFirst(new Ray(from, new Vector3(0, 0, 1)), DoubleSide);
  return (hit ? hit.distance : 0) + bvh.closestPointToPoint(from).distance;
}
