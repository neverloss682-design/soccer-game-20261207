// physics.js — the ball: dribbling, passes that travel, shots that rise,
// tackles, bounces off the touchlines, and goals when it crosses the line.
import { CONFIG } from './config.js';
import { teamPlayers, opponentOf, awardGoal } from './state.js';

export function goalMouthY(pitch) {
  return { top: pitch.y + pitch.h / 2 - CONFIG.goalHalf, bottom: pitch.y + pitch.h / 2 + CONFIG.goalHalf };
}

export function opponentGoalX(match, team) {
  const pitch = CONFIG.pitch;
  return CONFIG.teams[team].attackDir === 1 ? pitch.x + pitch.w : pitch.x;
}

// The carrier dribbles: the ball sits a step ahead of the carrier's facing.
export function dribbleBall(match, carrier) {
  const ball = match.ball;
  const ahead = CONFIG.playerRadius + CONFIG.ballRadius + 3;
  ball.x = carrier.x + carrier.faceX * ahead;
  ball.y = carrier.y + carrier.faceY * ahead;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
}

// Pass to the teammate best aligned with `dirX/dirY` (or toward a click point).
export function passBall(match, from, dirX, dirY) {
  const mates = teamPlayers(match, from.team).filter((p) => p !== from);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const dx = mate.x - from.x;
    const dy = mate.y - from.y;
    const dist = Math.hypot(dx, dy) || 1;
    const align = (dx * dirX + dy * dirY) / dist; // 1 = straight at them
    const score = align * 2 - dist / 900;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return;
  const ball = match.ball;
  ball.owner = null;
  // Lead the receiver: aim where they will be, so the pass travels.
  const lead = 0.22;
  const tx = best.x + best.vx * lead;
  const ty = best.y + best.vy * lead;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = Math.min(CONFIG.passSpeed, 300 + dist * 0.55);
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.lastTouch = from.team;
  match.passTarget = best;
}

// Shoot at the opponent's goal. `power` 0..1 charges speed and lift; `aimY`
// steers the shot up or down the goal mouth.
export function shootBall(match, from, power, aimY) {
  const pitch = CONFIG.pitch;
  const goalX = opponentGoalX(match, from.team);
  const mouth = goalMouthY(pitch);
  const targetY = pitch.y + pitch.h / 2 + aimY * (CONFIG.goalHalf - 14);
  const dx = goalX - match.ball.x;
  const dy = targetY - match.ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ball = match.ball;
  ball.owner = null;
  const speed = CONFIG.shotSpeed * (0.55 + 0.65 * power);
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = 200 + 260 * power; // the shot rises, then drops back down
  ball.lastTouch = from.team;
  match.passTarget = null;
  void mouth;
}

// A defender close to the carrier can win the ball; a short cooldown stops
// the same tackle firing every frame.
export function tryTackle(match, defender, dt) {
  const ball = match.ball;
  if (!ball.owner || ball.owner.team === defender.team) return;
  if (defender.tackleTimer > 0) return;
  // A carrier fresh from kickoff or from receiving the ball cannot be
  // tackled instantly — the tackle must be earned, not gifted.
  if (match.shieldTimer > 0) return;
  const carrier = ball.owner;
  const dist = Math.hypot(carrier.x - defender.x, carrier.y - defender.y);
  if (dist < CONFIG.tackleRadius + 6) {
    ball.owner = defender;
    ball.lastTouch = defender.team;
    defender.tackleTimer = CONFIG.tackleCooldown;
    match.passTarget = null;
    dribbleBall(match, defender);
  }
  void dt;
}

// One physics step for a loose ball: friction, height, bounces, goals.
export function stepBall(match, dt) {
  const pitch = CONFIG.pitch;
  const ball = match.ball;
  if (ball.owner) {
    dribbleBall(match, ball.owner);
    return;
  }
  ball.trail.unshift({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.pop();

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const friction = Math.max(0, 1 - CONFIG.ballFriction * dt);
  ball.vx *= friction;
  ball.vy *= friction;
  if (Math.hypot(ball.vx, ball.vy) < 12) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // Height: a shot rises and falls back to the grass.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 900 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }

  const mouth = goalMouthY(pitch);
  const inMouth = ball.y > mouth.top && ball.y < mouth.bottom;
  // Goals count only while the match is live — never during a celebration,
  // when the ball is already resting in the net.
  if (match.phase === 'play') {
    if (ball.x < pitch.x - CONFIG.goalDepth && inMouth) {
      awardGoal(match, 'away');
      return;
    }
    if (ball.x > pitch.x + pitch.w + CONFIG.goalDepth && inMouth) {
      awardGoal(match, 'home');
      return;
    }
  }
  // Touchlines and the wall behind each goal keep the ball in play (street rules).
  if (ball.y < pitch.y + CONFIG.ballRadius) {
    ball.y = pitch.y + CONFIG.ballRadius;
    ball.vy = Math.abs(ball.vy) * 0.7;
  }
  if (ball.y > pitch.y + pitch.h - CONFIG.ballRadius) {
    ball.y = pitch.y + pitch.h - CONFIG.ballRadius;
    ball.vy = -Math.abs(ball.vy) * 0.7;
  }
  if (ball.x < pitch.x - CONFIG.goalDepth) {
    ball.x = pitch.x - CONFIG.goalDepth;
    ball.vx = Math.abs(ball.vx) * 0.6;
  }
  if (ball.x > pitch.x + pitch.w + CONFIG.goalDepth) {
    ball.x = pitch.x + pitch.w + CONFIG.goalDepth;
    ball.vx = -Math.abs(ball.vx) * 0.6;
  }
}

// A loose ball rolling near a player is trapped: the nearest player takes it.
export function trapLooseBall(match) {
  const ball = match.ball;
  if (ball.owner) return;
  if (ball.z > 26) return; // a rising shot cannot be trapped mid-air
  if (Math.hypot(ball.vx, ball.vy) > 640) return; // too hot to control
  let best = null;
  let bestDist = CONFIG.playerRadius + CONFIG.ballRadius + 8;
  for (const p of match.players) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (best) {
    ball.owner = best;
    ball.lastTouch = best.team;
    ball.vx = 0;
    ball.vy = 0;
    match.passTarget = null;
    match.shieldTimer = 0.6; // a fresh trap cannot be tackled away instantly
    dribbleBall(match, best);
  }
}

// Keep every player inside the pitch (goalkeepers may step into their goal).
export function clampPlayers(match) {
  const pitch = CONFIG.pitch;
  for (const p of match.players) {
    const margin = CONFIG.playerRadius;
    p.x = Math.max(pitch.x - CONFIG.goalDepth + margin, Math.min(pitch.x + pitch.w + CONFIG.goalDepth - margin, p.x));
    p.y = Math.max(pitch.y + margin, Math.min(pitch.y + pitch.h - margin, p.y));
  }
}
