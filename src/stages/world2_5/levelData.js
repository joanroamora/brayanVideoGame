/**
 * Level Blueprint for World 2-5 (Part 1) — La Gran Manifestación en la Plaza de Bolívar!
 *
 * High-Speed Arcade Rhythm/Reaction System with FULL 2-Difficulty Scaling:
 *   - LIGHT MODE (Difícil — 5 ♥, 18 rounds): Fast singles -> rapid 2-flag & 3-flag bursts -> dual simultaneous flags!
 *   - HEAVY MODE (Muy Difícil — 3 ♥, 24 rounds): Relentless rapid-fire 3-4 flag bursts, tight dual simultaneous flags
 *     in BOTH of Zuleta's hands, and stage feints ("¡CAMBIO DE SEÑAL!")!
 */

export const WORLD_2_5_FLAGS = {
  red: {
    id: 'red',
    hex: '#ef4444',
    darkHex: '#991b1b',
    glowHex: 'rgba(239, 68, 68, 0.34)',
    keyHint: '1 / Q',
    icon: '🚩'
  },
  green: {
    id: 'green',
    hex: '#22c55e',
    darkHex: '#166534',
    glowHex: 'rgba(34, 197, 94, 0.34)',
    keyHint: '2 / W',
    icon: '💃'
  },
  blue: {
    id: 'blue',
    hex: '#3b82f6',
    darkHex: '#1e40af',
    glowHex: 'rgba(59, 130, 246, 0.34)',
    keyHint: '3 / E',
    icon: '📢'
  },
  white: {
    id: 'white',
    hex: '#f8fafc',
    darkHex: '#64748b',
    glowHex: 'rgba(248, 250, 252, 0.36)',
    keyHint: '4 / R',
    icon: '✨'
  }
};

const COLORS = ['red', 'green', 'blue', 'white'];

function pickDistinct(count, avoidFirst = null) {
  const pool = [...COLORS];
  const out = [];
  for (let i = 0; i < count; i++) {
    let candidates = pool.filter((c) => !(i === 0 && c === avoidFirst));
    if (candidates.length === 0) candidates = [...COLORS];
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    out.push(picked);
    if (count <= 2) {
      // For dual simultaneous flags, MUST be 2 distinct colors!
      const idx = pool.indexOf(picked);
      if (idx >= 0) pool.splice(idx, 1);
    }
  }
  return out;
}

function pickBurst(len, avoidFirst = null) {
  const out = [];
  for (let i = 0; i < len; i++) {
    const prev = i === 0 ? avoidFirst : out[i - 1];
    let c = COLORS[Math.floor(Math.random() * COLORS.length)];
    if (c === prev && Math.random() < 0.85) {
      c = COLORS[(COLORS.indexOf(c) + 1 + Math.floor(Math.random() * 3)) % COLORS.length];
    }
    out.push(c);
  }
  return out;
}

/**
 * Generates an escalating high-speed sequence of rounds tailored to Light vs Heavy difficulty!
 * Each round object:
 *   {
 *     type: 'single' | 'burst' | 'dual',
 *     flags: string[],          // 1 flag for single, 2-4 sequential flags for burst, 2 simultaneous flags for dual
 *     timePerStep: number,      // tight reaction window in seconds
 *     gapAfter: number,         // snappy beat gap before next round
 *     feintFrom?: string|null   // Heavy mode trap: flashes feintFrom briefly then flips to flags[0]!
 *   }
 */
export function createWorld2_5Rounds(hard) {
  const rounds = [];

  if (!hard) {
    // =========================================================================
    // MODO LIGERO (Difícil — 5 ♥, 18 rondas rápidas y variadas)
    // =========================================================================
    // 1..4: Quick single warmup covering all 4 actions briskly!
    rounds.push({ type: 'single', flags: ['red'], timePerStep: 1.95, gapAfter: 0.28 });
    rounds.push({ type: 'single', flags: ['green'], timePerStep: 1.85, gapAfter: 0.26 });
    rounds.push({ type: 'single', flags: ['blue'], timePerStep: 1.75, gapAfter: 0.26 });
    rounds.push({ type: 'single', flags: ['white'], timePerStep: 1.65, gapAfter: 0.24 });

    // 5..10: Rapid 2-flag bursts & first simultaneous dual-flag cue!
    let last = 'white';
    for (let i = 0; i < 6; i++) {
      if (i === 2 || i === 5) {
        const pair = pickDistinct(2, last);
        rounds.push({ type: 'dual', flags: pair, timePerStep: 1.90 - i * 0.05, gapAfter: 0.26 });
        last = pair[1];
      } else {
        const seq = pickBurst(2, last);
        rounds.push({ type: 'burst', flags: seq, timePerStep: 1.48 - i * 0.04, gapAfter: 0.24 });
        last = seq[seq.length - 1];
      }
    }

    // 11..18: Climax — Fast 3-flag bursts + Simultaneous Dual-Flag combos!
    for (let i = 0; i < 8; i++) {
      if (i % 3 === 1) {
        const pair = pickDistinct(2, last);
        rounds.push({ type: 'dual', flags: pair, timePerStep: Math.max(1.38, 1.65 - i * 0.04), gapAfter: 0.22 });
        last = pair[1];
      } else {
        const seq = pickBurst(i >= 4 ? 3 : 2, last);
        rounds.push({ type: 'burst', flags: seq, timePerStep: Math.max(1.06, 1.32 - i * 0.035), gapAfter: 0.20 });
        last = seq[seq.length - 1];
      }
    }
  } else {
    // =========================================================================
    // MODO PESADO (Muy Difícil — 3 ♥, 24 rondas frenéticas, dobles y amagues!)
    // =========================================================================
    // 1..3: Fast opener — zero mercy!
    rounds.push({ type: 'single', flags: ['red'], timePerStep: 1.42, gapAfter: 0.20 });
    rounds.push({ type: 'single', flags: ['green'], timePerStep: 1.32, gapAfter: 0.18 });
    rounds.push({ type: 'dual', flags: ['blue', 'white'], timePerStep: 1.55, gapAfter: 0.20 });

    let last = 'white';
    // 4..13: Rapid 2-3 flag bursts, frequent dual simultaneous flags & first feints!
    for (let i = 0; i < 10; i++) {
      if (i % 3 === 0) {
        const pair = pickDistinct(2, last);
        rounds.push({ type: 'dual', flags: pair, timePerStep: Math.max(1.22, 1.48 - i * 0.03), gapAfter: 0.18 });
        last = pair[1];
      } else if (i === 4 || i === 8) {
        const target = pickDistinct(1, last)[0];
        const feint = pickDistinct(1, target)[0];
        rounds.push({ type: 'single', flags: [target], feintFrom: feint, timePerStep: 1.12, gapAfter: 0.18 });
        last = target;
      } else {
        const seq = pickBurst(i >= 5 ? 3 : 2, last);
        rounds.push({ type: 'burst', flags: seq, timePerStep: Math.max(0.92, 1.15 - i * 0.025), gapAfter: 0.16 });
        last = seq[seq.length - 1];
      }
    }

    // 14..24: BRUTAL CLIMAX — 3-4 flag rapid-fire bursts, ultra-fast duals & feints!
    for (let i = 0; i < 11; i++) {
      if (i % 3 === 0) {
        const pair = pickDistinct(2, last);
        rounds.push({ type: 'dual', flags: pair, timePerStep: Math.max(1.08, 1.26 - i * 0.02), gapAfter: 0.16 });
        last = pair[1];
      } else if (i === 5 || i === 9) {
        const target = pickDistinct(1, last)[0];
        const feint = pickDistinct(1, target)[0];
        rounds.push({ type: 'single', flags: [target], feintFrom: feint, timePerStep: 0.96, gapAfter: 0.15 });
        last = target;
      } else {
        const seq = pickBurst(i >= 6 ? 4 : 3, last);
        rounds.push({ type: 'burst', flags: seq, timePerStep: Math.max(0.78, 0.94 - i * 0.018), gapAfter: 0.15 });
        last = seq[seq.length - 1];
      }
    }
  }

  return rounds;
}
