import { Renderer } from '@plusrenderer/renderer';
import wasmUrl from '@plusrenderer/renderer/plusrenderer.wasm?url';

const START_YAW = -0.5;
const START_PITCH = -0.1;
const CAMERA_DISTANCE = 52;
const MODEL_CENTER_Y = 16;
const DRAG_SENSITIVITY = 0.01;
const PITCH_LIMIT = 1.3;
const WHEEL_ZOOM_SPEED = 0.002;
const TO_DEGREES = 180 / Math.PI;
const PLAYER = 0;

export async function createPlayerPreview(canvas: HTMLCanvasElement, onContext: (ready: boolean) => void) {
  let scene = await Renderer.create(canvas, wasmUrl);
  scene.loadPlayer(PLAYER, true);

  let yaw = START_YAW;
  let pitch = START_PITCH;
  let zoom = 1;
  let texture: HTMLImageElement | null = null;
  let previousImage: HTMLImageElement | null = null;
  let drag: { id: number; x: number; y: number; yaw: number; pitch: number } | null = null;
  let frame = 0;
  let ready = true;

  function render() {
    if (!ready || !texture || canvas.hidden) return false;
    const stats = scene.draw({
      yaw: -yaw * TO_DEGREES,
      pitch: pitch * TO_DEGREES,
      distance: CAMERA_DISTANCE / zoom,
      targetY: MODEL_CENTER_Y,
    }, 0);
    return stats.draws > 0;
  }

  function redraw() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      render();
    });
  }

  function resetCamera() {
    yaw = START_YAW;
    pitch = START_PITCH;
    zoom = 1;
    drag = null;
  }

  function setZoom(delta: number) {
    zoom = Math.min(3, Math.max(0.7, zoom * Math.exp(delta * WHEEL_ZOOM_SPEED)));
    redraw();
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch };
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    yaw = drag.yaw - (event.clientX - drag.x) * DRAG_SENSITIVITY;
    pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, drag.pitch + (event.clientY - drag.y) * DRAG_SENSITIVITY));
    redraw();
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? canvas.clientHeight : 1;
    setZoom(-event.deltaY * unit);
  }, { passive: false });
  canvas.addEventListener('keydown', event => {
    switch (event.key) {
      case 'ArrowLeft': yaw += 0.15; break;
      case 'ArrowRight': yaw -= 0.15; break;
      case 'ArrowUp': pitch = Math.max(-PITCH_LIMIT, pitch - 0.15); break;
      case 'ArrowDown': pitch = Math.min(PITCH_LIMIT, pitch + 0.15); break;
      case '+': case '=': setZoom(65); break;
      case '-': setZoom(-65); break;
      case 'Home': resetCamera(); break;
      default: return;
    }
    event.preventDefault();
    redraw();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    ready = false;
    onContext(false);
  });
  canvas.addEventListener('webglcontextrestored', async () => {
    try {
      const restored = await Renderer.create(canvas, wasmUrl);
      // Switch the implementation used by the existing input handlers.
      scene = restored;
      scene.loadPlayer(PLAYER, true);
      previousImage = null;
      ready = true;
      onContext(true);
    } catch {
      onContext(false);
    }
  });

  function show(image: HTMLImageElement) {
    if (!ready) return false;
    texture = image;
    if (previousImage !== image) {
      scene.setTexture(PLAYER, image);
      previousImage = image;
    }
    resetCamera();
    canvas.hidden = false;
    return render();
  }

  return { show };
}
