// Quorble Cup — main.js
// One job: run the match. Owns the game loop, the phase machine
// (title → kickoff → play → goal → kickoff … → full time), the clock,
// goals, player switching, and the kick/pass/shoot the mouse asks for.

import { Ball } from './ball.js';
import { CROWD, GOAL_BANNER_SECONDS, KICKOFF_PAUSE_SECONDS, MATCH_SECONDS, PASS_SPEED, PITCH, PLAYER_RADIUS, SHOT_SPEED, VIEW } from './config.js';
import { Input } from './input.js';
import { dribbleCheck, laneIsClear, makeSquads, nearestOutfield, placeForKickoff, separatePlayers, stepAiPlayer, stepHumanPlayer } from './players.js';
import { mulberry32 } from './random.js';
import { Renderer } from './render.js';
import { applyShotPreset } from './shots.js';
import { SoundBank } from './sound.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

// Fit the 1280x480 pitch into the window without stretching it.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

const rng = mulberry32(seed);
const crowdRng = {
  offsets: Array.from({ length: 64 }, () => (rng() - 0.5) * 8),
  rows: Array.from({ length: 64 }, () => rng()),
};

const state = {
  phase: 'title', // title | kickoff | play | goal | fulltime | paused
  time: 0,
  clock: MATCH_SECONDS,
  score: { home: 0, away: 0 },
  scorers: [],
  lastScorer: null,
  goalTimer: 0,
  kickoffCount: 0,
  ball: new Ball(),
  squads: makeSquads(),
  controlled: null,
  homeChaser: null,
  awayChaser: null,
  crowdRng,
  input: null,
  sound: new SoundBank(),
  get clockText() {
    const total = Math.max(0, Math.ceil(this.clock));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  },
};

const input = new Input(canvas);
state.input = input;
const renderer = new Renderer(canvas);

placeForKickoff(state.squads);
state.controlled = state.squads.home[4];
state.ball.reset(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);

if (shot) {
  applyShotPreset(state, shot);
  // Presets are stills: freeze the world so the screenshot is stable.
  state.frozen = true;
}

/** Switch human control to the home outfielder nearest the ball. */
function autoSwitchControl() {
  const next = nearestOutfield(state.squads.home, state.ball, state.controlled);
  if (next) state.controlled = next;
}

/** The human kicks: toward the mouse, passing when a mate is on the aim. */
function humanKick(power, { lift = false } = {}) {
  const p = state.controlled;
  if (!p || p.kickCooldown > 0) return;
  const b = state.ball;
  if (Math.hypot(b.x - p.x, b.y - p.y) > 34) return;
  const dx = input.mouseX - b.x;
  const dy = input.mouseY - b.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;

  // A mate within a narrow cone of the aim, with a clear lane, gets a pass.
  let bestMate = null;
  let bestAngle = 0.21; // ~12 degrees
  for (const mate of state.squads.home) {
    if (mate === p || mate.isKeeper) continue;
    const mx = mate.x - b.x;
    const my = mate.y - b.y;
    const md = Math.hypot(mx, my);
    if (md < 20 || md > 460) continue;
    const dot = (mx * ux + my * uy) / md;
    const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
    if (angle < bestAngle && laneIsClear(b, mate, state.squads.away)) {
      bestAngle = angle;
      bestMate = mate;
    }
  }
  if (bestMate) {
    const d = Math.hypot(bestMate.x - b.x, bestMate.y - b.y);
    b.kick(p, bestMate.x - b.x, bestMate.y - b.y, Math.min(PASS_SPEED + d * 0.4, 560));
    state.sound.kick(false);
    p.kickCooldown = 0.5;
    return;
  }
  b.kick(p, ux, uy, power, { lift });
  state.sound.kick(true);
  p.kickCooldown = 0.6;
}

/** A plain pass to the most advanced open mate. */
function humanPass() {
  const p = state.controlled;
  if (!p || p.kickCooldown > 0) return;
  const b = state.ball;
  if (Math.hypot(b.x - p.x, b.y - p.y) > 34) return;
  let bestMate = null;
  let bestScore = -Infinity;
  for (const mate of state.squads.home) {
    if (mate === p || mate.isKeeper) continue;
    const forward = mate.x - p.x;
    if (forward < -30) continue;
    if (!laneIsClear(b, mate, state.squads.away)) continue;
    const score = forward - Math.hypot(mate.x - b.x, mate.y - b.y) * 0.3;
    if (score > bestScore) {
      bestScore = score;
      bestMate = mate;
    }
  }
  if (bestMate) {
    const d = Math.hypot(bestMate.x - b.x, bestMate.y - b.y);
    b.kick(p, bestMate.x - b.x, bestMate.y - b.y, Math.min(PASS_SPEED + d * 0.4, 560));
    state.sound.kick(false);
    p.kickCooldown = 0.5;
  }
}

function minuteStamp() {
  const played = MATCH_SECONDS - state.clock;
  const minute = Math.min(89, Math.floor(played / (MATCH_SECONDS / 90)) + 1);
  return `${minute}'`;
}

function onGoal(side) {
  const scorer = state.ball.lastTouch;
  if (side === 'home-goal') {
    state.score.home += 1;
    if (scorer) state.scorers.push({ name: scorer.name, teamShort: 'EMBER', minute: minuteStamp() });
  } else {
    state.score.away += 1;
    if (scorer) state.scorers.push({ name: scorer.name, teamShort: 'AZURE', minute: minuteStamp() });
  }
  state.lastScorer = scorer;
  state.phase = 'goal';
  state.goalTimer = GOAL_BANNER_SECONDS;
  state.sound.goalCheer();
}

function startKickoff() {
  placeForKickoff(state.squads);
  state.ball.reset(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
  state.controlled = state.squads.home[4];
  state.phase = 'kickoff';
  state.kickoffCount = KICKOFF_PAUSE_SECONDS;
}

function startMatch() {
  state.score = { home: 0, away: 0 };
  state.scorers = [];
  state.lastScorer = null;
  state.clock = MATCH_SECONDS;
  state.sound.unlock();
  state.sound.whistle(1);
  startKickoff();
}

function endMatch() {
  state.phase = 'fulltime';
  state.sound.whistle(2);
}

function stepPlay(dt) {
  const b = state.ball;
  const control = {
    ball: b,
    squads: state.squads,
    homeChaser: state.homeChaser,
    awayChaser: state.awayChaser,
    onKick: (kind) => {
      state.sound.kick(kind === 'shot');
    },
  };

  // Who chases on each side, refreshed every frame.
  state.homeChaser = nearestOutfield(state.squads.home, b, state.homeChaser);
  state.awayChaser = nearestOutfield(state.squads.away, b, state.awayChaser);

  // Human player.
  stepHumanPlayer(state.controlled, input, dt);
  if (input.kickQueued) {
    humanKick(SHOT_SPEED, { lift: true });
    input.kickQueued = false;
  }
  if (input.passQueued) {
    humanPass();
    input.passQueued = false;
  }
  if (input.switchQueued) {
    autoSwitchControl();
    input.switchQueued = false;
  }

  // Everyone else thinks.
  for (const p of state.squads.home) {
    if (p === state.controlled) continue;
    stepAiPlayer(p, control, dt);
  }
  for (const p of state.squads.away) stepAiPlayer(p, control, dt);

  // The ball and its dribbles.
  for (const p of [...state.squads.home, ...state.squads.away]) dribbleCheck(p, b);
  separatePlayers(state.squads);
  const goal = b.update(dt);
  if (goal) {
    onGoal(goal);
    return;
  }

  // If the other side wins the ball, hand control to our nearest player.
  if (b.lastTouch && !b.lastTouch.home && state.controlled) {
    const nearest = nearestOutfield(state.squads.home, b, state.controlled);
    if (nearest && nearest !== state.controlled && Math.hypot(nearest.x - b.x, nearest.y - b.y) < 120) {
      state.controlled = nearest;
    }
  }

  // The clock only runs while the ball is live.
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    endMatch();
  }
}

function step(dt) {
  state.time += dt;

  if (input.muteQueued) {
    state.sound.toggleMute();
    input.muteQueued = false;
  }

  const click = input.takeClick();
  if (click) {
    state.sound.unlock();
    if (state.phase === 'title') {
      state.sound.click();
      startMatch();
    } else if (state.phase === 'fulltime') {
      // Clicking the panel restarts; clicking the pitch does nothing.
    } else if (state.phase === 'play') {
      // Clicking a teammate takes control of them.
      let best = null;
      let bestD = PLAYER_RADIUS + 14;
      for (const mate of state.squads.home) {
        const d = Math.hypot(mate.x - click.x, mate.y - click.y);
        if (d < bestD) {
          bestD = d;
          best = mate;
        }
      }
      if (best) state.controlled = best;
    }
  }

  if (input.confirmQueued) {
    input.confirmQueued = false;
    state.sound.unlock();
    if (state.phase === 'title' || state.phase === 'fulltime') {
      state.sound.click();
      startMatch();
    }
  }
  if (input.restartQueued) {
    input.restartQueued = false;
    if (state.phase !== 'title') {
      state.sound.click();
      startMatch();
    }
  }
  if (input.pauseQueued) {
    input.pauseQueued = false;
    if (state.phase === 'play') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'play';
  }

  if (state.frozen) {
    input.clearQueues();
    return;
  }

  switch (state.phase) {
    case 'kickoff':
      state.kickoffCount -= dt;
      if (state.kickoffCount <= 0) {
        state.phase = 'play';
        state.sound.whistle(1);
      }
      break;
    case 'play':
      stepPlay(dt);
      break;
    case 'goal':
      state.goalTimer -= dt;
      state.ball.update(dt * 0.2); // the ball settles in the net
      if (state.goalTimer <= 0) startKickoff();
      break;
    default:
      break;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  step(dt);
  renderer.draw(state);
  requestAnimationFrame(frame);
}

// A small test hook for automated play-testing: read the match state, or
// nudge the ball and clock, without touching the game itself.
window.__quorble = {
  state,
  setClock(seconds) {
    state.clock = seconds;
  },
  placeBall(x, y) {
    state.ball.reset(x, y);
  },
  startMatch,
};

requestAnimationFrame(frame);
