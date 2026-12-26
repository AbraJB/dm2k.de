// Portale zwischen den Welten der Bühne: Die Kamera fliegt am alten Objekt vorbei durch einen Ring, in dem schon die nächste Welt zu sehen ist.
export default function ({ T, renderer, scene, cam, mat, glow, box, clamp, smooth }) {
  const ring = new T.Group(), D0 = 13, FOV = cam.fov; ring.visible = false; scene.add(cam); cam.add(ring);
  // Fester Ring: dunkler Reif mit Segmenten, die gegenläufig drehen
  const hoop = new T.Group(), teeth = new T.InstancedMesh(box(.2, .1, .13, .03), mat("#5b28dc", { roughness: .28 }), 18), studs = new T.InstancedMesh(box(.1, .035, .15, .012), glow("#6df266", 1.7), 18), q = new T.Object3D();
  hoop.add(new T.Mesh(new T.TorusGeometry(1.045, .045, 16, 120), mat("#0d0a14", { roughness: .3 })), new T.Mesh(new T.TorusGeometry(1, .011, 10, 120), new T.MeshBasicMaterial({ color: "#eaffdf" })), teeth, studs); ring.add(hoop);
  const place = (o, turn, r) => { for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + turn; q.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); q.rotation.set(0, 0, a + Math.PI / 2); q.updateMatrix(); o.setMatrixAt(i, q.matrix); } o.instanceMatrix.needsUpdate = true; }; place(teeth, 0, 1.09); place(studs, .1745, 1.075); teeth.frustumCulled = studs.frustumCulled = false;
  const add = o => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, ...o }), time = { value: 0 }, tint = { value: new T.Color() }, heat = { value: 1 };
  // Flammenkranz um den Reif
  ring.add(new T.Mesh(new T.RingGeometry(.72, 1.75, 160, 1), add({ uniforms: { t: time, c: tint, h: heat }, vertexShader: "varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `
    varying vec2 p;uniform float t,h;uniform vec3 c;
    float n2(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}
    float ns(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(n2(i),n2(i+vec2(1,0)),f.x),mix(n2(i+vec2(0,1)),n2(i+vec2(1,1)),f.x),f.y);}
    void main(){float r=length(p),d=r-1.02;vec2 u=p/r;float s=t*1.6+r*2.2;vec2 w=mat2(cos(s),-sin(s),sin(s),cos(s))*u;
      float f=ns(w*5.+r*3.)*.55+ns(w*13.-r*6.+t)*.3+ns(w*29.+t*2.)*.15;
      float out_=d>0.?exp(-d*mix(13.,3.2,f*f)):exp(d*16.);float core=exp(-abs(d)*30.);
      float fade=smoothstep(1.75,1.35,r)*smoothstep(.72,.86,r);
      vec3 k=mix(c,vec3(.43,.95,.4),smoothstep(.35,.7,f));vec3 o=(k*out_*(.45+f*1.4)+vec3(.85,1.,.8)*core*.6)*h*fade;float m=max(o.r,max(o.g,o.b));gl_FragColor=vec4(o/max(m,.001),min(1.,m));}` })));
  // Funken, die der Drehung nach davonfliegen
  const N = 260, seed = new Float32Array(N * 3).map(() => Math.random()), dust = new T.BufferGeometry(); dust.setAttribute("position", new T.BufferAttribute(seed, 3));
  const sparks = new T.Points(dust, add({ uniforms: { t: time, h: heat, s: { value: 1 } }, vertexShader: `uniform float t,s;varying float a;varying float g;void main(){float l=fract(t*(.45+position.y*.6)+position.z);float w=position.x*6.2832+t*1.1;vec2 e=vec2(cos(w),sin(w)),o=vec2(-e.y,e.x);vec2 p=e*(1.04+l*l*.35)+o*l*(.35+position.z*.7);a=(1.-l)*smoothstep(0.,.08,l);g=position.y;vec4 m=modelViewMatrix*vec4(p,(position.y-.5)*l*1.2,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(22.,s*(.012+position.z*.024)*length(modelMatrix[0].xyz)/max(.05,-m.z));}`, fragmentShader: "varying float a,g;uniform float h;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(.43,.95,.4),vec3(.8,.66,1.),step(.6,g))+pow(max(0.,1.-d),3.),a*h*smoothstep(1.,.2,d));}" })); sparks.frustumCulled = false; ring.add(sparks);
  // Unsichtbare Scheibe: Was hinter dem Portal steht, wird von der nächsten Welt verdeckt, was davor schwebt, bleibt sichtbar
  const plug = new T.Mesh(new T.CircleGeometry(1, 96), new T.MeshBasicMaterial({ colorWrite: false })); plug.renderOrder = -5; ring.add(plug);
  // Radiert die neue Welt außerhalb des Rings wieder weg
  const flat = new T.Scene(), eye = new T.OrthographicCamera(-1, 1, 1, -1, -1, 1), cut = new T.Mesh(new T.RingGeometry(1, 60, 128, 1), new T.MeshBasicMaterial({ color: "#000", opacity: 0, transparent: true, blending: T.NoBlending, depthTest: false, depthWrite: false, toneMapped: false })); cut.frustumCulled = false; flat.add(cut);
  renderer.autoClear = false;

  // k: 0 bis 1 zwischen zwei Welten. Gibt den Ausschnitt fürs HTML zurück: Mitte und Radius in halben Bildhöhen
  const hole = (k, lift) => {
    const a = cam.aspect, r0 = Math.min(.66, a * .86), end = Math.hypot(1, a) * 1.3, x = clamp(k / .3) - 1, open = 1 + 2.3 * x ** 3 + 1.3 * x ** 2, go = clamp((k - .2) / .6);
    return { r: r0 * open * (end / r0) ** (go ** 1.35), open, r0, y: lift / 3.154 * (1 - smooth(go)), all: k >= .8 };
  };
  return {
    hole, fov: k => FOV + 20 * Math.sin(Math.PI * clamp((k - .08) / .92)) ** 2,
    draw(t, k, show, color, lift) {
      cam.fov = this.fov(k); cam.updateProjectionMatrix(); renderer.clear();
      if (!k) { ring.visible = false; show(0); renderer.render(scene, cam); return null; }
      const h = hole(k, lift), tan = Math.tan(cam.fov * Math.PI / 360); ring.visible = false; show(1); renderer.render(scene, cam);
      if (h.all) return h;
      eye.left = -cam.aspect; eye.right = cam.aspect; eye.updateProjectionMatrix(); cut.scale.setScalar(Math.max(.0001, h.r)); cut.position.y = h.y; renderer.render(flat, eye); renderer.clearDepth();
      const D = D0 * h.r0 * h.open / Math.max(.0001, h.r), R = h.r * D * tan; ring.visible = true; ring.scale.setScalar(Math.max(.0001, R)); ring.position.set(0, h.y * D * tan, -D);
      time.value = t; tint.value.set(color); heat.value = clamp(k / .1); sparks.material.uniforms.s.value = renderer.domElement.height * 1.1; hoop.rotation.z = -t * .5 - k * 5; place(studs, .1745 + t * .9 + k * 7, 1.075);
      show(0); renderer.render(scene, cam); ring.visible = false; return h;
    },
  };
}
