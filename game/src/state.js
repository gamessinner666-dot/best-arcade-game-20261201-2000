export function createGameState(bestScore = 0, seed = 1) {
  const state = {
    width: 1280,
    height: 800,
    mode: 'title',
    seed: (seed >>> 0) || 1,
    rngState: (seed >>> 0) || 1,
    time: 0,
    runTime: 0,
    wave: 1,
    waveProgress: 0,
    waveQuota: 8,
    waveKills: 0,
    waveBannerTimer: 0,
    score: 0,
    bestScore: Math.max(0, bestScore | 0),
    newBest: false,
    lives: 3,
    maxLives: 3,
    heat: 0,
    multiplier: 1,
    bestChain: 1,
    totalKills: 0,
    grazeCount: 0,
    hitstop: 0,
    shakeTime: 0,
    shakeMag: 0,
    shakeX: 0,
    shakeY: 0,
    flashAlpha: 0,
    player: {
      x: 640,
      y: 440,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      bank: 0,
      radius: 10,
      grazeRadius: 68,
      invuln: 0,
      alive: true,
      snapCooldown: 0,
      snapActive: 0,
      snapChord: null,
      snapSweepPoly: null,
      trail: [],
      grazeFlash: 0,
    },
    enemies: [],
    projectiles: [],
    particles: [],
    shockwaves: [],
    popups: [],
    slashArcs: [],
    spawnTimer: 0.4,
    spawnQueue: [],
    nearestThreatId: null,
    nearestThreatDist: Infinity,
    deathCause: '',
    deathKiller: null,
    deathPos: null,
    nextEntityId: 1,
    muted: false,
    shotMode: null,
  };
  seedInitialTrail(state.player);
  return state;
}

export function resetRun(state, startMode = 'playing') {
  state.mode = startMode;
  state.rngState = (state.seed >>> 0) || 1;
  state.runTime = 0;
  state.wave = 1;
  state.waveProgress = 0;
  state.waveQuota = 8;
  state.waveKills = 0;
  state.waveBannerTimer = 1.6;
  state.score = 0;
  state.newBest = false;
  state.lives = 3;
  state.heat = 0;
  state.multiplier = 1;
  state.bestChain = 1;
  state.totalKills = 0;
  state.grazeCount = 0;
  state.hitstop = 0;
  state.shakeTime = 0;
  state.shakeMag = 0;
  state.shakeX = 0;
  state.shakeY = 0;
  state.flashAlpha = 0;
  state.enemies = [];
  state.projectiles = [];
  state.particles = [];
  state.shockwaves = [];
  state.popups = [];
  state.slashArcs = [];
  state.spawnTimer = 0.25;
  state.spawnQueue = [];
  state.nearestThreatId = null;
  state.nearestThreatDist = Infinity;
  state.deathCause = '';
  state.deathKiller = null;
  state.deathPos = null;
  state.nextEntityId = 1;

  const p = state.player;
  p.x = 640;
  p.y = 460;
  p.vx = 0;
  p.vy = 0;
  p.angle = -Math.PI / 2;
  p.bank = 0;
  p.invuln = 0.9;
  p.alive = true;
  p.snapCooldown = 0;
  p.snapActive = 0;
  p.snapChord = null;
  p.snapSweepPoly = null;
  p.grazeFlash = 0;
  seedInitialTrail(p);
}

export function nextRandom(state) {
  let x = state.rngState >>> 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  state.rngState = (x >>> 0) || 1;
  return (state.rngState >>> 0) / 4294967296;
}

export function getHeatTier(multiplier) {
  if (multiplier >= 8) {
    return { mult: 8, name: 'SCARLET', core: '#FFF3EC', edge: '#FF3B24', glow: '#FF7048' };
  }
  if (multiplier >= 4) {
    return { mult: 4, name: 'AMBER', core: '#FFF7DF', edge: '#FFA622', glow: '#FFD466' };
  }
  if (multiplier >= 2) {
    return { mult: 2, name: 'GOLD', core: '#FFFBEB', edge: '#F5C542', glow: '#FFE68A' };
  }
  return { mult: 1, name: 'IVORY', core: '#FFFFFF', edge: '#D8ECFA', glow: '#8CD7F5' };
}

function seedInitialTrail(player) {
  player.trail = [];
  for (let i = 0; i < 18; i++) {
    player.trail.push({
      x: player.x,
      y: player.y + i * 7,
      age: i * 0.035,
    });
  }
}
