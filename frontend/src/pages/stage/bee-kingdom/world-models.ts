/* The models of a world of stage 2, as stage-2.js built them: the creatures, the nectar, the platforms, the decor
   of each theme, the checkpoint flower, the hive and the boss cloud. Units: one tile = 1; y up */
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Points,
  PointsMaterial,
  sRGBEncoding,
  SphereGeometry,
  TorusGeometry,
  type Mesh,
} from 'three';
import { Cell } from './kingdom-game.ts';
import type { Disposer, ThreeKit } from './three-kit.ts';
import { COLUMNS, ROWS, type CreatureKind, type PlatformLayout, type WorldLayout } from './worlds.ts';

/** What a world's models need: the kit, and who keeps what is made for this world only */
export interface Workshop {
  kit: ThreeKit;
  owner: Disposer;
}

/* ===== The sky ===== */

/** A sky: a gradient from `top` through `middle` to `bottom` */
export function skyTexture(owner: Disposer, top: string, middle: string, bottom: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, top);
    gradient.addColorStop(0.6, middle);
    gradient.addColorStop(1, bottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 2, 256);
  }
  const texture = owner.track(new CanvasTexture(canvas));
  texture.encoding = sRGBEncoding;
  return texture;
}

/* ===== The creatures ===== */

/** A creature: its body bobs, and a fly's wings or a ladybird's legs move */
export interface CreatureModel {
  group: Group;
  body: Group;
  wings: Group[];
  legs: Mesh[];
}

export function creatureModel({ kit, owner }: Workshop, kind: CreatureKind): CreatureModel {
  const { sphere, cylinder } = kit;
  const mat = kit.material.bind(kit);
  const mesh = kit.mesh.bind(kit);
  const body = new Group();
  const model: CreatureModel = { group: new Group(), body, wings: [], legs: [] };
  model.group.add(body);
  if (kind === 'lady') {
    body.add(mesh(sphere, mat('#E0413C'), { p: [0, 0.05, 0], s: [0.48, 0.36, 0.4] }));
    body.add(
      mesh(owner.track(new BoxGeometry(0.9, 0.02, 0.02)), mat('#231F36'), { p: [0, 0.41, 0], sh: false }),
    );
    for (const p of [
      [-0.2, 0.3, 0.2],
      [0.12, 0.33, -0.18],
      [-0.05, 0.22, 0.33],
      [0.2, 0.2, 0.3],
      [-0.25, 0.18, -0.3],
    ] as const)
      body.add(mesh(sphere, mat('#231F36'), { p, s: [0.07, 0.05, 0.07], sh: false }));
    body.add(mesh(sphere, mat('#231F36'), { p: [0.42, 0.02, 0], s: [0.2, 0.18, 0.2] }));
    for (const p of [
      [0.52, 0.08, 0.08],
      [0.52, 0.08, -0.08],
    ] as const)
      body.add(mesh(sphere, mat('#ffffff'), { p, s: [0.05, 0.05, 0.05], sh: false }));
    model.legs = [-0.2, 0, 0.2].map((x) => {
      const leg = mesh(cylinder, mat('#231F36'), { p: [x, -0.28, 0], s: [0.03, 0.18, 0.03] });
      body.add(leg);
      return leg;
    });
  } else if (kind === 'snail') {
    body.add(mesh(sphere, mat('#8FEAC9'), { p: [0.05, -0.24, 0], s: [0.5, 0.14, 0.17] }));
    body.add(
      mesh(owner.track(new TorusGeometry(0.22, 0.16, 14, 30)), mat('#FF9F1C'), { p: [-0.05, 0.12, 0] }),
    );
    body.add(mesh(sphere, mat('#FFB547'), { p: [-0.05, 0.12, 0], s: [0.16, 0.16, 0.2] }));
    for (const p of [
      [0.42, 0.18, 0.06],
      [0.42, 0.18, -0.06],
    ] as const) {
      body.add(mesh(cylinder, mat('#8FEAC9'), { p, s: [0.025, 0.24, 0.025], r: [0, 0, -0.3] }));
      body.add(
        mesh(sphere, mat('#231F36'), {
          p: [p[0] + 0.05, p[1] + 0.13, p[2]],
          s: [0.04, 0.04, 0.04],
          sh: false,
        }),
      );
    }
  } else {
    body.add(mesh(cylinder, mat('#231F36'), { s: [0.06, 0.5, 0.06], r: [0, 0, Math.PI / 2] }));
    body.add(mesh(sphere, mat('#231F36'), { p: [0.27, 0, 0], s: [0.08, 0.08, 0.08] }));
    const wing = owner.track(new CircleGeometry(1, 20));
    model.wings = [-1, 1].map((side) => {
      const pair = new Group();
      const front = mesh(wing, mat('#8A6EE8', { r: 0.3 }), {
        p: [0.1, 0, side * 0.38],
        s: [0.36, 0.45, 1],
        r: [Math.PI / 2, 0, 0],
      });
      const back = mesh(wing, mat('#4D7CFF', { r: 0.3 }), {
        p: [-0.18, 0, side * 0.28],
        s: [0.24, 0.3, 1],
        r: [Math.PI / 2, 0, 0],
      });
      /* As on the old page, which changed the shared materials */
      front.material.side = DoubleSide;
      back.material.side = DoubleSide;
      pair.add(front, back);
      body.add(pair);
      return pair;
    });
  }
  return model;
}

/** A drop of nectar */
export function dropModel({ kit }: Workshop): Group {
  const drop = new Group();
  const honey = kit.material('#FFC93C', { em: '#FFB000', ei: 0.35, r: 0.2 });
  drop.add(kit.mesh(kit.sphere, honey, { s: [0.16, 0.16, 0.16] }));
  drop.add(kit.mesh(kit.cone, honey, { p: [0, 0.17, 0], s: [0.115, 0.22, 0.115] }));
  return drop;
}

/** A honey jar */
export function jarModel({ kit }: Workshop): Group {
  const jar = new Group();
  jar.add(kit.mesh(kit.cylinder, kit.material('#FF9F1C', { op: 0.85, r: 0.15 }), { s: [0.24, 0.4, 0.24] }));
  jar.add(kit.mesh(kit.cylinder, kit.material('#8A6EE8'), { p: [0, 0.24, 0], s: [0.26, 0.08, 0.26] }));
  jar.add(
    kit.mesh(kit.sphere, kit.material('#8A6EE8', { em: '#8A6EE8', ei: 0.4 }), {
      p: [0, 0, 0.25],
      s: [0.09, 0.08, 0.03],
      sh: false,
    }),
  );
  return jar;
}

/* ===== The ground ===== */

/** The colours of a garden; the night and the boss's world are gardens in other colours */
interface GardenColours {
  dirt: string;
  grass: string;
  hill1: string;
  hill2: string;
  bush: string;
  glow: boolean;
}
const GARDEN: GardenColours = {
  dirt: '#C98A55',
  grass: '#2ED39A',
  hill1: '#8EE6BF',
  hill2: '#6FD9AA',
  bush: '#22C58A',
  glow: false,
};
const NIGHT_GARDEN: GardenColours = {
  dirt: '#4A3A6A',
  grass: '#2B6F86',
  hill1: '#26346A',
  hill2: '#1E2A5A',
  bush: '#1F5A6E',
  glow: true,
};
export const BOSS_GARDEN: GardenColours = {
  dirt: '#8A6A9A',
  grass: '#B39DFF',
  hill1: '#6E5A9E',
  hill2: '#5A4A8A',
  bush: '#7E6AC8',
  glow: false,
};

/** Hills behind, then on each roof earth, grass, flowers and bushes */
export function gardenDecor(root: Group, { kit, owner }: Workshop, layout: WorldLayout, colours = GARDEN) {
  const { sphere, cylinder } = kit;
  const mat = kit.material.bind(kit);
  const mesh = kit.mesh.bind(kit);
  for (let i = 0; i < 26; i++) {
    const x = i * 9 + ((i * 37) % 7);
    const r = 6 + ((i * 13) % 5);
    root.add(
      mesh(sphere, mat(i % 2 ? colours.hill1 : colours.hill2, { r: 0.6 }), {
        p: [x, -14, -14 - (i % 3) * 5],
        s: [r, r * 0.8, r],
        sh: false,
      }),
    );
  }
  for (const [start, end, roof] of layout.buildings) {
    const width = end - start + 1;
    const middle = start + width / 2;
    root.add(
      mesh(kit.roundedBox(owner, width, 6, 3.2, 0.22), mat(colours.dirt), { p: [middle, -(roof + 3.1), 0] }),
    );
    root.add(
      mesh(kit.roundedBox(owner, width + 0.08, 0.5, 3.36, 0.2), mat(colours.grass), {
        p: [middle, -(roof + 0.2), 0],
      }),
    );
    for (let i = start; i <= end; i++) {
      if ((i * 7) % 5 === 0) {
        const petal = ['#8A6EE8', '#4D7CFF', '#8A6EE8', '#FFFFFF', '#FFD95A'][i % 5] ?? '#FFFFFF';
        const flower = new Group();
        flower.add(mesh(cylinder, mat('#1C8379'), { p: [0, 0.22, 0], s: [0.03, 0.44, 0.03] }));
        for (const k of [0, 1, 2, 3, 4])
          flower.add(
            mesh(sphere, mat(petal, colours.glow ? { em: petal, ei: 0.7 } : {}), {
              p: [Math.cos(k * 1.26) * 0.1, 0.48, Math.sin(k * 1.26) * 0.1],
              s: [0.08, 0.05, 0.08],
              sh: false,
            }),
          );
        flower.add(mesh(sphere, mat('#FFD95A'), { p: [0, 0.5, 0], s: [0.06, 0.05, 0.06], sh: false }));
        flower.position.set(i + 0.5, -(roof - 0.05), 1.1 + ((i * 13) % 3) * 0.15);
        root.add(flower);
      }
      if ((i * 11) % 9 === 0) {
        const bush = new Group();
        for (const [x, y, z, size] of [
          [0, 0.2, 0, 0.42],
          [0.35, 0.12, 0.1, 0.3],
          [-0.32, 0.1, -0.05, 0.28],
        ] as const)
          bush.add(mesh(sphere, mat(colours.bush), { p: [x, y, z], s: [size, size * 0.85, size] }));
        bush.position.set(i + 0.5, -(roof - 0.05), -1.1);
        root.add(bush);
      }
    }
  }
}

/** Towers far behind, and each roof a building with windows, chimneys, antennas and boxes */
export function cityDecor(root: Group, { kit, owner }: Workshop, layout: WorldLayout) {
  const mat = kit.material.bind(kit);
  const mesh = kit.mesh.bind(kit);
  const walls = ['#FF9DB8', '#9FB4FF', '#B9A0FF', '#7FE0C0', '#FFC98A', '#FFAFD6'];
  const windowShape = kit.roundedBox(owner, 0.5, 0.62, 0.12, 0.08);
  const lit = mat('#FFF3C4', { em: '#FFE08A', ei: 0.35 });
  const dark = mat('#5E6390');
  for (let i = 0; i < 40; i++) {
    const height = 12 + ((i * 37) % 16);
    const width = 4 + ((i * 13) % 5);
    const z = -26 - (i % 3) * 6;
    root.add(
      mesh(
        kit.roundedBox(owner, width, height, width, 0.5),
        mat(['#A99BE6', '#8FA9F2', '#E99DC2', '#7FD6BC', '#F2B88A'][i % 5] ?? '#A99BE6', { r: 0.7 }),
        { p: [i * 5.6 + ((i * 29) % 5), -16 + height / 2, z], sh: false },
      ),
    );
  }
  layout.buildings.forEach(([start, end, roof], i) => {
    const width = end - start + 1;
    const middle = start + width / 2;
    const height = 16;
    root.add(
      mesh(kit.roundedBox(owner, width - 0.1, height, 3, 0.25), mat(walls[i % walls.length] ?? '#FF9DB8'), {
        p: [middle, -(roof + height / 2), 0],
      }),
    );
    root.add(
      mesh(kit.roundedBox(owner, width + 0.1, 0.32, 3.3, 0.12), mat('#6E73A8'), {
        p: [middle, -(roof + 0.16), 0],
      }),
    );
    for (let x = start + 1; x < end; x += 2)
      for (let k = 1; k <= 4; k++)
        root.add(
          mesh(windowShape, (x * 3 + k) % 5 ? lit : dark, {
            p: [x + 0.5, -(roof + 0.4 + k * 1.3), 1.52],
            sh: false,
          }),
        );
    if (width > 8) {
      root.add(
        mesh(kit.cylinder, mat('#9AA0C8'), { p: [start + 2.5, -(roof - 0.7), -1], s: [0.55, 1.4, 0.55] }),
      );
      root.add(
        mesh(kit.cone, mat('#6E73A8'), { p: [start + 2.5, -(roof - 1.65), -1], s: [0.62, 0.5, 0.62] }),
      );
    }
    if (i % 2) {
      const antenna = new Group();
      antenna.add(mesh(kit.cylinder, mat('#5E6390'), { p: [0, 0.9, 0], s: [0.04, 1.8, 0.04] }));
      antenna.add(
        mesh(kit.sphere, mat('#8A6EE8', { em: '#8A6EE8', ei: 0.6 }), {
          p: [0, 1.85, 0],
          s: [0.09, 0.09, 0.09],
          sh: false,
        }),
      );
      antenna.position.set(end - 1.5, -roof, -1.1);
      root.add(antenna);
    }
    if (width > 6)
      root.add(
        mesh(kit.roundedBox(owner, 1.1, 0.7, 0.8, 0.1), mat('#E9EAF5'), {
          p: [middle + 1, -(roof - 0.35), -1.1],
        }),
      );
  });
}

/** What the night adds that moves: the moon, the stars, the fireflies and the mushrooms */
export interface NightDecor {
  moon: Group;
  stars: Points;
  fireflies: Mesh[];
  mushrooms: Group[];
}

export function nightDecor(
  root: Group,
  workshop: Workshop,
  layout: WorldLayout,
  grid: readonly (readonly Cell[])[],
  random: () => number,
): NightDecor {
  const { kit, owner } = workshop;
  const mat = kit.material.bind(kit);
  const mesh = kit.mesh.bind(kit);
  gardenDecor(root, workshop, layout, NIGHT_GARDEN);
  const moon = new Group();
  moon.add(mesh(kit.sphere, mat('#FFF3C4', { em: '#FFF0B0', ei: 1 }), { s: [3.2, 3.2, 3.2], sh: false }));
  moon.position.set(0, 6, -40);
  root.add(moon);
  const positions: number[] = [];
  for (let i = 0; i < 700; i++) positions.push(random() * 240 - 15, random() * 34 - 18, -45 - random() * 8);
  const starShape = owner.track(new BufferGeometry());
  starShape.setAttribute('position', new Float32BufferAttribute(positions, 3));
  const stars = new Points(
    starShape,
    owner.track(new PointsMaterial({ color: 0xffffff, size: 0.22, sizeAttenuation: true })),
  );
  root.add(stars);
  const fireflies: Mesh[] = [];
  for (let i = 0; i < 46; i++) {
    const firefly = mesh(kit.smallSphere, mat('#D8FF6B', { em: '#C8FF4D', ei: 1.4 }), {
      s: [0.07, 0.07, 0.07],
      sh: false,
    });
    firefly.userData = { x: i * 4.6 + ((i * 7) % 3), y: -(7 + (i % 4)), z: -1 + (i % 3) * 0.9, p: i };
    root.add(firefly);
    fireflies.push(firefly);
  }
  const cap = owner.track(new SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2));
  const mushrooms: Group[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLUMNS; c++)
      if (grid[r]?.[c] === Cell.Mushroom) {
        const mushroom = new Group();
        mushroom.add(mesh(kit.cylinder, mat('#F3E6FF'), { p: [0, -0.25, 0], s: [0.16, 0.5, 0.16] }));
        mushroom.add(
          mesh(cap, mat('#FF5CA8', { em: '#FF3D96', ei: 0.55 }), { p: [0, -0.05, 0], s: [0.62, 0.5, 0.62] }),
        );
        for (const [x, y, z] of [
          [0.25, 0.25, 0.3],
          [-0.28, 0.2, 0.28],
          [0, 0.38, 0.2],
        ] as const)
          mushroom.add(
            mesh(kit.sphere, mat('#FFFFFF', { em: '#FFFFFF', ei: 0.6 }), {
              p: [x, y - 0.05, z],
              s: [0.08, 0.05, 0.08],
              sh: false,
            }),
          );
        mushroom.position.set(c + 0.5, -(r + 0.5) + 0.05, 0);
        root.add(mushroom);
        mushrooms.push(mushroom);
      }
  return { moon, stars, fireflies, mushrooms };
}

/** A cable car (along x) with its cable, or a lift (along y) with its rails */
export function platformModel(root: Group, { kit, owner }: Workshop, platform: PlatformLayout): Group {
  const mat = kit.material.bind(kit);
  const mesh = kit.mesh.bind(kit);
  const model = new Group();
  const width = platform.width;
  if (platform.axis === 'x') {
    model.add(mesh(kit.roundedBox(owner, width, 1, 1.8, 0.25), mat('#FF5C8D'), { p: [width / 2, -0.58, 0] }));
    model.add(
      mesh(kit.roundedBox(owner, width + 0.1, 0.16, 1.9, 0.07), mat('#FFD95A'), { p: [width / 2, -0.08, 0] }),
    );
    for (let k = 0; k < Math.floor(width) - 1; k++)
      model.add(
        mesh(kit.roundedBox(owner, 0.55, 0.42, 0.1, 0.08), mat('#DFF2FF', { r: 0.1 }), {
          p: [1 + k, -0.6, 0.92],
          sh: false,
        }),
      );
    model.add(mesh(kit.cylinder, mat('#5E6390'), { p: [width / 2, 0.7, 0], s: [0.05, 1.4, 0.05] }));
    model.add(mesh(kit.sphere, mat('#5E6390'), { p: [width / 2, 1.4, 0], s: [0.16, 0.16, 0.16] }));
    const span = platform.to - platform.c + width + 6;
    root.add(
      mesh(kit.cylinder, mat('#5E6390'), {
        p: [platform.c + (platform.to - platform.c + width) / 2, -platform.r + 1.4, 0],
        s: [0.03, span, 0.03],
        r: [0, 0, Math.PI / 2],
        sh: false,
      }),
    );
  } else {
    model.add(
      mesh(kit.roundedBox(owner, width, 0.3, 1.6, 0.1), mat('#FFD95A'), { p: [width / 2, -0.15, 0] }),
    );
    for (const x of [0.12, width - 0.12])
      model.add(mesh(kit.cylinder, mat('#5E6390'), { p: [x, 4, 0], s: [0.04, 8, 0.04], sh: false }));
    model.add(
      mesh(kit.roundedBox(owner, width, 0.12, 0.1, 0.04), mat('#8A6EE8'), { p: [width / 2, 0.5, 0.75] }),
    );
  }
  root.add(model);
  return model;
}

/** The checkpoint flower: its petals are grey until QueenB passes it */
export interface CheckpointModel {
  flower: Group;
  head: Group;
  petals: Mesh[];
}

export function checkpointModel({ kit }: Workshop, cityOrNight: boolean): CheckpointModel {
  const mat = kit.material.bind(kit);
  const mesh = kit.mesh.bind(kit);
  const flower = new Group();
  const head = new Group();
  /* A city's or a night's: a lamp post with a ring of lights; a garden's: a sunflower */
  flower.add(
    cityOrNight
      ? mesh(kit.cylinder, mat('#5E6390'), { p: [0, 1.1, 0], s: [0.07, 2.2, 0.07] })
      : mesh(kit.cylinder, mat('#1C8379'), { p: [0, 1, 0], s: [0.06, 2, 0.06] }),
  );
  head.position.y = cityOrNight ? 2.3 : 2.1;
  const ring = cityOrNight ? 0.32 : 0.36;
  const petals = Array.from({ length: 12 }, (_, k) => {
    const p = [Math.cos(k * 0.52) * ring, Math.sin(k * 0.52) * ring, 0] as const;
    const petal = mesh(
      kit.sphere,
      mat('#C8C8C8'),
      cityOrNight ? { p, s: [0.07, 0.07, 0.07], sh: false } : { p, s: [0.15, 0.09, 0.05] },
    );
    head.add(petal);
    return petal;
  });
  head.add(
    cityOrNight
      ? mesh(kit.sphere, mat('#FFF3C4', { em: '#FFE08A', ei: 0.5 }), { s: [0.17, 0.17, 0.17] })
      : mesh(kit.sphere, mat('#8B5A2B'), { s: [0.24, 0.24, 0.1] }),
  );
  flower.add(head);
  return { flower, head, petals };
}

/** The hive: four rings and a door */
export function hiveModel({ kit, owner }: Workshop): Group {
  const hive = new Group();
  [
    [0, 1.1, 1.25],
    [0, 2.2, 1.1],
    [0, 3.15, 0.85],
    [0, 3.9, 0.55],
  ].forEach(([x = 0, y = 0, r = 1], i) =>
    hive.add(
      kit.mesh(owner.track(new TorusGeometry(r, 0.34, 16, 40)), kit.material(i % 2 ? '#FFB13B' : '#FFD95A'), {
        p: [x, y, 0],
        r: [Math.PI / 2, 0, 0],
      }),
    ),
  );
  hive.add(kit.mesh(kit.sphere, kit.material('#FFC93C'), { p: [0, 2.2, 0], s: [1.1, 1.8, 1.1] }));
  hive.add(
    kit.mesh(kit.sphere, kit.material('#4A2C14'), { p: [0, 1.15, 1.05], s: [0.4, 0.45, 0.2], sh: false }),
  );
  return hive;
}

/** A cloud far behind */
export function cloudModel({ kit }: Workshop): Group {
  const cloud = new Group();
  for (const [x, y, z, r] of [
    [0, 0, 0, 1.2],
    [1.1, 0.2, 0, 0.9],
    [-1, -0.1, 0, 0.85],
    [0.4, 0.6, 0, 0.8],
  ] as const)
    cloud.add(
      kit.mesh(kit.sphere, kit.material('#FFFFFF', { r: 0.7 }), {
        p: [x, y, z],
        s: [r, r * 0.75, r],
        sh: false,
      }),
    );
  return cloud;
}

/** The blocks of a world: crates of honey; in the city, boxes with a stripe */
export function blockModels(
  root: Group,
  { kit, owner }: Workshop,
  layout: WorldLayout,
  grid: readonly (readonly Cell[])[],
) {
  const city = layout.theme === 'city';
  const night = layout.theme === 'night';
  const box = kit.roundedBox(owner, 0.94, 0.94, 1.4, 0.16);
  const cell = owner.track(new CylinderGeometry(0.22, 0.22, 0.06, 6));
  const stripe = owner.track(new BoxGeometry(0.6, 0.14, 0.06));
  const colour = city ? '#7C8CFF' : night ? '#6B5BD6' : layout.theme === 'boss' ? '#9C8CE8' : '#FFA531';
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLUMNS; c++)
      if (grid[r]?.[c] === Cell.Block) {
        const block = new Group();
        block.add(kit.mesh(box, kit.material(colour, night ? { em: '#3A2A9A', ei: 0.3 } : {}), {}));
        block.add(
          city
            ? kit.mesh(stripe, kit.material('#FFD95A'), { p: [0, 0, 0.71], sh: false })
            : kit.mesh(cell, kit.material('#FFD23F'), { p: [0, 0, 0.71], r: [Math.PI / 2, 0, 0], sh: false }),
        );
        block.position.set(c + 0.5, -(r + 0.5), 0);
        root.add(block);
      }
}

/* ===== The boss ===== */

/** A lightning strike: the ring that warns where it falls, and the bolt */
export interface ZapModel {
  group: Group;
  ring: Mesh;
  bolt: Mesh;
}

export interface BossModel {
  group: Group;
  puffs: Mesh[];
  brows: Mesh[];
  mouth: Mesh;
  rain: Mesh[];
  rainbow: Group;
  zaps: ZapModel[];
  orbs: Mesh[];
}

/** The cloud, its face and rain; the rainbow after it is beaten; its lightning and the lights sent to it */
export function bossModel(root: Group, { kit, owner }: Workshop): BossModel {
  const mat = kit.material.bind(kit);
  const mesh = kit.mesh.bind(kit);
  const group = new Group();
  const body = new Group();
  group.add(body);
  const puffs = (
    [
      [0, 0, 0, 1.9],
      [1.7, 0.2, 0, 1.4],
      [-1.7, 0.1, 0, 1.45],
      [0.9, 0.95, 0.2, 1.25],
      [-0.9, 0.9, 0.1, 1.2],
      [2.8, -0.3, 0, 0.95],
      [-2.8, -0.35, 0, 0.95],
    ] as const
  ).map(([x, y, z, r]) => {
    const puff = mesh(kit.sphere, mat('#B8B0D8', { r: 0.6 }), { p: [x, y, z], s: [r, r * 0.82, r] });
    body.add(puff);
    return puff;
  });
  for (const [x, y] of [
    [-0.6, 0.1],
    [0.6, 0.1],
  ] as const) {
    body.add(mesh(kit.sphere, mat('#231F36'), { p: [x, y, 1.62], s: [0.26, 0.32, 0.12], sh: false }));
    body.add(
      mesh(kit.sphere, mat('#ffffff'), { p: [x + 0.08, y + 0.1, 1.72], s: [0.07, 0.07, 0.04], sh: false }),
    );
  }
  const brow = kit.roundedBox(owner, 0.55, 0.12, 0.1, 0.04);
  const brows = [-1, 1].map((side) => {
    const each = mesh(brow, mat('#231F36'), {
      p: [side * 0.6, 0.55, 1.68],
      r: [0, 0, side * 0.35],
      sh: false,
    });
    body.add(each);
    return each;
  });
  const mouth = mesh(owner.track(new TorusGeometry(0.35, 0.07, 8, 20, Math.PI)), mat('#231F36'), {
    p: [0, -0.55, 1.66],
    sh: false,
  });
  body.add(mouth);
  const rain = Array.from({ length: 26 }, (_, i) => {
    const drop = mesh(kit.cylinder, mat('#9FC3FF', { op: 0.7 }), { s: [0.025, 0.35, 0.025], sh: false });
    drop.userData = { o: i };
    group.add(drop);
    return drop;
  });
  const rainbow = new Group();
  ['#8A6EE8', '#FF9F1C', '#FFD95A', '#3FC0B2', '#26A396', '#8A6EE8'].forEach((colour, i) =>
    rainbow.add(
      mesh(
        owner.track(new TorusGeometry(6 - i * 0.38, 0.2, 8, 48, Math.PI)),
        mat(colour, { em: colour, ei: 0.35 }),
        {
          sh: false,
        },
      ),
    ),
  );
  rainbow.visible = false;
  rainbow.position.set(16, -11, -4);
  root.add(rainbow);
  const zaps = [0, 1].map((): ZapModel => {
    const ring = mesh(
      owner.track(new TorusGeometry(0.8, 0.09, 8, 30)),
      mat('#FFE14D', { em: '#FFD000', ei: 1 }),
      {
        r: [Math.PI / 2, 0, 0],
        sh: false,
      },
    );
    const bolt = mesh(kit.cylinder, mat('#FFF7C2', { em: '#FFF0A0', ei: 1.5 }), {
      s: [0.12, 12, 0.12],
      sh: false,
    });
    const zap = new Group();
    zap.add(ring, bolt);
    zap.visible = false;
    root.add(zap);
    return { group: zap, ring, bolt };
  });
  const orbs = [0, 1, 2, 3, 4, 5].map(() => {
    const orb = mesh(kit.sphere, mat('#FFE14D', { em: '#FFD000', ei: 1.2 }), {
      s: [0.22, 0.22, 0.22],
      sh: false,
    });
    orb.visible = false;
    root.add(orb);
    return orb;
  });
  root.add(group);
  return { group, puffs, brows, mouth, rain, rainbow, zaps, orbs };
}
