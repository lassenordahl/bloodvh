use parry3d::math::Vector;
use parry3d::query::{PointQuery, Ray, RayCast};
use parry3d::shape::TriMesh;
use std::time::Instant;

fn read(name: &str) -> Vec<[u8; 4]> {
    let path = format!("{}/../data/{name}", env!("CARGO_MANIFEST_DIR"));
    std::fs::read(path).unwrap().chunks_exact(4).map(|b| b.try_into().unwrap()).collect()
}
fn vectors(name: &str) -> Vec<Vector> {
    let f: Vec<f32> = read(name).into_iter().map(f32::from_le_bytes).collect();
    f.chunks_exact(3).map(|v| Vector::new(v[0], v[1], v[2])).collect()
}
fn best<T>(rounds: u32, mut run: impl FnMut() -> T) -> (f64, T) {
    let mut ms = f64::INFINITY;
    let mut value = None;
    for _ in 0..rounds {
        let t = Instant::now();
        value = Some(run());
        ms = ms.min(t.elapsed().as_secs_f64() * 1e3);
    }
    (ms, value.unwrap())
}
fn report(what: &str, ms: f64, check: f64) {
    println!(r#"{{"library":"parry3d","what":"{what}","ms":{ms:.2},"check":{check:.1}}}"#);
}

fn main() {
    let positions = vectors("positions.f32");
    let index: Vec<u32> = read("indices.u32").into_iter().map(u32::from_le_bytes).collect();
    let indices: Vec<[u32; 3]> = index.chunks_exact(3).map(|t| [t[0], t[1], t[2]]).collect();
    let count = indices.len() as f64;
    // Copies are made outside the timer; parry takes ownership of its buffers.
    let mut copies: Vec<_> = (0..5).map(|_| (positions.clone(), indices.clone())).collect();
    let (ms, mut mesh) = best(5, || { let (p, i) = copies.pop().unwrap(); TriMesh::new(p, i).unwrap() });
    report("build", ms, count);
    report("refit", best(5, || mesh.set_vertices(&positions)).0, count);

    let rays: Vec<Ray> = vectors("rays.f32").chunks_exact(2).map(|r| Ray::new(r[0], r[1])).collect();
    let (ms, hits) = best(5, || rays.iter().filter(|r| mesh.cast_local_ray(r, f32::MAX, false).is_some()).count());
    report("raycast", ms, hits as f64);
    let points = vectors("points.f32");
    let (ms, total) = best(3, || points.iter().map(|p| (mesh.project_local_point(*p, false).point - *p).length() as f64).sum::<f64>());
    report("closest_point", ms, total);
}
