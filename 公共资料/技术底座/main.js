'use strict';

const stage = FleetStage.createStage(document.querySelector('canvas'));

FleetStage.startTimeline({
  runs: [{ id: 'tour', seconds: 75 }],
  draw(t) {
    // 按全局时间 t（秒）设置相机、可见性、物体与特效状态。
    stage.render();
  },
});
