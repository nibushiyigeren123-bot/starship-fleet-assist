/* global THREE */
'use strict';

function rockPieces(radius, seed, kind) {
  const randomCell=random(seed), q=Math.max(3,Math.floor(radius/13)), span=Math.ceil(radius/q)+2;
  const grid=new Map(), items=[];
  const key=(x,y,z)=>`${x}/${y}/${z}`;
  const parts=kind==='major'?4:kind==='minor'?1:3;
  for(let x=-span;x<=span;x++) for(let y=-span;y<=span;y++) for(let z=-span;z<=span;z++) {
    const rx=x*q/radius,ry=y*q/radius,rz=z*q/radius;
    const wave=.17*Math.sin(rx*5+rz*3+seed)+.13*Math.cos(ry*6-rx*3)+.095*Math.sin(rz*14+ry*7);
    const domain=rx*rx*1.05+ry*ry*1.41+rz*rz*.97;
    if(domain>1+wave|| (Math.abs(rx+.23+ry*.22)<.11&&Math.abs(rz-.13)<.14&&ry<-.15))continue;
    const split=rx+.2*ry-.12*rz+.043*Math.sin(ry*10+rz*13);
    let id=0;
    if(parts===4) id=(split>0?2:0)+(rz-.28*ry+.15*rx>0?1:0);
    if(parts===3) id=split>-.10?(ry-.33*rz>-.1?2:1):0;
    const p={x,y,z,id,depth:domain,color:randomCell()};grid.set(key(x,y,z),p);items.push(p);
  }
  const offsets=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const blocks=Array.from({length:parts},()=>new VoxelBatch());
  const anchors=Array.from({length:parts},(_,id)=>{
    const cells=items.filter(p=>p.id===id);
    return cells.reduce((v,p)=>v.add(V(p.x,p.y,p.z)),V()).multiplyScalar(q/Math.max(1,cells.length)).round();
  });
  for(const {x,y,z,id,depth,color} of items) {
    const neighbors=offsets.map(([a,b,c])=>grid.get(key(x+a,y+b,z+c)));
    if(neighbors.every(n=>n?.id===id))continue;
    const seam=neighbors.some(n=>n&&n.id!==id);
    const px=x*q-anchors[id].x, py=y*q-anchors[id].y,pz=z*q-anchors[id].z;
    const tone=seam&&depth<.72?'rockShade':color<.32?'rock':color<.61?'rockShade':color<.82?'rockLight':0x696073;
    blocks[id].box(px,py,pz,q,q,q,tone);
    if(!seam&&color>.865&&depth>.77) {
      blocks[id].box(px+q*.21,py+q*.44,pz,q*.33,q*.41,q*.41,0x8d7987);
      if(q>5) blocks[id].box(px-q*.37,py,pz+q*.39,2,q*.49,q*.42,'rock');
    }
  }
  return anchors.map((anchor,id)=>({anchor,mesh:blocks[id].mesh()}));
}

function combat(scene,fleet) {
  const weapons=new Ribbons(scene,1400);
  const rng=random(71804);
  const rockDefs=[
    {at:[36,-37,1328],r:163,kind:'major',hit:46.2},
    {at:[253,-118,1068],r:68,kind:'medium',hit:51.28},
    {at:[142,-48,966],r:45,kind:'medium',hit:52.36},
    {at:[312,-170,1522],r:75,kind:'medium',hit:53.38},
    {at:[-621,-41,1189],r:96,kind:'medium',hit:58},
    {at:[-820,112,1454],r:111,kind:'medium',hit:58.5},
    {at:[-527,-143,1515],r:89,kind:'medium',hit:59.15},
    {at:[-278,160,1693],r:70,kind:'medium',hit:59.73},
    {at:[-941,-72,1613],r:82,kind:'medium',hit:60.27},
    {at:[-742,104,1754],r:64,kind:'medium',hit:60.82},
    {at:[447,-83,1190],r:65,kind:'minor',hit:64.2},
    {at:[-167,-118,1890],r:104,kind:'minor',hit:75},
    {at:[233,143,1688],r:61,kind:'minor',hit:75},
    {at:[447,85,1633],r:48,kind:'minor',hit:75},
    {at:[-397,21,2091],r:86,kind:'minor',hit:75},
    {at:[87,-193,1872],r:59,kind:'minor',hit:75},
    {at:[-111,167,2070],r:41,kind:'minor',hit:75},
    {at:[328,-225,1847],r:42,kind:'minor',hit:75},
  ];
  const rockGroup=new THREE.Group();scene.add(rockGroup);
  const rocks=rockDefs.map(({at,r,kind,hit},i)=>{
    const group=new THREE.Group();const base=V(...at);rockGroup.add(group);
    const pieces=rockPieces(r,1308+i*53,kind);
    for(const obj of pieces)group.add(obj.mesh);
    return {group,base,r,kind,hit,pieces,seed:rng()*TAU,spin:.032+rng()*.04};
  });

  const crackBatch=new VoxelBatch();
  for(let y=-93;y<=92;y+=7) {
    const x=-y*.2+Math.sin(y*.13)*8;
    const z=-139+Math.abs(y)*.55+Math.sin(y*.17)*5;
    crackBatch.box(x,y,z,5,9,5,y%3?'amber':'gold',1.55);
    crackBatch.box(x,y,z+9,2,5,14,'gold',2.2);
  }
  const crack=crackBatch.mesh();rocks[0].group.add(crack);
  const lateRock=new THREE.Group();
  const latePieces=rockPieces(71,9918,'medium');
  latePieces.forEach(({mesh})=>lateRock.add(mesh));
  scene.add(lateRock);

  const chipBatches=Array.from({length:7},(_,i)=>{
    const b=new VoxelBatch(),w=4+i*3;
    b.box(0,0,0,w,w*.7,w*.9,'rock');
    b.box(-w*.26,w*.38,w*.10,w*.45,w*.33,w*.55,i%2?'rockLight':'rockShade');
    b.box(w*.3,-w*.16,-w*.38,w*.42,w*.42,w*.45,'rockShade');
    b.box(w*.14,w*.29,-w*.16,w*.31,w*.29,w*.48,0x827186);
    return b.mesh();
  });
  const debris=[];
  for(let i=0;i<192;i++) {
    const target=i<68?0:i<102?1+i%3:4+i%6;
    const base=rocks[target].base, radius=rocks[target].r;
    const toFront=i%4===0;
    const origin=base.clone().add(V((rng()-.5)*radius,(rng()-.5)*radius,(rng()-.5)*radius*.8));
    const velocity=V((rng()-.5)*166,(rng()-.5)*125,toFront?(-64-rng()*91):(rng()-.52)*147);
    const spin=V(rng()-.5,rng()-.5,rng()-.5).multiplyScalar(3),
      launch=rocks[target].hit+(target===0?(i<25?0:1.2+(i%8)*.42):(i%6)*.14);
    const mesh=chipBatches[i%7].clone();rockGroup.add(mesh);
    debris.push({mesh,origin,launch,velocity,spin,phase:rng()*4});
  }
  // Four late chunks approach the nose, hit the grid and physically deflect.
  const shieldDebris=Array.from({length:5},(_,i)=>{
    const mesh=chipBatches[(i+2)%6].clone();scene.add(mesh);
    return {mesh,time:61.25+i*.71,to:V(-28+i*18,-32+i*11,634-i*8)};
  });
  const flashPool=Array.from({length:36},()=>glowAt(scene,0xffaf58,[0,0,0],10,10,.7));
  let flashCount=0;
  function flash(at,color,scale,opacity) {
    if(opacity<.016||flashCount===flashPool.length)return;
    const f=flashPool[flashCount++];f.visible=true;f.position.copy(at);f.material.color.set(color);
    f.scale.set(scale,scale,1);f.material.opacity=opacity;
  }
  const key=lamp(scene,0xff9b48,0,236,0,-17,568);
  const impact=lamp(scene,0xff8228,0,443,36,-37,1200);
  const charge=[];
  for(const side of [-1,1]) for(let i=0;i<9;i++) {
    const b=new VoxelBatch(),z=310+i*27;
    b.box(side*(z<420?13:8),z<405?-38:-31,z,2,3,18,'gold',2.1);
    const mesh=b.mesh();charge.push({mesh,i});scene.add(mesh);
  }
  const beamRed=C(0xff6b17),beamGold=C(0xffb047),beamWhite=C(0xffecb1);
  const pulseTint=C(0xffbf38),tracerTint=C(0xffefdd),missileTint=C(0xff4b19),dustTint=C(0xff9635);
  const shotPulse=[];
  for(let i=0;i<60;i++) {
    const late=i>=42, k=late?i-42:i;
    const st=late?70.15+Math.floor(k/6)*.34+(k%6)*.060:47.5+Math.floor(k/6)*.77+(k%6)*.078;
    const target=late?-1:i%3?0:3;
    const [x,y,z]=i%3===0?[52,42,48]:i%3===1?[40,37,169]:[22,36,294];
    shotPulse.push({st,duration:(late?.30:.57)+(i%4)*.055,target,orig:V(x*(i%2?1:-1),y,z),phase:rng()*TAU});
  }
  const shotCIWS=[];
  for(let i=0;i<108;i++) {
    const st=51+i*.053, target=1+i%3;
    shotCIWS.push({st,duration:.37+(i%5)*.031,target,ship:fleet.near[Math.max(0,i%4-1)],phase:rng()*TAU,edge:(i%2?-1:1)});
  }
  const missModels=new VoxelBatch();
  missModels.box(0,0,-1,5,5,16,'dark');missModels.box(0,0,4,4,4,9,'grey');
  missModels.box(0,0,7,4,4,6,'white');missModels.box(0,0,11,2,2,2,'pale');
  missModels.box(0,0,-9,4,4,2,'amber',1.95);
  missModels.box(0,-1,-6,7,2,6,'grey');missModels.box(0,0,3,5,3,2,'gold',.58);
  const missileMesh=missModels.mesh();
  const missiles=Array.from({length:12},(_,i)=>{
    const wave=Math.floor(i/4),slot=i%4;
    const ship=fleet.far[wave===1?1:0],mesh=missileMesh.clone(),st=54.5+wave*.54+slot*.13,target=4+Math.floor(i/2);
    const end=58+Math.floor(i/2)*.53+(i%2)*.185;
    const spread=74+ship.index%5*7;
    const orig=ship.base.clone().add(V(-spread-(wave===2?27:36),12,13+slot*9));
    const goal=rocks[target].base.clone().add(V(i%2?12:-18,7,-29));
    const heightAdjustment=wave===0&&slot>=2?-137:wave===2?[-58,-16,31,104][slot]:0;
    const control=orig.clone().lerp(goal,.42).add(V(-55-wave*39+(slot-1.5)*25,-37+(slot-1.5)*62+wave*14+heightAdjustment,47+(slot-1.5)*45));
    scene.add(mesh);return {mesh,st,target,end,orig,goal,control};
  });

  const beamPort=V(0,-17.25,562.2),beamStart=V(),beamEnd=V(),vecA=V(),vecB=V(),point=V();
  const muzzle=V(),goal=V();let slide=0;
  const local=V();
  function missilePath(dest,miss,time) {
    const s=Math.pow(clamp((time-miss.st)/(miss.end-miss.st),0,1),1.39);
    return dest.copy(miss.orig).multiplyScalar((1-s)*(1-s)).addScaledVector(miss.control,2*s*(1-s)).addScaledVector(miss.goal,s*s);
  }

  function update(t,camera) {
    // The previous field passes behind the camera before the loop turns over.
    slide=250*ease(t,63,67)+4350*Math.pow(norm(t,66.7,77.3),1.44);
    rockGroup.visible=t>=35.9&&t<76;
    rockGroup.position.z=-slide;
    if(rockGroup.visible) for(const [i,{group,base,kind,pieces,hit,seed,spin}] of rocks.entries()) {
      const age=Math.max(0,t-hit),split=ease(age,0,.7);
      group.position.copy(base);group.position.x+=Math.sin(t*.38+seed)*11;group.position.y+=Math.cos(t*.2+seed)*8;
      group.rotation.set(.16*Math.sin(t*.32+seed),kind==='major'?.045*Math.sin(t*.3):t*spin+seed,kind==='major'?.06:seed*.26+t*.04);
      for(const [j,{mesh,anchor}] of pieces.entries()) {
        const major=kind==='major',side=major?(j>=2?1:-1):j===0?-1:1;
        const late=major?Math.max(0,t-48.55-j*.4):age;
        mesh.position.copy(anchor).add(V(side*(age*(major?14:33)+split*6),
          late*(j%2?16:-12)+age*2*(j-1),late*(j%2?48:-48)-age*3));
        mesh.rotation.set(late*(j%2?.30:-.14),side*(.024*age+.21*late),side*(.046*age+.15*late));
      }
    }
    crack.visible=t>=44.17&&t<47.15;
    crack.scale.set(1,ease(t,44.17,45.86),1);
    lateRock.visible=t>=68.8&&t<75.6;
    lateRock.position.set(23,-46,1169-(t-70.9)*195);
    lateRock.rotation.set(-.35,1+t*.11,.08+t*.12);
    const breakAge=Math.max(0,t-70.84);
    for(const [i,{mesh,anchor}] of latePieces.entries()) {
      mesh.position.copy(anchor).add(V((i-1)*44,i%2?16:-18, -8*i).multiplyScalar(breakAge));
      mesh.rotation.set(breakAge*.47,breakAge*.81*(i-1),breakAge*.6);
    }
    if(rockGroup.visible) for(const {mesh,origin,launch,velocity,spin,phase} of debris) {
      const d=t-launch;mesh.visible=d>=0;
      if(!mesh.visible)continue;
      mesh.position.copy(origin).addScaledVector(velocity,d);
      mesh.rotation.set(phase+spin.x*d,phase+spin.y*d,phase+spin.z*d);
    }
    weapons.start(t,camera);flashCount=0;
    key.intensity=0;impact.intensity=0;
    const reprise=t>=70.18&&t<71.78;
    const warm=reprise?ease(t,70.18,70.48):ease(t,42,43.95);
    const beamOn=reprise?ease(t,70.43,70.64)*(1-ease(t,71.50,71.78)):
      ease(t,43.97,44.13)*(1-ease(t,48.06,48.5));
    charge.forEach(({mesh,i})=>{mesh.visible=t>=42+i*.145&&t<48.48;});
    if((t>=42&&t<48.5)||reprise) {
      beamStart.copy(beamPort).applyMatrix4(fleet.capital.mesh.matrixWorld);
      flash(beamStart,0xff830f,26+warm*112,.58*warm+beamOn*.26);
      flash(beamStart,0xffe8b6,8+warm*40,.68*warm);
      key.intensity=1400*warm+2000*beamOn;key.position.copy(beamStart).add(V(-8,3,6));
      if(beamOn>0) {
        if(reprise) {
          beamEnd.copy(lateRock.position).add(V(8,-2,-61));
        } else {
          beamEnd.copy(rocks[0].group.position).add(V(2+Math.sin(t*1.8)*16,lerp(-51,54,ease(t,44,47.8)),-133));
          beamEnd.z-=slide;
        }
        const ripple=1+.11*Math.sin(t*48)+.07*Math.sin(t*77);
        weapons.line(beamStart,beamEnd,100*ripple*beamOn,beamRed,.55*beamOn,1);
        weapons.line(beamStart,beamEnd,58*ripple*beamOn,beamGold,.97*beamOn,1);
        weapons.line(beamStart,beamEnd,23*ripple*beamOn,beamWhite,beamOn,1);
        for(let i=0;i<4;i++) {
          const p=((i*.25+t*3.4)%1+1)%1;
          vecA.copy(beamStart).lerp(beamEnd,p);vecA.y+=Math.sin(t*31+i)*7;
          vecB.copy(beamStart).lerp(beamEnd,Math.min(1,p+.09));vecB.y+=Math.sin(t*31+i)*7;
          weapons.line(vecA,vecB,16,beamWhite,.67*beamOn,2);
        }
        flash(beamEnd,0xff7526,143*ripple,.64*beamOn);flash(beamEnd,0xfff1c2,60,.80*beamOn);
        impact.position.copy(beamEnd);impact.intensity=2500*beamOn*ripple;
      }
    }
    for(const {st,duration,target,orig,phase} of shotPulse) {
      const d=t-st;if(d<0||d>duration+.18)continue;
      if(target<0)goal.copy(lateRock.position).add(V(Math.sin(phase)*69,33+Math.cos(phase*3)*54,-80));
      else goal.copy(rocks[target].base).add(V(Math.sin(phase)*88,Math.cos(phase*3)*66,-97));
      muzzle.copy(orig).applyMatrix4(fleet.capital.mesh.matrixWorld);
      if(d<.1) flash(muzzle,0xffbe4b,35,(1-d*7)*.79);
      if(d<duration) {
        vecA.copy(muzzle).lerp(goal,d/duration);vecB.copy(muzzle).lerp(goal,Math.max(0,d/duration-(target<0?.079:.064)));
        weapons.line(vecA,vecB,31,pulseTint,.99,2);flash(vecA,0xffb930,29,.67);
        flash(vecA,0xffe7a3,12,.72);
      } else {
        const a=1-(d-duration)/.18;flash(goal,0xffb44c,68*(1-a*.38),a*.90);
        if (impact.intensity<1800*a){impact.position.copy(goal);impact.intensity=1800*a;}
      }
    }
    for(const {st,duration,target,ship,phase,edge} of shotCIWS) {
      const d=t-st;if(d<0||d>duration+.12)continue;
      muzzle.set(edge*24,19,25).applyMatrix4(ship.mesh.matrixWorld);
      goal.copy(rocks[target].base).add(V(Math.sin(phase)*59,Math.cos(phase)*38,-49));
      if(d<.05)flash(muzzle,0xfff3df,29,.83);
      if(d<duration){
        vecA.copy(muzzle).lerp(goal,d/duration);vecB.copy(muzzle).lerp(goal,Math.max(0,d/duration-.083));
        weapons.line(vecA,vecB,6.5,tracerTint,1,2);
      }else flash(goal,0xffe1aa,29,clamp(1-(d-duration)/.12,0,1)*.60);
    }
    const up=V(0,0,1);
    for(const miss of missiles) {
      const {mesh,st,end}=miss;mesh.visible=t>=st&&t<end;
      if(t<st||t>end+1.0)continue;
      if(mesh.visible) {
        missilePath(mesh.position,miss,t);
        missilePath(local,miss,t+.019);local.sub(mesh.position).normalize();mesh.quaternion.setFromUnitVectors(up,local);
        local.set(0,0,-9).applyQuaternion(mesh.quaternion).add(mesh.position);
        flash(local,0xff5f20,30,.76);flash(local,0xffd692,10,.83);
      }
      const trailStart=Math.max(st,t-1.15),trailEnd=Math.min(end,t);
      for(let j=0;j<22;j++) {
        const dt=(trailEnd-trailStart)/22;
        missilePath(vecA,miss,trailEnd-j*dt);missilePath(vecB,miss,trailEnd-(j+1)*dt);
        const a=Math.max(0,1-(t-(trailEnd-j*dt))/1.16);
        weapons.line(vecA,vecB,lerp(10,21,j/22),missileTint,.87*a,1);
        weapons.line(vecA,vecB,lerp(3.5,7.0,j/22),pulseTint,.73*a,1);
      }
      if(t>=end) {
        const a=1-ease(t,end,end+.71);
        point.copy(miss.goal);point.z-=slide;
        flash(point,0xff7022,177*(1-a*.4),a*.79);flash(point,0xffeac0,71,a*.98);
        if(impact.intensity<a*2900){impact.position.copy(point);impact.intensity=a*2900;}
        for(let j=0;j<8;j++) {
          goal.copy(point).add(V(Math.sin(j*1.7)*80,Math.cos(j*1.21)*55,-24+j*10).multiplyScalar((t-end)*3));
          vecA.copy(point).lerp(goal,.79);weapons.line(goal,vecA,6,dustTint,a*.54,2);
        }
      }
    }
    for(const [i,{mesh,time,to}] of shieldDebris.entries()) {
      const d=t-time;mesh.visible=d>=-1.6&&d<7.5;
      if(!mesh.visible)continue;
      mesh.position.copy(to);
      if(d<0)mesh.position.add(V(d*(i%2?22:-25),d*(i%2?-32:28),-d*214));
      else mesh.position.add(V(d*(i%2?112:-103),d*(i%2?-123:91),d*42-slide*.19));
      mesh.rotation.set(i+d*.92,d*1.2,i+d*.86);
      if(d>=0&&d<.62){const a=1-ease(d,0,.62);flash(to,0xffaa44,34+94*(1-a),a*.77);}
    }
    for(let i=flashCount;i<flashPool.length;i++)flashPool[i].visible=false;
    weapons.commit();
  }
  return {update, missiles};
}
