// Sunset Strikers — the players and their brains.
// Each side fields five: a goalkeeper, two defenders, a midfielder and a
// striker. The human plays the home striker; everyone else runs on simple
// rules: chase the ball when it is yours to win, hold a home position when
// it is not, and the keeper guards the mouth and dives at shots.

'use strict';

function createPlayer(team, role, number, homeX, homeY) {
  return {
    team, role, number,
    homeX, homeY,
    x: homeX, y: homeY,
    vx: 0, vy: 0,
    facing: team === 'home' ? 0 : Math.PI,
    stamina: STAMINA.max,
    sprinting: false,
    hasBall: false,
    kickCooldown: 0,
    dive: 0, // goalkeeper dive timer, 0 when standing
    diveDir: 0,
  };
}

// 5-a-side shape, given as fractions of the pitch from the team's own goal.
function formationSpots(team) {
  const left = team === 'home';
  const fx = (f) => PITCH.x + (left ? f : 1 - f) * PITCH.w;
  const fy = (f) => PITCH.y + f * PITCH.h;
  return {
    keeper: [fx(0.045), fy(0.5)],
    defender1: [fx(0.28), fy(0.24)],
    defender2: [fx(0.28), fy(0.76)],
    midfielder: [fx(0.52), fy(0.5)],
    striker: [fx(0.74), fy(0.5)],
  };
}

function createTeam(team) {
  const spots = formationSpots(team);
  return [
    createPlayer(team, 'keeper', 1, spots.keeper[0], spots.keeper[1]),
    createPlayer(team, 'defender', 2, spots.defender1[0], spots.defender1[1]),
    createPlayer(team, 'defender', 3, spots.defender2[0], spots.defender2[1]),
    createPlayer(team, 'midfielder', 8, spots.midfielder[0], spots.midfielder[1]),
    createPlayer(team, 'striker', 9, spots.striker[0], spots.striker[1]),
  ];
}

function teamGoalX(team) {
  return team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
}

function attackGoalX(team) {
  return team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
}

function clampToPitch(player) {
  const m = PLAYER.radius + 2;
  player.x = Math.max(PITCH.x + m, Math.min(PITCH.x + PITCH.w - m, player.x));
  player.y = Math.max(PITCH.y + m, Math.min(PITCH.y + PITCH.h - m, player.y));
}

function movePlayerToward(player, tx, ty, dt, speedScale) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    player.vx *= Math.exp(-PLAYER.drag * dt);
    player.vy *= Math.exp(-PLAYER.drag * dt);
  } else {
    const speed = PLAYER.walkSpeed * (speedScale || 1);
    player.vx += (dx / dist) * PLAYER.accel * dt;
    player.vy += (dy / dist) * PLAYER.accel * dt;
    const sp = Math.hypot(player.vx, player.vy);
    if (sp > speed) {
      player.vx = (player.vx / sp) * speed;
      player.vy = (player.vy / sp) * speed;
    }
    player.facing = Math.atan2(dy, dx);
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  clampToPitch(player);
}

function nearestOpponentBallCarrier(ball, players, team) {
  return players
    .filter((p) => p.team !== team)
    .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y))[0];
}

// One AI brain tick for a single player.
function updateAiPlayer(player, ball, allPlayers, dt, now) {
  if (player.kickCooldown > 0) player.kickCooldown -= dt;
  const myGoalX = teamGoalX(player.team);
  const theirGoalX = attackGoalX(player.team);
  const ballDist = Math.hypot(player.x - ball.x, player.y - ball.y);
  const ballOwnedByMe = ball.lastTouch === player.team;
  const iAmClosest = allPlayers
    .filter((p) => p.team === player.team && p.role !== 'keeper')
    .every((p) => Math.hypot(p.x - ball.x, p.y - ball.y) >= ballDist - 1);

  if (player.role === 'keeper') {
    updateKeeper(player, ball, dt);
    return;
  }

  let tx = player.homeX;
  let ty = player.homeY;
  let speed = 0.85;

  if (ballOwnedByMe) {
    // My team has it: push up, spread out, offer a passing lane.
    const push = player.role === 'striker' ? 0.16 : 0.08;
    tx = player.homeX + (theirGoalX > myGoalX ? 1 : -1) * PITCH.w * push;
    ty = player.homeY + Math.sin(now * 0.7 + player.number) * 26;
    speed = 0.7;
    if (iAmClosest && ballDist < 320) {
      // Support run: get open ahead of the ball.
      tx = ball.x + (theirGoalX - ball.x) * 0.25;
      ty = ball.y + (player.number % 2 === 0 ? -90 : 90);
      speed = 1.0;
    }
  } else if (ball.lastTouch) {
    // They have it: the closest outfield player presses, the rest drop back.
    if (iAmClosest) {
      tx = ball.x;
      ty = ball.y;
      speed = 1.05;
    } else {
      const between = 0.35;
      tx = player.homeX + (ball.x - player.homeX) * between;
      ty = player.homeY + (ball.y - player.homeY) * between;
      speed = 0.9;
    }
  } else {
    // Loose ball: the closest player on each side goes for it.
    if (iAmClosest) {
      tx = ball.x;
      ty = ball.y;
      speed = 1.1;
    }
  }

  movePlayerToward(player, tx, ty, dt, speed);
  trySteal(player, ball, dt);
}

// The keeper shuffles along the mouth, tracks the ball, and dives at shots.
function updateKeeper(player, ball, dt) {
  const goalX = teamGoalX(player.team);
  const inFront = player.team === 'home' ? 1 : -1;
  const ballComing = (player.team === 'home' && ball.vx < -160) ||
    (player.team === 'away' && ball.vx > 160);
  const ballNear = Math.abs(ball.x - goalX) < 260;

  if (player.dive > 0) {
    player.dive -= dt;
    player.y += player.diveDir * 420 * dt;
    player.x = goalX + inFront * 16;
    clampToPitch(player);
    return;
  }

  if (ballComing && ballNear && Math.abs(ball.y - (PITCH.y + PITCH.h / 2)) < 190) {
    player.dive = 0.45;
    player.diveDir = ball.y > player.y ? 1 : -1;
    return;
  }

  const targetY = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.32;
  movePlayerToward(player, goalX + inFront * 16, targetY, dt, 0.9);
}

// A defender or midfielder close to the ball pokes it loose.
function trySteal(player, ball, dt) {
  if (player.kickCooldown > 0) return;
  const d = Math.hypot(player.x - ball.x, player.y - ball.y);
  if (d < PLAYER.radius + BALL.radius + 5 && ball.lastTouch && ball.lastTouch !== player.team) {
    const goalX = attackGoalX(player.team);
    const away = Math.atan2(ball.y - player.y, ball.x - player.x);
    kickBall(ball, Math.cos(away), Math.sin(away), 300, player.team);
    player.kickCooldown = 0.6;
  }
}

// When an AI player has the ball at its feet, decide: pass or shoot.
function aiWithBall(player, ball, teammates, dt) {
  if (player.kickCooldown > 0) return;
  const goalX = attackGoalX(player.team);
  const goalY = PITCH.y + PITCH.h / 2;
  const distToGoal = Math.hypot(goalX - ball.x, goalY - ball.y);

  // Dribble forward a touch, then decide.
  const dirX = goalX - ball.x;
  const dirY = (goalY - ball.y) * 0.4;
  const len = Math.hypot(dirX, dirY) || 1;
  ball.x += (dirX / len) * 26 * dt;
  ball.y += (dirY / len) * 26 * dt;
  ball.lastTouch = player.team;

  const pressured = nearestOpponentBallCarrier(ball, teammates, player.team) &&
    Math.hypot(nearestOpponentBallCarrier(ball, teammates, player.team).x - ball.x,
      nearestOpponentBallCarrier(ball, teammates, player.team).y - ball.y) < 70;

  if (distToGoal < 240 && (Math.random() < 0.02 + (pressured ? 0.05 : 0))) {
    const aimY = goalY + (Math.random() * 90 - 45);
    kickBall(ball, goalX - ball.x, aimY - ball.y, BALL.shotSpeed * (0.85 + Math.random() * 0.15), player.team);
    player.kickCooldown = 1.0;
    return 'shoot';
  }
  if (pressured || Math.random() < 0.004) {
    // Pass to the teammate furthest up the pitch who is open.
    const candidates = teammates.filter((t) => t !== player && t.role !== 'keeper');
    if (candidates.length) {
      const target = candidates.sort((a, b) =>
        Math.abs(attackGoalX(player.team) - b.x) - Math.abs(attackGoalX(player.team) - a.x))[0];
      kickBall(ball, target.x - ball.x, target.y - ball.y, BALL.passSpeed, player.team);
      player.kickCooldown = 0.8;
      return 'pass';
    }
  }
  return null;
}
