// Quorble Cup — render.js
// One job: everything the eye sees — the striped pitch, the goals and
// nets, the crowd, the players and the ball, the scoreboard and clock,
// and the title, goal and full-time screens. All art is drawn in code.

import { CROWD, GOAL, PITCH, VIEW } from './config.js';

const STRIPES = ['#3da35d', '#379654'];
const LINE = 'rgba(255,255,255,0.85)';
const CROWD_DOT_R = 3;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  /** Paint one whole frame from the match state the main loop hands over. */
  draw(state) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    this.drawStands(state, CROWD.topBand.y);
    this.drawPitch();
    this.drawGoals(state);
    this.drawStands(state, CROWD.bottomBand.y);
    for (const p of [...state.squads.home, ...state.squads.away]) this.drawPlayer(state, p);
    this.drawBall(state);
    this.drawAim(state);
    this.drawScoreboard(state);
    if (state.phase === 'title') this.drawTitle(state);
    else if (state.phase === 'goal') this.drawGoalBanner(state);
    else if (state.phase === 'fulltime') this.drawFullTime(state);
    else if (state.phase === 'paused') this.drawPaused();
    else if (state.phase === 'kickoff') this.drawKickoffHint(state);
  }

  drawStands(state, bandY) {
    const ctx = this.ctx;
    ctx.fillStyle = '#232a3d';
    ctx.fillRect(0, bandY, VIEW.width, CROWD.topBand.h + 6);
    const jump = state.phase === 'goal' ? 1 : 0;
    for (let i = 0; i < CROWD.cols; i++) {
      const rng = state.crowdRng;
      const x = 8 + (i / CROWD.cols) * (VIEW.width - 16) + rng.offsets[i % rng.offsets.length];
      const y = bandY + 8 + rng.rows[i % rng.rows.length] * 26;
      const bounce = jump ? Math.abs(Math.sin(state.time * 9 + i * 0.7)) * 7 : 0;
      ctx.fillStyle = CROWD.palette[i % CROWD.palette.length];
      ctx.beginPath();
      ctx.arc(x, y - bounce, CROWD_DOT_R, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPitch() {
    const ctx = this.ctx;
    // Mow stripes across the grass.
    const stripeW = PITCH.w / 12;
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = STRIPES[i % 2];
      ctx.fillRect(PITCH.x + i * stripeW, PITCH.y, stripeW + 1, PITCH.h);
    }
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2;
    // Boundary.
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
    ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = LINE;
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 3, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes at both ends.
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(Math.min(x0, x0 + dir * 118), PITCH.y + 74, 118, PITCH.h - 148);
      ctx.strokeRect(Math.min(x0, x0 + dir * 52), PITCH.y + 128, 52, PITCH.h - 256);
      ctx.beginPath();
      ctx.arc(x0 + dir * 82, PITCH.y + PITCH.h / 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Corner arcs.
      ctx.beginPath();
      ctx.arc(x0, PITCH.y, 10, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x0, PITCH.y + PITCH.h, 10, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : -Math.PI / 2);
      ctx.stroke();
    }
  }

  drawGoals(state) {
    const ctx = this.ctx;
    const cy = PITCH.y + PITCH.h / 2;
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
      const dir = side === 0 ? -1 : 1;
      // Net: pale mesh fading into the dark behind the line.
      ctx.fillStyle = 'rgba(226,232,240,0.16)';
      ctx.fillRect(Math.min(x0, x0 + dir * GOAL.depth), cy - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
      ctx.strokeStyle = 'rgba(226,232,240,0.5)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const nx = x0 + (dir * GOAL.depth * i) / 4;
        ctx.beginPath();
        ctx.moveTo(nx, cy - GOAL.mouth / 2);
        ctx.lineTo(nx, cy + GOAL.mouth / 2);
        ctx.stroke();
      }
      for (let i = 1; i < 5; i++) {
        const ny = cy - GOAL.mouth / 2 + (GOAL.mouth * i) / 5;
        ctx.beginPath();
        ctx.moveTo(x0, ny);
        ctx.lineTo(x0 + dir * GOAL.depth, ny);
        ctx.stroke();
      }
      // Posts and crossbar.
      ctx.strokeStyle = '#f8f9fa';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x0, cy - GOAL.mouth / 2);
      ctx.lineTo(x0 + dir * GOAL.depth, cy - GOAL.mouth / 2);
      ctx.lineTo(x0 + dir * GOAL.depth, cy + GOAL.mouth / 2);
      ctx.lineTo(x0, cy + GOAL.mouth / 2);
      ctx.stroke();
      for (const py of [cy - GOAL.mouth / 2, cy + GOAL.mouth / 2]) {
        ctx.fillStyle = '#f8f9fa';
        ctx.beginPath();
        ctx.arc(x0, py, GOAL.post, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    void state;
  }

  drawPlayer(state, p) {
    const ctx = this.ctx;
    const controlled = state.controlled === p;
    const diving = p.dive > 0;
    const r = 11 + (diving ? p.dive * 4 : 0);

    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + 9, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    // Controlled-player ring.
    if (controlled) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Body: kit circle with trim ring, face, and shirt number.
    ctx.fillStyle = p.team.kit;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.team.kitTrim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r - 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 2, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y + 5);

    // Name tag under the controlled player, stamina bar under that.
    if (controlled) {
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 3;
      ctx.strokeText(p.name, p.x, p.y - r - 10);
      ctx.fillText(p.name, p.x, p.y - r - 10);
      const bw = 34;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(p.x - bw / 2, p.y + r + 4, bw, 4);
      ctx.fillStyle = p.stamina > 30 ? '#7bd389' : '#ef476f';
      ctx.fillRect(p.x - bw / 2, p.y + r + 4, bw * (p.stamina / 100), 4);
    }
  }

  drawBall(state) {
    const ctx = this.ctx;
    const b = state.ball;
    const groundY = b.y;
    const ballY = b.y - b.lift;
    // Ground shadow shrinks and fades as the ball rises.
    const shrink = 1 - Math.min(b.lift / 40, 0.55);
    ctx.fillStyle = `rgba(0,0,0,${0.3 * shrink})`;
    ctx.beginPath();
    ctx.ellipse(b.x, groundY + 6, 8 * shrink, 3.2 * shrink, 0, 0, Math.PI * 2);
    ctx.fill();
    // The ball: white with a dark pentagon and spin seams, so it reads at speed.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, ballY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath();
    ctx.arc(b.x, ballY, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(27,27,27,0.7)';
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = b.spin + (i * Math.PI * 2) / 3;
      ctx.moveTo(b.x + Math.cos(a) * 2.6, ballY + Math.sin(a) * 2.6);
      ctx.lineTo(b.x + Math.cos(a) * 6.4, ballY + Math.sin(a) * 6.4);
    }
    ctx.stroke();
  }

  drawAim(state) {
    if (state.phase !== 'play' || !state.input.mouseInside) return;
    const ctx = this.ctx;
    const p = state.controlled;
    if (!p) return;
    const dx = state.input.mouseX - p.x;
    const dy = state.input.mouseY - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) return;
    const ux = dx / d;
    const uy = dy / d;
    ctx.strokeStyle = 'rgba(255,209,102,0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(p.x + ux * 18, p.y + uy * 18);
    ctx.lineTo(p.x + ux * 52, p.y + uy * 52);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawScoreboard(state) {
    const ctx = this.ctx;
    const w = 460;
    const h = 40;
    const x = (VIEW.width - w) / 2;
    const y = 6;
    ctx.fillStyle = 'rgba(16,20,32,0.88)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#ff8a7a';
    ctx.textAlign = 'right';
    ctx.fillText(state.squads.home[0].team.short, x + 118, y + h / 2);
    ctx.fillStyle = '#8fb8ff';
    ctx.textAlign = 'left';
    ctx.fillText(state.squads.away[0].team.short, x + w - 118, y + h / 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${state.score.home}  –  ${state.score.away}`, x + w / 2, y + h / 2 + 1);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'right';
    ctx.fillText(state.clockText, x + w - 14, y + h / 2);
  }

  _panel(x, y, w, h) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(12,16,28,0.82)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  _title(text, y, size, color) {
    const ctx = this.ctx;
    ctx.font = `bold ${size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.strokeText(text, VIEW.width / 2, y);
    ctx.fillStyle = color;
    ctx.fillText(text, VIEW.width / 2, y);
  }

  drawTitle(state) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(10,14,24,0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    this._panel(300, 92, 680, 296);
    this._title('QUORBLE CUP', 150, 58, '#ffd166');
    ctx.font = '16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8ecf4';
    ctx.fillText('Ember Quorbs  vs  Azure Quorbs  ·  5-a-side  ·  2 minutes', 640, 196);
    ctx.fillStyle = '#b9c2d4';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('WASD / arrows — move     Shift — sprint     Space — shoot', 640, 236);
    ctx.fillText('Click — kick toward the mouse (pass if a mate is there)     X — pass', 640, 262);
    ctx.fillText('Tab — switch player     R — restart     M — mute', 640, 288);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    const pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillText('Click or press Enter to kick off', 640, 340);
    ctx.globalAlpha = 1;
  }

  drawGoalBanner(state) {
    this._title('GOAL!', 150, 64, '#ffd166');
    const ctx = this.ctx;
    const scorer = state.lastScorer;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    const line = scorer ? `${scorer.name} scores for ${scorer.team.name}!` : 'A goal!';
    ctx.strokeText(line, VIEW.width / 2, 196);
    ctx.fillText(line, VIEW.width / 2, 196);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${state.score.home}  –  ${state.score.away}`, VIEW.width / 2, 236);
  }

  drawKickoffHint(state) {
    const ctx = this.ctx;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    const text = state.kickoffCount > 0.45 ? 'KICK OFF!' : 'Get ready…';
    ctx.strokeText(text, VIEW.width / 2, 150);
    ctx.fillText(text, VIEW.width / 2, 150);
  }

  drawFullTime(state) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(10,14,24,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    this._panel(330, 78, 620, 324);
    this._title('FULL TIME', 132, 46, '#ffd166');
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${state.squads.home[0].team.name}  ${state.score.home} – ${state.score.away}  ${state.squads.away[0].team.name}`, 640, 192);
    const winner =
      state.score.home > state.score.away
        ? 'Ember Quorbs take the Quorble Cup!'
        : state.score.away > state.score.home
          ? 'Azure Quorbs take the Quorble Cup!'
          : 'Honours even — a Quorble Cup classic!';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#e8ecf4';
    ctx.fillText(winner, 640, 232);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = '#b9c2d4';
    if (state.scorers.length === 0) {
      ctx.fillText('No goals — defences on top all match.', 640, 268);
    } else {
      ctx.fillText('Goals:', 640, 268);
      state.scorers.slice(0, 5).forEach((s, i) => {
        ctx.fillText(`${s.minute}′  ${s.name} (${s.teamShort})`, 640, 292 + i * 20);
      });
    }
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('Press R to play again', 640, 372);
  }

  drawPaused() {
    this._panel(490, 190, 300, 100);
    this._title('PAUSED', 240, 34, '#ffffff');
    const ctx = this.ctx;
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b9c2d4';
    ctx.fillText('Press P to resume', 640, 268);
  }
}
