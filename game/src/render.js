// Sunset Strikers — everything the eye sees, drawn on one canvas.
// Striped grass, chalk lines, two goals with nets, a crowd that jumps when
// a goal goes in, readable kits with numbers, a scoreboard with the clock,
// and the kickoff / goal / full-time overlays.

'use strict';

// The crowd is a fixed set of dots in the stands; only their bounce changes.
const crowdDots = [];
(function seedCrowd() {
  let seed = 20261207;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 520; i++) {
    const side = i % 4;
    let x = 0;
    let y = 0;
    if (side === 0) { x = 16 + rand() * (VIEW_W - 32); y = 8 + rand() * 88; }
    if (side === 1) { x = 16 + rand() * (VIEW_W - 32); y = VIEW_H - 96 + rand() * 88; }
    if (side === 2) { x = 8 + rand() * 66; y = 108 + rand() * 504; }
    if (side === 3) { x = VIEW_W - 74 + rand() * 66; y = 108 + rand() * 504; }
    crowdDots.push({
      x, y,
      color: CROWD_COLORS[Math.floor(rand() * CROWD_COLORS.length)],
      r: 2.6 + rand() * 2.4,
      phase: rand() * Math.PI * 2,
    });
  }
})();

function drawCrowd(ctx, excitement, now) {
  for (const dot of crowdDots) {
    const jump = excitement > 0 ? Math.abs(Math.sin(now * 9 + dot.phase)) * 10 * excitement : 0;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - jump, dot.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  // Grass stripes.
  const stripeW = PITCH.w / PITCH.stripeCount;
  for (let i = 0; i < PITCH.stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3f9e4d' : '#379144';
    ctx.fillRect(PITCH.x + i * stripeW, PITCH.y, stripeW + 1, PITCH.h);
  }
  // Chalk lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = PITCH.lineWidth;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 118), PITCH.y + 92, 118, PITCH.h - 184);
    ctx.strokeRect(Math.min(x0, x0 + dir * 52), PITCH.y + 168, 52, PITCH.h - 336);
    ctx.beginPath();
    ctx.arc(x0 + dir * 82, PITCH.y + PITCH.h / 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.h / 2;
  const top = cy - GOAL.mouth / 2;
  const bottom = cy + GOAL.mouth / 2;
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const out = side === 0 ? -1 : 1;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(x0, x0 + out * GOAL.depth), top, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= GOAL.depth; gx += 8) {
      ctx.beginPath();
      ctx.moveTo(x0 + out * gx, top);
      ctx.lineTo(x0 + out * gx, bottom);
      ctx.stroke();
    }
    for (let gy = top; gy <= bottom; gy += 10) {
      ctx.beginPath();
      ctx.moveTo(x0, gy);
      ctx.lineTo(x0 + out * GOAL.depth, gy);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x0 - 3, top - 3, 6, 6);
    ctx.fillRect(x0 - 3, bottom - 3, 6, 6);
    ctx.fillRect(x0 - 3, top - 3, 6, GOAL.mouth + 6);
  }
}

function drawBall(ctx, ball) {
  // Shadow, then the ball with a spin mark so it reads at speed.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 5, BALL.radius, BALL.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(ball.x + Math.cos(ball.spin) * 3, ball.y + Math.sin(ball.spin) * 3, 2.6, 0, Math.PI * 2);
  ctx.fill();
  if (ball.rolling) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.vx * 0.03, ball.y - ball.vy * 0.03);
    ctx.lineTo(ball.x - ball.vx * 0.09, ball.y - ball.vy * 0.09);
    ctx.stroke();
  }
}

function drawPlayer(ctx, player, isControlled, now) {
  const team = TEAMS[player.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + PLAYER.radius * 0.8, PLAYER.radius, PLAYER.radius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (isControlled) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 7 + Math.sin(now * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Body: shirt circle, shorts, head.
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.arc(player.x, player.y + 5, PLAYER.radius * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER.radius - 1, 0, Math.PI * 2);
  ctx.stroke();
  // Direction tick.
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x + Math.cos(player.facing) * (PLAYER.radius + 5), player.y + Math.sin(player.facing) * (PLAYER.radius + 5));
  ctx.stroke();
  // Head with skin tone and hair.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 3, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.number % 2 ? '#1f2937' : '#6b4423';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 5, 6.5, Math.PI, 0);
  ctx.fill();
  // Number on the shirt.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 1);
  // Stamina bar under a sprinting player.
  if (player.sprinting && player.stamina < STAMINA.max) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(player.x - 14, player.y + PLAYER.radius + 5, 28, 4);
    ctx.fillStyle = player.stamina > 30 ? '#4ade80' : '#f87171';
    ctx.fillRect(player.x - 14, player.y + PLAYER.radius + 5, 28 * (player.stamina / STAMINA.max), 4);
  }
}

function formatClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function drawScoreboard(ctx, score, secondsLeft, phase) {
  const sb = SCOREBOARD;
  ctx.fillStyle = 'rgba(10,15,30,0.92)';
  roundRect(ctx, sb.x, sb.y, sb.w, sb.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 2;
  roundRect(ctx, sb.x, sb.y, sb.w, sb.h, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillRect(sb.x + 12, sb.y + 12, 34, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText(TEAMS.home.short, sb.x + 29, sb.y + 23);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillRect(sb.x + sb.w - 46, sb.y + 12, 34, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(TEAMS.away.short, sb.x + sb.w - 29, sb.y + 23);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText(`${score.home} - ${score.away}`, sb.x + sb.w / 2, sb.y + 26);
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillStyle = phase === 'fulltime' ? '#f87171' : '#ffd23f';
  ctx.fillText(phase === 'fulltime' ? 'FULL TIME' : formatClock(secondsLeft), sb.x + sb.w / 2, sb.y + 50);
  // Team names under the board.
  ctx.font = '13px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(TEAMS.home.name, sb.x + 60, sb.y + sb.h + 14);
  ctx.fillText(TEAMS.away.name, sb.x + sb.w - 60, sb.y + sb.h + 14);
}

function drawHud(ctx, state) {
  // Shot power meter while charging.
  if (state.charging > 0) {
    const w = 160;
    const h = 12;
    const x = state.controlled.x - w / 2;
    const y = state.controlled.y - PLAYER.radius - 30;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 4);
    ctx.fill();
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#4ade80');
    grad.addColorStop(0.6, '#facc15');
    grad.addColorStop(1, '#ef4444');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w * state.charging, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHOT POWER', state.controlled.x, y - 8);
  }
  // Controls reminder along the bottom.
  ctx.fillStyle = 'rgba(10,15,30,0.75)';
  roundRect(ctx, VIEW_W / 2 - 330, VIEW_H - 34, 660, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Move  WASD / Arrows      Pass  X or Click      Shoot  Hold Space      Sprint  Shift      Pause  P', VIEW_W / 2, VIEW_H - 22);
}

function centerBanner(ctx, title, subtitle, color) {
  ctx.fillStyle = 'rgba(8,12,28,0.72)';
  ctx.fillRect(0, VIEW_H / 2 - 86, VIEW_W, 172);
  ctx.fillStyle = color || '#ffd23f';
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, VIEW_W / 2, VIEW_H / 2 - 22);
  if (subtitle) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px Arial, sans-serif';
    ctx.fillText(subtitle, VIEW_W / 2, VIEW_H / 2 + 38);
  }
}

function drawKickoffOverlay(ctx) {
  centerBanner(ctx, 'SUNSET STRIKERS', 'Sunset Strikers vs Harbour Rovers  —  press Enter or click to kick off', '#ffd23f');
}

function drawGoalOverlay(ctx, scorerName, score) {
  centerBanner(ctx, 'GOAL!', `${scorerName} scores  —  ${TEAMS.home.short} ${score.home} : ${score.away} ${TEAMS.away.short}`, '#4ade80');
}

function drawFullTimeOverlay(ctx, score) {
  const winner = score.home > score.away ? TEAMS.home.name : score.away > score.home ? TEAMS.away.name : null;
  const title = winner ? `${winner.toUpperCase()} WIN!` : 'DRAW!';
  const sub = `${TEAMS.home.name} ${score.home} : ${score.away} ${TEAMS.away.name}   —   press R to play again`;
  centerBanner(ctx, title, sub, '#ffd23f');
}

function drawPausedOverlay(ctx) {
  centerBanner(ctx, 'PAUSED', 'Press P to resume', '#e2e8f0');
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
