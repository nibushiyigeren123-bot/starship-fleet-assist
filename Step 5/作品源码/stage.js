/* global THREE */
'use strict';

globalThis.FleetStage = (() => {
  function createStage(canvas, { fov = 50, near = 0.1, far = 10000 } = {}) {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(fov, 1, near, far);
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    let width = 0;
    let height = 0;

    function resize() {
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      if (w === width && h === height) return;
      width = w;
      height = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    function look(eye, target, fov = camera.fov) {
      camera.position.fromArray(eye);
      camera.lookAt(...target);
      if (fov !== camera.fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }

    function render() {
      resize();
      renderer.render(scene, camera);
    }

    return { scene, camera, renderer, resize, look, render };
  }

  function createVoxelGrid(pitch = 1) {
    if (!Number.isFinite(pitch) || pitch <= 0) throw new RangeError('pitch must be positive');
    const geometry = new THREE.BoxGeometry(pitch, pitch, pitch);

    function mesh(cells, material) {
      const instances = new THREE.InstancedMesh(geometry, material, cells.length);
      const matrix = new THREE.Matrix4();
      const color = new THREE.Color();
      for (let i = 0; i < cells.length; i++) {
        const [x, y, z, tint] = cells[i];
        matrix.makeTranslation((x + 0.5) * pitch, (y + 0.5) * pitch, (z + 0.5) * pitch);
        instances.setMatrixAt(i, matrix);
        if (tint !== undefined) instances.setColorAt(i, color.set(tint));
      }
      instances.instanceMatrix.needsUpdate = true;
      if (instances.instanceColor) instances.instanceColor.needsUpdate = true;
      return instances;
    }

    return { pitch, mesh };
  }

  function phase(t, start, end) {
    return THREE.MathUtils.clamp((t - start) / (end - start), 0, 1);
  }

  function startTimeline({ runs, draw }) {
    // Shared 1/3-second units put every run boundary on both frame grids.
    const rate = 3;
    const segments = new Map();
    let totalTicks = 0;
    for (const { id, seconds } of runs) {
      const rawTicks = seconds * rate;
      const ticks = Math.round(rawTicks);
      if (typeof id !== 'string' || !id || segments.has(id)) {
        throw new RangeError('Run names must be distinct non-empty strings');
      }
      if (!Number.isFinite(rawTicks) || ticks < 1 || Math.abs(ticks - rawTicks) > 1e-9) {
        throw new RangeError('Run lengths must be positive multiples of 1/3 second');
      }
      segments.set(id, { startTick: totalTicks, ticks });
      totalTicks += ticks;
    }
    if (!totalTicks || totalTicks > 90 * rate) {
      throw new RangeError('The timeline must be longer than zero and at most 90 seconds');
    }
    const duration = totalTicks / rate;
    let active = null;
    let request;
    let origin = null;
    let resumeAt = 0;

    function play(now) {
      if (origin === null) origin = now;
      draw((resumeAt + (now - origin) / 1000) % duration);
      request = requestAnimationFrame(play);
    }

    const videoExport = {
      runs: [...segments.keys()],
      begin(runId, { fps }) {
        const segment = segments.get(runId);
        if (!segment) throw new RangeError('Unknown run: ' + runId);
        if (fps !== 3 && fps !== 60) throw new RangeError('fps must be 3 or 60');
        const framesPerTick = fps / rate;
        const frames = segment.ticks * framesPerTick;
        const firstFrame = segment.startTick * framesPerTick;
        cancelAnimationFrame(request);
        active = { fps, frames, firstFrame, time: firstFrame / fps };
        draw(active.time);
        return { frames };
      },
      frame(i) {
        if (!active) throw new Error('Call begin before frame');
        if (!Number.isInteger(i) || i < 0 || i >= active.frames) {
          throw new RangeError('Frame is outside the active run');
        }
        active.time = (active.firstFrame + i) / active.fps;
        draw(active.time);
      },
      end() {
        if (!active) return;
        resumeAt = active.time;
        active = null;
        origin = null;
        request = requestAnimationFrame(play);
      },
    };

    draw(0);
    request = requestAnimationFrame(play);
    window.videoExport = videoExport;
  }

  return { createStage, createVoxelGrid, phase, startTimeline };
})();
