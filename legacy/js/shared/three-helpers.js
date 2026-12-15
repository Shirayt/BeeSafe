/* חומרים, צורות והדגם של QueenB לשלבים התלת־ממדיים (2 ו-3). נטען אחרי three.min.js. */
(() => {
  'use strict';

  const SPHERE = new THREE.SphereGeometry(1, 24, 18);
  const CYLINDER = new THREE.CylinderGeometry(1, 1, 1, 16);
  const CONE = new THREE.ConeGeometry(1, 1, 12);

  const color = (hex) => new THREE.Color(hex).convertSRGBToLinear();

  /* כל חומר נוצר פעם אחת ומשותף לכל הצורות שמשתמשות בו */
  const materials = {};

  /* r: חספוס, op: שקיפות, em ו-ei: צבע ועוצמת הזוהר */
  function material(hex, { r = 0.38, op, em, ei = 0 } = {}) {
    const key = JSON.stringify([hex, r, op, em, ei]);
    materials[key] ??= new THREE.MeshStandardMaterial({
      color: color(hex),
      roughness: r,
      metalness: 0,
      transparent: Boolean(op),
      opacity: op ?? 1,
      ...(em && { emissive: color(em), emissiveIntensity: ei }),
    });
    return materials[key];
  }

  /* קופסה עם פינות מעוגלות */
  function roundedBox(width, height, depth, radius) {
    const right = width / 2 - radius;
    const top = height / 2 - radius;
    const outline = new THREE.Shape();
    outline.moveTo(-right, -top);
    outline.lineTo(right, -top);
    outline.lineTo(right, top);
    outline.lineTo(-right, top);
    outline.lineTo(-right, -top);
    const box = new THREE.ExtrudeGeometry(outline, {
      depth: Math.max(0.01, depth - 2 * radius),
      bevelEnabled: true,
      bevelThickness: radius,
      bevelSize: radius,
      bevelSegments: 4,
      curveSegments: 6,
    });
    box.center();
    return box;
  }

  /* p: מיקום, s: גודל, r: סיבוב, sh: האם מטיל צל */
  function mesh(geometry, meshMaterial, { p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], sh = 1 } = {}) {
    const result = new THREE.Mesh(geometry, meshMaterial);
    result.position.set(...p);
    result.scale.set(...s);
    result.rotation.set(...r);
    result.castShadow = Boolean(sh);
    result.receiveShadow = true;
    return result;
  }

  /* QueenB כמו שהתלמידה הלבישה אותה. options עובר ל-QB.sprite3D. */
  const makeBee = (options) => (window.QB ? QB.sprite3D(THREE, options) : makeSimpleBee());

  /* דגם פשוט למקרה ש-queenb.js לא נטען, עם אותם חלקים שהשלבים מזיזים: body ו-wings */
  function makeSimpleBee() {
    const dark = material('#231F36');
    const crownPurple = material('#8A6EE8', { r: 0.25 });
    const bee = new THREE.Group();
    const body = new THREE.Group();
    bee.add(body);

    body.add(mesh(SPHERE, material('#FFD95A'), { s: [0.52, 0.42, 0.42] }));
    const stripe = new THREE.TorusGeometry(0.4, 0.07, 10, 28);
    [-0.12, 0.14].forEach((x) =>
      body.add(mesh(stripe, dark, { p: [x, 0, 0], r: [0, Math.PI / 2, 0], s: [1, 1.02, 1] })),
    );

    /* עין, נצנוץ ולחי בכל צד */
    [-1, 1].forEach((side) => {
      body.add(
        mesh(SPHERE, material('#231F36', { r: 0.15 }), {
          p: [0.36, 0.1, side * 0.2],
          s: [0.075, 0.09, 0.075],
        }),
        mesh(SPHERE, material('#ffffff', { r: 0.1 }), {
          p: [0.41, 0.14, side * 0.22],
          s: [0.025, 0.025, 0.025],
          sh: 0,
        }),
        mesh(SPHERE, material('#FF7EA8'), { p: [0.3, -0.06, side * 0.3], s: [0.07, 0.045, 0.04], sh: 0 }),
      );
    });

    /* עוקץ */
    body.add(mesh(CONE, dark, { p: [-0.56, -0.02, 0], r: [0, 0, Math.PI / 2], s: [0.07, 0.16, 0.07] }));

    const crown = new THREE.Group();
    crown.position.set(0.12, 0.42, 0);
    crown.rotation.z = -0.2;
    crown.add(mesh(CYLINDER, crownPurple, { s: [0.16, 0.08, 0.16] }));
    [-1, 0, 1].forEach((i) =>
      crown.add(mesh(CONE, crownPurple, { p: [0, 0.1, i * 0.1], s: [0.05, 0.12, 0.05] })),
    );
    crown.add(
      mesh(SPHERE, material('#FFD95A', { em: '#FFD95A', ei: 0.3 }), {
        p: [0.12, 0.02, 0],
        s: [0.03, 0.03, 0.03],
      }),
    );
    body.add(crown);

    const wingMaterial = material('#DFF2FF', { op: 0.72, r: 0.1 });
    wingMaterial.side = THREE.DoubleSide;
    const wingShape = new THREE.CircleGeometry(1, 24);
    bee.wings = [-1, 1].map((side) => {
      const wing = new THREE.Group();
      wing.position.set(-0.05, 0.34, side * 0.12);
      wing.rotation.x = side * 0.5;
      wing.add(mesh(wingShape, wingMaterial, { p: [-0.08, 0.24, 0], s: [0.18, 0.3, 1], sh: 0 }));
      bee.add(wing);
      return wing;
    });
    bee.body = body;
    return bee;
  }

  window.Models3D = { SPHERE, CYLINDER, CONE, materials, color, material, roundedBox, mesh, makeBee };
})();
