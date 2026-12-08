'use strict';
const Interiors = (() => {
  const {T, Batch, mix, smooth, lamp, glint, stairs, lights, clamp}=F;
  const guideLight = new T.MeshBasicMaterial({ vertexColors:true, color:new T.Color('#96a5aa') });
  function portal(b,z,y,w,h,depth,tint='slate',shoulder=12) {
    const L=-w/2, R=w/2;
    b.box(L-5,L,y,y+h,z,z+depth,tint);
    b.box(R,R+5,y,y+h,z,z+depth,tint);
    b.box(L-5,R+5,y+h,y+h+7,z,z+depth,tint);
    b.box(L-5,R+5,y-4,y,z,z+depth,tint);
    for(let s of [-1,1]) for(let i=0;i<6;i++) {
      b.centered(s*(R-1-i*shoulder/7),y+h-i*1.75,z+depth/2,3,4,depth,i%2?'shellShade':'edgeShade');
    }
    b.centered(0,y+h+7,z+depth/2,w+4,1,depth,'deep');
    for(let s of [-1,1]) {
      b.centered(s*(R+4),y+h*.55,z-1,1,Math.round(h*.53),2,'cyan',true);
      b.centered(s*(R*.73),y+h-1,z-1,Math.round(w*.23),1,2,'white',true);
    }
  }
  function floor(b,w,z0,z1,deck=0) {
    b.box(-w/2,w/2,deck-4,deck,z0,z1,'deep');
    b.box(-w/2+4,w/2-4,deck,deck+1,z0+1,z1-1,'slate');
    for(let z=z0+9;z<z1;z+=15){
      b.centered(0,deck+1,z,w-8,1,1,'dark');
      for(const s of [-1,1])b.centered(s*(w*.45),deck+1,z,2,2,8,'white',true);
    }
  }
  function controls(b,x,y,z,side=1) {
    b.centered(x,y+1,z,11,2,10,'deep');
    b.centered(x,y+4,z,5,7,7,'shellShade');
    b.centered(x,y+8,z,15,3,9,'shell');
    b.centered(x,y+10,z-1,13,2,5,'dark');
    b.centered(x,y+12,z-3,11,2,2,'deep');
    b.centered(x,y+12,z-2,9,1,1,'cyan',true);
    for(let j=0;j<7;j++)b.centered(x+side*(j-3),y+11,z+2,1,1,1,j%3===0?'amber':'white',true);
  }
  function bridge(exterior) {
    const g=new T.Group(), b=new Batch(); exterior.add(g);
    g.position.set(0,89,130);
    floor(b,130,-66,67);
    for(let s of [-1,1]){
      b.box(s===-1?-65:56,s===-1?-56:65,1,60,-66,67,'deep');
      for(let z=-62;z<64;z+=23){
        b.centered(s*56,29,z,6,59,8,'shellShade');
        b.centered(s*53,33,z-2,1,36,2,'edgeShade');
        b.centered(s*62,48,z-6,2,1,13,'cyan',true);
      }
      b.centered(s*44,4,-16,26,8,92,'shellShade');
      b.centered(s*45,8,-16,21,2,87,'slate');
      b.centered(s*30,8,-16,2,2,89,'cyan',true);
      b.centered(s*48,17,20,18,2,70,'slate');
      b.centered(s*40,18,19,3,1,68,'edgeShade');
      b.centered(s*37,20,20,2,2,67,'deep');
      for(let z=-54;z<=53;z+=19) {
        if (z<21) controls(b,s*44,9,z,s);
        if(z>-4)controls(b,s*52,18,z,s);
        b.centered(s*45,12,z,17,3,2,'dark');
      }
      stairs(b,s===-1?-52:35,s===-1?-35:52,1,-63,7,1,'slate');
      b.centered(s*46,53,-15,7,3,85,'deep');
      b.centered(s*43,51,-16,3,1,85,'cyan',true);
    }
    b.box(-65,65,58,62,-66,68,'deep');
    b.box(-65,65,0,58,-66,-62,'deep');
    for(let z=-44;z<63;z+=22){
      b.centered(0,53,z,124,9,6,'shellShade');
      b.centered(0,48,z,101,2,3,'edgeShade');
      b.centered(0,47,z,36,1,2,'white',true);
    }
    portal(b,62,2,112,47,8,'shellShade',15);
    portal(b,69,10,97,32,4,'deep',13);
    for(let x of [-34,34]){
      b.centered(x,24,67,4,31,5,'deep');
      b.centered(x,27,66,2,28,1,'edgeShade');
    }
    b.centered(0,8,59,105,4,10,'shellShade');
    b.centered(0,10,57,84,1,3,'slate');
    b.centered(0,11,56,72,1,1,'cyan',true);
    b.plate([[-11,0,30],[-1,0,34],[28,0,35],[42,0,24]],0,3,'shellShade',2);
    b.plate([[-6,0,25],[1,0,29],[26,0,30],[36,0,21]],3,6,'deep',2);
    b.centered(0,6,14,19,2,27,'edgeShade');
    b.centered(0,7,14,15,1,23,'cyan',true);
    b.centered(0,52,16,19,9,41,'deep');
    b.centered(0,47,16,14,3,31,'shellShade');
    b.centered(0,45,16,11,2,26,'cyan',true);
    for(let x of [-13,13])b.centered(x,33,18,3,3,22,'deep');
    b.flush(g);
    const hologram=new T.Group(); hologram.position.set(0,23,19); g.add(hologram);
    const data=new Batch();
    data.plate([[-13,0,3],[-10,0,8],[3,0,7],[10,0,4],[16,0,1]],0,2,'cyan',2);
    for(let s of [-1,1]){
      data.plate([[-10,s*4,3],[-3,s*5,4],[7,s*6,2],[12,s*5,1]],0,1,'white',2);
      for(let i=0;i<7;i++)data.centered(s*(8+i%3*3), i%3-2,-12+i*4,2,1,3,'cyan',true);
    }
    data.flush(hologram,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.78,depthWrite:false,blending:T.AdditiveBlending}));
    const color=new T.LineBasicMaterial({color:'#54d9ff',transparent:true,opacity:.39});
    for(let k=0;k<5;k++){
      const points=[];
      for(let j=0;j<=68;j++){
        const a=j/68*Math.PI*2,r=8+k*2.7+.5*Math.cos(j*.57);
        points.push(new T.Vector3(r*Math.cos(a),-5+k*2.3,r*1.15*Math.sin(a)));
      }
      hologram.add(new T.Line(new T.BufferGeometry().setFromPoints(points),color));
    }
    const beam=glint(g,0,23,18,39,'cyan',.49,1.6);
    const L=lamp(g,'cyan',1250,80,0,22,16);
    return {g,update(t){hologram.rotation.y=(t-17)*.38; hologram.position.y=22.5+.9*Math.sin(t*1.8); beam.material.opacity=.33+.1*Math.sin(t*1.6); L.intensity=1200+320*Math.sin(t*2.1);}};
  }

  function latticeRing(b,R,r,y,h,tint,step=3) {
    for(let z=-R;z<R;z+=step) {
      const z1=Math.min(z+step,R), k=z+(z1-z)/2, outer=Math.round(Math.sqrt(R*R-k*k));
      const inner=Math.abs(k)<r?Math.round(Math.sqrt(r*r-k*k)):0;
      if(inner>=outer)continue;
      if(inner) {
        b.box(-outer,-inner,y,y+h,z,z1,tint);
        b.box(inner,outer,y,y+h,z,z1,tint);
      } else b.box(-outer,outer,y,y+h,z,z1,tint);
    }
  }
  function steppedPillar(b,r,y0,y1,tint) {
    for(let z=-r;z<r;z+=2){
      const k=z+1, w=Math.round(Math.sqrt(r*r-k*k));
      b.box(-w,w,y0,y1,z,Math.min(z+2,r),tint);
    }
  }
  function core(parent) {
    const g=new T.Group(), b=new Batch(), rotor=[], lightsOn=[]; parent.add(g);
    // Five open balconies and corner trunks, all at original scale.
    for(let i=0;i<5;i++){
      const y=15+i*49, outer=126-i%2*5, inner=82-i%2*4;
      latticeRing(b,outer,inner,y,7,'shellShade',4);
      latticeRing(b,inner+4,inner,y+7,3,'edgeShade',4);
      latticeRing(b,inner+6,inner+4,y+10,1,'deep',4);
      for(let a=0;a<12;a++){
        const theta=a*Math.PI/6+i*.13;
        const x=Math.round((inner+6)*Math.cos(theta)), z=Math.round((inner+6)*Math.sin(theta));
        b.centered(x,y+10,z,5,1,5,'white',true);
        b.centered(x,y+14,z,2,8,2,'slate');
      }
      for(const s of [-1,1]){
        b.centered(s*(95-i%2*4),y+9,0,38,3,32,'slate');
        b.centered(0,y+8,112*s,27,2,22,'shellShade');
        b.centered(0,y+10,108*s,17,1,2,'cyan',true);
      }
    }
    for(let s of [-1,1])for(let d of [-1,1]){
      const x=s*99,z=d*89;
      for(let i=0;i<5;i++){
        const y=i*49;
        b.centered(x,y+25,z,24,49,19,'deep');
        b.centered(x-s*5,y+23,z-d*9,16,46,7,'shellShade');
        b.centered(x-s*7,y+23,z-d*13,3,37,1,'cyan',true);
        b.centered(x-s*15,y+22,z-d*13,13,9,13,'shell');
        b.centered(x-s*24,y+26,z-d*19,14,9,11,'slate');
        b.centered(x-s*32,y+30,z-d*25,13,8,11,'shellShade');
        b.centered(x-s*36,y+34,z-d*27,11,5,7,'edgeShade');
      }
    }
    for(let i=0;i<6;i++){
      const y=i*42;
      for(const s of [-1,1]){
        b.centered(s*124,y+18,0,5,39,169,'dark');
        b.centered(0,y+16,s*122,173,27,4,'deep');
        for (let z=-74;z<83;z+=31) {
          b.centered(s*121,y+17,z,4,32,9,'slate');
          b.centered(s*118,y+18,z,2,24,3,'shellShade');
        }
      }
    }
    latticeRing(b,124,12,-1,8,'deep',4);
    latticeRing(b,125,56,245,7,'deep',4);
    steppedPillar(b,24,0,18,'slate'); steppedPillar(b,21,18,35,'shellShade');
    steppedPillar(b,15,35,219,'deep'); steppedPillar(b,25,219,251,'shellShade');
    for(let i=0;i<9;i++){
      const y=42+i*19, r=16+(i%3===1?3:0);
      latticeRing(b,r,r-5,y,11,'slate',2);
      latticeRing(b,r+1,r,y+1,2,i%3===1?'edgeShade':'cyan',2);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        b.centered(Math.round((r+3)*Math.cos(a)),y+5,Math.round((r+3)*Math.sin(a)),4,19,4,'shellShade');
        if(j%2===0)b.centered(Math.round((r+5)*Math.cos(a)),y+5,Math.round((r+5)*Math.sin(a)),1,12,1,'cyan',true);
      }
      if(i%2===0)lightsOn.push(glint(g,0,y+5,19,38,'cyan',.33,1.03));
    }
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      for(let i=0;i<4;i++){
        const y=62+i*42;
        b.centered(Math.round(28*Math.cos(a)),y,Math.round(28*Math.sin(a)),7,39,7,'slate');
        b.centered(Math.round(34*Math.cos(a)),y-14,Math.round(34*Math.sin(a)),10,8,10,'shellShade');
      }
    }
    b.flush(g,F.solid,guideLight);
    const orbit=new T.Group();g.add(orbit);
    for(let i=0;i<6;i++){
      const r=new T.Group(), layer=new Batch(), rad=39+i%3*7;
      r.position.y=36+i*35; orbit.add(r);
      latticeRing(layer,rad,rad-6,-3,6,'deep',2);
      latticeRing(layer,rad-1,rad-3,3,1,'steel',2);
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6;
        layer.centered(Math.round(rad*Math.cos(a)),0,Math.round(rad*Math.sin(a)),4,12,4,'shell');
        layer.centered(Math.round((rad+.5)*Math.cos(a)),5,Math.round((rad+.5)*Math.sin(a)),4,1,4,j%4===0?'white':'cyan',true);
      }
      layer.flush(r,F.solid,guideLight);rotor.push(r);
    }
    const key=lamp(g,'#88c0df',11700,196,0,132,0);
    lamp(g,'#c2d5e2',4400,146,32,195,-27);
    lamp(g,'#b1c9db',3500,125,-30,62,18);
    return {g,update(t){
      for(let i=0;i<rotor.length;i++){rotor[i].rotation.y=(i%2===0?1:-1)*(t-25)*(.13+i*.043);rotor[i].rotation.z=Math.sin((t-25)*.43+i)*.06;}
      const breath=.84+.22*Math.sin((t-25)*2.4);
      lightsOn.forEach((p,i)=>p.material.opacity=.33*breath+.04*Math.sin(t*2.1+i));
      key.intensity=11700*breath;
    }};
  }

  function hangar(parent) {
    const g=new T.Group(),b=new Batch(),moving=new T.Group(); parent.add(g);g.add(moving);
    floor(b,110,-178,186);
    for(let side of [-1,1]){
      for(let i=0;i<7;i++){
        const z=-146+i*46;
        b.centered(side*49,4,z,26,7,38,'shellShade');
        b.centered(side*48,8,z,24,2,32,'dark');
        b.centered(side*38,9,z-1,1,1,32,'white',true);
        b.centered(side*56,13,z+14,22,6,6,'slate');
        b.centered(side*55,18,z-14,13,24,5,'deep');
        b.centered(side*58,28,z+12,16,17,8,'shellShade');
        b.centered(side*52,34,z-7,7,6,33,'slate');
        b.centered(side*50,32,z-6,3,2,28,'cyan',true);
        b.centered(side*63,23,z,21,45,40,'deep');
        b.centered(side*56,29,z,7,34,28,'slate');
        b.centered(side*56,29,z+8,3,30,13,'shellShade');
        if(i!==1 && i!==5){
          const sh=Fleet.shuttle();sh.position.set(side*47,11,z-3);sh.rotation.y=side*.19;g.add(sh);
        }
        for(let k=0;k<5;k++)b.centered(side*(9+k*3),1,z+16,2,1,2,k%4===0?'amber':'shellShade',k===0);
      }
      b.centered(side*56,53,1,10,6,357,'deep');
      b.centered(side*54,49,1,6,4,357,'shellShade');
      b.centered(side*52,46,1,2,1,355,'cyan',true);
      b.centered(side*12,1,1,2,1,357,'cyan',true);
      b.centered(side*16,1,1,2,1,357,'dark');
    }
    for(let k=0;k<6;k++){
      const z=-162+k*57;
      portal(b,z,1,82,51,10,'shellShade',14);
      b.centered(0,38,z+1,87,5,11,'deep');
      b.centered(0,40,z-2,86,3,7,'shellShade');
      b.centered(0,41,z-6,83,2,2,'edgeShade');
      for(let j=-4;j<=4;j++) b.centered(j*9,38,z-6,2,2,2,j%3===0?'cyan':'shellShade',j%3===0);
    }
    b.centered(0,62,0,126,5,360,'deep');
    b.centered(0,59,0,77,3,356,'slate');
    for(let i=0;i<31;i++)b.centered(0,1,-169+i*11,1,1,7,'white',true);
    portal(b,173,0,72,37,9,'slate',13);
    portal(b,189,2,61,30,11,'shellShade',10);
    portal(b,204,3,57,28,7,'edgeShade',12);
    const sh=Fleet.shuttle();moving.add(sh);
    const thrust=Fleet.engine(sh,0,0,-18,2.9,23);
    b.flush(g,F.solid,guideLight);
    const exit=glint(g,1,17,217,46,'cyan',.45,1.25);
    lamp(g,'#a4c1d2',5700,93,0,28,152);
    lamp(g,'#a3c5d7',4500,99,0,34,-25);
    lamp(g,'#d1e3ec',3750,103,0,17,-122);
    return {g,update(t){
      const p=smooth(t,34.1,42.25);
      moving.position.set(19-25*p,8+10*p+1.8*Math.sin((t-34)*1.7),95+135*p);
      moving.rotation.set(-.05, -.10*(1-p), .035*Math.sin(t*2.2));
      thrust(t,.32,7);exit.material.opacity=.42+.06*Math.sin(t*1.7);
    }};
  }

  function corridor(parent) {
    const g=new T.Group(),b=new Batch(),blocks=[],actuators=[]; parent.add(g);floor(b,86,-176,184);
    for(let side of [-1,1]) {
      b.centered(side*43,27,1,4,56,360,'deep');
      b.centered(side*25,5,1,5,4,355,'slate');
      b.centered(side*22,6,1,2,1,355,'cyan',true);
      b.centered(side*17,55,1,7,9,355,'shellShade');
      b.centered(side*17,50,1,2,1,355,'cyan',true);
      for(let i=0;i<11;i++){
        const z=-152+i*29,x=side*30;
        b.centered(x,6,z,21,10,23,'dark');
        b.centered(x,12,z,17,8,18,'shellShade');
        b.centered(x,30,z,19,34,15,'slate');
        b.centered(x-side*4,30,z,13,32,11,'deep');
        b.centered(x-side*9,31,z,4,27,6,'slate');
        b.centered(x-side*11,31,z,1,21,3,'cyan',true);
        b.centered(x-side*11,31,z+2,1,14,1,'white',true);
        for(let j=0;j<4;j++){
          b.centered(x-side*7,19+j*7,z,5,2,17,'shellShade');
          b.centered(x-side*10,18+j*7,z+4,3,1,7,'edgeShade');
        }
        b.centered(x,44,z,22,8,21,'shellShade');
        b.centered(x,49,z,19,3,16,'edgeShade');
        b.centered(x,11,z+2,12,1,2,i%4===0?'amber':'white',true);
        const piston=new T.Group(), pb=new Batch();
        pb.centered(0,0,0,8,13,7,'slate'); pb.centered(0,-6,0,11,4,11,'edgeShade');
        pb.centered(0,-9,0,6,3,7,'deep');pb.centered(0,-7,-6,4,1,2,'cyan',true);
        pb.flush(piston);piston.position.set(side*18,33,z);g.add(piston);actuators.push(piston);
      }
    }
    b.centered(0,58,1,81,4,359,'deep');
    for(let i=0;i<7;i++)portal(b,-166+i*49,1,53,51,8,'shellShade',10);
    b.centered(0,57,187,85,11,29,'shellShade');
    for(let i=0;i<5;i++)portal(b,183+i*7,3+i*2,61-i*7,43-i*5,5,i%2===0?'shell':'slate',8);
    b.centered(0,24,218,23,27,4,'slate');
    b.centered(0,24,215,10,22,2,'cyan',true);
    b.centered(0,24,213,3,19,1,'white',true);
    for(let i=-3;i<=3;i++)b.centered(i*5,24,214,1,29,5,'slate');
    b.flush(g,F.solid,guideLight);
    const data=new Batch(),template=new T.Group();
    data.centered(0,0,0,6,4,11,'slate');data.centered(0,2,0,4,2,9,'cyan',true);
    data.centered(0,3,0,2,2,6,'white',true);data.flush(template,F.solid,guideLight);
    for(let i=0;i<24;i++){const a=template.clone();g.add(a);blocks.push(a);}
    const glow=glint(g,0,24,218,70,'cyan',.48,1.1);
    const L=lamp(g,'#a8c7d8',5700,109,0,23,184);
    lamp(g,'#90abbe',2730,94,0,26,36);
    lamp(g,'#b5cddd',2900,96,0,20,-87);
    return {g,update(t){
      const q=t-42;
      blocks.forEach((b,i)=>{
        const lane=Math.floor(i/6), z=((i%6*62+q*(26+lane*4)+lane*21+360)%360)-179;
        b.position.set(lane%2===0?-14:14,lane<2?7:47,z);
      });
      actuators.forEach((a,i)=>{const s=.5+.5*Math.sin(q*4.2+i*.7);a.position.y=35-13*s;});
      L.intensity=5700+780*Math.sin(q*3);glow.material.opacity=.46+.07*Math.sin(q*3);
    }};
  }

  function create(exterior) {
    const scene = new T.Scene();
    scene.background=new T.Color('#0a111b');
    const light=lights(scene,.48);
    light.ambient.color.set('#c0c6cf');
    light.ambient.groundColor.set('#3e4852');
    light.key.color.set('#e2e9ed');
    light.fill.color.set('#a5b9c8');
    const br=bridge(exterior), co=core(scene), ha=hangar(scene), ca=corridor(scene);
    return {scene,br,co,ha,ca};
  }
  return {create};
})();
