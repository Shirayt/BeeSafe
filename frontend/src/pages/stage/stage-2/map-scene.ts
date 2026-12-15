/* The world map of stage 2 in 3D, as buildMap(), refreshMap() and render() in stage-2.js made and moved it: an
   island with the four worlds on a path, a lock on each world not open yet, and QueenB over the one chosen */
import {
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  TorusGeometry,
  type Mesh,
  type Texture,
} from 'three';
import { BeeModel, type BeePictures } from './bee-model.ts';
import type { Disposer, ThreeKit } from './three-kit.ts';
import { linearColor } from './three-kit.ts';
import { BEE_HEIGHT } from './world-scene.ts';
import type { WorldIndex } from './worlds.ts';

/** Where each world stands on the island (x, z) */
const SPOTS = [
  [-6, 2.5],
  [-2, -2.5],
  [2.5, 2],
  [6.2, -1.8],
] as const;

interface WorldSpot {
  group: Group;
  pedestal: Mesh;
  lock: Group | null;
}

export class MapScene {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(42, 16 / 9, 0.1, 100);
  private readonly kit: ThreeKit;
  private readonly spots: WorldSpot[];
  private readonly bee: BeeModel;

  /** `sky`: the garden's sky. What it makes, `owner` keeps */
  constructor(kit: ThreeKit, owner: Disposer, sky: Texture) {
    this.kit = kit;
    const mat = kit.material.bind(kit);
    const mesh = kit.mesh.bind(kit);
    const { scene } = this;
    scene.background = sky;
    scene.fog = new Fog(linearColor('#D8ECFF'), 25, 60);
    scene.add(new HemisphereLight(linearColor('#FFFBEA'), linearColor('#7FD3B0'), 0.8));
    const light = new DirectionalLight(linearColor('#fff'), 1);
    light.position.set(6, 14, 8);
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    Object.assign(light.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 });
    scene.add(light);

    /* The sea, the island and the path */
    scene.add(
      mesh(owner.track(new CylinderGeometry(30, 30, 0.4, 64)), mat('#7FC8FF', { r: 0.15 }), {
        p: [0, -1.2, 0],
        sh: false,
      }),
    );
    scene.add(mesh(owner.track(new CylinderGeometry(9, 9.4, 1.6, 64)), mat('#C98A55'), { p: [0, -0.6, 0] }));
    scene.add(mesh(owner.track(new CylinderGeometry(9.1, 9.1, 0.5, 64)), mat('#2ED39A'), { p: [0, 0.3, 0] }));
    for (let i = 0; i < SPOTS.length - 1; i++) {
      const [a, b] = SPOTS[i] ?? [0, 0];
      const [c, e] = SPOTS[i + 1] ?? [0, 0];
      for (let s = 0.15; s < 0.9; s += 0.14)
        scene.add(
          mesh(kit.cylinder, mat('#FFF0C8'), {
            p: [a + (c - a) * s, 0.58, b + (e - b) * s],
            s: [0.22, 0.06, 0.22],
          }),
        );
    }

    /* The worlds: a flower, towers, the hive under the moon, and the cloud */
    this.spots = SPOTS.map(([x, z], i) => {
      const group = new Group();
      group.position.set(x, 0.55, z);
      const pedestal = mesh(kit.cylinder, mat(i === 0 ? '#FFD95A' : '#E6E0F0'), {
        p: [0, 0.25, 0],
        s: [1, 0.5, 1],
      });
      group.add(pedestal);
      if (i === 0) {
        for (let k = 0; k < 6; k++)
          group.add(
            mesh(kit.sphere, mat('#8A6EE8'), {
              p: [Math.cos(k) * 0.38, 1.1, Math.sin(k) * 0.38],
              s: [0.18, 0.12, 0.18],
            }),
          );
        group.add(mesh(kit.cylinder, mat('#1C8379'), { p: [0, 0.75, 0], s: [0.05, 0.5, 0.05] }));
        group.add(mesh(kit.sphere, mat('#FFD95A'), { p: [0, 1.12, 0], s: [0.18, 0.12, 0.18] }));
      } else if (i === 1) {
        for (const [bx, bz, w, h] of [
          [-0.3, 0, 0.35, 1.2],
          [0.25, 0.15, 0.3, 0.9],
          [0.1, -0.25, 0.28, 1.5],
        ] as const)
          group.add(mesh(kit.roundedBox(owner, w, h, w, 0.06), mat('#B7C3E8'), { p: [bx, 0.5 + h / 2, bz] }));
      } else if (i === 2) {
        group.add(mesh(kit.sphere, mat('#FFB13B'), { p: [0, 1, 0], s: [0.45, 0.6, 0.45] }));
        group.add(
          mesh(kit.sphere, mat('#FFFBEA', { em: '#FFFBEA', ei: 0.6 }), {
            p: [0.5, 1.8, 0],
            s: [0.18, 0.18, 0.18],
          }),
        );
      } else {
        for (const [px, py, pz, r] of [
          [0, 1.1, 0, 0.45],
          [0.4, 1, 0.1, 0.35],
          [-0.4, 1, 0, 0.35],
        ] as const)
          group.add(mesh(kit.sphere, mat('#6E6A8A'), { p: [px, py, pz], s: [r, r * 0.75, r] }));
      }
      let lock: Group | null = null;
      if (i > 0) {
        lock = new Group();
        lock.add(mesh(kit.roundedBox(owner, 0.36, 0.3, 0.16, 0.05), mat('#FFD95A'), {}));
        lock.add(
          mesh(owner.track(new TorusGeometry(0.11, 0.035, 8, 16, Math.PI)), mat('#9AA0B5', { r: 0.2 }), {
            p: [0, 0.15, 0],
          }),
        );
        lock.position.set(0, 2.1, 0);
        group.add(lock);
      }
      scene.add(group);
      return { group, pedestal, lock };
    });

    /* Trees around */
    for (let i = 0; i < 10; i++) {
      const tree = new Group();
      const a = i * 0.63;
      const r = 7 + (i % 3);
      tree.add(mesh(kit.cylinder, mat('#8B5A2B'), { p: [0, 0.5, 0], s: [0.1, 1, 0.1] }));
      tree.add(
        mesh(kit.sphere, mat(i % 2 ? '#22C58A' : '#1C8379'), { p: [0, 1.25, 0], s: [0.5, 0.55, 0.5] }),
      );
      tree.position.set(Math.cos(a) * r, 0.55, Math.sin(a) * r * 0.75);
      scene.add(tree);
    }

    this.bee = new BeeModel(owner, BEE_HEIGHT);
    this.bee.scale.setScalar(1.6);
    scene.add(this.bee);
  }

  setPictures(pictures: BeePictures) {
    this.bee.setPictures(pictures);
  }

  /** The open worlds: no lock, and a golden pedestal */
  showOpen(isOpen: (world: WorldIndex) => boolean) {
    this.spots.forEach(({ pedestal, lock }, i) => {
      const open = isOpen(i as WorldIndex);
      if (lock) lock.visible = !open;
      pedestal.material = this.kit.material(open ? '#FFD95A' : '#E6E0F0');
    });
  }

  /** At time `t` (in steps), with world `chosen` chosen: the camera sways, QueenB flies over to it */
  update(t: number, chosen: WorldIndex) {
    const a = t / 400;
    this.camera.position.set(Math.sin(a) * 3, 11, 15 + Math.cos(a) * 2);
    this.camera.lookAt(0, 0, 0);
    const [x, z] = SPOTS[chosen];
    const { bee } = this;
    bee.position.x += (x - bee.position.x) * 0.07;
    bee.position.z += (z + 0.4 - bee.position.z) * 0.07;
    bee.position.y = 3.6 + Math.sin(t / 14) * 0.25;
    bee.rotation.y = -0.6 + Math.sin(t / 60) * 0.3;
    this.spots.forEach(({ group, lock }, i) => {
      if (lock) lock.rotation.y = t / 40;
      if (i === chosen) group.rotation.y = Math.sin(t / 50) * 0.2;
    });
  }
}
