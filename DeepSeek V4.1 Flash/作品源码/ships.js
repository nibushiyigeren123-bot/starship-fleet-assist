/* global Fleet */
'use strict';

const Ships = (() => {
  const { THREE, exterior, Blocks, pi, v, rng, smooth, clamp, mod, mix, place, plume, engine, m } = Fleet;
  const sail = new THREE.Group();
  exterior.add(sail);
  const flag = new THREE.Group();
  sail.add(flag);
  const ships = [], exhaust = [], bots = [], turrets = [];
  const addPlume = (g,...a) => { exhaust.push(plume(g,...a)); };
  const rand = rng(267);
  const sideStart = (s, a, width) => (s === 1 ? a : -a - width);
  function flagship() {
    const b = new Blocks();
    // Hollow armour scan; top and belly cross sections are stepped in 4-unit
    // slices under the longer (40–70-unit) overlapping rib plates.
    const hw = [[-550,42],[-450,55],[-250,64],[145,62],[245,61],[355,59],[400,57]];
    const ht = [[-550,24],[-450,28],[-250,37],[150,36],[256,29],[400,23]];
    function scan(table, x) {
      for (let j=1;j<table.length;j++) if (x <= table[j][0]) {
        const [x0,n0]=table[j-1], [x1,n1]=table[j];
        return Math.round(mix(n0,n1,(x-x0)/(x1-x0)));
      }
      return table.at(-1)[1];
    }
    for (let x = -550; x < 400; x += 4) {
      const w = scan(hw, x), h = scan(ht, x), dx = Math.min(4,400-x);
      for (const s of [-1,1]) {
        const aft = x < -451 ? 7 : 0;
        const y = h - 8 - aft;
        const layer = x > 148 && x < 390 ? Math.floor((x-148)/81) % 2 : 0;
        b.box(x,y,sideStart(s,6,w-20),dx,5,w-20,layer ? 'panel' : 'hull');
        b.box(x,y-7,sideStart(s,w-14,10),dx,5,10,'under');
        b.box(x,-h+8,sideStart(s,7,w-24),dx,5,w-24,'under');
        b.box(x,-h+14,sideStart(s,w-17,12),dx,4,12,'dark');
        b.box(x,-h+16,sideStart(s,w-5,5),dx,5,5,'hull');
        b.box(x,h-18,sideStart(s,w-4,4),dx,6,4,'hull');
        // The starboard shell actually has a void across the docking span.
        const open = s === 1 && x >= -82 && x < 278;
        if (!open) {
          b.box(x,-h+20,sideStart(s,w-9,4),dx,2*h-40,4,'dark');
          b.box(x,-h+23,sideStart(s,w,5),dx,Math.max(6,2*h-47),5,'panel');
        }
        b.box(x,y+5,sideStart(s,6,2),dx,2,2,'seam');
        const gap = mod(x+550,12);
        if (gap < 9) b.box(x,y-2,-4,Math.min(dx,9-gap),2,8,'ice');
      }
      if (mod(x+550,52)<4 && x > -478) {
        b.box(x,-h-3,-45,3,5,90,'seam');
        b.box(x,-h-8,-31,3,5,62,'hull');
        b.box(x,-h-7,-21,2,1,42,'dim');
      }
    }
    for (const s of [-1,1]) {
      for (let x=-530, i=0;x<396;x+=54,i++) {
        const span = Math.min(49,400-x), w = scan(hw,x+16);
        const y = scan(ht,x+16)-1;
        b.box(x,y,sideStart(s,15,w-26),span,4,w-26,i%3 ? 'hull' : 'panel');
        b.box(x+1,y+4,sideStart(s,18,w-32),span-4,2,w-32,'panel');
        const flank = w-6;
        b.box(x+4,y-9,sideStart(s,flank,11),span-6,4,11,'panel');
        b.box(x+7,y-12,sideStart(s,flank+6,7),span-12,2,7,'seam');
        b.box(x+3,y+2,sideStart(s,14,2),span-8,1,2,'edge');
        b.box(x+7,y-10,sideStart(s,flank+13,1),9,1,1,'dim');
        for (let j=0;j<3;j++) {
          b.box(x+11+j*9,y+6,sideStart(s,25+(i%3)*4,9),4,1,9,'dark');
          b.box(x+12+j*9,y+7,sideStart(s,26+(i%3)*4,6),3,1,6,'seam');
        }
        if (x < -145 || x > 280 || s < 0) {
          b.box(x+4,-11,sideStart(s,flank+9,10),span-11,8,10,'hull');
          b.box(x+12,-12,sideStart(s,flank+10,10),span-24,1,10,'seam');
        }
        const by = -scan(ht,x+14)+5;
        b.box(x+4,by-7,sideStart(s,18,33),span-12,5,33,'under');
        b.box(x+11,by-9,sideStart(s,23,24),span-29,2,24,'hull');
        b.box(x+8,by-10,sideStart(s,24,7),9,1,7,'dim');
        b.box(x+4,by-3,sideStart(s,12,4),span-9,2,4,'edge');
      }
      // The raised shoulders continue into the dark fork trench.
      for(let i=0;i<3;i++) {
        let x=145+i*83, y=31-i*2;
        b.box(x,y,sideStart(s,10,33),77,8,33,'hull');
        b.box(x+5,y+8,sideStart(s,12,22),66,4,22,'panel');
        b.box(x+10,y+12,sideStart(s,13,3),51,2,3,'seam');
        b.box(x+19,y+12,sideStart(s,19,9),28,1,9,'dark');
        b.box(x+23,y+13,sideStart(s,23,1),14,1,1,'ice');
      }
      for (let j=0;j<4;j++) {
        const [x,len,z,w,y,h] = [[400,56,13,44,-17,36],[456,48,13,42,-16,34],[504,28,14,36,-13,29],[532,18,17,29,-10,23]][j];
        const iz = sideStart(s,z,w);
        b.box(x,y,iz,len,h,w,'dark');
        b.box(x+1,y+h-2,sideStart(s,z+2,w-4),len-2,5,w-4,'hull');
        b.box(x+3,y+h+3,sideStart(s,z+6,w-17),len-5,4,w-17,'panel');
        b.box(x+3,y+h+7,sideStart(s,z+7,w-23),len-8,2,w-23,'seam');
        b.box(x+1,y+3,sideStart(s,z+w-1,4),len-3,h-8,4,'under');
        b.box(x+1,y+7,sideStart(s,z+w+3,4),len-7,6,4,'hull');
        b.box(x+2,y+h-7,sideStart(s,z-1,1),len-8,3,1,'ice');
        b.box(x+7,y-3,sideStart(s,z+6,w-12),len-9,3,w-12,'hull');
        for(let k=5;k<len-7;k+=12) {
          b.box(x+k,y+h+8,sideStart(s,z+10,4),3,2,4,'dark');
          b.box(x+k,y+h+4,sideStart(s,z+w-7,4),2,2,4,'edge');
        }
      }
    }
    b.box(-522,-42,-6,871,13,12,'under');
    b.box(-520,-44,-2,865,2,4,'dim');
    // The main gun is embedded in the fork rather than attached above the hull.
    b.box(398,-21,-18,62,42,36,'dark');
    b.box(398,14,-21,62,10,42,'hull');
    b.box(408,24,-16,42,5,32,'seam');
    b.box(442,-12,-12,97,24,24,'under');
    b.box(448,12,-9,85,3,18,'panel');
    b.box(451,15,-3,87,1,6,'ice');
    for (let i=0;i<7;i++) {
      b.box(454+i*12,9,-13,4,6,26,'hull');
      b.box(454+i*12,15,-13,4,1,26,'edge');
    }
    for (let j=0;j<3;j++) {
      const x=532+j*9, hy=12-j*2, wz=15-j*2;
      b.box(x,hy-3,-wz,9,3,wz*2,'seam'); b.box(x,-hy,-wz,9,3,wz*2,'hull');
      b.box(x,-hy+3,-wz,9,2*hy-6,3,'hull'); b.box(x,-hy+3,wz-3,9,2*hy-6,3,'hull');
    }
    b.box(555,-5,-7,2,10,14,'ice');
    // Entry frame, suspended bridges, and lights recede into the opening.
    for (const y of [-22,20]) {
      b.box(-82,y,60,362,3,9,'dark');
      b.box(-78,y+1,68,353,2,3,'seam');
      for (let x=-77;x<269;x+=9) b.box(x,y,71,6,1,1,'ice');
    }
    for (const x of [-82,276]) {
      b.box(x,-23,57,4,45,15,'hull'); b.box(x+1,-21,72,2,41,1,'seam');
    }
    b.box(-81,-21,32,359,1,32,'under');
    b.box(-81,19,32,359,1,32,'under');
    b.box(-81,-20,31,359,39,2,'dark');
    for (let x=-66;x<269;x+=70) {
      b.box(x,14,35,5,5,28,'hull'); b.box(x+1,13,35,3,1,28,'ice');
      b.box(x+4,-20,48,4,34,4,'seam');
      b.box(x+8,-17,34,52,3,18,'under');
      b.box(x+9,-15,52,47,1,1,'dim');
    }
    // Six clusters of four exhaust nozzles.
    for (let i=0;i<6;i++) {
      const z=-50+i*20;
      b.box(-531,-23,z-10,58,51,20,'under');
      b.box(-535,-25,z-10,10,4,20,'hull'); b.box(-535,26,z-10,10,4,20,'hull');
      for (let j=0;j<4;j++) {
        const y= j&1 ? 12 : -9, q=z+(j&2 ? 5 : -5), x=-550+(i===0||i===5?10:0);
        engine(b,x,y,q,7);
        addPlume(flag,x-1,y,q,3.9,73+rand()*23,rand()*20);
      }
    }
    flag.add(b.make());
    for (const s of [-1,1]) for (let i=0;i<6;i++) {
      const x=-300+i*90, z=s*(scan(hw,x)+13), y=26;
      const p = new Blocks();
      p.box(-7,-4,-7,14,8,14,'dark'); p.box(-6,4,-6,12,3,12,'hull');
      p.box(-5,7,-5,10,3,10,'panel'); p.box(-6,-2,-8,12,2,16,'seam');
      p.box(-6,0,-7,12,1,14,'dim');
      const base = place(flag,p.make(),x,y,z);
      const k = new Blocks();
      k.box(-6,0,-6,12,4,12,'under');
      for(const q of [-5,3]) {
        k.box(2,1,q,18,4,3,'hull'); k.box(12,4,q,6,2,3,'seam');
        k.box(19,0,q-1,3,6,5,'dark'); k.box(22,2,q,1,2,3,'ice');
      }
      const mount = place(base,k.make(),0,7,0);
      turrets.push({ base,mount,x,y,z,side:s,index:i });
    }
  }
  flagship();
  function escort(type, lite = false) {
    const b = new Blocks();
    const guard=type==='guard', len=guard ? 165 : 190;
    const end = Math.ceil(len/2), start=end-len;
    const n0=guard ? 20 : 15, h0=guard?16:12;
    const bulkEnd = guard ? 40 : 45;
    const stride=lite ? 12 : 4;
    for(let x=start;x<bulkEnd;x+=stride) {
      const inset=Math.ceil(Math.min(1,(x-start)/(guard?33:28))*n0), n=Math.max(7,inset);
      const h=Math.max(5,Math.floor(h0*(n/n0)));
      const l=Math.min(bulkEnd-x,stride);
      b.box(x,-h,-n,l,2*h,2*n,'dark');
      for(const s of [-1,1]) {
        b.box(x,h-1,sideStart(s,3,Math.max(2,n-4)),l,3,Math.max(2,n-4),'hull');
        b.box(x,-h-1,sideStart(s,3,Math.max(2,n-4)),l,3,Math.max(2,n-4),'under');
        b.box(x,-h+4,sideStart(s,n-2,4),l,2*h-8,4,'panel');
      }
      b.box(x,h-1,-2,l,1,4,'ice');
    }
    for(const s of [-1,1]) {
      for(let j=0;j<3;j++) {
        const z=guard? 16+j*4:12+j*3, w=guard?12-j*2:11-j;
        const x=(guard?-42:-46)+j*12;
        b.box(x,-3-j,sideStart(s,z,w),guard?66-j*9:73-j*9,8-j,w,'hull');
        b.box(x+4,5-j+j*-1,sideStart(s,z+1,w-3),guard?58-j*9:66-j*9,2,w-3,'panel');
        b.box(x+5,7-j*2,sideStart(s,z+w-3,1),guard?49-j*8:52-j*8,1,1,'edge');
      }
      if(guard) {
        for(let q=0;q<3;q++) {
          const x=[40,63,75][q], l=[23,12,8][q], z=[5,5,6][q], w=[15,13,9][q], a=[11,9,6][q];
          b.box(x,-a,sideStart(s,z,w),l,a*2,w,'hull');
          b.box(x,a,sideStart(s,z+2,w-4),l-2,2,w-4,'panel');
          b.box(x,4,sideStart(s,z-1,1),l,1,1,'ice');
        }
        b.box(-26,-12,sideStart(s,26,10),10,6,10,'under');
        b.box(-28,-7,sideStart(s,27,8),15,2,8,'hull');
        for(let j=0;j<4;j++) {
          b.box(-18,-10,sideStart(s,26+j*3,2),14,2,2,'seam');
          b.box(-4,-10,sideStart(s,26+j*3,2),1,2,2,'ice');
        }
      } else {
        b.box(-73,-5,sideStart(s,11,11),38,4,11,'panel');
        b.box(-55,-9,sideStart(s,19,12),24,5,12,'under');
        if (!lite) for(let a=0;a<3;a++) for(let j=0;j<6;j++) {
          const x=-46+a*30+j*5, q=13+a*3;
          b.box(x,-3,sideStart(s,q,12),3,5,12,'dark');
          b.box(x,2,sideStart(s,q,12),3,1,12,'seam');
          b.box(x+1,3,sideStart(s,q+3,6),1,1,6,'dim');
          b.box(x,0,sideStart(s,q+11,2),2,2,2,'ice');
        }
      }
    }
    if(!guard) for(let j=0;j<4;j++) {
      const [x,l,w,h]=[[45,14,12,10],[59,13,9,8],[72,13,7,6],[85,10,4,4]][j];
      b.box(x,-h,-w,l,h*2,w*2,'hull');
      b.box(x,h,-w+1,l,2,w*2-2,'panel');
      b.box(x,h+2,-1,l,1,2,'ice');
    }
    const q=guard?[-12,0,12]:[-8,8];
    for (const z of q) {
      const r = guard?6:7;
      b.box(start+10,-9,z-r-1,25,18,2*r+2,'under');
      engine(b,start,0,z,r);
    }
    return { model:b.make(), q, start, dims: guard ? [96,37,46] : [107,25,43] };
  }
  const guard = escort('guard'), scout = escort('scout'), guardFar = escort('guard',true), scoutFar = escort('scout',true);
  const closeGuard = [
    [-335,0,154],[-253,89,268],[-325,-75,290],[-480,115,176],
    [-215,37,-156],[-365,-78,-224],[-454,60,-295],[-497,-18,156],
  ];
  const forward = [
    [706,-27,411],[782,109,478],[861,-131,-432],[933,71,657],[1006,-34,-580],[1087,132,-708],
    [1187,-103,790],[1243,93,485],[1370,181,-872],[1460,75,-633],[1532,-114,890],[1571,-51,-499],
  ];
  function shield(g, dims, id) {
    const shape = new THREE.SphereGeometry(1,64,32);
    const mat = new THREE.ShaderMaterial({
      uniforms: { span: { value: 0 }, clock: { value: 0 }, alpha: { value: 0 }, id: { value: id } },
      vertexShader: `
        varying vec3 loc,nn,eye;
        void main(){loc=position;nn=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `
        varying vec3 loc,nn,eye;
        uniform float span,clock,alpha,id;
        float bars(float p,float w){return 1.-smoothstep(w,w*2.5,abs(fract(p+.5)-.5));}
        void main(){
          float fr=pow(1.-abs(dot(normalize(nn),normalize(eye))),2.7);
          vec3 p=normalize(loc);float a=atan(p.y,p.z);
          float lane=bars(p.x*8.5,.016)*(.2+.8*bars(a*1.9,.08));
          float seam=bars(a*1.27,.015)*(.13+.87*bars(p.x*3.5,.14));
          float wave=exp(-abs(p.x-(1.3-span*2.65))*13.)*(1.-smoothstep(.85,1.,span));
          float pulse=pow(.5+.5*sin(p.x*23.+sin(a*3.)*2.+clock*3.+id),5.);
          float q=(.008+fr*.21+lane*.12+seam*.24+wave*(.23+fr*.35)+fr*pulse*.06)*alpha;
          gl_FragColor=vec4(vec3(.11,.64,1.03)+wave*vec3(.15,.36,.53),q);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    });
    const hull=new THREE.Mesh(shape,mat);
    hull.visible=false;
    g.add(hull);
    return {hull,mat,dims};
  }
  const mainShield=shield(flag,[590,73,101],0);
  function addEscort(type, position, far = false) {
    const guardType=type === 'guard';
    const ref=guardType ? far ? guardFar : guard : far ? scoutFar : scout;
    const g=place(sail,new THREE.Group(),...position);
    g.add(ref.model.clone());
    const id=ships.length;
    const barrier=shield(g,ref.dims,id+1);
    for (const z of ref.q) addPlume(g,ref.start-.2,0,z,guardType ? 4.5 : 4.9, (guardType ? 33 : 47) + rand()*16, rand()*21);
    ships.push({g, id, position, barrier, guardType, far});
  }
  closeGuard.forEach(p=>addEscort('guard',p));
  forward.forEach(p=>addEscort('scout',p));
  for(let i=0;i<18;i++) {
    const s=i%2?1:-1,j=Math.floor(i/2);
    addEscort(j%3===0?'scout':'guard',[-1120-(j%3)*570-Math.floor(j/3)*159,(rand()-.5)*470,s*(680+Math.floor(j/3)*500+rand()*210)],true);
  }
  function buildBoat() {
    const b=new Blocks();
    b.box(-9,-2,-3,14,4,6,'dark');
    b.box(-8,-2,-4,14,3,8,'hull');
    b.box(-7,2,-2,10,2,4,'panel');
    b.box(-6,4,-1,11,1,2,'ice');
    b.box(-13,-2,-2,4,4,4,'under');
    b.box(-14,-1,-1,1,2,2,'hot');
    for (const s of [-1,1]) {
      b.box(5,-1,sideStart(s,1,3),7,3,3,'seam');
      b.box(11,0,sideStart(s,2,2),1,2,2,'panel');
      b.box(-2,-2,sideStart(s,3,1),3,1,1,'ice');
    }
    return b.make();
  }
  const protoBoat=buildBoat();
  function boat(group, seed) {
    const g=new THREE.Group();
    group.add(g);
    g.add(protoBoat.clone());
    addPlume(g,-14,0,0,1.02,8.7,seed);
    return g;
  }
  // Four flying + eight docked in the hangar (the leading one is carried across the cut).
  for(let i=0;i<4;i++) bots.push(boat(flag, 52+i));
  function updateShield(sh,t,start,end) {
    const tail=1-smooth(t,0,3.8);
    const open=smooth(t,start,end);
    const a=t<4 ? .35*tail : mix(open*(.78+.10*Math.sin(t*1.4)),.35,smooth(t,75.2,78));
    sh.hull.visible=a>.0005;
    if (!sh.hull.visible) return;
    const grow=t<4?1:mix(.72,1,open);
    sh.hull.scale.set(...sh.dims.map(x=>x*grow));
    sh.mat.uniforms.alpha.value=a;
    sh.mat.uniforms.span.value=t<4?1:open;
    sh.mat.uniforms.clock.value=t;
  }
  function update(t, shot) {
    const expansion=smooth(t,49,55)*(1-smooth(t,65,74));
    const accelerate=smooth(t,71.8,76.6)*(1-smooth(t,76.1,78));
    for(const item of ships) {
      const {g,position:[x,y,z],id,barrier,guardType,far}=item;
      const free=Math.sin(t*pi/39+id*1.8), lazy=Math.cos(t*pi/39+id*1.1);
      g.position.set(x+free*(far?9:5)+accelerate*(guardType ? 26 : 75),
        y+lazy*(far?12:6)+Math.sign(y)*expansion*(guardType?11:36),
        z+free*3+Math.sign(z)*expansion*(guardType?39:126));
      // The flank guard advances in its own lane and then rejoins its station.
      if(id===4 && t>4 && t<12.8){
        const flank=smooth(t,4,6.98)*(1-smooth(t,9.06,12.8));
        g.position.set(mix(g.position.x,625,flank),mix(g.position.y,-33,flank),mix(g.position.z,-106,flank));
      }
      g.rotation.set(0,free*.013,lazy*.011);
      const s = far ? 69.55+(id%9)*.22 : guardType ? 68.8+(id%8)*.21 : 69.5+(id%12)*.19;
      updateShield(barrier,t,s,s+(guardType?1.6:1.9));
    }
    updateShield(mainShield,t,68,70.3);
    for(const e of exhaust) {
      const wobble=.88+.097*Math.sin(t*2*pi/78*87+e.seed)+.057*Math.sin(t*2*pi/78*161+e.seed*2);
      const extra= t<3 ? .32*(1-smooth(t,0,3)) : accelerate*1.1+.32*smooth(t,76,78);
      e.mesh.scale.set(e.length*(wobble+extra),e.radius*(1+extra*.34),e.radius*(1+extra*.34));
      e.mat.uniforms.clock.value=t;
      e.mat.uniforms.strength.value=wobble+extra*.48;
    }
    // The boat moves in the starboard tracking lane rather than through the lower ribs.
    const guide=bots[0];
    guide.visible=t>=3.5 && t<19;
    let g=smooth(t,13,19);
    if (t<13) guide.position.set(mix(-236,432,smooth(t,3.5,13)),34+Math.sin(t*.65)*10,101);
    else guide.position.set(mix(395,246,g),mix(-35,3,g),mix(102,64,g));
    guide.rotation.set(0,t<13?0:pi-Math.atan2(38,-149)*.35,0);
    for(let i=1;i<4;i++) {
      const b=bots[i], x=-306+mod(t*41+i*153,853);
      b.visible=true;
      b.position.set(x, (i===1 ? 25 : -60) + Math.sin(t+i*3)*12, (i%2?-1:1)*(87 + i*8));
      b.rotation.set(0,.06*Math.sin(t*.75+i),.07*Math.sin(t+i));
    }
    for (const turret of turrets) {
      const {base,mount,x,y,z,side,index}=turret;
      base.position.y=y + Math.sin(t*1.42+index*.7+side)*1.65;
      const target=side < 0 ? shot[1] : shot[2];
      if (target) mount.rotation.y=-Math.atan2(target.z-z,target.x-x)*expansion;
      mount.rotation.z=target ? Math.atan2(target.y-y,target.x-x)*expansion : 0;
      base.position.x=x;
    }
  }
  function viewFleet(g) {
    const depths=[[-63,6,-620], [180,-27,-824],[-215,72,-465],[99,86,-530],[264,-30,-602],[-143,-77,-625],[-289,30,-910]];
    depths.forEach(([x,y,z],j)=>{
      const item=place(g,(j%3?guardFar:scoutFar).model.clone(),x,y,z);
      item.rotation.y=.17;
    });
  }
  return { flag, sail, ships, exhaust, turrets, boat, update, viewFleet };
})();
