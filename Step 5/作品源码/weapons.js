'use strict';
const Weapons = (() => {
  const {T, Batch, smooth, phase, clamp, mix, rng, color, glint, lamp, vec, lerp3, ray, pointRay} = F;

  function rockBody(size, seed, step=4) {
    const r=rng(seed), edge=Math.ceil(size/step), grid=2*edge+1, fields=new Int8Array(grid**3);
    fields.fill(-1);
    const shift=r()*5, shift2=r()*4, shift3=r()*4;
    const id=(x,y,z)=>x+grid*(y+grid*z);
    for(let z=0;z<grid;z++)for(let y=0;y<grid;y++)for(let x=0;x<grid;x++){
      const X=(x-edge)/edge,Y=(y-edge)/edge,Z=(z-edge)/edge;
      const f=Math.sqrt(X*X+Y*Y*1.32+Z*Z*1.14);
      const swell=.79+.093*Math.sin(7*X+2*Z+shift)*Math.cos(6*Y+shift2)+.057*Math.cos(7*Z-4*Y+shift3)+.044*Math.sin(14*X-8*Y+11*Z);
      if(f>swell || (Y>.17 && Math.abs(X-.20+Z*.39)<.076 && Z<-.12)) continue;
      fields[id(x,y,z)]=X+.35*Y-.22*Z>.045?(Z-.23*Y>.02?1:2):(Y+.49*Z>.17?3:X<-.43&&Z<-.23?4:0);
    }
    const batches=Array.from({length:5},()=>new Batch()), fissures=Array.from({length:5},()=>new Batch()), directions=[
      [[-1,0,0],[0,0,0],[0,0,1],[0,1,1],[0,1,0]],
      [[1,0,0],[1,0,0],[1,1,0],[1,1,1],[1,0,1]],
      [[0,-1,0],[0,0,0],[1,0,0],[1,0,1],[0,0,1]],
      [[0,1,0],[0,1,0],[0,1,1],[1,1,1],[1,1,0]],
      [[0,0,-1],[0,1,0],[1,1,0],[1,0,0],[0,0,0]],
      [[0,0,1],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
    ];
    for(let z=1;z<grid-1;z++)for(let y=1;y<grid-1;y++)for(let x=1;x<grid-1;x++){
      const c=fields[id(x,y,z)];
      if(c<0)continue;
      for(const [n,...corners] of directions){
        const neighbor=fields[id(x+n[0],y+n[1],z+n[2])];
        if(neighbor===c)continue;
        const dark=(Math.sin(x*.63+z*.69)+Math.sin(y*.56-z*.36))*.38;
        const tint=neighbor>=0?(dark>.29?'#78818a':dark<-.28?'rock':'#545b66'):dark>.32?'rockPale':dark<-.4?'rockDark':'rock';
        const [a,b,d,e]=corners.map(([a,b,c])=>[(x-edge+a)*step,(y-edge+b)*step,(z-edge+c)*step]);
        batches[c].face(a,b,d,e,n,tint);
        if(neighbor>=0 && dark>.29 && Math.sin(x*.6-y*.42+z*.39)>.21){
          const warm=[a,b,d,e].map(p=>p.map((v,j)=>v+n[j]*.02));
          fissures[c].face(...warm,n,'hot',true);
        }
      }
    }
    const root=new T.Group(),parts=[];
    const hot=new T.MeshBasicMaterial({ vertexColors:true, transparent:true, opacity:0, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, blending:T.AdditiveBlending });
    batches.forEach((batch,i)=>{
      const part=new T.Group();
      if(!batch.p.length)return;
      const center=new T.Vector3();
      for(let k=0;k<batch.p.length;k+=3)center.add(new T.Vector3(batch.p[k],batch.p[k+1],batch.p[k+2]));
      center.multiplyScalar(3/batch.p.length);
      for(let k=0;k<batch.p.length;k+=3){batch.p[k]-=center.x;batch.p[k+1]-=center.y;batch.p[k+2]-=center.z;}
      const {e}=fissures[i];
      for(let k=0;k<e.length;k+=6){e[k]-=center.x;e[k+1]-=center.y;e[k+2]-=center.z;}
      batch.flush(part); root.add(part);
      fissures[i].flush(part,F.solid,hot);
      const push=vec([[ -14,-5,-5],[17,6,9],[21,-6,-14],[-9,18,9],[-21,-12,-12]][i]);
      parts.push({part,center,push,spin:vec([r()-.5,r()-.5,r()-.5]),id:i});
    });
    return {root,parts,hot};
  }

  function create(parent, fleet) {
    const arena=new T.Group(); parent.add(arena);
    const positions=[
      [[257,46,1070],117,52.02], [[438,97,1290],93,61.49], [[533,-95,1124],80,61.98],
      [[192,-55,1178],39,57.45], [[-64,31,1260],62,Infinity], [[671,32,1452],75,63.2],
      [[415,-4,1020],48,58.68], [[309,-124,975],39,59.88], [[-267,-79,1283],44,Infinity],
      [[834,162,1368],52,Infinity], [[270,190,1419],49,Infinity], [[690,-148,1283],43,Infinity],
      [[97,113,917],24,Infinity], [[318,175,954],27,Infinity], [[-10,-45,1045],27,Infinity],
      [[559,44,1535],67,Infinity], [[698,101,1053],36,Infinity], [[150,-138,1510],43,Infinity],
    ];
    const rocks=positions.map(([xyz,size,hit],i)=>{
      const model=rockBody(size,2309+i*7919,size>=100?5:size>=63?4:3);
      arena.add(model.root); return {...model,xyz,size,hit};
    });
    const origin=[0,51,550], aim=[216,49,1009];
    const beam=[ray('cyan',.28),ray('white',.92),ray('#6d9cff',.17)];
    beam.forEach(m=>arena.add(m));
    const flash=glint(arena,...origin,102,'cyan',0,1.1);
    const impact=glint(arena,...aim,155,'#ff8b58',0,1);
    const mainRoot=lamp(arena,'cyan',0,250,0,55,552);
    const mainHit=lamp(arena,'#ffb96d',0,224,...aim);
    const waveMaterial=new T.MeshBasicMaterial({ color:color('cyan'), transparent:true, opacity:0, side:T.DoubleSide, blending:T.AdditiveBlending,depthWrite:false });
    const wave=new T.Mesh(new T.RingGeometry(.93,1,40),waveMaterial);arena.add(wave);wave.position.set(...origin);
    wave.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),vec(aim).sub(vec(origin)).normalize());
    const fibrils=Array.from({length:16},(_,i)=>{
      const r=ray(i%3===0?'white':'cyan',.71);arena.add(r);return r;
    });

    const rand=rng(80116), pulse=[], near=[], missiles=[];
    function shot(list,start,life,source,target,tint,rad) {
      const core=ray(tint,.92), flare=glint(arena,0,0,0,rad*9,tint,.62);
      arena.add(core);list.push({start,life,source,target,rad,core,flare});
    }
    const pulseMuzzles=[[68,57,112],[74,50,210],[-67,57,112],[-72,59,-8]];
    for(let i=0;i<23;i++){
      const m=pulseMuzzles[i%4], target=[215+rand()*99,6+rand()*95,1011+rand()*63];
      shot(pulse,53.05+i*.213+(i%4===3?.14:0),.84+rand()*.34,m,target,i%3===1?'white':'cyan',3.2);
    }
    for(let i=0;i<66;i++){
      const shooter=i%2===0?5:6, start=55.85+i*.067, targetRock=i%3===0?6:i%3===1?3:7;
      const xyz=positions[targetRock][0];
      const local=new T.Vector3((i%4<2?1:-1)*(39-i%3*2),21+i%3*2,-29+i%3*33);
      const arrival=xyz.map((n,j)=>n+(rand()-.5)*(j===2?35:43));
      shot(near,start,.62+(i%3)*.12,{shooter,local},arrival,'#dcecff',.8);
    }
    const missileBatch=new Batch(),missileTemplate=new T.Group();
    const featuredMissile=4;
    missileBatch.centered(0,0,-1,4,4,14,'steel');
    missileBatch.centered(0,0,7,2,2,3,'edgeShade');
    missileBatch.centered(0,0,-8,2,2,3,'amber',true);
    for(let i of [-1,1])missileBatch.centered(i*2,0,-6,1,1,4,'slate');
    missileBatch.flush(missileTemplate);
    for(let i=0;i<13;i++){
      const model=missileTemplate.clone();arena.add(model);
      const glow=glint(arena,0,0,0,17,'amber',.75);
      const trail=Array.from({length:9},(_,k)=>{const mesh=ray(k<2?'white':'amber',.35); arena.add(mesh);return mesh;});
      const rock=i===featuredMissile?1:i%4===3?5:i%3===1?2:1, xyz=positions[rock][0];
      const impactX=xyz[0]-17+(rand()-.5)*50;
      const impactY=xyz[1]+(rand()-.5)*39;
      const impactZ=xyz[2]-31+(rand()-.5)*36;
      missiles.push({start:57.88+i*.37,life:2.13+(i%4)*.13,model,glow,trail,shooter:16+(i%5),rock,
        source:new T.Vector3((i%2===0?1:-1)*(43-i%4*2),10,-52+(i%4)*33),
        target:i===featuredMissile?[xyz[0]-23,xyz[1]-6,xyz[2]-56]:[impactX,impactY,impactZ],
        arch: (i%2===0?1:-1)*(54+i*8),
      });
    }
    const burstEvents=[
      {t:52.12,xyz:aim,size:110,tint:'#ffa574',life:1.65},
      {t:52.82,xyz:[260,72,1050],size:75,tint:'#ed764f',life:1.1},
      ...pulse.map((s,i)=>({t:s.start+s.life,xyz:s.target,size:32+(i%4)*5,tint:i%4===1?'#ffc291':'#ff8f55',life:.45})),
      ...near.filter((_,i)=>i%3===0).map((s,i)=>({t:s.start+s.life,xyz:s.target,size:15+(i%3)*6,tint:'amber',life:.28})),
      ...missiles.map((s,i)=>({t:s.start+s.life,xyz:s.target,size:47+(i%3)*25,tint:'#ff9761',life:1.14})),
    ];
    const sparks=burstEvents.map(({xyz,size,tint})=>glint(arena,...xyz,size,tint,0,1.19));
    const shardGrid = FleetStage.createVoxelGrid(1);
    const shardMono=new T.MeshStandardMaterial({roughness:.83,metalness:.06});
    const maxDebris=280, cells=Array.from({length:maxDebris},()=>[0,0,0]);
    const splinters=shardGrid.mesh(cells,shardMono);arena.add(splinters);splinters.frustumCulled=false;
    const streaks=new Float32Array(maxDebris*6), streakColor=new Float32Array(maxDebris*6);
    const sg=new T.BufferGeometry();
    sg.setAttribute('position',new T.BufferAttribute(streaks,3).setUsage(T.DynamicDrawUsage));
    sg.setAttribute('color',new T.BufferAttribute(streakColor,3).setUsage(T.DynamicDrawUsage));
    const particles=new T.LineSegments(sg,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.68,blending:T.AdditiveBlending,depthWrite:false}));particles.frustumCulled=false;arena.add(particles);
    const q=new T.Quaternion(), a=new T.Euler(), unity=new T.Vector3(1,1,1), mat=new T.Matrix4();
    const debris=[];
    for(const [i,{t,xyz,size}] of burstEvents.entries()){
      const count=i<2?29:i>=burstEvents.length-13?15:5;
      for(let j=0;j<count;j++){
        debris.push({t,xyz,speed:[(rand()-.46)*(size*.95),(rand()-.5)*(size*.8),(rand()-.62)*size],
          age:2.3+rand()*6.1,axis:[rand()-.5,rand()-.5,rand()-.5],tint:j%2===0?'rockPale':'rockDark'});
      }
    }
    const missilesOrigins=missiles.map(()=>new T.Vector3());
    function missilePath(m,start,p){
      const ep=.2*p+.8*p*p, f=Math.sin(Math.PI*p);
      const xyz=lerp3(start,m.target,ep);
      return [xyz[0]+f*.51*m.arch,xyz[1]+f*m.arch,xyz[2]+f*48];
    }
    function focusPoint(t){
      const m=missiles[featuredMissile];
      const from=missilesOrigins[featuredMissile].copy(m.source).applyMatrix4(fleet[m.shooter].g.matrixWorld).toArray();
      return missilePath(m,from,clamp((t-m.start)/m.life+.05,0,1));
    }

    function update(t){
      const aft=255*Math.pow(Math.max(0,t-71),1.62);
      arena.position.z=-aft;
      for(const [i,r] of rocks.entries()){
        const previous=(t-48)*.79;
        r.root.position.set(r.xyz[0]+Math.sin(previous*.11+i)*5,r.xyz[1]+Math.cos(previous*.12+i)*6,r.xyz[2]+previous*.55);
        r.root.rotation.set(t*.018+i*.27,t*.017+i*.53,t*.014+i*.53);
        const age=Math.max(0,t-r.hit);
        r.hot.opacity=.85*smooth(age,.03,.48)*(1-smooth(age,1.48,4.45));
        for(const f of r.parts){
          const age=Math.max(0,t-r.hit-(f.id%3)*.1);
          const travel=Math.sqrt(age)*3+age*2.2;
          f.part.position.copy(f.center).addScaledVector(f.push,travel*.42);
          f.part.rotation.set(f.spin.x*age*.7,f.spin.y*age*.7,f.spin.z*age*.59);
        }
      }
      const warming=smooth(t,49,51.22)*(1-smooth(t,51.22,51.38));
      const burst=smooth(t,51.24,51.54)*(1-smooth(t,53.72,55.6));
      const ember=smooth(t,51.3,51.55)*(1-smooth(t,62.15,64.23));
      const secondary=smooth(t,53.0,54.45);
      const rocketFocus=smooth(t,58.4,59.4)*(1-smooth(t,61.5,63.8));
      const fire=(burst*.8+ember*.23)*(1-secondary*.56-rocketFocus*.14);
      flash.material.opacity=warming*.8+fire*.82;
      flash.scale.setScalar(51+warming*65+fire*30);
      impact.material.opacity=burst*.37+ember*.08;
      impact.scale.setScalar(89+fire*60);
      mainRoot.intensity=warming*26000+fire*16500;mainHit.intensity=fire*34500;
      beam.forEach((m,i)=>{
        if(fire<=.006){m.visible=false;return;}
        const width=[12,3.3,23][i]*(.27+fire*.89)*(1+.045*Math.sin(t*23+i));
        pointRay(m,lerp3(origin,aim,smooth(t,63.5,64.18)*.72),lerp3(origin,aim,smooth(t,51.24,51.46)),width);
        m.material.opacity=[.19,.87,.076][i]*clamp(fire*3.5,0,1);
      });
      const beat=phase(t,51.24,52.2);
      wave.visible=beat>0&&beat<1; wave.scale.setScalar(12+beat*82);wave.material.opacity=(1-beat)*.51;
      for(let i=0;i<fibrils.length;i++){
        const m=fibrils[i], p=((t*(.9+i%3*.13)+i/16)%1);
        if(fire<.072){m.visible=false;continue;}
        m.material.opacity=.63*(1-secondary*.67);
        const from=lerp3(origin,aim,p),to=lerp3(origin,aim,Math.min(1,p+.04+i%4*.025));
        const a=t*6+i*2.4;
        from[0]+=Math.sin(a)*(6+i%8);from[1]+=Math.cos(a)*(6+i%8);
        to[0]+=Math.sin(a+.52)*(7+i%8);to[1]+=Math.cos(a+.52)*(7+i%8);
        pointRay(m,from,to,.37+i%3*.19);
      }
      for(const q of [...pulse,...near]){
        const p=(t-q.start)/q.life;
        q.core.visible=false;q.flare.visible=false;
        if(p<0||p>1.025)continue;
        const from=Array.isArray(q.source)?q.source:q.source.local.clone().applyMatrix4(fleet[q.source.shooter].g.matrixWorld).toArray();
        const head=lerp3(from,q.target,clamp(p,0,1)), tail=lerp3(from,q.target,clamp(p-(q.rad>1?.12:.052),0,1));
        pointRay(q.core,tail,head,q.rad*(1+.34*(1-smooth(p,.04,.33))));
        q.flare.visible=true;
        q.flare.position.fromArray(p<.07?from:head);
        const pulseShot=q.rad>1;
        const prominence=pulseShot?1-smooth(t,55.25,57.6)*.62:1-rocketFocus*.65;
        q.core.material.opacity=(pulseShot?.84:.91)*prominence;
        q.flare.material.opacity=(p<.07?.84:.33)*prominence;
      }
      for(const [i,m] of missiles.entries()){
        const p=(t-m.start)/m.life;
        const active=p>=0&&p<1;
        m.model.visible=active;m.glow.visible=active;
        m.trail.forEach(o=>o.visible=false);
        if(p<0||p>1.41)continue;
        const start=missilesOrigins[i].copy(m.source).applyMatrix4(fleet[m.shooter].g.matrixWorld).toArray();
        if(active) {
          const head=missilePath(m,start,p), next=missilePath(m,start,p+.016);
          m.model.position.fromArray(head);m.model.lookAt(...next);
          m.glow.position.fromArray(missilePath(m,start,Math.max(0,p-.02)));
        }
        for(let k=0;k<m.trail.length;k++){
          const end=p-k*.046, begin=end-.049;
          if(end<=0||begin>=1)continue;
          const f=missilePath(m,start,clamp(begin,0,1)), s=missilePath(m,start,clamp(end,0,1));
          pointRay(m.trail[k],f,s,1.8+(k*.2));
          const selected=i===featuredMissile?1.1:.7-rocketFocus*.17;
          m.trail[k].material.opacity=(.74-k*.068)*selected*(1-smooth(p,1,1.42));
        }
      }
      burstEvents.forEach((e,i)=>{
        const p=(t-e.t)/e.life, s=sparks[i];
        s.visible=p>=0&&p<=1;
        if(s.visible) {
          const size=e.size*(.31+Math.sqrt(p)*.96);
          s.scale.set(size*1.13,size,1);
          s.material.opacity=Math.pow(1-p,3)*.72;
        }
      });
      let n=0;
      if(t>=52)for(const d of debris){
        const p=t-d.t;
        if(p<0||p>d.age||n>=maxDebris)continue;
        const travel=p*(1+.16*(1-smooth(p,0,1)));
        const pos=lerp3(d.xyz,d.xyz.map((c,j)=>c+d.speed[j]),travel);
        a.set(d.axis[0]*p*5,d.axis[1]*p*5,d.axis[2]*p*5);q.setFromEuler(a);mat.compose(vec(pos),q,unity);
        splinters.setMatrixAt(n,mat);splinters.setColorAt(n,color(d.tint));
        const shine=Math.pow(1-phase(p,0,1.85),2)*.82;
        const trail=pos.map((v,i)=>v-d.speed[i]*.1);
        streaks.set([...pos,...trail],n*6);
        streakColor.set([shine,shine*.65,shine*.32,0,0,0],n*6);
        n++;
      }
      splinters.count=n;splinters.instanceMatrix.needsUpdate=true;if(splinters.instanceColor)splinters.instanceColor.needsUpdate=true;
      sg.setDrawRange(0,n*2);sg.attributes.position.needsUpdate=true;sg.attributes.color.needsUpdate=true;
    }
    return {update,focusPoint};
  }
  return {create};
})();

