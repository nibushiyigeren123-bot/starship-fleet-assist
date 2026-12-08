'use strict';
const F = (() => {
  const T = THREE;
  const palette = {
    shell: '#7895a8', steel: '#c6d5db', dark: '#142633', cyan: '#54d9ff', amber: '#ffb45e',
    slate: '#3e5b6d', deep: '#223a4a', shellShade: '#58768b', edgeShade: '#a2b8c4',
    rock: '#354956', rockPale: '#536372', rockDark: '#202a39', hot: '#ff5b30', white: '#cdf5ff',
  };
  const mix = T.MathUtils.lerp, clamp = T.MathUtils.clamp;
  const phase = (t, a, b) => clamp((t-a)/(b-a), 0, 1);
  const smooth = (t, a, b) => T.MathUtils.smoothstep(t, a, b);
  const lerp3 = (a,b,p) => [mix(a[0],b[0],p),mix(a[1],b[1],p),mix(a[2],b[2],p)];
  const vec = a => new T.Vector3(...a);
  const color = c => new T.Color(palette[c] || c);
  function rng(seed) {
    return () => {
      seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  const solid = new T.MeshStandardMaterial({ vertexColors: true, roughness: .67, metalness: .17 });
  const edge = new T.MeshStandardMaterial({ vertexColors: true, roughness: .31, metalness: .37 });
  const emit = new T.MeshBasicMaterial({ vertexColors: true });
  const swatches = {};
  function rgb(name) {
    if (!swatches[name]) swatches[name]=color(name).toArray();
    return swatches[name];
  }
  // Each face merges coplanar, identically colored faces of 1x1x1 cells.
  // Boxes and span changes always use integer lattice coordinates.
  class Batch {
    constructor() { this.p=[]; this.n=[]; this.c=[]; this.e=[]; }
    face(a,b,c,d,n,tint,lit=false) {
      const col=rgb(tint);
      if (lit) {
        for (const v of [a,b,c,a,c,d]) this.e.push(...v,...col);
        return;
      }
      for (const v of [a,b,c,a,c,d]) { this.p.push(...v); this.n.push(...n); this.c.push(...col); }
    }
    cap(x0,x1,y0,y1,z,tint,front) {
      if (x0>=x1 || y0>=y1) return;
      const a=[x0,y0,z], b=[x1,y0,z], c=[x1,y1,z], d=[x0,y1,z];
      if (front) this.face(a,b,c,d,[0,0,1],tint); else this.face(d,c,b,a,[0,0,-1],tint);
    }
    box(x0,x1,y0,y1,z0,z1,tint,lit=false,ends=true) {
      if (x0>=x1 || y0>=y1 || z0>=z1) return;
      const a=[x0,y0,z0], b=[x1,y0,z0], c=[x1,y1,z0], d=[x0,y1,z0];
      const e=[x0,y0,z1], f=[x1,y0,z1], g=[x1,y1,z1], h=[x0,y1,z1];
      const q = (a,b,c,d,n) => this.face(a,b,c,d,n,tint,lit);
      q(a,b,f,e,[0,-1,0]); q(d,h,g,c,[0,1,0]); q(a,e,h,d,[-1,0,0]); q(b,c,g,f,[1,0,0]);
      if (ends) { q(d,c,b,a,[0,0,-1]); q(e,f,g,h,[0,0,1]); }
    }
    centered(x,y,z,w,h,l,tint,lit=false) {
      const a=Math.round(x-w/2), b=Math.round(y-h/2), c=Math.round(z-l/2);
      this.box(a,a+w,b,b+h,c,c+l,tint,lit);
    }
    // A continuous stepped extrusion along forward Z. At section joins only
    // exposed faces are sent to the GPU, rather than filling the interior.
    plate(points, y0,y1,tint, step=5) {
      let last=null;
      for (let i=1;i<points.length;i++) {
        const [z0,c0,w0]=points[i-1], [z1,c1,w1]=points[i];
        for(let z=z0;z<z1;z+=step) {
          const stop=Math.min(z+step,z1);
          const t=(z-z0)/(z1-z0);
          const c=Math.round(mix(c0,c1,t)), w=Math.max(1,Math.round(mix(w0,w1,t)));
          const left=c-Math.floor(w/2), right=left+w;
          if (last && left===last.left && right===last.right && last.stop===z) {
            last.stop=stop; continue;
          }
          if (last) {
            this.box(last.left,last.right,y0,y1,last.start,last.stop,tint,false,false);
            this.cap(last.left,Math.min(left,last.right),y0,y1,z,tint,true);
            this.cap(Math.max(right,last.left),last.right,y0,y1,z,tint,true);
            this.cap(left,Math.min(right,last.left),y0,y1,z,tint,false);
            this.cap(Math.max(last.right,left),right,y0,y1,z,tint,false);
          } else this.cap(left,right,y0,y1,z,tint,false);
          last={left,right,start:z,stop};
        }
      }
      if (last) {
        this.box(last.left,last.right,y0,y1,last.start,last.stop,tint,false,false);
        this.cap(last.left,last.right,y0,y1,last.stop,tint,true);
      }
    }
    flush(group, material=solid, lightMaterial=emit) {
      if (this.p.length) {
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
        g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
        g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
        group.add(new T.Mesh(g,material));
      }
      if(this.e.length) {
        const pos=[], col=[];
        for(let i=0;i<this.e.length;i+=6){pos.push(...this.e.slice(i,i+3));col.push(...this.e.slice(i+3,i+6));}
        const g = new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        g.setAttribute('color',new T.Float32BufferAttribute(col,3));
        group.add(new T.Mesh(g,lightMaterial));
      }
      return group;
    }
  }

  const texture = (() => {
    const s=64, data=new Uint8Array(s*s*4);
    for(let y=0;y<s;y++) for(let x=0;x<s;x++) {
      const d=Math.hypot((x+.5)/s*2-1,(y+.5)/s*2-1);
      const i=(y*s+x)*4;
      data[i]=data[i+1]=data[i+2]=255;
      data[i+3]=255*Math.max(0,Math.exp(-5.5*d*d)*(1-smooth(d,.55,1))-.004);
    }
    const tex=new T.DataTexture(data,s,s);
    tex.needsUpdate=true; tex.magFilter=T.LinearFilter; tex.minFilter=T.LinearFilter;
    return tex;
  })();
  function glow(tint, opacity=1) {
    return new T.Sprite(new T.SpriteMaterial({ map:texture, color:color(tint), opacity, depthWrite:false, blending:T.AdditiveBlending }));
  }
  function glint(group,x,y,z,size,tint,opacity,ratio=1) {
    const sprite=glow(tint,opacity); sprite.position.set(x,y,z); sprite.scale.set(size*ratio,size,1); group.add(sprite);
    return sprite;
  }
  const cylinder = new T.CylinderGeometry(1,1,1,10,1,true);
  const axis = new T.Vector3(0,1,0);
  function ray(tint, opacity) {
    const m=new T.Mesh(cylinder,new T.MeshBasicMaterial({
      color:color(tint), transparent:true, opacity, side:T.DoubleSide,
      depthWrite:false, blending:T.AdditiveBlending,
    }));
    m.visible=false;
    return m;
  }
  function pointRay(object,a,b,w) {
    const direction=vec(b).sub(vec(a));
    const length=direction.length();
    object.visible=length>.01;
    if (!object.visible) return;
    object.position.copy(vec(a)).addScaledVector(direction,.5);
    object.quaternion.setFromUnitVectors(axis,direction.normalize());
    object.scale.set(w,length,w);
  }
  function lamp(parent,tint,intensity,distance,x,y,z) {
    const p=new T.PointLight(color(tint),intensity,distance,2);
    p.position.set(x,y,z); parent.add(p); return p;
  }
  function track(t, keys, stage) {
    let i=0;
    while (i<keys.length-2 && t>=keys[i+1][0]) i++;
    const left=keys[i], right=keys[i+1], p=phase(t,left[0],right[0]);
    const easing = (a,b,j) => {
      const prev=keys[Math.max(0,i-1)][j], next=keys[Math.min(keys.length-1,i+2)][j];
      const gap=right[0]-left[0], scaleA=gap/(right[0]-keys[Math.max(0,i-1)][0]), scaleB=gap/(keys[Math.min(keys.length-1,i+2)][0]-left[0]);
      return a.map((n,k) => {
        const m0=scaleA*(b[k]-prev[k]), m1=scaleB*(next[k]-a[k]);
        return (2*p*p*p-3*p*p+1)*n +(p*p*p-2*p*p+p)*m0+(-2*p*p*p+3*p*p)*b[k]+(p*p*p-p*p)*m1;
      });
    };
    stage.look(easing(left[1],right[1],1),easing(left[2],right[2],2),mix(left[3],right[3],p));
  }
  function lights(group,strength=1) {
    const ambient=new T.HemisphereLight('#c4d9ef','#41628c',1.5*strength);
    group.add(ambient);
    const key=new T.DirectionalLight('#d8ebff',2.1*strength);
    key.position.set(-560,510,265); group.add(key);
    const fill=new T.DirectionalLight('#83bde8',.48*strength);
    fill.position.set(440,110,-330); group.add(fill);
    return {ambient,key,fill};
  }
  function stairs(batch,x0,x1,y,z0,steps,dir,tint) {
    for(let k=0;k<steps;k++) {
      const z=z0+dir*k*3;
      batch.box(x0,x1,y,y+2+k,Math.min(z,z+3*dir),Math.max(z,z+3*dir),tint);
    }
  }
  return { T,palette,mix,clamp,phase,smooth,lerp3,vec,color,rng,Batch,solid,edge,emit,glint,ray,pointRay,lamp,track,lights,stairs };
})();
