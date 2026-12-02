// Fairness check for Marble Drift's track generator.
// Usage: node tools/fairness-check.js [tracks=20] [zMax=1820] [showFails=3] [human|perfect]
// Needs Playwright. 'human' mode only lets the player change steering/jump every 0.1s,
// steers slower than the game allows and adds a hitbox margin, so a pass means the
// track is comfortably beatable, not just frame-perfect beatable.
// Reachability check: can a perfect player survive the generated track?
// Mirrors the game's physics (constant speed, jump arc, wall/hole/landing rules)
// with conservative steering (6 tiles/s vs the game's 7.5) and no coyote time.
const { chromium } = require('playwright');
const TRACKS = +(process.argv[2] || 20), ZMAX = +(process.argv[3] || 1820), HUMAN = process.argv[5] != 'perfect';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html')); await p.waitForTimeout(200);
  const res = await p.evaluate(([TRACKS, ZMAX, HUMAN]) => {
    const out = [];
    for (let tr = 0; tr < TRACKS; tr++) {
      newGame();
      const dt = 1 / 60, vz = SPEED * dt, XS = 10; // x grid 0.1 tile
      const tH = (x, z) => tileH(x, z);
      // state: key "xi|mode|y0|steps"; mode g=ground(y=h), a=air(y0, v0, steps)
      const DEC = HUMAN ? 6 : 1;            // frames between decisions (0.1s = 1 tile)
      const MARGIN = HUMAN ? 0.12 : 0;       // extra hitbox slack (tiles)
      let states = new Map([[`35|g|0|0`, { xi: 35, g: true, y: 0, dx: 0 }]]);
      let z = 3, step = 0, failZ = null;
      while (z < ZMAX) {
        const next = new Map();
        const nz = z + vz;
        const decide = step % DEC == 0;
        for (const s of states.values()) {
          for (const dx of decide ? [-1, 0, 1] : [s.dx]) {
            // human: 5 tiles/s steering (move 1 grid cell on 5 of every 6 frames)
            const mv = HUMAN && step % 6 == 5 ? 0 : dx;
            const xi = s.xi + mv; if (xi < 0 || xi > 70) continue;
            const x = xi / XS;
            const canJump = s.g && decide;
            const opts = s.g ? (canJump ? [{ air: false }, { air: true, y0: s.y, v0: JUMP_V, n: 0 }] : [{ air: false }]) : [{ air: true, y0: s.y0, v0: s.v0, n: s.n }];
            for (const o of opts) {
              // current y (before gravity this step)
              let y = o.air ? o.y0 + o.v0 * o.n * dt - 0.5 * GRAV * (o.n * dt) ** 2 : s.y;
              // walls
              let dead = false;
              for (const [px, pz] of [[x, nz + R * 0.7 + MARGIN], [x - R * 0.5 - MARGIN, nz], [x + R * 0.5 + MARGIN, nz]]) {
                const h = tH(px, pz); if (h !== null && h > y + 0.3) dead = true;
              }
              if (dead) continue;
              if (y < -0.04) { const h = tH(x, nz + R * 0.7); if (h !== null && h > y + 0.02) continue; }
              // human: must have real ground around the centre, not just under it
              const gh0 = tH(x, nz), ghL = tH(x - MARGIN, nz), ghR = tH(x + MARGIN, nz);
              const gh = (gh0 !== null && ghL === gh0 && ghR === gh0) ? gh0 : (gh0 === null ? null : (MARGIN ? null : gh0));
              let ns;
              if (!o.air) {
                // rolling on ground
                if (gh !== null && gh <= y + 0.0001 && gh >= y - 0.0001) ns = { xi, g: true, y: gh, dx };
                else if (gh !== null && gh > y) continue; // shouldn't happen (wall)
                else ns = { xi, g: false, y0: y, v0: 0, n: 1, dx }; // walked off an edge: start falling
              } else {
                const n1 = o.n + 1, t1 = n1 * dt;
                const y1 = o.y0 + o.v0 * t1 - 0.5 * GRAV * t1 * t1;
                const vy1 = o.v0 - GRAV * t1;
                if (gh !== null && y1 <= gh && y >= gh - 0.02 && vy1 <= 0) ns = { xi, g: true, y: gh, dx };
                else { if (y1 < -1.2) continue; ns = { xi, g: false, y0: o.y0, v0: o.v0, n: n1, dx }; }
              }
              const key = (ns.g ? `${xi}|g|${ns.y}` : `${xi}|a|${ns.y0}|${ns.v0}|${ns.n}`) + (DEC > 1 ? '|' + dx : '');
              if (!next.has(key)) next.set(key, ns);
            }
          }
        }
        states = next; z = nz; step++;
        if (!states.size) { failZ = z; break; }
      }
      const r = failZ ? rows.get(Math.floor(failZ)) : null;
      out.push({ failZ: failZ && +failZ.toFixed(1), level: failZ ? Math.floor((failZ - 3) / ZLEN) + 1 : null,
        ctx: failZ ? (() => { const L = []; for (let k = Math.floor(failZ) - 12; k <= Math.floor(failZ) + 2; k++) { const rr = row(k); L.push(String(k).padStart(5) + ' ' + rr.t.map(v => v === null ? '.' : v ? '#' : '_').join('')); } return L.join('\n'); })() : '' });
    }
    return out;
  }, [TRACKS, ZMAX, HUMAN]);
  const fails = res.filter(r => r.failZ);
  console.log(`${TRACKS - fails.length}/${TRACKS} tracks fully passable to z=${ZMAX} (level ${Math.floor((ZMAX - 3) / 260) + 1})`);
  console.log('fail levels:', fails.map(f => f.level).join(','));
  for (const f of fails.slice(0, +(process.argv[4] || 3))) console.log(`\nimpossible at z=${f.failZ} (level ${f.level}); rows (far edge at bottom, _ floor # pillar . hole):\n${f.ctx}`);
  await b.close();
})();
