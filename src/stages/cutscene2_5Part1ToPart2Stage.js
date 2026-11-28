import { t } from '../config/i18n.js';
import { SFX } from '../core/audio.js';
import { IMGS } from '../core/assets.js';
import { DOM, hideOverlay } from '../core/ui.js';
import { drawGroundShadow, drawFlippedSprite } from '../core/renderer.js';
import { stageManager } from '../core/stageManager.js';

const CUT8 = {
  carryScore: 0,
  beat: 0,
  beatTime: 0,
  totalTime: 0,
  typedChars: 0,
  charAccum: 0,
  fullyTyped: false,
  autoAdvanceTimer: 0,
  fadeIn: 1.0,
  majoX: 980,
  hologramPop: 0
};

function goToWorld2_5P2() {
  SFX.start();
  stageManager.goTo('WORLD_2_5_P2', { params: { carryScore: CUT8.carryScore } });
}

function setupBeat(idx) {
  const L = t();
  const beats = L.beats2_5P1ToP2;
  CUT8.beat = idx;
  CUT8.beatTime = 0;
  CUT8.typedChars = 0;
  CUT8.charAccum = 0;
  CUT8.fullyTyped = false;
  CUT8.autoAdvanceTimer = 0;

  const beatObj = beats[idx];
  DOM.dlgSpeaker.textContent = L[beatObj.speakerKey];
  DOM.dlgStep.textContent = `${idx + 1} / ${beats.length}`;
  DOM.dlgText.textContent = '';

  if (idx === 1) {
    SFX.evilDread();
  } else if (idx === 2) {
    CUT8.hologramPop = 0;
    SFX.dream();
  } else if (idx === 3) {
    SFX.bossWarning();
  } else if (idx === 4) {
    SFX.crowdCheer();
  }
}

function advanceCutscene() {
  const beats = t().beats2_5P1ToP2;
  const fullText = beats[CUT8.beat].text;
  if (!CUT8.fullyTyped) {
    CUT8.typedChars = fullText.length;
    CUT8.fullyTyped = true;
    DOM.dlgText.textContent = fullText;
    SFX.blip();
    return;
  }
  if (CUT8.beat < beats.length - 1) {
    SFX.select();
    setupBeat(CUT8.beat + 1);
  } else {
    goToWorld2_5P2();
  }
}

export const cutscene2_5Part1ToPart2Stage = {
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

    CUT8.carryScore = params.carryScore || 0;
    CUT8.beat = 0;
    CUT8.beatTime = 0;
    CUT8.totalTime = 0;
    CUT8.fadeIn = 1.0;
    CUT8.majoX = 940;
    CUT8.hologramPop = 0;

    setupBeat(0);
  },

  exit() {
    DOM.dialogue.style.display = 'none';
    DOM.skipBtn.style.display = 'none';
    hideOverlay();
  },

  onLocalize() {
    const L = t();
    const beats = L.beats2_5P1ToP2;
    const beatObj = beats[CUT8.beat];
    if (beatObj) {
      DOM.dlgSpeaker.textContent = L[beatObj.speakerKey];
      DOM.dlgStep.textContent = `${CUT8.beat + 1} / ${beats.length}`;
      DOM.dlgText.textContent = CUT8.fullyTyped
        ? beatObj.text
        : beatObj.text.slice(0, Math.min(CUT8.typedChars, beatObj.text.length));
    }
  },

  onAction(action) {
    if (action === 'ADVANCE_DIALOGUE') advanceCutscene();
    else if (action === 'SKIP_CUTSCENE') goToWorld2_5P2();
  },

  onKeyDown(k, e) {
    if (k === 'escape' || k === 's') {
      goToWorld2_5P2();
    } else if (k === ' ' || k === 'enter' || k === 'arrowright') {
      e.preventDefault();
      advanceCutscene();
    }
  },

  update(dt) {
    CUT8.totalTime += dt;
    CUT8.beatTime += dt;
    if (CUT8.fadeIn > 0) CUT8.fadeIn = Math.max(0, CUT8.fadeIn - dt * 1.3);

    if (CUT8.beat >= 1 && CUT8.majoX > 590) {
      CUT8.majoX = Math.max(590, CUT8.majoX - 420 * dt);
    }
    if (CUT8.beat >= 2) {
      CUT8.hologramPop = Math.min(1, CUT8.hologramPop + dt * 2.4);
    }

    const beats = t().beats2_5P1ToP2;
    const fullText = beats[CUT8.beat].text;
    if (!CUT8.fullyTyped) {
      CUT8.charAccum += dt * 38;
      const nextCount = Math.floor(CUT8.charAccum);
      if (nextCount > CUT8.typedChars) {
        CUT8.typedChars = Math.min(nextCount, fullText.length);
        DOM.dlgText.textContent = fullText.slice(0, CUT8.typedChars);
        if (CUT8.typedChars % 3 === 0) SFX.type();
        if (CUT8.typedChars >= fullText.length) CUT8.fullyTyped = true;
      }
    } else {
      CUT8.autoAdvanceTimer += dt;
      const wait = (CUT8.beat === 2 || CUT8.beat === 3) ? 9.5 : 5.5;
      if (CUT8.autoAdvanceTimer >= wait) {
        if (CUT8.beat < beats.length - 1) setupBeat(CUT8.beat + 1);
        else goToWorld2_5P2();
      }
    }
  },

  render(ctx) {
    const L = t();
    ctx.save();

    // Backdrop: Plaza de Bolívar dusk transition into Downtown Bogotá street!
    if (IMGS.bg_plaza_bolivar && IMGS.bg_plaza_bolivar.height > 0) {
      ctx.drawImage(IMGS.bg_plaza_bolivar, 0, 0, 960, 540);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 960, 540);
    }

    // Cosmic twilight tint intensifying when Majo reveals the Virus de la Vida & Mars!
    const tint = CUT8.beat >= 2 ? 0.56 : 0.22;
    ctx.fillStyle = `rgba(18, 8, 42, ${tint})`;
    ctx.fillRect(0, 0, 960, 540);

    // Stage tarima in background with Petro stepping down towards the street!
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(280, 250, 400, 42);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(286, 254, 388, 34);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.strokeRect(280, 250, 400, 42);

    // Petro descending off the stage in cosmic aura!
    const pSpr = Math.floor(CUT8.totalTime * 5) % 2 === 0 ? IMGS.petro_speech_1 : IMGS.petro_speech_2;
    if (pSpr && pSpr.height > 0) {
      const px = 445 + (CUT8.beat >= 1 ? Math.min(90, CUT8.totalTime * 12) : 0);
      const py = 140 + (CUT8.beat >= 2 ? 32 : 0);
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.beginPath(); ctx.arc(px + 45, py + 58, 66 + Math.sin(CUT8.totalTime * 6) * 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.drawImage(pSpr, px, py, 94, 114);
    }

    // Swarming silhouettes of the idolatrous fanatic crowd at mid-distance
    for (let i = 0; i < 14; i++) {
      const fx = 42 + i * 70 + Math.sin(CUT8.totalTime * 3 + i) * 6;
      const fy = 338 + Math.abs(Math.sin(CUT8.totalTime * 8 + i)) * -8;
      ctx.fillStyle = i % 2 === 0 ? '#1e1b4b' : '#312e81';
      ctx.beginPath(); ctx.arc(fx, fy, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(fx - 15, fy + 12, 30, 50);
    }

    // Foreground cobblestone apron
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 426, 960, 114);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 424, 960, 6);

    // Brayan in casual rally clothes + yellow sun cap (left side)
    if (IMGS.brayan_rally_idle && IMGS.brayan_rally_idle.height > 0) {
      const bh = 186;
      const bw = Math.round(IMGS.brayan_rally_idle.width * (bh / IMGS.brayan_rally_idle.height));
      drawGroundShadow(ctx, 210 + bw * 0.5, 488, 34, 8);
      drawFlippedSprite(ctx, IMGS.brayan_rally_idle, 210, 488 - bh, bw, bh, 1);
    }

    // Majo Piza Romero entering dramatically from right!
    if (CUT8.beat >= 1) {
      const mSpr = (CUT8.beat === 2 || CUT8.beat === 3) ? (IMGS.majo_talk || IMGS.majo_smile) : IMGS.majo_smile;
      if (mSpr && mSpr.height > 0) {
        const mh = 190;
        const mw = Math.round(mSpr.width * (mh / mSpr.height));
        const mx = Math.round(CUT8.majoX);
        drawGroundShadow(ctx, mx + mw * 0.5, 488, 36, 8);
        drawFlippedSprite(ctx, mSpr, mx, 488 - mh, mw, mh, -1);
      }
    }

    // HILARIOUS 16-BIT HOLOGRAM: "EL VIRUS DE LA VIDA + TEJIDO HUMANO A MARTE" (Beats 2 & 3!)
    if (CUT8.beat === 2 || CUT8.beat === 3) {
      const sc = 0.6 + CUT8.hologramPop * 0.4;
      ctx.save();
      ctx.translate(480, 148);
      ctx.scale(sc, sc);

      ctx.fillStyle = 'rgba(12, 10, 38, 0.94)';
      ctx.fillRect(-260, -104, 520, 198);
      ctx.strokeStyle = CUT8.beat === 3 ? '#ef4444' : '#38bdf8';
      ctx.lineWidth = 4;
      ctx.strokeRect(-260, -104, 520, 198);

      if (CUT8.beat === 2) {
        // Mars planet + glowing cosmic green Virus de la Vida + DNA rocket!
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-248, -92, 496, 26);
        ctx.font = 'bold 9.5px "Press Start 2P", monospace';
        ctx.fillStyle = '#4ade80';
        ctx.textAlign = 'center';
        ctx.fillText(L.cut25P2VirusHdr, 0, -74);

        // Red planet Mars (right)
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(146, 16, 44, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.arc(136, 6, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#991b1b';
        ctx.beginPath(); ctx.arc(162, 24, 11, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(124, 28, 8, 0, Math.PI * 2); ctx.fill();
        ctx.font = 'bold 8px "Press Start 2P", monospace';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('MARTE', 146, 76);

        // Glowing green Virus de la Vida orb (left)
        const pulse = Math.sin(CUT8.totalTime * 8) * 4;
        ctx.fillStyle = '#16a34a';
        ctx.beginPath(); ctx.arc(-146, 16, 36 + pulse * 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath(); ctx.arc(-154, 8, 22, 0, Math.PI * 2); ctx.fill();
        for (let s = 0; s < 8; s++) {
          const ang = CUT8.totalTime * 1.4 + (s * Math.PI) / 4;
          ctx.strokeStyle = '#86efac'; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-146 + Math.cos(ang) * 32, 16 + Math.sin(ang) * 32);
          ctx.lineTo(-146 + Math.cos(ang) * 46, 16 + Math.sin(ang) * 46);
          ctx.stroke();
        }
        ctx.fillStyle = '#fef08a';
        ctx.fillText('VIRUS VIDA', -146, 76);

        // Arrow + Text in center
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 14px "Press Start 2P", monospace';
        ctx.fillText('🧬 ══▶ 🚀', 0, 22);
        ctx.font = 'bold 7.5px "Press Start 2P", monospace';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(L.cut25P2TissueTag, 0, 56);
      } else {
        // BEAT 3: BOSS PREVIEW DOSSIER (MINISTRO 1 + RICARDO ROA + PETRO!)
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(-248, -92, 496, 26);
        ctx.font = 'bold 9.5px "Press Start 2P", monospace';
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(L.cut25P2BossPreviewHdr, 0, -74);

        const drawMiniCard = (cx, spr, title, sub, col) => {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(cx - 72, -56, 144, 136);
          ctx.strokeStyle = col;
          ctx.lineWidth = 3;
          ctx.strokeRect(cx - 72, -56, 144, 136);
          if (spr && spr.height > 0) {
            const sh = 82;
            const sw = Math.min(110, Math.round(spr.width * (sh / spr.height)));
            ctx.drawImage(spr, cx - sw / 2, -48, sw, sh);
          }
          ctx.font = 'bold 7.5px "Press Start 2P", monospace';
          ctx.fillStyle = col;
          ctx.fillText(title, cx, 54);
          ctx.font = 'bold 6.5px "Press Start 2P", monospace';
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(sub, cx, 70);
        };

        drawMiniCard(-162, IMGS.ministro1_idle, 'MINISTRO 1', L.cut25P2M1Sub, '#f472b6');
        drawMiniCard(0, IMGS.ministro2_roa, 'RICARDO ROA', L.cut25P2M2Sub, '#4ade80');
        drawMiniCard(162, IMGS.petro_speech_2, 'EL LÍDER', L.cut25P2PetroSub, '#38bdf8');
      }
      ctx.restore();
    }

    // Beat 4 Mission Banner!
    if (CUT8.beat === 4) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.fillRect(80, 26, 800, 72);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.strokeRect(80, 26, 800, 72);
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px "Press Start 2P", monospace';
      ctx.fillStyle = '#fde047';
      ctx.fillText(L.cut25P2MissionTitle, 480, 56);
      ctx.font = 'bold 8.5px "Press Start 2P", monospace';
      ctx.fillStyle = '#4ade80';
      ctx.fillText(L.cut25P2MissionSub, 480, 82);
    }

    // Chyron tag bottom right
    const bannerW = 360;
    const bannerX = 960 - bannerW;
    const bannerY = 474;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(bannerX, bannerY - 28, bannerW, 26);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(bannerX, bannerY - 28, bannerW, 3);
    ctx.font = 'bold 8.5px "Press Start 2P", monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'right';
    ctx.fillText(L.w25P2PlaceLabel, 948, bannerY - 10);

    if (CUT8.fadeIn > 0) {
      ctx.fillStyle = `rgba(10, 8, 28, ${CUT8.fadeIn})`;
      ctx.fillRect(0, 0, 960, 540);
    }
    ctx.restore();
  }
};
