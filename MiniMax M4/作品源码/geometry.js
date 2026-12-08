/* global THREE */
'use strict';

const V = (...xyz) => new THREE.Vector3(...xyz);
const C = value => new THREE.Color(value);
const { lerp, clamp, smoothstep } = THREE.MathUtils;
const norm = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ease = (t, a, b) => smoothstep(t, a, b);
const TAU = 2 * Math.PI;
function random(seed) {
  return () => {
    seed |= 0;
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const palette = {
  pale: 0xaab8c9, white: 0xc7d2dc, grey: 0x7e91aa, blue: 0x4f6681,
  metal: 0x35445d, deep: 0x141e34, dark: 0x080e20,
  amber: 0xffa553, gold: 0xffddb1, cyan: 0x80dbff, ice: 0xc8f6ff,
  rock: 0x524e57, rockLight: 0x746477, rockShade: 0x332d3e,
};
const colorTable = Object.fromEntries(Object.entries(palette).map(([key, value]) => [key, C(value)]));
const hullMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff, vertexColors: true, roughness: .74, metalness: .18,
});
hullMaterial.onBeforeCompile = shader => {
  shader.vertexShader = 'attribute vec3 radiant; varying vec3 vRadiant;\n' + shader.vertexShader;
  shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvRadiant = radiant;');
  shader.fragmentShader = 'varying vec3 vRadiant;\n' + shader.fragmentShader;
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vRadiant;');
};

// A solid rectangular run of unit cells has the same exterior as its six
// merged faces. Round the interval endpoints, never the object's global pose.
class VoxelBatch {
  constructor(xScale=1,yScale=1,zScale=1) {
    this.surfaces=new Map();
    this.xScale=xScale; this.yScale=yScale; this.zScale=zScale;
  }
  box(x, y, z, w, h, d, tone = 'pale', emissive = 0) {
    return this.bounds(x - w / 2, y - h / 2, z - d / 2,
      x + w / 2, y + h / 2, z + d / 2, tone, emissive);
  }
  bounds(x0, y0, z0, x1, y1, z1, tone, emissive = 0) {
    x0 = Math.round(x0*this.xScale); y0 = Math.round(y0*this.yScale); z0 = Math.round(z0*this.zScale);
    x1 = Math.max(x0 + 1, Math.round(x1*this.xScale)); y1 = Math.max(y0 + 1, Math.round(y1*this.yScale));
    z1 = Math.max(z0 + 1, Math.round(z1*this.zScale));
    const col = colorTable[tone] || C(tone);
    const faces = [[0,-1,x0,y0,z0,y1,z1],[0,1,x1,y0,z0,y1,z1],
      [1,-1,y0,z0,x0,z1,x1],[1,1,y1,z0,x0,z1,x1],
      [2,-1,z0,x0,y0,x1,y1],[2,1,z1,x0,y0,x1,y1]];
    for (const [axis,normal,depth,u0,v0,u1,v1] of faces) {
      const key=`${axis}/${normal}/${depth}`;
      if(!this.surfaces.has(key))this.surfaces.set(key,{axis,normal,depth,rects:[]});
      this.surfaces.get(key).rects.push({u0,v0,u1,v1,col,emissive});
    }
    return this;
  }
  mesh(material = hullMaterial) {
    const positions=[],normals=[],colors=[],glow=[];
    for(const {axis,normal,depth,rects} of this.surfaces.values()) {
      const factor=axis===1?(normal===1?1:.85):.95;
      const N=[0,0,0]; N[axis]=normal;
      const p=(u,v)=>axis===0?[depth,u,v]:axis===1?[v,depth,u]:[u,v,depth];
      for(let i=0;i<rects.length;i++) {
        const {u0,v0,u1,v1,col,emissive}=rects[i];
        let patches=[[u0,v0,u1,v1]];
        // Paint the uppermost lattice panel once. Coplanar runner faces in the
        // same mesh otherwise shimmer on long shots when hardware depth ties.
        for(let j=i+1;j<rects.length&&patches.length;j++) {
          const r=rects[j];
          if(r.u0>=u1||r.u1<=u0||r.v0>=v1||r.v1<=v0)continue;
          const rest=[];
          for(const patch of patches) {
            const [a,b,c,d]=patch,l=Math.max(a,r.u0),rr=Math.min(c,r.u1),bottom=Math.max(b,r.v0),top=Math.min(d,r.v1);
            if(l>=rr||bottom>=top){rest.push(patch);continue;}
            if(a<l)rest.push([a,b,l,d]);if(rr<c)rest.push([rr,b,c,d]);
            if(b<bottom)rest.push([l,b,rr,bottom]);if(top<d)rest.push([l,top,rr,d]);
          }
          patches=rest;
        }
        for(const [a,b,c,d] of patches) {
          const pts=[p(a,b),p(c,b),p(c,d),p(a,d)];
          for(const k of (normal===1?[0,1,2,0,2,3]:[0,2,1,0,3,2])) {
            positions.push(...pts[k]); normals.push(...N);
            colors.push(col.r*factor,col.g*factor,col.b*factor);
            glow.push(col.r*emissive,col.g*emissive,col.b*emissive);
          }
        }
      }
    }
    const geom = new THREE.BufferGeometry();
    for (const [key,data] of [['position',positions],['normal',normals],['color',colors],['radiant',glow]]) {
      geom.setAttribute(key, new THREE.Float32BufferAttribute(data, 3));
    }
    geom.computeBoundingSphere();
    return new THREE.Mesh(geom, material);
  }
}

function frame(batch, x, y, z, w, h, d, rim, tone, openFloor=false) {
  batch.box(x - (w-rim)/2, y, z, rim, h, d, tone);
  batch.box(x + (w-rim)/2, y, z, rim, h, d, tone);
  if(!openFloor)batch.box(x, y - (h-rim)/2, z, w-2*rim, rim, d, tone);
  batch.box(x, y + (h-rim)/2, z, w-2*rim, rim, d, tone);
}

function turret(batch, x, y, z, size, point = 1) {
  batch.box(x,y,z,size*2.7,size*.55,size*2.9,'deep');
  batch.box(x,y+point*.42*size,z,size*2.35,size*.5,size*2.2,'grey');
  batch.box(x,y+point*.78*size,z-5,size*1.65,size*.45,size*1.15,'pale');
  for (const s of [-1,1]) {
    batch.box(x+s*.44*size,y+point*.68*size,z+size, size*.39,size*.39,size*2.9,'deep');
    batch.box(x+s*.44*size,y+point*.70*size,z+1.4*size,size*.26,size*.26,size*2.5,'metal');
    batch.box(x+s*.44*size,y+point*.70*size,z+2.64*size,size*.39,size*.43,size*.30,'grey');
    batch.box(x+s*.44*size,y+point*.70*size,z+2.81*size,size*.20,size*.18,size*.09,'amber',1.4);
  }
}

function engine(batch, x,y,z,w,h) {
  // The hot throat sits behind three nested, genuinely open, stepped collars.
  frame(batch,x,y,z,w,h,18,Math.max(2,w*.095),'metal');
  frame(batch,x,y,z-6,w*.87,h*.83,12,Math.max(2,w*.057),'pale');
  frame(batch,x,y,z-13,w*.70,h*.70,12,Math.max(2,w*.044),'deep');
  frame(batch,x,y,z-18,w*.61,h*.57,4,Math.max(1,w*.024),'cyan');
  batch.box(x,y,z+7,w*.65,h*.64,2,'dark');
  for(let i=-2;i<=2;i++) batch.box(x+i*w*.117,y,z+5,w*.07,h*.51,2,'ice',1.7);
}

function flagship() {
  const b = new VoxelBatch(.53,.69,1), rnd = random(7401);
  // Main planes are quiet. The recesses in each join carry the denser rhythms.
  b.box(0,-5,-32,184,66,896,'deep');
  b.box(0,-37,-11,112,44,989,'metal');
  b.box(0,-60,-26,66,40,977,'deep');
  b.box(0,-80,-48,30,20,938,'grey');
  b.box(0,-85,84,15,11,535,'dark');
  const wedges = [
    // aft to prow: z ends, half width, floor, deck height
    [-504,-448,116,-32,52],[-448,-382,155,-46,64],[-382,-267,179,-49,66],
    [-267,-142,194,-45,56],[-142,-23,169,-41,52],[-23,91,147,-36,49],
    [91,190,124,-29,43],[190,280,101,-25,35],[280,357,79,-20,30],
    [357,417,62,-16,25],[417,469,48,-13,21],[469,506,34,-10,15],
    [506,536,24,-8,12],[536,548,17,-6,10],
  ];
  for (const [i,[lo,hi,w,bot,top]] of wedges.entries()) {
    const z=(lo+hi)/2,d=hi-lo, mid=(top+bot)/2;
    b.box(0,mid,z,w*1.78,top-bot,d,'deep');
    for (const s of [-1,1]) {
      const hangar = i === 4 || i === 5;
      // Under the sheer is a swept double shelf, with a running deep seam.
      b.box(s*w*.55,bot+7,z,w*.85,14,d-2,i%3 ? 'blue' : 'grey');
      b.box(s*w*.72,bot-2,z+3,w*.47,7,d-8,'pale');
      b.box(s*w*.83,top-13,z,w*.36,8,d-2,'grey');
      b.box(s*w*.58,top-3,z,w*.83,10,d-2,i%3===1 ? 'white' : 'pale');
      b.box(s*w*.79,top+3,z+1,w*.33,3,d-5,'white');
      b.box(s*w*.38,top+2,z,w*.122,3,d-7,'metal');
      b.box(s*w*.38,top+4,z+1,w*.027,1,d-12,'grey');
      const n = Math.max(2,Math.floor(d/26));
      for(let j=0;j<n;j++) {
        const zz=lo+(j+.5)*d/n;
        if (!hangar) b.box(s*(w*.94),mid-2,zz,12,Math.max(4,top-bot-27),6,'metal');
        b.box(s*(w*.94),top-22,zz,Math.max(2,w*.13),3,Math.max(2,d/n-12),i%2?'ice':'grey',i%2?.65:0);
        b.box(s*(w*.77),bot-7,zz,w*.27,5,6,'blue');
        if (i<10) {
          b.box(s*(w*.77-rnd()*w*.11),top+5,zz,w*.16,2,6+i*.4,'grey');
          for(let n=0;n<5;n++) {
            const px=s*(w*.55+rnd()*w*.32), pz=zz+(rnd()-.5)*15;
            b.box(px,top+4,pz,1+Math.floor(rnd()*3),1,1+Math.floor(rnd()*3),'blue');
          }
        }
      }
    }
  }
  // Bridge citadel and spine, each terrace stepped back from the previous one.
  for (const [z,w,y,h,d] of [[-190,131,57,29,264],[-171,108,77,25,246],[-155,77,96,23,220],[-122,46,111,19,99],[33,67,61,21,161],[181,48,52,19,139],[302,27,41,18,124],[418,21,28,17,108],[505,14,17,13,78]]) {
    b.box(0,y,z,w,h,d,'deep');
    b.box(0,y+h*.45,z,w*.92,5,d-3,'pale');
    for (const s of [-1,1]) {
      b.box(s*w/2,y+h*.18,z,w*.11,5,d-8,'grey');
      b.box(s*(w*.33),y+h*.52,z+6,w*.063,2,d-15,'white');
      for (let a=-d/2+10;a<d/2-10;a+=19) {
        b.box(s*w*.507,y+h*.26,z+a,2,2,10,'ice',.92);
        b.box(s*w*.35,y+h*.56,z+a,3,2,1,'metal');
      }
    }
  }
  for (const s of [-1,1]) {
    // The recessed blue-black slice is open below and interrupted by broad ribs.
    for (const z of [-355,-268,-167,-75,38,137,234,313,391,456]) {
      const w = 83 * (1 - Math.max(0,z+10)/620);
      b.box(s*w*.44,-67,z,w*.76,10,11,'pale');
      b.box(s*w*.47,-69,z,w*.55,10,4,'blue');
      b.box(s*w*.45,-78,z,w*.47,3,4,'cyan',.45);
    }
    for (const [z,x] of [[-335,143],[-240,168],[-41,149]]) {
      b.box(s*x,2,z,140,26,32,'deep');
      b.box(s*(x+12),16,z,135,13,23,'grey');
      b.box(s*(x+18),-14,z,102,8,17,'metal');
      b.box(s*(x+23),-19,z,85,2,5,'amber',.62);
    }
    const pod = [[-506,-440,48],[-440,-320,53],[-320,-188,45],[-188,-101,35],[-101,-38,22],[-38,-9,11]];
    for (const [lo,hi,w] of pod) {
      const x=s*230,z=(lo+hi)/2,d=hi-lo;
      b.box(x,4,z,w*2,76,d,'deep');
      b.box(x,41,z,w*1.82,17,d-2,'pale');
      b.box(x,52,z,w*1.37,9,d-6,'white');
      b.box(x,-36,z,w*1.71,13,d-3,'grey');
      b.box(x+s*w*.70,11,z,w*.71,29,d-2,'pale');
      b.box(x+s*w*.94,11,z,w*.24,14,d-7,'grey');
      for(let zz=lo+11;zz<hi-8;zz+=18) {
        b.box(x+s*w*1.08,9,zz,3,4,7,'cyan',.95);
        b.box(x+s*w*.42,57,zz,w*.32,2,4,'blue');
      }
    }
    engine(b,s*230,6,-515,86,70);
    for (const [x,y,z,w,h] of [[134,-61,-484,53,45],[78,47,-496,42,38]]) {
      b.box(s*x,y,z+82,w,h,166,'deep');
      b.box(s*x,y+h*.55,z+96,w*.89,7,151,'pale');
      b.box(s*x,y-h*.53,z+77,w*.78,9,157,'grey');
      b.box(s*x*.83,y*.8,z+115,w*1.7,13,21,'metal');
      b.box(s*x,y-h*.60,z+75,w*.19,3,155,'cyan',.66);
      engine(b,s*x,y,z,w,h);
    }
    // Side launch opening: hot lintel, deep mouth, visible crossbars and strips.
    const x = s*158;
    b.box(x,19,16,23,9,122,'white');
    b.box(x,-33,16,23,8,122,'pale');
    b.box(x,-3,-45,23,48,9,'pale');
    b.box(x,-3,78,23,48,9,'pale');
    b.box(s*156,-6,16,4,38,116,'dark');
    b.box(s*166,13,16,7,2,117,'amber',1.08);
    for (const z of [-31,-10,11,32,53]) {
      b.box(s*163,1,z,5,20,2,'metal');
      b.box(s*170,-26,z,4,2,8,'cyan',.9);
    }
    for (const [x,y,z,size] of [[122,57,-119,12],[99,54,18,10],[75,48,145,9],[38,47,275,10],[115,-51,-140,10],[70,-43,157,9]]) {
      turret(b,s*x,y,z,size,Math.sign(y));
    }
  }
  b.box(0,-47,-512,61,60,35,'deep');
  frame(b,0,106,-42,54,16,5,4,'grey');
  frame(b,0,106,-38,47,12,3,2,'pale');
  for(let i=-2;i<=2;i++) {
    b.box(i*9,106,-41,7,8,1,i%2?'amber':'gold',1.4);
    if(i<2)b.box(i*9+4.5,106,-38,2,10,5,'deep');
  }
  // Accelerator's barrellike volume is part of the keel and remains visible below it.
  for (const [z,w,y,h,d] of [[225,65,-56,35,168],[347,47,-43,39,109],[449,28,-30,31,107],[517,26,-27,27,63]]) {
    b.box(0,y,z,w,h,d,'deep');
    for(const s of [-1,1]) {
      b.box(s*w*.51,y-6,z,w*.16,h*.61,d-2,'grey');
      b.box(s*w*.59,y-4,z,w*.061,4,d-4,'amber',.65);
      b.box(s*w*.24,y-h*.48,z,3,4,d-11,'grey');
    }
    b.box(0,y-h*.58,z,w*.35,4,d-8,'amber',1.2);
  }
  frame(b,0,-25,553,35,28,10,6,'pale');
  frame(b,0,-25,559,27,19,5,3,'deep');
  b.box(0,-25,551,22,15,2,'gold',2.1);
  return b.mesh();
}

function escort(scout) {
  const b = new VoxelBatch();
  const segments = scout
    ? [[-92,-61,17,13],[-61,-34,23,15],[-34,13,18,12],[13,42,14,10],[42,64,9,7],[64,91,4,5]]
    : [[-90,-61,22,17],[-61,-25,31,20],[-25,13,26,17],[13,39,20,14],[39,59,14,11],[59,78,8,7]];
  for (const [lo,hi,w,h] of segments) {
    const z=(lo+hi)/2,d=hi-lo;
    b.box(0,0,z,w*2,h*2,d,'deep');
    b.box(0,-h-2,z,w*1.84,5,d-1,'grey');
    b.box(0,h,z,w*1.93,5,d-1,'pale');
    b.box(0,h+4,z,w*.74,7,d-5,'grey');
    b.box(0,h+8,z,w*.35,3,d-4,'white');
    for (const s of [-1,1]) {
      b.box(s*w*.93,h-6,z,w*.19,4,d-3,'white');
      for(let zz=lo+6;zz<hi-5;zz+=9) {
        b.box(s*w,0,zz,2,6,2,'grey');
        b.box(s*w,-4,zz+2,2,1,4,'cyan',.83);
      }
      b.box(s*w*.73,-h-4,z,w*.15,2,d-5,'blue');
    }
  }
  for(const s of [-1,1]) {
    const x=s*(scout?42:43), end=scout?5:-19;
    b.box(x*.72,0,-34,28,10,12,'metal');
    b.box(x*.70,7,-57,27,11,15,'grey');
    for(let i=0;i<3;i++) {
      const d=(end+87)/3,z=-87+d*(i+.5),w=18-i*4;
      b.box(x,1,z,w,23,d,'deep');
      b.box(x,12,z,w+2,6,d-2,'pale');
      b.box(x,-12,z,w,4,d-3,'grey');
      b.box(x,15,z,w*.65,3,d-5,'white');
    }
    engine(b,x,-1,-89,18,22);
    if(scout) {
      b.box(s*32,0,22,25,13,47,'deep');
      b.box(s*33,7,23,25,4,43,'grey');
      b.box(s*46,5,24,9,9,48,'pale');
      for(let i=0;i<4;i++) {
        const z=10+i*9;
        b.box(s*36,9,z,14,2,6,'dark');
        b.box(s*36,11,z,9,3,3,'metal');
        b.box(s*40,11,z,4,2,2,'amber',1.1);
      }
    } else {
      turret(b,s*28,16,-15,5); turret(b,s*19,15,15,5);
      turret(b,s*24,-21,-12,4,-1);
    }
  }
  if(!scout) for(const s of [-1,1]) engine(b,s*15,-7,-94,12,17);
  b.box(0,-1,scout?91:78,5,3,4,'amber',1.1);
  return b.mesh();
}

function skiff() {
  const b = new VoxelBatch(.43,.70,.76);
  for (const [z,w,h,d] of [[-11,15,6,6],[-5,18,7,7],[1,14,7,7],[6,10,6,5],[10,6,5,5],[14,3,4,4]]) {
    b.box(0,0,z,w,h,d,'metal');
    b.box(0,h*.6,z,w*.9,2,d-1,'pale');
  }
  b.box(0,5,0,6,3,12,'deep');
  b.box(0,6,4,4,1,3,'amber',1.3);
  for (const s of [-1,1]) {
    b.box(s*9,0,-6,6,3,13,'grey');
    b.box(s*11,-1,-9,2,2,7,'pale');
    b.box(s*7,0,-15,3,3,2,'ice',2.2);
  }
  return b.mesh();
}

function lightRig(scene, {ambient = 1.03, sun = 2.5, color = 0xffead6, from = [480,750,630]} = {}) {
  scene.add(new THREE.HemisphereLight(0xc4dfff,0x52678e,ambient));
  const key = new THREE.DirectionalLight(color,sun);
  key.position.set(...from); scene.add(key);
  const fill = new THREE.DirectionalLight(0x719fff,.83);
  fill.position.set(-3,2,-4); scene.add(fill);
  const under = new THREE.DirectionalLight(0xb1c8eb,1.03);
  under.position.set(6,-7,3); scene.add(under);
}
