/* global Fleet, Ships */
'use strict';

const Rooms = (() => {
  const { THREE, Blocks, stage, v, m, pi, mix, mod, rng, clamp, smooth, place, point, lights, seededPointCloud } = Fleet;
  const rooms = ['hangar','core','bridge','hall'].map(name => {
    const room=new THREE.Group();
    room.name=name;
    stage.scene.add(room);
    return room;
  });
  const [hangar,core,bridge,hall] = rooms;
  const zzframe = (b, z, hw, h, thick, mat, hl) => {
    b.box(-hw-thick,0,z,thick,h,thick,mat);
    b.box(hw,0,z,thick,h,thick,mat);
    b.box(-hw-thick,h,z,2*(hw+thick),thick,thick,mat);
    b.box(-hw,-thick,z,2*hw,thick,thick,mat);
    b.box(-hw,0,z+thick-1,1,h,1,hl); b.box(hw-1,0,z+thick-1,1,h,1,hl);
    b.box(-hw,h,z+thick-1,2*hw,1,1,hl);
    b.box(-hw,0,z+thick-1,2*hw,1,1,hl);
  };
  const side = (s, a, width) => s===1 ? a : -a-width;
  function hangarRoom() {
    const b=new Blocks();
    b.box(-43,-5,-189,86,5,372,'dark');
    b.box(-44,48,-185,88,5,368,'under');
    b.box(-42,1,-181,12,3,362,'hull'); b.box(30,1,-181,12,3,362,'hull');
    b.box(-50,38,-182,9,10,364,'under'); b.box(41,38,-182,9,10,364,'under');
    for(let j=0;j<9;j++) {
      const z=-179+j*40;
      b.box(-29,0,z,58,1,38,j%3 === 0?'hull':'under');
      b.box(-23,1,z+3,2,1,31,'dim'); b.box(21,1,z+3,2,1,31,'dim');
      for(let s of [-1,1]) {
        b.box(side(s,8,1),1,z+3,1,1,32,'ice');
        b.box(side(s,28,7),4,z+8,7,1,22,'seam');
        b.box(side(s,32,2),5,z+16,2,1,5,'ice');
      }
    }
    for(let s of [-1,1]) {
      b.box(side(s,66,4),-2,-182,4,52,366,'dark');
      for(let j=0;j<4;j++) {
        const z=-124+j*70;
        b.box(side(s,40,26),-2,z-20,26,5,40,'dark');
        b.box(side(s,36,30),3,z-17,30,2,34,'under');
        b.box(side(s,37,22),5,z-13,22,1,26,'hull');
        b.box(side(s,36,3),5,z-15,3,2,29,'edge');
        b.box(side(s,45,19),5,z-15,19,1,1,'dim');
        b.box(side(s,45,19),5,z+14,19,1,1,'dim');
        b.box(side(s,41,3),6,z-20,3,27,4,'seam');
        b.box(side(s,41,3),6,z+16,3,27,4,'seam');
        b.box(side(s,41,6),32,z-20,6,5,40,'hull');
        b.box(side(s,43,2),30,z-16,2,1,32,'ice');
        b.box(side(s,50,3),5,z-10,3,1,20,'dim');
        b.box(side(s,56,9),18,z-16,9,5,3,'panel');
        b.box(side(s,54,4),14,z-16,4,8,3,'seam');
        b.box(side(s,42,24),34,z-16,24,4,32,'dark');
        b.box(side(s,42,25),3,z+21,25,43,26,'under');
        b.box(side(s,42,3),14,z-24,3,24,3,'panel');
        const dock=Ships.boat(hangar,j*3+s);
        const noseVisible=s===-1 && j>=2;
        dock.position.set(noseVisible?-37-j%2:s*(46+j%2*2),noseVisible?11:8,z+(noseVisible?-8:1));
        dock.rotation.y=(s<0?.18:pi-.28)+(j%2)*.10;
        if(noseVisible) {
          b.box(-51,5,z-14,15,3,17,'seam');
          b.box(-38,8,z-14,3,1,17,'dim');
        }
        const parked=Ships.exhaust.at(-1);
        parked.mesh.visible=false;
      }
    }
    for(let j=0;j<5;j++) {
      const z=-123+j*70;
      const beam=[41,43,37,44,39][j];
      zzframe(b,z,39,beam+2,5,'hull','dim');
      b.box(-39,beam-3,z-4,78,5,14,'under');
      b.box(-35,beam-4,z-2,70,1,4,'dim');
      b.box(-24,beam+2,z-3,48,3,12,'panel');
      b.box(-32,beam-2,z-3,8,2,13,'seam');
      b.box(24,beam-2,z-3,8,2,13,'seam');
      for(const s of [-1,1]) {
        b.box(side(s,30,12),beam-6,z-4,12,4,12,'panel');
        b.line([s*37,beam-5,z],[s*27,beam-12,z],4,'seam');
        b.box(side(s,24,6),beam-14,z-2,6,4,4,'under');
        b.box(side(s,24,3),beam-15,z,3,1,1,'dim');
      }
    }
    zzframe(b,178,35,42,6,'seam','dim');
    zzframe(b,-181,17,30,9,'panel','ice');
    b.box(-40,0,-184,14,44,12,'under'); b.box(26,0,-184,14,44,12,'under');
    b.box(-26,39,-184,52,8,12,'under');
    zzframe(b,-196,16,26,8,'hull','ice');
    zzframe(b,-212,14,24,8,'dark','dim');
    b.box(-19,-3,-223,38,1,42,'hull');
    b.box(-14,0,-225,28,29,1,'dim');
    hangar.add(b.make());
    lights(hangar,0x9bdcff,0x61717f,1.30,0xc6ddf7,1.45,[5,15,8]);
    point(hangar,[-36,22,73],0xa7d3ee,3900,136);
    point(hangar,[38,21,11],0xa3def4,6100,131);
    point(hangar,[0,25,-62],0x76bedc,5700,125);
    point(hangar,[1,12,-172],0x83f2ff,2800,100);
    const shuttle=Ships.boat(hangar,45);
    return t => {
      const u=clamp((t-19)/8,0,1);
      shuttle.position.set(-3+4*Math.sin(u*3.7),19+3*Math.sin(u*3.15),162-348*u);
      shuttle.rotation.set(.04*Math.sin(u*2),pi/2+.08*Math.cos(u*4),-.07*Math.sin(u*5));
    };
  }
  const hangarMotion=hangarRoom();
  function coreRoom() {
    const b=new Blocks();
    b.ring(124,9,0,7,'under',56);
    b.ring(47,8,8,6,'panel');
    b.ring(43,2,14,2,'ice');
    for(let layer=0;layer<6;layer++) {
      const y=21+layer*38;
      b.ring(123,22,y,4,'under');
      b.ring(109,3,y+4,2,'panel');
      b.ring(104,1,y+5,1,'dim');
      b.ring(120,1,y-1,1,layer%2?'dim':'ice');
      for(let k=0;k<8;k++){
        const a=k*pi/4+pi/8;
        const x=Math.round(Math.cos(a)*122),z=Math.round(Math.sin(a)*122);
        b.box(x-6,y+3,z-6,12,6,12,'seam');
        b.box(x-2,y+9,z-2,4,7,4,'hull');
        b.box(x-4,y+16,z-4,8,1,8,'dim');
      }
    }
    for(let k=0;k<8;k++){
      const a=k*pi/4;
      const x=Math.round(Math.cos(a)*123),z=Math.round(Math.sin(a)*123);
      b.box(x-6,5,z-6,12,231,12,'hull');
      b.box(x-4,16,z-4,8,221,8,'seam');
      const shoulderY=(k%2?165:226);
      b.line([x,shoulderY,z],[Math.round(x*.32),shoulderY+17,Math.round(z*.32)],7,'hull',4);
      b.line([x,shoulderY+6,z],[Math.round(x*.32),shoulderY+23,Math.round(z*.32)],2,'dim',3);
      const ex=Math.round(Math.cos(a+pi/8)*155),ez=Math.round(Math.sin(a+pi/8)*155);
      b.box(ex-14,0,ez-14,28,245,28,'dark');
      b.box(ex-9,8,ez-9,18,224,18,'under');
    }
    b.ring(121,17,240,7,'dark');
    b.ring(89,12,245,6,'hull');
    b.ring(43,6,244,6,'panel');
    b.ring(40,2,242,2,'ice');
    for(let k=0;k<8;k++) {
      const a=k*pi/4;
      b.line([Math.round(Math.cos(a)*121),243,Math.round(Math.sin(a)*121)],
        [Math.round(Math.cos(a)*40),246,Math.round(Math.sin(a)*40)],7,'under',5);
    }
    // Outer fork spars and heavy hoop junctions leave the center visibly transparent.
    for(let k=0;k<8;k++){
      const a=k*pi/4;
      const x=Math.round(Math.cos(a)*38),z=Math.round(Math.sin(a)*38);
      b.box(x-3,19,z-3,6,201,6,'seam');
      b.box(x-1,25,z-1,2,185,2,'ice');
      b.line([x,199,z],[Math.round(x*1.43),229,Math.round(z*1.43)],7,'hull',5);
      b.line([x,36,z],[Math.round(x*1.39),17,Math.round(z*1.39)],7,'hull',5);
    }
    for(const y of [18,79,149,216]) {
      b.ring(44,7,y,6,'hull');
      b.ring(42,2,y+6,2,'ice');
      b.ring(38,3,y-2,2,'seam');
    }
    core.add(b.make());
    const inner=new Blocks();
    for(let k=0;k<12;k++) {
      const a=k*pi/6;
      const x=Math.round(18*Math.cos(a)),z=Math.round(18*Math.sin(a));
      inner.box(x-1,26,z-1,2,177,2,k%3===0?'ice':'dim');
      for(let y=33;y<200;y+=13) {
        const a2=a+(y-30)*.027;
        inner.box(Math.round(25*Math.cos(a2))-1,y,Math.round(25*Math.sin(a2))-1,3,6,3,'dim');
      }
    }
    const conduit=inner.make();
    core.add(conduit);
    const rad=place(core,new THREE.Mesh(new THREE.CylinderGeometry(20,17,187,24,1,true),new THREE.ShaderMaterial({
      uniforms:{ clock:{value:0} }, transparent:true, depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
      vertexShader:'varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 t;uniform float clock;void main(){float p=.5+.5*sin(clock*1.047);
      float s=.5+.5*sin(t.y*62.-clock*3.2+sin(t.x*37.)*.55);
      float a=(.075+.22*pow(s,4.)+.16*p)*smoothstep(.02,.16,t.y)*(1.-smoothstep(.86,1.,t.y));
      gl_FragColor=vec4(.13,.62,.82,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    })),0,117,0);
    const loops=[];
    for(let j=0;j<4;j++){
      const radius=[70,95,120,145][j], q=new Blocks();
      q.ring(radius,2,0,2,'dim');
      for(let k=0;k<16;k++){
        const a=k*pi/8,x=Math.round((radius-1)*Math.cos(a)),z=Math.round((radius-1)*Math.sin(a));
        q.box(x-2,-1,z-2,4,4,4,k%2?'panel':'seam');
        q.box(x-1,3,z-1,2,1,2,'ice');
      }
      loops.push(place(core,q.make(),0,[79,133,177,127][j],0));
    }
    const energy=[];
    for(let j=0;j<9;j++){
      const q=new Blocks();
      q.ring(23+j%3*4,1,0,1,j%3===0?'ice':'dim');
      energy.push(place(core,q.make()));
    }
    lights(core,0x9ec3ed,0x486479,1.24,0xbadef8,1.45,[50,75,32]);
    const l=[point(core,[0,45,0],0x69eaff,10000,169),point(core,[0,133,0],0x69eaff,14000,161),point(core,[0,206,0],0x69eaff,12000,165)];
    return t=>{
      const tt=t-27;
      for(let j=0;j<4;j++){
        const q=loops[j];
        q.rotation.set((.07+j*.035)*Math.sin(tt*.24+j),tt*(j%2===0?.112:-.082)+j,.12*Math.cos(tt*.18+j));
      }
      energy.forEach((q,j)=>{q.position.y=22+mod(tt*(24+j%3*3)+j*31,191);q.rotation.y=tt*.3+j;});
      l.forEach((q,j)=>{q.intensity=[11000,14200,12000][j]*(.71+.28*Math.sin(tt*pi/3));});
      conduit.rotation.y=tt*.24;
      rad.material.uniforms.clock.value=tt;
    };
  }
  const coreMotion=coreRoom();
  function bridgeRoom() {
    const b=new Blocks();
    b.box(-65,-6,-64,130,6,129,'under');
    b.box(-65,59,-63,130,6,127,'dark');
    b.box(-65,0,62,130,62,4,'under');
    b.box(-66,0,-64,4,60,128,'under');
    b.box(62,0,-64,4,60,128,'under');
    for (let z=-62;z<62;z+=16) {
      b.box(-31,0,z,62,1,15,'hull'); b.box(-33,1,z+1,2,1,13,'dim');
      b.box(31,1,z+1,2,1,13,'dim');
    }
    zzframe(b,-63,45,45,8,'hull','dim');
    b.box(-65,0,-64,12,61,10,'dark'); b.box(53,0,-64,12,61,10,'dark');
    b.box(-47,47,-63,94,15,7,'under');
    b.box(-46,0,-64,92,5,8,'under');
    for(let j=0;j<3;j++){
      const z=-63+j*14;
      b.box(-56,50,z,112,7,7,'hull');
      b.box(-46,49,z+2,92,1,2,'dim');
    }
    for(let s of [-1,1]) {
      for(let k=0;k<3;k++) {
        const x=26+k*12, y=3+k*13, z=-43+k*4;
        b.box(side(s,x,18),y-3,z,18,3,88-k*7,'hull');
        b.box(side(s,x,2),y,z,2,1,88-k*7,'edge');
        b.box(side(s,x+2,1),y+1,z+2,1,1,84-k*7,'dim');
        for(let j=0;j<10-k;j++){
          const q=z+6+j*8;
          b.box(side(s,x+6,6),y+1,q-2,6,4,4,'dark');
          b.box(side(s,x+5,7),y+5,q-3,7,2,6,'panel');
          b.box(side(s,x+6,4),y+7,q-2,4,1,4,'dim');
          b.box(side(s,x+8,2),y+8,q,2,1,1,'ice');
          if(j%3===1) {
            b.box(side(s,x+15,1),y+13,q-6,1,8,12,'hull');
            b.box(side(s,x+14,1),y+14,q-5,1,6,10,'dark');
            b.box(side(s,x+13,1),y+15,q-4,1,1,6,'ice');
            b.box(side(s,x+13,1),y+17,q-3,1,1,6,'dim');
            b.box(side(s,x+13,1),y+19,q-4,1,1,4,'dim');
          }
        }
      }
    }
    [30,26,22].forEach((r,j)=>{
      b.ring(r,r,j*4,4,j%2?'panel':'under',0);
      b.ring(r,1,j*4+4,1,'seam');
      b.ring(r-1,1,j*4+4,1,'dim');
    });
    b.ring(17,2,13,2,'ice');
    for(let k=0;k<8;k++){
      const a=k*pi/4,x=Math.round(Math.cos(a)*27),z=Math.round(Math.sin(a)*27);
      b.box(x-2,3,z-2,4,7,4,'under'); b.box(x-1,7,z-1,2,1,2,'ice');
    }
    bridge.add(b.make());
    Ships.viewFleet(bridge);
    const projection=new Blocks();
    projection.ring(23,1,28,1,'ice');
    projection.ring(21,1,26,1,'dim');
    for(let j=0;j<12;j++){
      const a=j*pi/6,x=Math.round(23*Math.cos(a)),z=Math.round(23*Math.sin(a));
      projection.box(x-1,27,z-1,2,3,2,'dim');
    }
    const holo=place(bridge,projection.make());
    const dots=[];
    const range=rng(471);
    for(let j=0;j<35;j++){
      const q=new Blocks(), x=Math.round(range()*35-17.5), z=Math.round(range()*34-17), y=Math.round(range()*10+28);
      if(Math.hypot(x,z)>20) continue;
      const ds = j%4===0 ? 2 : 1;
      q.box(x,y,z,ds,ds,ds,j%3?'dim':'ice');
      if(j%3===0) q.box(x-4,y,z,4,1,1,'dim');
      dots.push(place(holo,q.make()));
    }
    return (()=>{
      lights(bridge,0xb4d9ff,0x496479,1.55,0xc3d9f3,1.45,[-20,27,-80]);
      point(bridge,[0,30,0],0x70dfff,3200,80);
      point(bridge,[0,20,-70],0x9cc7fa,5900,124);
      point(bridge,[0,49,35],0xa8d7ec,4200,92);
      return t=>{
        holo.rotation.y=(t-35)*.22;
        holo.position.y=1.4*Math.sin(t*1.8);
        dots.forEach((q,j)=>{q.position.set(Math.sin(t*.87+j)*2,Math.cos(t*1.9+j)*.85,Math.cos(t*.7+j)*2);});
      };
    })();
  }
  const bridgeMotion=bridgeRoom();
  function hallRoom() {
    const b=new Blocks();
    b.box(-50,-5,-201,100,5,392,'under');
    b.box(-50,69,-193,100,5,384,'dark');
    b.box(-54,0,-192,5,70,382,'under');
    b.box(49,0,-192,5,70,382,'under');
    for(let j=0;j<9;j++){
      const z=-173+j*40;
      const h= j%3===0?54:j%3===1?60:57;
      zzframe(b,z,31,h,10,'hull','dim');
      b.box(-39,h-2,z-2,78,7,13,'under');
      b.box(-34,h-5,z,68,3,8,'panel');
      b.box(-25,h-6,z+2,50,1,2,'ice');
      b.box(-27,h-1,z+11,54,1,5,'seam');
      b.box(-35,0,z-1,70,1,10,'under');
      for(const s of [-1,1]){
        b.box(side(s,17,1),1,z-8,1,1,10,'ice');
        b.box(side(s,28,5),9,z+2,5,29,3,'seam');
        b.box(side(s,27,1),9,z+4,1,29,2,'dim');
      }
    }
    for(const s of [-1,1]) {
      for(let j=0;j<6;j++) {
        const z=-142+j*55+(s===1?9:-2)+j%2*5, x=[28,31,27,29,32,27][j], h=[49,54,47,56,51,54][j];
        b.box(side(s,x-4,27),1,z-16,27,7,32,'hull');
        b.box(side(s,x+10,15),8,z-16,15,h,32,'dark');
        b.box(side(s,x+5,12),12,z-10,12,h-12,20,'under');
        b.box(side(s,x-1,17),9,z-16,17,h-11,7,'panel');
        b.box(side(s,x+2,14),9,z+9,14,h-11,7,'hull');
        b.box(side(s,x-2,21),h-3,z-17,21,6,34,'hull');
        b.box(side(s,x+1,18),h+3,z-14,18,4,28,'panel');
        b.box(side(s,x+3,11),h+7,z-9,11,4,18,'under');
        b.box(side(s,x+4,4),13,z-9,4,h-22,18,'dim');
        b.box(side(s,x+3,1),16,z-3,1,h-27,7,'ice');
        b.box(side(s,x-1,10),11,z-13,10,3,26,'seam');
        b.box(side(s,x-3,3),h-5,z-12,3,2,24,'ice');
        b.box(side(s,x+5,2),h+10,z-5,2,6,10,'dim');
        for(let k=0;k<4;k++){
          b.box(side(s,x-3,2),17+k*7,z-15,2,1,7,'edge');
          b.box(side(s,x,2),17+k*7,z+10,2,1,7,'edge');
        }
      }
      b.box(side(s,14,2),1,-191,2,1,369,'dim');
      b.box(side(s,21,2),57,-191,2,2,369,'seam');
      b.box(side(s,20,1),57,-191,1,1,369,'dim');
    }
    for(let s of [-1,1]) for(let j=0;j<4;j++){
      b.box(side(s,4+j*4,1),1,-191,1,1,371,j%2?'dark':'under');
    }
    // Nested faceted lips around the sixty-unit end chamber.
    for(let j=0;j<3;j++){
      const rim = new Blocks();
      rim.ring(37-j*2,6,0,6,j%2?'panel':'hull');
      rim.ring(32-j*2,1,-1,1,j%2?'dim':'ice');
      const g=place(hall,rim.make(),0,34,-180-j*10);
      g.rotation.x=-pi/2;
    }
    b.box(-50,0,-194,21,72,10,'under');
    b.box(29,0,-194,21,72,10,'under');
    b.box(-28,64,-191,56,8,10,'dark');
    const chamber=new Blocks();
    chamber.ring(29,6,0,4,'under');
    chamber.ring(23,2,-1,1,'dim');
    chamber.ring(21,2,5,2,'ice');
    chamber.ring(16,2,9,1,'dim');
    chamber.ring(13,13,15,1,'dim',0);
    const farChamber=place(hall,chamber.make(),0,34,-214);
    farChamber.rotation.x=-pi/2;
    hall.add(b.make());
    const charges=[];
    for(let j=0;j<42;j++){
      const q=new Blocks(), s=j%2===0?1:-1;
      q.box(s*(11+(j%3)*3),4+Math.floor((j%6)/2)*2,0,3,3,7,'ice');
      q.box(s*(11+(j%3)*3)-1,3+Math.floor((j%6)/2)*2,1,5,1,5,'dim');
      charges.push(place(hall,q.make()));
    }
    const sliders=[];
    for(let j=0;j<12;j++){
      const q=new Blocks(), s=j%2===0?1:-1, z=-137+Math.floor(j/2)*55;
      q.box(-1,16,-3,2,31,6,'hull'); q.box(-2,29,-4,4,5,8,'seam');
      q.box(-1,34,-1,2,1,2,'ice');
      sliders.push({g:place(hall,q.make(),s*33,0,z), s});
    }
    lights(hall,0xa1cefa,0x455469,1.26,0xccdeef,1.40,[21,49,38]);
    point(hall,[0,28,-160],0x7de2ff,6200,105);
    point(hall,[0,23,-25],0x63c9f6,4300,118);
    point(hall,[0,21,98],0x9bd8ff,4400,126);
    return t=>{
      const tt=t-42;
      charges.forEach((q,j)=>{q.position.z=180-mod(tt*65+Math.floor(j/6)*52+(j%6)*3,357);});
      sliders.forEach(({g,s},j)=>{g.position.x=s*(34+(1+Math.sin(tt*pi/2+j*.28))*2.2);});
    };
  }
  const hallMotion=hallRoom();
  const motion=[hangarMotion,coreMotion,bridgeMotion,hallMotion];
  function update(t,current){
    rooms.forEach((q,j)=>{q.visible=j===current;});
    if(current!==-1) motion[current](t);
  }
  return { update };
})();
