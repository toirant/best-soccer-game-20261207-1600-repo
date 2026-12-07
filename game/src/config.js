// Sunset Strikers — shared constants for the pitch, the teams and the match.
// Every number here is a design choice for a fast 5-a-side street game:
// a small pitch, short halves and a ball that never stops moving.

'use strict';

// The canvas the game draws on. The page scales it to the window.
const VIEW_W = 1280;
const VIEW_H = 720;

// The pitch lives inside the stands. Its top-left corner and size.
const PITCH = {
  x: 90,
  y: 110,
  w: 1100,
  h: 500,
  lineWidth: 3,
  stripeCount: 10,
};

// A goal mouth is a gap in the end line, with a net drawn behind it.
const GOAL = {
  mouth: 150, // height of the opening, in pixels
  depth: 34, // how far the net sticks out past the line
};

// How long a match lasts, in seconds of game clock.
const MATCH_SECONDS = 120;

// Player size and speed. Sprinting is faster but drains stamina.
const PLAYER = {
  radius: 13,
  walkSpeed: 205,
  sprintSpeed: 295,
  accel: 1500,
  drag: 6.5,
};

// The ball: light, quick, and it slows on grass.
const BALL = {
  radius: 9,
  friction: 0.55, // per-second velocity decay
  stopSpeed: 6,
  maxKickSpeed: 640,
  passSpeed: 430,
  shotSpeed: 780,
};

// Stamina: sprint drains it, standing still refills it fastest.
const STAMINA = {
  max: 100,
  sprintDrain: 34,
  regenIdle: 22,
  regenMoving: 10,
  shotCost: 12,
};

// The two teams. Original names, original kits.
const TEAMS = {
  home: {
    name: 'Sunset Strikers',
    short: 'SUN',
    shirt: '#e63b2e',
    shorts: '#ffffff',
    socks: '#e63b2e',
    trim: '#ffd23f',
  },
  away: {
    name: 'Harbour Rovers',
    short: 'HAR',
    shirt: '#2456d6',
    shorts: '#101828',
    socks: '#2456d6',
    trim: '#7dd3fc',
  },
};

// Crowd colours, picked from a summer-evening palette.
const CROWD_COLORS = [
  '#f4a259', '#e76f51', '#f7ede2', '#84a98c', '#f6bd60',
  '#e5989b', '#a8dadc', '#ffb703', '#90be6d', '#f9c74f',
];

// Where the match clock ticks and what the scoreboard shows.
const SCOREBOARD = {
  x: VIEW_W / 2 - 190,
  y: 14,
  w: 380,
  h: 62,
};
