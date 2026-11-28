import { STATE } from '../../core/gameState.js';
import { t } from '../../config/i18n.js';
import { IMGS } from '../../core/assets.js';
import { drawGroundShadow } from '../../core/renderer.js';
import { WORLD_2_5_FLAGS } from './levelData.js';

/**
 * Draws a waving colored signal flag held by the Zuleta-inspired flagger (supports BOTH hands for Dual Flags!).
 * dir = 1 (right-hand flag waving right) | -1 (left-hand flag waving left!)
 */
function drawSignalFlag(ctx, poleX, handY, flagId, time, dir = 1, done = false) {
  const cfg = WORLD_2_5_FLAGS[flagId];
  ctx.save();
  if (done) ctx.globalAlpha = 0.35;

  ctx.fillStyle = '#0f172a'; ctx.fillRect(poleX - 3, handY - 94, 6, 112);
  ctx.fillStyle = '#eab308'; ctx.fillRect(poleX - 1, handY - 92, 2, 108);

  if (cfg) {
    const pulse = 0.45 + Math.sin(time * 14) * 0.22;
    ctx.fillStyle = cfg.glowHex;
    ctx.beginPath();
    ctx.arc(poleX + dir * 38, handY - 68, 52 + pulse * 14, 0, Math.PI * 2);
    ctx.fill();

    const w1 = Math.sin(time * 16) * 5;
    const w2 = Math.cos(time * 16) * 6;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(poleX + dir * 2, handY - 92);
    ctx.lineTo(poleX + dir * 44, handY - 88 + w1);
    ctx.lineTo(poleX + dir * 86, handY - 74 + w2);
    ctx.lineTo(poleX + dir * 44, handY - 54 + w1);
    ctx.lineTo(poleX + dir * 2, handY - 48);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = cfg.hex;
    ctx.beginPath();
    ctx.moveTo(poleX + dir * 4, handY - 88);
    ctx.lineTo(poleX + dir * 42, handY - 85 + w1);
    ctx.lineTo(poleX + dir * 80, handY - 74 + w2);
    ctx.lineTo(poleX + dir * 42, handY - 58 + w1);
    ctx.lineTo(poleX + dir * 4, handY - 52);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = flagId === 'white' ? '#cbd5e1' : 'rgba(255,255,255,0.45)';
    const hiX = dir > 0 ? poleX + 10 : poleX - 44;
    ctx.fillRect(hiX, handY - 77 + Math.round(w1 * 0.5), 34, 5);
  }
  ctx.restore();
}

export function renderWorld2_5(ctx, W25) {
  const L = t();
  const rd = W25.currentRound;
  const isActive = (W25.roundPhase === 'ACTIVE' || W25.roundPhase === 'FEINT');
  ctx.save();

  if (W25.shakeTime > 0) {
    const m = W25.shakeTime * 16;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }

  // =========================================================================
  // 1. MUSEUM-GRADE 16-BIT SNES PLAZA DE BOLÍVAR BACKDROP!
  // =========================================================================
  if (IMGS.bg_plaza_bolivar && IMGS.bg_plaza_bolivar.height > 0) {
    ctx.drawImage(IMGS.bg_plaza_bolivar, 0, 48, 960, 492);
  } else {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 0, 960, 540);
  }

  // Dramatic colored spotlight pulse when a flag cue is active!
  if (isActive && W25.activeFlags.length > 0) {
    const cfg0 = WORLD_2_5_FLAGS[W25.activeFlags[0]];
    if (cfg0) {
      ctx.fillStyle = cfg0.glowHex;
      ctx.fillRect(0, 56, W25.activeFlags.length > 1 ? 480 : 960, 484);
    }
    if (W25.activeFlags.length > 1) {
      const cfg1 = WORLD_2_5_FLAGS[W25.activeFlags[1]];
      if (cfg1) {
        ctx.fillStyle = cfg1.glowHex;
        ctx.fillRect(480, 56, 480, 484);
      }
    }
  }

  // =========================================================================
  // 2. GRAND RALLY STAGE (TARIMA) WITH PETRO & ZULETA!
  // =========================================================================
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(218, 92, 24, 212);
  ctx.fillRect(718, 92, 24, 212);
  ctx.fillStyle = '#475569';
  ctx.fillRect(222, 96, 16, 204);
  ctx.fillRect(722, 96, 16, 204);

  const spkPulse = Math.sin(W25.time * 18) * 2;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(244, 184, 44, 90);
  ctx.fillRect(672, 184, 44, 90);
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
  ctx.strokeRect(244, 184, 44, 90); ctx.strokeRect(672, 184, 44, 90);
  for (const sy of [206, 248]) {
    ctx.fillStyle = '#020617';
    ctx.beginPath(); ctx.arc(266, sy, 14 + spkPulse * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(694, sy, 14 + spkPulse * 0.5, 0, Math.PI * 2); ctx.fill();
  }

  // Stage Truss Banner
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(218, 66, 524, 28);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.strokeRect(218, 66, 524, 28);
  ctx.textAlign = 'center';
  ctx.font = 'bold 9px "Press Start 2P", monospace';
  ctx.fillStyle = '#fef08a';
  ctx.fillText(L.w25StageBanner, 480, 85);

  // Stage Deck
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(212, 266, 536, 54);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(218, 272, 524, 42);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(218, 272, 524, 4);

  // --- HIGH-CRAFT SNES PETRO CARICATURE AT PODIUM! ---
  const pSpr = W25.petroMouthWide ? IMGS.petro_speech_2 : IMGS.petro_speech_1;
  if (pSpr && pSpr.height > 0) {
    const pBob = Math.sin(W25.time * 10) * 3;
    const ph = 168;
    const pw = Math.round(pSpr.width * (ph / pSpr.height));
    ctx.drawImage(pSpr, Math.round(434 - pw * 0.5), Math.round(118 + pBob), pw, ph);
  }
  ctx.fillStyle = '#0f172a'; ctx.fillRect(404, 216, 60, 60);
  ctx.fillStyle = '#78350f'; ctx.fillRect(408, 220, 52, 52);
  ctx.fillStyle = '#facc15'; ctx.fillRect(418, 228, 32, 20);
  ctx.fillStyle = '#dc2626'; ctx.fillRect(422, 232, 24, 12);
  ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(422, 216); ctx.lineTo(428, 198); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(446, 216); ctx.lineTo(440, 198); ctx.stroke();

  // Petro's Cosmic Speech Bubble (left side)
  const pQuote = L.w25PetroLines[W25.petroSpeechIdx] || '';
  if (pQuote) {
    ctx.font = 'bold 7.5px "Press Start 2P", monospace';
    const qw = Math.min(340, ctx.measureText(pQuote).width + 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fillRect(16, 108, qw, 26);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 108, qw, 26);
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'left';
    ctx.fillText(pQuote, 26, 125);
  }

  // --- HIGH-CRAFT SNES ZULETA-INSPIRED FLAG-SIGNALER (SUPPORTS 1 OR 2 FLAGS SIMULTANEOUSLY!) ---
  const zX = 532;
  const zY = 128 + (isActive ? -4 : 0);
  if (IMGS.zuleta_flag && IMGS.zuleta_flag.height > 0) {
    const zh = 154;
    const zw = Math.round(IMGS.zuleta_flag.width * (zh / IMGS.zuleta_flag.height));
    ctx.drawImage(IMGS.zuleta_flag, zX, zY, zw, zh);
  }
  if (W25.activeFlags.length >= 1) {
    const f0 = W25.activeFlags[0];
    const f0Done = (rd && rd.type === 'dual' && W25.dualDone.includes(f0));
    drawSignalFlag(ctx, zX + 114, zY + 50, f0, W25.time, 1, f0Done);
  } else {
    drawSignalFlag(ctx, zX + 114, zY + 50, null, W25.time, 1, false);
  }
  if (W25.activeFlags.length >= 2) {
    // SECOND SIMULTANEOUS FLAG HELD IN HER LEFT HAND!!
    const f1 = W25.activeFlags[1];
    const f1Done = (rd && rd.type === 'dual' && W25.dualDone.includes(f1));
    drawSignalFlag(ctx, zX + 26, zY + 76, f1, W25.time, -1, f1Done);
  }

  // =========================================================================
  // 3. RAPID-FIRE CALLOUT PANEL (SHOWS SINGLE / SEQUENCE QUEUE / SIMULTANEOUS DUAL!)
  // =========================================================================
  if (isActive && rd) {
    const frac = Math.max(0, W25.cueTimeLeft / Math.max(0.01, W25.cueTimeMax));
    const panelX = 656;
    const panelW = 290;
    const panelY = 104;
    const panelH = rd.type === 'dual' ? 114 : (rd.type === 'burst' ? 108 : 84);

    ctx.fillStyle = 'rgba(10, 14, 34, 0.95)';
    ctx.fillRect(panelX, panelY, panelW, panelH);
    const borderCol = (rd.type === 'dual') ? '#facc15' : (WORLD_2_5_FLAGS[W25.activeFlags[0]]?.hex || '#facc15');
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 4;
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    ctx.textAlign = 'center';
    if (rd.type === 'dual') {
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.fillStyle = '#fde047';
      ctx.fillText(L.w25DualHeader, panelX + panelW * 0.5, panelY + 20);

      // Show BOTH simultaneous flag badges side-by-side with checkmarks as each is hit!
      for (let i = 0; i < 2; i++) {
        const fid = rd.flags[i];
        const cfg = WORLD_2_5_FLAGS[fid];
        const done = W25.dualDone.includes(fid);
        const bx = panelX + 14 + i * 136;
        ctx.fillStyle = done ? '#14532d' : cfg.darkHex;
        ctx.fillRect(bx, panelY + 30, 126, 46);
        ctx.strokeStyle = done ? '#4ade80' : cfg.hex;
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, panelY + 30, 126, 46);
        ctx.font = 'bold 8.5px "Press Start 2P", monospace';
        ctx.fillStyle = done ? '#4ade80' : '#ffffff';
        ctx.fillText(done ? '✓ LISTO' : `${cfg.icon} ${L.w25BtnMap[fid]}`, bx + 63, panelY + 51);
        ctx.font = 'bold 7.5px "Press Start 2P", monospace';
        ctx.fillStyle = '#fef08a';
        ctx.fillText(`[${cfg.keyHint}]`, bx + 63, panelY + 68);
      }
    } else if (rd.type === 'burst') {
      // RAPID SEQUENCE QUEUE STRIP: [🔴] → [🟢] → [🔵]
      ctx.font = 'bold 8.5px "Press Start 2P", monospace';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`${L.w25BurstHeader} (${W25.burstStep + 1}/${rd.flags.length})`, panelX + panelW * 0.5, panelY + 19);

      const n = rd.flags.length;
      const boxW = 54;
      const gap = 10;
      const totalW = n * boxW + (n - 1) * gap;
      const startX = panelX + (panelW - totalW) * 0.5;
      for (let i = 0; i < n; i++) {
        const fid = rd.flags[i];
        const cfg = WORLD_2_5_FLAGS[fid];
        const bx = startX + i * (boxW + gap);
        const isDone = i < W25.burstStep;
        const isCur = i === W25.burstStep;
        ctx.fillStyle = isDone ? '#14532d' : (isCur ? cfg.hex : '#1e293b');
        ctx.fillRect(bx, panelY + 28, boxW, 42);
        ctx.strokeStyle = isCur ? '#fef08a' : cfg.hex;
        ctx.lineWidth = isCur ? 3 : 2;
        ctx.strokeRect(bx, panelY + 28, boxW, 42);
        ctx.font = 'bold 12px "Press Start 2P", monospace';
        ctx.fillStyle = isDone ? '#4ade80' : (isCur && fid === 'white' ? '#0f172a' : '#fff');
        ctx.fillText(isDone ? '✓' : cfg.icon, bx + boxW * 0.5, panelY + 50);
        ctx.font = 'bold 6.5px "Press Start 2P", monospace';
        ctx.fillStyle = isCur && fid === 'white' ? '#0f172a' : '#fef08a';
        ctx.fillText(cfg.keyHint.split(' ')[0], bx + boxW * 0.5, panelY + 64);
      }
    } else {
      const fid = W25.activeFlags[0];
      const cfg = WORLD_2_5_FLAGS[fid];
      ctx.font = 'bold 9.5px "Press Start 2P", monospace';
      ctx.fillStyle = cfg.hex;
      ctx.fillText(`${cfg.icon} ${L.w25FlagCalls[fid]}`, panelX + panelW * 0.5, panelY + 28);
      ctx.font = 'bold 8px "Press Start 2P", monospace';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`[${cfg.keyHint}]`, panelX + panelW * 0.5, panelY + 48);
    }

    // Urgent shrinking countdown bar at bottom of callout box!
    const barY = panelY + panelH - 22;
    ctx.fillStyle = '#1e293b'; ctx.fillRect(panelX + 14, barY, panelW - 28, 13);
    ctx.fillStyle = frac < 0.34 ? '#ef4444' : (rd.type === 'dual' ? '#facc15' : borderCol);
    ctx.fillRect(panelX + 16, barY + 2, Math.floor((panelW - 32) * frac), 9);
  }

  // =========================================================================
  // 4. CHEERING CROWD & HUGE HIGH-CRAFT SNES CARICATURE BRAYAN!
  // =========================================================================
  const exciteBounce = W25.crowdExcite * Math.abs(Math.sin(W25.time * 20)) * 14;
  for (let i = 0; i < 16; i++) {
    const cx = 36 + i * 62;
    if (cx > 350 && cx < 610) continue;
    const bob = Math.abs(Math.sin(W25.time * 6 + i)) * 4 + exciteBounce;
    ctx.fillStyle = (i % 3 === 0) ? '#312e81' : (i % 2 === 0 ? '#1e293b' : '#3f3f46');
    ctx.beginPath(); ctx.arc(cx, 412 - bob, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - 20, 426 - bob, 40, 74);
    if (i % 4 === 1) {
      ctx.fillStyle = '#facc15'; ctx.fillRect(cx + 12, 378 - bob, 4, 46);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(cx + 16, 378 - bob, 22, 14);
    }
  }

  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.beginPath();
  ctx.ellipse(480, 492, 118, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  if (W25.brayanPose === 'white') {
    ctx.save();
    ctx.translate(480, 392);
    for (let r = 0; r < 8; r++) {
      const ang = W25.time * 1.8 + (r * Math.PI) / 4;
      ctx.fillStyle = r % 2 === 0 ? 'rgba(254, 240, 138, 0.34)' : 'rgba(248, 250, 252, 0.25)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang - 0.14) * 170, Math.sin(ang - 0.14) * 170);
      ctx.lineTo(Math.cos(ang + 0.14) * 170, Math.sin(ang + 0.14) * 170);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  let bSpr = IMGS.brayan_rally_idle;
  let baseH = 196;
  let extraScale = 1.0;
  let shakeX = 0;
  if (W25.brayanPose === 'red') {
    bSpr = IMGS.brayan_rally_red;
    baseH = 228;
    extraScale = 0.88 + W25.posePop * 0.22;
    shakeX = Math.sin(W25.time * 52) * 5;
  } else if (W25.brayanPose === 'green') {
    bSpr = Math.floor(W25.time * 11) % 2 === 0 ? IMGS.brayan_rally_green_1 : IMGS.brayan_rally_green_2;
    baseH = 212;
    extraScale = 0.90 + W25.posePop * 0.16;
  } else if (W25.brayanPose === 'blue') {
    bSpr = IMGS.brayan_rally_blue;
    baseH = 212;
    extraScale = 0.90 + W25.posePop * 0.18;
  } else if (W25.brayanPose === 'white') {
    bSpr = IMGS.brayan_rally_white;
    baseH = 212;
    extraScale = 0.90 + W25.posePop * 0.18;
  } else if (W25.brayanPose === 'fail') {
    bSpr = IMGS.brayan_rally_ko || IMGS.brayan_pintuco_idle || IMGS.brayan_rally_idle;
    baseH = 166;
    shakeX = Math.sin(W25.time * 42) * 6;
  }

  if (bSpr && bSpr.height > 0) {
    const th = Math.round(baseH * extraScale);
    const tw = Math.round(bSpr.width * (th / bSpr.height));
    drawGroundShadow(ctx, 480, 492, 54, 10);
    ctx.drawImage(bSpr, Math.round(480 - tw * 0.5 + shakeX), Math.round(492 - th), tw, th);
  }

  if ((W25.poseTimer > 0 || W25.roundPhase === 'FAIL_REACT') && W25.brayanShout) {
    ctx.font = 'bold 10.5px "Press Start 2P", monospace';
    const sw = Math.min(540, ctx.measureText(W25.brayanShout).width + 32);
    ctx.fillStyle = 'rgba(10, 14, 34, 0.94)';
    ctx.fillRect(480 - sw * 0.5, 238, sw, 34);
    ctx.strokeStyle = W25.brayanShoutColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(480 - sw * 0.5, 238, sw, 34);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(W25.brayanShout, 480, 260);
  }

  // =========================================================================
  // 5. BOTTOM 4-FLAG LEGEND BAR (HIGHLIGHTS ALL CURRENTLY ACTIVE FLAGS!)
  // =========================================================================
  ctx.fillStyle = 'rgba(10, 8, 24, 0.92)';
  ctx.fillRect(0, 504, 960, 36);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 502, 960, 2);

  const legendOrder = ['red', 'green', 'blue', 'white'];
  for (let i = 0; i < 4; i++) {
    const id = legendOrder[i];
    const cfg = WORLD_2_5_FLAGS[id];
    const lx = i * 240 + 8;
    const isAct = isActive && W25.activeFlags.includes(id) && !(rd && rd.type === 'dual' && W25.dualDone.includes(id));
    ctx.fillStyle = isAct ? cfg.hex : '#1e293b';
    ctx.fillRect(lx, 508, 224, 26);
    ctx.strokeStyle = cfg.hex;
    ctx.lineWidth = isAct ? 3 : 2;
    ctx.strokeRect(lx, 508, 224, 26);

    ctx.textAlign = 'center';
    ctx.font = 'bold 7.5px "Press Start 2P", monospace';
    ctx.fillStyle = isAct ? '#020617' : (id === 'white' ? '#f8fafc' : cfg.hex);
    ctx.fillText(`[${cfg.keyHint}] ${L.w25Legend[id]}`, lx + 112, 525);
  }

  for (const pt of W25.particles) {
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
  }
  ctx.font = 'bold 10.5px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  for (const ft of W25.floatTexts) {
    ctx.fillStyle = '#000'; ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
    ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
  }

  if (W25.bannerTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, W25.bannerTimer * 1.4);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(110, 194, 740, 44);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.strokeRect(110, 194, 740, 44);
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px "Press Start 2P", monospace';
    ctx.fillStyle = '#fde047';
    ctx.fillText(W25.bannerText, 480, 222);
    ctx.restore();
  }

  // =========================================================================
  // 6. TOP 16-BIT SNES HUD BAR (WITH DIFFICULTY MODE BADGE!)
  // =========================================================================
  ctx.fillStyle = 'rgba(10, 8, 24, 0.94)'; ctx.fillRect(0, 0, 960, 56);
  ctx.fillStyle = '#facc15'; ctx.fillRect(0, 54, 960, 3);

  ctx.font = '12px "Press Start 2P", monospace';
  ctx.textAlign = 'left'; ctx.fillStyle = '#facc15';
  ctx.fillText('BRAYAN', 16, 23);
  let hearts = '';
  for (let i = 0; i < W25.maxHp; i++) hearts += (i < W25.hp ? '♥ ' : '♡ ');
  ctx.fillStyle = '#ef4444'; ctx.fillText(hearts, 16, 45);

  const prog = Math.min(1, W25.completedRounds / Math.max(1, W25.totalRounds));
  const modeBadge = STATE.mode === 'heavy' ? L.modeBadgeHeavy : L.modeBadgeLight;
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.font = '9px "Press Start 2P", monospace';
  ctx.fillText(`${L.w25Hud} [${modeBadge}] (${W25.completedRounds}/${W25.totalRounds})`, 465, 21);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(295, 31, 340, 12);
  ctx.fillStyle = STATE.mode === 'heavy' ? '#f97316' : '#4ade80';
  ctx.fillRect(297, 33, Math.floor(336 * prog), 8);
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.strokeRect(295, 31, 340, 12);

  ctx.textAlign = 'right'; ctx.fillStyle = '#38bdf8';
  ctx.font = '10px "Press Start 2P", monospace';
  ctx.fillText(`${L.statScore} ${String(W25.score).padStart(6, '0')}`, 944, 21);
  ctx.fillStyle = W25.combo >= 4 ? '#fde047' : '#cbd5e1';
  ctx.font = '9px "Press Start 2P", monospace';
  ctx.fillText(`COMBO x${W25.combo}`, 944, 43);

  if (W25.fadeIn > 0) {
    ctx.fillStyle = `rgba(12, 8, 28, ${W25.fadeIn})`;
    ctx.fillRect(0, 0, 960, 540);
  }
  ctx.restore();
}
