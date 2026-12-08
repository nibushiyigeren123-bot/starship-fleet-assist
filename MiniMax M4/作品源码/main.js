/* global THREE, FleetStage */
'use strict';

const stage=FleetStage.createStage(document.querySelector('canvas'),{near:.32,far:10000});
stage.renderer.toneMapping=THREE.ACESFilmicToneMapping;
stage.renderer.toneMappingExposure=1.09;
stage.renderer.outputColorSpace=THREE.SRGBColorSpace;

const exterior=stage.scene;
exterior.background=C(0x090d1d);
exterior.add(stellarBackground());
lightRig(exterior);
const formation=fleet(exterior);
const battle=combat(exterior,formation);
const updateShields=shieldField(exterior,formation);
const innerBridge=bridge(), innerCore=core(), innerHangar=hangar(), innerConduit=conduit();

const outerShots=[
  {a:0,b:8,fov:53.1,eyes:[OPENING_EYE,[550,-149,545],[534,-144,438]],
    goals:[OPENING_TARGET,[0,3,31],[1,1,69]]},
  {a:8,b:12,fov:53.1,eyes:[[534,-144,438],[336,-86,571],[148,32,337],[49,94,118],[0,73.5,-34]],
    goals:[[1,1,69],[129,-41,592],[67,35,305],[15,73,-39],[0,73.1,-40]]},
  {a:42,b:47,fov:53.1,eyes:[[-84,0,600],[-192,13,671],[-485,96,788],[-702,115,918]],
    goals:[[0,-18,563],[17,-25,673],[54,-8,825],[35,-5,848]]},
  {a:47,b:51,fov:53.1,eyes:[[553,-175,72],[598,-88,292],[526,-109,488]],
    goals:[[105,-36,506],[94,-31,652],[100,-55,854]]},
  {a:51,b:54,fov:53.1,eyes:[[635,-239,-108],[560,-203,4],[481,-167,272]],
    goals:[[335,-122,448],[319,-101,646],[295,-106,923]]},
  {a:54,b:60,fov:53.1,eyes:[[-506,-93,371],[-769,-125,579],[-1044,-83,737],[-1259,123,1115]],
    goals:[[-356,-11,474],[-501,5,644],[-541,5,759],[-589,-21,1058]]},
  {a:60,b:66,fov:53.1,eyes:[[-1198,287,1451],[-1417,373,1192],[-1517,503,891]],
    goals:[[-174,-15,280],[-71,11,-40],[0,32,-268]]},
  {a:66,b:69.7,fov:53.1,eyes:[[-1517,503,891],[-1160,290,999],[-814,34,985],[-624,-124,754]],
    goals:[[0,32,-268],[8,13,-68],[30,-10,322],[14,-18,624]]},
  {a:69.7,b:72,fov:53.1,eyes:[[-624,-124,754],[-701,-154,704],[-666,-167,683],[-560,-171,786]],
    goals:[[14,-18,624],[14,-21,666],[21,-19,665],[19,-17,531]]},
  {a:72,b:78,fov:53.1,eyes:[[-560,-171,786],[-157,-188,927],[305,-169,903],OPENING_EYE],
    goals:[[19,-17,531],[16,-14,365],[17,-10,125],OPENING_TARGET]},
].map(({a,b,fov,eyes,goals})=>({a,b,fov,
  eyes:new THREE.CatmullRomCurve3(eyes.map(p=>V(...p))),
  goals:new THREE.CatmullRomCurve3(goals.map(p=>V(...p))),
}));

function outsideLook(t) {
  const shot=outerShots.find(s=>t>=s.a&&t<s.b) || outerShots[0];
  const k=norm(t,shot.a,shot.b);
  const u=t>=72?1-Math.pow(1-k,1.65):k;
  stage.look(shot.eyes.getPoint(u).toArray(),shot.goals.getPoint(u).toArray(),shot.fov);
  const roll= t<12 ? -.34*(1-ease(t,8,11.65)) : -.34*ease(t,69.8,76.8);
  stage.camera.rotateZ(roll);
}

FleetStage.startTimeline({
  runs:[
    {id:'fleet',seconds:12},{id:'interiors',seconds:30},
    {id:'salvo',seconds:18},{id:'departure',seconds:18},
  ],
  draw(t){
    if(t>=12&&t<42) {
      const [environment,a,b]=t<19?[innerBridge,12,19]:t<27?[innerCore,19,27]:t<35?[innerHangar,27,35]:[innerConduit,35,42];
      stage.look(...environment.move(norm(t,a,b),t));
      stage.resize();stage.renderer.render(environment.scene,stage.camera);
      return;
    }
    outsideLook(t);
    formation.update(t);formation.draw(t,stage.camera);
    battle.update(t,stage.camera);updateShields(t);
    stage.render();
  },
});
