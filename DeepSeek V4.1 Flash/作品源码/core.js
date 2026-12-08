/* global THREE, FleetStage */
'use strict';

const F = globalThis.Fleet = (() => {
  const { Vector3, Group, Mesh, Color } = THREE;
  const pi = Math.PI;
  const grid = FleetStage.createVoxelGrid(1);
  const stage = FleetStage.createStage(document.querySelector('canvas'), { near: 0.35, far: 23000 });
  const { renderer } = stage;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  const exterior = new Group();
  stage.scene.add(exterior);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, u) => a + (b - a) * u;
  const phase = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const smooth = (t, a, b) => { const u = phase(t, a, b); return u * u * (3 - 2 * u); };
  const mod = (a, b) => ((a % b) + b) % b;
  const v = (x, y, z) => new Vector3(x, y, z);
  function rng(seed) {
    let s = seed;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  const material = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const emit = (color, power) => new THREE.MeshStandardMaterial({ color: new Color(color).multiplyScalar(.22), emissive: color, emissiveIntensity: power, roughness: .6 });
  const m = {
    hull: material('#3B4A5A', .55, .35),
    panel: material('#4A5A6B', .56, .34),
    under: material('#293747', .63, .26),
    dark: material('#10141E', .85, .2),
    edge: material('#8FA3B8', .22, .9),
    seam: material('#60778C', .47, .63),
    ice: emit('#78F0FF', 2.2), dim: emit('#78F0FF', .53),
    ember: emit('#FF7A2A', 1.7), hot: emit('#FFE3B0', 3.6),
    rock: material('#6E5A46', .95, .02),
    rockD: material('#241F1A', .95, 0),
    rockL: material('#9A8873', .95, 0),
  };
  const faces = [
    [[1,0,0],[1,0,0],[1,1,0],[1,1,1],[1,0,1]], [[-1,0,0],[0,0,1],[0,1,1],[0,1,0],[0,0,0]],
    [[0,1,0],[0,1,1],[1,1,1],[1,1,0],[0,1,0]], [[0,-1,0],[0,0,0],[1,0,0],[1,0,1],[0,0,1]],
    [[0,0,1],[1,0,1],[1,1,1],[0,1,1],[0,0,1]], [[0,0,-1],[0,0,0],[0,1,0],[1,1,0],[1,0,0]],
  ];
  // Integer blocks are runs of the same one-unit lattice, reduced to planar faces.
  // Exposed one-cell trim is left separate where the camera can read it.
  class Blocks {
    constructor() { this.buffers = new Map(); }
    box(x, y, z, sx, sy, sz, name = 'hull') {
      if (sx <= 0 || sy <= 0 || sz <= 0) return;
      if (!this.buffers.has(name)) this.buffers.set(name, { p: [], n: [], i: [] });
      const { p, n, i } = this.buffers.get(name);
      for (const [normal, ...corners] of faces) {
        const start = p.length / 3;
        for (const [a, b, c] of corners) {
          p.push((x + a * sx) * grid.pitch, (y + b * sy) * grid.pitch, (z + c * sz) * grid.pitch);
          n.push(...normal);
        }
        i.push(start, start + 1, start + 2, start, start + 2, start + 3);
      }
    }
    line(a, b, width, name, interval = 2) {
      const d = Math.round(Math.max(...a.map((x, i) => Math.abs(b[i] - x))));
      const seen = new Set();
      for (let j = 0; j <= d; j += interval) {
        const at = a.map((x, i) => Math.round(mix(x, b[i], j / Math.max(1, d)) - width / 2));
        const key = at.join();
        if (!seen.has(key)) { seen.add(key); this.box(...at, width, width, width, name); }
      }
    }
    ring(radius, depth, y, sy, name, inset = radius - depth) {
      for (let z = -radius; z < radius; z++) {
        const n = Math.floor(Math.sqrt(Math.max(0, radius * radius - (z + .5) ** 2)));
        const cut = Math.floor(Math.sqrt(Math.max(0, inset * inset - (z + .5) ** 2)));
        if (cut > 0) {
          this.box(-n, y, z, n - cut, sy, 1, name);
          this.box(cut, y, z, n - cut, sy, 1, name);
        } else this.box(-n, y, z, 2 * n, sy, 1, name);
      }
    }
    make() {
      const group = new Group();
      for (const [name, { p, n, i }] of this.buffers) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
        g.setIndex(i);
        g.computeBoundingSphere();
        group.add(new Mesh(g, m[name]));
      }
      return group;
    }
  }
  function place(group, object, x = 0, y = 0, z = 0) {
    object.position.set(x, y, z);
    group.add(object);
    return object;
  }
  function lights(group, upper, ground, hemi, direction, key, position) {
    group.add(new THREE.HemisphereLight(upper, ground, hemi));
    place(group, new THREE.DirectionalLight(direction, key), ...position);
  }
  function point(group, p, color, power, range) {
    return place(group, new THREE.PointLight(color, power, range, 2), ...p);
  }
  function seededPointCloud(points, size, opacity) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(p => p.slice(0, 3)), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(points.flatMap(p => [...new Color(p[3])]), 3));
    return new THREE.Points(g, new THREE.PointsMaterial({
      vertexColors: true, size, sizeAttenuation: false, depthWrite: false, transparent: true,
      blending: THREE.AdditiveBlending, opacity,
    }));
  }
  function engine(b, x, y, z, radius) {
    const r = radius;
    // Hollow rectangular nozzle, with three receding rims and an illuminated chamber.
    for (let k = 0; k < 3; k++) {
      const o = r - k * 2, h = k ? k === 1 ? 3 : 6 : 3, bx = x + [0,3,6][k], wall=o<=3?1:2;
      const mat = ['edge', 'under', 'dark'][k];
      b.box(bx, y - o, z - o, h, wall, 2 * o, mat);
      b.box(bx, y + o - wall, z - o, h, wall, 2 * o, mat);
      b.box(bx, y - o + wall, z - o, h, 2 * o - 2*wall, wall, mat);
      b.box(bx, y - o + wall, z + o - wall, h, 2 * o - 2*wall, wall, mat);
    }
    const c = Math.max(1, r - 6);
    b.box(x + 12, y - c, z - c, 2, 2 * c, 2 * c, 'ember');
    b.box(x + 11, y - Math.max(1,c-2), z - Math.max(1,c-2), 1, 2*Math.max(1,c-2), 2*Math.max(1,c-2), 'hot');
  }
  const plumeGeo = new THREE.CylinderGeometry(.36, 1, 1, 10, 1, true).rotateZ(Math.PI / 2).translate(-.5, 0, 0);
  function plume(group, x, y, z, radius, length, seed) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { clock: { value: 0 }, strength: { value: 1 }, seed: { value: seed } },
      vertexShader: 'varying vec2 uvv; varying float n; void main(){ uvv=uv; float facing=clamp(abs(dot(normalize(normalMatrix*normal),normalize(-(modelViewMatrix*vec4(position,1.)).xyz))),0.,1.); n=pow(1.-facing,1.6); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `
        varying vec2 uvv; varying float n; uniform float clock,strength,seed;
        void main(){
          float u=clamp(uvv.y,0.,1.);
          float stripes=.72+.15*sin(176.*uvv.x+u*17.+clock*7.+seed)+.13*sin(68.*uvv.x-u*33.+clock*11.);
          float density=pow(1.-u,2.3)*(.6+.4*sin(u*31.-clock*10.+seed)*exp(-u*2.));
          vec3 c=mix(vec3(2.95,1.62,.58),vec3(1.55,.24,.025),min(u*1.6+n*.38,1.));
          gl_FragColor=vec4(c,density*stripes*(1.-n*.68)*strength);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const mesh = place(group, new Mesh(plumeGeo, mat), x, y, z);
    return { mesh, mat, radius, length, seed };
  }
  const sky = new Mesh(new THREE.SphereGeometry(18200, 28, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { drift: { value: 0 } },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      varying vec3 p; uniform float drift;
      float h(vec3 x){return fract(sin(dot(x,vec3(127.1,311.7,87.61)))*43758.5453);}
      float n(vec3 x){
        vec3 i=floor(x),u=fract(x); u=u*u*(3.-2.*u);
        float a=mix(mix(h(i),h(i+vec3(1,0,0)),u.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),u.x),u.y);
        i.z+=1.;
        float b=mix(mix(h(i),h(i+vec3(1,0,0)),u.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),u.x),u.y);
        return mix(a,b,u.z);
      }
      float f(vec3 x){return .58*n(x)+.27*n(x*2.08)+.11*n(x*4.3)+.04*n(x*9.);}
      void main(){
        vec3 d=normalize(p);
        vec3 q=d*1.6;
        vec3 w=q+vec3(.12*sin(drift*0.08055365),.5,.7);
        float a=f(w+vec3(-f(w*1.3),f(w+6.),f(w-3.)));
        float b=f(q*1.82+vec3(4.,2.,1.)+vec3(f(w+21.),f(w*.86+32.),f(w*1.22+1.)));
        float band=exp(-abs(d.y+sin(d.x*.85+d.z*2.)*.25+.03)*2.);
        float mist=smoothstep(.28,.78,a)*band;
        float cyan=smoothstep(.59,.82,b)*(.24+.76*band);
        float fold=f(q*3.+vec3(a*4.,b*5.,a-b));
        vec3 c=vec3(.003,.006,.016)+vec3(.009,.024,.058)*mist+vec3(.012,.049,.053)*cyan;
        c+=vec3(.007,.012,.025)*smoothstep(.35,.8,fold)*band;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -100;
  stage.scene.add(sky);
  const starGroups = new Group();
  stage.scene.add(starGroups);
  const starRandom = rng(101);
  for (let tier = 0; tier < 3; tier++) {
    const stars = [];
    for (let j = 0; j < [1700, 620, 120][tier]; j++) {
      const angle = starRandom() * 2 * pi, u = starRandom() < .5 ? (starRandom() - .5) * 2 : Math.sin(angle * .9) * .2 + (starRandom() - .5) * .66;
      const rr = Math.sqrt(1 - u*u), dist = [4000, 7000, 12000, 17000][j % 4];
      stars.push([Math.sin(angle)*rr*dist, u*dist, Math.cos(angle)*rr*dist, [0x6384a2,0xe3efff,0x95c8cc,0xd7c9b4][j%4]]);
    }
    starGroups.add(seededPointCloud(stars, [1,1.45,2.2][tier], [.34,.57,.8][tier]));
  }
  const postScene = new THREE.Scene();
  const ortho = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const pixelPlane = new THREE.PlaneGeometry(2,2);
  const planeVertex = 'varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const sceneRT = new THREE.WebGLRenderTarget(1,1,{ type: THREE.HalfFloatType });
  const b1 = new THREE.WebGLRenderTarget(1,1,{ type: THREE.HalfFloatType, depthBuffer: false });
  const b2 = b1.clone();
  const blur = new THREE.Mesh(pixelPlane, new THREE.ShaderMaterial({
    uniforms: { source: { value: null }, axis: { value: new THREE.Vector2() }, mask: { value: 0 } },
    vertexShader: planeVertex, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D source;uniform vec2 axis;uniform float mask;varying vec2 tex;
      vec3 sampleGlow(vec2 p){vec3 x=texture2D(source,p).rgb;return mix(x,max(vec3(0.),x-.57),mask);}
      void main(){vec3 x=sampleGlow(tex)*.25;
        x+=(sampleGlow(tex+axis*1.4)+sampleGlow(tex-axis*1.4))*.24;
        x+=(sampleGlow(tex+axis*3.2)+sampleGlow(tex-axis*3.2))*.11;
        x+=(sampleGlow(tex+axis*5.4)+sampleGlow(tex-axis*5.4))*.025;
        gl_FragColor=vec4(x,1.);}`,
  }));
  const combine = new Mesh(pixelPlane, new THREE.ShaderMaterial({
    uniforms: { source: { value: sceneRT.texture }, bloom: { value: b2.texture } },
    vertexShader: planeVertex, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D source,bloom;varying vec2 tex;
      void main(){vec3 c=texture2D(source,tex).rgb + texture2D(bloom,tex).rgb*.52;
      vec2 a=(tex-.5)*vec2(1.05,.94);c*=1.-dot(a,a)*.23;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  }));
  postScene.add(blur, combine);
  function draw(t) {
    stage.resize();
    const { width, height } = renderer.domElement;
    if (sceneRT.width !== width || sceneRT.height !== height) {
      sceneRT.samples = width * height > 2300000 ? 2 : 4;
      sceneRT.setSize(width, height);
      b1.setSize(Math.ceil(width/3), Math.ceil(height/3));
      b2.setSize(b1.width, b1.height);
    }
    sky.position.copy(stage.camera.position).multiplyScalar(.87);
    sky.material.uniforms.drift.value = t;
    renderer.setRenderTarget(sceneRT);
    renderer.render(stage.scene, stage.camera);
    blur.visible = true; combine.visible = false;
    const u = blur.material.uniforms;
    u.source.value = sceneRT.texture; u.mask.value = 1; u.axis.value.set(1.5/width,0);
    renderer.setRenderTarget(b1);
    renderer.render(postScene, ortho);
    u.source.value = b1.texture; u.mask.value = 0; u.axis.value.set(0,.86/b1.height);
    renderer.setRenderTarget(b2);
    renderer.render(postScene, ortho);
    renderer.setRenderTarget(null);
    blur.visible = false; combine.visible = true;
    renderer.render(postScene, ortho);
  }
  return { THREE, stage, exterior, pi, grid, v, clamp, mix, phase, smooth, mod, rng, m, Blocks, place, lights, point, seededPointCloud, engine, plume, draw, stars: starGroups, sky };
})();
