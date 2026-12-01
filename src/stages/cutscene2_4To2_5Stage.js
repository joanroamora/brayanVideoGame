import { t } from '../config/i18n.js';
import { SFX } from '../core/audio.js';
import { IMGS } from '../core/assets.js';
import { DOM, hideOverlay } from '../core/ui.js';
import { drawGroundShadow, drawFlippedSprite } from '../core/renderer.js';
import { stageManager } from '../core/stageManager.js';

const CUT7 = {
  carryScore: 0,
  dogsDodged: 0,
  panCount: 0,
  beat: 0,
  beatTime: 0,
  totalTime: 0,
  typedChars: 0,
  charAccum: 0,
  fullyTyped: false,
  autoAdvanceTimer: 0,
  fadeIn: 1.0,
  phonePop: 0,
  brayanX: 110
};

function goToWorld2_5() {
  SFX.start();
  stageManager.goTo('WORLD_2_5', { params: { carryScore: CUT7.carryScore } });
}

function setupBeat(idx) {
  const L = t();
  const beats = L.beats2_4To2_5;
  CUT7.beat = idx;
  CUT7.beatTime = 0;
  CUT7.typedChars = 0;
  CUT7.charAccum = 0;
  CUT7.fullyTyped = false;
  CUT7.autoAdvanceTimer = 0;

  const beatObj = beats[idx];
  DOM.dlgSpeaker.textContent = L[beatObj.speakerKey];
  DOM.dlgStep.textContent = `${idx + 1} / ${beats.length}`;
  DOM.dlgText.textContent = '';

  if (idx === 1) {
    SFX.phoneMsg();
  } else if (idx === 2) {
    CUT7.phonePop = 0;
    SFX.phoneMsg();
  } else if (idx === 3) {
    // Second satirical manifesto message from Majo — stays generously on screen!
    SFX.phoneMsg();
  } else if (idx === 4) {
    // Next morning arrival at Plaza de Bolívar!
    CUT7.brayanX = 140;
    SFX.crowdCheer();
  }
}

function advanceCutscene() {
  const beats = t().beats2_4To2_5;
  const fullText = beats[CUT7.beat].text;
  if (!CUT7.fullyTyped) {
    CUT7.typedChars = fullText.length;
    CUT7.fullyTyped = true;
    DOM.dlgText.textContent = fullText;
    SFX.blip();
    return;
  }
  if (CUT7.beat < beats.length - 1) {
    SFX.select();
    setupBeat(CUT7.beat + 1);
  } else {
    goToWorld2_5();
  }
}

export const cutscene2_4To2_5Stage = {
  enter(params = {}) {
    DOM.title.style.display = 'none';
    DOM.canvasWrap.style.display = 'flex';
    DOM.dialogue.style.display = 'flex';
    DOM.skipBtn.style.display = 'block';
    DOM.world1Controls.style.display = 'none';
    DOM.world2Controls.style.display = 'none';
    DOM.world4Controls.style.display = 'none';
    if (DOM.world23Controls) DOM.world23Controls.style.display = 'none';
    if (DOM.world25Controls) DOM.world25Controls.style.display = 'none';
    hideOverlay();

    CUT7.carryScore = params.carryScore || 0;
    CUT7.dogsDodged = params.dogsDodged || 0;
    CUT7.panCount = params.panCount || 0;
    CUT7.beat = 0;
    CUT7.beatTime = 0;
    CUT7.totalTime = 0;
    CUT7.fadeIn = 1.0;
    CUT7.phonePop = 0;
    CUT7.brayanX = 140;

    setupBeat(0);
  },

  exit() {
    DOM.dialogue.style.display = 'none';
    DOM.skipBtn.style.display = 'none';
    hideOverlay();
  },

  onLocalize() {
    const L = t();
    const beats = L.beats2_4To2_5;
    const beatObj = beats[CUT7.beat];
    if (beatObj) {
      DOM.dlgSpeaker.textContent = L[beatObj.speakerKey];
      DOM.dlgStep.textContent = `${CUT7.beat + 1} / ${beats.length}`;
      DOM.dlgText.textContent = CUT7.fullyTyped
        ? beatObj.text
        : beatObj.text.slice(0, Math.min(CUT7.typedChars, beatObj.text.length));
    }
  },

  onAction(action) {
    if (action === 'ADVANCE_DIALOGUE') advanceCutscene();
    else if (action === 'SKIP_CUTSCENE') goToWorld2_5();
  },

  onKeyDown(k, e) {
    if (k === 'escape' || k === 's') {
      goToWorld2_5();
    } else if (k === ' ' || k === 'enter' || k === 'arrowright') {
      e.preventDefault();
      advanceCutscene();
    }
  },

  update(dt) {
    CUT7.totalTime += dt;
    CUT7.beatTime += dt;
    if (CUT7.fadeIn > 0) CUT7.fadeIn = Math.max(0, CUT7.fadeIn - dt * 1.25);

    if (CUT7.beat === 2 || CUT7.beat === 3) {
      CUT7.phonePop = Math.min(1, CUT7.phonePop + dt * 2.6);
    }
    if (CUT7.beat === 4 && CUT7.brayanX < 415) {
      CUT7.brayanX = Math.min(415, CUT7.brayanX + 125 * dt);
    }

    const beats = t().beats2_4To2_5;
    const fullText = beats[CUT7.beat].text;
    if (!CUT7.fullyTyped) {
      // Slightly slower, readable typing speed on the satirical manifesto beats!
      const speed = (CUT7.beat === 3) ? 34 : 42;
      CUT7.charAccum += dt * speed;
      const nextCount = Math.floor(CUT7.charAccum);
      if (nextCount > CUT7.typedChars) {
        CUT7.typedChars = Math.min(nextCount, fullText.length);
        DOM.dlgText.textContent = fullText.slice(0, CUT7.typedChars);
        if (CUT7.typedChars % 3 === 0) SFX.type();
        if (CUT7.typedChars >= fullText.length) CUT7.fullyTyped = true;
      }
    } else {
      CUT7.autoAdvanceTimer += dt;
      // Generous reading time on the satirical protest manifesto beats so the player can read every word comfortably!
      const wait = CUT7.beat === 3 ? 13.5 : (CUT7.beat === 2 ? 8.0 : (CUT7.beat === 4 ? 7.5 : 4.2));
      if (CUT7.autoAdvanceTimer >= wait) {
        if (CUT7.beat < beats.length - 1) setupBeat(CUT7.beat + 1);
        else goToWorld2_5();
      }
    }
  },

  render(ctx) {
    const L = t();
    ctx.save();

    // =========================================================================
    // BEATS 0..3: INTERIOR 92 -> EXTENDED SMARTPHONE MESSAGE FROM MAJO PIZA!
    // =========================================================================
    if (CUT7.beat < 4) {
      if (IMGS.bg_esperanza_1 && IMGS.bg_esperanza_1.height > 0) {
        ctx.drawImage(IMGS.bg_esperanza_1, 0, 0, 960, 540);
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, 960, 540);
      }

      const floorY = 474;
      const bImg = CUT7.beat === 0 ? IMGS.brayan_pintuco_bag1 : IMGS.brayan_pintuco_phone;
      if (bImg && bImg.height > 0) {
        const bh = 174;
        const bw = Math.round(bImg.width * (bh / bImg.height));
        const bx = CUT7.beat >= 2 ? 150 : 420;
        const by = floorY - bh;
        drawGroundShadow(ctx, bx + bw * 0.5, floorY + 2, 30, 7);
        drawFlippedSprite(ctx, bImg, bx, by, bw, bh, 1);
      }

      if (CUT7.beat === 1) {
        const pulse = Math.sin(CUT7.totalTime * 10) * 4;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.fillRect(350, 206 + pulse, 280, 44);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 3;
        ctx.strokeRect(350, 206 + pulse, 280, 44);
        ctx.font = 'bold 9.5px "Press Start 2P", monospace';
        ctx.fillStyle = '#4ade80';
        ctx.textAlign = 'center';
        ctx.fillText(L.cut25PingTop, 490, 226 + pulse);
        ctx.font = 'bold 8px "Press Start 2P", monospace';
        ctx.fillStyle = '#fef08a';
        ctx.fillText(L.cut25PingFrom, 490, 243 + pulse);
      }

      // BIG 16-BIT SMARTPHONE CLOSE-UP (Beats 2 & 3!)
      if (CUT7.beat >= 2) {
        ctx.fillStyle = `rgba(10, 12, 28, ${0.68 * CUT7.phonePop})`;
        ctx.fillRect(0, 0, 960, 540);

        if (IMGS.brayan_pintuco_phone && IMGS.brayan_pintuco_phone.height > 0) {
          const bh = 220;
          const bw = Math.round(IMGS.brayan_pintuco_phone.width * (bh / IMGS.brayan_pintuco_phone.height));
          drawFlippedSprite(ctx, IMGS.brayan_pintuco_phone, 72, 265, bw, bh, 1);
        }

        const sc = 0.65 + CUT7.phonePop * 0.35;
        ctx.save();
        ctx.translate(585, 268);
        ctx.scale(sc, sc);

        // Sleek 16-bit Smartphone Frame (520x420)
        ctx.fillStyle = '#020617';
        ctx.fillRect(-264, -212, 528, 424);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4;
        ctx.strokeRect(-264, -212, 528, 424);

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-250, -196, 500, 392);

        // Status Bar
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-250, -196, 500, 24);
        ctx.font = 'bold 8px "Press Start 2P", monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'left';
        ctx.fillText('4G • BOSA', -236, -180);
        ctx.textAlign = 'right';
        ctx.fillText('12:42 PM  [86%]', 236, -180);

        // Chat Header: MAJO PIZA ROMERO
        ctx.fillStyle = '#065f46';
        ctx.fillRect(-250, -172, 500, 48);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-238, -164, 34, 34);
        if (IMGS.majo_smile && IMGS.majo_smile.height > 0) {
          ctx.drawImage(IMGS.majo_smile, 0, 0, IMGS.majo_smile.width, IMGS.majo_smile.height * 0.45, -236, -162, 30, 30);
        }
        ctx.textAlign = 'left';
        ctx.font = 'bold 10.5px "Press Start 2P", monospace';
        ctx.fillStyle = '#fff';
        ctx.fillText('MAJO PIZA ROMERO', -194, -149);
        ctx.font = 'bold 8px "Press Start 2P", monospace';
        ctx.fillStyle = '#86efac';
        ctx.fillText(L.cut25OnlineStatus, -194, -133);

        if (CUT7.beat === 2) {
          // Message 1: Job start + comfortable clothes & sun cap
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-234, -108, 444, 102);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(-234, -108, 444, 102);
          ctx.font = 'bold 9.5px "Press Start 2P", monospace';
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(L.cut25SmsLine1, -218, -80);
          ctx.fillText(L.cut25SmsLine2, -218, -56);
          ctx.fillStyle = '#fde047';
          ctx.fillText(L.cut25SmsLine3, -218, -32);

          ctx.fillStyle = '#14532d';
          ctx.fillRect(-234, 10, 444, 96);
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 2;
          ctx.strokeRect(-234, 10, 444, 96);
          ctx.font = 'bold 10px "Press Start 2P", monospace';
          ctx.fillStyle = '#fef08a';
          ctx.fillText(L.cut25SmsLine4, -218, 42);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(L.cut25SmsLine5, -218, 68);
          ctx.font = 'bold 7.5px "Press Start 2P", monospace';
          ctx.fillStyle = '#86efac';
          ctx.textAlign = 'right';
          ctx.fillText('12:42 PM ✓✓', 196, 94);
        } else {
          // BEAT 3: SATIRICAL MANIFESTO MESSAGE — STAYS CLEAR & READABLE ON SCREEN!
          ctx.fillStyle = '#3b0764';
          ctx.fillRect(-236, -112, 472, 232);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3;
          ctx.strokeRect(-236, -112, 472, 232);

          ctx.fillStyle = '#b91c1c';
          ctx.fillRect(-234, -110, 468, 28);
          ctx.textAlign = 'center';
          ctx.font = 'bold 8.5px "Press Start 2P", monospace';
          ctx.fillStyle = '#fef08a';
          ctx.fillText(L.cut25ManifestoHdr, 0, -91);

          ctx.textAlign = 'left';
          ctx.font = 'bold 8.5px "Press Start 2P", monospace';
          const mLines = L.cut25ManifestoLines;
          for (let i = 0; i < mLines.length; i++) {
            ctx.fillStyle = (i === mLines.length - 1) ? '#4ade80' : (i % 2 === 0 ? '#ffffff' : '#fde047');
            ctx.fillText(mLines[i], -220, -60 + i * 24);
          }

          // Bottom arrival tag
          ctx.fillStyle = '#1d4ed8';
          ctx.fillRect(-236, 134, 472, 42);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(-236, 134, 472, 42);
          ctx.textAlign = 'center';
          ctx.font = 'bold 8.5px "Press Start 2P", monospace';
          ctx.fillStyle = '#fef08a';
          ctx.fillText(L.cut25PlazaCallout, 0, 160);
        }

        ctx.restore();
      }
    } else {
      // =========================================================================
      // BEAT 4: NEXT MORNING — ARRIVAL AT PLAZA DE BOLÍVAR (TARIMA + PETRO + ZULETA)!
      // =========================================================================
      if (IMGS.bg_plaza_bolivar && IMGS.bg_plaza_bolivar.height > 0) {
        ctx.drawImage(IMGS.bg_plaza_bolivar, 0, 0, 960, 540);
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(0, 0, 960, 540);
      }

      // Preview of the Rally Stage (Tarima) in the center of Plaza de Bolívar
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(260, 290, 440, 62);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(266, 296, 428, 50);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.strokeRect(260, 290, 440, 62);
      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(L.w25StageBanner, 480, 326);

      // Petro gesturing on tarima!
      const pSpr = Math.floor(CUT7.totalTime * 4) % 2 === 0 ? IMGS.petro_speech_1 : IMGS.petro_speech_2;
      if (pSpr && pSpr.height > 0) {
        ctx.drawImage(pSpr, 412, 148, 120, 150);
      }
      // Zuleta right next to Petro with a waving flag!
      if (IMGS.zuleta_flag && IMGS.zuleta_flag.height > 0) {
        ctx.drawImage(IMGS.zuleta_flag, 542, 160, 112, 140);
      }

      // Brayan arriving in comfortable clothes + sun cap!
      if (IMGS.brayan_rally_idle && IMGS.brayan_rally_idle.height > 0) {
        const bh = 166;
        const bw = Math.round(IMGS.brayan_rally_idle.width * (bh / IMGS.brayan_rally_idle.height));
        const bx = Math.round(CUT7.brayanX);
        const by = 486 - bh;
        drawGroundShadow(ctx, bx + bw * 0.5, 488, 30, 7);
        drawFlippedSprite(ctx, IMGS.brayan_rally_idle, bx, by, bw, bh, 1);
      }

      // World 2-5 Mission Banner
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(110, 20, 740, 66);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.strokeRect(110, 20, 740, 66);
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px "Press Start 2P", monospace';
      ctx.fillStyle = '#fde047';
      ctx.fillText(L.cut25MissionTitle, 480, 48);
      ctx.font = 'bold 8.5px "Press Start 2P", monospace';
      ctx.fillStyle = '#4ade80';
      ctx.fillText(L.cut25MissionSub, 480, 72);
    }

    // Location chyron
    if (CUT7.beat < 2 || CUT7.beat === 4) {
      const bannerW = 360;
      const bannerX = 960 - bannerW;
      const bannerY = 468;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(bannerX, bannerY - 30, bannerW, 28);
      ctx.fillStyle = CUT7.beat === 4 ? '#facc15' : '#4ade80';
      ctx.fillRect(bannerX, bannerY - 30, bannerW, 3);
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'right';
      ctx.fillText(CUT7.beat === 4 ? L.w25PlaceLabel : L.cut24PlaceLabel, 948, bannerY - 11);

      ctx.fillStyle = CUT7.beat === 4 ? '#b91c1c' : '#065f46';
      ctx.beginPath();
      ctx.moveTo(bannerX - 18, bannerY + 34);
      ctx.lineTo(bannerX, bannerY);
      ctx.lineTo(960, bannerY);
      ctx.lineTo(960, bannerY + 34);
      ctx.closePath();
      ctx.fill();
      ctx.font = 'bold 9.5px "Press Start 2P", monospace';
      ctx.fillStyle = '#fff';
      ctx.fillText(L.cut25ChapterTag, 948, bannerY + 22);
    }

    if (CUT7.fadeIn > 0) {
      ctx.fillStyle = `rgba(10, 12, 28, ${CUT7.fadeIn})`;
      ctx.fillRect(0, 0, 960, 540);
    }
    ctx.restore();
  }
};
