/* global Fleet, Ships */
'use strict';

const Battle = (() => {
  const { THREE, Blocks, exterior, stage, v, pi, mix, mod, clamp, phase, smooth, rng, place, point, lights, m } = Fleet;
  const group=new THREE.Group();
  exterior.add(group);
  lights(exterior,0xa5bddf,0x8796a9,1.35,0xd4ebff,2.20,[.5,.7,.6]);
  const bounce = new THREE.DirectionalLight(0x9cafd0,.86);
  bounce.position.set(-1,-.33,.12);
  exterior.add(bounce);
  const bowLight=point(exterior,[624,105,108],0xc2e2ff,0,290);
  const firingLight=point(exterior,[565,13,0],0x80eeff,0,230);
  const beamImpactLight=point(exterior,[900,40,180],0x97efff,0,205);
  const impactLight=point(exterior,[900,50,180],0xdfecff,0,250);

  const axes = [
    { size:[200,160,180], p:[900,40,180], hit:55.74, split:2, who:'beam' },
    { size:[90,90,90], p:[820,-30,-80], hit:57.12, split:2, who:'pulse' },
    { size:[120,120,120], p:[960,90,300], hit:58.36, split:2, who:'pulse' },
    { size:[160,160,160], p:[860,20,420], hit:64.37, split:4, who:'missile' },
    { size:[70,70,70], p:[1000,-60,-200], hit:65.63, split:3, who:'missile' },
    { size:[45,39,40], p:[698,-34,250], hit:60.11, split:3, who:'guard' },
    { size:[59,52,48], p:[735,36,385], hit:60.77, split:3, who:'guard' },
    { size:[49,49,51], p:[738,-98,-228], hit:61.06, split:3, who:'guard' },
  ];
  const coords = axes.map(a=>v(...a.p));
  const rnd = rng(40214);
  const rocks=axes.map((a,i)=>{
    const g=new THREE.Group(), layers=[], voices=[];
    group.add(g);
    const [w,h,d]=a.size, step=i<5?5:3, wx=Math.floor(w/2), hy=Math.floor(h/2), dz=Math.floor(d/2);
    const b=Array.from({length:a.split},()=>new Blocks());
    function part(x,y,z) {
      if(i===0) return x < 6*Math.sin(y/17)+z*.24-7 ? 0 : 1;
      if(i===1||i===2) return x+z*.55+y*.32 < -(wx*.54) ? 1 : 0;
      if(a.split===4) return (x+Math.sin(y*.14)*9< -5 ? 0 : 1)+(z+y*.24<7 ? 0 : 2);
      return x+y*.6>12 ? (z>0?1:2):0;
    }
    for(let x=-wx;x<wx;x+=step) for(let y=-hy;y<hy;y+=step) {
      const yy=y+step/2;
      let previous=null, begin=0;
      for(let z=-dz;z<=dz;z+=step) {
        const xx=(x+step*.5)/wx, yv=yy/hy, zz=(z+step*.5)/dz;
        const outline=xx*xx+yv*yv+zz*zz+.13*Math.sin(6*xx+i+4*yv)+.12*Math.sin(5*zz+i+7*xx)-.12*Math.cos(8*yv+.3*i+7*zz);
        const hollow=(xx+.14)**2+(yv-.12)**2+((zz-.62)*1.35)**2 < .112 && Math.sin(7*xx-9*yv+2*i)>.35;
        let cell=null;
        if(z<dz && outline<.95 && !hollow) {
          const k=part(x,y,z);
          const exposed=[part(x-step,y,z),part(x+step,y,z),part(x,y-step,z),part(x,y+step,z),part(x,y,z-step),part(x,y,z+step)].some(q=>q!==k);
          // The cut-face blocks only show inside the separation, darker needles on the old surface.
          const mat=exposed && outline<.77 ? 'rockL' : Math.sin(x*.16+y*.095)+Math.cos(y*.12-z*.087)<-.79 ? 'rockD' : 'rock';
          cell={k,mat};
        }
        if(cell?.k!==previous?.k || cell?.mat!==previous?.mat) {
          if(previous) b[previous.k].box(x,y,begin,step,step,z-begin,previous.mat);
          begin=z;
          previous=cell;
        }
      }
    }
    for(let k=0;k<a.split;k++) {
      const f=b[k].make();
      const axis= i===0 ? v(k===0?-1:1,k===0?-.17:.44,k===0?.48:-.38) : v(rnd()-.43,rnd()-.44,rnd()-.52).normalize();
      layers.push({ g:place(g,f), axis, twist:v((rnd()-.5)*.9,(rnd()-.5)*.6,(rnd()-.5)*.6) });
    }
    for(let j=0;j<(i>4?23:i===0?68:45);j++) {
      const q=new Blocks(), s=Math.max(1,Math.round(Math.pow(rnd(),2)*Math.min(15,wx*.37)));
      q.box(-Math.ceil(s/2),-Math.ceil(s/2),-Math.ceil(s/2),s,s,s,j%7<=2?'rockL':j%3===0?'rockD':'rock');
      if(s>3) q.box(-Math.ceil(s/2)+1,1,-Math.ceil(s/2)+1,s-2,s,s-2,'rock');
      const axis=v(rnd()-.5,rnd()-.44,rnd()-.5).normalize(), stretch=15+Math.pow(rnd(),1.4)*120;
      const p=v((rnd()-.5)*wx,(rnd()-.5)*hy,(rnd()-.5)*dz);
      voices.push({g:place(g,q.make()), axis,p, stretch, w:rnd(), delay:rnd()*.65});
    }
    return {g, layers, voices};
  });
  const dustBlock = new THREE.BoxGeometry(1,1,1);
  const dustNumber=60;
  const dust=new THREE.InstancedMesh(dustBlock,m.seam,dustNumber);
  exterior.add(dust);
  const dr=rng(1019);
  const parallax=Array.from({length:dustNumber},()=>[dr()*1200,dr()*315-156,dr()*630-315,Math.floor(dr()*2.99)+1,dr()]);
  const dummy=new THREE.Object3D();
  const vertical=v(0,1,0);
  const rod = new THREE.CylinderGeometry(1,1,1,12,1,true);
  const disc = new THREE.RingGeometry(.84,1,56);
  function energy(color,opacity) {
    return new THREE.MeshBasicMaterial({
      color:new THREE.Color(color), blending:THREE.AdditiveBlending, transparent:true, depthWrite:false,
      opacity, side:THREE.DoubleSide,
    });
  }
  function rodObj(color, alpha) {
    return place(group, new THREE.Mesh(rod,energy(color,alpha)));
  }
  function softShaft(color, materialPower, plume = false) {
    return place(group,new THREE.Mesh(rod,new THREE.ShaderMaterial({
      transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
      uniforms:{ color:{value:new THREE.Color(color)}, gain:{value:materialPower}, plume:{value:plume?1:0} },
      vertexShader:`
        varying vec2 uvv;
        varying vec3 facing, view;
        void main(){uvv=uv; facing=normalMatrix*normal;
        vec4 p=modelViewMatrix*vec4(position,1.); view=-p.xyz;
        gl_Position=projectionMatrix*p;}
      `,
      fragmentShader:`
        uniform vec3 color;uniform float gain,plume;varying vec2 uvv; varying vec3 facing,view;
        void main(){
          float center=pow(clamp(abs(dot(normalize(facing),normalize(view))),0.,1.),2.35);
          float ion=mix(1.,smoothstep(0.,.65,uvv.y),plume);
          gl_FragColor=vec4(color*1.25,center*ion*gain);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })));
  }
  function applyRod(g, p, q, radius) {
    const direction=v(0,0,0).subVectors(q,p), distance=direction.length();
    g.position.copy(p).lerp(q,.5);
    g.quaternion.setFromUnitVectors(vertical,direction.normalize());
    g.scale.set(radius,distance,radius);
  }
  function flare(color) {
    const mat=new THREE.ShaderMaterial({
      uniforms:{color:{value:new THREE.Color(color)},power:{value:1}},
      vertexShader:'varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 t;uniform vec3 color;uniform float power;
      void main(){vec2 p=t*2.-1.;float r=length(p);
      float d=exp(-r*7.)*1.2+exp(-r*25.)*2.;
      float rays=(exp(-abs(p.x)*35.)*exp(-abs(p.y)*4.)+exp(-abs(p.y)*54.)*exp(-abs(p.x)*5.))*.4;
      gl_FragColor=vec4(color*(1.1+exp(-r*9.)), (d+rays)*(1.-smoothstep(.75,1.,r))*power);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`, blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,
    });
    return place(group,new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat));
  }
  const leadFlare=flare(0x79eeff);
  const strikeFlare=flare(0xa8f9ff);
  const muzzleRing=place(group,new THREE.Mesh(disc,energy(0x85e6ff,.62)));
  const beam = rodObj(0xffffff,.95);
  const beamBody = softShaft(0x9cfaff,.55);
  const beamAura = softShaft(0x65ddff,.27);
  const beams=[beam,beamBody,beamAura];
  const beamCinders = Array.from({length:22},(_,j)=>({
    g:softShaft(j%3?0x7eeeff:0xceffff,.64,true), factor:j/22, spin:j*2.39996,
  }));
  const splitHeat=[];
  for(let j=0;j<2;j++) {
    const strip = new Blocks();
    for(let z=-61;z<66;z+=4) {
      const a=58-z*z*.0038;
      for(const y of [-Math.round(a),Math.round(a)]){
        const x=Math.round(6*Math.sin(y/17)+z*.24-7)+(j===0?-4:1);
        strip.box(x,y,z,3,3,3,'ice');
      }
    }
    for(let y=-51;y<=51;y+=4) {
      const z=Math.round(72-y*y*.007);
      const x=Math.round(6*Math.sin(y/17)+z*.24-7)+(j===0?-3:1);
      strip.box(x,y,z,3,4,3,'ice');
    }
    const heat = new THREE.MeshStandardMaterial({color:0x2b4d4e,emissive:0x65e0eb,emissiveIntensity:0,roughness:.73});
    const stripMesh = strip.make();
    stripMesh.traverse(o=>{if(o.isMesh)o.material=heat;});
    rocks[0].layers[j].g.add(stripMesh);
    splitHeat.push({ stripMesh, heat });
  }
  const explode=axes.map(a=>({
    flare:flare(a.who==='beam'?0x9cfaff:a.who==='pulse'?0x75dcff:0xffae55),
    halo:place(group,new THREE.Mesh(disc,energy(a.who==='beam'?0x73e6ff:0xffb27e,.8))),
    cracks: Array.from({length:a.who==='beam'?11:5},()=>rodObj(a.who==='beam'?0xa8f2ff:0xffc887,.6)),
  }));
  const impulses=[];
  for (let i=0;i<46;i++){
    const side = i%2===0?-1:1;
    const idx=i%6;
    const index = side<0 ? idx : idx+6;
    const start=55.82 + (i%16)*.165 + Math.floor(i/16)*.73 + (i%3)*.035;
    impulses.push({ g:softShaft(0xffcc74,.78,true), inner:rodObj(0xfffbdd,.96),
      fire:flare(0x9feaff), impact:flare(0xffdfa4), start,
      target:side<0?1:2, turret:Ships.turrets[index], speed:.47+idx*.026 });
  }
  const tracer=[];
  for (let i=0;i<100;i++){
    const id=i%4===3?2:i%4===2?1:0;
    const origin=Ships.ships[[0,1,4][id]];
    tracer.push({g:rodObj(0xffd49d,.94), fire: i%4===0?flare(0xffba63):null, origin,
      target:5+id, start:58.36+i*.031 + (i%11)*.022, lapse:.55+i%5*.032, offset:i%4 });
  }
  const missiles=[];
  for(let i=0;i<13;i++){
    const target=i%3===0?4:3, n=target===4?2 : i%2===0?0:1;
    const b=new Blocks();
    b.box(-6,-2,-2,10,4,4,'under');
    b.box(-4,-1,-2,7,2,4,'seam');
    b.box(2,-1,-1,4,2,2,'edge');
    b.box(6,0,0,2,1,1,'hull');
    b.box(-6,-3,0,3,6,1,'hull');
    b.box(-6,0,-3,3,1,6,'hull');
    b.box(-7,-1,-1,1,2,2,'hot');
    const start=61.16+i*.29, lapse=Math.max(.77,axes[target].hit-start-.39+(i%4)*.19);
    missiles.push({body:place(group,b.make()), start, lapse, target, source:Ships.ships[8+n], offset:i, trail:Array.from({length:12},()=>softShaft(0xff812d,.42)), small:flare(0xffce8c)});
  }
  const up=v(1,0,0);
  function getMissilePosition(a, f, p, q){
    const u=f*f*(.64+.36*f);
    return p.clone().lerp(q,u).add(v(Math.sin(f*pi)*(a.offset%4-2)*23,
      Math.sin(f*pi)*(-58+a.offset%6*17),Math.sin(f*pi)*(a.target===3?101:-82)));
  }
  function flash(t,a){
    return Math.max(0,phase(t,a-.11,a)*(1-smooth(t,a,a+.53)));
  }
  function update(t, show) {
    group.visible=show && t>=49 && t<76.3;
    const slip=90*t+180*smooth(t,72,78);
    parallax.forEach(([x,y,z,s,d],i)=>{
      const u=mod(x-slip,1200)-600;
      dummy.position.set(stage.camera.position.x+u,stage.camera.position.y*.62+y,stage.camera.position.z*.75+z);
      dummy.scale.setScalar(s);
      dummy.rotation.set(d*2+Math.sin(t*.16),d*2+u*.002,0);
      dummy.updateMatrix();
      dust.setMatrixAt(i,dummy.matrix);
    });
    dust.instanceMatrix.needsUpdate=true;
    dust.frustumCulled=false;
    for(let i=0;i<axes.length;i++){
      const a=axes[i], r=rocks[i], [x,y,z]=a.p;
      const resetDistance= Math.max(0,t-70)*44;
      const pos=coords[i].set(x+(54-t)*12-resetDistance,y+(54-t)*.39,z+Math.sign(z)*(54-t)*-1.5+Math.sign(z)*resetDistance);
      r.g.position.copy(pos);
      r.g.rotation.set((t-54)*.020+i*.72,(t-54)*.022+i*.77,(t-54)*.031+i*.69);
      const dt=Math.max(0,t-a.hit);
      r.layers.forEach(({g,axis,twist},j)=>{
        const speed = i===0? 64 : i===3? 66 : i<3?(j===0?2:52):i>4?63:78;
        g.position.copy(axis).multiplyScalar(speed*(Math.min(dt,2)*.91+Math.max(0,dt-2)*.54));
        g.rotation.set(twist.x*dt*.44,twist.y*dt*.50,twist.z*dt*.64);
      });
      r.voices.forEach(({g,axis,p,stretch,w,delay})=>{
        const a=dt-delay;
        g.visible=a>0 && a<14;
        if(g.visible){
          g.position.copy(p).addScaledVector(axis,stretch*(Math.min(a,2)*.96+Math.max(0,a-2)*.63));
          g.rotation.set(w+a*(w*2-1)*1.9,a*w*1.1,a*1.2);
        }
      });
      const e=explode[i], k=phase(t,a.hit,a.hit+1.46), live=t>=a.hit-.11&&t<a.hit+1.46, heat=flash(t,a.hit);
      e.flare.visible=live;
      e.halo.visible=live && i!==0;
      if(live){
        e.flare.position.copy(pos);
        e.flare.quaternion.copy(stage.camera.quaternion);
        e.flare.scale.setScalar(Math.max(9,a.size[0]*(.6+.7*k)));
        e.flare.material.uniforms.power.value=heat*(i===3?1.18:i===0?.42:.95);
        e.halo.position.copy(pos);
        e.halo.quaternion.copy(stage.camera.quaternion);
        e.halo.material.opacity = (1-k)*.35;
        e.halo.scale.setScalar(20+k*(i===3?202:139));
      }
      e.cracks.forEach((q,j)=>{
        q.visible=live && heat>.018;
        if(!q.visible)return;
        const p=pos.clone().add(v(1,0,0).multiplyScalar(i===0?-9:6));
        const end=p.clone().add(v(Math.sin(j*.98)*a.size[0]*.22,Math.cos(j*1.7)*a.size[1]*.77,Math.sin(j*.85)*a.size[2]*.74));
        q.material.opacity=heat*.45;
        applyRod(q,p,end,1.7+heat*4);
      });
    }
    const source=v(560,1,0);
    const approach=coords[0].clone().add(v(-69,20,52));
    const fracture=coords[0].clone().add(v(-37,15,59));
    const power=smooth(t,53.72,54.76)*(1-smooth(t,57.06,57.69));
    const beamOn=t>=54.47 && t<57.70;
    const endpoint=source.clone().lerp(approach.lerp(fracture,smooth(t,55.6,56.63)),smooth(t,54.47,54.63));
    const reach=endpoint.clone().sub(source).normalize();
    const collapse=smooth(t,57.36,57.70);
    const start=source.clone().addScaledVector(reach,source.distanceTo(endpoint)*collapse);
    const radius=1.08+.33*smooth(t,54.72,55.95)-.74*collapse;
    beams.forEach((g,j)=>{
      g.visible=beamOn;
      if(!beamOn)return;
      if(j===0) g.material.opacity=.97*(1-.4*collapse);
      else g.material.uniforms.gain.value=[0,.45,.21][j]*power;
      applyRod(g,start,endpoint,[1,5.4,12.6][j]*radius*(.98+.02*Math.sin(t*37)));
    });
    leadFlare.visible=power>.006;
    if(leadFlare.visible){
      leadFlare.position.copy(source);
      leadFlare.quaternion.copy(stage.camera.quaternion);
      leadFlare.scale.setScalar(15+19*power);
      leadFlare.material.uniforms.power.value=power*.82;
    }
    const muzzle=phase(t,54.46,55.11);
    muzzleRing.visible=t>54.46 && t<55.11;
    if(muzzleRing.visible){
      muzzleRing.position.copy(source).addScaledVector(reach,2+muzzle*25);
      muzzleRing.quaternion.setFromUnitVectors(v(0,0,1),reach);
      muzzleRing.scale.setScalar(8+muzzle*29);
      muzzleRing.material.opacity=.68*(1-muzzle);
    }
    const heating=smooth(t,54.62,55.9)*(1-smooth(t,57.01,57.8));
    const cool=smooth(t,54.71,56.35)*(1-smooth(t,57.06,58.74));
    strikeFlare.visible=heating>.005;
    if(strikeFlare.visible){
      strikeFlare.position.copy(endpoint).addScaledVector(reach,-9);
      strikeFlare.quaternion.copy(stage.camera.quaternion);
      strikeFlare.scale.setScalar(18+47*heating);
      strikeFlare.material.uniforms.power.value=.93*heating;
    }
    for(const {stripMesh,heat} of splitHeat){
      stripMesh.visible=cool>.01;
      heat.emissiveIntensity=cool*3.4;
    }
    beamImpactLight.position.copy(endpoint).add(v(-25,17,23));
    beamImpactLight.intensity=heating*58000;
    firingLight.intensity=18500*power;
    bowLight.intensity=10600*smooth(t,5.2,6.9)*(1-smooth(t,9.5,12.84));
    for(const {g,factor,spin} of beamCinders){
      const a=t-(55.51+factor*1.93);
      g.visible=a>0 && a<1.33;
      if(!g.visible)continue;
      const drift=reach.clone().multiplyScalar(41+factor*78).add(v(Math.sin(spin)*31,Math.cos(spin)*38,Math.sin(spin+.7)*40));
      const p=fracture.clone().addScaledVector(drift,a);
      g.material.uniforms.gain.value=(1-a/1.33)*.5;
      applyRod(g,p.clone().addScaledVector(drift,-.034),p, .46+factor*.5);
    }
    let best=0;
    for(let i=0;i<axes.length;i++){
      const f=flash(t,axes[i].hit)*(i<5?1:.5);
      if(f>best){
        impactLight.position.copy(coords[i]);
        impactLight.color.set(axes[i].who==='beam'?0x91eaff:axes[i].who==='pulse'?0x62d9ff:0xffae72);
        best=f;
      }
    }
    impactLight.intensity=94000*best;
    for(const a of impulses){
      const dt=t-a.start, u=phase(dt,0,a.speed);
      const active=dt>=0 && dt<a.speed;
      a.g.visible=a.inner.visible=active;
      a.fire.visible=dt>=-.04 && dt<.13;
      const impact=dt-a.speed;
      a.impact.visible=impact>=0 && impact<.13;
      if(!active&&!a.fire.visible&&!a.impact.visible)continue;
      a.turret.base.updateMatrixWorld(true);
      const from=a.turret.mount.localToWorld(v(22,2,4));
      const direction=from.clone().sub(coords[a.target]).normalize();
      const dest=coords[a.target].clone().addScaledVector(direction,axes[a.target].size[0]*.43);
      dest.add(v(0,Math.sin(a.start*11)*11,Math.cos(a.start*19)*9));
      if(active){
        const p=from.clone().lerp(dest,u);
        const travel=dest.clone().sub(from).normalize();
        applyRod(a.g,p.clone().addScaledVector(travel,-5.6),p,2.9);
        applyRod(a.inner,p.clone().addScaledVector(travel,-2.6),p,1.6);
      }
      if(a.fire.visible){
        a.fire.scale.setScalar(22);
        a.fire.position.copy(from);
        a.fire.quaternion.copy(stage.camera.quaternion);
        a.fire.material.uniforms.power.value=1-phase(dt,0,.13);
      }
      if(a.impact.visible){
        a.impact.position.copy(dest);
        a.impact.quaternion.copy(stage.camera.quaternion);
        a.impact.scale.setScalar(19+impact*120);
        a.impact.material.uniforms.power.value=.82*(1-phase(impact,0,.13));
      }
    }
    for(const a of tracer){
      const dt=t-a.start, u=phase(dt,0,a.lapse), active=dt>=0&&dt<a.lapse;
      a.g.visible=active;
      if(a.fire)a.fire.visible=dt>=-.03&&dt<.09;
      if(!active&&!a.fire?.visible)continue;
      a.origin.g.updateMatrixWorld();
      const source=a.origin.g.localToWorld(v(-4,-9,(a.target===7?-1:1)*(27+a.offset*3)));
      const dest=coords[a.target].clone().add(v(Math.cos(a.start*21)*6,Math.sin(a.start*17)*14,Math.sin(a.start*24)*12));
      if(active)applyRod(a.g,source.clone().lerp(dest,Math.max(0,u-.009)),source.clone().lerp(dest,u),1.05+(a.offset%2)*.23);
      if(a.fire?.visible){
        a.fire.position.copy(source); a.fire.quaternion.copy(stage.camera.quaternion);
        a.fire.scale.setScalar(15); a.fire.material.uniforms.power.value=.79*(1-phase(dt,0,.09));
      }
    }
    for(const a of missiles) {
      const u=phase(t,a.start,a.start+a.lapse), active=t>=a.start&&u<1;
      a.body.visible=a.small.visible=active;
      a.trail.forEach(g=>{g.visible=false;});
      if(!active)continue;
      a.source.g.updateMatrixWorld();
      const source=a.source.g.localToWorld(v(-33+a.offset%6*5,0,(a.target===3?1:-1)*(23+a.offset%3*4)));
      const dest=coords[a.target];
      const p=getMissilePosition(a,u,source,dest), n=getMissilePosition(a,Math.max(0,u-.029),source,dest);
      a.body.position.copy(p);
      a.body.quaternion.setFromUnitVectors(up,p.clone().sub(n).normalize());
      let head=p.clone();
      a.trail.forEach((seg,i)=>{
        const f=Math.max(0,u-(i+1)*.029), k=1-i/12;
        seg.visible=f>0&&i*.029<u;
        if(!seg.visible)return;
        const a0=getMissilePosition(a,f,source,dest);
        applyRod(seg,a0,head,.42+k*1.20);
        seg.material.uniforms.gain.value=k*k*.58;
        head=a0;
      });
      a.small.position.copy(p); a.small.quaternion.copy(stage.camera.quaternion);
      a.small.scale.setScalar(12); a.small.material.uniforms.power.value=.92;
    }
  }
  return { coords, update };
})();
