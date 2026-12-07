// Quorble Cup — input.js
// One job: read the keyboard and the mouse and hand the game a clean,
// per-frame picture of what the player is asking for.

export class Input {
  constructor(canvas) {
    this.up = false;
    this.down = false;
    this.left = false;
    this.right = false;
    this.sprint = false;
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseInside = false;
    // Edge-triggered actions, consumed once by the game loop.
    this.kickQueued = false;
    this.passQueued = false;
    this.switchQueued = false;
    this.confirmQueued = false;
    this.restartQueued = false;
    this.muteQueued = false;
    this.pauseQueued = false;
    this.clickedPlayer = null; // set by the game loop from a mouse click
    this._clickX = 0;
    this._clickY = 0;
    this._clickQueued = false;
    this._canvas = canvas;

    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    canvas.addEventListener('mousemove', (e) => this.onMouse(e));
    canvas.addEventListener('mousedown', (e) => this.onClick(e));
    canvas.addEventListener('mouseleave', () => {
      this.mouseInside = false;
    });
    // Keep arrow keys and space from scrolling the page.
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    });
  }

  onKey(e, down) {
    switch (e.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        this.up = down;
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        this.down = down;
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        this.left = down;
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        this.right = down;
        break;
      case 'Shift':
        this.sprint = down;
        break;
      default:
        break;
    }
    if (!down) return;
    switch (e.key) {
      case ' ':
      case 'j':
      case 'J':
        this.kickQueued = true;
        break;
      case 'x':
      case 'X':
      case 'k':
      case 'K':
        this.passQueued = true;
        break;
      case 'Tab':
      case 'c':
      case 'C':
        this.switchQueued = true;
        e.preventDefault();
        break;
      case 'Enter':
        this.confirmQueued = true;
        break;
      case 'r':
      case 'R':
        this.restartQueued = true;
        break;
      case 'm':
      case 'M':
        this.muteQueued = true;
        break;
      case 'p':
      case 'P':
      case 'Escape':
        this.pauseQueued = true;
        break;
      default:
        break;
    }
  }

  onMouse(e) {
    const rect = this._canvas.getBoundingClientRect();
    // The canvas is scaled to fit the window; map back to game pixels.
    this.mouseX = ((e.clientX - rect.left) / rect.width) * this._canvas.width;
    this.mouseY = ((e.clientY - rect.top) / rect.height) * this._canvas.height;
    this.mouseInside = true;
  }

  onClick(e) {
    this.onMouse(e);
    this._clickX = this.mouseX;
    this._clickY = this.mouseY;
    this._clickQueued = true;
    this.kickQueued = true; // a click is also a kick toward the mouse
  }

  /** The game loop calls this once a frame to collect click targets. */
  takeClick() {
    if (!this._clickQueued) return null;
    this._clickQueued = false;
    return { x: this._clickX, y: this._clickY };
  }

  clearQueues() {
    this.kickQueued = false;
    this.passQueued = false;
    this.switchQueued = false;
    this.confirmQueued = false;
    this.restartQueued = false;
    this.muteQueued = false;
    this.pauseQueued = false;
    this._clickQueued = false;
  }
}
