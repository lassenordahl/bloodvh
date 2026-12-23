//! The same program as `bench/size/blood`, with parry3d.
use parry3d::math::Vector;
use parry3d::query::{PointQuery, Ray, RayCast};
use parry3d::shape::TriMesh;

#[unsafe(no_mangle)]
pub extern "C" fn query(triangles: u32, x: f32, y: f32) -> f32 {
    let mut positions = Vec::new();
    let mut indices = Vec::new();
    for i in 0..triangles {
        let at = i as f32;
        positions.extend([Vector::new(at, 0.0, 0.0), Vector::new(at + 1.0, 0.0, 0.0), Vector::new(at, 1.0, at)]);
        indices.push([i * 3, i * 3 + 1, i * 3 + 2]);
    }
    let Ok(mesh) = TriMesh::new(positions, indices) else { return -1.0 };
    let from = Vector::new(x, y, -5.0);
    let mut sum = 0.0;
    if let Some(t) = mesh.cast_local_ray(&Ray::new(from, Vector::new(0.0, 0.0, 1.0)), f32::MAX, false) { sum += t; }
    sum + (mesh.project_local_point(from, false).point - from).length()
}
