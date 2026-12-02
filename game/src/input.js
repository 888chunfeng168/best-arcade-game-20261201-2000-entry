// Nova Harvest — input. Keyboard (WASD / arrows + Space) and mouse (aim
// and hold-to-fire) feed one small state object the game reads each frame.
// Keys are tracked by code, never by layout, so any keyboard works.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    // Edge-triggered actions: the game consumes them once per press.
    this.pressed = new Set();
    this.mousePressed = false;
    this.usingMouse = false;
    this.onFirstGesture = null;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.keys.add(event.code);
      this.wake();
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      this.mouseX = (event.clientX - rect.left) * scaleX;
      this.mouseY = (event.clientY - rect.top) * scaleY;
      this.usingMouse = true;
    });
    canvas.addEventListener('mousedown', (event) => {
      if (event.button !== 0) return;
      this.mouseDown = true;
      this.mousePressed = true;
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
      this.usingMouse = true;
      this.wake();
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  wake() {
    if (this.onFirstGesture) {
      const callback = this.onFirstGesture;
      this.onFirstGesture = null;
      callback();
    }
  }

  held(...codes) {
    return codes.some((code) => this.keys.has(code));
  }

  // True once, the frame after the key went down; the game clears it.
  wasPressed(...codes) {
    return codes.some((code) => this.pressed.has(code));
  }

  firing() {
    return this.mouseDown || this.keys.has('Space');
  }

  endFrame() {
    this.pressed.clear();
    this.mousePressed = false;
  }
}
