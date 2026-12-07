// config.js — every tunable number for Kickoff Clash lives here, in one place.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  // Pitch rectangle (the crowd stands sit above it).
  pitch: { x: 50, y: 100, w: 1180, h: 580 },
  goalDepth: 34,
  goalHalf: 62, // half-height of the goal mouth
  matchSeconds: 120, // a short 2-minute match
  playerRadius: 15,
  ballRadius: 9,
  baseSpeed: 205, // px per second, walking with the ball
  sprintSpeed: 295,
  dribbleFactor: 0.86,
  staminaMax: 100,
  staminaDrain: 26, // per second while sprinting
  staminaRegen: 15, // per second while not sprinting
  ballFriction: 0.62, // ground ball slows by this fraction per second
  passSpeed: 520,
  shotSpeed: 780,
  shotChargeMax: 0.9, // seconds of hold for a full-power shot
  tackleRadius: 26,
  tackleCooldown: 0.9,
  goalCelebrateSeconds: 2.6,
  kickoffPauseSeconds: 1.2,
  teams: {
    home: { name: 'REDS', short: 'RED', kit: '#e33b2f', trim: '#ffffff', attackDir: 1 },
    away: { name: 'BLUES', short: 'BLU', kit: '#2456d6', trim: '#ffd23f', attackDir: -1 },
  },
};
