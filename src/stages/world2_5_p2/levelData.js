/**
 * World 2-5 (Part 2): Centro de Bogotá — ¡Abrete Paso hasta el Líder Intergaláctico!
 *
 * 5-Zone Gauntlet (5760px total):
 *  - Zone 1 (0..2100): La Fanaticada Idólatra (Fanatics, Activists, Bodegueros, Capuchos, barricades)
 *  - Zone 2 (2100..3060): Locked Boss Arena #1 — MINISTRO 1 (Leather BDSM Harness + Cracking Bullwhip)
 *  - Zone 3 (3060..4040): Avenida del Petróleo (Elite Fanatics + Oil Puddles + Preview Rolling Barrels)
 *  - Zone 4 (4040..5000): Locked Boss Arena #2 — MINISTRO 2: RICARDO ROA (Black Suit & Red Tie, hurling
 *                         Ecopetrol Oil Barrels stamped with the skinny rickety iguana!)
 *  - Zone 5 (5000..5760): Final Corridor — Walk up and TOUCH El Líder Intergaláctico Petro to catch
 *                         the cosmic "Virus de la Vida" bound for Mars!
 */
export const WORLD_2_5_P2_CONFIG = {
  groundY: 454,
  boss1ArenaX: 2100,
  boss2ArenaX: 4040,
  arenaW: 960,
  petroX: 5540,
  levelLen: 5760,
  bgKey: 'bg_centro_bogota'
};

export function createWorld2_5P2Entities(hard) {
  const G = WORLD_2_5_P2_CONFIG.groundY;

  const platforms = [
    // Zone 1: Rally barricades, colonial shop awnings, parked sound-vans!
    { x: 320, y: G - 78, w: 132, h: 24, style: 'barricade', label: 'VALLA' },
    { x: 560, y: G - 134, w: 164, h: 24, style: 'balcony', label: 'BALCÓN' },
    { x: 840, y: G - 86, w: 146, h: 24, style: 'van', label: 'TARIMA' },
    { x: 1120, y: G - 136, w: 150, h: 24, style: 'balcony', label: 'CENTRO' },
    { x: 1420, y: G - 82, w: 140, h: 24, style: 'barricade', label: 'MARCHA' },
    { x: 1680, y: G - 134, w: 164, h: 24, style: 'van', label: 'SONIDO' },
    // Zone 2 Boss 1 Arena: Two elevated jump perches for dodging Ministro 1's low whips & beast lunges!
    { x: 2220, y: G - 108, w: 120, h: 22, style: 'balcony', label: 'REFUGIO' },
    { x: 2800, y: G - 108, w: 120, h: 22, style: 'balcony', label: 'REFUGIO' },
    // Zone 3: Avenida del Petróleo — high-difficulty barricade & barrel jumps!
    { x: 3240, y: G - 84, w: 136, h: 24, style: 'barricade', label: 'ECOPETROL' },
    { x: 3500, y: G - 136, w: 150, h: 24, style: 'van', label: 'TANQUE' },
    { x: 3760, y: G - 86, w: 140, h: 24, style: 'barricade', label: 'DESFALCO' },
    // Zone 4 Boss 2 Arena: Two side platforms to leap over Ricardo Roa's rolling oil barrels!
    { x: 4160, y: G - 112, w: 124, h: 22, style: 'balcony', label: 'ACCIÓN' },
    { x: 4760, y: G - 112, w: 124, h: 22, style: 'balcony', label: 'ACCIÓN' }
  ];

  // Relentless idolatrous fanatic mob across Zones 1 & 3!
  const mkMob = (x, kind, span, speed) => ({
    x,
    y: G - 98,
    w: 44,
    h: 98,
    kind, // 'fanatico' | 'activista' | 'levy' | 'camara' | 'capucho' | 'chairo'
    minX: x - span,
    maxX: x + span,
    vx: -(speed * (hard ? 1.28 : 1.0)),
    facing: -1,
    hp: (kind === 'levy' || kind === 'chairo') ? (hard ? 3 : 2) : (hard ? 2 : 1),
    maxHp: (kind === 'levy' || kind === 'chairo') ? (hard ? 3 : 2) : (hard ? 2 : 1),
    alive: true,
    hitFlash: 0,
    animT: Math.random() * 4,
    cd: (hard ? 1.35 : 2.1) + Math.random() * 0.9
  });

  const enemies = [
    // Zone 1 — Fanaticada Idólatra
    mkMob(460, 'fanatico', 130, 118),
    mkMob(680, 'activista', 140, 105),
    mkMob(910, 'fanatico', 150, 132),
    mkMob(1070, 'camara', 120, 96),
    mkMob(1260, 'levy', 145, 112),
    mkMob(1460, 'fanatico', 150, 138),
    mkMob(1620, 'capucho', 130, 98),
    mkMob(1810, 'chairo', 150, 122),
    mkMob(1940, 'fanatico', 120, 146),
    // Zone 3 — Avenida del Petróleo (tight intense gauntlet!)
    mkMob(3290, 'fanatico', 130, 148),
    mkMob(3440, 'levy', 140, 125),
    mkMob(3610, 'capucho', 120, 108),
    mkMob(3750, 'chairo', 140, 136),
    mkMob(3910, 'fanatico', 120, 156)
  ];

  if (hard) {
    enemies.push(
      mkMob(790, 'fanatico', 140, 154),
      mkMob(1360, 'activista', 140, 136),
      mkMob(1740, 'fanatico', 130, 162),
      mkMob(3540, 'fanatico', 140, 168),
      mkMob(3830, 'camara', 120, 126)
    );
  }

  // Healing Tinto/Empanada pickups & Score Badges along the route (including right before BOTH bosses!)
  const items = [
    { x: 635, y: G - 178, type: 'badge', got: false },
    { x: 1185, y: G - 180, type: 'empanada', got: false },
    { x: 1755, y: G - 178, type: 'badge', got: false },
    { x: 2015, y: G - 54, type: 'tinto', got: false }, // Heal right before Boss 1!
    { x: 3155, y: G - 54, type: 'tinto', got: false }, // Post-Boss 1 celebration heal!
    { x: 3570, y: G - 180, type: 'badge', got: false },
    { x: 3960, y: G - 54, type: 'tinto', got: false }, // Heal right before Boss 2 (Ricardo Roa)!
    { x: 5110, y: G - 54, type: 'empanada', got: false }
  ];

  // Static oil puddles in Zone 3 (Avenida del Petróleo)
  const oilPuddles = [
    { x: 3340, y: G - 12, w: 96, h: 14, permanent: true, life: 999 },
    { x: 3670, y: G - 12, w: 110, h: 14, permanent: true, life: 999 }
  ];

  return { platforms, enemies, items, oilPuddles };
}
