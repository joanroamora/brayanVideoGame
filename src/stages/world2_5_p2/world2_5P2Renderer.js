import { STATE } from '../../core/gameState.js';
import { t } from '../../config/i18n.js';
import { IMGS } from '../../core/assets.js';
import { drawGroundShadow, drawFlippedSprite } from '../../core/renderer.js';
import { WORLD_2_5_P2_CONFIG } from './levelData.js';

export function renderWorld2_5P2(ctx, W25B) {
  const L = t();
  const cam = W25B.camX;
  const GROUND_Y = WORLD_2_5_P2_CONFIG.groundY;
  const B1_X = WORLD_2_5_P2_CONFIG.boss1ArenaX;
  const B2_X = WORLD_2_5_P2_CONFIG.boss2ArenaX;
  const PETRO_X = WORLD_2_5_P2_CONFIG.petroX;

  ctx.save();
  if (W25B.shakeTime > 0) {
    const m = W25B.shakeTime * 15;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }

  // =========================================================================
  // 1. PARALLAX 16-BIT CENTRO DE BOGOTÁ STREET BACKDROP!
  // =========================================================================
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 960, 540);
  const bg = IMGS[WORLD_2_5_P2_CONFIG.bgKey] || IMGS.bg_plaza_bolivar;
  if (bg && bg.height > 0) {
    const bgY = 48;
    const bgH = GROUND_Y - bgY + 6;
    const bgW = Math.round(bg.width * (bgH / bg.height));
    const scrollX = -((cam * 0.36) % bgW);
    for (let ox = scrollX - bgW; ox < 960 + bgW; ox += bgW) {
      ctx.drawImage(bg, Math.round(ox), bgY, bgW, bgH);
    }
  }

  // Dramatic lighting mood tint per boss arena / cosmic finale!
  if (W25B.phase === 'BOSS1_INTRO' || W25B.phase === 'BOSS1_FIGHT') {
    ctx.fillStyle = 'rgba(131, 24, 67, 0.22)';
    ctx.fillRect(0, 56, 960, 484);
  } else if (W25B.phase === 'BOSS2_INTRO' || W25B.phase === 'BOSS2_FIGHT') {
    ctx.fillStyle = 'rgba(6, 78, 59, 0.22)';
    ctx.fillRect(0, 56, 960, 484);
  } else if (W25B.phase === 'FINAL_WALK' || W25B.phase === 'TOUCH_CLIMAX') {
    ctx.fillStyle = 'rgba(30, 58, 138, 0.24)';
    ctx.fillRect(0, 56, 960, 484);
  }

  // =========================================================================
  // 2. WORLD SPACE OBJECTS (translate by -cam)
  // =========================================================================
  ctx.save();
  ctx.translate(-Math.round(cam), 0);

  // Historic Downtown Bogotá Cobblestone & Asphalt Street Floor!
  const startTile = Math.floor((cam - 64) / 64) * 64;
  ctx.fillStyle = '#0f172a'; ctx.fillRect(cam - 20, GROUND_Y - 2, 1000, 4);
  ctx.fillStyle = '#94a3b8'; ctx.fillRect(cam - 20, GROUND_Y, 1000, 12);
  ctx.fillStyle = '#334155'; ctx.fillRect(cam - 20, GROUND_Y + 12, 1000, 82);
  ctx.fillStyle = '#475569';
  for (let x = startTile; x < cam + 1000; x += 32) {
    ctx.fillRect(x + 2, GROUND_Y + 16, 26, 12);
    ctx.fillRect(x + 14, GROUND_Y + 34, 26, 12);
  }
  ctx.fillStyle = '#eab308';
  for (let x = startTile; x < cam + 1000; x += 96) {
    ctx.fillRect(x + 10, GROUND_Y + 56, 48, 5);
  }

  // Zone Entry Archways (Boss 1, Boss 2, and Final Cosmic Carpet!)
  const drawArch = (ax, text, col) => {
    if (ax < cam - 120 || ax > cam + 1080) return;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(ax - 8, 212, 16, GROUND_Y - 212);
    ctx.fillStyle = col; ctx.fillRect(ax - 74, 190, 156, 30);
    ctx.fillStyle = '#0f172a'; ctx.fillRect(ax - 70, 194, 148, 22);
    ctx.fillStyle = col; ctx.font = 'bold 7px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    ctx.fillText(text, ax + 4, 209);
  };
  drawArch(B1_X, '⚠ MINISTRO 1 ▶', '#f472b6');
  drawArch(B2_X, '⚠ RICARDO ROA ▶', '#4ade80');
  drawArch(B2_X + 960, '★ EL LÍDER ▶', '#38bdf8');

  // Red & Gold Cosmic Carpet leading to El Líder Intergaláctico Petro!
  if (PETRO_X > cam - 600) {
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(B2_X + 980, GROUND_Y + 2, 760, 26);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(B2_X + 980, GROUND_Y + 2, 760, 4);
    ctx.fillRect(B2_X + 980, GROUND_Y + 24, 760, 4);
    // Cheering background crowd silhouettes lining the velvet rope!
    for (let cx = B2_X + 1030; cx < PETRO_X - 70; cx += 56) {
      const bob = Math.abs(Math.sin(W25B.time * 7 + cx)) * 6;
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath(); ctx.arc(cx, GROUND_Y - 76 - bob, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(cx - 16, GROUND_Y - 62 - bob, 32, 58);
    }
  }

  // Playable Street Platforms (Barricades, Colonial Balconies, Rally Vans!)
  for (const pl of W25B.platforms) {
    if (pl.x + pl.w < cam - 40 || pl.x > cam + 1000) continue;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(pl.x - 2, pl.y - 2, pl.w + 4, pl.h + 4);
    if (pl.style === 'barricade') {
      ctx.fillStyle = '#b91c1c'; ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = '#facc15'; ctx.fillRect(pl.x, pl.y, pl.w, 6);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 6.5px "Press Start 2P", monospace'; ctx.textAlign = 'center';
      ctx.fillText(pl.label, pl.x + pl.w / 2, pl.y + 17);
    } else if (pl.style === 'balcony') {
      ctx.fillStyle = '#78350f'; ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = '#d97706'; ctx.fillRect(pl.x, pl.y, pl.w, 6);
      ctx.fillStyle = '#fef3c7'; ctx.font = 'bold 6.5px "Press Start 2P", monospace'; ctx.textAlign = 'center';
      ctx.fillText(pl.label, pl.x + pl.w / 2, pl.y + 17);
    } else {
      ctx.fillStyle = '#1d4ed8'; ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(pl.x, pl.y, pl.w, 6);
      ctx.fillStyle = '#fef08a'; ctx.font = 'bold 6.5px "Press Start 2P", monospace'; ctx.textAlign = 'center';
      ctx.fillText(pl.label, pl.x + pl.w / 2, pl.y + 17);
    }
  }

  // Bubbling Black Crude Oil Puddles!
  for (const o of W25B.oilPuddles) {
    if (o.x + o.w < cam - 30 || o.x > cam + 990) continue;
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, GROUND_Y + 2, o.w / 2, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(o.x + 14, GROUND_Y - 1, o.w * 0.35, 3);
    const bub = Math.sin(W25B.time * 8 + o.x) * 3;
    ctx.fillStyle = '#84cc16';
    ctx.beginPath();
    ctx.arc(o.x + o.w * 0.65, GROUND_Y - 4 - Math.abs(bub), 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pickups (Tintos, Empanadas & Golden Badges)
  for (const it of W25B.items) {
    if (it.got || it.x < cam - 30 || it.x > cam + 990) continue;
    const bob = Math.sin(W25B.time * 4.5 + it.x * 0.02) * 5;
    if (it.type === 'tinto') {
      ctx.fillStyle = '#000'; ctx.fillRect(it.x - 11, it.y - 14 + bob, 22, 26);
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(it.x - 9, it.y - 12 + bob, 18, 22);
      ctx.fillStyle = '#78350f'; ctx.fillRect(it.x - 7, it.y - 8 + bob, 14, 14);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(it.x - 7, it.y - 11 + bob, 14, 3);
    } else if (it.type === 'empanada') {
      ctx.fillStyle = '#000'; ctx.fillRect(it.x - 14, it.y - 9 + bob, 28, 18);
      ctx.fillStyle = '#f59e0b'; ctx.fillRect(it.x - 12, it.y - 7 + bob, 24, 14);
      ctx.fillStyle = '#fef08a'; ctx.fillRect(it.x - 8, it.y - 5 + bob, 16, 5);
    } else {
      ctx.fillStyle = '#000'; ctx.fillRect(it.x - 11, it.y - 11 + bob, 22, 22);
      ctx.fillStyle = '#facc15'; ctx.fillRect(it.x - 9, it.y - 9 + bob, 18, 18);
      ctx.fillStyle = '#fef9c3'; ctx.fillRect(it.x - 5, it.y - 5 + bob, 10, 10);
    }
  }

  // =========================================================================
  // FANATICADA IDÓLATRA STREET ENEMIES
  // =========================================================================
  for (const e of W25B.enemies) {
    if (!e.alive || e.x + e.w < cam - 90 || e.x > cam + 1050) continue;
    let spr = IMGS.fanatico_petro;
    let naturalFace = -1; // -1 if naturally facing left, +1 if right
    if (e.kind === 'activista') { spr = Math.floor(e.animT * 6) % 2 === 0 ? IMGS.act_walk1 : IMGS.act_walk2; naturalFace = -1; }
    else if (e.kind === 'levy') { spr = IMGS.bodeguero_levy; naturalFace = -1; }
    else if (e.kind === 'camara') { spr = IMGS.bodeguero_camara; naturalFace = -1; }
    else if (e.kind === 'capucho') { spr = IMGS.capucho_molotov; naturalFace = 1; }
    else if (e.kind === 'chairo') { spr = IMGS.chairo_clerk; naturalFace = -1; }

    if (spr && spr.height > 0) {
      const th = 104;
      const tw = spr.width * (th / spr.height);
      const bob = Math.abs(Math.sin(e.animT * 10)) * -4;
      const dx = e.x + e.w / 2 - tw / 2;
      const dy = GROUND_Y - th + 2 + bob;
      drawGroundShadow(ctx, e.x + e.w / 2, GROUND_Y + 2, 24, 6);
      ctx.save();
      if (e.hitFlash > 0) ctx.filter = 'brightness(2.2)';
      const flip = (naturalFace === -1) ? -e.facing : e.facing;
      drawFlippedSprite(ctx, spr, dx, dy, tw, th, flip);
      ctx.restore();
    }
  }

  // =========================================================================
  // BOSS #1: MINISTRO 1 (Leather BDSM Harness + Cracking Bullwhip!)
  // =========================================================================
  const B1 = W25B.boss1;
  if (B1.active && !B1.defeated) {
    const spr = (B1.state === 'whip_crack' || B1.state === 'flurry' || B1.state === 'leap')
      ? (IMGS.ministro1_whip || IMGS.ministro1_idle)
      : IMGS.ministro1_idle;
    if (spr && spr.height > 0) {
      const bh = 136;
      const bw = spr.width * (bh / spr.height);
      const bx = B1.x + B1.w / 2 - bw / 2;
      const by = B1.y + B1.h - bh + 2;
      drawGroundShadow(ctx, B1.x + B1.w / 2, GROUND_Y + 3, 36, 9);
      ctx.save();
      if (B1.hitFlash > 0 && Math.floor(W25B.time * 30) % 2 === 0) ctx.filter = 'brightness(2.5)';
      // ministro1 sprites naturally face LEFT -> flip when facing > 0
      drawFlippedSprite(ctx, spr, bx, by, bw, bh, -B1.facing);
      ctx.restore();

      // Telegraph danger arc before whip crack!
      if (B1.state === 'whip_warn') {
        const wy = B1.whipHigh ? (GROUND_Y - 76) : (GROUND_Y - 26);
        const wx0 = B1.facing > 0 ? (B1.x + B1.w) : (B1.x - 320);
        ctx.fillStyle = Math.floor(W25B.time * 18) % 2 === 0 ? 'rgba(244, 63, 94, 0.42)' : 'rgba(250, 204, 21, 0.35)';
        ctx.fillRect(wx0, wy - 10, 320, 20);
        ctx.font = 'bold 8.5px "Press Start 2P", monospace';
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(B1.whipHigh ? '▼ ¡AGÁCHATE! ▼' : '▲ ¡SALTA! ▲', wx0 + 160, wy + 4);
      }

      // LIVE CRACKING BLACK LEATHER BULLWHIP!!
      if (B1.state === 'whip_crack' && B1.whipRange > 0) {
        const handX = B1.x + (B1.facing > 0 ? B1.w - 4 : 4);
        const handY = B1.y + 52;
        const tipX = handX + B1.facing * B1.whipRange;
        const tipY = B1.whipHigh ? (GROUND_Y - 76) : (GROUND_Y - 26);
        ctx.save();
        // Outer dark leather stroke
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(handX, handY);
        ctx.quadraticCurveTo((handX + tipX) * 0.5, tipY - 28, tipX, tipY);
        ctx.stroke();
        // Glossy violet-pink sado highlight along whip!
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(handX, handY);
        ctx.quadraticCurveTo((handX + tipX) * 0.5, tipY - 28, tipX, tipY);
        ctx.stroke();
        // Bright yellow crack star at whip tip!
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(tipX, tipY, 12 + Math.sin(W25B.time * 40) * 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      drawBossBanner(ctx, B1, by);
    }
  }

  // =========================================================================
  // BOSS #2: MINISTRO 2 — RICARDO ROA (Black Suit, Red Tie, Ecopetrol Barrels!)
  // =========================================================================
  const B2 = W25B.boss2;
  if (B2.active && !B2.defeated) {
    const spr = (B2.state === 'roll_throw' || B2.state === 'lob_barrels' || B2.state === 'rush')
      ? (IMGS.ministro2_roa_throw || IMGS.ministro2_roa)
      : IMGS.ministro2_roa;
    if (spr && spr.height > 0) {
      const bh = 136;
      const bw = spr.width * (bh / spr.height);
      const bx = B2.x + B2.w / 2 - bw / 2;
      const by = B2.y + B2.h - bh + 2;
      drawGroundShadow(ctx, B2.x + B2.w / 2, GROUND_Y + 3, 36, 9);
      ctx.save();
      if (B2.hitFlash > 0 && Math.floor(W25B.time * 30) % 2 === 0) ctx.filter = 'brightness(2.5)';
      drawFlippedSprite(ctx, spr, bx, by, bw, bh, -B2.facing);
      ctx.restore();
      drawBossBanner(ctx, B2, by);
    }
  }

  // =========================================================================
  // FINAL GOAL: EL LÍDER INTERGALÁCTICO PETRO AT THE END OF THE STREET!!
  // =========================================================================
  if (PETRO_X > cam - 200) {
    // Rotating cosmic galactic halo behind Petro!
    ctx.save();
    ctx.translate(PETRO_X + 46, GROUND_Y - 82);
    for (let r = 0; r < 10; r++) {
      const ang = W25B.time * 1.4 + (r * Math.PI) / 5;
      ctx.fillStyle = r % 2 === 0 ? 'rgba(74, 222, 128, 0.28)' : 'rgba(56, 189, 248, 0.24)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang - 0.14) * 165, Math.sin(ang - 0.14) * 165);
      ctx.lineTo(Math.cos(ang + 0.14) * 165, Math.sin(ang + 0.14) * 165);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Floating Mini-Mars orb hovering above Petro!
    const marsY = GROUND_Y - 194 + Math.sin(W25B.time * 3.5) * 6;
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(PETRO_X + 46, marsY, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.arc(PETRO_X + 41, marsY - 4, 14, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 7px "Press Start 2P", monospace';
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.fillText('MARTE 🧬', PETRO_X + 46, marsY - 28);

    const pSpr = Math.floor(W25B.time * 5) % 2 === 0 ? IMGS.petro_speech_1 : IMGS.petro_speech_2;
    if (pSpr && pSpr.height > 0) {
      const ph = 152;
      const pw = Math.round(pSpr.width * (ph / pSpr.height));
      drawGroundShadow(ctx, PETRO_X + pw * 0.4, GROUND_Y + 3, 42, 10);
      ctx.drawImage(pSpr, PETRO_X - 12, GROUND_Y - ph + 4, pw, ph);
    }

    // Touch Prompt OR Contagion Finale Speech Bubble!
    ctx.save();
    ctx.font = 'bold 8.5px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    const msg = W25B.phase === 'TOUCH_CLIMAX' ? L.w25P2PetroTouchLine : L.w25P2TouchPrompt;
    const tw = Math.min(460, ctx.measureText(msg).width + 24);
    ctx.fillStyle = W25B.phase === 'TOUCH_CLIMAX' ? '#14532d' : 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(PETRO_X + 44 - tw / 2, GROUND_Y - 252, tw, 28);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 3;
    ctx.strokeRect(PETRO_X + 44 - tw / 2, GROUND_Y - 252, tw, 28);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(msg, PETRO_X + 44, GROUND_Y - 234);
    ctx.restore();
  }

  // =========================================================================
  // PLAYER: BRAYAN IN CASUAL RALLY STREETWEAR + YELLOW SUN CAP!
  // =========================================================================
  const P = W25B.player;
  if (P.invuln <= 0 || Math.floor(W25B.time * 18) % 2 === 0) {
    let bSpr = IMGS.brayan_rally_idle;
    let bh = 104;
    if (W25B.phase === 'TOUCH_CLIMAX') {
      bSpr = IMGS.brayan_rally_white || IMGS.brayan_rally_idle;
      bh = 112;
    } else if (P.attackTimer > 0) {
      bSpr = IMGS.brayan_rally_attack || IMGS.brayan_rally_blue || IMGS.brayan_rally_idle;
      bh = 106;
    } else if (!P.onGround) {
      bSpr = IMGS.brayan_rally_walk2 || IMGS.brayan_rally_idle;
    } else if (P.crouching) {
      bSpr = IMGS.brayan_rally_idle;
      bh = 72;
    } else if (P.vx !== 0) {
      bSpr = P.walkFrame === 0 ? (IMGS.brayan_rally_walk1 || IMGS.brayan_rally_idle) : (IMGS.brayan_rally_walk2 || IMGS.brayan_rally_idle);
    }

    if (bSpr && bSpr.height > 0) {
      const bw = bSpr.width * (bh / bSpr.height);
      const bx = P.x + P.w / 2 - bw / 2;
      const by = P.y + P.h - bh + 2;
      if (P.onGround) drawGroundShadow(ctx, P.x + P.w / 2, P.y + P.h + 2, 24, 6);

      // Glowing green cosmic "Virus de la Vida" aura during Touch Climax!
      if (W25B.phase === 'TOUCH_CLIMAX') {
        ctx.save();
        ctx.fillStyle = 'rgba(74, 222, 128, 0.36)';
        ctx.beginPath(); ctx.arc(P.x + P.w / 2, P.y + P.h / 2, 56 + Math.sin(W25B.time * 16) * 8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      drawFlippedSprite(ctx, bSpr, bx, by, bw, bh, P.facing);

      if (P.attackTimer > 0.08) {
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        const cx = P.x + (P.facing > 0 ? P.w + 26 : -26);
        ctx.arc(cx, P.y + 42, 26, P.facing > 0 ? -0.9 : 2.2, P.facing > 0 ? 0.9 : 4.0);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Rolling & Arcing SKINNY-IGUANA ECOPETROL OIL BARRELS!!
  for (const br of W25B.barrels) {
    ctx.save();
    ctx.translate(br.x, br.y);
    ctx.rotate(br.rot);
    if (IMGS.barrel_ecopetrol && IMGS.barrel_ecopetrol.height > 0) {
      ctx.drawImage(IMGS.barrel_ecopetrol, -26, -28, 52, 56);
    } else {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(-20, -24, 40, 48);
      ctx.fillStyle = '#eab308'; ctx.fillRect(-18, -14, 36, 26);
      ctx.fillStyle = '#84cc16'; ctx.fillRect(-10, -8, 20, 12);
    }
    ctx.restore();
  }

  // Brayan's Thrown Projectiles
  for (const s of W25B.playerShots) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.fillStyle = '#0f172a'; ctx.fillRect(-15, -11, 30, 22);
    ctx.fillStyle = '#facc15'; ctx.fillRect(-13, -9, 26, 18);
    ctx.fillStyle = '#dc2626'; ctx.fillRect(-9, -4, 18, 8);
    ctx.restore();
  }

  // Enemy Projectiles (Whip Shockwaves, Slogans, Camera Flashes, Corrupt $$$ Bills!)
  for (const es of W25B.enemyShots) {
    ctx.save();
    ctx.font = 'bold 8.5px "Press Start 2P", monospace';
    const tw = Math.max(66, ctx.measureText(es.text).width + 16);
    const bgCol = es.kind === 'whip_wave' ? '#ec4899' : (es.kind === 'bills' ? '#16a34a' : (es.kind === 'flash' ? '#38bdf8' : '#dc2626'));
    ctx.fillStyle = '#0f172a'; ctx.fillRect(es.x - tw / 2 - 2, es.y - 15, tw + 4, 30);
    ctx.fillStyle = bgCol; ctx.fillRect(es.x - tw / 2, es.y - 13, tw, 26);
    ctx.fillStyle = '#fef08a'; ctx.textAlign = 'center';
    ctx.fillText(es.text, es.x, es.y + 4);
    ctx.restore();
  }

  // Particles & Floating Texts
  for (const pt of W25B.particles) {
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.font = 'bold 10px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  for (const ft of W25B.floatTexts) {
    ctx.fillStyle = '#000'; ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
    ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
  }

  ctx.restore(); // end world space

  // =========================================================================
  // 3. BOSS WARNING / MILESTONE BANNERS
  // =========================================================================
  if (W25B.phase === 'BOSS1_INTRO' || W25B.phase === 'BOSS2_INTRO') {
    const blink = Math.floor(W25B.time * 8) % 2 === 0;
    const isB1 = (W25B.phase === 'BOSS1_INTRO');
    ctx.fillStyle = blink ? (isB1 ? 'rgba(157, 23, 77, 0.94)' : 'rgba(6, 95, 70, 0.94)') : 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(72, 224, 816, 52);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
    ctx.strokeRect(72, 224, 816, 52);
    ctx.font = 'bold 12px "Press Start 2P", monospace';
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.fillText(isB1 ? L.w25P2Boss1Warn : L.w25P2Boss2Warn, 480, 256);
  } else if (W25B.bannerTimer > 0 && W25B.bannerText) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, W25B.bannerTimer * 1.4);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(70, 82, 820, 40);
    ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 3;
    ctx.strokeRect(70, 82, 820, 40);
    ctx.font = 'bold 10px "Press Start 2P", monospace';
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.fillText(W25B.bannerText, 480, 108);
    ctx.restore();
  }

  // =========================================================================
  // 4. TOP 16-BIT SNES HUD BAR (WITH LIVE BOSS 1 / BOSS 2 HP BAR!)
  // =========================================================================
  ctx.fillStyle = 'rgba(10, 8, 24, 0.94)'; ctx.fillRect(0, 0, 960, 56);
  ctx.fillStyle = '#facc15'; ctx.fillRect(0, 54, 960, 3);

  ctx.font = '12px "Press Start 2P", monospace';
  ctx.textAlign = 'left'; ctx.fillStyle = '#facc15';
  ctx.fillText('BRAYAN', 16, 23);
  let hearts = '';
  for (let i = 0; i < P.maxHp; i++) hearts += (i < P.hp ? '♥ ' : '♡ ');
  ctx.fillStyle = '#ef4444'; ctx.fillText(hearts, 16, 45);

  const modeBadge = STATE.mode === 'heavy' ? L.modeBadgeHeavy : L.modeBadgeLight;
  const activeBoss = (W25B.phase === 'BOSS1_INTRO' || W25B.phase === 'BOSS1_FIGHT') ? B1
    : ((W25B.phase === 'BOSS2_INTRO' || W25B.phase === 'BOSS2_FIGHT') ? B2 : null);

  ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.font = '9px "Press Start 2P", monospace';
  const hudTitle = activeBoss === B1 ? L.w25P2HudBoss1
    : (activeBoss === B2 ? L.w25P2HudBoss2 : L.w25P2Hud);
  ctx.fillText(`${hudTitle} [${modeBadge}]`, 470, 21);

  if (activeBoss) {
    const frac = Math.max(0, Math.min(1, activeBoss.hp / activeBoss.maxHp));
    ctx.fillStyle = '#1e293b'; ctx.fillRect(300, 31, 340, 14);
    ctx.fillStyle = activeBoss === B1 ? '#ec4899' : '#22c55e';
    ctx.fillRect(302, 33, Math.floor(336 * frac), 10);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.strokeRect(300, 31, 340, 14);
  } else {
    const prog = Math.max(0, Math.min(1, P.x / PETRO_X));
    ctx.fillStyle = '#1e293b'; ctx.fillRect(300, 31, 340, 12);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(302, 33, Math.floor(336 * prog), 8);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.strokeRect(300, 31, 340, 12);
  }

  ctx.textAlign = 'right'; ctx.fillStyle = '#38bdf8';
  ctx.font = '10px "Press Start 2P", monospace';
  ctx.fillText(`${L.statScore} ${String(W25B.score).padStart(6, '0')}`, 944, 21);
  ctx.fillStyle = '#fef08a';
  ctx.font = '9px "Press Start 2P", monospace';
  ctx.fillText(activeBoss ? `HP:${activeBoss.hp}/${activeBoss.maxHp}` : `KO:${W25B.mobKo} • JEFES:${W25B.bossesCleared}/2`, 944, 43);

  if (W25B.fadeIn > 0) {
    ctx.fillStyle = `rgba(12, 8, 32, ${W25B.fadeIn})`;
    ctx.fillRect(0, 0, 960, 540);
  }
  ctx.restore();
}

function drawBossBanner(ctx, B, by) {
  if (B.state === 'vulnerable') {
    ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 8px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    ctx.fillText('▼ ¡ATACA AHORA! ▼', B.x + B.w / 2, by - 10);
  }
  if (B.shoutT > 0 && B.shoutText) {
    ctx.save();
    ctx.font = 'bold 8.5px "Press Start 2P", monospace';
    const tw = Math.max(130, ctx.measureText(B.shoutText).width + 20);
    const sx = B.x + B.w / 2;
    ctx.fillStyle = '#fef08a'; ctx.fillRect(sx - tw / 2, by - 38, tw, 24);
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3; ctx.strokeRect(sx - tw / 2, by - 38, tw, 24);
    ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center';
    ctx.fillText(B.shoutText, sx, by - 22);
    ctx.restore();
  }
}
