// Quorble Cup — config.js
// One job: every tunable number and name in the game, so the rest of the
// code reads like the rules of the sport instead of a pile of literals.

export const VIEW = { width: 1280, height: 480 };

// The pitch sits between two crowd bands; the goals hang off its ends.
export const PITCH = { x: 70, y: 56, w: 1140, h: 368 };
export const GOAL = { mouth: 116, depth: 30, post: 5 };
export const GOAL_LINE_LEFT = PITCH.x;
export const GOAL_LINE_RIGHT = PITCH.x + PITCH.w;

export const MATCH_SECONDS = 120; // two-minute match, clock counts down
export const BALL_RADIUS = 7;
export const PLAYER_RADIUS = 11;
export const KICK_REACH = 30;

export const WALK_SPEED = 178;
export const SPRINT_SPEED = 246;
export const BALL_FRICTION = 1.05; // exponential drag per second
export const BALL_MAX_SPEED = 820;
export const PASS_SPEED = 430;
export const SHOT_SPEED = 660;
export const SHOT_LIFT_TIME = 0.34; // seconds the ball spends visibly rising
export const SHOT_LIFT_HEIGHT = 20;

// Stamina: sprint drains, everything else refills.
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 30;
export const STAMINA_REGEN = 16;
export const STAMINA_MIN_SPRINT = 15;

export const GOAL_BANNER_SECONDS = 1.9;
export const KICKOFF_PAUSE_SECONDS = 0.9;

export const HOME = {
  key: 'home',
  name: 'Ember Quorbs',
  short: 'EMBER',
  kit: '#e8483f',
  kitTrim: '#ffd166',
  skin: '#f2c89b',
  attacksRight: true,
};

export const AWAY = {
  key: 'away',
  name: 'Azure Quorbs',
  short: 'AZURE',
  kit: '#2f7fe0',
  kitTrim: '#bfe3ff',
  skin: '#8a5a3b',
  attacksRight: false,
};

// Invented player names, one per shirt. Index 0 is the goalkeeper.
export const HOME_SQUAD = ['Varn', 'Zib', 'Norv', 'Pell', 'Quix'];
export const AWAY_SQUAD = ['Yul', 'Tesk', 'Bril', 'Odo', 'Fenn'];

// Formation spots as fractions of the pitch (x across, y down), from the
// point of view of a team attacking right. Away spots are mirrored.
export const FORMATION = [
  { x: 0.045, y: 0.5 }, // goalkeeper
  { x: 0.22, y: 0.28 }, // defender
  { x: 0.22, y: 0.72 }, // defender
  { x: 0.44, y: 0.5 }, // midfielder
  { x: 0.62, y: 0.5 }, // forward
];

export const CROWD = {
  topBand: { y: 6, h: 40 },
  bottomBand: { y: 434, h: 40 },
  cols: 96,
  palette: ['#ffd166', '#ef476f', '#06d6a0', '#f8f9fa', '#ff9f1c', '#7bd389'],
};

export const SOUND = { enabled: true };
