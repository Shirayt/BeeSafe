(() => {
  'use strict';

  const { $, esc, readProgress, showXp, setUpModeButtons, shuffle } = Utils;
  const { tone, melody } = Sound;
  const { materials, color: col, material: mat, roundedBox: rbox, mesh, makeBee } = Models3D;
  const { SPHERE: SPH, CYLINDER: CYL, CONE } = Models3D;
  const {
    worlds: WORLDS,
    warningSigns,
    impersonationSign,
    boss: BOSS_TEXT,
    otherUnits: OTHER,
  } = Content.stage2;
  /* יחידה בתבנית (units.js): כל העולמות משתמשים בהודעות מ־s2 שלה, וכל עולם בוחר מתוכן.
     realFrom בתבנית הוא realSender כאן */
  const UNIT_MESSAGES = window.UNIT?.s2.messages
    .slice(0, SQU.LIMITS.messages[1])
    .map(({ realFrom, ...message }) => ({ ...message, realSender: realFrom }));
  const messagesOf = (world) => UNIT_MESSAGES ?? WORLDS[world].messages;
  /* הפתיחה של העיר מסבירה על מתחזות, ולכן ביחידה בלי חשבון מתחזה יש לה פתיחה אחרת */
  const introOf = (world) =>
    UNIT_MESSAGES && LV[world].theme === 'city' && !UNIT_MESSAGES.some((message) => message.realSender)
      ? OTHER.cityIntro
      : WORLDS[world].intro;
  if (window.UNIT?.s2.lesson) $('#end .key').textContent = UNIT.s2.lesson;
  /* ===== הגדרות סימולציה (בפיקסלים, כמו קודם) ===== */
  const T = 16,
    COLS = 212,
    H = 216;
  const CFG = { easy: { hearts: 3, glide: 0.85, stop: 1 }, hard: { hearts: 2, glide: 1.5, stop: 0 } };
  let mode = 'easy',
    state = 'brief',
    xp = 0;
  const sfx = {
    jump: () => {
      tone(420, 0.1, 'triangle');
      setTimeout(() => tone(640, 0.1, 'triangle'), 50);
    },
    coin: () => {
      tone(1046, 0.08, 'triangle');
      setTimeout(() => tone(1568, 0.12, 'triangle'), 60);
    },
    hurt: () => tone(180, 0.3, 'sawtooth', 0.08),
    good: () => melody([523, 659, 784], 70, (f) => tone(f, 0.12, 'triangle')),
    bad: () => melody([330, 262, 196], 90, (f) => tone(f, 0.14, 'sawtooth', 0.06)),
    flag: () => melody([440, 554, 659, 880], 80, (f) => tone(f, 0.12, 'triangle')),
  };
  function setXp(d) {
    xp = Math.max(0, xp + d);
    showXp(xp);
  }
  /* ===== Three.js: במה ===== */
  const host = $('#host');
  let hemiL,
    beeLight,
    stars,
    R,
    scene,
    camera,
    sunL,
    mapScene,
    mapCam,
    ok3d = !!window.THREE;
  const SPH_L = new THREE.SphereGeometry(1, 12, 8); /* כדור פשוט יותר, לעצמים קטנים */
  function initGL() {
    R = new THREE.WebGLRenderer({ antialias: true });
    R.setPixelRatio(Math.min(2, devicePixelRatio));
    R.outputEncoding = THREE.sRGBEncoding;
    R.toneMapping = THREE.ACESFilmicToneMapping;
    R.toneMappingExposure = 1.05;
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFSoftShadowMap;
    host.append(R.domElement);
    scene = new THREE.Scene();
    const g = document.createElement('canvas');
    g.width = 2;
    g.height = 256;
    const gx = g.getContext('2d'),
      gr = gx.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#6FB2FF');
    gr.addColorStop(0.6, '#BFE0FF');
    gr.addColorStop(1, '#FFE9F3');
    gx.fillStyle = gr;
    gx.fillRect(0, 0, 2, 256);
    const bgT = new THREE.CanvasTexture(g);
    bgT.encoding = THREE.sRGBEncoding;
    scene.background = bgT;
    scene.fog = new THREE.Fog(col('#D8ECFF'), 30, 80);
    camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 200);
    hemiL = new THREE.HemisphereLight(col('#FFFBEA'), col('#7FD3B0'), 0.75);
    scene.add(hemiL);
    sunL = new THREE.DirectionalLight(col('#FFFFFF'), 1.05);
    sunL.castShadow = true;
    sunL.shadow.mapSize.set(1024, 1024);
    Object.assign(sunL.shadow.camera, { left: -18, right: 18, top: 12, bottom: -12, near: 1, far: 60 });
    sunL.shadow.bias = -0.0015;
    sunL.shadow.radius = 4;
    scene.add(sunL, sunL.target);
    buildMap();
    initLens();
    resize();
    new ResizeObserver(resize).observe(host);
  }
  function resize() {
    if (!R) return;
    const w = host.clientWidth,
      h = host.clientHeight;
    R.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 58 : 46;
    camera.updateProjectionMatrix();
    if (mapCam) {
      mapCam.aspect = w / h;
      mapCam.updateProjectionMatrix();
    }
  }
  /* ===== מודלים ===== */
  function makeCarrier(kind) {
    const g = new THREE.Group(),
      bd = new THREE.Group();
    g.add(bd);
    g.body = bd;
    if (kind === 'lady') {
      bd.add(mesh(SPH, mat('#E0413C'), { p: [0, 0.05, 0], s: [0.48, 0.36, 0.4] }));
      bd.add(mesh(new THREE.BoxGeometry(0.9, 0.02, 0.02), mat('#231F36'), { p: [0, 0.41, 0], sh: 0 }));
      [
        [-0.2, 0.3, 0.2],
        [0.12, 0.33, -0.18],
        [-0.05, 0.22, 0.33],
        [0.2, 0.2, 0.3],
        [-0.25, 0.18, -0.3],
      ].forEach((p) => bd.add(mesh(SPH, mat('#231F36'), { p, s: [0.07, 0.05, 0.07], sh: 0 })));
      bd.add(mesh(SPH, mat('#231F36'), { p: [0.42, 0.02, 0], s: [0.2, 0.18, 0.2] }));
      [
        [0.52, 0.08, 0.08],
        [0.52, 0.08, -0.08],
      ].forEach((p) => bd.add(mesh(SPH, mat('#ffffff'), { p, s: [0.05, 0.05, 0.05], sh: 0 })));
      g.legs = [-0.2, 0, 0.2].map((x) => {
        const l = mesh(CYL, mat('#231F36'), { p: [x, -0.28, 0], s: [0.03, 0.18, 0.03] });
        bd.add(l);
        return l;
      });
    } else if (kind === 'snail') {
      bd.add(mesh(SPH, mat('#8FEAC9'), { p: [0.05, -0.24, 0], s: [0.5, 0.14, 0.17] }));
      const sh = mesh(new THREE.TorusGeometry(0.22, 0.16, 14, 30), mat('#FF9F1C'), { p: [-0.05, 0.12, 0] });
      bd.add(sh);
      bd.add(mesh(SPH, mat('#FFB547'), { p: [-0.05, 0.12, 0], s: [0.16, 0.16, 0.2] }));
      [
        [0.42, 0.18, 0.06],
        [0.42, 0.18, -0.06],
      ].forEach((p) => {
        bd.add(mesh(CYL, mat('#8FEAC9'), { p, s: [0.025, 0.24, 0.025], r: [0, 0, -0.3] }));
        bd.add(
          mesh(SPH, mat('#231F36'), { p: [p[0] + 0.05, p[1] + 0.13, p[2]], s: [0.04, 0.04, 0.04], sh: 0 }),
        );
      });
    } else {
      bd.add(mesh(CYL, mat('#231F36'), { s: [0.06, 0.5, 0.06], r: [0, 0, Math.PI / 2] }));
      bd.add(mesh(SPH, mat('#231F36'), { p: [0.27, 0, 0], s: [0.08, 0.08, 0.08] }));
      const wg = new THREE.CircleGeometry(1, 20);
      g.wings = [-1, 1].map((sd) => {
        const w = new THREE.Group();
        const a = mesh(wg, mat('#8A6EE8', { r: 0.3 }), {
            p: [0.1, 0, sd * 0.38],
            s: [0.36, 0.45, 1],
            r: [Math.PI / 2, 0, 0],
          }),
          c = mesh(wg, mat('#4D7CFF', { r: 0.3 }), {
            p: [-0.18, 0, sd * 0.28],
            s: [0.24, 0.3, 1],
            r: [Math.PI / 2, 0, 0],
          });
        a.material.side = c.material.side = THREE.DoubleSide;
        w.add(a, c);
        bd.add(w);
        return w;
      });
    }
    return g;
  }
  function makeDrop() {
    const g = new THREE.Group(),
      m = mat('#FFC93C', { em: '#FFB000', ei: 0.35, r: 0.2 });
    g.add(mesh(SPH, m, { s: [0.16, 0.16, 0.16] }));
    g.add(mesh(CONE, m, { p: [0, 0.17, 0], s: [0.115, 0.22, 0.115] }));
    return g;
  }
  /* ===== במת השלב ===== */
  let ROOT,
    beeM,
    dropsM = [],
    jarsM = [],
    entsM = [],
    partsM = [],
    sunflowerM,
    hiveM;
  function skyTex(a, b, c) {
    const g = document.createElement('canvas');
    g.width = 2;
    g.height = 256;
    const x = g.getContext('2d'),
      gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, a);
    gr.addColorStop(0.6, b);
    gr.addColorStop(1, c);
    x.fillStyle = gr;
    x.fillRect(0, 0, 2, 256);
    const tx = new THREE.CanvasTexture(g);
    tx.encoding = THREE.sRGBEncoding;
    return tx;
  }
  const SKY = {};
  let platsM = [];
  function gardenDeco(
    P = { dirt: '#C98A55', grass: '#2ED39A', h1: '#8EE6BF', h2: '#6FD9AA', bush: '#22C58A', em: 0 },
  ) {
    for (let i = 0; i < 26; i++) {
      const x = i * 9 + ((i * 37) % 7),
        r = 6 + ((i * 13) % 5);
      ROOT.add(
        mesh(SPH, mat(i % 2 ? P.h1 : P.h2, { r: 0.6 }), {
          p: [x, -14, -14 - (i % 3) * 5],
          s: [r, r * 0.8, r],
          sh: 0,
        }),
      );
    }
    L.bld.forEach(([c, e, r]) => {
      const w = e - c + 1,
        cx = c + w / 2;
      ROOT.add(mesh(rbox(w, 6, 3.2, 0.22), mat(P.dirt), { p: [cx, -(r + 3.1), 0] }));
      ROOT.add(mesh(rbox(w + 0.08, 0.5, 3.36, 0.2), mat(P.grass), { p: [cx, -(r + 0.2), 0] }));
      for (let i = c; i <= e; i++) {
        if ((i * 7) % 5 === 0) {
          const fc = ['#8A6EE8', '#4D7CFF', '#8A6EE8', '#FFFFFF', '#FFD95A'][i % 5],
            f = new THREE.Group();
          f.add(mesh(CYL, mat('#1C8379'), { p: [0, 0.22, 0], s: [0.03, 0.44, 0.03] }));
          [0, 1, 2, 3, 4].forEach((k) =>
            f.add(
              mesh(SPH, mat(fc, P.em ? { em: fc, ei: 0.7 } : {}), {
                p: [Math.cos(k * 1.26) * 0.1, 0.48, Math.sin(k * 1.26) * 0.1],
                s: [0.08, 0.05, 0.08],
                sh: 0,
              }),
            ),
          );
          f.add(mesh(SPH, mat('#FFD95A'), { p: [0, 0.5, 0], s: [0.06, 0.05, 0.06], sh: 0 }));
          f.position.set(i + 0.5, -(r - 0.05), 1.1 + ((i * 13) % 3) * 0.15);
          ROOT.add(f);
        }
        if ((i * 11) % 9 === 0) {
          const b = new THREE.Group();
          [
            [0, 0.2, 0, 0.42],
            [0.35, 0.12, 0.1, 0.3],
            [-0.32, 0.1, -0.05, 0.28],
          ].forEach(([x, y, z, rr]) =>
            b.add(mesh(SPH, mat(P.bush), { p: [x, y, z], s: [rr, rr * 0.85, rr] })),
          );
          b.position.set(i + 0.5, -(r - 0.05), -1.1);
          ROOT.add(b);
        }
      }
    });
  }
  function cityDeco() {
    const pal = ['#FF9DB8', '#9FB4FF', '#B9A0FF', '#7FE0C0', '#FFC98A', '#FFAFD6'],
      win = rbox(0.5, 0.62, 0.12, 0.08),
      wm = mat('#FFF3C4', { em: '#FFE08A', ei: 0.35 }),
      wd = mat('#5E6390');
    for (let i = 0; i < 40; i++) {
      const h = 12 + ((i * 37) % 16),
        w = 4 + ((i * 13) % 5),
        z = -26 - (i % 3) * 6;
      ROOT.add(
        mesh(
          rbox(w, h, w, 0.5),
          mat(['#A99BE6', '#8FA9F2', '#E99DC2', '#7FD6BC', '#F2B88A'][i % 5], { r: 0.7 }),
          { p: [i * 5.6 + ((i * 29) % 5), -16 + h / 2, z], sh: 0 },
        ),
      );
    }
    L.bld.forEach(([c, e, r], i) => {
      const w = e - c + 1,
        cx = c + w / 2,
        hg = 16;
      ROOT.add(mesh(rbox(w - 0.1, hg, 3, 0.25), mat(pal[i % pal.length]), { p: [cx, -(r + hg / 2), 0] }));
      ROOT.add(mesh(rbox(w + 0.1, 0.32, 3.3, 0.12), mat('#6E73A8'), { p: [cx, -(r + 0.16), 0] }));
      for (let x = c + 1; x < e; x += 2)
        for (let k = 1; k <= 4; k++)
          ROOT.add(mesh(win, (x * 3 + k) % 5 ? wm : wd, { p: [x + 0.5, -(r + 0.4 + k * 1.3), 1.52], sh: 0 }));
      if (w > 8) {
        ROOT.add(mesh(CYL, mat('#9AA0C8'), { p: [c + 2.5, -(r - 0.7), -1], s: [0.55, 1.4, 0.55] }));
        ROOT.add(mesh(CONE, mat('#6E73A8'), { p: [c + 2.5, -(r - 1.65), -1], s: [0.62, 0.5, 0.62] }));
      }
      if (i % 2) {
        const a = new THREE.Group();
        a.add(mesh(CYL, mat('#5E6390'), { p: [0, 0.9, 0], s: [0.04, 1.8, 0.04] }));
        a.add(
          mesh(SPH, mat('#8A6EE8', { em: '#8A6EE8', ei: 0.6 }), {
            p: [0, 1.85, 0],
            s: [0.09, 0.09, 0.09],
            sh: 0,
          }),
        );
        a.position.set(e - 1.5, -r, -1.1);
        ROOT.add(a);
      }
      if (w > 6) ROOT.add(mesh(rbox(1.1, 0.7, 0.8, 0.1), mat('#E9EAF5'), { p: [cx + 1, -(r - 0.35), -1.1] }));
    });
  }
  function nightDeco() {
    gardenDeco({ dirt: '#4A3A6A', grass: '#2B6F86', h1: '#26346A', h2: '#1E2A5A', bush: '#1F5A6E', em: 1 });
    const moon = new THREE.Group();
    moon.add(mesh(SPH, mat('#FFF3C4', { em: '#FFF0B0', ei: 1 }), { s: [3.2, 3.2, 3.2], sh: 0 }));
    moon.position.set(0, 6, -40);
    ROOT.add(moon);
    ROOT.moon = moon;
    const g = new THREE.BufferGeometry(),
      pos = [];
    for (let i = 0; i < 700; i++)
      pos.push(Math.random() * 240 - 15, Math.random() * 34 - 18, -45 - Math.random() * 8);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    stars = new THREE.Points(
      g,
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, sizeAttenuation: true }),
    );
    ROOT.add(stars);
    ROOT.flies = [];
    for (let i = 0; i < 46; i++) {
      const f = mesh(SPH_L, mat('#D8FF6B', { em: '#C8FF4D', ei: 1.4 }), { s: [0.07, 0.07, 0.07], sh: 0 });
      f.userData = { x: i * 4.6 + ((i * 7) % 3), y: -(7 + (i % 4)), z: -1 + (i % 3) * 0.9, p: i };
      ROOT.add(f);
      ROOT.flies.push(f);
    }
    const cap = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let r = 0; r < 14; r++)
      for (let c = 0; c < COLS; c++)
        if (grid[r][c] === 4) {
          const m = new THREE.Group();
          m.add(mesh(CYL, mat('#F3E6FF'), { p: [0, -0.25, 0], s: [0.16, 0.5, 0.16] }));
          m.add(
            mesh(cap, mat('#FF5CA8', { em: '#FF3D96', ei: 0.55 }), {
              p: [0, -0.05, 0],
              s: [0.62, 0.5, 0.62],
            }),
          );
          [
            [0.25, 0.25, 0.3],
            [-0.28, 0.2, 0.28],
            [0, 0.38, 0.2],
          ].forEach((p) =>
            m.add(
              mesh(SPH, mat('#FFFFFF', { em: '#FFFFFF', ei: 0.6 }), {
                p: [p[0], p[1] - 0.05, p[2]],
                s: [0.08, 0.05, 0.08],
                sh: 0,
              }),
            ),
          );
          m.position.set(c + 0.5, -(r + 0.5) + 0.05, 0);
          ROOT.add(m);
          (ROOT.mush = ROOT.mush || []).push(m);
        }
  }
  function makePlat(p) {
    const g = new THREE.Group(),
      w = p.w / T;
    if (p.ax === 'x') {
      g.add(mesh(rbox(w, 1, 1.8, 0.25), mat('#FF5C8D'), { p: [w / 2, -0.58, 0] }));
      g.add(mesh(rbox(w + 0.1, 0.16, 1.9, 0.07), mat('#FFD95A'), { p: [w / 2, -0.08, 0] }));
      for (let k = 0; k < Math.floor(w) - 1; k++)
        g.add(
          mesh(rbox(0.55, 0.42, 0.1, 0.08), mat('#DFF2FF', { r: 0.1 }), { p: [1 + k, -0.6, 0.92], sh: 0 }),
        );
      g.add(mesh(CYL, mat('#5E6390'), { p: [w / 2, 0.7, 0], s: [0.05, 1.4, 0.05] }));
      g.add(mesh(SPH, mat('#5E6390'), { p: [w / 2, 1.4, 0], s: [0.16, 0.16, 0.16] }));
      const span = p.c1 - p.c + w + 6;
      ROOT.add(
        mesh(CYL, mat('#5E6390'), {
          p: [p.c + (p.c1 - p.c + w) / 2, -p.r + 1.4, 0],
          s: [0.03, span, 0.03],
          r: [0, 0, Math.PI / 2],
          sh: 0,
        }),
      );
    } else {
      g.add(mesh(rbox(w, 0.3, 1.6, 0.1), mat('#FFD95A'), { p: [w / 2, -0.15, 0] }));
      [0.12, w - 0.12].forEach((x) =>
        g.add(mesh(CYL, mat('#5E6390'), { p: [x, 4, 0], s: [0.04, 8, 0.04], sh: 0 })),
      );
      g.add(mesh(rbox(w, 0.12, 0.1, 0.04), mat('#8A6EE8'), { p: [w / 2, 0.5, 0.75] }));
    }
    ROOT.add(g);
    return g;
  }
  function buildWorld() {
    if (ROOT) scene.remove(ROOT);
    ROOT = new THREE.Group();
    scene.add(ROOT);
    ROOT.clouds = [];
    const city = L.theme === 'city',
      night = L.theme === 'night',
      boss = L.theme === 'boss';
    stars = null;
    bossM = null;
    SKY.garden = SKY.garden || skyTex('#6FB2FF', '#BFE0FF', '#FFE9F3');
    scene.background =
      SKY[L.theme] ||
      (SKY[L.theme] = boss
        ? skyTex('#2E2260', '#6E4E9E', '#E8A9C4')
        : night
          ? skyTex('#070B2E', '#16205A', '#33276A')
          : city
            ? skyTex('#8FA6FF', '#E7C6F2', '#FFE3C2')
            : skyTex('#6FB2FF', '#BFE0FF', '#FFE9F3'));
    hemiL.intensity = night ? 0.2 : boss ? 0.55 : 0.75;
    hemiL.color = col(night ? '#8FA8FF' : '#FFFBEA');
    hemiL.groundColor = col(night ? '#141838' : '#7FD3B0');
    sunL.intensity = night ? 0.32 : boss ? 0.75 : 1.05;
    sunL.color = col(night ? '#9FB4FF' : '#FFFFFF');
    scene.fog.color = col(boss ? '#5A4A8A' : night ? '#121A46' : city ? '#E9D6F4' : '#D8ECFF');
    scene.fog.near = night ? 24 : city ? 40 : 30;
    scene.fog.far = night ? 75 : city ? 120 : 80;
    if (city) cityDeco();
    else if (night) nightDeco();
    else if (boss) {
      gardenDeco({ dirt: '#8A6A9A', grass: '#B39DFF', h1: '#6E5A9E', h2: '#5A4A8A', bush: '#7E6AC8', em: 0 });
      bossM = bossModel();
    } else gardenDeco();
    const hb = rbox(0.94, 0.94, 1.4, 0.16),
      hx = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 6),
      sg = new THREE.BoxGeometry(0.6, 0.14, 0.06);
    for (let r = 0; r < 14; r++)
      for (let cc = 0; cc < COLS; cc++)
        if (grid[r][cc] === 3) {
          const b = new THREE.Group();
          b.add(
            mesh(
              hb,
              mat(
                city ? '#7C8CFF' : night ? '#6B5BD6' : L.theme === 'boss' ? '#9C8CE8' : '#FFA531',
                night ? { em: '#3A2A9A', ei: 0.3 } : {},
              ),
              {},
            ),
          );
          b.add(
            city
              ? mesh(sg, mat('#FFD95A'), { p: [0, 0, 0.71], sh: 0 })
              : mesh(hx, mat('#FFD23F'), { p: [0, 0, 0.71], r: [Math.PI / 2, 0, 0], sh: 0 }),
          );
          b.position.set(cc + 0.5, -(r + 0.5), 0);
          ROOT.add(b);
        }
    for (let i = 0; i < 18; i++) {
      const cl = new THREE.Group();
      [
        [0, 0, 0, 1.2],
        [1.1, 0.2, 0, 0.9],
        [-1, -0.1, 0, 0.85],
        [0.4, 0.6, 0, 0.8],
      ].forEach(([x, y, z, r]) =>
        cl.add(mesh(SPH, mat('#FFFFFF', { r: 0.7 }), { p: [x, y, z], s: [r, r * 0.75, r], sh: 0 })),
      );
      cl.position.set(i * 12 + 5, -2 - (i % 3) * 1.4, -12 - (i % 2) * 6);
      cl.userData.v = 0.004 + (i % 3) * 0.002;
      ROOT.add(cl);
      ROOT.clouds.push(cl);
    }
    dropsM = drops.map((d) => {
      const m = makeDrop();
      m.position.set((d.x + 3) / T, -(d.y + 4) / T, 0);
      ROOT.add(m);
      return m;
    });
    jarsM = jars.map((j) => {
      const g = new THREE.Group();
      g.add(mesh(CYL, mat('#FF9F1C', { op: 0.85, r: 0.15 }), { s: [0.24, 0.4, 0.24] }));
      g.add(mesh(CYL, mat('#8A6EE8'), { p: [0, 0.24, 0], s: [0.26, 0.08, 0.26] }));
      g.add(
        mesh(SPH, mat('#8A6EE8', { em: '#8A6EE8', ei: 0.4 }), {
          p: [0, 0, 0.25],
          s: [0.09, 0.08, 0.03],
          sh: 0,
        }),
      );
      g.position.set((j.x + 5) / T, -(j.y + 5) / T, 0);
      ROOT.add(g);
      return g;
    });
    sunflowerM = new THREE.Group();
    const head = new THREE.Group();
    if (city || night) {
      sunflowerM.add(mesh(CYL, mat('#5E6390'), { p: [0, 1.1, 0], s: [0.07, 2.2, 0.07] }));
      head.position.y = 2.3;
      for (let k = 0; k < 12; k++)
        head.add(
          mesh(SPH, mat('#C8C8C8'), {
            p: [Math.cos(k * 0.52) * 0.32, Math.sin(k * 0.52) * 0.32, 0],
            s: [0.07, 0.07, 0.07],
            sh: 0,
          }),
        );
      head.add(mesh(SPH, mat('#FFF3C4', { em: '#FFE08A', ei: 0.5 }), { s: [0.17, 0.17, 0.17] }));
    } else {
      sunflowerM.add(mesh(CYL, mat('#1C8379'), { p: [0, 1, 0], s: [0.06, 2, 0.06] }));
      head.position.y = 2.1;
      for (let k = 0; k < 12; k++)
        head.add(
          mesh(SPH, mat('#C8C8C8'), {
            p: [Math.cos(k * 0.52) * 0.36, Math.sin(k * 0.52) * 0.36, 0],
            s: [0.15, 0.09, 0.05],
          }),
        );
      head.add(mesh(SPH, mat('#8B5A2B'), { s: [0.24, 0.24, 0.1] }));
    }
    sunflowerM.head = head;
    sunflowerM.add(head);
    sunflowerM.position.set(sun.x / T + 0.5, -roofAt(L.cp), -0.4);
    ROOT.add(sunflowerM);
    hiveM = new THREE.Group();
    [
      [0, 1.1, 1.25],
      [0, 2.2, 1.1],
      [0, 3.15, 0.85],
      [0, 3.9, 0.55],
    ].forEach(([x, y, r], i) =>
      hiveM.add(
        mesh(new THREE.TorusGeometry(r, 0.34, 16, 40), mat(i % 2 ? '#FFB13B' : '#FFD95A'), {
          p: [x, y, 0],
          r: [Math.PI / 2, 0, 0],
        }),
      ),
    );
    hiveM.add(mesh(SPH, mat('#FFC93C'), { p: [0, 2.2, 0], s: [1.1, 1.8, 1.1] }));
    hiveM.add(mesh(SPH, mat('#4A2C14'), { p: [0, 1.15, 1.05], s: [0.4, 0.45, 0.2], sh: 0 }));
    hiveM.position.set(goal / T + 1, -roofAt(L.goal), -0.3);
    ROOT.add(hiveM);
    if (night) {
      const hl = new THREE.PointLight(col('#FFC34D'), 2.2, 10);
      hl.position.set(0, 2.5, 2);
      hiveM.add(hl);
    }
    platsM = plats.map(makePlat);
    entsM = ents.map((e) => {
      const m = makeCarrier(e.kind);
      ROOT.add(m);
      return m;
    });
    beeM = makeBee({ height: 1.55 });
    ROOT.add(beeM);
    if (beeM.tint) beeM.tint(L.theme === 'night' ? 0.62 : L.theme === 'boss' ? 0.88 : 1);
    if (night) {
      beeLight = new THREE.PointLight(col('#FFE7A3'), 1.3, 5.5);
      beeLight.position.set(0, 0.4, 1.2);
      beeM.add(beeLight);
    }
    partsM = [];
    for (let i = 0; i < 90; i++) {
      const p = mesh(SPH_L, mat('#FFFFFF'), { s: [0.06, 0.06, 0.06], sh: 0 });
      p.visible = false;
      ROOT.add(p);
      partsM.push(p);
    }
  }
  /* ===== מפה תלת־ממדית ===== */
  const mapNodes = [];
  let mapBee,
    msel = 0;
  const MAPN = [
    [-6, 2.5],
    [-2, -2.5],
    [2.5, 2],
    [6.2, -1.8],
  ];
  function buildMap() {
    mapScene = new THREE.Scene();
    mapScene.background = scene.background;
    mapScene.fog = new THREE.Fog(col('#D8ECFF'), 25, 60);
    mapScene.add(new THREE.HemisphereLight(col('#FFFBEA'), col('#7FD3B0'), 0.8));
    const d = new THREE.DirectionalLight(col('#fff'), 1);
    d.position.set(6, 14, 8);
    d.castShadow = true;
    d.shadow.mapSize.set(1024, 1024);
    Object.assign(d.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 });
    mapScene.add(d);
    mapCam = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    mapScene.add(
      mesh(new THREE.CylinderGeometry(30, 30, 0.4, 64), mat('#7FC8FF', { r: 0.15 }), {
        p: [0, -1.2, 0],
        sh: 0,
      }),
    );
    mapScene.add(mesh(new THREE.CylinderGeometry(9, 9.4, 1.6, 64), mat('#C98A55'), { p: [0, -0.6, 0] }));
    mapScene.add(mesh(new THREE.CylinderGeometry(9.1, 9.1, 0.5, 64), mat('#2ED39A'), { p: [0, 0.3, 0] }));
    const N = MAPN;
    for (let i = 0; i < N.length - 1; i++) {
      const [a, b] = N[i],
        [c, e] = N[i + 1];
      for (let s = 0.15; s < 0.9; s += 0.14)
        mapScene.add(
          mesh(CYL, mat('#FFF0C8'), { p: [a + (c - a) * s, 0.58, b + (e - b) * s], s: [0.22, 0.06, 0.22] }),
        );
    }
    N.forEach(([x, z], i) => {
      const g = new THREE.Group();
      g.position.set(x, 0.55, z);
      g.ped = mesh(CYL, mat(i === 0 ? '#FFD95A' : '#E6E0F0'), { p: [0, 0.25, 0], s: [1, 0.5, 1] });
      g.add(g.ped);
      if (i === 0) {
        for (let k = 0; k < 6; k++)
          g.add(
            mesh(SPH, mat('#8A6EE8'), {
              p: [Math.cos(k) * 0.38, 1.1 + Math.sin(k) * 0.38 * 0, Math.sin(k) * 0.38],
              s: [0.18, 0.12, 0.18],
            }),
          );
        g.add(mesh(CYL, mat('#1C8379'), { p: [0, 0.75, 0], s: [0.05, 0.5, 0.05] }));
        g.add(mesh(SPH, mat('#FFD95A'), { p: [0, 1.12, 0], s: [0.18, 0.12, 0.18] }));
      } else if (i === 1) {
        [
          [-0.3, 0, 0.35, 1.2],
          [0.25, 0.15, 0.3, 0.9],
          [0.1, -0.25, 0.28, 1.5],
        ].forEach(([bx, bz, w, h]) =>
          g.add(mesh(rbox(w, h, w, 0.06), mat('#B7C3E8'), { p: [bx, 0.5 + h / 2, bz] })),
        );
      } else if (i === 2) {
        g.add(mesh(SPH, mat('#FFB13B'), { p: [0, 1, 0], s: [0.45, 0.6, 0.45] }));
        g.add(
          mesh(SPH, mat('#FFFBEA', { em: '#FFFBEA', ei: 0.6 }), { p: [0.5, 1.8, 0], s: [0.18, 0.18, 0.18] }),
        );
      } else {
        [
          [0, 1.1, 0, 0.45],
          [0.4, 1, 0.1, 0.35],
          [-0.4, 1, 0, 0.35],
        ].forEach(([a, b2, c2, r]) =>
          g.add(mesh(SPH, mat('#6E6A8A'), { p: [a, b2, c2], s: [r, r * 0.75, r] })),
        );
      }
      if (i > 0) {
        const l = new THREE.Group();
        l.add(mesh(rbox(0.36, 0.3, 0.16, 0.05), mat('#FFD95A'), {}));
        l.add(
          mesh(new THREE.TorusGeometry(0.11, 0.035, 8, 16, Math.PI), mat('#9AA0B5', { r: 0.2 }), {
            p: [0, 0.15, 0],
          }),
        );
        l.position.set(0, 2.1, 0);
        g.add(l);
        g.lock = l;
      }
      mapScene.add(g);
      mapNodes.push(g);
    });
    for (let i = 0; i < 10; i++) {
      const tr = new THREE.Group(),
        a = i * 0.63,
        r = 7 + (i % 3);
      tr.add(mesh(CYL, mat('#8B5A2B'), { p: [0, 0.5, 0], s: [0.1, 1, 0.1] }));
      tr.add(mesh(SPH, mat(i % 2 ? '#22C58A' : '#1C8379'), { p: [0, 1.25, 0], s: [0.5, 0.55, 0.5] }));
      tr.position.set(Math.cos(a) * r, 0.55, Math.sin(a) * r * 0.75);
      mapScene.add(tr);
    }
    mapBee = makeBee({ height: 1.55 });
    mapBee.scale.setScalar(1.6);
    mapScene.add(mapBee);
  }
  /* ===== סימולציה ===== */
  let grid,
    pl,
    ents = [],
    drops = [],
    jars = [],
    parts = [],
    plats = [],
    keys = {},
    t = 0,
    respawn,
    hearts,
    inv,
    nect,
    nectTot = 0,
    g0 = 0,
    good = [],
    mist = [],
    flagged = 0,
    accepted = 0,
    sun = { x: 0, on: 0 },
    goal = 0,
    L,
    LI = 0;
  const KINDS = ['lady', 'fly', 'snail', 'lady', 'fly', 'snail', 'lady', 'fly', 'lady', 'snail', 'fly'];
  const LV = [
    {
      theme: 'garden',
      bld: [
        [0, 23, 11],
        [27, 57, 11],
        [61, 95, 11],
        [99, 135, 11],
        [139, 171, 11],
        [175, 211, 11],
      ],
      blocks: [
        [18, 8, 3],
        [30, 7, 3],
        [44, 8, 4],
        [52, 8, 3],
        [66, 6, 3],
        [80, 8, 4],
        [90, 8, 3],
        [112, 7, 4],
        [120, 5, 3],
        [130, 8, 3],
        [150, 8, 3],
        [156, 6, 3],
        [166, 8, 3],
        [186, 7, 4],
      ],
      singles: [
        [117, 6],
        [76, 10],
        [77, 10],
        [77, 9],
        [142, 10],
        [143, 10],
        [143, 9],
        [143, 8],
        [160, 10],
      ],
      arcs: [
        [23, 5, 9],
        [57, 5, 9],
        [95, 5, 9],
        [135, 5, 9],
        [171, 5, 9],
        [31, 3, 6],
        [67, 3, 5],
        [113, 4, 6],
        [121, 3, 4],
        [157, 3, 5],
        [187, 4, 6],
        [8, 4, 10],
        [48, 3, 10],
        [86, 3, 10],
        [126, 3, 10],
        [164, 3, 10],
      ],
      jars: [
        [121, 5],
        [157, 5],
      ],
      pos: [15, 36, 50, 72, 88, 108, 128, 148, 164, 182, 194],
      cp: 104,
      goal: 203,
      items: () => messagesOf(0),
    },
    {
      theme: 'city',
      bld: [
        [0, 20, 11],
        [24, 40, 10],
        [41, 52, 8],
        [65, 80, 9],
        [84, 98, 11],
        [99, 118, 10],
        [124, 145, 7],
        [149, 165, 9],
        [178, 211, 11],
      ],
      blocks: [
        [6, 8, 3],
        [36, 7, 3],
        [44, 5, 3],
        [70, 6, 3],
        [89, 8, 3],
        [106, 7, 3],
        [133, 4, 3],
        [153, 6, 3],
        [190, 8, 3],
      ],
      singles: [],
      arcs: [
        [20, 5, 8],
        [55, 7, 6],
        [80, 5, 7],
        [145, 5, 5],
        [168, 7, 6],
        [8, 4, 10],
        [27, 3, 9],
        [100, 3, 9],
        [150, 3, 8],
        [181, 4, 10],
        [127, 4, 6],
      ],
      vcol: [[120, 9, 6]],
      jars: [
        [71, 6],
        [134, 4],
      ],
      pos: [13, 28, 47, 73, 91, 110, 131, 141, 157, 186, 196],
      cp: 104,
      goal: 203,
      items: () => messagesOf(1),
      plats: [
        { ax: 'x', c: 53, c1: 61, r: 9, w: 4, p: 420 },
        { ax: 'y', c: 119, r: 10, r1: 5, w: 3, p: 380 },
        { ax: 'x', c: 166, c1: 174, r: 9, w: 4, p: 440 },
      ],
    },
    {
      theme: 'night',
      bld: [
        [0, 25, 11],
        [29, 60, 11],
        [64, 92, 11],
        [96, 130, 11],
        [134, 170, 11],
        [174, 211, 11],
      ],
      blocks: [
        [20, 8, 3],
        [40, 5, 5],
        [70, 8, 3],
        [82, 7, 3],
        [110, 5, 5],
        [120, 8, 3],
        [150, 5, 4],
        [160, 8, 3],
        [195, 7, 3],
      ],
      singles: [],
      mush: [
        [16, 10],
        [37, 10],
        [107, 10],
        [147, 10],
        [188, 10],
      ],
      arcs: [
        [25, 5, 9],
        [60, 5, 9],
        [92, 5, 9],
        [130, 5, 9],
        [170, 5, 9],
        [40, 5, 4],
        [110, 5, 4],
        [150, 4, 4],
        [5, 4, 10],
        [66, 3, 10],
        [100, 3, 10],
        [178, 3, 10],
      ],
      vcol: [
        [37, 8, 5],
        [107, 8, 5],
        [147, 8, 5],
      ],
      jars: [
        [42, 5],
        [112, 5],
      ],
      pos: [12, 33, 50, 72, 86, 104, 118, 141, 158, 182, 198],
      cp: 104,
      goal: 203,
      items: () => messagesOf(2),
    },
    {
      theme: 'boss',
      boss: 1,
      bld: [[0, 31, 11]],
      blocks: [
        [5, 8, 4],
        [14, 6, 4],
        [23, 8, 4],
      ],
      singles: [],
      arcs: [
        [5, 4, 6],
        [14, 4, 4],
        [23, 4, 6],
      ],
      jars: [[15, 6]],
      pos: [],
      cp: 999,
      goal: 99999,
      items: () => [],
    },
  ];
  function roofAt(c) {
    for (const [a, b, r] of L.bld) if (c >= a && c <= b) return r;
    return 14;
  }
  function build() {
    L = LV[LI];
    grid = Array.from({ length: 14 }, () => new Array(COLS).fill(0));
    L.bld.forEach(([a, b, r]) => {
      for (let c = a; c <= b; c++) for (let rr = r; rr < 14; rr++) grid[rr][c] = rr === r ? 1 : 2;
    });
    L.blocks.forEach(([c, r, n]) => {
      for (let i = 0; i < n; i++) grid[r][c + i] = 3;
    });
    (L.mush || []).forEach(([c, r]) => (grid[r][c] = 4));
    L.singles.forEach(([c, r]) => (grid[r][c] = 3));
    drops = [];
    const arc = (c0, n, r0) => {
      for (let i = 0; i < n; i++)
        drops.push({
          x: (c0 + i) * T + 5,
          y: (r0 - Math.round(Math.sin((i / (n - 1)) * Math.PI) * 2)) * T + 4,
          got: 0,
        });
    };
    L.arcs.forEach((a) => arc(...a));
    (L.vcol || []).forEach(([c, r0, r1]) => {
      for (let r = r0; r >= r1; r--) drops.push({ x: c * T + 5, y: r * T + 4, got: 0 });
    });
    jars = L.jars.map(([c, r]) => ({ x: c * T + 3, y: r * T - 11, got: 0 }));
    const pool = shuffle(
      L.items()
        .map((x) => ({ ...x }))
        .filter((x) => mode === 'hard' || !x.hardOnly),
    );
    const sel = shuffle([
      ...pool.filter((x) => !x.flag).slice(0, 5),
      ...pool.filter((x) => x.flag).slice(0, 6),
    ]).slice(0, L.pos.length);
    ents = sel.map((it, i) => {
      const k = KINDS[i],
        fly = k === 'fly',
        c = L.pos[i],
        x = c * T,
        r = roofAt(c);
      return {
        kind: k,
        it,
        x,
        y: fly ? (r - 2) * T : r * T - 12,
        base: fly ? (r - 2) * T : 0,
        row: r,
        x0: x - 3 * T,
        x1: x + 3 * T,
        dir: -1,
        w: 16,
        h: 12,
        st: 'live',
        a: 0,
        sp: fly ? 0.45 : k === 'snail' ? 0.18 : 0.32,
      };
    });
    plats = (L.plats || []).map((p) => ({ ...p, x: p.c * T, y: p.r * T, w: p.w * T, dx: 0, dy: 0 }));
    const r0 = roofAt(3);
    pl = { x: 3 * T, y: (r0 - 2) * T, vx: 0, vy: 0, face: 1, on: 0, coy: 0, jb: 0, plat: null };
    respawn = { x: 3 * T, y: (r0 - 2) * T };
    sun = { x: L.cp * T, on: 0 };
    goal = L.goal * T;
    B = L.boss ? (bossInit(), B) : null;
    parts = [];
    hearts = CFG[mode].hearts;
    inv = 0;
    nect = 0;
    g0 = good.length;
  }
  const solid = (c, r) => r >= 0 && r < 14 && c >= 0 && c < COLS && grid[r][c] > 0;
  function collide(o, w, h, ox, oy) {
    o.x += o.vx;
    let l = Math.floor((o.x + ox) / T),
      r = Math.floor((o.x + ox + w - 1) / T),
      tp = Math.floor((o.y + oy) / T),
      bt = Math.floor((o.y + oy + h - 1) / T);
    for (let row = tp; row <= bt; row++) {
      if (o.vx > 0 && solid(r, row)) {
        o.x = r * T - w - ox;
        o.vx = 0;
      }
      if (o.vx < 0 && solid(l, row)) {
        o.x = (l + 1) * T - ox;
        o.vx = 0;
      }
    }
    o.y += o.vy;
    o.on = 0;
    l = Math.floor((o.x + ox) / T);
    r = Math.floor((o.x + ox + w - 1) / T);
    tp = Math.floor((o.y + oy) / T);
    bt = Math.floor((o.y + oy + h - 1) / T);
    for (let c = l; c <= r; c++) {
      if (o.vy > 0 && solid(c, bt)) {
        if (grid[bt][c] === 4) o.bnc = 1;
        o.y = bt * T - h - oy;
        o.vy = 0;
        o.on = 1;
      }
      if (o.vy < 0 && solid(c, tp)) {
        o.y = (tp + 1) * T - oy;
        o.vy = 0;
        tone(160, 0.05, 'triangle');
      }
    }
  }
  function puff(x, y, c, n, sp = 1.5) {
    for (let i = 0; i < n; i++)
      parts.push({
        x,
        y,
        z: (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * sp * 2,
        vy: -Math.random() * sp * 1.6,
        vz: (Math.random() - 0.5) * 1.2,
        l: 28 + Math.random() * 14,
        c,
      });
  }
  function msg(title, body, cls, ms = 2600) {
    $('#screen').querySelector('.msg')?.remove();
    const m = document.createElement('div');
    m.className = 'msg ' + cls;
    m.innerHTML = `<b>${esc(title)}</b>${esc(body)}`;
    $('#screen').append(m);
    clearTimeout(msg.t);
    msg.t = setTimeout(() => m.remove(), ms);
  }
  function hurt(dir) {
    if (inv > 0) return;
    hearts--;
    inv = 100;
    pl.vx = dir * 2.2;
    pl.vy = -3.5;
    sfx.hurt();
    $('#screen').animate(
      [{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }],
      { duration: 250 },
    );
    if (hearts <= 0) setTimeout(over, 600);
  }
  function decide(e, stomp) {
    e.st = 'gone';
    e.a = 0;
    const it = e.it,
      cx = e.x + 8;
    if (stomp && it.flag) {
      flagged++;
      good.push(it);
      setXp(15);
      sfx.flag();
      puff(cx, e.y, '#FFD95A', 14, 2);
      puff(cx, e.y, '#FFFFFF', 8, 2);
      msg(I18n.t('stage2.toast.blockedFlag'), it.why || '', 'good');
      pl.vy = -4.2;
      e.fx = 'squash';
    } else if (!stomp && !it.flag) {
      accepted++;
      good.push(it);
      setXp(15);
      nect += 3;
      sfx.good();
      puff(cx, e.y, '#8A6EE8', 10, 1.4);
      msg(I18n.t('stage2.toast.acceptedSafe'), it.why || '', 'good', 2000);
      e.fx = 'happy';
    } else if (stomp) {
      mist.push({ ...it, w: LI, act: I18n.t('stage2.mistake.blockedSafe') });
      sfx.bad();
      msg(I18n.t('stage2.toast.wasSafe'), it.why || '', 'bad');
      pl.vy = -4;
      e.fx = 'sad';
      hurt(0);
    } else {
      mist.push({ ...it, w: LI, act: I18n.t('stage2.mistake.acceptedFlag') });
      sfx.bad();
      msg(I18n.t('stage2.toast.wasFlag'), it.why || '', 'bad');
      e.fx = 'laugh';
      hurt(pl.x < e.x ? -1 : 1);
    }
    if (B) bossHit(e, (stomp && it.flag) || (!stomp && !it.flag));
  }
  function update() {
    t++;
    const cf = CFG[mode];
    parts.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.z += p.vz;
      p.vy += 0.12;
      p.l--;
    });
    parts = parts.filter((p) => p.l > 0);
    if (state !== 'play') return;
    const ax = (keys.R ? 1 : 0) - (keys.L ? 1 : 0);
    if (ax) {
      pl.vx += ax * 0.24;
      pl.face = ax;
    } else pl.vx *= 0.78;
    pl.vx = Math.max(-1.9, Math.min(1.9, pl.vx));
    pl.vy += 0.3;
    if (keys.J && pl.vy > 0) pl.vy = Math.min(pl.vy, cf.glide);
    pl.vy = Math.min(pl.vy, 5);
    if (pl.on) pl.coy = 6;
    else pl.coy--;
    if (keys.J && !pl.jb && pl.coy > 0) {
      pl.vy = -5.4;
      pl.coy = 0;
      sfx.jump();
      puff(pl.x + 8, pl.y + 15, '#FFFFFF', 6, 0.8);
    }
    pl.jb = keys.J;
    plats.forEach((p) => {
      const k = 0.5 - 0.5 * Math.cos((t * Math.PI * 2) / p.p),
        nx = p.ax === 'x' ? (p.c + (p.c1 - p.c) * k) * T : p.c * T,
        ny = p.ax === 'y' ? (p.r + (p.r1 - p.r) * k) * T : p.r * T;
      p.dx = nx - p.x;
      p.dy = ny - p.y;
      p.x = nx;
      p.y = ny;
    });
    if (pl.plat) {
      pl.x += pl.plat.dx;
      pl.y += pl.plat.dy;
    }
    const was = pl.on;
    collide(pl, 12, 10, 2, 5);
    if (pl.bnc) {
      pl.bnc = 0;
      pl.vy = -7.6;
      pl.on = 0;
      pl.coy = 0;
      tone(300, 0.12, 'triangle');
      setTimeout(() => tone(700, 0.15, 'triangle'), 60);
      puff(pl.x + 8, pl.y + 15, '#FF5CA8', 10, 1.4);
    }
    pl.plat = null;
    if (pl.vy >= 0)
      for (const p of plats) {
        const f = pl.y + 15;
        if (
          pl.x + 14 > p.x &&
          pl.x + 2 < p.x + p.w &&
          f >= p.y - 1 &&
          f - pl.vy - Math.abs(p.dy) - 1 <= p.y
        ) {
          pl.y = p.y - 15;
          pl.vy = 0;
          pl.on = 1;
          pl.plat = p;
          break;
        }
      }
    if (!was && pl.on) puff(pl.x + 8, pl.y + 15, '#FFFFFF', 5, 0.6);
    if (pl.x < 0) pl.x = 0;
    if (pl.y > H + 30) {
      hearts--;
      sfx.hurt();
      if (hearts <= 0) {
        over();
        return;
      }
      pl.x = respawn.x;
      pl.y = respawn.y;
      pl.vx = pl.vy = 0;
      inv = 80;
      msg(I18n.t('stage2.toast.fell'), I18n.t('stage2.toast.fellText'), 'bad', 1600);
    }
    if (inv > 0) inv--;
    const px = pl.x + 2,
      py = pl.y + 5,
      pw = 12,
      ph = 10;
    drops.forEach((d) => {
      if (!d.got && px < d.x + 6 && px + pw > d.x && py < d.y + 8 && py + ph > d.y) {
        d.got = 1;
        nect++;
        sfx.coin();
        puff(d.x + 3, d.y, '#FFD95A', 6, 1);
      }
    });
    jars.forEach((j) => {
      if (!j.got && px < j.x + 10 && px + pw > j.x && py < j.y + 11 && py + ph > j.y) {
        j.got = 1;
        if (hearts < cf.hearts + 1) hearts++;
        sfx.good();
        msg(I18n.t('stage2.toast.honey'), I18n.t('stage2.toast.honeyText'), 'good', 1500);
        puff(j.x + 5, j.y, '#8A6EE8', 10, 1.4);
      }
    });
    if (!sun.on && pl.x > sun.x) {
      sun.on = 1;
      respawn = { x: sun.x, y: (roofAt(L.cp) - 3) * T };
      sfx.flag();
      msg(I18n.t('stage2.toast.checkpoint'), I18n.t('stage2.toast.checkpointText'), 'good', 1500);
    }
    if (B) bossUpdate();
    ents.forEach((e) => {
      if (e.falling && e.st === 'live') {
        e.y += e.vy;
        e.vy = Math.min(e.vy + 0.12, 2.6);
        if (e.y >= e.ty) {
          e.y = e.ty;
          e.falling = 0;
          e.base = e.fb;
          puff(e.x + 8, e.y + 12, '#FFFFFF', 6, 0.8);
        }
        return;
      }
      if (e.st === 'gone') {
        e.a++;
        if (e.fx === 'happy' || e.fx === 'sad') {
          e.y -= 1.2;
          e.x += e.dir * 0.6;
        } else if (e.fx === 'laugh') {
          e.x += e.dir * 1.2;
        }
        return;
      }
      const near = Math.abs(e.x + 8 - (pl.x + 8)) < 70 && Math.abs(e.y - pl.y) < 70;
      if (cf.stop && near) {
        e.dir = pl.x > e.x ? 1 : -1;
        e.talk = 1;
      } else {
        e.talk = 0;
        e.x += e.dir * e.sp;
        if (e.x < e.x0 || e.x > e.x1) e.dir *= -1;
        if (!e.base) {
          const c = Math.floor((e.x + (e.dir > 0 ? 16 : 0)) / T);
          if (!solid(c, e.row) || solid(c, e.row - 1)) e.dir *= -1;
        }
      }
      if (e.base) e.y = e.base + Math.sin(t / 20 + e.x) * 5;
      if (px < e.x + e.w && px + pw > e.x + 1 && py < e.y + e.h && py + ph > e.y + 1) {
        const stomp = pl.vy > 0 && py + ph - pl.vy <= e.y + 5;
        decide(e, stomp);
      }
    });
    if (pl.x > goal) {
      const res = ents.filter((e) => e.st !== 'live').length,
        nd = Math.min(7, ents.length);
      if (res >= nd) clear();
      else {
        pl.x = goal - 4;
        pl.vx = -2;
        if (!update.w || t - update.w > 120) {
          update.w = t;
          msg(
            I18n.t('stage2.toast.hiveClosed'),
            I18n.t('stage2.toast.hiveClosedText', { count: nd, done: res }),
            'bad',
            2600,
          );
          sfx.hurt();
        }
      }
    }
  }
  /* ===== רינדור ===== */
  const W2 = (x) => x / T,
    Y2 = (y) => -y / T;
  let camX = 0,
    camY = -7.2;
  function render() {
    if (!R) return;
    if (state === 'map' || state === 'brief') {
      const a = t / 400;
      mapCam.position.set(Math.sin(a) * 3, 11, 15 + Math.cos(a) * 2);
      mapCam.lookAt(0, 0, 0);
      const [mx, mz] = MAPN[msel];
      mapBee.position.x += (mx - mapBee.position.x) * 0.07;
      mapBee.position.z += (mz + 0.4 - mapBee.position.z) * 0.07;
      mapBee.position.y = 3.6 + Math.sin(t / 14) * 0.25;
      mapBee.rotation.y = -0.6 + Math.sin(t / 60) * 0.3;
      mapBee.wings.forEach((w, i) => (w.rotation.x = (i ? 1 : -1) * (0.4 + Math.sin(t * 0.9) * 0.5)));
      mapNodes.forEach((n, i) => {
        if (n.lock) n.lock.rotation.y = t / 40;
        if (i === msel) n.rotation.y = Math.sin(t / 50) * 0.2;
      });
      R.render(mapScene, mapCam);
      return;
    }
    const bx = W2(pl.x + 8),
      by = Y2(pl.y + 9);
    if (!B && Math.abs(bx - camX) > 8) {
      camX = bx + 1.5;
      camY = Math.max(-9, Math.min(-3.2, by + 0.8));
    }
    if (B && camY < -7.5) camY = -6.6;
    camX += ((B ? (bx + B.x) / 2 : bx + 1.5) - camX) * 0.08;
    camX = B ? Math.max(8, Math.min(23, camX)) : Math.max(7, Math.min(COLS - 7, camX));
    const ty = B ? -6.6 : Math.max(-9, Math.min(-3.2, by + 0.8));
    camY += (ty - camY) * 0.05;
    camera.position.set(
      camX,
      camY + (B ? 0.9 : 1.3),
      B ? (camera.aspect < 1 ? 19 : 14) : camera.aspect < 1 ? 10 : 10.5,
    );
    camera.lookAt(camX, camY - 0.2, 0);
    sunL.position.set(camX + 6, camY + 14, 10);
    sunL.target.position.set(camX, camY, 0);
    // דבורה
    beeM.visible = !(inv > 0 && t % 6 < 3);
    if (beeM.setExpr) beeM.setExpr(inv > 0 ? 'sad' : 'happy');
    beeM.position.set(bx, by, 0.3);
    const tgt = pl.face > 0 ? -0.45 : Math.PI + 0.45;
    beeM.rotation.y += (tgt - beeM.rotation.y) * 0.2;
    beeM.body.rotation.z = Math.max(-0.4, Math.min(0.4, -pl.vy * 0.06));
    beeM.body.position.y = pl.on ? Math.abs(Math.sin(t / 5)) * 0.04 * Math.abs(pl.vx) : 0;
    const fl = keys.J && pl.vy > 0 ? 1.6 : 0.9;
    beeM.wings.forEach((w, i) => (w.rotation.x = (i ? 1 : -1) * (0.35 + Math.sin(t * fl) * 0.55)));
    const sq = pl.on ? 1 : 1 + Math.min(0.15, Math.abs(pl.vy) * 0.03);
    beeM.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    // דמויות
    ents.forEach((e, i) => {
      const m = entsM[i];
      if (e.st === 'gone' && e.a > 50) {
        m.visible = false;
        return;
      }
      m.visible = true;
      m.position.set(
        W2(e.x + 8),
        Y2(e.y + e.h / 2) + (e.kind === 'lady' ? 0.05 : e.kind === 'snail' ? 0.08 : 0),
        0.3,
      );
      const ry = e.dir > 0 ? -0.5 : Math.PI + 0.5;
      m.rotation.y += (ry - m.rotation.y) * 0.15;
      if (m.wings) m.wings.forEach((w, j) => (w.rotation.x = (j ? 1 : -1) * Math.abs(Math.sin(t / 4)) * 0.9));
      if (m.legs) m.legs.forEach((l, j) => (l.rotation.z = Math.sin(t / 4 + j) * 0.4 * (e.talk ? 0 : 1)));
      m.body.position.y = e.talk ? Math.abs(Math.sin(t / 8)) * 0.06 : 0;
      if (e.st === 'gone') {
        if (e.fx === 'squash') {
          const k = Math.max(0.05, 1 - e.a / 10);
          m.scale.set(1 + (1 - k) * 0.6, k, 1 + (1 - k) * 0.6);
          if (e.a > 14) m.visible = false;
        } else {
          const k = Math.max(0, 1 - e.a / 50);
          m.scale.setScalar(0.3 + k * 0.7);
          m.rotation.z = e.fx === 'sad' ? 0.3 : e.fx === 'happy' ? Math.sin(t / 3) * 0.3 : 0;
        }
      } else m.scale.setScalar(1);
    });
    dropsM.forEach((m, i) => {
      const d = drops[i];
      m.visible = !d.got;
      m.rotation.y = t / 30 + i;
      m.position.y = Y2(d.y + 4) + Math.sin(t / 14 + i) * 0.06;
    });
    jarsM.forEach((m, i) => {
      m.visible = !jars[i].got;
      m.rotation.y = Math.sin(t / 30) * 0.5;
    });
    sunflowerM.head.children.forEach((p, k) => {
      if (k < 12) p.material = mat(sun.on ? '#FFD95A' : '#C8C8C8');
    });
    sunflowerM.head.rotation.z = sun.on ? Math.sin(t / 20) * 0.15 : 0;
    hiveM.rotation.y = Math.sin(t / 80) * 0.15;
    hiveM.visible = !B;
    if (B) bossRender();
    if (ROOT.moon) ROOT.moon.position.x = camX * 0.7 + 10;
    (ROOT.flies || []).forEach((f) => {
      const u = f.userData;
      f.position.set(u.x + Math.sin(t / 90 + u.p) * 1.4, u.y + Math.sin(t / 50 + u.p * 2) * 0.5, u.z);
      f.visible = Math.sin(t / 25 + u.p * 3) > -0.6;
    });
    (ROOT.mush || []).forEach((m, i) => {
      const k = 1 + Math.sin(t / 12 + i) * 0.04;
      m.scale.set(k, 2 - k, k);
    });
    platsM.forEach((m, i) => m.position.set(plats[i].x / T, -plats[i].y / T, 0));
    (ROOT.clouds || []).forEach((c) => {
      c.position.x -= c.userData.v;
      if (c.position.x < camX - 30) c.position.x += 60;
    });
    partsM.forEach((m, i) => {
      const p = parts[i];
      if (!p) {
        m.visible = false;
        return;
      }
      m.visible = true;
      m.material = mat(p.c, { em: p.c, ei: 0.25 });
      m.position.set(W2(p.x), Y2(p.y), 0.3 + p.z / T);
      m.scale.setScalar(0.05 + (p.l / 40) * 0.05);
    });
    R.render(scene, camera);
    lensRender();
    bubbles();
    hud();
  }
  function bubbles() {
    const sc = $('#screen');
    let best = null,
      bd = 1e9;
    if (state !== 'play') {
      sc.querySelector('.bubble')?.remove();
      return;
    }
    ents.forEach((e) => {
      if (e.st !== 'live') return;
      const d = Math.abs(e.x + 8 - (pl.x + 8));
      if (d < 130 && d < bd) {
        bd = d;
        best = e;
      }
    });
    let b = sc.querySelector('.bubble');
    if (!best) {
      b?.remove();
      return;
    }
    const id = String(ents.indexOf(best));
    if (!b || b.dataset.id !== id) {
      b?.remove();
      b = document.createElement('div');
      b.className = 'bubble';
      b.dataset.id = id;
      b.innerHTML = `${best.it.from ? `<small>${esc(best.it.from)}</small>` : ''}<span class="tx">${esc(best.it.text)}</span><span class="hint">${esc(I18n.t('stage2.lens.readHint'))}</span>`;
      sc.append(b);
    }
    const v = new THREE.Vector3(W2(best.x + 8), Y2(best.y) + 0.55, 0.3).project(camera),
      w = host.clientWidth,
      h = host.clientHeight;
    let x = ((v.x + 1) / 2) * w;
    const half = b.offsetWidth / 2;
    x = Math.max(half + 6, Math.min(w - half - 6, x));
    b.style.left = x + 'px';
    b.style.top = Math.max(b.offsetHeight + 40, ((1 - v.y) / 2) * h) + 'px';
    lensBubble(b, best.it);
  }
  function hud() {
    if (B) {
      bossHud();
      $('#hud').innerHTML =
        `<span class="pill"><span class="hearts">${Array.from({ length: Math.max(hearts, CFG[mode].hearts) }, (_, i) => `<i class="${i < hearts ? '' : 'lost'}"></i>`).join('')}</span></span><span class="pill">${esc(I18n.t('stage2.hud.nectar', { count: nect }))}</span><span class="pill">${esc(I18n.t('stage2.hud.cloudHits', { hits: B.max - Math.max(0, B.hp), total: B.max }))}</span>`;
      return;
    }
    $('#bossbar')?.remove();
    const tot = ents.length,
      left = ents.filter((e) => e.st === 'live').length;
    $('#hud').innerHTML =
      `<span class="pill"><span class="hearts">${Array.from({ length: Math.max(hearts, CFG[mode].hearts) }, (_, i) => `<i class="${i < hearts ? '' : 'lost'}"></i>`).join('')}</span></span><span class="pill">${esc(I18n.t('stage2.hud.nectar', { count: nect }))}</span><span class="pill">${esc(I18n.t('stage2.hud.messages', { done: tot - left, total: tot }))}</span><span class="prog"><b style="width:${Math.min(100, (pl.x / goal) * 100)}%"></b></span>`;
  }
  /* ===== עדשת האמת ===== */
  const LENS = { on: true, x: 0, y: 0, r: 0, intro: 0, touched: false };
  const SIGN_PATTERNS = warningSigns.map(({ sign, pattern }) => [sign, new RegExp(pattern, 'g')]);
  const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  /* מה העדשה מראה על הודעה: ביחידה בתבנית הסימן (sign) והמילים (words) של ההודעה עצמה,
     וביחידה stranger המילים מתוך רשימת הסימנים (warningSigns) */
  function scanMessage(it) {
    const impersonation = it.realSender && it.flag ? [impersonationSign] : [];
    if (!UNIT_MESSAGES) return scan(it.text, impersonation);
    const patterns = it.flag && it.words ? [[it.sign, new RegExp(escapeRegExp(it.words), 'g')]] : [];
    return scan(it.text, [...impersonation, ...(it.flag ? [it.sign] : [])], patterns);
  }
  function scan(text, extra = [], patterns = SIGN_PATTERNS) {
    const ms = [];
    patterns.forEach(([tag, re]) => {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) ms.push({ a: m.index, b: m.index + m[0].length, tag });
    });
    ms.sort((p, q) => p.a - q.a);
    const ok = [];
    ms.forEach((m) => {
      if (!ok.length || m.a >= ok[ok.length - 1].b) ok.push(m);
    });
    let h = '',
      i = 0;
    ok.forEach((m) => {
      h += esc(text.slice(i, m.a)) + `<mark>${esc(text.slice(m.a, m.b))}</mark>`;
      i = m.b;
    });
    h += esc(text.slice(i));
    const tags = [...new Set([...extra, ...ok.map((m) => m.tag)])];
    return {
      h,
      f: tags.length
        ? `<span class="finds">${tags.map((x) => `<i>${esc(x)}</i>`).join('')}</span>`
        : `<span class="finds"><i class="none">${esc(I18n.t('stage2.lens.nothingFound'))}</i></span>`,
    };
  }
  let holoU, holoFill, holoWire, lensScene, lensCam, lensDisc, ring;
  function initLens() {
    holoU = { uT: { value: 0 } };
    const st = (m) =>
      Object.assign(m, {
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.EqualStencilFunc,
        stencilFail: THREE.KeepStencilOp,
        stencilZFail: THREE.KeepStencilOp,
        stencilZPass: THREE.KeepStencilOp,
        toneMapped: false,
      });
    holoFill = st(
      new THREE.ShaderMaterial({
        uniforms: holoU,
        vertexShader:
          'varying vec3 vN;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader:
          'uniform float uT;varying vec3 vN;varying vec3 vW;void main(){vec3 v=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(normalize(vN),v)),3.)*.7;float s=step(.82,fract(vW.y*5.-uT*1.4));vec3 c=mix(vec3(.02,.07,.2),vec3(.25,.95,1.),f)+s*vec3(.05,.35,.45);gl_FragColor=vec4(c,1.);}',
      }),
    );
    holoWire = st(
      new THREE.MeshBasicMaterial({ color: 0x7ff6ff, wireframe: true, transparent: true, opacity: 0.18 }),
    );
    lensScene = new THREE.Scene();
    lensCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    lensDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1, 72),
      new THREE.MeshBasicMaterial({
        color: 0x050e26,
        toneMapped: false,
        depthTest: false,
        depthWrite: false,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.AlwaysStencilFunc,
        stencilZPass: THREE.ReplaceStencilOp,
      }),
    );
    lensDisc.position.z = -1;
    lensScene.add(lensDisc);
    host.style.position = 'relative';
    host.style.touchAction = 'none';
    ring = document.createElement('div');
    ring.className = 'lensRing';
    ring.innerHTML = `<span>${esc(I18n.t('stage2.lens.name'))}</span>`;
    host.append(ring);
    const mv = (e) => {
      const r = host.getBoundingClientRect();
      LENS.x = e.clientX - r.left;
      LENS.y = e.clientY - r.top;
      LENS.touched = true;
      LENS.intro = 0;
    };
    host.addEventListener('pointermove', mv);
    host.addEventListener('pointerdown', mv);
    document.addEventListener('keydown', (e) => {
      if (e.code === 'KeyL' && state === 'play') {
        LENS.on = !LENS.on;
        updLensBtn();
      }
    });
  }
  function updLensBtn() {
    const b = $('#lensBtn');
    if (b) {
      b.setAttribute('aria-pressed', LENS.on);
      b.textContent = LENS.on ? I18n.t('stage2.lens.on') : I18n.t('stage2.lens.off');
    }
  }
  function lensStart() {
    const w = host.clientWidth,
      h = host.clientHeight;
    LENS.intro = 1;
    LENS.r = 0;
    LENS.on = true;
    LENS.touched = false;
    LENS.x = w * 0.1;
    LENS.y = h * 0.55;
    if (!$('#lensBtn')) {
      const b = document.createElement('button');
      b.type = 'button';
      b.id = 'lensBtn';
      b.className = 'lensBtn';
      b.onclick = () => {
        LENS.on = !LENS.on;
        updLensBtn();
      };
      $('#screen').append(b);
    }
    updLensBtn();
  }
  function lensRender() {
    const w = host.clientWidth,
      h = host.clientHeight,
      R0 = Math.min(w, h) * (w < 700 ? 0.24 : 0.2);
    if (state !== 'play') {
      ring.style.display = 'none';
      LENS.r = 0;
      return;
    }
    if (LENS.intro) {
      LENS.intro++;
      const k = Math.min(1, LENS.intro / 110),
        e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      LENS.x = w * (0.1 + 0.8 * e);
      LENS.y = h * 0.55;
      if (k >= 1) {
        LENS.intro = 0;
        if (!LENS.touched) {
          LENS.x = w * 0.62;
          LENS.y = h * 0.5;
        }
      }
    }
    const night = L && L.theme === 'night';
    if (night && !LENS.touched && !LENS.intro && beeM) {
      const v = beeM.position.clone().project(camera);
      LENS.x += (((v.x + 1) / 2) * w - LENS.x) * 0.15;
      LENS.y += (((1 - v.y) / 2) * h - 30 - LENS.y) * 0.15;
    }
    LENS.r += ((LENS.on ? R0 * (night ? 1.15 : 1) : 0) - LENS.r) * 0.15;
    const r = LENS.r;
    ring.style.display = r > 3 ? '' : 'none';
    ring.style.cssText += `;left:${LENS.x - r}px;top:${LENS.y - r}px;width:${2 * r}px;height:${2 * r}px`;
    if (r <= 3) return;
    R.autoClear = false;
    R.shadowMap.autoUpdate = false;
    R.clearDepth();
    R.clearStencil();
    lensDisc.material.color.set(night ? 0x2a3a80 : 0x050e26);
    lensDisc.scale.set((r / w) * 2, (r / h) * 2, 1);
    lensDisc.position.set((LENS.x / w) * 2 - 1, 1 - (LENS.y / h) * 2, -1);
    R.render(lensScene, lensCam);
    if (night) {
      const ms = Object.values(materials);
      ms.forEach((m) => {
        m.stencilWrite = true;
        m.stencilRef = 1;
        m.stencilFunc = THREE.EqualStencilFunc;
      });
      const bg = scene.background,
        fg = scene.fog,
        hi = hemiL.intensity,
        si = sunL.intensity;
      scene.background = null;
      scene.fog = null;
      hemiL.intensity = 1.15;
      sunL.intensity = 1.3;
      const hc = hemiL.color.clone(),
        sc = sunL.color.clone();
      hemiL.color = col('#FFF1D0');
      sunL.color = col('#FFE2B0');
      if (stars) stars.visible = false;
      R.render(scene, camera);
      if (stars) stars.visible = true;
      hemiL.intensity = hi;
      sunL.intensity = si;
      hemiL.color = hc;
      sunL.color = sc;
      scene.background = bg;
      scene.fog = fg;
      ms.forEach((m) => {
        m.stencilWrite = false;
        m.stencilFunc = THREE.AlwaysStencilFunc;
      });
      R.autoClear = true;
      R.shadowMap.autoUpdate = true;
      return;
    }
    const bg = scene.background,
      fg = scene.fog;
    scene.background = null;
    scene.fog = null;
    holoU.uT.value = t / 60;
    const bp = beeM && beeM.plane;
    if (bp) bp.layers.disable(0);
    scene.overrideMaterial = holoFill;
    R.render(scene, camera);
    scene.overrideMaterial = holoWire;
    R.render(scene, camera);
    if (bp) {
      bp.layers.enable(0);
      scene.overrideMaterial = null;
      const par = beeM.parent;
      if (!window.__beeSc) {
        const b2 = new THREE.Scene();
        b2.add(new THREE.HemisphereLight(col('#FFFBEA'), col('#7FD3B0'), 0.8));
        const d = new THREE.DirectionalLight(col('#fff'), 0.9);
        d.position.set(3, 8, 6);
        b2.add(d);
        window.__beeSc = b2;
      }
      R.clearDepth();
      window.__beeSc.add(beeM);
      window.__beeSc.background = null;
      R.render(window.__beeSc, camera);
      par.add(beeM);
    }
    scene.overrideMaterial = null;
    scene.background = bg;
    scene.fog = fg;
    R.autoClear = true;
    R.shadowMap.autoUpdate = true;
  }
  function lensBubble(b, it) {
    if (!b._s) {
      b._s = scanMessage(it);
      b._p = b.innerHTML;
      b._m = 0;
    }
    let inside = false;
    if (LENS.r > 10) {
      const hr = host.getBoundingClientRect(),
        br = b.getBoundingClientRect(),
        cx = LENS.x + hr.left,
        cy = LENS.y + hr.top;
      const nx = Math.max(br.left, Math.min(cx, br.right)),
        ny = Math.max(br.top, Math.min(cy, br.bottom));
      inside = Math.hypot(nx - cx, ny - cy) < LENS.r * 0.9;
    }
    if (inside !== !!b._m) {
      b._m = inside;
      b.classList.toggle('scan', inside);
      const fr = !it.from
        ? ''
        : it.realSender
          ? it.flag
            ? `<small class="unmask"><s>${esc(it.from)}</s> ${I18n.arrows.next} ${esc(it.realSender)}</small>`
            : `<small>${esc(it.from)} · <span class="okid">${esc(it.realSender)}</span></small>`
          : `<small>${esc(it.from)}</small>`;
      b.innerHTML = inside ? fr + b._s.h + b._s.f : b._p;
      if (inside) tone(1400, 0.05, 'sine', 0.04);
    }
    b.classList.toggle('dark', !!(L && L.theme === 'night' && !b._m));
  }

  /* ===== ענן הבוס ===== */
  let B = null,
    bossM = null;
  function bossInit() {
    const pool = shuffle(
      (window.UNIT ? messagesOf(0) : WORLDS.flatMap((world) => world.messages))
        .filter((x) => mode === 'hard' || !x.hardOnly)
        .map((x) => ({ ...x })),
    );
    B = {
      hp: 10,
      max: 10,
      phase: 1,
      next: 150,
      zap: [],
      orbs: [],
      flash: 0,
      dead: 0,
      pool,
      pi: 0,
      zapT: 260,
    };
  }
  function bossModel() {
    const g = new THREE.Group(),
      body = new THREE.Group();
    g.add(body);
    g.body = body;
    [
      [0, 0, 0, 1.9],
      [1.7, 0.2, 0, 1.4],
      [-1.7, 0.1, 0, 1.45],
      [0.9, 0.95, 0.2, 1.25],
      [-0.9, 0.9, 0.1, 1.2],
      [2.8, -0.3, 0, 0.95],
      [-2.8, -0.35, 0, 0.95],
    ].forEach(([x, y, z, r]) =>
      body.add(mesh(SPH, mat('#B8B0D8', { r: 0.6 }), { p: [x, y, z], s: [r, r * 0.82, r] })),
    );
    g.puffs = body.children.slice();
    [
      [-0.6, 0.1],
      [0.6, 0.1],
    ].forEach(([x, y]) => {
      body.add(mesh(SPH, mat('#231F36'), { p: [x, y, 1.62], s: [0.26, 0.32, 0.12], sh: 0 }));
      body.add(mesh(SPH, mat('#ffffff'), { p: [x + 0.08, y + 0.1, 1.72], s: [0.07, 0.07, 0.04], sh: 0 }));
    });
    g.brows = [-1, 1].map((sd) => {
      const b = mesh(rbox(0.55, 0.12, 0.1, 0.04), mat('#231F36'), {
        p: [sd * 0.6, 0.55, 1.68],
        r: [0, 0, sd * 0.35],
        sh: 0,
      });
      body.add(b);
      return b;
    });
    g.mouth = mesh(new THREE.TorusGeometry(0.35, 0.07, 8, 20, Math.PI), mat('#231F36'), {
      p: [0, -0.55, 1.66],
      r: [0, 0, 0],
      sh: 0,
    });
    body.add(g.mouth);
    g.rain = [];
    for (let i = 0; i < 26; i++) {
      const d = mesh(CYL, mat('#9FC3FF', { op: 0.7 }), { s: [0.025, 0.35, 0.025], sh: 0 });
      d.userData = { o: i };
      g.add(d);
      g.rain.push(d);
    }
    const rb = new THREE.Group();
    ['#8A6EE8', '#FF9F1C', '#FFD95A', '#3FC0B2', '#26A396', '#8A6EE8'].forEach((c, i) =>
      rb.add(
        mesh(new THREE.TorusGeometry(6 - i * 0.38, 0.2, 8, 48, Math.PI), mat(c, { em: c, ei: 0.35 }), {
          sh: 0,
        }),
      ),
    );
    rb.visible = false;
    rb.position.set(16, -11, -4);
    ROOT.add(rb);
    g.rb = rb;
    g.zapM = [0, 1].map(() => {
      const z = new THREE.Group();
      const ring = mesh(new THREE.TorusGeometry(0.8, 0.09, 8, 30), mat('#FFE14D', { em: '#FFD000', ei: 1 }), {
        r: [Math.PI / 2, 0, 0],
        sh: 0,
      });
      const bolt = mesh(CYL, mat('#FFF7C2', { em: '#FFF0A0', ei: 1.5 }), { s: [0.12, 12, 0.12], sh: 0 });
      z.add(ring, bolt);
      z.ring = ring;
      z.bolt = bolt;
      z.visible = false;
      ROOT.add(z);
      return z;
    });
    g.orbM = [0, 1, 2, 3, 4, 5].map(() => {
      const o = mesh(SPH, mat('#FFE14D', { em: '#FFD000', ei: 1.2 }), { s: [0.22, 0.22, 0.22], sh: 0 });
      o.visible = false;
      ROOT.add(o);
      return o;
    });
    ROOT.add(g);
    return g;
  }
  function bossSpawn() {
    const it = B.pool[B.pi++ % B.pool.length],
      kinds = ['lady', 'snail', 'fly'],
      k = kinds[Math.floor(Math.random() * 3)],
      fly = k === 'fly';
    let c = Math.round(B.x + (Math.random() * 6 - 3));
    if (Math.abs(c - pl.x / T) < 3) c += c < pl.x / T ? -5 : 5;
    c = Math.max(2, Math.min(28, c));
    let r = 11;
    for (let rr = 4; rr < 14; rr++)
      if (solid(c, rr)) {
        r = rr;
        break;
      }
    const x = c * T,
      ty = fly ? (r - 2) * T : r * T - 12;
    const e = {
      kind: k,
      it,
      x,
      y: -3 * T,
      ty,
      vy: 0,
      falling: 1,
      base: 0,
      fb: fly ? ty : 0,
      row: r,
      x0: Math.max(T, x - 4 * T),
      x1: Math.min(29 * T, x + 4 * T),
      dir: Math.random() < 0.5 ? -1 : 1,
      w: 16,
      h: 12,
      st: 'live',
      a: 0,
      sp: fly ? 0.45 : k === 'snail' ? 0.2 : 0.34,
    };
    ents.push(e);
    const m = makeCarrier(k);
    ROOT.add(m);
    entsM.push(m);
    tone(520, 0.08, 'triangle', 0.05);
  }
  function bossHit(e, ok) {
    if (!B || B.dead) return;
    if (ok) {
      B.hp--;
      const o = B.orbs.length < 6 ? { x: e.x + 8, y: e.y, k: 0 } : null;
      if (o) B.orbs.push(o);
      sfx.flag();
    } else {
      B.hp = Math.min(B.max, B.hp + 1);
      B.flash = -14;
      msg2(BOSS_TEXT.stronger);
    }
    const ph = B.hp > 6 ? 1 : B.hp > 3 ? 2 : 3;
    if (ph !== B.phase) {
      if (ph > B.phase) {
        jars.forEach((j) => (j.got = 0));
        msg2(ph === 2 ? BOSS_TEXT.secondPhase : BOSS_TEXT.lastPhase);
      }
      B.phase = ph;
    }
    if (B.hp <= 0) {
      B.dead = 1;
      ents.forEach((x) => {
        if (x.st === 'live') {
          x.st = 'gone';
          x.a = 0;
          x.fx = 'happy';
        }
      });
      sfx.good();
      setTimeout(sfx.flag, 250);
    }
  }
  function msg2({ title, text }) {
    setTimeout(() => msg(title, text, 'good', 2600), 900);
  }
  function bossUpdate() {
    if (B.dead) {
      B.dead++;
      if (B.dead === 150) clear();
      return;
    }
    B.x = 16 + Math.sin(t / 220) * 8;
    const live = ents.filter((e) => e.st === 'live').length,
      cap = B.phase === 1 ? 2 : 3;
    if (--B.next <= 0) {
      if (live < cap) bossSpawn();
      B.next = B.phase === 1 ? 170 : B.phase === 2 ? 130 : 100;
    }
    if (B.phase > 1 && --B.zapT <= 0 && B.zap.length < 2) {
      B.zap.push({ x: pl.x + 8 + (Math.random() * 40 - 20), k: 0 });
      B.zapT = B.phase === 2 ? 260 : 180;
      tone(200, 0.3, 'sine', 0.05);
    }
    B.zap.forEach((z) => {
      z.k++;
      if (z.k === 70) {
        tone(90, 0.25, 'sawtooth', 0.1);
        if (Math.abs(pl.x + 8 - z.x) < 22 && pl.y > 6 * T) hurt(pl.x + 8 < z.x ? -1 : 1);
      }
    });
    B.zap = B.zap.filter((z) => z.k < 84);
    B.orbs.forEach((o) => o.k++);
    B.orbs = B.orbs.filter((o) => {
      if (o.k >= 32) {
        B.flash = 12;
        tone(880, 0.1, 'triangle', 0.08);
        return false;
      }
      return true;
    });
    if (B.flash > 0) B.flash--;
    if (B.flash < 0) B.flash++;
    if (pl.x > 29 * T) pl.x = 29 * T;
  }
  function bossRender() {
    const g = bossM;
    if (!g) return;
    const bx = B.x,
      by = -2.9 + Math.sin(t / 40) * 0.25;
    g.position.set(bx, by, -1);
    const dk = B.dead ? Math.max(0, 1 - B.dead / 90) : 1,
      dark = (B.max - B.hp) / B.max;
    const c = B.dead
      ? '#FFFFFF'
      : B.flash > 0
        ? '#FFFBEA'
        : B.flash < 0
          ? '#6E5A9E'
          : ['#C9C2E8', '#A99FCF', '#8A7FB8', '#6E6399'][Math.min(3, Math.floor((1 - B.hp / B.max) * 4))];
    g.puffs.forEach((p) => (p.material = mat(c, { r: 0.6 })));
    const k = B.flash > 0 ? 1 + B.flash * 0.015 : 1;
    g.scale.setScalar((B.dead ? 0.3 + dk * 0.7 : 1) * k);
    g.brows.forEach((b, i) => (b.rotation.z = (i ? -1 : 1) * (B.dead ? -0.2 : 0.25 + dark * 0.4)));
    g.mouth.rotation.z = B.dead ? Math.PI : 0;
    g.rain.forEach((d) => {
      const u = d.userData;
      d.visible = !B.dead;
      const y = -((t * 0.12 + u.o * 0.37) % 9);
      d.position.set(((u.o * 1.37) % 6) - 3, y - 1, 0.3);
    });
    g.rb.visible = !!B.dead && B.dead > 40;
    if (g.rb.visible) g.rb.scale.setScalar(Math.min(1, (B.dead - 40) / 50));
    if (B.dead === 45) {
      scene.background = SKY.garden || scene.background;
      hemiL.intensity = 0.8;
    }
    g.zapM.forEach((z, i) => {
      const d = B.zap[i];
      z.visible = !!d;
      if (!d) return;
      z.position.set(d.x / T, -11.05, 0);
      const on = d.k >= 70;
      z.bolt.visible = on;
      z.bolt.position.y = 6;
      z.ring.scale.setScalar(on ? 1.4 : 1 + Math.sin(d.k / 3) * 0.12);
      z.ring.material = mat(on ? '#FFFFFF' : '#FFE14D', { em: on ? '#FFFFFF' : '#FFD000', ei: 1 });
    });
    g.orbM.forEach((m, i) => {
      const o = B.orbs[i];
      m.visible = !!o;
      if (!o) return;
      const f = o.k / 32,
        sx = o.x / T,
        sy = -o.y / T;
      m.position.set(sx + (bx - sx) * f, sy + (by - sy) * f + Math.sin(f * Math.PI) * 2, -0.4 * f);
    });
  }
  function bossHud() {
    let b = $('#bossbar');
    if (!b) {
      b = document.createElement('div');
      b.id = 'bossbar';
      b.className = 'bossbar';
      b.innerHTML = `<b>${esc(I18n.t('stage2.boss.name'))}</b><span><i></i></span>`;
      $('#screen').append(b);
    }
    b.querySelector('i').style.width = Math.max(0, (B.hp / B.max) * 100) + '%';
  }

  /* ===== מצבים ===== */
  /* כמה עולמות נפתחו, לכל יחידה בנפרד. js/pages/map.js מוחק את המפתח sqWorlds באיפוס היחידה */
  const wDone = () => +SQU.readForUnit('sqWorlds') || 0;
  const allOpen = () => !!readProgress().all;
  function unlocked(i) {
    return i < LV.length && (i <= wDone() || allOpen());
  }
  function refreshMap() {
    mapNodes.forEach((n, i) => {
      const u = unlocked(i);
      if (n.lock) n.lock.visible = !u;
      n.ped.material = mat(u ? '#FFD95A' : '#E6E0F0');
    });
  }
  function setSel(i) {
    msel = Math.max(0, Math.min(MAPN.length - 1, i));
    const u = unlocked(msel);
    $('#mname').textContent = I18n.t('stage2.map.world', { n: msel + 1, name: WORLDS[msel].name });
    $('#mnote').textContent = u
      ? ''
      : msel < LV.length
        ? I18n.t('stage2.map.afterPrevious')
        : I18n.t('stage2.map.soon');
    $('#play').disabled = !u;
    tone(660 + msel * 90, 0.06, 'triangle', 0.06);
  }
  function toMap() {
    state = 'map';
    $('#screen')
      .querySelectorAll('.over,.msg,.bubble,.mapbar,.lensBtn,.bossbar')
      .forEach((x) => x.remove());
    $('#hud').innerHTML = '';
    refreshMap();
    const m = document.createElement('div');
    m.className = 'mapbar';
    m.innerHTML = `<button type="button" class="mnav" id="mprev" aria-label="${esc(I18n.t('stage2.map.previous'))}">${I18n.arrows.backTriangle}</button><span class="mtx"><b id="mname"></b><small id="mnote"></small></span><button type="button" class="mnav" id="mnext" aria-label="${esc(I18n.t('stage2.map.next'))}">${I18n.arrows.nextTriangle}</button><button type="button" class="btn" id="play">${esc(I18n.t('stage2.map.play'))}</button>`;
    $('#screen').append(m);
    $('#mprev').onclick = () => setSel(msel - 1);
    $('#mnext').onclick = () => setSel(msel + 1);
    $('#play').onclick = () => startLevel(msel);
    let hi = 0;
    for (let i = 0; i < LV.length; i++) if (unlocked(i)) hi = i;
    setSel(hi);
    $('#play').focus();
  }
  function startLevel(i = LI) {
    LI = i;
    $('#screen')
      .querySelectorAll('.mapbar,.over')
      .forEach((x) => x.remove());
    build();
    buildWorld();
    camX = 10;
    state = 'play';
    lensStart();
    msg(introOf(LI).title, introOf(LI).text, 'good', 5200);
    sfx.flag();
  }
  function over() {
    state = 'over';
    const o = document.createElement('div');
    o.className = 'over';
    o.innerHTML = `<div class="card" role="dialog" aria-labelledby="overTitle"><h2 id="overTitle">${esc(I18n.t('stage2.over.title'))}</h2><p>${esc(I18n.t('stage2.over.text'))}</p><button type="button" class="btn" id="retry">${esc(I18n.t('stage2.over.retry'))}</button></div>`;
    $('#screen').append(o);
    $('#retry').onclick = () => {
      o.remove();
      startLevel(LI);
    };
  }
  function clear() {
    state = 'clear';
    sfx.good();
    setTimeout(sfx.flag, 300);
    const tot = B ? good.length - g0 + mist.filter((m) => m.w === LI).length : ents.length,
      gd = good.length - g0;
    $('#bossbar')?.remove();
    nectTot += nect;
    if (LI + 1 > wDone()) SQU.saveForUnit('sqWorlds', LI + 1);
    const nx = LI + 1 < LV.length,
      o = document.createElement('div');
    o.className = 'over';
    o.innerHTML = `<div class="card" role="dialog" aria-labelledby="overTitle"><h2 id="overTitle">${WORLDS[LI].completed}</h2><div class="row"><span>${esc(I18n.t('stage2.hud.nectar', { count: nect }))}</span><span>${esc(I18n.t('stage2.world.correct', { good: gd, total: tot }))}</span></div>${nx ? `<p>${esc(I18n.t('stage2.world.newWorld', { name: WORLDS[LI + 1].name }))}</p>` : ''}<div class="row">${nx ? `<button type="button" class="btn" id="nextW">${esc(I18n.t('stage2.world.next'))}</button>` : ''}<button type="button" class="btn" id="fin" ${nx ? 'style="background:#fff;color:#2D2545"' : ''}>${esc(I18n.t('stage2.world.summary'))}</button></div></div>`;
    $('#screen').append(o);
    $('#fin').onclick = finish;
    if (nx)
      $('#nextW').onclick = () => {
        o.remove();
        startLevel(LI + 1);
      };
  }
  function finish() {
    state = 'done';
    $('#game').classList.remove('on');
    const e = $('#end');
    $('#stats').innerHTML = [
      [nectTot, I18n.t('stage2.end.nectar')],
      [flagged, I18n.t('stage2.end.blocked')],
      [accepted, I18n.t('stage2.end.safe')],
      [mist.length, I18n.t('stage2.end.mistakes')],
    ]
      .map(([b, s]) => `<div class="stat"><b dir="ltr">${b}</b>${esc(s)}</div>`)
      .join('');
    $('#missT').style.display = mist.length ? '' : 'none';
    $('#miss').innerHTML = mist
      .map((m) => `<li><q>${esc(m.text)}</q><span>${esc(m.act)} · ${esc(m.why || '')}</span></li>`)
      .join('');
    $('#endT').textContent = mist.length ? I18n.t('stage2.end.done') : I18n.t('stage2.end.perfect');
    setXp(30 + nectTot);
    $('#xpEnd').textContent = I18n.t('common.xp', { xp });
    e.classList.add('on');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function startAll() {
    if (!ok3d) {
      msg(I18n.t('stage2.no3d.title'), I18n.t('stage2.no3d.text'), 'bad', 5000);
    }
    xp = 0;
    setXp(0);
    good = [];
    mist = [];
    flagged = 0;
    accepted = 0;
    nectTot = 0;
    $('#brief').style.display = 'none';
    $('#end').classList.remove('on');
    $('#game').classList.add('on');
    resize();
    toMap();
    window.scrollTo({ top: $('#game').offsetTop - 8, behavior: 'smooth' });
  }
  /* ===== לולאה וקלט ===== */
  let acc = 0,
    lastT = 0;
  function loop(ts) {
    const dt = Math.min(100, ts - (lastT || ts));
    lastT = ts;
    acc += dt;
    while (acc >= 16.67) {
      update();
      acc -= 16.67;
    }
    if (state !== 'brief' && $('#game').classList.contains('on')) render();
    requestAnimationFrame(loop);
  }
  const KM = {
    ArrowLeft: 'L',
    a: 'L',
    A: 'L',
    ArrowRight: 'R',
    d: 'R',
    D: 'R',
    ArrowUp: 'J',
    w: 'J',
    W: 'J',
    ' ': 'J',
    z: 'J',
    Z: 'J',
  };
  document.addEventListener('keydown', (e) => {
    if (!$('#game').classList.contains('on')) return;
    const k = KM[e.key];
    if (k) {
      keys[k] = 1;
      e.preventDefault();
    }
    if (state === 'map') {
      if (e.key === 'Enter' && unlocked(msel)) {
        e.preventDefault();
        startLevel(msel);
      }
      if (e.key === I18n.arrows.nextKey) setSel(msel + 1);
      if (e.key === I18n.arrows.backKey) setSel(msel - 1);
    }
  });
  document.addEventListener('keyup', (e) => {
    const k = KM[e.key];
    if (k) keys[k] = 0;
  });
  $('#pad')
    .querySelectorAll('[data-k]')
    .forEach((b) => {
      const k = b.dataset.k,
        on = (e) => {
          e.preventDefault();
          keys[k] = 1;
          b.classList.add('on');
        },
        off = () => {
          keys[k] = 0;
          b.classList.remove('on');
        };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointerleave', off);
      b.addEventListener('pointercancel', off);
    });
  setUpModeButtons((picked) => {
    mode = picked;
  });
  $('#go').onclick = startAll;
  $('#again').onclick = startAll;
  Sound.setUpMuteButton($('#snd'));
  window.addEventListener('blur', () => {
    keys = {};
  });
  if (ok3d) {
    try {
      initGL();
    } catch (error) {
      console.error('Could not start the 3D scene:', error);
      ok3d = false;
      host.innerHTML = `<p style="padding:20px;text-align:center">${esc(I18n.t('stage2.no3d.unsupported'))}</p>`;
    }
  }
  /* כלי בדיקה: נפתח רק עם ?tune בכתובת, כדי ששחקנים לא יגיעו אליו */
  if (new URLSearchParams(location.search).has('tune'))
    window.__bee = {
      go: (c, r) => {
        pl.x = c * T;
        pl.y = (r || 9) * T;
        pl.vx = pl.vy = 0;
        pl.plat = null;
      },
      st: () => ({
        x: pl.x / T,
        y: pl.y / T,
        state,
        hearts,
        LI,
        plat: !!pl.plat,
        P: plats.map((p) => [+(p.x / T).toFixed(1), +(p.y / T).toFixed(1)]),
      }),
      key: (k, v) => {
        keys[k] = v;
      },
      E: () => ents.map((e) => [e.x / T, e.y / T, !!e.it.realSender, e.it.flag, e.st]),
      dec: (ok) => {
        const e = ents.find((x) => x.st === 'live' && !x.falling);
        if (!e) return 0;
        decide(e, ok ? !!e.it.flag : !e.it.flag);
        return 1;
      },
      boss: () => B && { hp: B.hp, phase: B.phase, dead: B.dead, n: ents.length },
      clearAll: () => {
        ents.forEach((e) => {
          if (e.st === 'live') {
            e.st = 'gone';
            e.a = 99;
          }
        });
      },
    };
  requestAnimationFrame(loop);
})();
