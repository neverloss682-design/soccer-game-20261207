// main.js — the game loop: menu, play, goal celebration and full time.
// Wires input, physics, AI and rendering together; nothing else lives here.
import { CONFIG } from './config.js';
import { createMatch, startMatch, resetKickoff, endMatch, teamPlayers } from './state.js';
import { createInput } from './input.js';
import { stepBall, trapLooseBall, clampPlayers, dribbleBall, passBall, shootBall, tryTackle } from './physics.js';
import { pickControlled, updateTeammates, updateOpponents, updateAwayAttack, updateGoalkeepers } from './ai.js';
import { render, buildCrowd } from './render.js';
import { createAudio } from './audio.js';
import { applyScene } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const match = createMatch();
const crowd = buildCrowd(20261207);

let lastTime = performance.now();
let time = 0;
let shotCharge = 0;
let shotCharging = false;
let sceneFrozen = false;

const params = new URLSearchParams(window.location.search);
const scene = params.get('scene');
if (scene) {
  // Screenshot staging: jump straight into a real match state.
  startMatch(match);
  if (applyScene(match, scene)) sceneFrozen = true;
}

function humanControl(dt) {
  const p = match.controlled;
  if (!p) return;
  const sprinting = input.sprint && p.stamina > 1 && (input.moveX !== 0 || input.moveY !== 0);
  const speed = (sprinting ? CONFIG.sprintSpeed : CONFIG.baseSpeed) * (match.ball.owner === p ? CONFIG.dribbleFactor : 1);
  p.x += input.moveX * speed * dt;
  p.y += input.moveY * speed * dt;
  if (input.moveX !== 0 || input.moveY !== 0) {
    p.faceX = input.moveX;
    p.faceY = input.moveY;
  }
  if (sprinting) p.stamina = Math.max(0, p.stamina - CONFIG.staminaDrain * dt);
  else p.stamina = Math.min(CONFIG.staminaMax, p.stamina + CONFIG.staminaRegen * dt);
  // Shot charging: hold K/Z to build power, release to shoot.
  if (input.shootHeld && match.ball.owner === p) {
    shotCharging = true;
    shotCharge = Math.min(1, shotCharge + dt / CONFIG.shotChargeMax);
  }
}

function humanActions(edges) {
  const p = match.controlled;
  if (!p) return;
  if (edges.pass && match.ball.owner === p) {
    const dirX = input.moveX !== 0 || input.moveY !== 0 ? input.moveX : p.faceX;
    const dirY = input.moveX !== 0 || input.moveY !== 0 ? input.moveY : p.faceY;
    passBall(match, p, dirX, dirY);
    audio.pass();
    shotCharge = 0;
    shotCharging = false;
  }
  if (edges.clickPass && match.ball.owner === p && input.clickX !== null) {
    const dx = input.clickX - p.x;
    const dy = input.clickY - p.y;
    const d = Math.hypot(dx, dy) || 1;
    passBall(match, p, dx / d, dy / d);
    audio.pass();
    shotCharge = 0;
    shotCharging = false;
  }
  if (edges.shootReleased && match.ball.owner === p) {
    shootBall(match, p, shotCharge, input.moveY);
    audio.kick();
    shotCharge = 0;
    shotCharging = false;
  }
}

function update(dt, edges) {
  // Global keys work in every phase.
  if (edges.mute) audio.toggleMute();
  if (sceneFrozen) {
    // Screenshot scenes hold their staged moment; the render still runs.
    return;
  }
  if (match.phase === 'menu') {
    if (edges.enter) {
      startMatch(match);
      audio.whistle();
    }
    return;
  }
  if (match.phase === 'fulltime') {
    if (edges.restart || edges.enter) {
      startMatch(match);
      audio.whistle();
    }
    return;
  }
  if (match.phase === 'goal') {
    match.phaseTimer -= dt;
    match.crowdExcite = Math.max(0.4, match.crowdExcite - dt * 0.25);
    for (const p of match.players) p.celebrateTimer = Math.max(0, p.celebrateTimer - dt);
    // The ball rests in the net through the celebration; it does not move.
    if (match.phaseTimer <= 0) {
      const conceding = match.goalTeam === 'home' ? 'away' : 'home';
      resetKickoff(match, conceding);
    }
    return;
  }
  // phase === 'play'
  match.clock -= dt;
  if (match.phaseTimer > 0) match.phaseTimer -= dt;
  if (match.shieldTimer > 0) match.shieldTimer -= dt;
  if (match.clock <= 0) {
    endMatch(match);
    audio.fulltime();
    return;
  }
  match.crowdExcite = Math.max(0.25, match.crowdExcite - dt * 0.08);

  humanControl(dt);
  humanActions(edges);
  // Defending: run into the away carrier to tackle the ball off them.
  const carrier = match.ball.owner;
  if (carrier && carrier.team === 'away' && match.controlled && match.controlled.team === 'home') {
    match.controlled.tackleTimer = Math.max(0, match.controlled.tackleTimer - dt);
    tryTackle(match, match.controlled, dt);
  }
  pickControlled(match);
  updateTeammates(match, dt);
  updateOpponents(match, dt);
  updateAwayAttack(match, dt);
  updateGoalkeepers(match, dt);
  stepBall(match, dt);
  trapLooseBall(match);
  clampPlayers(match);
  if (match.ball.owner) dribbleBall(match, match.ball.owner);
  // The human's team just scored or conceded: whistle + cheer once.
  if (match.phase === 'goal') audio.goal();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  time += dt;
  const edges = input.consumeEdges();
  update(dt, edges);
  render(ctx, match, crowd, time, shotCharging ? shotCharge : 0);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Debug handle for playtesting (read-only inspection of live match state).
window.__kickoffClash = { match, CONFIG };
