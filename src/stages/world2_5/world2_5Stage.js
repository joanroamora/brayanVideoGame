import { STATE } from '../../core/gameState.js';
import { t } from '../../config/i18n.js';
import { SFX } from '../../core/audio.js';
import { DOM, showOverlay, hideOverlay, renderOverlayContent } from '../../core/ui.js';
import { stageManager } from '../../core/stageManager.js';
import { WORLD_2_5_FLAGS, createWorld2_5Rounds } from './levelData.js';
import { renderWorld2_5 } from './world2_5Renderer.js';

const W25 = {
  paused: false,
  status: 'PLAYING', // 'PLAYING' | 'GAMEOVER' | 'VICTORY'
  time: 0,
  fadeIn: 1.0,
  shakeTime: 0,

  carryScore: 0,
  score: 0,
  hp: 5,
  maxHp: 5,
  combo: 0,
  maxCombo: 0,
  perfectCount: 0,
  flagsHit: 0,

  // Round Machine: 'INTRO' | 'GAP' | 'FEINT' | 'ACTIVE' | 'FAIL_REACT'
  roundPhase: 'INTRO',
  phaseTimer: 0,
  rounds: [],
  roundIdx: 0,
  completedRounds: 0,
  totalRounds: 18,

  // Current Round Active State (Supports single, rapid burst sequence, AND simultaneous dual flags!)
  currentRound: null,
  burstStep: 0,          // index into currentRound.flags for 'single' | 'burst'
  dualDone: [],          // flags already pressed during a 'dual' round
  activeFlags: [],       // 1 flag (right hand) or 2 flags ([rightHand, leftHand]) currently shown by Zuleta!
  feintDisplay: null,    // brief fake color shown during Heavy-mode feint
  cueTimeLeft: 0,
  cueTimeMax: 1.8,

  // Caricature Brayan Display (zero dead-time: stays in action pose while next rapid cue begins!)
  brayanPose: 'idle',    // 'idle' | 'red' | 'green' | 'blue' | 'white' | 'fail'
  poseTimer: 0,
  posePop: 0,
  brayanShout: '',
  brayanShoutColor: '#facc15',

  // Petro Animated Cosmic Speech State
  petroSpeechIdx: 0,
  petroSpeechTimer: 0,
  petroMouthWide: false,

  crowdExcite: 0,
  bannerTimer: 0,
  bannerText: '',
  particles: [],
  floatTexts: []
};

function addFloatText(x, y, text, color = '#facc15') {
  W25.floatTexts.push({ x, y, text, color, life: 1.1 });
}

function spawnConfetti(x, y, mainColor, count = 14) {
  const palette = [mainColor, '#facc15', '#ffffff', '#38bdf8', '#f472b6'];
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const sp = 120 + Math.random() * 210;
    W25.particles.push({
      x, y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp - 125,
      size: 4 + Math.random() * 5,
      color: palette[i % palette.length],
      life: 0.45 + Math.random() * 0.4
    });
  }
}

function getOverlayConfig(kind) {
  const L = t();
  const modeLabel = STATE.mode === 'light' ? L.modeBadgeLight : L.modeBadgeHeavy;
  const stats = [
    { label: L.statScore, value: String(W25.score).padStart(6, '0'), color: '#facc15' },
    { label: L.w25StatCues, value: `${W25.completedRounds} / ${W25.totalRounds}`, color: '#4ade80' },
    { label: L.w25StatCombo, value: `x${W25.maxCombo}`, color: '#38bdf8' },
    { label: L.statMode, value: modeLabel, color: '#f472b6' }
  ];
  if (kind === 'PAUSE') {
    return { title: L.w25PauseTitle, sub: L.w25PauseSub, btnText: L.resumeBtn, stats };
  }
  if (kind === 'GAMEOVER') {
    return { title: L.w25GameOverTitle, sub: L.w25GameOverSub, btnText: L.retryBtn, stats };
  }
  return { title: L.w25VictoryTitle, sub: L.w25VictorySub, btnText: L.nextWorld2_5P2Btn, stats };
}

function launchRound() {
  const L = t();
  if (W25.roundIdx >= W25.rounds.length) {
    W25.status = 'VICTORY';
    W25.score += (STATE.mode === 'heavy' ? 2400 : 1400) + W25.hp * 250;
    SFX.victory();
    showOverlay('VICTORY', getOverlayConfig('VICTORY'));
    return;
  }

  const rd = W25.rounds[W25.roundIdx];
  W25.currentRound = rd;
  W25.burstStep = 0;
  W25.dualDone = [];
  W25.petroMouthWide = true;

  // Milestone hype banners
  if (W25.roundIdx === 4) {
    W25.bannerText = L.w25FasterBanner;
    W25.bannerTimer = 1.6;
  } else if (rd.type === 'dual' && W25.roundIdx <= 8 && W25.bannerTimer <= 0) {
    W25.bannerText = L.w25DualBanner;
    W25.bannerTimer = 1.6;
  } else if (W25.roundIdx === W25.totalRounds - 6) {
    W25.bannerText = L.w25ClimaxBanner;
    W25.bannerTimer = 1.9;
    SFX.bossWarning();
  }

  if (rd.feintFrom) {
    // Heavy-mode feint! Flashes fake flag for 0.28s before flipping to the real color!
    W25.roundPhase = 'FEINT';
    W25.phaseTimer = 0.28;
    W25.feintDisplay = rd.feintFrom;
    W25.activeFlags = [rd.feintFrom];
    W25.cueTimeMax = rd.timePerStep;
    W25.cueTimeLeft = rd.timePerStep;
    SFX.blip();
    return;
  }

  activateRoundCue(rd);
}

function activateRoundCue(rd) {
  W25.roundPhase = 'ACTIVE';
  W25.feintDisplay = null;
  if (rd.type === 'dual') {
    W25.activeFlags = [rd.flags[0], rd.flags[1]];
  } else {
    W25.activeFlags = [rd.flags[W25.burstStep]];
  }
  W25.cueTimeMax = rd.timePerStep;
  W25.cueTimeLeft = rd.timePerStep;
  SFX.flagRaise();
}

function triggerPoseFeedback(flagId, pts, isPerfect, extraText = '') {
  const L = t();
  W25.brayanPose = flagId;
  W25.poseTimer = 0.62;
  W25.posePop = 0;
  W25.crowdExcite = 1.0;

  const shouts = L.w25ActionShouts[flagId] || ['¡SÍ!'];
  W25.brayanShout = shouts[Math.floor(Math.random() * shouts.length)];
  W25.brayanShoutColor = WORLD_2_5_FLAGS[flagId].hex;

  if (flagId === 'red') SFX.swearBuzz();
  else if (flagId === 'green') SFX.singerGroove();
  else if (flagId === 'blue') SFX.megaphoneBlast();
  else SFX.heal();

  spawnConfetti(480, 385, WORLD_2_5_FLAGS[flagId].hex, extraText ? 22 : 12);
  const label = extraText || (isPerfect ? `${L.w25Perfect} +${pts}` : `${L.w25Good} +${pts}`);
  addFloatText(480, 290, label, isPerfect || extraText ? '#fde047' : '#4ade80');
}

function completeCurrentRound() {
  const rd = W25.currentRound;
  W25.completedRounds++;
  W25.roundIdx++;
  W25.activeFlags = [];
  SFX.crowdCheer();

  if (W25.completedRounds >= W25.totalRounds) {
    W25.status = 'VICTORY';
    W25.score += (STATE.mode === 'heavy' ? 2400 : 1400) + W25.hp * 250;
    SFX.victory();
    showOverlay('VICTORY', getOverlayConfig('VICTORY'));
    return;
  }

  W25.roundPhase = 'GAP';
  W25.phaseTimer = rd ? rd.gapAfter : 0.22;
}

function handleActionInput(flagId) {
  if (W25.paused || W25.status !== 'PLAYING') return;
  const L = t();

  // Falling for a Heavy-Mode Feint before the real color flips!
  if (W25.roundPhase === 'FEINT') {
    failCurrentRound(L.w25FeintTrap);
    return;
  }
  if (W25.roundPhase !== 'ACTIVE' || !W25.currentRound) return;

  const rd = W25.currentRound;
  const frac = W25.cueTimeLeft / Math.max(0.1, W25.cueTimeMax);
  const isPerfect = frac > 0.50;

  if (rd.type === 'dual') {
    // SIMULTANEOUS DUAL-FLAG ROUND: Must press BOTH colors (in either order)!
    if (rd.flags.includes(flagId) && !W25.dualDone.includes(flagId)) {
      W25.dualDone.push(flagId);
      W25.combo++;
      W25.flagsHit++;
      if (W25.combo > W25.maxCombo) W25.maxCombo = W25.combo;
      if (isPerfect) W25.perfectCount++;

      const finishedDual = (W25.dualDone.length >= 2);
      const pts = (finishedDual ? 380 : 180) + W25.combo * 40;
      W25.score += pts;
      triggerPoseFeedback(flagId, pts, isPerfect, finishedDual ? `${L.w25DualClear} +${pts}` : '');

      if (finishedDual) {
        completeCurrentRound();
      }
    } else if (!rd.flags.includes(flagId)) {
      failCurrentRound(L.w25WrongAction);
    }
  } else {
    // SINGLE OR RAPID BURST SEQUENCE ROUND!
    const expected = rd.flags[W25.burstStep];
    if (flagId === expected) {
      W25.combo++;
      W25.flagsHit++;
      if (W25.combo > W25.maxCombo) W25.maxCombo = W25.combo;
      if (isPerfect) W25.perfectCount++;

      const pts = (isPerfect ? 260 : 180) + W25.combo * 40;
      W25.score += pts;
      W25.burstStep++;

      const finishedBurst = (W25.burstStep >= rd.flags.length);
      const burstTag = (finishedBurst && rd.type === 'burst') ? `${L.w25BurstClear} x${rd.flags.length} +${pts}` : '';
      triggerPoseFeedback(flagId, pts, isPerfect, burstTag);

      if (finishedBurst) {
        completeCurrentRound();
      } else {
        // INSTANTLY flip to the next flag in the burst sequence — ZERO dead time!
        W25.activeFlags = [rd.flags[W25.burstStep]];
        W25.cueTimeMax = rd.timePerStep;
        W25.cueTimeLeft = rd.timePerStep;
        SFX.flagRaise();
      }
    } else {
      failCurrentRound(L.w25WrongAction);
    }
  }
}

function failCurrentRound(reasonText) {
  const L = t();
  W25.hp--;
  W25.combo = 0;
  W25.shakeTime = 0.30;
  W25.activeFlags = [];
  W25.roundPhase = 'FAIL_REACT';
  W25.phaseTimer = 0.65;
  W25.brayanPose = 'fail';
  W25.poseTimer = 0.65;
  W25.brayanShout = L.w25FailShouts[Math.floor(Math.random() * L.w25FailShouts.length)];
  W25.brayanShoutColor = '#ef4444';
  SFX.hurt();
  addFloatText(480, 305, `${reasonText} -1 ♥`, '#f87171');
  spawnConfetti(480, 390, '#ef4444', 10);

  if (W25.hp <= 0) {
    W25.status = 'GAMEOVER';
    SFX.gameover();
    showOverlay('GAMEOVER', getOverlayConfig('GAMEOVER'));
  }
}

function buildWorld2_5(carryScore = 0) {
  const hard = (STATE.mode === 'heavy');
  const L = t();
  W25.paused = false;
  W25.status = 'PLAYING';
  W25.time = 0;
  W25.fadeIn = 1.0;
  W25.shakeTime = 0;

  W25.carryScore = carryScore;
  W25.score = carryScore;
  W25.hp = hard ? 3 : 5;
  W25.maxHp = hard ? 3 : 5;
  W25.combo = 0;
  W25.maxCombo = 0;
  W25.perfectCount = 0;
  W25.flagsHit = 0;

  W25.rounds = createWorld2_5Rounds(hard);
  W25.totalRounds = W25.rounds.length;
  W25.roundIdx = 0;
  W25.completedRounds = 0;
  W25.currentRound = null;
  W25.burstStep = 0;
  W25.dualDone = [];
  W25.activeFlags = [];
  W25.feintDisplay = null;
  W25.roundPhase = 'INTRO';
  W25.phaseTimer = 1.15;

  W25.brayanPose = 'idle';
  W25.poseTimer = 0;
  W25.posePop = 0;
  W25.brayanShout = '';
  W25.petroSpeechIdx = 0;
  W25.petroSpeechTimer = 2.4;
  W25.petroMouthWide = false;
  W25.crowdExcite = 0;
  W25.bannerText = hard ? L.w25StartHeavy : L.w25StartBanner;
  W25.bannerTimer = 1.8;
  W25.particles = [];
  W25.floatTexts = [];

  hideOverlay();
}

export const world2_5Stage = {
  enter(params = {}) {
    DOM.title.style.display = 'none';
    DOM.canvasWrap.style.display = 'flex';
    DOM.dialogue.style.display = 'none';
    DOM.skipBtn.style.display = 'none';
    DOM.world1Controls.style.display = 'none';
    DOM.world2Controls.style.display = 'none';
    DOM.world4Controls.style.display = 'none';
    if (DOM.world23Controls) DOM.world23Controls.style.display = 'none';
    if (DOM.world25Controls) DOM.world25Controls.style.display = 'flex';
    buildWorld2_5(params.carryScore || 0);
  },

  exit() {
    if (DOM.world25Controls) DOM.world25Controls.style.display = 'none';
    hideOverlay();
  },

  onLocalize() {
    if (W25.paused) renderOverlayContent(getOverlayConfig('PAUSE'));
    else if (W25.status !== 'PLAYING') renderOverlayContent(getOverlayConfig(W25.status));
  },

  onAction(action) {
    if (action === 'TOGGLE_PAUSE') {
      if (W25.status !== 'PLAYING') return;
      W25.paused = !W25.paused;
      SFX.blip();
      if (W25.paused) showOverlay('PAUSE', getOverlayConfig('PAUSE'));
      else hideOverlay();
    } else if (action === 'OVERLAY_PRIMARY') {
      if (W25.paused) {
        W25.paused = false;
        hideOverlay();
        SFX.blip();
      } else if (W25.status === 'VICTORY') {
        SFX.start();
        stageManager.goTo('CUTSCENE_2_5_P1_TO_P2', { params: { carryScore: W25.score } });
      } else {
        SFX.start();
        buildWorld2_5(W25.carryScore);
      }
    } else if (action === 'W25_RED') handleActionInput('red');
    else if (action === 'W25_GREEN') handleActionInput('green');
    else if (action === 'W25_BLUE') handleActionInput('blue');
    else if (action === 'W25_WHITE') handleActionInput('white');
  },

  onControl(ctrl, pressed) {
    if (!pressed) return;
    if (ctrl === 'flag_red') handleActionInput('red');
    else if (ctrl === 'flag_green') handleActionInput('green');
    else if (ctrl === 'flag_blue') handleActionInput('blue');
    else if (ctrl === 'flag_white') handleActionInput('white');
  },

  onKeyDown(k, e) {
    if (k === 'p' || k === 'escape') {
      this.onAction('TOGGLE_PAUSE');
      return;
    }
    if (W25.paused || W25.status !== 'PLAYING') {
      if (k === 'enter' || k === ' ') {
        e.preventDefault();
        this.onAction('OVERLAY_PRIMARY');
      }
      return;
    }
    if (k === '1' || k === 'q' || k === 'arrowleft' || k === 'a') {
      e.preventDefault();
      handleActionInput('red');
    } else if (k === '2' || k === 'w' || k === 'arrowup') {
      e.preventDefault();
      handleActionInput('green');
    } else if (k === '3' || k === 'e' || k === 'arrowright' || k === 'd') {
      e.preventDefault();
      handleActionInput('blue');
    } else if (k === '4' || k === 'r' || k === 'arrowdown' || k === 's' || k === ' ') {
      e.preventDefault();
      handleActionInput('white');
    }
  },

  update(dt) {
    if (W25.paused || W25.status !== 'PLAYING') return;

    const L = t();
    W25.time += dt;
    if (W25.fadeIn > 0) W25.fadeIn = Math.max(0, W25.fadeIn - dt * 1.6);
    if (W25.shakeTime > 0) W25.shakeTime = Math.max(0, W25.shakeTime - dt);
    if (W25.bannerTimer > 0) W25.bannerTimer = Math.max(0, W25.bannerTimer - dt);
    if (W25.crowdExcite > 0) W25.crowdExcite = Math.max(0, W25.crowdExcite - dt * 1.4);
    if (W25.posePop < 1) W25.posePop = Math.min(1, W25.posePop + dt * 9.0);
    if (W25.poseTimer > 0) {
      W25.poseTimer -= dt;
      if (W25.poseTimer <= 0 && W25.roundPhase !== 'FAIL_REACT') {
        W25.brayanPose = 'idle';
      }
    }

    W25.petroSpeechTimer -= dt;
    if (W25.petroSpeechTimer <= 0) {
      W25.petroSpeechTimer = 2.4;
      W25.petroSpeechIdx = (W25.petroSpeechIdx + 1) % L.w25PetroLines.length;
    }
    W25.petroMouthWide = (Math.floor(W25.time * 6.5) % 2 === 0);

    // Snappy Zero-Lag Round State Machine
    if (W25.roundPhase === 'INTRO' || W25.roundPhase === 'GAP') {
      W25.phaseTimer -= dt;
      if (W25.phaseTimer <= 0) launchRound();
    } else if (W25.roundPhase === 'FEINT') {
      W25.phaseTimer -= dt;
      if (W25.phaseTimer <= 0) {
        addFloatText(620, 128, L.w25FeintFlip, '#facc15');
        activateRoundCue(W25.currentRound);
      }
    } else if (W25.roundPhase === 'ACTIVE') {
      W25.cueTimeLeft -= dt;
      if (W25.cueTimeLeft <= 0) {
        failCurrentRound(L.w25Timeout);
      }
    } else if (W25.roundPhase === 'FAIL_REACT') {
      W25.phaseTimer -= dt;
      if (W25.phaseTimer <= 0) {
        W25.brayanPose = 'idle';
        // Retry same round index so player still has to clear all rounds, OR advance on miss!
        // Advancing prevents getting stuck on one hard dual, while HP loss punishes misses!
        W25.roundIdx++;
        if (W25.roundIdx >= W25.rounds.length) {
          W25.roundIdx = W25.rounds.length - 1;
        }
        W25.roundPhase = 'GAP';
        W25.phaseTimer = 0.35;
      }
    }

    for (let i = W25.particles.length - 1; i >= 0; i--) {
      const pt = W25.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 450 * dt;
      pt.life -= dt;
      if (pt.life <= 0) W25.particles.splice(i, 1);
    }
    for (let i = W25.floatTexts.length - 1; i >= 0; i--) {
      const ft = W25.floatTexts[i];
      ft.y -= 38 * dt;
      ft.life -= dt;
      if (ft.life <= 0) W25.floatTexts.splice(i, 1);
    }
  },

  render(ctx) {
    renderWorld2_5(ctx, W25);
  }
};
