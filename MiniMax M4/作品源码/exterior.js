/* global THREE */
'use strict';

function stellarBackground(exposure=1) {
  const vertexShader=`varying vec3 vDirection;
  void main(){vDirection=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
  const fragmentShader=`
  uniform float uExposure;
  varying vec3 vDirection;
  float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.13,.17)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float noise(vec3 p){vec3 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float v=0.;float a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.11+vec3(2.4,-.2,1.6);a*=.48;}return v;}
  void main(){
    vec3 d=normalize(vDirection);
    float band=exp(-pow((dot(d,normalize(vec3(.46,.94,-.21)))+.09)*3.9,2.));
    vec3 warp=vec3(fbm(d*2.7),fbm(d*3.4+1.6),fbm(d*3.9-2.4));
    float n=fbm(d*8.5+warp*3.1);
    float strands=fbm(d*18.+warp*13.);
    float dusk=smoothstep(.31,.75,n)*(.38+.68*band);
    vec3 base=vec3(.017,.024,.046)+dusk*mix(vec3(.074,.113,.192),vec3(.177,.102,.147),smoothstep(.36,.64,warp.x));
    base+=vec3(.085,.110,.162)*band*smoothstep(.49,.78,strands)*smoothstep(.33,.57,n);
    base+=vec3(.070,.078,.102)*pow(max(0.,dot(d,normalize(vec3(-.82,.20,-.21)))),8.);
    vec3 cell=floor(d*385.);vec3 f=fract(d*385.)-.5;float r=hash(cell+2.);
    float spark=smoothstep(.41,.07,length(f))*step(.955-.012*band,r)*(.27+.73*pow(r,18.));
    base+=spark*mix(vec3(.85,.94,1),vec3(1,.77,.63),hash(cell+11.));
    gl_FragColor=vec4(base*uExposure,1.);
  }`;
  const material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{uExposure:{value:exposure}},vertexShader,fragmentShader});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(7600,32,18),material);
  sky.frustumCulled=false; sky.renderOrder=-100;
  sky.onBeforeRender=(_renderer,_scene,camera)=>{sky.position.copy(camera.position);sky.updateMatrixWorld();};
  return sky;
}

// All animated luminous paths for one scene are batched into camera-facing ribbons.
class Ribbons {
  constructor(scene,capacity) {
    this.capacity=capacity; this.count=0; const verts=capacity*6;
    this.geometry=new THREE.BufferGeometry();
    for(const [name,size] of [['position',3],['pathUv',2],['pathColor',3],['pathStyle',2]]) {
      this.geometry.setAttribute(name,new THREE.BufferAttribute(new Float32Array(size*verts),size).setUsage(THREE.DynamicDrawUsage));
    }
    this.positions=this.geometry.attributes.position.array;
    this.uv=this.geometry.attributes.pathUv.array;
    this.color=this.geometry.attributes.pathColor.array;
    this.style=this.geometry.attributes.pathStyle.array;
    this.tmp=[V(),V(),V()];
    const material=new THREE.ShaderMaterial({
      side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
      uniforms:{uTime:{value:0}},
      vertexShader:`attribute vec2 pathUv; attribute vec3 pathColor; attribute vec2 pathStyle;
      varying vec2 vUv;varying vec3 vColor;varying vec2 vStyle;
      void main(){vUv=pathUv;vColor=pathColor;vStyle=pathStyle;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float uTime;varying vec2 vUv;varying vec3 vColor;varying vec2 vStyle;
      void main(){
        float u=vUv.x;float x=abs(vUv.y*2.-1.);float width=mix(1.,.15,u*u);
        float halo=exp(-12.*x*x); float core=exp(-48.*x*x);
        float fade=smoothstep(1.,.87,u)*smoothstep(-.05,.05,u);
        if(vStyle.y<.5){
          float turbulence=.84+.16*sin(u*53.-uTime*48.9788+vUv.y*4.);
          halo=exp(-8.*x*x/width);core=exp(-19.*x*x/width);
          fade=pow(1.-u,2.)*turbulence;
        } else if(vStyle.y<1.5) {
          fade=.93+.07*sin(u*124.-uTime*53.);halo=exp(-8.*x*x);core=exp(-102.*x*x);
        } else if(vStyle.y<2.5){ fade=(1.-u)*smoothstep(1.,.94,x);}
        gl_FragColor=vec4(mix(vColor,vec3(1.,.96,.88),core*.52),
          vStyle.x*(halo*.51+core*.49)*fade);
      }`,
    });
    this.mesh=new THREE.Mesh(this.geometry,material);this.mesh.frustumCulled=false;this.mesh.renderOrder=23;
    scene.add(this.mesh);
  }
  start(t,camera) {this.count=0;this.camera=camera;this.mesh.material.uniforms.uTime.value=t;}
  line(a,b,width,color,alpha,mode=3) {
    if(this.count===this.capacity||alpha<.007||width<=0) return;
    const [dir,side,eye]=this.tmp;
    dir.subVectors(b,a); if(dir.lengthSq()<.001) return;
    eye.subVectors(this.camera.position,a);
    side.crossVectors(dir,eye).normalize().multiplyScalar(width*.5);
    const c=typeof color==='number'?C(color):color;
    for(let j=0;j<6;j++) {
      const n=this.count*6+j, end=j===1||j===4||j===5, positive=j===2||j===3||j===5, v=end?b:a, sign=positive?1:-1;
      this.positions[n*3]=v.x+side.x*sign;this.positions[n*3+1]=v.y+side.y*sign;this.positions[n*3+2]=v.z+side.z*sign;
      this.uv[n*2]=end?1:0;this.uv[n*2+1]=positive?1:0;
      this.color[n*3]=c.r;this.color[n*3+1]=c.g;this.color[n*3+2]=c.b;
      this.style[n*2]=alpha;this.style[n*2+1]=mode;
    }
    this.count++;
  }
  commit() {
    this.geometry.setDrawRange(0,this.count*6);
    for(const attr of Object.values(this.geometry.attributes)) attr.needsUpdate=true;
  }
}

const jetBlue=C(0x73dbff), steamBlue=C(0xa2d7fb);
const OPENING_EYE=[570,-152,650], OPENING_TARGET=[43,-4,54];

function fleet(scene) {
  const flag=flagship(), heavy=escort(false), light=escort(true), shuttle=skiff();
  const ships=[];
  function add(type, xyz, spotlight=false) {
    const mesh=(type==='capital'?flag:type==='heavy'?heavy:light).clone();
    scene.add(mesh);
    const obj={mesh,type,base:V(...xyz),spotlight,index:ships.length};
    ships.push(obj);return obj;
  }
  const capital=add('capital',[0,0,0],true);
  const nearPositions=[[367,-142,115],[351,39,-291],[267,-110,-494],[277,122,-660]];
  const farPositions=[[-288,-24,463],[-428,125,257],[-517,-105,83],[-421,164,-210],[-560,-81,-397],[-674,56,-515]];
  const near=nearPositions.map(p=>add('heavy',p,true));
  const far=farPositions.map(p=>add('light',p,true));
  const ranks = [
    // Staggered lengths and elevations keep the escort lattice volumetric.
    [650,-233,-560],[525,181,-810],[742,-135,-1090],[380,111,-1140],
    [-295,-192,-755],[-533,125,-762],[-702,-95,-1050],[-450,233,-947],
    [280,-290,-1170],[600,70,-1300],[323,252,-1400],[102,-87,-1350],
    [-310,-201,-1220],[-550,118,-1360],[-754,-48,-1470],[-452,281,-1605],
    [110,-310,-1590],[691,-81,-1700],[298,152,-1880],[-250,54,-1740],
    [-609,-255,-1830],[-111,310,-1850],[503,270,-1970],[-390,-48,-2050],
    [-373,246,602],[-505,30,872],[354,145,643],[523,-191,788],
  ];
  ranks.forEach((pos,i)=>add(i<8||i>23?'light':i%3?'heavy':'light',pos));

  const skiffs=Array.from({length:8},(_,i)=>{
    const m=shuttle.clone();scene.add(m);return m;
  });
  const navRibbons=new Ribbons(scene,440);
  const flashFills=[];
  const nozzleSets={
    capital:[[-122,4,-532,94],[122,4,-532,94],[-71,-42,-502,54],[71,-42,-502,54],[-41,32,-516,47],[41,32,-516,47]],
    heavy:[[-43,-1,-108,31],[43,-1,-108,31],[-15,-7,-113,22],[15,-7,-113,22]],
    light:[[-42,-1,-108,32],[42,-1,-108,32]],
  };
  for(const [x,y,z,w] of nozzleSets.capital) {
    const sprite=glowAt(scene,0x55c9ff,[x,y,z],w*1.9,w*1.23,.50);
    flashFills.push({sprite,x,y,z,w});
  }
  const boostLight=lamp(scene,0x63bfff,2500,365,0,4,-537);
  const rnd=random(1731);
  const dust = Array.from({length:265},()=>[lerp(-1300,1300,rnd()),lerp(-770,770,rnd()),lerp(-2000,2000,rnd()),rnd()]);
  let surge=0;

  function update(t) {
    surge=ease(t,66.7,70.3)*(1-ease(t,73,77.8));
    const spread=ease(t,39,48)*(1-ease(t,64,77));
    const loop=TAU*t/78;
    for (const ship of ships) {
      const {mesh,base,index,type}=ship;
      const capital=type==='capital';
      const bob=capital?0:Math.sin(loop*(index%3+1)+index)*5-Math.sin(index)*5;
      const sway=capital?0:Math.sin(loop+index*.78)*4-Math.sin(index*.78)*4;
      const lag=ease(t,66.7+(index%7)*.19,71+(index%7)*.10)*(1-ease(t,73,78));
      mesh.position.set(base.x+sway+Math.sign(base.x)*spread*(capital?0:74+index%5*7),base.y+bob,base.z+lag*(capital?23:18+index%5*9));
      mesh.rotation.set(0,capital?0:.017*Math.sin(loop+index)-.017*Math.sin(index),capital?0:.014*Math.sin(loop+index)*spread);
      mesh.updateMatrixWorld();
    }
    flashFills.forEach(({sprite,x,y,z,w})=>{
      sprite.position.set(x,y,z-6+capital.mesh.position.z);
      sprite.scale.set(w*(2+surge*.7),w*(1.35+surge*.75),1);
      sprite.material.opacity=.43+surge*.4+.09*Math.sin(loop*137+y);
    });
    boostLight.position.z=capital.mesh.position.z-537;
    boostLight.intensity=1600+surge*4500;

    const initial=norm(t,0,12), ending=norm(t,72,78);
    for (const [i,m] of skiffs.entries()) {
      const row=i<4?1:-1, k=i%4, kDelay=k*.38;
      const run=ease(initial,0,.67), disperse=ease(initial,.66,1);
      const settle=ease(ending,0,1), regroup=ease(ending,.14,1);
      if(t<12) {
        m.visible=true;
        m.position.set(row*(96+k*8)+run*(row*68)+disperse*(row*95),-73-k*9-(row<0?15:0)+disperse*(103-k*4),563-k*31+run*(188+kDelay*22)+(row<0?13:0));
        m.rotation.set(-.15*disperse,row*(.13+disperse*.49)*(1-run*.68),row*.07);
      } else if(t>=69.7) {
        m.visible=true;
        m.position.set(row*lerp(162,96+k*8,regroup),lerp(-91,-73-k*9-(row<0?15:0),settle),lerp(682-k*42,563-k*31+(row<0?13:0),settle));
        m.rotation.set(0,row*lerp(.38,.13,regroup),row*.07);
      } else if(t>=42&&t<45.3) {
        const u=norm(t,42,45.3);
        m.visible=true;m.position.set(row*(114+k*9+u*493),lerp(29,93,u)-k*13,160+k*41+u*325);m.rotation.set(0,row*.95,0);
      } else m.visible=false;
      if(m.visible)m.updateMatrixWorld();
    }
  }

  function draw(t,camera) {
    navRibbons.start(t,camera);
    const start=V(),end=V(),core=V(),center=V();
    for(const {mesh,type,index} of ships) {
      for(const [x,y,z,w] of nozzleSets[type]) {
        start.set(x,y,z).applyMatrix4(mesh.matrixWorld);
        const len=w*(3.10+surge*3.7+.32*Math.sin(t*TAU/78*87+index*.5+x));
        end.set(x,y,z-len).applyMatrix4(mesh.matrixWorld);
        navRibbons.line(start,end,w*(.86+surge*.22),jetBlue,.87+surge*.22,0);
        core.set(x,y,z-len*.47).applyMatrix4(mesh.matrixWorld);
        navRibbons.line(start,core,w*.50,steamBlue,.76+surge*.22,0);
      }
    }
    for(const m of skiffs) if(m.visible) {
      for(const x of [-3,3]) {
        start.set(x,0,-12).applyMatrix4(m.matrixWorld);end.set(x,0,-35-surge*13).applyMatrix4(m.matrixWorld);
        navRibbons.line(start,end,3.7,jetBlue,.88,0);
      }
    }
    // Dust offsets are periodic at 78 s; no simulated state is carried across export calls.
    const passing=(t/78)*4000;
    for(const [x,y,z,s] of dust) {
      center.set(x,y,((z+2000-passing)%4000+4000)%4000-2000);
      const dist=camera.position.distanceTo(center);
      if(dist<35||dist>1600)continue;
      const len=1.7+s*3.7+surge*(15+s*112);
      end.copy(center);end.z-=len;
      start.copy(center);start.y+=.13;
      navRibbons.line(start,end,.7+s*1.25+surge*.75,steamBlue,(.15+s*.34+surge*.18)*(1-dist/1720),3);
    }
    navRibbons.commit();
  }
  return {ships,capital,near,far,skiffs,update,draw};
}

function shieldField(scene, fleet) {
  const sphere=new THREE.SphereGeometry(1,40,28);
  const delays=Float32Array.from(fleet.ships.map(({base,index})=> index===0?0:.37+Math.max(0,510-base.z)*.00054+(index%5)*.12));
  sphere.setAttribute('aDelay',new THREE.InstancedBufferAttribute(delays,1));
  sphere.setAttribute('aCapital',new THREE.InstancedBufferAttribute(Float32Array.from(fleet.ships.map(s=>s.type==='capital'?1:0)),1));
  const material=new THREE.ShaderMaterial({
    uniforms:{uTime:{value:0}},side:THREE.FrontSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,
    vertexShader:`uniform float uTime;attribute float aDelay;attribute float aCapital;varying vec3 vSphere;varying vec3 vNormal;varying vec3 vView;varying float vAge;varying float vCapital;
      void main(){vSphere=position;vAge=uTime-aDelay;vCapital=aCapital;
        vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
        vec3 a=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vNormal=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*(position/(a*a)));vView=-p.xyz;
        gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform float uTime;varying vec3 vSphere;varying vec3 vNormal;varying vec3 vView;varying float vAge;varying float vCapital;
      void main(){
        if(vAge<0. || uTime>10.)discard;
        vec3 p=normalize(vSphere);float angle=atan(p.x,p.y);
        float longi=(angle/6.283185+.5)*26.;float axial=(p.z+1.)*17.;
        float g1=abs(fract(longi)-.5);float g2=abs(fract(axial+step(.5,fract(longi))*.5)-.5);
        // Short broken plates read as an enclosing shield, rather than a closed light ring.
        float grid=max(smoothstep(.431,.495,g1)*step(g2,.34),smoothstep(.428,.495,g2)*step(g1,.29)*.88);
        float rim=pow(1.-clamp(dot(normalize(vNormal),normalize(vView)),0.,1.),3.5);
        float reveal=mix(1.08,-1.25,smoothstep(0.,1.25,vAge));
        float front=exp(-20.*abs(p.z-reveal));
        float form=smoothstep(reveal-.10,reveal+.05,p.z);
        float ripple=pow(.5+.5*sin(p.z*20.+angle*3.-uTime*6.),11.);
        float exitFade=1.-smoothstep(8.3,10.,uTime);
        float a=(grid*(.21+.08*rim+.18*front+.11*ripple)+.023*(1.-rim)+front*.068)*form*exitFade;
        vec3 tint=mix(vec3(.40,.46,.59),vec3(1.,.49,.21),vCapital);
        gl_FragColor=vec4(mix(tint,vec3(1,.82,.58),front*.31+ripple*.13),a);
      }`,
  });
  const inst=new THREE.InstancedMesh(sphere,material,fleet.ships.length);
  inst.frustumCulled=false;inst.renderOrder=45;scene.add(inst);
  const ringGeometry=new THREE.TorusGeometry(1,.012,8,96);
  const ringMaterial=new THREE.MeshBasicMaterial({color:0xffbd49,transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,toneMapped:false});
  const pulse=new THREE.Mesh(ringGeometry,ringMaterial);pulse.renderOrder=46;scene.add(pulse);
  const aura=new THREE.Mesh(new THREE.TorusGeometry(1,.038,8,96),ringMaterial.clone());
  pulse.add(aura);
  const dummy=new THREE.Object3D();
  return t=>{
    const k=norm(t,62.97,64.89);
    pulse.visible=t>=62.97&&t<64.89;
    if(pulse.visible) {
      pulse.position.set(0,3,lerp(168,364,k)+fleet.capital.mesh.position.z);
      pulse.scale.set(lerp(111,442,k),lerp(74,311,k),lerp(111,442,k));
      const alpha=ease(k,0,.14)*(1-ease(k,.45,1));
      ringMaterial.opacity=.81*alpha;aura.material.opacity=.14*alpha;
    }
    inst.visible=t>=60.5&&t<70.5;if(!inst.visible)return;
    material.uniforms.uTime.value=t-60.5;
    for(const {mesh,type,index} of fleet.ships) {
      const scale=.88+.12*ease(t-60.5,delays[index],delays[index]+1.1);
      dummy.position.copy(mesh.position);
      dummy.position.z+=type==='capital'?0:-8;
      dummy.rotation.copy(mesh.rotation);
      if(type==='capital') dummy.scale.set(204*scale,124*scale,647*scale);
      else dummy.scale.set(66*scale,43*scale,126*scale);
      dummy.updateMatrix();inst.setMatrixAt(index,dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate=true;
  };
}
