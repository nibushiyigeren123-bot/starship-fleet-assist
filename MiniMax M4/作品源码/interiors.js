/* global THREE */
'use strict';

let glowTexture;
function glowSprite(color, width, height = width, opacity = 1) {
  if (!glowTexture) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const falloff = ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [offset,a] of [[0,1],[.07,.83],[.17,.45],[.35,.16],[.65,.025],[1,0]]) {
      falloff.addColorStop(offset, `rgba(255,255,255,${a})`);
    }
    ctx.fillStyle = falloff; ctx.fillRect(0,0,128,128);
    glowTexture = new THREE.CanvasTexture(canvas);
  }
  const material = new THREE.SpriteMaterial({map:glowTexture,color,transparent:true,
    blending:THREE.AdditiveBlending,depthWrite:false,opacity,toneMapped:false});
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(width,height,1); return sprite;
}
function glowAt(scene, color, position, w, h = w, opacity = 1) {
  const sprite = glowSprite(color,w,h,opacity); sprite.position.set(...position);
  scene.add(sprite); return sprite;
}
function lamp(scene, color, intensity, range, x,y,z) {
  const l = new THREE.PointLight(color,intensity,range,1.55);
  l.position.set(x,y,z); scene.add(l); return l;
}

function cabinBase({fog = .0029, sky = null, floor = 0x1b263a, strength = .77} = {}) {
  const scene = new THREE.Scene();
  scene.background = C(0x070c16);
  scene.fog = new THREE.FogExp2(0x0c1321, fog);
  scene.add(new THREE.HemisphereLight(0xd3e2ff, floor, strength));
  if (sky) scene.add(sky);
  return scene;
}

function deck(batch, width, from, to, main, y = 0) {
  batch.bounds(-width/2,y-7,from,width/2,y-3,to,'dark');
  for(let z=from;z<to;z+=13) {
    const d = Math.min(12,to-z);
    batch.box(0,y-1,z+d/2,main-3,2,d,'metal');
    for(const s of [-1,1]) {
      batch.box(s*(width+main)/4,y-1,z+d/2,(width-main)/2-2,2,d,z%3 ? 'deep' : 'metal');
      batch.box(s*main/2,y,z+d/2,1,1,d-1,'cyan',.32);
      if(z%3===0) batch.box(s*(main/2+4),y,z+d/2,2,1,5,'amber',.36);
    }
  }
}

function rail(batch,x,y,z,len,axis) {
  const cross=axis==='x';
  batch.box(x,y+5,z,cross?len:1,1,cross?1:len,'grey');
  batch.box(x,y+3,z,cross?len:1,1,cross?1:len,'metal');
  for(let a=-len/2+2;a<len/2;a+=8) batch.box(x+(cross?a:0),y+2,z+(cross?0:a),1,5,1,'grey');
}

function bridge() {
  const scene = cabinBase({fog:.0017,sky:stellarBackground(.87),strength:.67});
  const b = new VoxelBatch(); deck(b,132,-68,-32,41); deck(b,132,-10,69,41);
  for(const s of [-1,1]) {
    b.box(s*39,-2,-21,54,5,22,'metal');
    b.box(s*14,-1,-21,3,5,24,'pale');
    b.box(s*12,-13,-21,2,24,22,'deep');
    b.box(s*11,-13,-21,1,19,2,'amber',1.06);
  }
  for(const z of [-32,-10]) b.box(0,-12,z,24,25,2,'metal');
  b.box(0,-26,-21,23,3,20,'dark');
  for(const s of [-1,1]) {
    b.box(s*45,11,-2,38,5,139,'grey');
    b.box(s*46,13,-2,36,3,135,'deep');
    b.box(s*61,30,-3,9,61,144,'dark');
    rail(b,s*25,14,-2,133,'z');
    for(let z=-54;z<=54;z+=20) {
      b.box(s*61,35,z,10,46,9,'grey');
      b.box(s*56,34,z,3,33,4,'pale');
      b.box(s*54,34,z,1,21,2,'cyan',.62);
      b.box(s*48,17,z,10,4,10,'dark');
      b.box(s*48,20,z+2,13,3,9,'metal');
      b.box(s*48,22,z+3,11,1,7,'cyan',1.55);
      b.box(s*42,28,z+6,2,9,2,'grey');
      b.box(s*45,29,z+7,10,6,1,'deep');
      b.box(s*45,29,z+6,8,4,1,z%3 ? 'amber' : 'cyan',.8);
      b.box(s*32,16,z+1,8,2,7,'metal');
      b.box(s*32,17,z+2,6,1,4,'amber',.65);
      b.box(s*12,0,z,5,1,1,'amber',.65);
      if(z<36) b.box(s*52,48,z,14,1,6,'cyan',.48);
    }
    for(let i=0;i<11;i++) b.box(s*23,(i+1)*.56,-61+i*2,9,i+1,2,'metal');
  }
  for(const z of [-61,-35,-2,37,67]) {
    frame(b,0,30,z,129,61,6,6,'metal');
    b.box(0,55,z,104,5,4,'pale');
    b.box(0,51,z,105,2,4,'deep');
    for(const s of [-1,1]) {
      b.box(s*46,49,z,22,5,8,'grey');
      b.box(s*45,46,z,21,1,6,'amber',.49);
    }
  }
  b.box(0,59,0,128,5,136,'deep');
  for(const x of [-45,-23,0,23,45]) b.box(x,54,6,4,3,106,'metal');
  frame(b,0,29,71,125,56,7,6,'grey');
  frame(b,0,30,74,112,46,3,2,'pale');
  for(const s of [-1,1]) b.box(s*39,33,73,3,48,5,'metal');
  b.box(0,2,10,41,6,38,'deep');
  b.box(0,6,10,34,4,32,'grey');
  b.box(0,8,10,25,3,26,'metal');
  for(const s of [-1,1]) {
    b.box(s*13,9,10,2,2,24,'amber',1);
    b.box(s*11,12,7,4,5,9,'dark');
    b.box(s*11,15,9,3,1,7,'cyan',.73);
    b.box(s*19,31,24,18,8,2,'metal');
    b.box(s*19,31,22,16,6,1,'deep');
    for(let i=0;i<3;i++) b.box(s*19,29+i*2,21,13-i*3,1,1,'cyan',.69);
  }
  b.box(0,11,10,16,2,17,'cyan',1.2);
  scene.add(b.mesh());

  const holoBatch = new VoxelBatch();
  for(const [x,y,z,d,w] of [[0,0,0,18,4],[-8,-3,4,7,2],[8,-2,5,7,2],[-12,2,-3,6,2],[11,2,-4,6,2],[-9,1,-11,4,1],[10,-4,-13,5,1]]) {
    holoBatch.box(x,y,z,w,1,d,'gold',1.9);
    holoBatch.box(x,y+1,z,w*.35,1,d*.63,'amber',1.1);
    for(const s of [-1,1]) holoBatch.box(x+s*w*.75,y,z-2,1,1,d*.58,'amber',1.22);
    holoBatch.box(x,y,z-d/2-4,1,1,4,'cyan',.75);
  }
  const holo = holoBatch.mesh(); holo.position.set(0,22,10); scene.add(holo);
  const chart=new VoxelBatch();
  for(let i=0;i<25;i++) chart.box(-4+i*.48,-4,4+i*.75,1,1,1,'amber',.87);
  for(const [x,z,w] of [[5,27,3],[9,23,2],[2,31,2],[11,29,2],[-2,25,1]]) {
    chart.box(x,0,z,w,2,w,'amber',1.04);chart.box(x-1,1,z-1,1,1,2,'gold',.85);
  }
  const chartMesh=chart.mesh();chartMesh.position.set(0,23,10);scene.add(chartMesh);
  glowAt(scene,0xff9431,[0,19,10],49,34,.39);
  glowAt(scene,0x5dcfff,[0,11.5,10],29,17,.55);
  lamp(scene,0xffab58,102,67,0,24,10);
  lamp(scene,0x9fceff,210,132,8,31,60);
  lamp(scene,0x6eb2ff,74,91,-21,28,-40);
  lamp(scene,0xffc998,74,83,40,25,-16);
  const outside = new THREE.Group();
  for(const [i,pos] of [[0,[-93,-3,236]],[1,[48,22,190]],[2,[80,-33,346]],[3,[-208,53,372]],[4,[140,64,457]],[5,[-20,-75,550]]]) {
    const ship=escort(i%2===0);
    ship.position.set(...pos); ship.rotation.y=-.57; outside.add(ship);
  }
  outside.children.forEach(mesh=>{ const m=hullMaterial.clone(); m.onBeforeCompile=hullMaterial.onBeforeCompile; m.fog=false; mesh.material=m; });
  scene.add(outside);
  return {scene, move(u,t) {
    holo.rotation.y=-.4+t*.25; holo.position.y=21+1.1*Math.sin(t*1.5);
    chartMesh.rotation.y=holo.rotation.y;
    outside.position.set(-6*u,0,24*u);
    const descent=ease(u,.82,1), approach=ease(u,0,.83);
    return [[lerp(38,-2,approach),lerp(lerp(42,23,approach),5,descent),lerp(lerp(-57,-15,approach),-21,descent)],
      [lerp(7,0,descent),lerp(19,-21,descent),lerp(27,-18,descent)],46.4];
  }};
}

function core() {
  const scene = cabinBase({fog:.00215,floor:0x24233d,strength:.66});
  const b = new VoxelBatch();
  for(const x of [-126,126]) b.box(x,126,0,10,256,254,'dark');
  for(const z of [-126,126]) b.box(0,126,z,251,257,10,'dark');
  b.box(0,-4,0,255,8,255,'metal'); b.box(0,254,0,255,8,255,'deep');
  const levels = [15,57,99,141,183,225];
  for(const y of levels) {
    for(const s of [-1,1]) {
      b.box(s*99,y,0,52,7,245,'metal'); b.box(0,y,s*99,145,7,52,'metal');
      b.box(s*73,y+2,0,5,3,145,'pale'); b.box(0,y+2,s*73,144,3,5,'pale');
      b.box(s*71,y,0,1,2,146,'amber',.48); b.box(0,y,s*71,145,2,1,'amber',.48);
      rail(b,s*74,y+4,0,145,'z'); rail(b,0,y+4,s*74,145,'x');
      for(let n=-109;n<=109;n+=18) {
        b.box(s*112,y+5,n,17,2,11,'deep'); b.box(n,y+5,s*112,10,2,17,'deep');
        b.box(s*90,y-5,n,28,3,5,'grey'); b.box(n,y-5,s*89,5,3,28,'grey');
      }
      for(const n of [-60,-22,22,60]) {
        b.box(s*120,y+20,n,10,41,11,'grey'); b.box(n,y+20,s*120,11,41,9,'metal');
        b.box(s*114,y+21,n,2,26,4,'cyan',.42);
      }
    }
  }
  for(const x of [-103,103]) for(const z of [-103,103]) {
    b.box(x,126,z,17,254,17,'grey');
    b.box(x*.94,126,z*.94,6,254,6,'metal');
    for(const y of [29,70,113,155,197,238]) b.box(x*.925,y,z*.925,2,35,3,'amber',.32);
  }
  for(const y of [23,76,134,235]) for(const s of [-1,1]) {
    b.box(s*95,y,0,57,10,13,'metal');
    b.box(s*94,y+6,0,54,4,8,'pale');
    b.box(s*91,y+8,0,48,2,2,'amber',.91);
    if(y===23||y===235) {
      b.box(0,y,s*91,13,10,64,'metal');
      b.box(0,y+6,s*92,8,4,57,'pale');
      b.box(0,y+8,s*90,2,2,49,'amber',.91);
    }
  }
  scene.add(b.mesh());
  const spine = new VoxelBatch();
  for(const [y,w,h] of [[10,43,23],[29,34,17],[55,25,38],[96,20,44],[131,28,26],[169,20,45],[204,28,25],[232,38,22]]) {
    spine.box(0,y,0,w,h,w,'dark');
    for(const s of [-1,1]) {
      spine.box(s*w*.51,y,0,2,h*.85,w*.57,'gold',1.5);
      spine.box(0,y,s*w*.52,w*.59,h*.85,2,'amber',1.5);
      spine.box(s*w*.59,y+1,s*w*.49,6,h*.93,7,'grey');
      spine.box(s*w*.56,y,w*-.51*s,5,h*.92,5,'pale');
    }
  }
  scene.add(spine.mesh());
  const rings=[];
  for(const [i,y] of [33,76,120,166,214].entries()) {
    const m = new VoxelBatch(), w= i%2?41:54;
    for(const s of [-1,1]) {
      m.box(s*w/2,0,0,3,5,w-4,'grey'); m.box(0,0,s*w/2,w+4,5,3,'grey');
      m.box(s*(w/2-2),-2,0,1,3,w-5,'gold',1.4); m.box(0,-2,s*(w/2-2),w-5,3,1,'amber',1.5);
      for(const n of [-1,1]) m.box(s*w/2,0,n*w/2,7,7,7,'pale');
    }
    const mesh = m.mesh(); mesh.position.y=y; scene.add(mesh); rings.push({mesh,y});
  }
  const pulse = [];
  for(let i=0;i<6;i++) {
    const y=32+i*37;
    pulse.push([glowAt(scene,0xff8627,[0,y,0],95,70,.45),lamp(scene,0xffa442,260,142,13,y,13)]);
  }
  lamp(scene,0x9bcbff,315,190,-94,182,-74);
  lamp(scene,0x95ceff,230,182,55,92,-107);
  return {scene, move(u,t) {
    rings.forEach(({mesh,y},i)=>{ mesh.rotation.y=(i%2?1:-1)*(.39+t*.27)+i*.25; mesh.position.y=y+Math.sin(t*.9+i)*2; });
    pulse.forEach(([sprite,light],i)=>{ const p=Math.sin(t*4-i*.75); sprite.material.opacity=.37+p*.14; light.intensity=285+p*92; });
    const descend=norm(u,0,.78), exit=ease(u,.78,1), angle=lerp(-2.69,.45,descend);
    const radius=lerp(62,112,exit);
    return [[radius*Math.cos(angle),lerp(214,126,descend),radius*Math.sin(angle)],
      [0,lerp(102,131,descend),lerp(0,-18,exit)],61.9];
  }};
}

function hangar() {
  const scene = cabinBase({fog:.0018,sky:stellarBackground(.75),strength:.69});
  const b = new VoxelBatch(); deck(b,144,-185,187,39);
  for(let z=-175;z<178;z+=46) {
    frame(b,0,37,z,142,74,9,8,'metal',true);
    frame(b,0,37,z+2,128,61,3,3,'grey',true);
    b.box(0,68,z,114,7,13,'pale');
    b.box(0,61,z,124,6,7,'deep');
    for(const s of [-1,1]) {
      b.box(s*55,57,z+3,16,7,12,'grey');
      b.box(s*57,52,z+3,9,2,7,'amber',1.3);
      b.box(s*68,33,z,8,68,18,'grey');
      b.box(s*64,32,z,2,47,5,'amber',.45);
      b.box(s*57,42,z+21,28,6,9,'dark');
      b.box(s*56,36,z+23,20,8,10,'metal');
      b.box(s*47,33,z+23,7,5,7,'grey');
      b.box(s*45,25,z+23,2,13,3,'cyan',1.0);
      b.box(s*47,3,z+22,38,6,37,'grey');
      b.box(s*47,6,z+22,32,2,31,'deep');
      b.box(s*31,6,z+22,2,2,29,'amber',.8);
      b.box(s*47,25,z+30,30,4,4,'metal');
      b.box(s*61,50,z+21,4,13,39,'deep');
      b.box(s*66,29,z+21,1,12,38,'dark');
      for(let p=0;p<7;p++) b.box(s*67,43,z+6+p*5,2,4,2,'cyan',.51);
    }
  }
  for(const s of [-1,1]) {
    b.box(s*73,33,-9,6,69,355,'dark');
    b.box(s*52,70,-5,6,8,365,'metal');
    b.box(s*29,71,-1,3,3,359,'grey');
    b.box(s*8,0,-11,1,2,342,'amber',.65);
    for(let z=-181;z<=171;z+=11) {
      b.box(s*11,0,z,2,1,6,'amber',.83);
      b.box(s*22,1,z,1,1,7,'cyan',1.21);
    }
  }
  b.box(0,76,-2,142,6,365,'deep');
  frame(b,0,37,187,142,75,16,8,'pale',true);
  frame(b,0,37,191,123,62,9,3,'amber',true);
  frame(b,0,35,-183,142,72,11,8,'pale',true);
  scene.add(b.mesh());

  const idle=skiff();
  for(const s of [-1,1]) for(const [i,z] of [-151,-106,-60,-14,32,78,124].entries()) {
    if((i+(s===1?1:0))%3===0) continue;
    const copy=idle.clone(); copy.rotation.y=(s===1?-.30:.30); copy.position.set(s*45,10,z); scene.add(copy);
  }
  const outgoing = Array.from({length:8},()=>idle.clone());
  outgoing.forEach(ship=>{
    ship.add(glowSprite(0x6de1ff,26,11,.75)); ship.children[0].position.z=-17;
    scene.add(ship);
  });
  for(const z of [-145,-76,-6,66,133]) {
    lamp(scene,0xffbc73,124,126,z%2 ? -40 : 42,43,z);
    glowAt(scene,0xff9d58,[z%2 ? -55 : 55,52,z-30],27,19,.30);
  }
  lamp(scene,0x7cabff,310,157,0,47,168);
  lamp(scene,0x8bd5ff,172,112,7,24,-122);
  return {scene, move(u) {
    outgoing.forEach((m,i)=>{
      const k=i%4,s=k%2?1:-1,p=norm(u,k*.045,k*.045+.84);
      if(i<4) {
        m.position.set(s*lerp(11,48,ease(p,.47,.86)),lerp(16+k*1.5,10,ease(p,.52,.86)),lerp(-217-k*20,12+k*26,ease(p,0,1)));
        m.rotation.y=s*.37*ease(p,.45,.72)*(1-ease(p,.72,1));
      } else {
        m.position.set(s*lerp(45,11,ease(p,.21,.5)),lerp(10,19,ease(p,.15,.79))+k*1.5,lerp(5+k*30,235+k*17,ease(p,0,1)));
        m.rotation.y=-s*.33*ease(p,.1,.31)*(1-ease(p,.31,.68));
      }
    });
    const up=ease(u,.80,1);
    return [[lerp(-23,7,u),lerp(18,49,up),lerp(-191,162,u)],
      [lerp(5,9,u),lerp(19,74,up),lerp(31,174,u)],67.4];
  }};
}

function conduit() {
  const scene = cabinBase({fog:.0022,strength:.54});
  const b = new VoxelBatch(); deck(b,104,-179,178,33);
  const machines=[];
  for(const z of [-161,-126,-91,-56,-21,14,49,84,119,154]) {
    frame(b,0,37,z,107,74,9,8,'deep',true);
    frame(b,0,36,z+1,92,63,5,5,'grey',true);
    b.box(0,63,z,88,8,6,'metal');
    b.box(0,60,z,46,2,3,'amber',.8);
    for(const s of [-1,1]) {
      b.box(s*42,27,z+13,17,57,23,'dark');
      b.box(s*38,27,z+13,14,51,20,'metal');
      b.box(s*34,30,z+13,10,37,14,'pale');
      b.box(s*28,29,z+13,4,29,12,'dark');
      for(let i=0;i<7;i++) b.box(s*25,16+4*i,z+13,2,2,11,'amber',1.13);
      b.box(s*40,58,z+12,9,4,28,'grey');
      b.box(s*30,57,z+13,9,5,11,'metal');
      b.box(s*21,53,z+14,14,5,8,'grey');
      b.box(s*19,49,z+14,13,4,6,'deep');
      b.box(s*14,48,z+14,3,2,5,'amber',.73);
      b.box(s*20,1,z+13,4,3,26,'metal');
      b.box(s*21,3,z+13,1,1,17,'cyan',.62);
      const unit = new VoxelBatch();
      unit.box(0,0,0,15,9,11,'deep'); unit.box(-s*3,1,0,12,7,8,'grey'); unit.box(-s*9,0,0,4,5,6,'gold',1.38);
      const m=unit.mesh(); scene.add(m); machines.push({m,s,z});
    }
  }
  for(const s of [-1,1]) {
    b.box(s*55,34,0,5,72,357,'dark');
    b.box(s*11,1,0,2,2,355,'amber',.87);
    b.box(s*9,57,0,6,6,357,'metal');
    b.box(s*10,54,0,2,2,345,'amber',1.1);
    b.box(s*19,68,0,5,8,358,'deep');
  }
  b.box(0,74,0,104,8,358,'deep');
  frame(b,0,33,173,99,61,12,10,'metal');
  frame(b,0,32,178,76,54,4,5,'amber');
  frame(b,0,32,182,60,46,5,6,'gold');
  b.box(0,32,188,66,50,7,'dark');
  for(let i=-5;i<=5;i++) b.box(4*i,32,184,2,35-Math.abs(i)*4,1,'amber',2.7);
  scene.add(b.mesh());
  const carrier = new VoxelBatch();
  carrier.box(0,0,0,8,8,15,'metal'); carrier.box(0,0,0,5,5,18,'gold',1.9);
  carrier.box(0,5,0,2,2,15,'amber',1.52); carrier.box(0,-5,0,2,2,15,'amber',1.52);
  const cells=Array.from({length:16},(_,i)=>{const m=carrier.mesh(); scene.add(m); return m;});
  for(const z of [-132,-53,26,104,168]) {
    lamp(scene,0xffa853,152,116,(z<0?-1:1)*23,30,z);
    glowAt(scene,0xff8d41,[2,51,z],18,10,.29);
  }
  lamp(scene,0xaed7ff,107,122,-14,25,-101);
  glowAt(scene,0xff8c26,[0,34,180],112,77,.74);
  return {scene,move(u,t) {
    machines.forEach(({m,s,z})=>{m.position.set(s*(32-6*(.5+.5*Math.sin(t*2+z*.11))),37,z+12);});
    cells.forEach((m,i)=>{
      const z=172-((i*23+Math.max(0,t-35)*59)%344);
      const branch=ease(-z,12,78);
      m.position.set((i%2?1:-1)*lerp(i%3?11:3,25,branch),i%4<2?6:49,z);
    });
    const turn=ease(u,.47,.79)*(1-ease(u,.79,1));
    return [[lerp(9,-4,u),lerp(25,21,u),lerp(58,-144,u)],
      [turn*34,lerp(24,31,u),lerp(185,32,u)],53.1];
  }};
}
