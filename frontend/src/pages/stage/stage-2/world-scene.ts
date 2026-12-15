/* One world of stage 2 in 3D, as buildWorld() and render() in stage-2.js made and moved it: built when a world
   starts, moved on every frame of the screen from the game, and disposed of when the next world is built */
import {
  Group,
  PointLight,
  type Color,
  type DirectionalLight,
  type Fog,
  type HemisphereLight,
  type Mesh,
  type PerspectiveCamera,
  type Scene,
  type Texture,
} from 'three';
import { ORB_STEPS, ZAP_STRIKE, type CloudBoss } from './cloud-boss.ts';
import type { KingdomGame } from './kingdom-game.ts';
import { BeeModel, type BeePictures } from './bee-model.ts';
import { Disposer, linearColor, type ThreeKit } from './three-kit.ts';
import {
  blockModels,
  BOSS_GARDEN,
  bossModel,
  checkpointModel,
  cityDecor,
  cloudModel,
  creatureModel,
  dropModel,
  gardenDecor,
  hiveModel,
  jarModel,
  nightDecor,
  platformModel,
  type BossModel,
  type CheckpointModel,
  type CreatureModel,
  type NightDecor,
  type Workshop,
} from './world-models.ts';
import { COLUMNS, TILE, type CreatureKind, type WorldTheme } from './worlds.ts';

/** QueenB's height in the world */
export const BEE_HEIGHT = 1.55;
/** Specks the world can show at once */
const PARTICLES = 90;
/** Steps after the boss's defeat when the sky turns blue again */
const SKY_CLEARS = 45;

/** The parts of the view a world changes: its sky, its lights and its fog */
export interface Stage {
  scene: Scene & { fog: Fog };
  camera: PerspectiveCamera;
  hemi: HemisphereLight;
  sun: DirectionalLight;
  sky: (theme: WorldTheme) => Texture;
}

/** Where the camera looks, in tiles; it follows QueenB smoothly, from world to world */
export interface Follow {
  x: number;
  y: number;
}

/* Game pixels (y down) to the world's units (y up) */
const X = (x: number) => x / TILE;
const Y = (y: number) => -y / TILE;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

const BOSS_COLOURS = ['#C9C2E8', '#A99FCF', '#8A7FB8', '#6E6399'] as const;

export class WorldScene {
  readonly root = new Group();
  readonly bee: BeeModel;
  readonly theme: WorldTheme;
  /** The stars of the night, hidden when the lens draws */
  readonly stars: NightDecor['stars'] | null = null;
  private readonly owner = new Disposer();
  private readonly kit: ThreeKit;
  private readonly stage: Stage;
  private readonly creatures: CreatureModel[] = [];
  private readonly drops: Group[];
  private readonly jars: Group[];
  private readonly flower: CheckpointModel;
  private readonly hive: Group;
  private readonly platforms: Group[];
  private readonly clouds: Group[] = [];
  private readonly particles: Mesh[] = [];
  private readonly night: NightDecor | null = null;
  private readonly boss: BossModel | null = null;

  constructor(kit: ThreeKit, stage: Stage, game: KingdomGame, pictures: BeePictures | null) {
    this.kit = kit;
    this.stage = stage;
    const { layout, grid } = game;
    const theme = layout.theme;
    this.theme = theme;
    const city = theme === 'city';
    const night = theme === 'night';
    const boss = theme === 'boss';
    const workshop: Workshop = { kit, owner: this.owner };
    const { root } = this;
    stage.scene.add(root);

    /* The sky, the lights and the fog */
    stage.scene.background = stage.sky(theme);
    const { hemi, sun, scene } = stage;
    hemi.intensity = night ? 0.2 : boss ? 0.55 : 0.75;
    setColour(hemi.color, night ? '#8FA8FF' : '#FFFBEA');
    setColour(hemi.groundColor, night ? '#141838' : '#7FD3B0');
    sun.intensity = night ? 0.32 : boss ? 0.75 : 1.05;
    setColour(sun.color, night ? '#9FB4FF' : '#FFFFFF');
    setColour(scene.fog.color, boss ? '#5A4A8A' : night ? '#121A46' : city ? '#E9D6F4' : '#D8ECFF');
    scene.fog.near = night ? 24 : city ? 40 : 30;
    scene.fog.far = night ? 75 : city ? 120 : 80;

    /* The decor */
    if (city) cityDecor(root, workshop, layout);
    else if (night) {
      this.night = nightDecor(root, workshop, layout, grid, game.random);
      this.stars = this.night.stars;
    } else if (boss) {
      gardenDecor(root, workshop, layout, BOSS_GARDEN);
      this.boss = bossModel(root, workshop);
    } else gardenDecor(root, workshop, layout);
    blockModels(root, workshop, layout, grid);
    for (let i = 0; i < 18; i++) {
      const cloud = cloudModel(workshop);
      cloud.position.set(i * 12 + 5, -2 - (i % 3) * 1.4, -12 - (i % 2) * 6);
      cloud.userData = { speed: 0.004 + (i % 3) * 0.002 };
      root.add(cloud);
      this.clouds.push(cloud);
    }

    /* The nectar, the checkpoint, the hive, the platforms and the creatures */
    this.drops = game.drops.map((drop) => {
      const model = dropModel(workshop);
      model.position.set(X(drop.x + 3), Y(drop.y + 4), 0);
      root.add(model);
      return model;
    });
    this.jars = game.jars.map((jar) => {
      const model = jarModel(workshop);
      model.position.set(X(jar.x + 5), Y(jar.y + 5), 0);
      root.add(model);
      return model;
    });
    this.flower = checkpointModel(workshop, city || night);
    this.flower.flower.position.set(X(game.checkpoint.x) + 0.5, -game.roofAt(layout.checkpoint), -0.4);
    root.add(this.flower.flower);
    this.hive = hiveModel(workshop);
    this.hive.position.set(X(game.goal) + 1, -game.roofAt(layout.hive), -0.3);
    root.add(this.hive);
    if (night) {
      const glow = new PointLight(linearColor('#FFC34D'), 2.2, 10);
      glow.position.set(0, 2.5, 2);
      this.hive.add(glow);
    }
    this.platforms = game.platforms.map((platform) => platformModel(root, workshop, platform));
    for (const creature of game.creatures) this.addCreature(creature.kind);

    /* QueenB */
    this.bee = new BeeModel(this.owner, BEE_HEIGHT);
    if (pictures) this.bee.setPictures(pictures);
    root.add(this.bee);
    this.bee.tint(night ? 0.62 : boss ? 0.88 : 1);
    if (night) {
      const light = new PointLight(linearColor('#FFE7A3'), 1.3, 5.5);
      light.position.set(0, 0.4, 1.2);
      this.bee.add(light);
    }

    for (let i = 0; i < PARTICLES; i++) {
      const speck = kit.mesh(kit.smallSphere, kit.material('#FFFFFF'), { s: [0.06, 0.06, 0.06], sh: false });
      speck.visible = false;
      root.add(speck);
      this.particles.push(speck);
    }
  }

  private addCreature(kind: CreatureKind) {
    const model = creatureModel({ kit: this.kit, owner: this.owner }, kind);
    this.root.add(model.group);
    this.creatures.push(model);
  }

  /** Moves everything to where the game is, and the camera after QueenB */
  update(game: KingdomGame, follow: Follow) {
    const { t, player: pl, boss } = game;
    const { camera, sun } = this.stage;
    const mat = this.kit.material.bind(this.kit);

    /* The camera: it jumps when she is far (a fall, a new start), and eases after her. With the boss it looks
       between her and the cloud */
    const bx = X(pl.x + 8);
    const by = Y(pl.y + 9);
    if (!boss && Math.abs(bx - follow.x) > 8) {
      follow.x = bx + 1.5;
      follow.y = clamp(by + 0.8, -9, -3.2);
    }
    if (boss && follow.y < -7.5) follow.y = -6.6;
    follow.x += ((boss ? (bx + boss.x) / 2 : bx + 1.5) - follow.x) * 0.08;
    follow.x = boss ? clamp(follow.x, 8, 23) : clamp(follow.x, 7, COLUMNS - 7);
    const targetY = boss ? -6.6 : clamp(by + 0.8, -9, -3.2);
    follow.y += (targetY - follow.y) * 0.05;
    const portrait = camera.aspect < 1;
    camera.position.set(
      follow.x,
      follow.y + (boss ? 0.9 : 1.3),
      boss ? (portrait ? 19 : 14) : portrait ? 10 : 10.5,
    );
    camera.lookAt(follow.x, follow.y - 0.2, 0);
    sun.position.set(follow.x + 6, follow.y + 14, 10);
    sun.target.position.set(follow.x, follow.y, 0);

    /* QueenB: she blinks while safe, turns to where she goes, leans with her speed and squashes in the air */
    const { bee } = this;
    bee.visible = !(game.safe > 0 && t % 6 < 3);
    bee.setExpression(game.safe > 0 ? 'sad' : 'happy');
    bee.position.set(bx, by, 0.3);
    const turn = pl.face > 0 ? -0.45 : Math.PI + 0.45;
    bee.rotation.y += (turn - bee.rotation.y) * 0.2;
    bee.body.rotation.z = clamp(-pl.vy * 0.06, -0.4, 0.4);
    bee.body.position.y = pl.on ? Math.abs(Math.sin(t / 5)) * 0.04 * Math.abs(pl.vx) : 0;
    const squash = pl.on ? 1 : 1 + Math.min(0.15, Math.abs(pl.vy) * 0.03);
    bee.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));

    /* The creatures. The boss adds creatures as it plays */
    for (let i = this.creatures.length; i < game.creatures.length; i++)
      this.addCreature(game.creatures[i]?.kind ?? 'lady');
    game.creatures.forEach((creature, i) => {
      const model = this.creatures[i];
      if (!model) return;
      const { group } = model;
      if (creature.state === 'gone' && creature.age > 50) {
        group.visible = false;
        return;
      }
      group.visible = true;
      group.position.set(
        X(creature.x + 8),
        Y(creature.y + creature.h / 2) +
          (creature.kind === 'lady' ? 0.05 : creature.kind === 'snail' ? 0.08 : 0),
        0.3,
      );
      const turnTo = creature.dir > 0 ? -0.5 : Math.PI + 0.5;
      group.rotation.y += (turnTo - group.rotation.y) * 0.15;
      model.wings.forEach((wing, j) => (wing.rotation.x = (j ? 1 : -1) * Math.abs(Math.sin(t / 4)) * 0.9));
      model.legs.forEach(
        (leg, j) => (leg.rotation.z = Math.sin(t / 4 + j) * 0.4 * (creature.talking ? 0 : 1)),
      );
      model.body.position.y = creature.talking ? Math.abs(Math.sin(t / 8)) * 0.06 : 0;
      if (creature.state === 'gone') {
        if (creature.exit === 'squash') {
          const k = Math.max(0.05, 1 - creature.age / 10);
          group.scale.set(1 + (1 - k) * 0.6, k, 1 + (1 - k) * 0.6);
          if (creature.age > 14) group.visible = false;
        } else {
          const k = Math.max(0, 1 - creature.age / 50);
          group.scale.setScalar(0.3 + k * 0.7);
          group.rotation.z =
            creature.exit === 'sad' ? 0.3 : creature.exit === 'happy' ? Math.sin(t / 3) * 0.3 : 0;
        }
      } else group.scale.setScalar(1);
    });

    /* Nectar, jars, the checkpoint and the hive */
    this.drops.forEach((model, i) => {
      const drop = game.drops[i];
      if (!drop) return;
      model.visible = !drop.got;
      model.rotation.y = t / 30 + i;
      model.position.y = Y(drop.y + 4) + Math.sin(t / 14 + i) * 0.06;
    });
    this.jars.forEach((model, i) => {
      model.visible = !game.jars[i]?.got;
      model.rotation.y = Math.sin(t / 30) * 0.5;
    });
    const petals = mat(game.checkpoint.on ? '#FFD95A' : '#C8C8C8');
    for (const petal of this.flower.petals) petal.material = petals;
    this.flower.head.rotation.z = game.checkpoint.on ? Math.sin(t / 20) * 0.15 : 0;
    this.hive.rotation.y = Math.sin(t / 80) * 0.15;
    this.hive.visible = !boss;

    if (boss && this.boss) this.updateBoss(boss, this.boss, t);

    /* The night: the moon goes along, the fireflies wander, the mushrooms breathe */
    if (this.night) {
      this.night.moon.position.x = follow.x * 0.7 + 10;
      for (const firefly of this.night.fireflies) {
        const u = firefly.userData as { x: number; y: number; z: number; p: number };
        firefly.position.set(u.x + Math.sin(t / 90 + u.p) * 1.4, u.y + Math.sin(t / 50 + u.p * 2) * 0.5, u.z);
        firefly.visible = Math.sin(t / 25 + u.p * 3) > -0.6;
      }
      this.night.mushrooms.forEach((mushroom, i) => {
        const k = 1 + Math.sin(t / 12 + i) * 0.04;
        mushroom.scale.set(k, 2 - k, k);
      });
    }
    this.platforms.forEach((model, i) => {
      const platform = game.platforms[i];
      if (platform) model.position.set(X(platform.x), Y(platform.y), 0);
    });
    /* The clouds drift on every frame of the screen, as they did */
    for (const cloud of this.clouds) {
      cloud.position.x -= (cloud.userData as { speed: number }).speed;
      if (cloud.position.x < follow.x - 30) cloud.position.x += 60;
    }
    this.particles.forEach((speck, i) => {
      const p = game.particles[i];
      if (!p) {
        speck.visible = false;
        return;
      }
      speck.visible = true;
      speck.material = mat(p.color, { em: p.color, ei: 0.25 });
      speck.position.set(X(p.x), Y(p.y), 0.3 + p.z / TILE);
      speck.scale.setScalar(0.05 + (p.life / 40) * 0.05);
    });
  }

  /** The cloud: it bobs, darkens as it is fed, flashes when hit, rains; its lightning and the lights sent to it */
  private updateBoss(boss: CloudBoss, model: BossModel, t: number) {
    const mat = this.kit.material.bind(this.kit);
    const x = boss.x;
    const y = -2.9 + Math.sin(t / 40) * 0.25;
    model.group.position.set(x, y, -1);
    const { defeated, flash } = boss;
    const fading = defeated ? Math.max(0, 1 - defeated / 90) : 1;
    const dark = (boss.max - boss.hp) / boss.max;
    const colour = defeated
      ? '#FFFFFF'
      : flash > 0
        ? '#FFFBEA'
        : flash < 0
          ? '#6E5A9E'
          : BOSS_COLOURS[Math.min(3, Math.floor((1 - boss.hp / boss.max) * 4))];
    const puff = mat(colour ?? '#C9C2E8', { r: 0.6 });
    for (const each of model.puffs) each.material = puff;
    const swell = flash > 0 ? 1 + flash * 0.015 : 1;
    model.group.scale.setScalar((defeated ? 0.3 + fading * 0.7 : 1) * swell);
    model.brows.forEach(
      (brow, i) => (brow.rotation.z = (i ? -1 : 1) * (defeated ? -0.2 : 0.25 + dark * 0.4)),
    );
    model.mouth.rotation.z = defeated ? Math.PI : 0;
    for (const drop of model.rain) {
      const u = drop.userData as { o: number };
      drop.visible = !defeated;
      drop.position.set(((u.o * 1.37) % 6) - 3, -((t * 0.12 + u.o * 0.37) % 9) - 1, 0.3);
    }
    model.rainbow.visible = defeated > 40;
    if (model.rainbow.visible) model.rainbow.scale.setScalar(Math.min(1, (defeated - 40) / 50));
    if (defeated >= SKY_CLEARS) {
      this.stage.scene.background = this.stage.sky('garden');
      this.stage.hemi.intensity = 0.8;
    }
    model.zaps.forEach((zap, i) => {
      const strike = boss.zaps[i];
      zap.group.visible = Boolean(strike);
      if (!strike) return;
      zap.group.position.set(X(strike.x), -11.05, 0);
      const on = strike.age >= ZAP_STRIKE;
      zap.bolt.visible = on;
      zap.bolt.position.y = 6;
      zap.ring.scale.setScalar(on ? 1.4 : 1 + Math.sin(strike.age / 3) * 0.12);
      zap.ring.material = mat(on ? '#FFFFFF' : '#FFE14D', { em: on ? '#FFFFFF' : '#FFD000', ei: 1 });
    });
    model.orbs.forEach((orb, i) => {
      const light = boss.orbs[i];
      orb.visible = Boolean(light);
      if (!light) return;
      const f = light.age / ORB_STEPS;
      const sx = X(light.x);
      const sy = Y(light.y);
      orb.position.set(sx + (x - sx) * f, sy + (y - sy) * f + Math.sin(f * Math.PI) * 2, -0.4 * f);
    });
  }

  dispose() {
    this.root.parent?.remove(this.root);
    this.owner.dispose();
  }
}

function setColour(target: Color, hex: string) {
  target.copy(linearColor(hex));
}
