// ai.js — teammates hold shape and make runs, opponents press and tackle,
// and each goalkeeper guards the line and dives at shots.
import { CONFIG } from './config.js';
import { teamPlayers } from './state.js';
import { tryTackle } from './physics.js';

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  p.vx = (dx / dist) * speed;
  p.vy = (dy / dist) * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.faceX = dx / dist;
  p.faceY = dy / dist;
}

// Press the carrier: close to a standoff just outside tackle range, then
// lunge in bursts. A lunge that closes the gap wins the ball; a lunge that
// misses costs the defender their shape, so tackles are earned, not gifted.
function pressCarrier(match, p, carrier, dt) {
  if (p.lungeTimer > 0) {
    p.lungeTimer -= dt;
    moveToward(p, carrier.x, carrier.y, CONFIG.sprintSpeed * 1.35, dt);
    tryTackle(match, p, dt);
    return;
  }
  const dx = p.x - carrier.x;
  const dy = p.y - carrier.y;
  const d = Math.hypot(dx, dy) || 1;
  const tx = carrier.x + (dx / d) * 48;
  const ty = carrier.y + (dy / d) * 48;
  moveToward(p, tx, ty, CONFIG.sprintSpeed * 0.92, dt);
  if (d < 90 && p.pressTimer <= 0) {
    p.lungeTimer = 0.35;
    p.pressTimer = 1.4;
  }
}

// The human always drives the home player nearest the ball (auto-switch).
export function pickControlled(match) {
  const ball = match.ball;
  let best = null;
  let bestDist = Infinity;
  for (const p of teamPlayers(match, 'home')) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (best) match.controlled = best;
}

// Teammates: the pass target runs onto the ball; the rest shift their
// formation toward the ball and push up when their team has it.
export function updateTeammates(match, dt) {
  const ball = match.ball;
  const mates = teamPlayers(match, 'home').filter((p) => p !== match.controlled);
  // Defending: the nearest outfielder presses the away carrier, the rest
  // drop back toward their own goal.
  const carrier = ball.owner;
  let presser = null;
  let pressDist = Infinity;
  if (carrier && carrier.team === 'away') {
    for (const p of mates) {
      if (p.role === 'GK') continue;
      p.pressTimer = Math.max(0, p.pressTimer - dt);
      const d = Math.hypot(p.x - carrier.x, p.y - carrier.y);
      if (d < pressDist) {
        pressDist = d;
        presser = p;
      }
    }
  }
  for (const p of mates) {
    if (p.role === 'GK') continue;
    if (p === presser) {
      pressCarrier(match, p, carrier, dt);
      continue;
    }
    const hasBall = ball.owner && ball.owner.team === 'home';
    if (match.passTarget === p) {
      moveToward(p, ball.x, ball.y, CONFIG.baseSpeed * 1.05, dt);
      continue;
    }
    const shift = hasBall ? 90 : 30;
    const tx = p.homeX + (ball.x - (CONFIG.pitch.x + CONFIG.pitch.w / 2)) * 0.28 + (hasBall ? shift * CONFIG.teams.home.attackDir : 0);
    const ty = p.homeY + (ball.y - (CONFIG.pitch.y + CONFIG.pitch.h / 2)) * 0.22;
    const speed = hasBall && p.role === 'FW' ? CONFIG.baseSpeed * 0.9 : CONFIG.baseSpeed * 0.62;
    moveToward(p, tx, ty, speed, dt);
  }
}

// Opponents: nearest outfielder presses the carrier, the rest hold a compact
// shape; everyone chases a loose ball that is close to them.
export function updateOpponents(match, dt) {
  const ball = match.ball;
  const foes = teamPlayers(match, 'away').filter((p) => p.role !== 'GK');
  const carrier = ball.owner;
  let presser = null;
  let pressDist = Infinity;
  for (const p of foes) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < pressDist) {
      pressDist = d;
      presser = p;
    }
  }
  for (const p of foes) {
    p.tackleTimer = Math.max(0, p.tackleTimer - dt);
    p.pressTimer = Math.max(0, p.pressTimer - dt);
    if (p === carrier) continue; // the away attack drives the carrier itself
    if (p === presser && carrier && carrier.team === 'home') {
      pressCarrier(match, p, carrier, dt);
    } else if (!carrier && pressDist < 260) {
      moveToward(p, ball.x, ball.y, CONFIG.baseSpeed, dt);
    } else {
      // Hold shape, shifted toward the ball, defending their own goal.
      const tx = p.homeX + (ball.x - (CONFIG.pitch.x + CONFIG.pitch.w / 2)) * 0.28;
      const ty = p.homeY + (ball.y - (CONFIG.pitch.y + CONFIG.pitch.h / 2)) * 0.22;
      moveToward(p, tx, ty, CONFIG.baseSpeed * 0.6, dt);
    }
    // A loose ball at their feet is theirs.
    if (!ball.owner && Math.hypot(p.x - ball.x, p.y - ball.y) < CONFIG.playerRadius + CONFIG.ballRadius + 6) {
      ball.owner = p;
      ball.lastTouch = 'away';
    }
  }
}

// The away side attacks too: when an away outfielder has the ball, dribble
// toward the home goal and shoot from range.
export function updateAwayAttack(match, dt) {
  const ball = match.ball;
  const carrier = ball.owner;
  if (!carrier || carrier.team !== 'away' || carrier.role === 'GK') return;
  const pitch = CONFIG.pitch;
  const goalX = pitch.x;
  const goalY = pitch.y + pitch.h / 2;
  const distToGoal = Math.hypot(carrier.x - goalX, carrier.y - goalY);
  if (distToGoal < 300) {
    // In range: shoot at the far corner.
    const aimY = carrier.y < goalY ? 0.6 : -0.6;
    shootAway(match, carrier, aimY);
    return;
  }
  moveToward(carrier, goalX + 140, goalY + (carrier.y - goalY) * 0.4, CONFIG.baseSpeed * CONFIG.dribbleFactor, dt);
}

function shootAway(match, carrier, aimY) {
  // Reuse the shared shot: temporarily treat the away carrier as the shooter.
  const pitch = CONFIG.pitch;
  const goalX = pitch.x;
  const targetY = pitch.y + pitch.h / 2 + aimY * (CONFIG.goalHalf - 16);
  const dx = goalX - match.ball.x;
  const dy = targetY - match.ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ball = match.ball;
  ball.owner = null;
  ball.vx = (dx / dist) * CONFIG.shotSpeed * 0.95;
  ball.vy = (dy / dist) * CONFIG.shotSpeed * 0.95;
  ball.vz = 300;
  ball.lastTouch = 'away';
  match.passTarget = null;
}

// Goalkeepers: shuffle along the goal line tracking the ball, and dive when a
// fast ball is heading for their goal.
export function updateGoalkeepers(match, dt) {
  const pitch = CONFIG.pitch;
  const ball = match.ball;
  for (const team of ['home', 'away']) {
    const gk = teamPlayers(match, team).find((p) => p.role === 'GK');
    if (!gk) continue;
    gk.tackleTimer = Math.max(0, gk.tackleTimer - dt);
    const dir = CONFIG.teams[team].attackDir;
    const lineX = dir === 1 ? pitch.x + 14 : pitch.x + pitch.w - 14;
    const centreY = pitch.y + pitch.h / 2;
    if (gk.diveTimer > 0) {
      gk.diveTimer = Math.max(0, gk.diveTimer - dt);
      // Fly toward the dive target and STOP there — never sail past the ball.
      const step = 420 * dt;
      const diff = gk.diveTargetY - gk.y;
      gk.y += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
      // A diving keeper who gets a hand to the ball makes the save.
      if (!ball.owner && ball.z < 130 && Math.hypot(gk.x - ball.x, gk.y - ball.y) < CONFIG.playerRadius + CONFIG.ballRadius + 2) {
        ball.owner = gk;
        ball.lastTouch = team;
        ball.vx = 0;
        ball.vy = 0;
        ball.vz = 0;
        ball.z = 0;
        match.passTarget = null;
      }
      continue;
    }
    // A shot on my goal: dive across it.
    if (!ball.owner && ball.z < 60) {
      const towardMe = dir === 1 ? ball.vx < -260 : ball.vx > 260;
      const closing = dir === 1 ? ball.x < pitch.x + pitch.w * 0.45 : ball.x > pitch.x + pitch.w * 0.55;
      if (towardMe && closing) {
        const eta = Math.abs((lineX - ball.x) / (ball.vx || 1));
        const arriveY = ball.y + ball.vy * eta;
        if (Math.abs(arriveY - centreY) < CONFIG.goalHalf + 30) {
          gk.diveTimer = 0.55;
          gk.diveDir = arriveY >= gk.y ? 1 : -1;
          // Keepers misjudge: faster shots are harder to read, so the dive
          // lands off the true arrival height and some shots beat them.
          const speed = Math.hypot(ball.vx, ball.vy);
          const err = (Math.random() * 2 - 1) * (30 + 40 * (speed / 900));
          gk.diveTargetY = Math.max(centreY - CONFIG.goalHalf - 20, Math.min(centreY + CONFIG.goalHalf + 20, arriveY + err));
          // A diving keeper smothers a weak shot.
          if (Math.hypot(ball.vx, ball.vy) < 700 && Math.abs(arriveY - gk.y) < 70) {
            ball.owner = gk;
            ball.lastTouch = team;
            ball.vx = 0;
            ball.vy = 0;
            ball.vz = 0;
            ball.z = 0;
            match.passTarget = null;
          }
          continue;
        }
      }
    }
    const targetY = centreY + (ball.y - centreY) * 0.32;
    const clampedY = Math.max(centreY - CONFIG.goalHalf - 26, Math.min(centreY + CONFIG.goalHalf + 26, targetY));
    moveToward(gk, lineX, clampedY, CONFIG.baseSpeed * 0.85, dt);
    // A keeper with the ball punts it upfield after a beat.
    if (ball.owner === gk) {
      gk.holdTimer += dt;
      if (gk.holdTimer > 0.8) {
        gk.holdTimer = 0;
        const mate = teamPlayers(match, team).find((p) => p.role === 'FW');
        if (mate) {
          ball.owner = null;
          const dx = mate.x - ball.x;
          const dy = mate.y - ball.y;
          const d = Math.hypot(dx, dy) || 1;
          ball.vx = (dx / d) * 560;
          ball.vy = (dy / d) * 560;
          ball.vz = 200;
          match.passTarget = mate;
        }
      }
    }
  }
}
