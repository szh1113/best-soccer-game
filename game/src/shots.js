// Quorble Cup — shots.js
// One job: the deterministic screenshot presets. ?shot=start|play|goal|end
// (with ?seed=N) poses the match so each screenshot is a real render of
// the game code — kickoff, live play, a goal, and full time.

import { GOAL, MATCH_SECONDS, PITCH } from './config.js';
import { placeForKickoff } from './players.js';

/** Apply a screenshot preset to a fresh match state. Returns the phase. */
export function applyShotPreset(state, shot) {
  const { squads, ball } = state;
  placeForKickoff(squads);
  state.score = { home: 0, away: 0 };
  state.scorers = [];
  state.lastScorer = null;
  state.goalTimer = 0;

  if (shot === 'start') {
    state.clock = MATCH_SECONDS;
    state.phase = 'kickoff';
    state.kickoffCount = 0.9;
    ball.reset(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
    state.controlled = squads.home[4]; // the forward, on the ball
    return state.phase;
  }

  if (shot === 'play') {
    state.clock = 72; // 01:12 left, second half of the action
    state.phase = 'play';
    state.score = { home: 1, away: 0 };
    state.scorers = [{ name: 'Quix', teamShort: 'EMBER', minute: "34'" }];
    // Attack in full flow: the forward has the ball near the box, the
    // keeper is out, a defender is closing in, a shot is rising.
    const fwd = squads.home[4];
    fwd.x = PITCH.x + PITCH.w * 0.78;
    fwd.y = PITCH.y + PITCH.h * 0.42;
    ball.reset(fwd.x + 26, fwd.y + 6);
    ball.kick(fwd, 1, -0.12, 620, { lift: true });
    ball.liftAge = 0.12;
    ball.liftTime = 0.34;
    const keeper = squads.away[0];
    keeper.x = PITCH.x + PITCH.w - 20;
    keeper.y = PITCH.y + PITCH.h * 0.42;
    keeper.dive = 0.7;
    squads.away[1].x = PITCH.x + PITCH.w * 0.7;
    squads.away[1].y = PITCH.y + PITCH.h * 0.3;
    squads.away[2].x = PITCH.x + PITCH.w * 0.66;
    squads.away[2].y = PITCH.y + PITCH.h * 0.62;
    squads.home[3].x = PITCH.x + PITCH.w * 0.62;
    squads.home[3].y = PITCH.y + PITCH.h * 0.55;
    squads.home[1].x = PITCH.x + PITCH.w * 0.5;
    squads.home[1].y = PITCH.y + PITCH.h * 0.25;
    state.controlled = fwd;
    return state.phase;
  }

  if (shot === 'goal') {
    state.clock = 58;
    state.phase = 'goal';
    state.goalTimer = 1.2;
    state.score = { home: 2, away: 0 };
    state.scorers = [
      { name: 'Quix', teamShort: 'EMBER', minute: "34'" },
      { name: 'Pell', teamShort: 'EMBER', minute: "61'" },
    ];
    state.lastScorer = squads.home[3];
    // The ball is in the net; the scorer runs toward the corner.
    ball.reset(PITCH.x + PITCH.w + GOAL.depth - 6, PITCH.y + PITCH.h / 2 - 8);
    ball.vx = 0;
    ball.vy = 0;
    const scorer = squads.home[3];
    scorer.x = PITCH.x + PITCH.w * 0.82;
    scorer.y = PITCH.y + PITCH.h * 0.3;
    squads.home[4].x = PITCH.x + PITCH.w * 0.74;
    squads.home[4].y = PITCH.y + PITCH.h * 0.55;
    const keeper = squads.away[0];
    keeper.x = PITCH.x + PITCH.w - 14;
    keeper.y = PITCH.y + PITCH.h * 0.62;
    keeper.dive = 1;
    state.controlled = scorer;
    return state.phase;
  }

  if (shot === 'end') {
    state.clock = 0;
    state.phase = 'fulltime';
    state.score = { home: 3, away: 1 };
    state.scorers = [
      { name: 'Quix', teamShort: 'EMBER', minute: "34'" },
      { name: 'Pell', teamShort: 'EMBER', minute: "61'" },
      { name: 'Bril', teamShort: 'AZURE', minute: "77'" },
      { name: 'Norv', teamShort: 'EMBER', minute: "89'" },
    ];
    ball.reset(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
    state.controlled = squads.home[4];
    return state.phase;
  }

  return state.phase;
}
