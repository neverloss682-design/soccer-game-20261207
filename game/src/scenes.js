// scenes.js — deterministic staged states for the four screenshots.
// These are real states of the real game (same update/render code); they just
// place the ball, players, score and clock so each shot shows a different
// moment of a match: kickoff, an attack, a goal, and full time.
import { CONFIG } from './config.js';
import { teamPlayers } from './state.js';

// Set the match to a named scene. Returns true when a scene was applied.
export function applyScene(match, name) {
  const pitch = CONFIG.pitch;
  const cx = pitch.x + pitch.w / 2;
  const cy = pitch.y + pitch.h / 2;
  const reds = teamPlayers(match, 'home');
  const blues = teamPlayers(match, 'away');
  const fw = (list) => list.find((p) => p.role === 'FW' && p.num === 9);
  const fw2 = (list) => list.find((p) => p.role === 'FW' && p.num === 10);
  const dfs = (list) => list.filter((p) => p.role === 'DF');
  const gk = (list) => list.find((p) => p.role === 'GK');

  if (name === 'kickoff') {
    // Opening seconds: 0–0, clock running, Reds building from midfield.
    match.score.home = 0;
    match.score.away = 0;
    match.clock = 118;
    match.phase = 'play';
    match.phaseTimer = 0;
    match.message = '';
    match.crowdExcite = 0.35;
    fw(reds).x = cx - 60;
    fw(reds).y = cy - 10;
    fw2(reds).x = cx - 160;
    fw2(reds).y = cy + 90;
    fw(blues).x = cx + 90;
    fw(blues).y = cy - 70;
    fw2(blues).x = cx + 180;
    fw2(blues).y = cy + 60;
    dfs(blues)[0].x = cx + 320;
    dfs(blues)[0].y = cy - 140;
    dfs(blues)[1].x = cx + 320;
    dfs(blues)[1].y = cy + 140;
    match.ball.owner = fw(reds);
    match.ball.lastTouch = 'home';
    match.controlled = fw(reds);
    return true;
  }

  if (name === 'attack') {
    // A Reds attack: the striker is through, the shot is in the air rising
    // toward goal, the keeper is diving across.
    match.score.home = 0;
    match.score.away = 0;
    match.clock = 72;
    match.phase = 'play';
    match.phaseTimer = 0;
    match.message = '';
    match.crowdExcite = 0.8;
    const striker = fw(reds);
    striker.x = pitch.x + pitch.w - 260;
    striker.y = cy - 40;
    fw2(reds).x = pitch.x + pitch.w - 380;
    fw2(reds).y = cy + 110;
    dfs(reds)[0].x = cx + 120;
    dfs(reds)[0].y = cy - 160;
    dfs(reds)[1].x = cx + 60;
    dfs(reds)[1].y = cy + 150;
    fw(blues).x = pitch.x + pitch.w - 200;
    fw(blues).y = cy + 90;
    fw2(blues).x = cx + 200;
    fw2(blues).y = cy - 120;
    dfs(blues)[0].x = pitch.x + pitch.w - 150;
    dfs(blues)[0].y = cy - 90;
    dfs(blues)[1].x = pitch.x + pitch.w - 120;
    dfs(blues)[1].y = cy + 80;
    const keeper = gk(blues);
    keeper.x = pitch.x + pitch.w - 16;
    keeper.y = cy + 10;
    keeper.diveTimer = 0.5;
    keeper.diveDir = -1;
    match.ball.owner = null;
    match.ball.x = pitch.x + pitch.w - 190;
    match.ball.y = cy - 26;
    match.ball.z = 34;
    match.ball.vz = 120;
    match.ball.vx = 760;
    match.ball.vy = -60;
    match.ball.lastTouch = 'home';
    match.ball.trail = [];
    for (let i = 1; i <= 10; i++) {
      match.ball.trail.push({ x: match.ball.x - i * 22, y: match.ball.y + i * 3 });
    }
    match.controlled = striker;
    return true;
  }

  if (name === 'goal') {
    // The ball is in the net, the crowd is roaring, the board reads 1–0.
    match.score.home = 1;
    match.score.away = 0;
    match.clock = 47;
    match.phase = 'goal';
    match.phaseTimer = 2.2;
    match.goalTeam = 'home';
    match.message = 'GOOOL!';
    match.crowdExcite = 1;
    const scorer = fw(reds);
    scorer.x = pitch.x + pitch.w - 180;
    scorer.y = cy - 60;
    scorer.celebrateTimer = 2.2;
    fw2(reds).x = pitch.x + pitch.w - 320;
    fw2(reds).y = cy + 100;
    fw2(reds).celebrateTimer = 2.2;
    dfs(reds)[0].x = cx + 100;
    dfs(reds)[0].y = cy - 170;
    dfs(reds)[1].x = cx + 40;
    dfs(reds)[1].y = cy + 160;
    const keeper = gk(blues);
    keeper.x = pitch.x + pitch.w - 14;
    keeper.y = cy + 46;
    keeper.diveTimer = 0.4;
    keeper.diveDir = 1;
    dfs(blues)[0].x = pitch.x + pitch.w - 140;
    dfs(blues)[0].y = cy - 110;
    dfs(blues)[1].x = pitch.x + pitch.w - 100;
    dfs(blues)[1].y = cy + 120;
    fw(blues).x = cx + 260;
    fw(blues).y = cy - 80;
    fw2(blues).x = cx + 300;
    fw2(blues).y = cy + 70;
    match.ball.owner = null;
    match.ball.x = pitch.x + pitch.w + 18;
    match.ball.y = cy - 18;
    match.ball.z = 0;
    match.ball.vx = 0;
    match.ball.vy = 0;
    match.ball.trail = [];
    match.controlled = scorer;
    return true;
  }

  if (name === 'fulltime') {
    // The whistle has gone: Reds win 2–1, the result is on screen.
    match.score.home = 2;
    match.score.away = 1;
    match.clock = 0;
    match.phase = 'fulltime';
    match.phaseTimer = 0;
    match.goalTeam = 'home';
    match.message = 'FULL TIME';
    match.crowdExcite = 0.7;
    fw(reds).x = cx - 40;
    fw(reds).y = cy - 30;
    fw(reds).celebrateTimer = 0;
    fw2(reds).x = cx + 80;
    fw2(reds).y = cy + 60;
    dfs(reds)[0].x = cx - 200;
    dfs(reds)[0].y = cy - 140;
    dfs(reds)[1].x = cx - 200;
    dfs(reds)[1].y = cy + 140;
    fw(blues).x = cx + 160;
    fw(blues).y = cy - 90;
    fw2(blues).x = cx + 220;
    fw2(blues).y = cy + 40;
    dfs(blues)[0].x = cx + 320;
    dfs(blues)[0].y = cy - 130;
    dfs(blues)[1].x = cx + 320;
    dfs(blues)[1].y = cy + 130;
    match.ball.owner = null;
    match.ball.x = cx + 30;
    match.ball.y = cy + 10;
    match.ball.z = 0;
    match.ball.vx = 0;
    match.ball.vy = 0;
    match.ball.trail = [];
    match.controlled = fw(reds);
    return true;
  }

  return false;
}
