/* The 3D of stage 2: the world map, or the world
   played with the truth lens over it. It reads the game and draws; it never changes the game. Made in the arena's
   effect and disposed of with it: every GPU resource it made is released */
import {
  ACESFilmicToneMapping,
  AlwaysStencilFunc,
  CircleGeometry,
  DirectionalLight,
  EqualStencilFunc,
  Fog,
  HemisphereLight,
  KeepStencilOp,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  ReplaceStencilOp,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Material,
  type Texture,
} from 'three';
import type { BeePictures } from './bee-model.ts';
import type { KingdomGame } from './kingdom-game.ts';
import { MapScene } from './map-scene.ts';
import { Disposer, linearColor, ThreeKit } from './three-kit.ts';
import type { Point, TruthLens } from './truth-lens.ts';
import { WorldScene, type Follow, type Stage } from './world-scene.ts';
import { TILE, type WorldIndex, type WorldTheme } from './worlds.ts';
import { skyTexture } from './world-models.ts';

/** The camera's x when a world starts, and its first y */
const START_FOLLOW: Follow = { x: 10, y: -7.2 };

const SKIES: Record<WorldTheme, readonly [string, string, string]> = {
  garden: ['#6FB2FF', '#BFE0FF', '#FFE9F3'],
  city: ['#8FA6FF', '#E7C6F2', '#FFE3C2'],
  night: ['#070B2E', '#16205A', '#33276A'],
  boss: ['#2E2260', '#6E4E9E', '#E8A9C4'],
};

/* The hologram inside the lens: the world's shapes lit at their edges, with lines that rise */
const HOLO_VERTEX =
  'varying vec3 vN;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
const HOLO_FRAGMENT =
  'uniform float uT;varying vec3 vN;varying vec3 vW;void main(){vec3 v=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(normalize(vN),v)),3.)*.7;float s=step(.82,fract(vW.y*5.-uT*1.4));vec3 c=mix(vec3(.02,.07,.2),vec3(.25,.95,1.),f)+s*vec3(.05,.35,.45);gl_FragColor=vec4(c,1.);}';

/** Draws only where the lens's disc marked the stencil */
function insideLens<M extends Material>(material: M): M {
  material.stencilWrite = true;
  material.stencilRef = 1;
  material.stencilFunc = EqualStencilFunc;
  material.stencilFail = KeepStencilOp;
  material.stencilZFail = KeepStencilOp;
  material.stencilZPass = KeepStencilOp;
  material.toneMapped = false;
  return material;
}

export class KingdomView {
  /** Whether the browser can draw WebGL, as three.js's WebGL.isWebGLAvailable() checks it */
  static isSupported(): boolean {
    try {
      const canvas = document.createElement('canvas');
      return Boolean(canvas.getContext('webgl') ?? canvas.getContext('experimental-webgl'));
    } catch {
      return false;
    }
  }

  private readonly host: HTMLElement;
  private readonly renderer: WebGLRenderer;
  private readonly kit = new ThreeKit();
  /** What lives as long as the view: the skies, the map, the lens */
  private readonly owner = new Disposer();
  private readonly stage: Stage;
  private readonly map: MapScene;
  private world: WorldScene | null = null;
  private builtAt = 0;
  private readonly follow: Follow = { ...START_FOLLOW };
  private pictures: BeePictures | null = null;
  private readonly skies = new Map<WorldTheme, Texture>();
  /* The lens */
  private readonly holoTime = { uT: { value: 0 } };
  private readonly holoFill: ShaderMaterial;
  private readonly holoWire: MeshBasicMaterial;
  private readonly lensScene = new Scene();
  private readonly lensCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  private readonly lensDisc: Mesh<CircleGeometry, MeshBasicMaterial>;
  /** QueenB alone, drawn over the hologram in her colours */
  private readonly beeScene = new Scene();

  /** Puts the canvas first in `host`. Throws when the browser can't draw WebGL */
  constructor(host: HTMLElement) {
    this.host = host;
    /* The lens is cut out with the stencil, which three.js leaves out unless asked: without it the hologram covers the
       whole screen */
    const renderer = new WebGLRenderer({ antialias: true, stencil: true });
    this.renderer = renderer;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    host.prepend(renderer.domElement);

    const scene = new Scene() as Stage['scene'];
    scene.fog = new Fog(linearColor('#D8ECFF'), 30, 80);
    /* The page's first sky; the map keeps it */
    const firstSky = this.makeSky('garden');
    scene.background = firstSky;
    const camera = new PerspectiveCamera(46, 16 / 9, 0.1, 200);
    const hemi = new HemisphereLight(linearColor('#FFFBEA'), linearColor('#7FD3B0'), 0.75);
    scene.add(hemi);
    const sun = new DirectionalLight(linearColor('#FFFFFF'), 1.05);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 12, bottom: -12, near: 1, far: 60 });
    sun.shadow.bias = -0.0015;
    sun.shadow.radius = 4;
    scene.add(sun, sun.target);
    this.stage = { scene, camera, hemi, sun, sky: (theme) => this.sky(theme) };
    this.map = new MapScene(this.kit, this.owner, firstSky);

    this.holoFill = this.owner.track(
      insideLens(
        new ShaderMaterial({
          uniforms: this.holoTime,
          vertexShader: HOLO_VERTEX,
          fragmentShader: HOLO_FRAGMENT,
        }),
      ),
    );
    this.holoWire = this.owner.track(
      insideLens(
        new MeshBasicMaterial({ color: 0x7ff6ff, wireframe: true, transparent: true, opacity: 0.18 }),
      ),
    );
    this.lensDisc = new Mesh(
      this.owner.track(new CircleGeometry(1, 72)),
      this.owner.track(
        new MeshBasicMaterial({
          color: 0x050e26,
          toneMapped: false,
          depthTest: false,
          depthWrite: false,
          stencilWrite: true,
          stencilRef: 1,
          stencilFunc: AlwaysStencilFunc,
          stencilZPass: ReplaceStencilOp,
        }),
      ),
    );
    this.lensDisc.position.z = -1;
    this.lensScene.add(this.lensDisc);
    this.beeScene.add(new HemisphereLight(linearColor('#FFFBEA'), linearColor('#7FD3B0'), 0.8));
    const beeLight = new DirectionalLight(linearColor('#fff'), 0.9);
    beeLight.position.set(3, 8, 6);
    this.beeScene.add(beeLight);
  }

  /** The garden's first sky is the page's own; the others are made once, when first needed */
  private makeSky(theme: WorldTheme) {
    const [top, middle, bottom] = SKIES[theme];
    return skyTexture(this.owner, top, middle, bottom);
  }

  private sky(theme: WorldTheme): Texture {
    let made = this.skies.get(theme);
    if (!made) {
      made = this.makeSky(theme);
      this.skies.set(theme, made);
    }
    return made;
  }

  /** The canvas's size, in CSS pixels */
  resize(width: number, height: number) {
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    const { camera } = this.stage;
    camera.aspect = width / height;
    camera.fov = width / height < 1 ? 58 : 46;
    camera.updateProjectionMatrix();
    this.map.camera.aspect = width / height;
    this.map.camera.updateProjectionMatrix();
  }

  setPictures(pictures: BeePictures) {
    this.pictures = pictures;
    this.map.setPictures(pictures);
    this.world?.bee.setPictures(pictures);
  }

  /** The worlds open on the map */
  showOpen(isOpen: (world: WorldIndex) => boolean) {
    this.map.showOpen(isOpen);
  }

  /** One frame of the screen: the map with world `chosen` chosen, or the world played, with `lens` over it */
  draw(game: KingdomGame, chosen: WorldIndex, lens: TruthLens) {
    if (game.state === 'map') {
      this.map.update(game.t, chosen);
      this.renderer.render(this.map.scene, this.map.camera);
      return;
    }
    if (!this.world || game.builds !== this.builtAt) {
      this.world?.dispose();
      this.world = new WorldScene(this.kit, this.stage, game, this.pictures);
      this.builtAt = game.builds;
      this.follow.x = START_FOLLOW.x;
    }
    const { world } = this;
    world.update(game, this.follow);
    this.renderer.render(this.stage.scene, this.stage.camera);
    if (game.state !== 'play') {
      lens.close();
      return;
    }
    const { width, height } = this.size();
    const night = world.theme === 'night';
    lens.frame(width, height, night, night ? this.onScreen(world.bee.position) : null);
    if (lens.shown) this.drawLens(lens, world, night, game.t);
  }

  /** The canvas's size in CSS pixels */
  private size() {
    return { width: this.host.clientWidth, height: this.host.clientHeight };
  }

  private onScreen(point: Vector3): Point {
    const { width, height } = this.size();
    const v = point.clone().project(this.stage.camera);
    return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
  }

  /** Where a point of the game (its pixels) is on the canvas, in CSS pixels; `lift` in the world's units */
  gameToScreen(x: number, y: number, lift = 0): Point {
    return this.onScreen(new Vector3(x / TILE, -y / TILE + lift, 0.3));
  }

  /** The lens: a disc marks the stencil, and inside it the world is drawn again, as a hologram or, at night, lit */
  private drawLens(lens: TruthLens, world: WorldScene, night: boolean, t: number) {
    const { renderer } = this;
    const { scene, camera, hemi, sun } = this.stage;
    const { width, height } = this.size();
    renderer.autoClear = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.clearDepth();
    renderer.clearStencil();
    this.lensDisc.material.color.set(night ? 0x2a3a80 : 0x050e26);
    this.lensDisc.scale.set((lens.r / width) * 2, (lens.r / height) * 2, 1);
    this.lensDisc.position.set((lens.x / width) * 2 - 1, 1 - (lens.y / height) * 2, -1);
    renderer.render(this.lensScene, this.lensCamera);
    const background = scene.background;
    const fog = scene.fog;
    scene.background = null;
    (scene as Scene).fog = null;
    if (night) {
      /* The night inside the lens: the same world, in warm light */
      const materials = [...this.kit.materials.values()];
      for (const material of materials)
        Object.assign(material, { stencilWrite: true, stencilRef: 1, stencilFunc: EqualStencilFunc });
      const before = {
        hemi: hemi.intensity,
        sun: sun.intensity,
        hemiColour: hemi.color.clone(),
        sunColour: sun.color.clone(),
      };
      hemi.intensity = 1.15;
      sun.intensity = 1.3;
      hemi.color.copy(linearColor('#FFF1D0'));
      sun.color.copy(linearColor('#FFE2B0'));
      if (world.stars) world.stars.visible = false;
      renderer.render(scene, camera);
      if (world.stars) world.stars.visible = true;
      hemi.intensity = before.hemi;
      sun.intensity = before.sun;
      hemi.color.copy(before.hemiColour);
      sun.color.copy(before.sunColour);
      for (const material of materials)
        Object.assign(material, { stencilWrite: false, stencilFunc: AlwaysStencilFunc });
    } else {
      /* The hologram, and QueenB over it as she is */
      this.holoTime.uT.value = t / 60;
      const { bee } = world;
      bee.plane.layers.disable(0);
      scene.overrideMaterial = this.holoFill;
      renderer.render(scene, camera);
      scene.overrideMaterial = this.holoWire;
      renderer.render(scene, camera);
      bee.plane.layers.enable(0);
      scene.overrideMaterial = null;
      const parent = bee.parent;
      renderer.clearDepth();
      this.beeScene.add(bee);
      renderer.render(this.beeScene, camera);
      parent?.add(bee);
    }
    scene.background = background;
    scene.fog = fog;
    renderer.autoClear = true;
    renderer.shadowMap.autoUpdate = true;
  }

  dispose() {
    this.world?.dispose();
    this.world = null;
    this.owner.dispose();
    this.kit.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
