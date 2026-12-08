'use strict';
const stage=FleetStage.createStage(document.querySelector('canvas'),{near:.9,far:10000});
stage.renderer.outputColorSpace=THREE.SRGBColorSpace;
stage.renderer.toneMapping=THREE.ACESFilmicToneMapping;
stage.renderer.toneMappingExposure=1.04;
const fleet=Fleet.create(stage.scene);
const rooms=Interiors.create(stage.scene);
const weapons=Weapons.create(stage.scene,fleet.fleet);
const {track}=F;

// +Z is fleet-forward. Cameras in the four interiors stay inside clear
// aisles; the bridge path is relative to the actual forward observation room.
const opening=[
  [0,[316,35,-756],[153,-32,-570],47],
  [1.15,[366,69,-762],[120,-12,-486],51],
  [3.1,[455,115,-658],[65,7,-230],51],
  [5.5,[693,230,-220],[17,12,121],54],
  [8,[860,324,669],[-19,17,199],57],
];
const hull=[
  [8,[281,54,592],[55,39,392],57],
  [9.7,[241,60,424],[75,28,271],59],
  [11.7,[204,51,197],[80,11,-8],55],
  [13.6,[205,37,-79],[113,8,-205],60],
  [15,[194,20,-227],[104,2,-274],58],
  [16.22,[147,8,-269],[94,-1,-276],63],
  [17,[111,4,-275],[83,1,-275],63],
];
const bridgeLocal=[
  [17,[31,17,-57],[11,20,14],68],
  [18.9,[31,17,-32],[4,23,17],65],
  [21.6,[26,19,-7],[0,25,24],68],
  [23.5,[18,21,19],[-1,23,65],66],
  [25,[20,26,39],[7,33,78],59],
];
const bridge=bridgeLocal.map(([t,e,l,f])=>[t,e.map((n,i)=>n+[0,89,130][i]),l.map((n,i)=>n+[0,89,130][i]),f]);
const core=[
  [25,[82,79,-70],[1,102,-4],74],
  [26.9,[47,86,-67],[2,114,-4],76],
  [29.3,[34,118,-61],[1,146,0],75],
  [31.8,[6,154,-68],[-1,169,1],74],
  [34,[-28,188,-64],[-4,198,9],70],
];
const hangar=[
  [34,[18,13,-165],[1,18,75],64],
  [36.3,[9,15,-106],[6,19,103],66],
  [39,[-6,16,-33],[-4,20,151],70],
  [40.8,[-10,17,40],[0,23,183],68],
  [42,[-7,20,95],[0,24,181],63],
];
const corridor=[
  [42,[-6,15,-166],[2,30,61],66],
  [44.1,[6,18,-89],[0,27,111],70],
  [46,[9,23,-22],[-2,27,159],70],
  [47.8,[4,20,65],[7,25,205],68],
  [49,[1,22,129],[0,26,218],61],
];
const combat=[
  [49,[108,93,253],[30,48,641],57],
  [50.6,[142,112,309],[84,52,785],57],
  [52.05,[171,126,376],[114,53,796],62],
  [53.15,[205,118,411],[106,50,808],64],
  [54.45,[359,62,342],[238,35,774],65],
  [55.8,[437,33,201],[262,19,652],66],
  [57,[470,51,249],[278,22,799],65],
  [58.65,[537,88,504],[383,79,925],61],
  [59.75,[622,109,675],[419,125,1026],59],
  [61.4,[686,161,826],[459,103,1268],57],
  [62.77,[769,181,780],[472,82,1281],60],
  [64.1,[864,228,707],[446,82,1232],61],
  [65,[857,239,640],[299,40,822],59],
];
const shields=[
  [65,[857,239,640],[299,40,822],59],
  [66.5,[1020,384,440],[105,35,410],61],
  [68.8,[1162,563,137],[73,6,310],64],
  [71,[998,449,-502],[66,-8,149],63],
];
const acceleration=[
  [71,[998,449,-502],[66,-8,149],63],
  [72.5,[775,284,-824],[85,-13,67],59],
  [74,[525,139,-912],[136,-22,-172],55],
  [75.3,[363,60,-805],[150,-24,-465],49],
  [76,[316,35,-756],[153,-32,-570],47],
];

function draw(t){
  let exterior=true, camera=opening;
  rooms.br.g.visible=t>=17&&t<25;
  rooms.co.g.visible=t>=25&&t<34;
  rooms.ha.g.visible=t>=34&&t<42;
  rooms.ca.g.visible=t>=42&&t<49;
  if(t>=8&&t<17) camera=hull;
  else if(rooms.br.g.visible) { camera=bridge;rooms.br.update(t); }
  else if(rooms.co.g.visible) { exterior=false;camera=core;rooms.co.update(t); }
  else if(rooms.ha.g.visible) { exterior=false;camera=hangar;rooms.ha.update(t); }
  else if(rooms.ca.g.visible) { exterior=false;camera=corridor;rooms.ca.update(t); }
  else if(t>=49&&t<65) camera=combat;
  else if(t>=65&&t<71) camera=shields;
  else if(t>=71) camera=acceleration;
  track(t,camera,stage);
  stage.resize();
  if(exterior){
    fleet.update(t,stage.camera);
    fleet.envelope.updateMatrixWorld(true);
    weapons.update(t);
    // Follow this missile with the same ballistic curve used to draw its
    // entity and trail, then release the camera to the separating rock.
    const follow=F.smooth(t,59.32,59.8)*(1-F.smooth(t,61.43,62.25))*.79;
    if(follow>0){
      const eye=stage.camera.position;
      const view=stage.camera.getWorldDirection(new THREE.Vector3());
      const target=F.vec(weapons.focusPoint(t)).sub(eye).normalize();
      const direction=view.lerp(target,follow).normalize();
      stage.camera.lookAt(eye.clone().add(direction));
    }
  }
  stage.renderer.render(exterior?stage.scene:rooms.scene,stage.camera);
}

FleetStage.startTimeline({runs:[{id:'tour',seconds:76}],draw});

