// state.js — the match state: teams, players, ball, clock, phases, goals.
import { CONFIG } from './config.js';

// Formation anchors, as fractions of the pitch (x along the pitch, y across it).
// Each team: goalkeeper, two defenders, two forwards. Home attacks right (+1).
const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.50, num: 1 },
  { role: 'DF', x: 0.24, y: 0.26, num: 2 },
  { role: 'DF', x: 0.24, y: 0.74, num: 3 },
  { role: 'FW', x: 0.44, y: 0.32, num: 9 },
  { role: 'FW', x: 0.44, y: 0.68, num: 10 },
];

export function makePlayer(team, slot, pitch) {
  const dir = CONFIG.teams[team].attackDir;
  const fx = dir === 1 ? slot.x : 1 - slot.x;
  return {
    team,
    role: slot.role,
    num: slot.num,
    x: pitch.x + fx * pitch.w,
    y: pitch.y + slot.y * pitch.h,
    vx: 0,
    vy: 0,
    homeX: pitch.x + fx * pitch.w,
    homeY: pitch.y + slot.y * pitch.h,
    stamina: CONFIG.staminaMax,
    tackleTimer: 0,
    pressTimer: 0, // cooldown between tackle lunges
    lungeTimer: 0, // while > 0 the defender is lunging at the carrier
    diveTimer: 0,
    diveDir: 0,
    diveTargetY: 0, // the height the keeper is diving to — never overshoots it
    holdTimer: 0, // how long the keeper has held the ball before punting
    celebrateTimer: 0,
    faceX: dir,
    faceY: 0,
  };
}

export function createMatch() {
  const pitch = CONFIG.pitch;
  const match = {
    phase: 'menu', // menu | play | goal | fulltime
    score: { home: 0, away: 0 },
    clock: CONFIG.matchSeconds,
    phaseTimer: 0,
    shieldTimer: 0, // while > 0 the carrier cannot be tackled (kickoff / fresh trap)
    goalScorer: null,
    goalTeam: null,
    message: '',
    crowdExcite: 0.25,
    ball: {
      x: pitch.x + pitch.w / 2,
      y: pitch.y + pitch.h / 2,
      z: 0,
      vz: 0,
      vx: 0,
      vy: 0,
      owner: null, // the player dribbling, or null when loose
      lastTouch: 'home',
      trail: [],
    },
    players: [],
    controlled: null, // the player the human drives
  };
  for (const team of ['home', 'away']) {
    for (const slot of FORMATION) match.players.push(makePlayer(team, slot, pitch));
  }
  return match;
}

export function teamPlayers(match, team) {
  return match.players.filter((p) => p.team === team);
}

export function opponentOf(team) {
  return team === 'home' ? 'away' : 'home';
}

// Put everyone back on their formation spots for a kickoff. `kickingTeam` restarts.
export function resetKickoff(match, kickingTeam) {
  const pitch = CONFIG.pitch;
  for (const p of match.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.stamina = CONFIG.staminaMax;
    p.tackleTimer = 0;
    p.diveTimer = 0;
    p.celebrateTimer = 0;
  }
  const ball = match.ball;
  ball.x = pitch.x + pitch.w / 2;
  ball.y = pitch.y + pitch.h / 2;
  ball.z = 0;
  ball.vz = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.trail = [];
  const kicker = teamPlayers(match, kickingTeam).find((p) => p.role === 'FW');
  ball.owner = kicker;
  ball.lastTouch = kickingTeam;
  match.controlled = teamPlayers(match, 'home').find((p) => p.role === 'FW');
  match.phase = 'play';
  match.phaseTimer = CONFIG.kickoffPauseSeconds;
  match.shieldTimer = 1.5; // the kickoff carrier gets a moment to play
  match.message = kickingTeam === 'home' ? 'KICK OFF — REDS' : 'KICK OFF — BLUES';
}

export function startMatch(match) {
  match.score.home = 0;
  match.score.away = 0;
  match.clock = CONFIG.matchSeconds;
  match.goalScorer = null;
  match.goalTeam = null;
  match.crowdExcite = 0.3;
  resetKickoff(match, 'home');
}

export function awardGoal(match, team) {
  if (team === 'home') match.score.home += 1;
  else match.score.away += 1;
  match.goalTeam = team;
  match.goalScorer = match.ball.lastTouch === team ? match.ball.owner : null;
  match.phase = 'goal';
  match.phaseTimer = CONFIG.goalCelebrateSeconds;
  match.crowdExcite = 1;
  match.message = 'GOOOL!';
  // The ball rests in the net: stop it dead so the goal is counted once.
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.vz = 0;
  match.ball.z = 0;
  match.ball.owner = null;
  const scorer = teamPlayers(match, team).find((p) => p.role === 'FW');
  if (scorer) scorer.celebrateTimer = CONFIG.goalCelebrateSeconds;
}

export function endMatch(match) {
  match.phase = 'fulltime';
  match.phaseTimer = 0;
  match.clock = 0;
  match.ball.owner = null;
  match.message = 'FULL TIME';
}
