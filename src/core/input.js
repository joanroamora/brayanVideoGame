import { STATE } from './gameState.js';
import { SFX } from './audio.js';
import { DOM } from './ui.js';
import { stageManager } from './stageManager.js';

function bindTouchHold(btnId, controlName) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  const on = (e) => {
    e.preventDefault();
    stageManager.handleControl(controlName, true);
    btn.classList.add('pressed');
  };
  const off = (e) => {
    e.preventDefault();
    stageManager.handleControl(controlName, false);
    btn.classList.remove('pressed');
  };
  btn.addEventListener('pointerdown', on);
  btn.addEventListener('pointerup', off);
  btn.addEventListener('pointerleave', off);
  btn.addEventListener('pointercancel', off);
}

export function initGlobalInputs() {
  // Topbar controls
  DOM.btnEs.addEventListener('click', () => {
    STATE.lang = 'es';
    SFX.blip();
    stageManager.localize();
  });

  DOM.btnEn.addEventListener('click', () => {
    STATE.lang = 'en';
    SFX.blip();
    stageManager.localize();
  });

  DOM.btnSfx.addEventListener('click', (e) => {
    const on = SFX.toggle();
    e.currentTarget.textContent = on ? 'SFX: ON' : 'SFX: OFF';
    e.currentTarget.classList.toggle('muted', !on);
  });

  // Title controls
  DOM.cardLight.addEventListener('click', () => stageManager.handleAction('SELECT_LIGHT'));
  DOM.cardHeavy.addEventListener('click', () => stageManager.handleAction('SELECT_HEAVY'));
  DOM.stagePick1_1.addEventListener('click', () => stageManager.handleAction('PICK_STAGE_1_1'));
  DOM.stagePick1_2.addEventListener('click', () => stageManager.handleAction('PICK_STAGE_1_2'));
  DOM.stagePick1_3.addEventListener('click', () => stageManager.handleAction('PICK_STAGE_1_3'));
  DOM.stagePick1_4.addEventListener('click', () => stageManager.handleAction('PICK_STAGE_1_4'));
  DOM.stagePick2_1.addEventListener('click', () => stageManager.handleAction('PICK_STAGE_2_1'));
  DOM.stagePick2_2.addEventListener('click', () => stageManager.handleAction('PICK_STAGE_2_2'));
  DOM.stagePick2_3.addEventListener('click', () => stageManager.handleAction('PICK_STAGE_2_3'));
  if (DOM.stagePick2_4) DOM.stagePick2_4.addEventListener('click', () => stageManager.handleAction('PICK_STAGE_2_4'));
  if (DOM.stagePick2_5) DOM.stagePick2_5.addEventListener('click', () => stageManager.handleAction('PICK_STAGE_2_5'));
  if (DOM.stagePick2_5P2) DOM.stagePick2_5P2.addEventListener('click', () => stageManager.handleAction('PICK_STAGE_2_5_P2'));
  DOM.btnPlay.addEventListener('click', () => stageManager.handleAction('START_GAME'));

  // Interactive Quiz options (Cutscene 2-1 -> 2-2)
  DOM.quizBtns.forEach((btn, idx) => {
    if (btn) btn.addEventListener('click', () => stageManager.handleAction(`QUIZ_OPT_${idx}`));
  });

  // Cutscene controls
  DOM.dialogue.addEventListener('click', () => stageManager.handleAction('ADVANCE_DIALOGUE'));
  DOM.skipBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    stageManager.handleAction('SKIP_CUTSCENE');
  });

  // World 1-1..1-4 action bar & overlay controls
  DOM.btnPause.addEventListener('click', () => stageManager.handleAction('TOGGLE_PAUSE'));
  DOM.btnW2Pause.addEventListener('click', () => stageManager.handleAction('TOGGLE_PAUSE'));
  DOM.btnW4Pause.addEventListener('click', () => stageManager.handleAction('TOGGLE_PAUSE'));
  if (DOM.btnW23Pause) DOM.btnW23Pause.addEventListener('click', () => stageManager.handleAction('TOGGLE_PAUSE'));
  if (DOM.btnW25Pause) DOM.btnW25Pause.addEventListener('click', () => stageManager.handleAction('TOGGLE_PAUSE'));

  DOM.btnReplayIntro.addEventListener('click', () => {
    SFX.select();
    const map = {
      WORLD_1_3: 'CUTSCENE_1_2_TO_1_3',
      WORLD_2_1: 'CUTSCENE_1_4_TO_2_1',
      WORLD_2_2: 'CUTSCENE_2_1_TO_2_2',
      WORLD_2_4: 'CUTSCENE_2_3_TO_2_4'
    };
    stageManager.goTo(map[stageManager.activeName] || 'INTRO_CUTSCENE');
  });

  const goMenu = () => {
    SFX.blip();
    stageManager.goTo('TITLE');
  };
  DOM.btnBackMenu.addEventListener('click', goMenu);
  DOM.btnW2Menu.addEventListener('click', goMenu);
  DOM.btnW4Menu.addEventListener('click', goMenu);
  if (DOM.btnW23Menu) DOM.btnW23Menu.addEventListener('click', goMenu);
  if (DOM.btnW25Menu) DOM.btnW25Menu.addEventListener('click', goMenu);
  DOM.ovBtnMenu.addEventListener('click', goMenu);
  DOM.ovBtnPrimary.addEventListener('click', () => stageManager.handleAction('OVERLAY_PRIMARY'));

  // Touch / Pointer Controls — World 1-1 & 1-3
  bindTouchHold('btn-left', 'left');
  bindTouchHold('btn-right', 'right');
  bindTouchHold('btn-jump', 'jump');

  // Touch / Pointer Controls — World 1-2 (TransMilenio)
  bindTouchHold('btn-w2-left', 'left');
  bindTouchHold('btn-w2-right', 'right');
  bindTouchHold('btn-w2-firm', 'firm');
  bindTouchHold('btn-w2-window', 'window');

  // Touch / Pointer Controls — World 1-4 (Piamonte + Boss Fight)
  bindTouchHold('btn-w4-left', 'left');
  bindTouchHold('btn-w4-right', 'right');
  bindTouchHold('btn-w4-crouch', 'crouch');
  bindTouchHold('btn-w4-jump', 'jump');
  bindTouchHold('btn-w4-attack', 'attack');

  // Touch / Pointer Controls — World 2-3 (3-Lane Sidewalk + ¡CHITE! Power)
  bindTouchHold('btn-w23-up', 'up');
  bindTouchHold('btn-w23-down', 'down');
  bindTouchHold('btn-w23-left', 'left');
  bindTouchHold('btn-w23-right', 'right');
  bindTouchHold('btn-w23-chite', 'chite');

  // Touch / Pointer Controls — World 2-5 (Plaza de Bolívar 4-Flag Caricature Rally)
  bindTouchHold('btn-w25-red', 'flag_red');
  bindTouchHold('btn-w25-green', 'flag_green');
  bindTouchHold('btn-w25-blue', 'flag_blue');
  bindTouchHold('btn-w25-white', 'flag_white');

  // Keyboard routing
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') {
      DOM.btnSfx.click();
      return;
    }
    if (k === 'l') {
      STATE.lang = STATE.lang === 'es' ? 'en' : 'es';
      SFX.blip();
      stageManager.localize();
      return;
    }
    stageManager.handleKeyDown(k, e);
  });

  window.addEventListener('keyup', (e) => {
    stageManager.handleKeyUp(e.key.toLowerCase(), e);
  });
}
