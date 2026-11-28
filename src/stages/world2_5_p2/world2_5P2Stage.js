import { STATE } from '../../core/gameState.js';
import { t } from '../../config/i18n.js';
import { SFX } from '../../core/audio.js';
import { DOM, showOverlay, hideOverlay, renderOverlayContent } from '../../core/ui.js';
import { WORLD_2_5_P2_CONFIG, createWorld2_5P2Entities } from './levelData.js';
import { renderWorld2_5P2 } from './world2_5P2Renderer.js';

const {
  groundY: GROUND_Y,
  boss1ArenaX: B1_X,
  boss2ArenaX: B2_X,
  arenaW: ARENA_W,
  petroX: PETRO_X,
  levelLen: LEVEL_LEN
} = WORLD_2_5_P2_CONFIG;

const W25B = {
  paused: false,
  status: 'PLAYING', // 'PLAYING' | 'GAMEOVER' | 'VICTORY'
  // Phases: 'ZONE_1' | 'BOSS1_INTRO' | 'BOSS1_FIGHT' | 'ZONE_3' | 'BOSS2_INTRO' | 'BOSS2_FIGHT' | 'FINAL_WALK' | 'TOUCH_CLIMAX'
  phase: 'ZONE_1',
  phaseTimer: 0,
  time: 0,
  fadeIn: 1.0,
  camX: 0,
  shakeTime: 0,

  carryScore: 0,
  score: 0,
  mobKo: 0,
  bossesCleared: 0,
  whipsDodged: 0,
  barrelsDodged: 0,
  touchProgress: 0,

  player: {
    x: 90, y: GROUND_Y - 96, w: 42, h: 96,
    vx: 0, vy: 0, facing: 1, onGround: true,
    crouching: false,
    coyote: 0, jumpBuffer: 0, walkTimer: 0, walkFrame: 0,
    attackTimer: 0, attackCd: 0, throwCd: 0,
    hp: 5, maxHp: 5, invuln: 0, slowTimer: 0
  },

  keys: { left: false, right: false, crouch: false, jump: false, jumpHeld: false },

  // BOSS #1: MINISTRO 1 (Leather BDSM Harness + Cracking Bullwhip!)
  boss1: {
    active: false, defeated: false,
    x: B1_X + 740, y: GROUND_Y - 122, w: 68, h: 122,
    vx: 0, vy: 0, facing: -1,
    hp: 14, maxHp: 14, hitFlash: 0, invuln: 0,
    state: 'idle', // 'idle' | 'whip_warn' | 'whip_crack' | 'leap_warn' | 'leap' | 'flurry' | 'vulnerable' | 'defeated'
    stateT: 0,
    whipHigh: false, // false = low whip (JUMP!), true = high whip (DUCK!)
    whipRange: 0,
    patternIdx: 0,
    flurryLeft: 0,
    shoutText: '', shoutT: 0
  },

  // BOSS #2: MINISTRO 2 — RICARDO ROA (Black Suit, Red Tie, Skinny-Iguana Ecopetrol Barrels!)
  boss2: {
    active: false, defeated: false,
    x: B2_X + 740, y: GROUND_Y - 122, w: 68, h: 122,
    vx: 0, vy: 0, facing: -1,
    hp: 16, maxHp: 16, hitFlash: 0, invuln: 0,
    state: 'idle', // 'idle' | 'roll_warn' | 'roll_throw' | 'lob_warn' | 'lob_barrels' | 'rush_warn' | 'rush' | 'vulnerable' | 'defeated'
    stateT: 0,
    lobLeft: 0,
    patternIdx: 0,
    shoutText: '', shoutT: 0
  },

  platforms: [],
  enemies: [],
  items: [],
  oilPuddles: [],
  playerShots: [],   // Thrown protest placards/briefcases from Brayan!
  enemyShots: [],    // Mob flyers / camera flashes / whip shockwaves / corrupt bills!
  barrels: [],       // Rolling & arcing Ecopetrol skinny-iguana oil barrels!
  particles: [],
  floatTexts: [],
  bannerText: '',
  bannerTimer: 0
};

function addFloatText(x, y, text, color = '#facc15') {
  W25B.floatTexts.push({ x, y, text, color, life: 1.3 });
}

function spawnParticles(x, y, color, count = 10, spread = 160) {
  for (let i = 0; i < count; i++) {
    W25B.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * spread,
      vy: -55 - Math.random() * spread * 0.9,
      size: 3 + Math.random() * 4,
      color,
      life: 0.42 + Math.random() * 0.35
    });
  }
}

function getOverlayConfig(kind) {
  const L = t();
  const modeLabel = STATE.mode === 'light' ? L.modeBadgeLight : L.modeBadgeHeavy;
  const stats = [
    { label: L.statScore, value: String(W25B.score).padStart(6, '0'), color: '#facc15' },
    { label: L.w25P2StatMob, value: W25B.mobKo, color: '#f472b6' },
    { label: L.w25P2StatBosses, value: `${W25B.bossesCleared} / 2`, color: '#4ade80' },
    { label: L.statMode, value: modeLabel, color: '#38bdf8' }
  ];
  if (kind === 'PAUSE') {
    return { title: L.w25P2PauseTitle, sub: L.w25P2PauseSub, btnText: L.resumeBtn, stats };
  }
  if (kind === 'GAMEOVER') {
    return { title: L.w25P2GameOverTitle, sub: L.w25P2GameOverSub, btnText: L.retryBtn, stats };
  }
  return { title: L.w25P2VictoryTitle, sub: L.w25P2VictorySub, btnText: L.playAgainBtn, stats };
}

function damagePlayer(msgKey = 'hit') {
  const P = W25B.player;
  if (P.invuln > 0 || W25B.status !== 'PLAYING' || W25B.phase === 'TOUCH_CLIMAX') return;
  const L = t();
  P.hp--;
  P.invuln = STATE.mode === 'heavy' ? 1.05 : 1.45;
  W25B.shakeTime = 0.28;
  P.vy = -250;

  const msg = msgKey === 'whip' ? L.w25P2HitWhip
    : msgKey === 'barrel' ? L.w25P2HitBarrel
    : msgKey === 'oil' ? L.w25P2HitOil
    : msgKey === 'bills' ? L.w25P2HitBills
    : L.w25P2HitMob;

  SFX.hurt();
  addFloatText(P.x + 20, P.y - 14, msg, '#ef4444');
  spawnParticles(P.x + P.w / 2, P.y + P.h / 2, '#ef4444', 12, 180);

  if (P.hp <= 0) {
    W25B.status = 'GAMEOVER';
    SFX.gameover();
    showOverlay('GAMEOVER', getOverlayConfig('GAMEOVER'));
  }
}

function damageBoss(boss, bossNum, dmg, hitX, hitY) {
  if (!boss.active || boss.invuln > 0 || boss.defeated) return;
  const L = t();
  boss.hp = Math.max(0, boss.hp - dmg);
  boss.hitFlash = 0.24;
  boss.invuln = 0.30;
  W25B.score += 150 * dmg;
  W25B.shakeTime = 0.16;
  SFX.bossHit();
  addFloatText(boss.x + boss.w / 2, boss.y - 12, `-${dmg} HP!`, '#fde047');
  spawnParticles(hitX, hitY, bossNum === 1 ? '#f472b6' : '#4ade80', 14, 195);

  if (boss.hp <= 0) {
    boss.defeated = true;
    boss.active = false;
    boss.state = 'defeated';
    W25B.bossesCleared++;
    W25B.score += (STATE.mode === 'heavy' ? 1800 : 1200);
    W25B.enemyShots = [];
    W25B.barrels = [];
    SFX.bossDefeat();
    spawnParticles(boss.x + boss.w / 2, boss.y + 50, '#facc15', 28, 280);
    spawnParticles(boss.x + boss.w / 2, boss.y + 50, '#f472b6', 20, 240);

    if (bossNum === 1) {
      W25B.phase = 'ZONE_3';
      W25B.bannerText = L.w25P2Boss1Defeated;
      W25B.bannerTimer = 2.6;
    } else {
      W25B.phase = 'FINAL_WALK';
      W25B.bannerText = L.w25P2Boss2Defeated;
      W25B.bannerTimer = 3.2;
      SFX.crowdCheer();
    }
  }
}

function performAttack() {
  if (W25B.paused || W25B.status !== 'PLAYING') return;
  if (W25B.phase === 'BOSS1_INTRO' || W25B.phase === 'BOSS2_INTRO' || W25B.phase === 'TOUCH_CLIMAX') return;
  const P = W25B.player;
  if (P.attackCd > 0) return;

  P.attackTimer = 0.26;
  P.attackCd = 0.32;
  SFX.briefcase();

  // Melee sweep directly ahead of Brayan!
  const mx0 = P.facing > 0 ? (P.x + P.w - 4) : (P.x - 68);
  const mx1 = P.facing > 0 ? (P.x + P.w + 68) : (P.x + 4);
  const my0 = P.y + 6;
  const my1 = P.y + P.h - 2;

  for (const e of W25B.enemies) {
    if (!e.alive) continue;
    if (e.x + e.w > mx0 && e.x < mx1 && e.y + e.h > my0 && e.y < my1) {
      e.hp -= 2;
      e.hitFlash = 0.22;
      e.x += P.facing * 26;
      if (e.hp <= 0) {
        e.alive = false;
        W25B.mobKo++;
        W25B.score += 220;
        SFX.stomp();
        addFloatText(e.x + 20, e.y - 8, '+220 KO!', '#4ade80');
        spawnParticles(e.x + e.w / 2, e.y + 42, '#facc15', 12, 180);
      } else {
        SFX.bossHit();
        spawnParticles(e.x + e.w / 2, e.y + 42, '#fde047', 7, 130);
      }
    }
  }

  // Hit Boss 1 or Boss 2 with melee (2 dmg!)
  if (W25B.phase === 'BOSS1_FIGHT' && W25B.boss1.active) {
    const B = W25B.boss1;
    if (B.x + B.w > mx0 && B.x < mx1 && B.y + B.h > my0 && B.y < my1) {
      damageBoss(B, 1, 2, B.x + B.w / 2, B.y + 48);
    }
  }
  if (W25B.phase === 'BOSS2_FIGHT' && W25B.boss2.active) {
    const B = W25B.boss2;
    if (B.x + B.w > mx0 && B.x < mx1 && B.y + B.h > my0 && B.y < my1) {
      damageBoss(B, 2, 2, B.x + B.w / 2, B.y + 48);
    }
  }

  // Also hurl a spinning placard/briefcase projectile on short cooldown!
  if (P.throwCd <= 0) {
    P.throwCd = 0.54;
    W25B.playerShots.push({
      x: P.x + (P.facing > 0 ? P.w + 8 : -8),
      y: P.y + (P.crouching ? 24 : 40),
      vx: P.facing * 460,
      rot: 0,
      life: 1.05
    });
  }
}

function buildWorld2_5P2(carryScore = 0) {
  const hard = (STATE.mode === 'heavy');
  const L = t();
  W25B.paused = false;
  W25B.status = 'PLAYING';
  W25B.phase = 'ZONE_1';
  W25B.phaseTimer = 0;
  W25B.time = 0;
  W25B.fadeIn = 1.0;
  W25B.camX = 0;
  W25B.shakeTime = 0;

  W25B.carryScore = carryScore;
  W25B.score = carryScore;
  W25B.mobKo = 0;
  W25B.bossesCleared = 0;
  W25B.whipsDodged = 0;
  W25B.barrelsDodged = 0;
  W25B.touchProgress = 0;

  W25B.player = {
    x: 90, y: GROUND_Y - 96, w: 42, h: 96,
    vx: 0, vy: 0, facing: 1, onGround: true,
    crouching: false,
    coyote: 0, jumpBuffer: 0, walkTimer: 0, walkFrame: 0,
    attackTimer: 0, attackCd: 0, throwCd: 0,
    hp: hard ? 3 : 5, maxHp: hard ? 3 : 5, invuln: 0, slowTimer: 0
  };
  W25B.keys = { left: false, right: false, crouch: false, jump: false, jumpHeld: false };

  W25B.boss1 = {
    active: false, defeated: false,
    x: B1_X + 740, y: GROUND_Y - 122, w: 68, h: 122,
    vx: 0, vy: 0, facing: -1,
    hp: hard ? 20 : 14, maxHp: hard ? 20 : 14, hitFlash: 0, invuln: 0,
    state: 'idle', stateT: 0.9, whipHigh: false, whipRange: 0,
    patternIdx: 0, flurryLeft: 0, shoutText: '', shoutT: 0
  };

  W25B.boss2 = {
    active: false, defeated: false,
    x: B2_X + 740, y: GROUND_Y - 122, w: 68, h: 122,
    vx: 0, vy: 0, facing: -1,
    hp: hard ? 22 : 16, maxHp: hard ? 22 : 16, hitFlash: 0, invuln: 0,
    state: 'idle', stateT: 0.9, lobLeft: 0,
    patternIdx: 0, shoutText: '', shoutT: 0
  };

  const ent = createWorld2_5P2Entities(hard);
  W25B.platforms = ent.platforms;
  W25B.enemies = ent.enemies;
  W25B.items = ent.items;
  W25B.oilPuddles = ent.oilPuddles;

  W25B.playerShots = [];
  W25B.enemyShots = [];
  W25B.barrels = [];
  W25B.particles = [];
  W25B.floatTexts = [];
  W25B.bannerText = L.w25P2StartBanner;
  W25B.bannerTimer = 2.6;

  hideOverlay();
}

export const world2_5P2Stage = {
  enter(params = {}) {
    DOM.title.style.display = 'none';
    DOM.canvasWrap.style.display = 'flex';
    DOM.dialogue.style.display = 'none';
    DOM.skipBtn.style.display = 'none';
    DOM.world1Controls.style.display = 'none';
    DOM.world2Controls.style.display = 'none';
    if (DOM.world23Controls) DOM.world23Controls.style.display = 'none';
    if (DOM.world25Controls) DOM.world25Controls.style.display = 'none';
    DOM.world4Controls.style.display = 'flex';
    buildWorld2_5P2(params.carryScore || 0);
  },

  exit() {
    W25B.keys = { left: false, right: false, crouch: false, jump: false, jumpHeld: false };
    DOM.world4Controls.style.display = 'none';
    hideOverlay();
  },

  onLocalize() {
    const L = t();
    DOM.btnW4Pause.textContent = W25B.paused ? L.resumeBtn : L.pauseBtn;
    if (W25B.paused || W25B.status !== 'PLAYING') {
      const kind = DOM.overlay.dataset.kind || (W25B.paused ? 'PAUSE' : W25B.status);
      renderOverlayContent(getOverlayConfig(kind));
    }
  },

  onAction(action) {
    if (action === 'TOGGLE_PAUSE') {
      if (W25B.status !== 'PLAYING') return;
      W25B.paused = !W25B.paused;
      SFX.blip();
      if (W25B.paused) showOverlay('PAUSE', getOverlayConfig('PAUSE'));
      else hideOverlay();
      this.onLocalize();
    } else if (action === 'OVERLAY_PRIMARY') {
      SFX.select();
      const kind = DOM.overlay.dataset.kind;
      if (kind === 'PAUSE') {
        W25B.paused = false;
        hideOverlay();
        this.onLocalize();
      } else {
        SFX.start();
        buildWorld2_5P2(W25B.carryScore);
        this.onLocalize();
      }
    }
  },

  onControl(ctrl, pressed) {
    if (ctrl === 'left' || ctrl === 'right' || ctrl === 'crouch') {
      W25B.keys[ctrl] = pressed;
    } else if (ctrl === 'jump') {
      W25B.keys.jump = pressed;
      if (pressed) {
        W25B.keys.jumpHeld = true;
        W25B.player.jumpBuffer = 0.14;
      } else {
        W25B.keys.jumpHeld = false;
      }
    } else if (ctrl === 'attack' && pressed) {
      performAttack();
    }
  },

  onKeyDown(k, e) {
    if (k === 'p' || k === 'escape') {
      this.onAction('TOGGLE_PAUSE');
      return;
    }
    if (W25B.paused || W25B.status !== 'PLAYING') {
      if (k === 'enter' || k === ' ') {
        e.preventDefault();
        this.onAction('OVERLAY_PRIMARY');
      }
      return;
    }
    if (k === 'arrowleft' || k === 'a') W25B.keys.left = true;
    if (k === 'arrowright' || k === 'd') W25B.keys.right = true;
    if (k === 'arrowdown' || k === 's') { e.preventDefault(); W25B.keys.crouch = true; }
    if (k === ' ' || k === 'arrowup' || k === 'w') {
      e.preventDefault();
      if (!W25B.keys.jumpHeld) W25B.player.jumpBuffer = 0.14;
      W25B.keys.jumpHeld = true;
    }
    if (k === 'j' || k === 'z' || k === 'f' || k === 'shift' || k === 'k') {
      e.preventDefault();
      performAttack();
    }
  },

  onKeyUp(k) {
    if (k === 'arrowleft' || k === 'a') W25B.keys.left = false;
    if (k === 'arrowright' || k === 'd') W25B.keys.right = false;
    if (k === 'arrowdown' || k === 's') W25B.keys.crouch = false;
    if (k === ' ' || k === 'arrowup' || k === 'w') W25B.keys.jumpHeld = false;
  },

  update(dt) {
    if (W25B.paused || W25B.status !== 'PLAYING') return;
    const hard = (STATE.mode === 'heavy');
    const L = t();
    W25B.time += dt;
    if (W25B.fadeIn > 0) W25B.fadeIn = Math.max(0, W25B.fadeIn - dt * 1.1);
    if (W25B.shakeTime > 0) W25B.shakeTime = Math.max(0, W25B.shakeTime - dt);
    if (W25B.bannerTimer > 0) W25B.bannerTimer = Math.max(0, W25B.bannerTimer - dt);

    const P = W25B.player;
    if (P.invuln > 0) P.invuln = Math.max(0, P.invuln - dt);
    if (P.attackTimer > 0) P.attackTimer = Math.max(0, P.attackTimer - dt);
    if (P.attackCd > 0) P.attackCd = Math.max(0, P.attackCd - dt);
    if (P.throwCd > 0) P.throwCd = Math.max(0, P.throwCd - dt);
    if (P.slowTimer > 0) P.slowTimer = Math.max(0, P.slowTimer - dt);

    // =========================================================================
    // CLIMAX: BRAYAN TOUCHES EL LÍDER INTERGALÁCTICO PETRO ("VIRUS DE LA VIDA"!)
    // =========================================================================
    if (W25B.phase === 'TOUCH_CLIMAX') {
      W25B.phaseTimer -= dt;
      W25B.touchProgress = Math.min(1, W25B.touchProgress + dt * 0.55);
      // Cosmic levitation + green/cyan Virus de la Vida sparkles!
      P.y = GROUND_Y - P.h - Math.sin(W25B.touchProgress * Math.PI) * 34;
      if (Math.random() < 0.55) {
        spawnParticles(P.x + P.w / 2, P.y + 42, Math.random() < 0.5 ? '#4ade80' : '#38bdf8', 2, 160);
      }
      if (W25B.phaseTimer <= 0) {
        W25B.status = 'VICTORY';
        W25B.score += (hard ? 3000 : 2000) + P.hp * 300;
        SFX.victory();
        showOverlay('VICTORY', getOverlayConfig('VICTORY'));
      }
      updateParticlesAndFloats(dt);
      return;
    }

    // =========================================================================
    // PLAYER MOVEMENT, CROUCH & PLATFORM PHYSICS
    // =========================================================================
    const lockInput = (W25B.phase === 'BOSS1_INTRO' || W25B.phase === 'BOSS2_INTRO');
    const wantsCrouch = W25B.keys.crouch && P.onGround && !lockInput;
    if (wantsCrouch && !P.crouching) {
      P.crouching = true;
      P.y += 38;
      P.h = 58;
    } else if (!wantsCrouch && P.crouching) {
      P.crouching = false;
      P.y -= 38;
      P.h = 96;
    }

    const baseSpd = P.crouching ? 92 : (P.slowTimer > 0 ? 155 : 284);
    P.vx = 0;
    if (!lockInput) {
      if (W25B.keys.left) { P.vx = -baseSpd; P.facing = -1; }
      if (W25B.keys.right) { P.vx = baseSpd; P.facing = 1; }
    }

    let minX = 24;
    let maxX = LEVEL_LEN - 90;
    if (W25B.phase === 'BOSS1_INTRO' || W25B.phase === 'BOSS1_FIGHT') {
      minX = B1_X + 24;
      maxX = B1_X + ARENA_W - 68;
    } else if (W25B.phase === 'BOSS2_INTRO' || W25B.phase === 'BOSS2_FIGHT') {
      minX = B2_X + 24;
      maxX = B2_X + ARENA_W - 68;
    } else if (W25B.phase === 'ZONE_3') {
      minX = B1_X + 20;
    } else if (W25B.phase === 'FINAL_WALK') {
      minX = B2_X + 20;
      maxX = PETRO_X - 36;
    }
    P.x = Math.max(minX, Math.min(maxX, P.x + P.vx * dt));

    if (P.vx !== 0 && P.onGround && !P.crouching) {
      P.walkTimer += dt;
      if (P.walkTimer > 0.12) { P.walkTimer = 0; P.walkFrame = 1 - P.walkFrame; }
    }

    if (P.onGround) P.coyote = 0.12;
    else P.coyote = Math.max(0, P.coyote - dt);
    if (P.jumpBuffer > 0) P.jumpBuffer = Math.max(0, P.jumpBuffer - dt);

    if (P.jumpBuffer > 0 && P.coyote > 0 && !lockInput) {
      if (P.crouching) { P.crouching = false; P.y -= 38; P.h = 96; }
      P.vy = -635;
      P.onGround = false;
      P.coyote = 0;
      P.jumpBuffer = 0;
      SFX.jump();
      spawnParticles(P.x + P.w / 2, P.y + P.h, '#e2e8f0', 5, 90);
    }
    if (!W25B.keys.jumpHeld && P.vy < -240) P.vy *= 0.85;

    const prevBottom = P.y + P.h;
    P.vy = Math.min(840, P.vy + 1500 * dt);
    P.y += P.vy * dt;
    P.onGround = false;

    if (P.vy >= 0) {
      for (const pl of W25B.platforms) {
        if (P.x + P.w - 6 > pl.x && P.x + 6 < pl.x + pl.w) {
          if (prevBottom <= pl.y + 12 && P.y + P.h >= pl.y) {
            P.y = pl.y - P.h;
            P.vy = 0;
            P.onGround = true;
            break;
          }
        }
      }
    }
    if (P.y + P.h >= GROUND_Y) {
      P.y = GROUND_Y - P.h;
      P.vy = 0;
      P.onGround = true;
    }

    // =========================================================================
    // CAMERA & PHASE TRIGGERS (ZONE 1 -> BOSS 1 -> ZONE 3 -> BOSS 2 -> PETRO!)
    // =========================================================================
    if (W25B.phase === 'ZONE_1') {
      const targetCam = Math.max(0, Math.min(B1_X, P.x - 320));
      W25B.camX += (targetCam - W25B.camX) * Math.min(1, dt * 8);
      if (P.x >= B1_X + 75) {
        W25B.phase = 'BOSS1_INTRO';
        W25B.phaseTimer = 2.2;
        W25B.enemyShots = [];
        W25B.boss1.active = true;
        W25B.boss1.shoutText = L.w25P2M1IntroShout;
        W25B.boss1.shoutT = 2.0;
        SFX.bossWarning();
      }
    } else if (W25B.phase === 'BOSS1_INTRO') {
      W25B.camX += (B1_X - W25B.camX) * Math.min(1, dt * 9);
      W25B.phaseTimer -= dt;
      if (W25B.phaseTimer <= 0) {
        W25B.phase = 'BOSS1_FIGHT';
        W25B.boss1.state = 'idle';
        W25B.boss1.stateT = 0.65;
      }
    } else if (W25B.phase === 'BOSS1_FIGHT') {
      W25B.camX += (B1_X - W25B.camX) * Math.min(1, dt * 9);
      updateBoss1(dt, hard, L);
    } else if (W25B.phase === 'ZONE_3') {
      const targetCam = Math.max(B1_X, Math.min(B2_X, P.x - 320));
      W25B.camX += (targetCam - W25B.camX) * Math.min(1, dt * 8);
      if (P.x >= B2_X + 75) {
        W25B.phase = 'BOSS2_INTRO';
        W25B.phaseTimer = 2.2;
        W25B.enemyShots = [];
        W25B.barrels = [];
        W25B.boss2.active = true;
        W25B.boss2.shoutText = L.w25P2M2IntroShout;
        W25B.boss2.shoutT = 2.0;
        SFX.bossWarning();
      }
    } else if (W25B.phase === 'BOSS2_INTRO') {
      W25B.camX += (B2_X - W25B.camX) * Math.min(1, dt * 9);
      W25B.phaseTimer -= dt;
      if (W25B.phaseTimer <= 0) {
        W25B.phase = 'BOSS2_FIGHT';
        W25B.boss2.state = 'idle';
        W25B.boss2.stateT = 0.65;
      }
    } else if (W25B.phase === 'BOSS2_FIGHT') {
      W25B.camX += (B2_X - W25B.camX) * Math.min(1, dt * 9);
      updateBoss2(dt, hard, L);
    } else if (W25B.phase === 'FINAL_WALK') {
      const targetCam = Math.max(B2_X, Math.min(LEVEL_LEN - 960, P.x - 320));
      W25B.camX += (targetCam - W25B.camX) * Math.min(1, dt * 7);
      // TOUCH EL LÍDER INTERGALÁCTICO PETRO!!
      if (P.x >= PETRO_X - 74) {
        W25B.phase = 'TOUCH_CLIMAX';
        W25B.phaseTimer = 3.2;
        W25B.touchProgress = 0;
        P.vx = 0;
        P.vy = 0;
        P.facing = 1;
        SFX.dream();
        SFX.crowdCheer();
        W25B.bannerText = L.w25P2TouchBanner;
        W25B.bannerTimer = 3.2;
        spawnParticles(PETRO_X, GROUND_Y - 78, '#4ade80', 30, 260);
        spawnParticles(PETRO_X, GROUND_Y - 78, '#38bdf8', 24, 240);
      }
    }

    // =========================================================================
    // STREET FANATIC MOB AI (ZONES 1 & 3)
    // =========================================================================
    if (W25B.phase === 'ZONE_1' || W25B.phase === 'ZONE_3') {
      for (const e of W25B.enemies) {
        if (!e.alive) continue;
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.animT += dt;
        const dist = (P.x + P.w / 2) - (e.x + e.w / 2);
        const absDist = Math.abs(dist);
        if (absDist > 820) continue;

        // Fanatics aggressively chase when close; others patrol & throw slogans/flashes!
        if (e.kind === 'fanatico' && absDist < 380) {
          const dir = dist >= 0 ? 1 : -1;
          e.facing = dir;
          e.x += dir * (hard ? 175 : 138) * dt;
        } else {
          e.x += e.vx * dt;
          if (e.x < e.minX) { e.x = e.minX; e.vx = Math.abs(e.vx); }
          if (e.x > e.maxX) { e.x = e.maxX; e.vx = -Math.abs(e.vx); }
          e.facing = e.vx >= 0 ? 1 : -1;
        }

        e.cd -= dt;
        if (e.cd <= 0 && absDist < 460) {
          e.facing = dist >= 0 ? 1 : -1;
          e.cd = (hard ? 1.55 : 2.35) + Math.random() * 0.5;
          if (e.kind === 'fanatico' || e.kind === 'chairo') {
            const words = L.w25P2FanaticShouts;
            addFloatText(e.x + 22, e.y - 12, words[Math.floor(Math.random() * words.length)], '#fde047');
            W25B.enemyShots.push({
              x: e.x + e.w / 2, y: e.y + 38,
              vx: e.facing * (hard ? 340 : 265), vy: 0,
              kind: 'slogan', text: e.kind === 'chairo' ? '¡A MARTE!' : '¡EL LÍDER!', life: 2.0
            });
            SFX.megaphoneBlast();
          } else if (e.kind === 'levy' || e.kind === 'camara' || e.kind === 'activista' || e.kind === 'capucho') {
            W25B.enemyShots.push({
              x: e.x + e.w / 2, y: e.y + 30,
              vx: e.facing * (hard ? 360 : 280), vy: e.kind === 'capucho' ? -180 : 0,
              gravity: e.kind === 'capucho' ? 620 : 0,
              kind: e.kind === 'camara' ? 'flash' : 'slogan',
              text: e.kind === 'levy' ? '@#%$!' : (e.kind === 'camara' ? '⚡FLASH' : '¡FUERA!'),
              life: 2.0
            });
            if (e.kind === 'camara') SFX.cameraFlash();
            else SFX.throwSign();
          }
        }

        // Player <-> Mob collision (Jump-stomp OR hurt!)
        const pad = 8;
        if (P.x + P.w - pad > e.x + pad && P.x + pad < e.x + e.w - pad && P.y + P.h > e.y + 6 && P.y < e.y + e.h) {
          if (P.vy > 40 && (P.y + P.h - P.vy * dt) <= e.y + 40) {
            e.hp -= 2;
            P.vy = -445;
            if (e.hp <= 0) {
              e.alive = false;
              W25B.mobKo++;
              W25B.score += 200;
              SFX.stomp();
              addFloatText(e.x + 20, e.y, '+200', '#4ade80');
              spawnParticles(e.x + e.w / 2, e.y + 32, '#facc15', 10, 160);
            } else {
              e.hitFlash = 0.25;
              SFX.bossHit();
            }
          } else {
            damagePlayer('mob');
          }
        }
      }
    }

    // =========================================================================
    // ITEMS, OIL PUDDLES, PLAYER SHOTS, ENEMY SHOTS & ECOPETROL BARRELS
    // =========================================================================
    for (const it of W25B.items) {
      if (it.got) continue;
      if (Math.abs((P.x + P.w / 2) - it.x) < 34 && Math.abs((P.y + P.h / 2) - it.y) < 44) {
        it.got = true;
        if (it.type === 'tinto' || it.type === 'empanada') {
          const heal = hard ? 1 : 2;
          P.hp = Math.min(P.maxHp, P.hp + heal);
          W25B.score += 150;
          SFX.heal();
          addFloatText(it.x, it.y - 16, `+${heal} ♥ ${it.type === 'tinto' ? 'TINTO' : 'EMPANADA'}`, '#4ade80');
        } else {
          W25B.score += 300;
          SFX.collect();
          addFloatText(it.x, it.y - 16, '+300', '#facc15');
        }
        spawnParticles(it.x, it.y, '#fde047', 10, 130);
      }
    }

    // Oil puddles (slow Brayan & tick damage if standing in temporary boss slick!)
    for (let i = W25B.oilPuddles.length - 1; i >= 0; i--) {
      const o = W25B.oilPuddles[i];
      if (!o.permanent) {
        o.life -= dt;
        if (o.life <= 0) { W25B.oilPuddles.splice(i, 1); continue; }
      }
      if (P.onGround && P.x + P.w - 8 > o.x && P.x + 8 < o.x + o.w && P.y + P.h >= GROUND_Y - 6) {
        P.slowTimer = 0.25;
        if (!o.permanent) damagePlayer('oil');
      }
    }

    // Brayan's Thrown Projectiles!
    for (let i = W25B.playerShots.length - 1; i >= 0; i--) {
      const s = W25B.playerShots[i];
      s.x += s.vx * dt;
      s.rot += 15 * dt;
      s.life -= dt;
      let hit = false;

      for (const e of W25B.enemies) {
        if (!e.alive) continue;
        if (s.x + 16 > e.x && s.x - 16 < e.x + e.w && s.y + 14 > e.y && s.y - 14 < e.y + e.h) {
          e.hp -= 1;
          e.hitFlash = 0.2;
          hit = true;
          if (e.hp <= 0) {
            e.alive = false;
            W25B.mobKo++;
            W25B.score += 200;
            SFX.stomp();
            addFloatText(e.x + 20, e.y - 8, '+200 KO!', '#4ade80');
            spawnParticles(s.x, s.y, '#facc15', 10, 150);
          } else {
            SFX.bossHit();
            spawnParticles(s.x, s.y, '#fde047', 6, 120);
          }
          break;
        }
      }
      if (!hit && W25B.phase === 'BOSS1_FIGHT' && W25B.boss1.active) {
        const B = W25B.boss1;
        if (s.x + 16 > B.x && s.x - 16 < B.x + B.w && s.y + 14 > B.y && s.y - 14 < B.y + B.h) {
          damageBoss(B, 1, 1, s.x, s.y);
          hit = true;
        }
      }
      if (!hit && W25B.phase === 'BOSS2_FIGHT' && W25B.boss2.active) {
        const B = W25B.boss2;
        if (s.x + 16 > B.x && s.x - 16 < B.x + B.w && s.y + 14 > B.y && s.y - 14 < B.y + B.h) {
          damageBoss(B, 2, 1, s.x, s.y);
          hit = true;
        }
      }
      if (hit || s.life <= 0 || s.x < W25B.camX - 40 || s.x > W25B.camX + 1000) {
        W25B.playerShots.splice(i, 1);
      }
    }

    // Enemy Projectiles (Slogans, Camera Flashes, Whip Shockwaves, Corrupt Dollar Bills!)
    for (let i = W25B.enemyShots.length - 1; i >= 0; i--) {
      const es = W25B.enemyShots[i];
      es.x += es.vx * dt;
      es.y += (es.vy || 0) * dt;
      if (es.gravity) es.vy += es.gravity * dt;
      es.life -= dt;

      if (P.x + P.w - 6 > es.x - 18 && P.x + 6 < es.x + 18 && P.y + P.h - 4 > es.y - 14 && P.y + 4 < es.y + 14) {
        W25B.enemyShots.splice(i, 1);
        damagePlayer(es.kind === 'whip_wave' ? 'whip' : (es.kind === 'bills' ? 'bills' : 'mob'));
        continue;
      }
      if (es.life <= 0 || es.y > GROUND_Y + 20 || es.x < W25B.camX - 80 || es.x > W25B.camX + 1040) {
        W25B.enemyShots.splice(i, 1);
      }
    }

    // Rolling & Arcing ECOPETROL SKINNY-IGUANA OIL BARRELS!!
    for (let i = W25B.barrels.length - 1; i >= 0; i--) {
      const br = W25B.barrels[i];
      br.x += br.vx * dt;
      br.y += br.vy * dt;
      br.vy += 1180 * dt;
      br.rot += (br.vx >= 0 ? 1 : -1) * 7.5 * dt;
      br.life -= dt;

      if (br.y + 24 >= GROUND_Y) {
        br.y = GROUND_Y - 24;
        if (br.bounces > 0) {
          br.vy = -br.bounceVy;
          br.bounces--;
          SFX.mudSplat();
          spawnParticles(br.x, GROUND_Y - 4, '#0f172a', 7, 130);
          // Splatter a temporary black oil slick on bounce!
          if (W25B.oilPuddles.length < 7) {
            W25B.oilPuddles.push({ x: br.x - 36, y: GROUND_Y - 12, w: 72, h: 14, permanent: false, life: hard ? 4.5 : 3.2 });
          }
        } else {
          br.vy = 0;
        }
      }

      if (P.x + P.w - 6 > br.x - 22 && P.x + 6 < br.x + 22 && P.y + P.h - 4 > br.y - 22 && P.y + 4 < br.y + 22) {
        W25B.barrels.splice(i, 1);
        SFX.crash();
        spawnParticles(br.x, br.y, '#0f172a', 14, 190);
        spawnParticles(br.x, br.y, '#84cc16', 8, 150);
        damagePlayer('barrel');
        continue;
      }

      if (br.life <= 0 || br.x < W25B.camX - 80 || br.x > W25B.camX + 1040) {
        W25B.barrelsDodged++;
        W25B.barrels.splice(i, 1);
      }
    }

    updateParticlesAndFloats(dt);
  },

  render(ctx) {
    renderWorld2_5P2(ctx, W25B);
  }
};

// =============================================================================
// BOSS #1 AI: MINISTRO 1 (Leather BDSM Harness + Cracking Bullwhip!)
// =============================================================================
function updateBoss1(dt, hard, L) {
  const B = W25B.boss1;
  const P = W25B.player;
  if (!B.active || B.defeated) return;

  if (B.hitFlash > 0) B.hitFlash = Math.max(0, B.hitFlash - dt);
  if (B.invuln > 0) B.invuln = Math.max(0, B.invuln - dt);
  if (B.shoutT > 0) B.shoutT = Math.max(0, B.shoutT - dt);

  if (B.state === 'idle') {
    B.facing = (P.x < B.x) ? -1 : 1;
    B.whipRange = 0;
    B.stateT -= dt;
    if (B.stateT <= 0) {
      const pat = B.patternIdx % 3;
      B.patternIdx++;
      if (pat === 0) {
        // Pattern 1: Long Leather Bullwhip Crack (Alternates LOW = JUMP vs HIGH = DUCK!)
        B.state = 'whip_warn';
        B.whipHigh = (B.patternIdx % 2 === 0);
        B.stateT = hard ? 0.44 : 0.62;
        B.shoutText = B.whipHigh ? L.w25P2M1WhipHigh : L.w25P2M1WhipLow;
        B.shoutT = 1.0;
        SFX.throwSign();
      } else if (pat === 1) {
        // Pattern 2: Beast Leap Slam across the street!
        B.state = 'leap_warn';
        B.stateT = hard ? 0.36 : 0.52;
        B.shoutText = L.w25P2M1LeapShout;
        B.shoutT = 1.1;
        SFX.firm();
      } else {
        // Pattern 3: Whip Shockwave Flurry (2-3 rapid cracking shockwaves!)
        B.state = 'flurry';
        B.flurryLeft = hard ? 3 : 2;
        B.stateT = 0.25;
        B.shoutText = L.w25P2M1FlurryShout;
        B.shoutT = 1.2;
      }
    }
  } else if (B.state === 'whip_warn') {
    B.facing = (P.x < B.x) ? -1 : 1;
    B.stateT -= dt;
    if (B.stateT <= 0) {
      B.state = 'whip_crack';
      B.stateT = hard ? 0.40 : 0.48;
      B.whipRange = hard ? 350 : 300;
      SFX.whip();
      W25B.shakeTime = 0.14;
      spawnParticles(B.x + B.w / 2 + B.facing * B.whipRange * 0.7, B.whipHigh ? GROUND_Y - 72 : GROUND_Y - 26, '#f472b6', 12, 160);
    }
  } else if (B.state === 'whip_crack') {
    B.stateT -= dt;
    // Check bullwhip lash hitbox!
    const wx0 = B.facing > 0 ? (B.x + B.w) : (B.x - B.whipRange);
    const wx1 = B.facing > 0 ? (B.x + B.w + B.whipRange) : B.x;
    const wy = B.whipHigh ? (GROUND_Y - 76) : (GROUND_Y - 26);
    if (P.x + P.w - 6 > wx0 && P.x + 6 < wx1 && P.y + P.h - 4 > wy - 14 && P.y + 4 < wy + 14) {
      damagePlayer('whip');
    }
    if (B.stateT <= 0) {
      B.whipRange = 0;
      W25B.whipsDodged++;
      B.state = 'vulnerable';
      B.stateT = hard ? 0.68 : 1.15;
    }
  } else if (B.state === 'leap_warn') {
    B.facing = (P.x < B.x) ? -1 : 1;
    B.stateT -= dt;
    if (B.stateT <= 0) {
      B.state = 'leap';
      const dist = Math.max(-460, Math.min(460, (P.x - B.x)));
      B.vx = dist * (hard ? 1.55 : 1.28);
      B.vy = -590;
      SFX.jump();
    }
  } else if (B.state === 'leap') {
    B.x = Math.max(B1_X + 36, Math.min(B1_X + ARENA_W - B.w - 36, B.x + B.vx * dt));
    B.vy += 1450 * dt;
    B.y += B.vy * dt;
    if (B.y + B.h >= GROUND_Y) {
      B.y = GROUND_Y - B.h;
      B.vx = 0;
      B.vy = 0;
      W25B.shakeTime = 0.24;
      SFX.whip();
      // Emit twin whip shockwaves on landing!
      for (const dir of [-1, 1]) {
        W25B.enemyShots.push({
          x: B.x + B.w / 2, y: GROUND_Y - 24,
          vx: dir * (hard ? 360 : 280), vy: 0,
          kind: 'whip_wave', text: '⚡CRACK!', life: 1.5
        });
      }
      B.state = 'vulnerable';
      B.stateT = hard ? 0.72 : 1.25;
    }
  } else if (B.state === 'flurry') {
    B.facing = (P.x < B.x) ? -1 : 1;
    B.stateT -= dt;
    if (B.stateT <= 0) {
      B.flurryLeft--;
      SFX.whip();
      W25B.enemyShots.push({
        x: B.x + (B.facing > 0 ? B.w : 0),
        y: (B.flurryLeft % 2 === 0) ? (GROUND_Y - 28) : (GROUND_Y - 78),
        vx: B.facing * (hard ? 440 : 340), vy: 0,
        kind: 'whip_wave', text: '⚡¡AZOTE!', life: 1.8
      });
      if (B.flurryLeft <= 0) {
        B.state = 'vulnerable';
        B.stateT = hard ? 0.75 : 1.2;
      } else {
        B.stateT = hard ? 0.34 : 0.48;
      }
    }
  } else if (B.state === 'vulnerable') {
    B.stateT -= dt;
    if (B.stateT <= 0) {
      B.state = 'idle';
      B.stateT = hard ? 0.40 : 0.65;
    }
  }

  // Contact damage with Boss 1 (except stomp bounce!)
  if (P.x + P.w - 8 > B.x + 8 && P.x + 8 < B.x + B.w - 8 && P.y + P.h > B.y + 8 && P.y < B.y + B.h) {
    if (P.vy > 40 && (P.y + P.h - P.vy * dt) <= B.y + 34) {
      P.vy = -460;
      damageBoss(B, 1, 1, B.x + B.w / 2, B.y + 18);
    } else {
      damagePlayer('whip');
    }
  }
}

// =============================================================================
// BOSS #2 AI: MINISTRO 2 — RICARDO ROA (Skinny-Iguana Ecopetrol Barrels!)
// =============================================================================
function updateBoss2(dt, hard, L) {
  const B = W25B.boss2;
  const P = W25B.player;
  if (!B.active || B.defeated) return;

  if (B.hitFlash > 0) B.hitFlash = Math.max(0, B.hitFlash - dt);
  if (B.invuln > 0) B.invuln = Math.max(0, B.invuln - dt);
  if (B.shoutT > 0) B.shoutT = Math.max(0, B.shoutT - dt);

  if (B.state === 'idle') {
    B.facing = (P.x < B.x) ? -1 : 1;
    B.stateT -= dt;
    if (B.stateT <= 0) {
      const pat = B.patternIdx % 3;
      B.patternIdx++;
      if (pat === 0) {
        // Pattern 1: Heavy Rolling Ecopetrol Barrel Volley!
        B.state = 'roll_warn';
        B.stateT = hard ? 0.38 : 0.56;
        B.shoutText = L.w25P2M2RollShout;
        B.shoutT = 1.1;
        SFX.throwSign();
      } else if (pat === 1) {
        // Pattern 2: High-Arc Parabolic Skinny-Iguana Oil Barrels!
        B.state = 'lob_barrels';
        B.lobLeft = hard ? 3 : 2;
        B.stateT = 0.24;
        B.shoutText = L.w25P2M2LobShout;
        B.shoutT = 1.25;
      } else {
        // Pattern 3: Corrupt Executive Suit Rush + Flying Money Stacks!
        B.state = 'rush_warn';
        B.stateT = hard ? 0.40 : 0.58;
        B.shoutText = L.w25P2M2RushShout;
        B.shoutT = 1.1;
        SFX.firm();
      }
    }
  } else if (B.state === 'roll_warn') {
    B.facing = (P.x < B.x) ? -1 : 1;
    B.stateT -= dt;
    if (B.stateT <= 0) {
      B.state = 'roll_throw';
      B.stateT = 0.35;
      // Launch 1 fast low-bouncing barrel (+ 2nd staggered barrel in Heavy mode!)
      W25B.barrels.push({
        x: B.x + (B.facing > 0 ? B.w + 8 : -8),
        y: GROUND_Y - 46,
        vx: B.facing * (hard ? 385 : 300),
        vy: -140,
        bounces: 2,
        bounceVy: 220,
        rot: 0,
        life: 4.0
      });
      if (hard) {
        W25B.barrels.push({
          x: B.x + (B.facing > 0 ? B.w + 8 : -8),
          y: GROUND_Y - 76,
          vx: B.facing * 260,
          vy: -430,
          bounces: 1,
          bounceVy: 240,
          rot: 0,
          life: 4.0
        });
      }
      SFX.blockBreak();
    }
  } else if (B.state === 'roll_throw') {
    B.stateT -= dt;
    if (B.stateT <= 0) {
      B.state = 'vulnerable';
      B.stateT = hard ? 0.65 : 1.05;
    }
  } else if (B.state === 'lob_barrels') {
    B.facing = (P.x < B.x) ? -1 : 1;
    B.stateT -= dt;
    if (B.stateT <= 0) {
      B.lobLeft--;
      const dist = (P.x + P.w / 2) - (B.x + B.w / 2);
      const vx = Math.max(-420, Math.min(420, dist / 0.85));
      W25B.barrels.push({
        x: B.x + B.w / 2,
        y: B.y + 14,
        vx,
        vy: -520,
        bounces: 1,
        bounceVy: 250,
        rot: 0,
        life: 3.8
      });
      SFX.throwSign();
      if (B.lobLeft <= 0) {
        B.state = 'vulnerable';
        B.stateT = hard ? 0.72 : 1.20;
      } else {
        B.stateT = hard ? 0.40 : 0.56;
      }
    }
  } else if (B.state === 'rush_warn') {
    B.facing = (P.x < B.x) ? -1 : 1;
    B.stateT -= dt;
    if (B.stateT <= 0) {
      B.state = 'rush';
      B.vx = B.facing * (hard ? 470 : 360);
      // Scatter corrupt bills into the air!
      for (const angVx of [-220, 0, 220]) {
        W25B.enemyShots.push({
          x: B.x + B.w / 2, y: B.y + 28,
          vx: angVx + B.facing * 90, vy: -310, gravity: 580,
          kind: 'bills', text: '$$$', life: 2.2
        });
      }
      SFX.coinGive();
    }
  } else if (B.state === 'rush') {
    B.x += B.vx * dt;
    if (B.x <= B2_X + 38 || B.x >= B2_X + ARENA_W - B.w - 38) {
      B.x = Math.max(B2_X + 38, Math.min(B2_X + ARENA_W - B.w - 38, B.x));
      B.vx = 0;
      W25B.shakeTime = 0.22;
      B.state = 'vulnerable';
      B.stateT = hard ? 0.78 : 1.3;
    }
  } else if (B.state === 'vulnerable') {
    B.stateT -= dt;
    if (B.stateT <= 0) {
      B.state = 'idle';
      B.stateT = hard ? 0.38 : 0.62;
    }
  }

  // Contact damage with Boss 2 (stomp bounce allowed!)
  if (P.x + P.w - 8 > B.x + 8 && P.x + 8 < B.x + B.w - 8 && P.y + P.h > B.y + 8 && P.y < B.y + B.h) {
    if (P.vy > 40 && (P.y + P.h - P.vy * dt) <= B.y + 34) {
      P.vy = -460;
      damageBoss(B, 2, 1, B.x + B.w / 2, B.y + 18);
    } else {
      damagePlayer('barrel');
    }
  }
}

function updateParticlesAndFloats(dt) {
  for (let i = W25B.particles.length - 1; i >= 0; i--) {
    const pt = W25B.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 460 * dt;
    pt.life -= dt;
    if (pt.life <= 0) W25B.particles.splice(i, 1);
  }
  for (let i = W25B.floatTexts.length - 1; i >= 0; i--) {
    const ft = W25B.floatTexts[i];
    ft.y -= 36 * dt;
    ft.life -= dt;
    if (ft.life <= 0) W25B.floatTexts.splice(i, 1);
  }
}
