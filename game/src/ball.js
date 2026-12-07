// Quorble Cup — ball.js
// One job: the ball itself — how it rolls, bounces, gets kicked, rises on
// a shot, and when it has crossed a goal line. Collisions use the ball's
// ground position; the lift is visual only.

import {
  BALL_FRICTION,
  BALL_MAX_SPEED,
  BALL_RADIUS,
  GOAL,
  PITCH,
  SHOT_LIFT_HEIGHT,
  SHOT_LIFT_TIME,
} from './config.js';

export class Ball {
  constructor() {
    this.reset(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.lift = 0; // visual height above the ground, pixels
    this.liftAge = 0;
    this.liftTime = 0;
    this.lastTouch = null; // player who last kicked it
    this.spin = 0;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  get moving() {
    return this.speed > 12;
  }

  /** A kick from `player` along a unit direction at `power` pixels/second. */
  kick(player, dx, dy, power, { lift = false } = {}) {
    const len = Math.hypot(dx, dy) || 1;
    this.vx = (dx / len) * power + player.vx * 0.25;
    this.vy = (dy / len) * power + player.vy * 0.25;
    const s = this.speed;
    if (s > BALL_MAX_SPEED) {
      this.vx = (this.vx / s) * BALL_MAX_SPEED;
      this.vy = (this.vy / s) * BALL_MAX_SPEED;
    }
    if (lift) {
      this.liftAge = 0;
      this.liftTime = SHOT_LIFT_TIME;
    }
    this.lastTouch = player;
  }

  /** Nudge the ball along while a player dribbles it. */
  dribble(player) {
    this.vx = player.vx * 0.92;
    this.vy = player.vy * 0.92;
  }

  /**
   * Advance the ball one step. Returns 'home-goal', 'away-goal' or null.
   * Walls bounce; the two goal mouths are gaps in the end walls, and the
   * posts at each mouth corner are small circles the ball bounces off.
   */
  update(dt) {
    const drag = Math.exp(-BALL_FRICTION * dt);
    this.vx *= drag;
    this.vy *= drag;
    if (this.speed < 8) {
      this.vx = 0;
      this.vy = 0;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.spin += this.speed * dt * 0.02;

    if (this.liftTime > 0) {
      this.liftAge += dt;
      const t = Math.min(this.liftAge / this.liftTime, 1);
      this.lift = SHOT_LIFT_HEIGHT * Math.sin(Math.PI * t);
      if (t >= 1) {
        this.lift = 0;
        this.liftTime = 0;
      }
    }

    const top = PITCH.y + BALL_RADIUS;
    const bottom = PITCH.y + PITCH.h - BALL_RADIUS;
    if (this.y < top) {
      this.y = top;
      this.vy = Math.abs(this.vy);
    } else if (this.y > bottom) {
      this.y = bottom;
      this.vy = -Math.abs(this.vy);
    }

    const mouthTop = PITCH.y + PITCH.h / 2 - GOAL.mouth / 2;
    const mouthBottom = PITCH.y + PITCH.h / 2 + GOAL.mouth / 2;
    const inMouth = this.y > mouthTop && this.y < mouthBottom;

    // Goal posts: bounce off the little circles at each mouth corner.
    for (const px of [PITCH.x, PITCH.x + PITCH.w]) {
      for (const py of [mouthTop, mouthBottom]) {
        const dx = this.x - px;
        const dy = this.y - py;
        const d = Math.hypot(dx, dy);
        const min = BALL_RADIUS + GOAL.post;
        if (d > 0 && d < min) {
          const nx = dx / d;
          const ny = dy / d;
          this.x = px + nx * min;
          this.y = py + ny * min;
          const dot = this.vx * nx + this.vy * ny;
          if (dot < 0) {
            this.vx -= 2 * dot * nx;
            this.vy -= 2 * dot * ny;
          }
        }
      }
    }

    const left = PITCH.x + BALL_RADIUS;
    const right = PITCH.x + PITCH.w - BALL_RADIUS;
    if (this.x < left) {
      if (inMouth) return 'away-goal';
      this.x = left;
      this.vx = Math.abs(this.vx);
    } else if (this.x > right) {
      if (inMouth) return 'home-goal';
      this.x = right;
      this.vx = -Math.abs(this.vx);
    }
    return null;
  }
}
