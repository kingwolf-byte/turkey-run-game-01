// Gobble Run — keyboard, mouse and touch, reduced to what the game asks:
// jump (with an edge: a press, not a hold), slide, dash, left/right nudges,
// pause, mute, restart, and "any key" for menus. The game reads `pressed`
// once per step and the world clears it, so a held key never double-fires.

export class Input {
  constructor(canvas) {
    this.left = false;
    this.right = false;
    this.down = false;
    this.jumpPressed = false;
    this.slidePressed = false;
    this.dashPressed = false;
    this.pausePressed = false;
    this.mutePressed = false;
    this.restartPressed = false;
    this.anyPressed = false;
    this.pointerX = 0;

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.anyPressed = true;
      switch (event.code) {
        case 'Space': case 'ArrowUp': case 'KeyW':
          this.jumpPressed = true;
          event.preventDefault();
          break;
        case 'ArrowDown': case 'KeyS':
          this.down = true;
          this.slidePressed = true;
          event.preventDefault();
          break;
        case 'ArrowLeft': case 'KeyA': this.left = true; break;
        case 'ArrowRight': case 'KeyD': this.right = true; break;
        case 'ShiftLeft': case 'ShiftRight': case 'KeyX':
          this.dashPressed = true;
          break;
        case 'KeyP': this.pausePressed = true; break;
        case 'KeyM': this.mutePressed = true; break;
        case 'KeyR': case 'Enter': this.restartPressed = true; break;
        default: break;
      }
    });
    window.addEventListener('keyup', (event) => {
      switch (event.code) {
        case 'ArrowDown': case 'KeyS': this.down = false; break;
        case 'ArrowLeft': case 'KeyA': this.left = false; break;
        case 'ArrowRight': case 'KeyD': this.right = false; break;
        default: break;
      }
    });

    // Mouse / touch: tap (or click) jumps; a low tap slides; the canvas
    // reports where, so the title screen's buttons work too.
    const pressAt = (x) => {
      this.anyPressed = true;
      this.pointerX = x;
      const rect = canvas.getBoundingClientRect();
      if (x > rect.left + rect.width * 0.72) {
        this.dashPressed = true;
      } else {
        this.jumpPressed = true;
      }
    };
    canvas.addEventListener('pointerdown', (event) => pressAt(event.clientX));
    canvas.addEventListener('touchstart', (event) => {
      event.preventDefault();
      pressAt(event.touches[0].clientX);
    }, { passive: false });
  }

  /** Clear the edge-triggered presses after the world has read them. */
  clearEdges() {
    this.jumpPressed = false;
    this.slidePressed = false;
    this.dashPressed = false;
    this.pausePressed = false;
    this.mutePressed = false;
    this.restartPressed = false;
    this.anyPressed = false;
  }
}
