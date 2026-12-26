// Splitter, die bei Treffern und Explosionen durch die Luft fliegen
export function splitter({ T, W }, scene, n = 160, size = .13, floor = -99) {
  const m = new T.InstancedMesh(new T.TetrahedronGeometry(size), W.mat("#ffffff", { flatShading: true, roughness: .25 }), n), list = Array.from({ length: n }, () => ({ life: 0, p: new T.Vector3(), v: new T.Vector3() })), D = new T.Object3D(), col = new T.Color(); let at = 0;
  m.frustumCulled = false; scene.add(m); for (let i = 0; i < n; i++) m.setColorAt(i, col.set("#ffffff"));
  return {
    los(pos, count, speed, colors) { for (let i = 0; i < count; i++) { const b = list[at], a = Math.random() * 6.283, y = Math.random() * 1.6 - .5, s = speed * (.4 + Math.random() * .8); b.life = 1; b.p.copy(pos); b.v.set(Math.cos(a) * s, y * s + speed * .3, Math.sin(a) * s); m.setColorAt(at, col.set(colors[i % colors.length])); at = (at + 1) % n; } m.instanceColor.needsUpdate = true; },
    update(t, dt) { list.forEach((b, i) => { b.life = Math.max(0, b.life - dt * 1.1); b.v.y -= dt * 9.8; b.p.addScaledVector(b.v, dt); if (b.p.y < floor) { b.p.y = floor; b.v.y *= -.4; b.v.x *= .6; b.v.z *= .6; } D.position.copy(b.p); D.rotation.set(t * 7 + i, t * 5 + i, i); D.scale.setScalar(b.life > 0 ? Math.min(1, b.life * 1.6) : .0001); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.instanceMatrix.needsUpdate = true; },
  };
}
