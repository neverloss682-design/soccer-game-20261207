// render.js — everything drawn: stands and crowd, marked pitch, goals,
// players in readable kits, the ball with shadow and speed trail, the
// scoreboard and clock, and the menu / goal / full-time screens.
import { CONFIG } from './config.js';
import { makeRng } from './random.js';

const CROWD_COLORS = ['#f5d76e', '#e87a90', '#7fb3ff', '#ffffff', '#ff9f43', '#a3e635', '#f472b6'];

export function buildCrowd(seed) {
  const rng = makeRng(seed);
  const crowd = [];
  // Two stands: a long row above the pitch and a thinner one below it.
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 150; i++) {
      crowd.push({
        x: 24 + i * 8.3 + rng() * 4,
        y: 14 + row * 17 + rng() * 6,
        color: CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)],
        phase: rng() * Math.PI * 2,
        speed: 6 + rng() * 5,
      });
    }
  }
  for (let i = 0; i < 130; i++) {
    crowd.push({
      x: 30 + i * 9.6 + rng() * 4,
      y: 700 + rng() * 10,
      color: CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)],
      phase: rng() * Math.PI * 2,
      speed: 6 + rng() * 5,
    });
  }
  return crowd;
}

function drawCrowd(ctx, crowd, excite, time) {
  ctx.fillStyle = '#14301f';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, 96);
  ctx.fillRect(0, 694, CONFIG.canvasWidth, 26);
  for (const fan of crowd) {
    const jump = excite * Math.abs(Math.sin(time * fan.speed + fan.phase)) * 7;
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - jump, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Advertising boards between the stands and the pitch.
  ctx.fillStyle = '#0e2a18';
  ctx.fillRect(0, 88, CONFIG.canvasWidth, 8);
}

function drawPitch(ctx) {
  const p = CONFIG.pitch;
  // Mowing stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1f8a41' : '#1c7d39';
    ctx.fillRect(p.x + (i * p.w) / 10, p.y, p.w / 10, p.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(p.x, p.y, p.w, p.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(p.x + p.w / 2, p.y);
  ctx.lineTo(p.x + p.w / 2, p.y + p.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? p.x : p.x + p.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(bx, bx + dir * 150), p.y + p.h / 2 - 130, 150, 260);
    ctx.strokeRect(Math.min(bx, bx + dir * 62), p.y + p.h / 2 - 78, 62, 156);
    ctx.beginPath();
    ctx.arc(bx + dir * 108, p.y + p.h / 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy] of [[p.x, p.y], [p.x + p.w, p.y], [p.x, p.y + p.h], [p.x + p.w, p.y + p.h]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const p = CONFIG.pitch;
  const cy = p.y + p.h / 2;
  const half = CONFIG.goalHalf;
  for (const side of [0, 1]) {
    const outer = side === 0 ? p.x - CONFIG.goalDepth : p.x + p.w;
    const inner = side === 0 ? p.x : p.x + p.w;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(outer, inner), cy - half, CONFIG.goalDepth, half * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(outer, cy - half);
    ctx.lineTo(outer, cy + half);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(inner, cy - half);
    ctx.lineTo(outer, cy - half);
    ctx.moveTo(inner, cy + half);
    ctx.lineTo(outer, cy + half);
    ctx.stroke();
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = cy - half + (i * half * 2) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.min(outer, inner), y);
      ctx.lineTo(Math.max(outer, inner), y);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(inner, cy - half, 5, 0, Math.PI * 2);
    ctx.arc(inner, cy + half, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, p, isControlled, time) {
  const team = CONFIG.teams[p.team];
  const celebrate = p.celebrateTimer > 0;
  const bob = celebrate ? Math.abs(Math.sin(time * 10)) * 8 : 0;
  const x = p.x;
  const y = p.y - bob;
  // Diving keeper stretches sideways.
  const stretch = p.diveTimer > 0 ? 1.5 : 1;
  if (isControlled) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, CONFIG.playerRadius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(x, y - CONFIG.playerRadius - 16);
    ctx.lineTo(x - 6, y - CONFIG.playerRadius - 26);
    ctx.lineTo(x + 6, y - CONFIG.playerRadius - 26);
    ctx.closePath();
    ctx.fill();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, p.y + CONFIG.playerRadius - 2, 15 * stretch, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kit: coloured disc, white trim ring, number.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(x, y, CONFIG.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, CONFIG.playerRadius, 0, Math.PI * 2);
  ctx.stroke();
  if (p.role === 'GK') {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(x, y, CONFIG.playerRadius - 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = p.role === 'GK' ? '#222222' : '#ffffff';
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), x, y + 0.5);
}

function drawBall(ctx, ball) {
  // Speed trail so the ball reads at speed.
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    const alpha = 0.28 * (1 - i / ball.trail.length);
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, CONFIG.ballRadius * (1 - i / (ball.trail.length * 1.4)), 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow stays on the grass while the ball itself rises.
  const scale = 1 + ball.z / 320;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + CONFIG.ballRadius, 11 * scale, 4.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, CONFIG.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, by, CONFIG.ballRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(ball.x, by, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 5, by - 4, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + 5, by - 3, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x, by + 5, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function drawScoreboard(ctx, match) {
  const cx = CONFIG.canvasWidth / 2;
  ctx.fillStyle = 'rgba(8,20,12,0.88)';
  roundRect(ctx, cx - 215, 8, 430, 62, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 2;
  roundRect(ctx, cx - 215, 8, 430, 62, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText('RED', cx - 158, 32);
  ctx.fillText('BLU', cx + 158, 32);
  ctx.fillStyle = '#e33b2f';
  ctx.beginPath();
  ctx.arc(cx - 112, 32, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2456d6';
  ctx.beginPath();
  ctx.arc(cx + 112, 32, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`${match.score.home}  -  ${match.score.away}`, cx, 32);
  ctx.fillStyle = '#cfe8d4';
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.fillText(formatClock(match.clock), cx, 58);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStaminaBar(ctx, match, charge) {
  const p = match.controlled;
  if (!p || match.phase !== 'play') return;
  const x = 24;
  const y = CONFIG.canvasHeight - 34;
  ctx.fillStyle = 'rgba(8,20,12,0.8)';
  roundRect(ctx, x - 6, y - 6, 240, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`YOU · #${p.num}`, x + 4, y + 7);
  const bw = 120;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x + 78, y, bw, 10);
  ctx.fillStyle = p.stamina > 30 ? '#a3e635' : '#ff9f43';
  ctx.fillRect(x + 78, y, bw * (p.stamina / CONFIG.staminaMax), 10);
  if (charge > 0) {
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(x + 78, y + 13, bw * charge, 4);
  }
}

function drawBanner(ctx, text, sub, color) {
  const cx = CONFIG.canvasWidth / 2;
  const cy = CONFIG.canvasHeight / 2 - 40;
  ctx.fillStyle = 'rgba(8,20,12,0.82)';
  roundRect(ctx, cx - 330, cy - 64, 660, 128, 16);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  roundRect(ctx, cx - 330, cy - 64, 660, 128, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = 'bold 64px "Segoe UI", Arial, sans-serif';
  ctx.fillText(text, cx, cy - 12);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
    ctx.fillText(sub, cx, cy + 38);
  }
}

function drawMenu(ctx, time) {
  ctx.fillStyle = 'rgba(6,18,10,0.72)';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  const cx = CONFIG.canvasWidth / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 84px "Segoe UI", Arial, sans-serif';
  ctx.fillText('KICKOFF CLASH', cx, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText('5-a-side soccer · 2-minute match · first to the final whistle wins', cx, 268);
  const lines = [
    'WASD / Arrow keys — move your highlighted player',
    'J or X — pass to a teammate (the ball travels to their run)',
    'Hold K or Z — charge a shot, release to shoot at goal',
    'Hold Shift — sprint (drains stamina) · Click — pass toward the click',
    'Auto-switch: you always control the Red nearest the ball',
  ];
  ctx.font = '19px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#cfe8d4';
  lines.forEach((line, i) => ctx.fillText(line, cx, 340 + i * 32));
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.fillStyle = `rgba(255,210,63,${pulse.toFixed(2)})`;
  ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Press ENTER to kick off', cx, 540);
  ctx.fillStyle = '#9db8a4';
  ctx.font = '15px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Reds vs Blues · goals, tackles, diving keepers, a crowd that roars', cx, 592);
}

function drawFulltime(ctx, match) {
  ctx.fillStyle = 'rgba(6,18,10,0.78)';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  const cx = CONFIG.canvasWidth / 2;
  const { home, away } = match.score;
  const result = home > away ? 'REDS WIN!' : home < away ? 'BLUES WIN!' : 'IT’S A DRAW!';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 72px "Segoe UI", Arial, sans-serif';
  ctx.fillText('FULL TIME', cx, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`RED ${home}  –  ${away} BLU`, cx, 330);
  ctx.fillStyle = home > away ? '#ff8a7a' : home < away ? '#8fb0ff' : '#ffffff';
  ctx.font = 'bold 40px "Segoe UI", Arial, sans-serif';
  ctx.fillText(result, cx, 410);
  ctx.fillStyle = '#cfe8d4';
  ctx.font = '21px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Press R to play again', cx, 480);
}

export function render(ctx, match, crowd, time, charge) {
  drawCrowd(ctx, crowd, match.crowdExcite, time);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players: goalkeepers first, then outfield, so the ball draws on top.
  const sorted = [...match.players].sort((a, b) => (a.role === 'GK' ? -1 : 1) - (b.role === 'GK' ? -1 : 1));
  for (const p of sorted) drawPlayer(ctx, p, p === match.controlled && match.phase === 'play', time);
  drawBall(ctx, match.ball);
  drawScoreboard(ctx, match);
  drawStaminaBar(ctx, match, charge);
  if (match.phase === 'menu') drawMenu(ctx, time);
  if (match.phase === 'goal') {
    const team = CONFIG.teams[match.goalTeam];
    drawBanner(ctx, 'GOOOL!', `${team.name} score — ${match.score.home}–${match.score.away}`, '#ffd23f');
  }
  if (match.phase === 'play' && match.phaseTimer > 0 && match.message) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.fillText(match.message, CONFIG.canvasWidth / 2, 150);
  }
  if (match.phase === 'fulltime') drawFulltime(ctx, match);
}
