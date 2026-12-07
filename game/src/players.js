// Quorble Cup — players.js
// One job: the ten players — where they stand, how they move, who the
// human controls, and the AI that chases, supports, passes, shoots and
// keeps goal for both sides.

import {
  AWAY,
  AWAY_SQUAD,
  BALL_RADIUS,
  FORMATION,
  GOAL,
  HOME,
  HOME_SQUAD,
  KICK_REACH,
  PASS_SPEED,
  PITCH,
  PLAYER_RADIUS,
  SHOT_SPEED,
  SPRINT_SPEED,
  STAMINA_DRAIN,
  STAMINA_MAX,
  STAMINA_MIN_SPRINT,
  STAMINA_REGEN,
  WALK_SPEED,
} from './config.js';

export function makePlayer(team, index, name) {
  return {
    team,
    index,
    name,
    number: index + 1,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    stamina: STAMINA_MAX,
    sprinting: false,
    kickCooldown: 0,
    diveCooldown: 0,
    dive: 0, // visual dive stretch, 0..1
    isKeeper: index === 0,
    get home() {
      return team.key === 'home';
    },
  };
}

export function makeSquads() {
  return {
    home: HOME_SQUAD.map((name, i) => makePlayer(HOME, i, name)),
    away: AWAY_SQUAD.map((name, i) => makePlayer(AWAY, i, name)),
  };
}

/** Formation spot for a player, mirrored when the team attacks left. */
export function formationSpot(player) {
  const spot = FORMATION[player.index];
  const fx = player.team.attacksRight ? spot.x : 1 - spot.x;
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + spot.y * PITCH.h };
}

/** Put both squads on their formation spots for a kickoff. */
export function placeForKickoff(squads) {
  for (const team of [squads.home, squads.away]) {
    for (const player of team) {
      const spot = formationSpot(player);
      player.x = spot.x;
      player.y = spot.y;
      player.vx = 0;
      player.vy = 0;
      player.stamina = STAMINA_MAX;
      player.kickCooldown = 0;
      player.dive = 0;
    }
  }
}

function clampToPitch(player) {
  const r = PLAYER_RADIUS;
  player.x = Math.max(PITCH.x + r, Math.min(PITCH.x + PITCH.w - r, player.x));
  player.y = Math.max(PITCH.y + r, Math.min(PITCH.y + PITCH.h - r, player.y));
}

function steerToward(player, tx, ty, dt, speed) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    player.vx *= 0.8;
    player.vy *= 0.8;
    return;
  }
  const want = Math.min(speed, d * 6);
  player.vx = (dx / d) * want;
  player.vy = (dy / d) * want;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  clampToPitch(player);
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The outfield player nearest the ball on a team (with a little stickiness). */
export function nearestOutfield(team, ball, current) {
  let best = null;
  let bestD = Infinity;
  for (const p of team) {
    if (p.isKeeper) continue;
    let d = distance(p, ball);
    if (current && p === current) d -= 25; // stick with the current chaser
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function goalCentre(team) {
  return team.attacksRight
    ? { x: PITCH.x + PITCH.w, y: PITCH.y + PITCH.h / 2 }
    : { x: PITCH.x, y: PITCH.y + PITCH.h / 2 };
}

function ownGoalCentre(team) {
  return team.attacksRight
    ? { x: PITCH.x, y: PITCH.y + PITCH.h / 2 }
    : { x: PITCH.x + PITCH.w, y: PITCH.y + PITCH.h / 2 };
}

/** Is the passing lane from the ball to `target` clear of opponents? */
export function laneIsClear(ball, target, opponents) {
  for (const opp of opponents) {
    const ax = ball.x;
    const ay = ball.y;
    const bx = target.x;
    const by = target.y;
    const abx = bx - ax;
    const aby = by - ay;
    const len2 = abx * abx + aby * aby || 1;
    let t = ((opp.x - ax) * abx + (opp.y - ay) * aby) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = ax + abx * t;
    const cy = ay + aby * t;
    if (Math.hypot(opp.x - cx, opp.y - cy) < PLAYER_RADIUS + 8) return false;
  }
  return true;
}

/**
 * One AI step for a single player. `control` carries the shared match
 * state the AI reads: the ball, both squads, who has the ball, and the
 * current chasers. Human-controlled players are stepped by input instead.
 */
export function stepAiPlayer(player, control, dt) {
  const { ball, squads } = control;
  const mates = player.home ? squads.home : squads.away;
  const foes = player.home ? squads.away : squads.home;
  player.kickCooldown = Math.max(0, player.kickCooldown - dt);
  player.diveCooldown = Math.max(0, player.diveCooldown - dt);
  player.dive = Math.max(0, player.dive - dt * 2.5);

  if (player.isKeeper) {
    stepKeeper(player, control, dt);
    return;
  }

  const chaser = player.home ? control.homeChaser : control.awayChaser;
  const hasBall = distance(player, ball) < KICK_REACH && ball.speed < 260;
  const spot = formationSpot(player);

  if (player === chaser) {
    // Chase the ball, aiming a little ahead of where it is going.
    steerToward(player, ball.x + ball.vx * 0.12, ball.y + ball.vy * 0.12, dt, WALK_SPEED * 1.02);
    if (hasBall && player.kickCooldown <= 0) {
      aiDecideWithBall(player, mates, foes, ball, control);
    }
    return;
  }

  // Support: hold a formation spot, shifted toward the ball and up the
  // pitch when our side has it, back toward our goal when we do not.
  const ourBall = ball.lastTouch && ball.lastTouch.home === player.home;
  const shift = ourBall ? 70 : 34;
  const sx = spot.x + Math.max(-shift, Math.min(shift, (ball.x - spot.x) * 0.22));
  const sy = spot.y + Math.max(-46, Math.min(46, (ball.y - spot.y) * 0.3));
  steerToward(player, sx, sy, dt, WALK_SPEED * 0.82);
}

/** Keeper: hold the line, track the ball, dive at a shot on target. */
function stepKeeper(player, control, dt) {
  const { ball } = control;
  const own = ownGoalCentre(player.team);
  const gx = own.x + (player.team.attacksRight ? 16 : -16);
  const mouthTop = PITCH.y + PITCH.h / 2 - GOAL.mouth / 2;
  const mouthBottom = PITCH.y + PITCH.h / 2 + GOAL.mouth / 2;
  let targetY = Math.max(mouthTop + 10, Math.min(mouthBottom - 10, ball.y));

  // A fast ball heading for our goal: dive for the predicted crossing.
  const incoming =
    (player.team.attacksRight && ball.vx < -260) || (!player.team.attacksRight && ball.vx > 260);
  if (incoming && player.diveCooldown <= 0) {
    const t = (gx - ball.x) / (ball.vx || 1);
    if (t > 0 && t < 0.5) {
      const crossY = ball.y + ball.vy * t;
      if (crossY > mouthTop - 10 && crossY < mouthBottom + 10) {
        targetY = crossY;
        player.dive = 1;
        player.diveCooldown = 1.4;
      }
    }
  }
  const speed = player.dive > 0 ? SPRINT_SPEED : WALK_SPEED * 0.95;
  steerToward(player, gx, targetY, dt, speed);
  // Keepers stay close to their line.
  player.x = gx;
}

/** What an AI player does the moment it reaches a loose ball. */
function aiDecideWithBall(player, mates, foes, ball, control) {
  const target = goalCentre(player.team);
  const distToGoal = distance(player, target);
  const goalAngle = Math.atan2(target.y - player.y, target.x - player.x);

  // Close and roughly central: shoot.
  if (distToGoal < 300 && Math.abs(goalAngle) < 1.1) {
    const aimY = target.y + (Math.random() - 0.5) * 40;
    ball.kick(player, target.x - player.x, aimY - player.y, SHOT_SPEED, { lift: true });
    control.onKick('shot');
    player.kickCooldown = 0.9;
    return;
  }

  // Otherwise pass to the most advanced open mate, or dribble upfield.
  let bestMate = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    if (mate === player || mate.isKeeper) continue;
    const forward = player.team.attacksRight ? mate.x - player.x : player.x - mate.x;
    if (forward < -20) continue;
    if (!laneIsClear(ball, mate, foes)) continue;
    const score = forward - distance(mate, ball) * 0.3;
    if (score > bestScore) {
      bestScore = score;
      bestMate = mate;
    }
  }
  if (bestMate && bestScore > 40) {
    const d = distance(player, bestMate);
    ball.kick(player, bestMate.x - player.x, bestMate.y - player.y, Math.min(PASS_SPEED + d * 0.4, 560));
    control.onKick('pass');
    player.kickCooldown = 0.7;
    return;
  }
  // Dribble: push the ball gently upfield and keep running with it.
  ball.kick(player, target.x - player.x, (target.y - player.y) * 0.4, 190);
  player.kickCooldown = 0.45;
}

/** Move the human-controlled player from the current input state. */
export function stepHumanPlayer(player, input, dt) {
  player.kickCooldown = Math.max(0, player.kickCooldown - dt);
  const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const wantSprint = input.sprint && player.stamina > STAMINA_MIN_SPRINT && (mx !== 0 || my !== 0);
  const speed = wantSprint ? SPRINT_SPEED : WALK_SPEED;
  player.sprinting = wantSprint;
  if (wantSprint) player.stamina = Math.max(0, player.stamina - STAMINA_DRAIN * dt);
  else player.stamina = Math.min(STAMINA_MAX, player.stamina + STAMINA_REGEN * dt);

  const len = Math.hypot(mx, my) || 1;
  player.vx = (mx / len) * speed;
  player.vy = (my / len) * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  clampToPitch(player);
}

/** Keep players from standing on top of each other. */
export function separatePlayers(squads) {
  const all = [...squads.home, ...squads.away];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_RADIUS * 2 - 2;
      if (d > 0 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        clampToPitch(a);
        clampToPitch(b);
      }
    }
  }
}

/** A player close enough to the ball dribbles it along with them. */
export function dribbleCheck(player, ball) {
  if (player.isKeeper) return;
  const d = distance(player, ball);
  if (d < PLAYER_RADIUS + BALL_RADIUS + 2 && ball.speed < 300) {
    // Push the ball just ahead of the player's feet.
    const bx = ball.x - player.x;
    const by = ball.y - player.y;
    const bd = Math.hypot(bx, by) || 1;
    ball.x = player.x + (bx / bd) * (PLAYER_RADIUS + BALL_RADIUS - 1);
    ball.y = player.y + (by / bd) * (PLAYER_RADIUS + BALL_RADIUS - 1);
    ball.dribble(player);
  }
}
