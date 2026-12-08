'use strict';
const Fleet = (() => {
  const {T, Batch, mix, clamp, smooth, rng, color, glint, lights}=F;
  const tau=Math.PI*2;

  function sky(parent) {
    const material = new T.ShaderMaterial({
      side:T.BackSide, depthWrite:false,
      vertexShader:`
        varying vec3 world;
        void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
        varying vec3 world;
        float hash(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
        float noise(vec3 p){
          vec3 t=fract(p); t=t*t*(3.-2.*t);
          vec3 i=floor(p);
          return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),t.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),t.x),t.y),
                     mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),t.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),t.x),t.y),t.z);
        }
        float cloud(vec3 p){
          return .49*noise(p)+.25*noise(p*2.13)+.14*noise(p*4.37)+.073*noise(p*9.1)+.047*noise(p*17.7);
        }
        void main(){
          vec3 p=normalize(world);
          vec3 axis=normalize(vec3(-.31,.9,.48));
          float fold=dot(p,axis)+.14*sin(p.z*3.7-p.x*2.1);
          float shaped=exp(-6.2*fold*fold)*(.58+.42*sin(p.z*2.+p.x*.9));
          float n=cloud(vec3(8.,12.,9.)*p+vec3(8.1,2.3,-3.2));
          float bright=smoothstep(.22,.78,n)*shaped;
          float cut=smoothstep(.07,.28,abs(fold+.05+noise(p*17.)*.15));
          vec3 bg=vec3(.011,.022,.048)+vec3(.05,.07,.15)*bright+vec3(.067,.028,.098)*bright*cut;
          bg+=vec3(.11,.13,.19)*pow(max(0.,dot(p,normalize(vec3(-.48,.54,.42)))),70.);
          float star=length(p-normalize(vec3(-.48,.54,.42)));
          bg+=vec3(.68,.86,1.)*(exp(-star*20.)*.31+exp(-star*115.)*.76+1.-smoothstep(.004,.007,star));
          gl_FragColor=vec4(bg,1.);
        }
      `,
    });
    const mesh=new T.Mesh(new T.SphereGeometry(7500,32,20),material);
    mesh.renderOrder=-20; mesh.frustumCulled=false; parent.add(mesh);
    const random=rng(4093), xyz=[], rgb=[], sizes=[];
    for(let i=0;i<2800;i++){
      const y=random()*2-1, a=random()*tau, w=Math.sqrt(1-y*y);
      xyz.push(7000*w*Math.cos(a),7000*y,7000*w*Math.sin(a));
      const b=.28+Math.pow(random(),4)*.65;
      rgb.push(b*.76,b*.85,b); sizes.push(.7+Math.pow(random(),7)*2.05);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('shade',new T.Float32BufferAttribute(rgb,3));
    g.setAttribute('size',new T.Float32BufferAttribute(sizes,1));
    const stars=new T.Points(g,new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`attribute vec3 shade;attribute float size; varying vec3 c;void main(){c=shade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size;}`,
      fragmentShader:`varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,max(0.,1.-r));}`,
    }));
    stars.renderOrder=-19; stars.frustumCulled=false;
    const group=new T.Group();group.add(mesh,stars); parent.add(group);
    return group;
  }

  function sidePlate(b,side, knots,y0,y1,tint,step) {
    b.plate(knots.map(([z,x,w])=>[z,x*side,w]),y0,y1,tint,step);
  }

  function nozzle(b,x,y,z,w,h) {
    b.centered(x,y,z+9,w+12,h+12,28,'deep');
    b.centered(x,y,z-7,w+4,h+4,8,'steel');
    b.centered(x,y,z-11,w,h,3,'dark');
    b.centered(x,y,z-13,w-6,h-6,2,'shellShade');
    b.centered(x,y,z-15,w-10,h-10,2,'cyan',true);
    for(let k=-1;k<=1;k++) b.centered(x+k*Math.round(w/4),y,z-17,2,h-10,2,'white',true);
  }
  function engine(parent,x,y,z,size,length) {
    const material=new T.ShaderMaterial({
      uniforms:{time:{value:0}, Power:{value:1}},
      vertexShader:`
        varying vec2 v; varying vec3 N; varying vec3 V;
        void main(){v=uv;vec4 w=modelViewMatrix*vec4(position,1.); N=normalize(normalMatrix*normal); V=-w.xyz; gl_Position=projectionMatrix*w; }
      `,
      fragmentShader:`
        uniform float time,Power; varying vec2 v; varying vec3 N,V;
        void main(){
          float t=1.-v.y;float shape=pow(1.-t,2.3);
          float line=.63+.19*sin(v.x*75.+t*17.-time*16.)+.17*sin(v.x*37.-t*40.+time*18.);
          float edge=pow(abs(dot(normalize(N),normalize(V))),.46);
          float core=pow(1.-t,8.);
          vec3 blue=mix(vec3(.045,.34,1.),vec3(.80,1.,1.),core);
          gl_FragColor=vec4(blue,clamp(shape*line*edge*Power,0.,1.));
        }
      `,
      transparent:true, blending:T.AdditiveBlending, depthWrite:false, side:T.DoubleSide,
    });
    const geometry=new T.CylinderGeometry(size, .15, 1, 18, 1, true);
    geometry.rotateX(Math.PI/2); geometry.translate(0,0,-.5);
    // At positive local Z lies the wide root and the back of the shell.
    const plume=new T.Mesh(geometry,material); plume.position.set(x,y,z); parent.add(plume);
    const flash=glint(parent,x,y,z-2,size*5,'cyan',.9,1.15);
    return (t,power,seed=0)=>{
      plume.scale.set(1+power*.15,1+power*.15,length*(.92+power*1.6+.065*Math.sin(t*7+seed)));
      material.uniforms.time.value=t+seed;
      material.uniforms.Power.value=1.2+power;
      flash.material.opacity=.63+power*.26;
    };
  }

  function buildFlag() {
    const g=new T.Group(), h=new Batch(), d=new Batch(), details=new T.Group();
    h.plate([[-522,0,194],[-473,0,206],[-406,0,183],[-339,0,174],[-263,0,153],[-90,0,168],[98,0,171],[255,0,157],[360,0,89]],-23,24,'deep',6);
    h.plate([[-491,0,153],[-395,0,188],[-275,0,164],[-178,0,164],[-92,0,195],[113,0,188],[184,0,145],[310,0,100],[426,0,54]],24,37,'slate',7);
    h.plate([[-503,0,102],[-382,0,105],[-320,-4,78],[-272,0,75],[-194,0,109],[-125,0,72],[-41,0,87],[63,0,95],[239,0,77],[331,0,52]],37,53,'shellShade',6);
    h.plate([[-414,0,73],[-367,0,84],[-240,0,59],[-178,0,47],[-140,0,80],[-42,0,56],[26,0,28]],53,70,'shell',6);
    h.plate([[-371,0,47],[-303,0,51],[-255,0,34],[-211,0,19]],70,82,'edgeShade',6);
    h.plate([[-510,0,98],[-440,0,122],[-324,0,119],[-267,0,113],[-129,0,119],[-71,0,135],[98,0,124],[228,0,103],[293,0,59]],-40,-23,'slate',7);
    h.plate([[-443,0,56],[-310,0,64],[-280,0,90],[-173,0,54],[-151,0,62],[99,0,60],[185,0,73],[252,0,42]],-58,-40,'shellShade',7);
    // Four broad bands. The bridge between them lives in the dark well,
    // below their top surfaces, rather than hiding each separation.
    const sections=[
      [[-524,66,101],[-482,76,108],[-389,79,99],[-356,93,57]],
      [[-346,82,92],[-307,84,92],[-233,82,84],[-198,91,60]],
      [[-184,64,106],[-130,73,113],[11,76,106],[37,89,70]],
      [[55,62,108],[126,69,107],[205,73,89],[245,78,49]],
    ];
    for(let side of [-1,1]){
      for(let i=0;i<sections.length;i++){
        const knots=sections[i];
        sidePlate(h,side,knots,18+i%2*3,29+i%2*3,'slate',7);
        sidePlate(h,side,knots.map(([z,x,w])=>[z+4,x-3,w-7]),29+i%2*3,39+i%2*3,'shell',5);
        sidePlate(h,side,knots.map(([z,x,w])=>[z+13,x-10,w-26]),39+i%2*3,44+i%2*3,'shellShade',6);
        const tail=knots[0][0], hd=knots.at(-1)[0];
        for(let z=tail+19;z<hd-8;z+=24){
          h.centered(side*(i===3?99:107),26,z,7,8,14,'edgeShade');
          h.centered(side*(i===3?106:113),24,z-2,5,4,5,'white',true);
          if(z%3===1)h.centered(side*70,45,z,13,2,11,'deep');
          for(let led=0;led<5;led++)d.centered(side*(i===3?88:100),40+i%2*3,z+led*3,3,1,1,led===0?'cyan':'steel',led===0);
        }
        if(!(side===1&&i===1)) {
          sidePlate(h,side,knots.map(([z,x,w])=>[z+3,x+2,w-10]),-20,6,'shellShade',6);
          sidePlate(h,side,knots.map(([z,x,w])=>[z+12,x-6,w-25]),-33,-20,'shell',7);
        } else {
          sidePlate(h,side,knots.map(([z,x,w])=>[z+6,x,w-6]),-30,-18,'shell',6);
        }
        for(let z=tail+23;z<hd-15;z+=32){
          h.centered(62*side,-36,z,66-i*4,13,14,'deep');
          h.centered((83-i*3)*side,-42,z,36,8,6,'edgeShade');
          if(i!==1 || side<0)h.centered((112-i*3)*side,-7,z,10,11,18,'deep');
        }
      }
      // Flanking bow forks remain visibly separated from the central one.
      sidePlate(h,side,[[168,72,80],[221,83,76],[281,96,57],[350,101,50],[408,106,43],[476,105,28],[521,100,8]],-20,9,'shellShade',5);
      sidePlate(h,side,[[187,72,71],[220,83,70],[285,95,55],[350,101,47],[405,105,38],[472,104,25],[519,100,8]],9,22,'shell',5);
      sidePlate(h,side,[[228,85,54],[293,96,44],[367,101,38],[417,104,28],[469,104,17],[504,100,6]],22,27,'shellShade',5);
      sidePlate(h,side,[[254,108,8],[311,117,9],[368,119,8],[417,117,7],[479,112,4],[512,101,3]],23,25,'steel',4);
      sidePlate(h,side,[[218,79,56],[290,93,48],[349,101,35],[401,103,24],[462,103,13]],-29,-20,'slate',5);
      for(let z=281;z<=448;z+=32) {
        const x=Math.round(mix(95,104,(z-281)/167));
        h.centered(side*x,28,z,9,2,15,'deep');
        h.centered(side*(x+2),29,z,3,2,5,'cyan',true);
      }
      for (const [z,w] of [[-351,99],[-193,102],[46,108]]) {
        h.centered(side*56,16,z,w,13,7,'dark');
        h.centered(side*93,17,z,28,8,9,'edgeShade');
      }
      // Flagship pulse emplacements are placed on the upper flanking plates.
      for(const [x,y,z] of [[72,53,-150],[71,52,-42],[67,51,78],[74,45,177]]) {
        h.centered(side*x,y-10,z,34,8,31,'deep');
        h.centered(side*x,y-3,z,26,8,23,'shellShade');
        h.centered(side*x,y+3,z,19,6,21,'shell');
        for(let k of [-1,1]) {
          h.centered(side*x+4*k,y+5,z+17,5,5,31,'slate');
          h.centered(side*x+4*k,y+5,z+32,3,3,3,'cyan',true);
        }
      }
    }
    // Largest weapon: a recessed central trunk with stepped casing and paired jaws.
    h.plate([[136,0,65],[209,0,76],[277,0,67],[362,0,48],[476,0,40],[550,0,25]],-14,17,'slate',5);
    h.plate([[139,0,57],[215,0,70],[319,0,57],[366,0,47],[455,0,40],[507,0,33],[550,0,25]],17,42,'shell',5);
    h.plate([[183,0,46],[245,0,56],[327,0,38],[402,0,31],[481,0,29],[526,0,22]],42,50,'shellShade',5);
    // The central ridge stands from the lowered flanks without covering
    // the charge channel or covering the air between the three forks.
    h.plate([[193,0,42],[221,0,54],[274,0,42],[326,0,31]],50,61,'shellShade',5);
    for(let side of [-1,1]){
      sidePlate(h,side,[[307,18,25],[387,15,21],[491,13,15],[550,10,10]],46,55,'deep',5);
      sidePlate(h,side,[[332,21,19],[390,17,17],[492,15,13],[550,11,7]],54,62,'edgeShade',5);
      h.centered(side*12,51,547,7,11,8,'slate');
      h.centered(side*7,51,550,3,5,2,'white',true);
    }
    const charge=[];
    for(let i=0;i<13;i++){
      const z=217+i*25, y=z<326?62:51;
      const q=new T.Group(), m=new Batch();
      m.centered(0,y+1,z,z<328?21:11,2,18,'cyan',true);
      m.flush(q);
      charge.push(q);g.add(q);
      h.centered(0,y,z,z<328?24:14,2,20,'dark');
    }
    // Three retreating frames and true air through the starboard hangar mouth.
    const mouth = { z:-275, y:0, x:130 };
    for(let i=0;i<4;i++){
      const x=127-i*10, w=116-i*13, a=19-i*2;
      h.centered(x,-a-3,mouth.z,6,7,w+12,i===0?'edgeShade':'slate');
      h.centered(x,a+3,mouth.z,6,7,w+12,i===0?'steel':'shellShade');
      for(let s of [-1,1])h.centered(x,0,mouth.z+w*s/2,6,2*a+12,7,i===0?'edgeShade':'slate');
      h.centered(x-3,a-1,mouth.z,2,2,w-8,'cyan',true);
      h.centered(x-3,-a+1,mouth.z,2,1,w-8,'cyan',true);
    }
    h.centered(106,-18,mouth.z,52,3,115,'slate');
    h.centered(102,20,mouth.z,40,3,112,'deep');
    for(let z=-317;z<=-234;z+=13){
      h.centered(100,-16,z,37,1,2,'white',true);
      h.centered(109,17,z,14,3,3,'shellShade');
    }
    h.centered(84,0,mouth.z,2,33,95,'dark');
    for(let k=0;k<6;k++){
      h.centered(86,-3,-311+k*14,2,15,8,'shellShade');
      if(k%2)h.centered(87,-3,-311+k*14,1,12,2,'cyan',true);
    }
    // Recessed engine wells, laid out in four large banks.
    const engines=[];
    for(let i=0;i<4;i++){
      const x=[-79,-27,27,79][i], y=i===0||i===3?-10:-4, z=i===0||i===3?-513:-532;
      h.centered(x,y-4,z+47,54,69,56,'deep');h.centered(x,y+6,z+33,49,50,51,'shellShade');
      nozzle(h,x,y,z,36,30);
      engines.push(engine(g,x,y,z-18,16,145+(i%2)*10));
    }
    for (let i=0;i<40;i++) {
      const z=-450+i*17,x=i%2===0?51:-51;
      d.centered(x,55,z,3,1,10,i%5===0?'cyan':'edgeShade',i%5===0);
      d.centered(x,-32,z,3,2,10,'deep');
    }
    h.flush(g);d.flush(details);g.add(details);
    return {g,engines,charge,details,mouth};
  }

  function buildEscort(kind) {
    const h=new Batch(),g=new T.Group();
    if(kind==='guard'){
      h.plate([[-82,0,34],[-71,0,49],[-47,0,51],[-24,0,61],[24,0,58],[55,0,47],[83,0,16]],-14,20,'shell',3);
      h.plate([[-74,0,29],[-52,0,40],[-18,0,43],[13,0,42],[51,0,33],[79,0,10]],20,31,'slate',3);
      h.plate([[-56,0,18],[-31,0,27],[-3,0,25],[31,0,17],[52,0,8]],31,37,'shellShade',3);
      for(let s of [-1,1]){
        for(let i=0;i<3;i++){
          const z=-55+i*33, x=31-i*1;
          sidePlate(h,s,[[z,x-7,25],[z+8,x+5,34],[z+22,x+8,28],[z+45,x-3,5]],-10+i*2,4+i*2,'deep',3);
          sidePlate(h,s,[[z+3,x-5,26],[z+10,x+5,35],[z+22,x+9,25],[z+44,x-3,5]],4+i*2,14+i*2,'shellShade',3);
          sidePlate(h,s,[[z+11,x+11,15],[z+22,x+11,17],[z+40,x+4,5]],14+i*2,17+i*2,'steel',3);
          h.centered(s*(x+5),16+i*2,z+14,10,8,12,'dark');
          for(let k of [-1,1])h.centered(s*(x+5)+k*3,20+i*2,z+20,2,3,13,'edgeShade');
          h.centered(s*(x+5),21+i*2,z+14,3,2,4,'cyan',true);
        }
        nozzle(h,s*14,-2,-72,15,14);
        h.centered(s*18,32,6,3,2,21,'cyan',true);
      }
    } else {
      h.plate([[-76,0,19],[-57,0,25],[-41,0,27],[33,0,24],[76,0,13],[93,0,4]],-7,9,'shell',3);
      h.plate([[-69,0,11],[-41,0,15],[38,0,14],[83,0,6]],9,14,'shellShade',3);
      h.plate([[-65,0,10],[-32,0,15],[58,0,10],[80,0,4]],-12,-7,'slate',3);
      for(let s of [-1,1]){
        for(let i=0;i<4;i++){
          const z=-60+i*33, x=35-i*2;
          h.centered(s*21,-3,z,26,5,9,'deep');
          sidePlate(h,s,[[z-9,x-9,19],[z-3,x+1,28],[z+11,x+8,21],[z+24,x+12,7]],-6,0,'slate',3);
          sidePlate(h,s,[[z-7,x-8,17],[z,x+2,25],[z+11,x+8,19],[z+24,x+12,6]],0,6,'shellShade',2);
          h.centered(s*(x+8),7,z+7,11,2,22,'dark');
          h.centered(s*(x+8)-s*5,8,z+7,2,2,22,'steel');
          h.centered(s*(x+8)+s*5,8,z+9,2,2,21,'edgeShade');
          for(let m of [-1,1]){
            h.centered(s*(x+8)+m*2,8,z+8,2,2,14,'edgeShade');
            h.centered(s*(x+8)+m*2,9,z+4,2,1,3,'amber',true);
          }
        }
        h.centered(s*5,15,38,2,2,28,'cyan',true);
      }
      nozzle(h,0,0,-69,20,14);
    }
    h.flush(g); return g;
  }
  function shuttle() {
    const b=new Batch(),g=new T.Group();
    b.plate([[-15,0,10],[-12,0,13],[-6,0,14],[5,0,11],[13,0,7],[17,0,3]],-2,4,'shell',1);
    b.plate([[-8,0,8],[-3,0,9],[4,0,7],[10,0,5]],4,6,'slate',1);
    b.plate([[-3,0,6],[4,0,6],[7,0,4]],6,7,'cyan',1);
    for(let s of [-1,1]){
      sidePlate(b,s,[[-13,5,5],[-9,9,9],[-4,12,8],[4,10,6],[6,7,3]],-1,2,'shellShade',1);
      b.centered(s*9,2,-5,3,2,9,'steel');b.centered(s*8,3,-4,1,1,6,'cyan',true);
      b.centered(s*3,0,-16,4,3,2,'deep');b.centered(s*3,0,-17,2,2,2,'white',true);
    }
    b.flush(g); return g;
  }

  const shieldGeo=new T.SphereGeometry(1,38,24);
  function shield(parent,x,y,z) {
    const mat=new T.ShaderMaterial({
      uniforms:{alpha:{value:0},time:{value:0},spread:{value:0},seed:{value:0}},
      transparent:true, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide,
      vertexShader:`
        varying vec3 n,v,local; void main(){local=position;vec4 w=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-w.xyz;gl_Position=projectionMatrix*w;}
      `,
      fragmentShader:`
        uniform float alpha,time,spread,seed;
        varying vec3 n,v,local;
        void main(){
          float f=1.-abs(dot(normalize(n),normalize(v)));
          float band=1.-smoothstep(.009,.092,abs(local.z-(1.-spread*2.)));
          float wave=pow(.5+.5*sin(local.z*39.+sin(local.y*19.+local.x*16.)*2.-time*5.+seed),12.);
          float pattern=pow(.5+.5*sin(local.z*89.+local.y*23.+sin(local.x*22.)),13.)*.24;
          float a=(.025+pow(f,4.7)*.47+pow(f,1.7)*wave*.16+band*pow(f,1.3)*.71+pattern*pow(f,3.8))*alpha;
          gl_FragColor=vec4(mix(vec3(.08,.64,1.),vec3(.56,.96,1.),band*.7+wave*.25),a);
        }
      `,
    });
    const mesh=new T.Mesh(shieldGeo,mat); mesh.scale.set(x,y,z); mesh.visible=false;parent.add(mesh);
    return (time,amount,spread,seed)=>{
      mesh.visible=amount>.002;
      mat.uniforms.time.value=time; mat.uniforms.alpha.value=amount;
      mat.uniforms.spread.value=spread; mat.uniforms.seed.value=seed;
    };
  }

  function create(parent) {
    const envelope=new T.Group();parent.add(envelope);
    const skydome=sky(parent), light=lights(parent);
    const day=color('#c4d9ef'), floor=color('#41628c'), mutedDay=color('#b1bac3'), mutedFloor=color('#343f4e');
    const flag=buildFlag();
    envelope.add(flag.g);
    const flagShield=shield(flag.g,163,109,592);
    const fleet=[];
    const gModel=buildEscort('guard'), vModel=buildEscort('vanguard');
    const positions=[];
    for(let s of [-1,1]){
      for(let i=0;i<5;i++)positions.push(['guard',s*(230+(i%2)*80),[-65,80,-93,105,99][i],430-i*202]);
      for(let i=0;i<3;i++)positions.push(['guard',s*(118+i*95),i%2===0?137:-118,-676-i*136]);
    }
    for(let group=0;group<3;group++){
      for(let i=0;i<6;i++){
        const side = i<3?-1:1, lane=i%3;
        positions.push(['vanguard',side*(152+lane*207+group*41),[-86,124,16][(i+group)%3]+(group-1)*47,745+group*312-lane*123+side*41]);
      }
    }
    for(let i=0;i<positions.length;i++){
      const [kind,x,y,z]=positions[i],guard=kind==='guard';
      const g=(guard?gModel:vModel).clone();
      const engines=guard?[-14,14].map(x=>engine(g,x,-2,-90,6.4,48)):[engine(g,0,0,-87,7.1,68)];
      const displayShield=shield(g,guard?59:64,guard?45:35,guard?103:104);
      envelope.add(g);fleet.push({kind,xyz:[x,y,z],g,engines,displayShield});
    }
    const pass=fleet[5].g; // The closest right-side escort belongs to the count of sixteen.
    const craft=shuttle(), craftThrust=engine(craft,0,0,-18,2.9,23);
    envelope.add(craft);
    for(let z=0;z<2;z++) {
      const parked=shuttle();parked.scale.setScalar(1); parked.position.set(99,-11,z===0?-305:-243); parked.rotation.y=Math.PI/2;
      envelope.add(parked);
    }
    const dustGeometry=new T.BufferGeometry(),random=rng(34956),bits=[];
    for(let i=0;i<520;i++)bits.push([random()*2500-1250,random()*850-350,random()*4300-2100]);
    const dust=new Float32Array(bits.length*3);
    dustGeometry.setAttribute('position',new T.BufferAttribute(dust,3).setUsage(T.DynamicDrawUsage));
    const grains=new T.Points(dustGeometry,new T.PointsMaterial({color:'#789bb1',size:1.5,opacity:.6, transparent:true,depthWrite:false}));
    grains.frustumCulled=false; parent.add(grains);

    function update(t,camera){
      skydome.position.copy(camera.position);
      const closeHull=smooth(t,7.92,8.12)*(1-smooth(t,16.73,17));
      light.ambient.color.copy(day).lerp(mutedDay,closeHull);
      light.ambient.groundColor.copy(floor).lerp(mutedFloor,closeHull);
      light.ambient.intensity=1.5-closeHull*.27;
      light.fill.intensity=.48-closeHull*.19;
      const expand=smooth(t,13,48)*(1-smooth(t,64,73));
      const power=smooth(t,70.6,76)*.82+.72*(1-smooth(t,0,3.3));
      flag.engines.forEach((fn,i)=>fn(t,power,i*.13));
      flag.details.visible=t<17||(t>=49&&t<56);
      flag.charge.forEach((q,i)=>{
        q.visible=(t>49+i*.17 && t<63.6+i*.07) || (t<17 && (i%3===1));
      });
      const residual=.095*(1-smooth(t,0,3.4));
      flagShield(t,residual+smooth(t,65.15,66.55)*(1-smooth(t,70.35,75.85))*.94,smooth(t,65.15,67.9),0);
      fleet.forEach(({xyz,g,kind,engines,displayShield}, i)=>{
        const [x,y,z]=xyz, drift=.62*t+i*1.8;
        const formation=Math.sign(x)*(kind==='guard'?46:99)*expand;
        g.position.set(x+formation+Math.sin(drift*.37)*12,y+Math.sin(drift*.47)*10,z+Math.cos(drift*.32)*17);
        const focus=(i===5||i===6)?smooth(t,54.4,56.6)*(1-smooth(t,60.4,62.7)):0;
        g.rotation.order='YXZ';
        g.rotation.set(.009*Math.sin(drift*.53)-focus*.08,.039*Math.sin(drift*.29)+focus*.34,.03*Math.cos(drift*.39)-focus*.12);
        const boost=mix(power*.81,power*1.13,(i%6)/5);
        engines.forEach((fn,j)=>fn(t,boost,i*.2+j*.19));
        const start=65.54+(1-clamp((z+1100)/2700,0,1))*2.6+(i%3)*.17;
        displayShield(t,residual+smooth(t,start,start+.73)*(1-smooth(t,70.1+i%4*.18,75.5))*.9,smooth(t,start,start+1.7),i*.27);
      });
      // The close guard skims along the side; an outer vanguard crosses
      // the frame on a separate diagonal, above the flagship's fork.
      const skim = smooth(t,2.8,5.1)*(1-smooth(t,7.35,9.8));
      if(skim>0)fleet[6].g.position.lerp(new T.Vector3(193,-39,-190+Math.min(1,(t-2.8)/6.8)*510),skim);
      const cross = smooth(t,4.3,5.7)*(1-smooth(t,7.45,9.65));
      if(cross>0){
        fleet[20].g.position.lerp(new T.Vector3(484-15*(t-5.65),121+25*(t-5.65),-211+182*(t-5.65)),cross);
        fleet[20].g.rotation.z += .12*cross;
      }
      // The same escort carries the screen direction out of the final shot.
      if(t<4.6){
        const p=smooth(t,0,4.6);
        pass.position.set(mix(190,positions[5][1],p),mix(-57,positions[5][2],p),mix(-623,positions[5][3],p));
        pass.rotation.y=mix(-.08,.01,p);
      }
      if(t>=72.7){
        const p=smooth(t,72.7,76);
        pass.position.lerp(new T.Vector3(190,-57,-623),p);
        pass.rotation.y=mix(pass.rotation.y,-.08,p);
      }
      craft.visible=t>=7.95&&t<17;
      if(craft.visible){
        const leave=smooth(t,11.0,14.3),along=smooth(t,12.4,15.55);
        craft.position.set(94+leave*107, -6+leave*16, -275+along*143);
        craft.rotation.set(.01,Math.PI*.5-along*.84,-.08*Math.sin(along*3.14));
        craftThrust(t,.12,3);
      }
      const drift=33*t+95*Math.pow(Math.max(0,t-70.8),1.72);
      for(let i=0;i<bits.length;i++){
        const [x,y,z]=bits[i], q=i*3;
        dust[q]=x;dust[q+1]=y;dust[q+2]=((z-drift+8600)%4300)-2150;
      }
      dustGeometry.attributes.position.needsUpdate=true;
    }
    return {envelope,flag,fleet,craft,update};
  }
  return {create,shuttle,engine};
})();

