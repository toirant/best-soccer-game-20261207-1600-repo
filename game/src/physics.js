// Sunset Strikers — ball physics and goal detection.
// The ball rolls with friction, bounces off the goal posts, and only
// crosses the line through the mouth. A goal is called the moment the
// ball's centre passes the goal line inside the mouth.

'use strict';

function createBall(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    spin: 0,
    lastTouch: null, // 'home' | 'away' | null
    rolling: false,
  };
}

function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

function updateBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const decay = Math.exp(-BALL.friction * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  if (ballSpeed(ball) < BALL.stopSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.rolling = ballSpeed(ball) > 12;
  ball.spin += ballSpeed(ball) * dt * 0.02;
  keepBallInPitch(ball);
}

// The touchlines bounce the ball back; the goal lines bounce it back
// everywhere except through the mouth, where it flies into the net.
function keepBallInPitch(ball) {
  const top = PITCH.y;
  const bottom = PITCH.y + PITCH.h;
  const left = PITCH.x;
  const right = PITCH.x + PITCH.w;
  const goalTop = PITCH.y + PITCH.h / 2 - GOAL.mouth / 2;
  const goalBottom = PITCH.y + PITCH.h / 2 + GOAL.mouth / 2;
  const r = BALL.radius;

  if (ball.y - r < top) { ball.y = top + r; ball.vy = Math.abs(ball.vy) * 0.72; }
  if (ball.y + r > bottom) { ball.y = bottom - r; ball.vy = -Math.abs(ball.vy) * 0.72; }

  const inMouth = ball.y > goalTop + 2 && ball.y < goalBottom - 2;
  if (ball.x - r < left && !inMouth) {
    ball.x = left + r;
    ball.vx = Math.abs(ball.vx) * 0.72;
    postClank(ball);
  }
  if (ball.x + r > right && !inMouth) {
    ball.x = right - r;
    ball.vx = -Math.abs(ball.vx) * 0.72;
    postClank(ball);
  }
  // Inside the net the ball slows hard and stops against the back netting.
  if (ball.x < left - GOAL.depth) { ball.x = left - GOAL.depth; ball.vx = 0; ball.vy *= 0.4; }
  if (ball.x > right + GOAL.depth) { ball.x = right + GOAL.depth; ball.vx = 0; ball.vy *= 0.4; }
}

function postClank(ball) {
  // A post hit is a sharp bounce; the sound is triggered by the caller
  // reading the ball's speed change, so this stays a pure physics helper.
  ball.vx *= 0.98;
}

// Returns 'home' when the away goal is breached, 'away' for the home goal,
// or null. The scorer is the team that attacked that goal.
function checkGoal(ball) {
  const goalTop = PITCH.y + PITCH.h / 2 - GOAL.mouth / 2;
  const goalBottom = PITCH.y + PITCH.h / 2 + GOAL.mouth / 2;
  if (ball.y < goalTop + 2 || ball.y > goalBottom - 2) return null;
  if (ball.x < PITCH.x - 4) return 'away'; // ball crossed the home line
  if (ball.x > PITCH.x + PITCH.w + 4) return 'home'; // ball crossed the away line
  return null;
}

// Kick the ball in a direction with a given speed, capping it.
function kickBall(ball, dx, dy, speed, team) {
  const len = Math.hypot(dx, dy) || 1;
  const capped = Math.min(speed, BALL.maxKickSpeed);
  ball.vx = (dx / len) * capped;
  ball.vy = (dy / len) * capped;
  ball.lastTouch = team;
}

// Nudge the ball so it never sits exactly on a player after a tackle.
function separateBallFrom(ball, player) {
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const dist = Math.hypot(dx, dy);
  const min = PLAYER.radius + BALL.radius + 1;
  if (dist > 0 && dist < min) {
    ball.x = player.x + (dx / dist) * min;
    ball.y = player.y + (dy / dist) * min;
  }
}
