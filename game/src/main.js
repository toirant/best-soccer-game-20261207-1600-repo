// Sunset Strikers — the game loop and match flow.
// Phases: kickoff -> playing -> goal (celebration) -> playing -> fulltime.
// The human controls the home striker (number 9). The ball sticks to the
// feet of whoever touched it last while it is slow, so dribbling, passing
// and shooting all flow from one touch model. A ?demo= URL parameter puts
// the game into a fixed showcase state for screenshots.

'use strict';

(function startGame() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const audio = createAudio();

  const params = new URLSearchParams(window.location.search);
  const demo = params.get('demo') || '';

  const state = {
    phase: 'kickoff', // kickoff | playing | goal | fulltime | paused
    phaseBeforePause: 'playing',
    score: { home: 0, away: 0 },
    secondsLeft: MATCH_SECONDS,
    charging: 0,
    chargeDir: null,
    goalTimer: 0,
    goalScorer: '',
    excitement: 0,
    now: 0,
    confetti: [],
    controlled: null,
    home: createTeam('home'),
    away: createTeam('away'),
    ball: createBall(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2),
    muted: false,
  };
  state.controlled = state.home.find((p) => p.role === 'striker');

  function allPlayers() {
    return state.home.concat(state.away);
  }

  function resetPositions(kickoffTeam) {
    const spotsHome = formationSpots('home');
    const spotsAway = formationSpots('away');
    const place = (players, spots) => {
      for (const p of players) {
        const s = spots[p.role === 'keeper' ? 'keeper' : p.role === 'defender' ? (p.number === 2 ? 'defender1' : 'defender2') : p.role];
        p.x = s[0];
        p.y = s[1];
        p.vx = 0;
        p.vy = 0;
        p.stamina = STAMINA.max;
        p.dive = 0;
      }
    };
    place(state.home, spotsHome);
    place(state.away, spotsAway);
    state.ball = createBall(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
    const kicker = (kickoffTeam === 'home' ? state.home : state.away).find((p) => p.role === 'striker');
    state.ball.x = kicker.x + (kickoffTeam === 'home' ? 22 : -22);
    state.ball.y = kicker.y;
    state.ball.lastTouch = kickoffTeam;
  }

  function spawnConfetti() {
    state.confetti = [];
    for (let i = 0; i < 160; i++) {
      state.confetti.push({
        x: VIEW_W / 2 + (Math.random() - 0.5) * 500,
        y: PITCH.y + Math.random() * 120,
        vx: (Math.random() - 0.5) * 120,
        vy: 60 + Math.random() * 160,
        color: CROWD_COLORS[Math.floor(Math.random() * CROWD_COLORS.length)],
        size: 4 + Math.random() * 5,
        spin: Math.random() * Math.PI * 2,
      });
    }
  }

  function onGoal(scoringTeam) {
    state.score[scoringTeam]++;
    state.phase = 'goal';
    state.goalTimer = 2.6;
    state.goalScorer = TEAMS[scoringTeam].name;
    state.excitement = 1;
    spawnConfetti();
    audio.goalCheer();
    audio.whistle(1);
  }

  function endMatch() {
    state.phase = 'fulltime';
    state.secondsLeft = 0;
    audio.whistle(3);
  }

  // The controlled striker: run, sprint, dribble, pass, charge a shot.
  function updateControlled(dt) {
    const p = state.controlled;
    if (p.kickCooldown > 0) p.kickCooldown -= dt;
    const move = input.moveVector();
    const sprinting = !!input.keys.sprint && move && p.stamina > 1;
    p.sprinting = sprinting;
    if (sprinting) p.stamina = Math.max(0, p.stamina - STAMINA.sprintDrain * dt);
    else p.stamina = Math.min(STAMINA.max, p.stamina + (move ? STAMINA.regenMoving : STAMINA.regenIdle) * dt);
    const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;

    if (move) {
      p.vx += move.x * PLAYER.accel * dt;
      p.vy += move.y * PLAYER.accel * dt;
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > speed) {
        p.vx = (p.vx / sp) * speed;
        p.vy = (p.vy / sp) * speed;
      }
      p.facing = Math.atan2(move.y, move.x);
    } else {
      p.vx *= Math.exp(-PLAYER.drag * dt);
      p.vy *= Math.exp(-PLAYER.drag * dt);
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    clampToPitch(p);

    // Dribble: a slow ball at the feet follows the player.
    const ball = state.ball;
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (d < PLAYER.radius + BALL.radius + 6 && ballSpeed(ball) < 170) {
      ball.x = p.x + Math.cos(p.facing) * (PLAYER.radius + BALL.radius - 2);
      ball.y = p.y + Math.sin(p.facing) * (PLAYER.radius + BALL.radius - 2);
      ball.vx = p.vx * 0.9;
      ball.vy = p.vy * 0.9;
      ball.lastTouch = 'home';
      p.hasBall = true;
    } else {
      p.hasBall = false;
    }

    if (p.hasBall) {
      // Pass on X, or on a click toward a teammate.
      const click = input.consumeClick();
      if (input.keys.pass || click) {
        passBall(p, click);
        input.keys.pass = false;
      }
      // Shoot: hold Space to charge, release to strike; a click toward
      // the goal shoots at once with medium power.
      if (input.keys.shoot) {
        state.charging = Math.min(1, state.charging + dt * 1.4);
        state.chargeDir = { x: Math.cos(p.facing), y: Math.sin(p.facing) };
      } else if (state.charging > 0) {
        shootBall(p, state.charging);
        state.charging = 0;
      }
    } else {
      state.charging = 0;
    }
  }

  function passBall(player, clickTarget) {
    const ball = state.ball;
    let target = null;
    if (clickTarget) {
      // Pass to the teammate nearest the click.
      target = state.home
        .filter((t) => t !== player)
        .sort((a, b) => Math.hypot(a.x - clickTarget.x, a.y - clickTarget.y) - Math.hypot(b.x - clickTarget.x, b.y - clickTarget.y))[0];
    } else {
      // Pass to the most advanced open teammate.
      const goalX = attackGoalX('home');
      target = state.home
        .filter((t) => t !== player && t.role !== 'keeper')
        .sort((a, b) => Math.abs(goalX - b.x) - Math.abs(goalX - a.x))[0];
    }
    if (!target) return;
    const lead = 0.25;
    const tx = target.x + target.vx * lead;
    const ty = target.y + target.vy * lead;
    kickBall(ball, tx - ball.x, ty - ball.y, BALL.passSpeed, 'home');
    player.kickCooldown = 0.5;
    audio.pass();
  }

  function shootBall(player, power) {
    const ball = state.ball;
    const goalX = attackGoalX('home');
    const goalY = PITCH.y + PITCH.h / 2;
    // Aim slightly off-centre so keepers have a chance; full power is wild.
    const spread = (1 - power) * 30 + power * 70;
    const aimY = goalY + (Math.random() * 2 - 1) * spread;
    const speed = BALL.passSpeed + power * (BALL.shotSpeed - BALL.passSpeed);
    kickBall(ball, goalX - ball.x, aimY - ball.y, speed, 'home');
    player.kickCooldown = 0.7;
    player.stamina = Math.max(0, player.stamina - STAMINA.shotCost);
    audio.kick(power);
  }

  function updateAi(dt) {
    for (const p of state.away) {
      if (p.hasBall || Math.hypot(p.x - state.ball.x, p.y - state.ball.y) < PLAYER.radius + BALL.radius + 6) {
        p.hasBall = true;
      } else {
        p.hasBall = false;
      }
      updateAiPlayer(p, state.ball, allPlayers(), dt, state.now);
      if (p.hasBall && state.ball.lastTouch === 'away') {
        const action = aiWithBall(p, state.ball, state.away, dt);
        if (action === 'shoot') audio.kick(0.8);
        if (action === 'pass') audio.pass();
      }
    }
    for (const p of state.home) {
      if (p === state.controlled) continue;
      updateAiPlayer(p, state.ball, allPlayers(), dt, state.now);
      if (p.hasBall && state.ball.lastTouch === 'home') {
        const action = aiWithBall(p, state.ball, state.home, dt);
        if (action === 'shoot') audio.kick(0.8);
        if (action === 'pass') audio.pass();
      }
    }
  }

  function updateBallPossession() {
    // A slow ball near a player's feet is theirs; a fast ball is loose.
    const ball = state.ball;
    if (ballSpeed(ball) > 170) return;
    for (const p of allPlayers()) {
      if (Math.hypot(p.x - ball.x, p.y - ball.y) < PLAYER.radius + BALL.radius + 4) {
        ball.lastTouch = p.team;
        p.hasBall = true;
      }
    }
  }

  function update(dt) {
    state.now += dt;
    if (input.consumePress('mutePressed')) {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
    }

    if (state.phase === 'kickoff') {
      if (input.consumePress('confirmPressed') || input.consumeClick()) {
        audio.unlock();
        audio.kickoffJingle();
        audio.whistle(1);
        state.phase = 'playing';
      }
      return;
    }

    if (state.phase === 'paused') {
      if (input.consumePress('pausePressed')) state.phase = state.phaseBeforePause;
      return;
    }

    if (input.consumePress('pausePressed')) {
      state.phaseBeforePause = state.phase;
      state.phase = 'paused';
      return;
    }

    if (state.phase === 'goal') {
      state.goalTimer -= dt;
      updateBall(state.ball, dt);
      updateConfetti(dt);
      if (state.goalTimer <= 0) {
        state.excitement = 0;
        state.confetti = [];
        resetPositions(state.score.home >= state.score.away ? 'away' : 'home');
        state.phase = 'playing';
      }
      return;
    }

    if (state.phase === 'fulltime') {
      updateConfetti(dt);
      if (input.consumePress('restartPressed')) {
        state.score = { home: 0, away: 0 };
        state.secondsLeft = MATCH_SECONDS;
        state.confetti = [];
        resetPositions('home');
        state.phase = 'kickoff';
      }
      return;
    }

    // Playing.
    state.secondsLeft -= dt;
    if (state.secondsLeft <= 0) {
      endMatch();
      return;
    }
    updateControlled(dt);
    updateAi(dt);
    updateBall(state.ball, dt);
    updateBallPossession();
    const scorer = checkGoal(state.ball);
    if (scorer) onGoal(scorer);
  }

  function updateConfetti(dt) {
    for (const c of state.confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.spin += dt * 6;
    }
    state.confetti = state.confetti.filter((c) => c.y < VIEW_H + 20);
  }

  function render() {
    // Evening sky and stands around the pitch.
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#1b2a4a');
    sky.addColorStop(0.5, '#2c4a6e');
    sky.addColorStop(1, '#17233d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawCrowd(ctx, state.excitement, state.now);
    // Floodlight glow in the corners.
    ctx.fillStyle = 'rgba(255,240,180,0.06)';
    ctx.beginPath();
    ctx.arc(0, 0, 260, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(VIEW_W, 0, 260, 0, Math.PI * 2);
    ctx.fill();

    drawPitch(ctx);
    drawGoals(ctx);
    for (const p of allPlayers()) drawPlayer(ctx, p, p === state.controlled && state.phase === 'playing', state.now);
    drawBall(ctx, state.ball);

    // Confetti over the pitch.
    for (const c of state.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.spin);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
      ctx.restore();
    }

    drawScoreboard(ctx, state.score, state.secondsLeft, state.phase);
    drawHud(ctx, state);
    if (state.muted) {
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('MUTED (M)', VIEW_W - 16, 30);
    }
    if (state.phase === 'kickoff') drawKickoffOverlay(ctx);
    if (state.phase === 'goal') drawGoalOverlay(ctx, state.goalScorer, state.score);
    if (state.phase === 'fulltime') drawFullTimeOverlay(ctx, state.score);
    if (state.phase === 'paused') drawPausedOverlay(ctx);
  }

  // Fixed showcase states for screenshots: real renders of the game code,
  // with the match frozen at a chosen moment.
  function applyDemo() {
    if (demo === 'kickoff') {
      resetPositions('home');
      state.phase = 'kickoff';
    } else if (demo === 'play') {
      resetPositions('home');
      state.phase = 'playing';
      state.secondsLeft = 74;
      state.score = { home: 1, away: 1 };
      state.ball.x = PITCH.x + PITCH.w * 0.68;
      state.ball.y = PITCH.y + PITCH.h * 0.42;
      state.ball.vx = 260;
      state.ball.vy = -60;
      state.ball.lastTouch = 'home';
      const striker = state.home.find((p) => p.role === 'striker');
      striker.x = state.ball.x - 40;
      striker.y = state.ball.y + 26;
      const mid = state.home.find((p) => p.role === 'midfielder');
      mid.x = state.ball.x - 150;
      mid.y = state.ball.y + 90;
      const def = state.away.find((p) => p.number === 2);
      def.x = state.ball.x + 60;
      def.y = state.ball.y - 30;
      const keeper = state.away.find((p) => p.role === 'keeper');
      keeper.y = PITCH.y + PITCH.h / 2 + 30;
    } else if (demo === 'goal') {
      resetPositions('home');
      state.phase = 'goal';
      state.goalTimer = 99;
      state.secondsLeft = 83;
      state.score = { home: 2, away: 1 };
      state.goalScorer = TEAMS.home.name;
      state.excitement = 1;
      state.ball.x = PITCH.x + PITCH.w + GOAL.depth - 6;
      state.ball.y = PITCH.y + PITCH.h / 2 - 12;
      state.ball.vx = 0;
      state.ball.vy = 0;
      spawnConfetti();
    } else if (demo === 'end') {
      resetPositions('home');
      state.phase = 'fulltime';
      state.secondsLeft = 0;
      state.score = { home: 3, away: 2 };
      state.excitement = 0.4;
      spawnConfetti();
    }
  }

  applyDemo();
  render();

  let last = performance.now();
  function frame(nowMs) {
    const dt = Math.min(0.05, (nowMs - last) / 1000);
    last = nowMs;
    if (!demo) {
      update(dt);
      render();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
