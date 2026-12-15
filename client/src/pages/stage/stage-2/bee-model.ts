/* QueenB in the 3D world: a cardboard figure that always faces the camera, as QB.sprite3D in the old queenb.js
   made her. Her pictures (happy and sad, two wing positions each) come from <QueenB>, drawn by the page */
import {
  CanvasTexture,
  DoubleSide,
  Euler,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  PlaneGeometry,
  Quaternion,
  RGBADepthPacking,
  sRGBEncoding,
  Vector3,
  type Camera,
} from 'three';
import type { Disposer } from './three-kit.ts';

/** The pictures' size, in pixels, and their shape (the drawing is 200 × 215) */
export const PICTURE_WIDTH = 384;
export const PICTURE_HEIGHT = Math.round((PICTURE_WIDTH * 215) / 200);
/** The wings flap from one picture to the other this often, in ms */
const FLAP_MS = 70;

export type BeeExpression = 'happy' | 'sad';
/** Each expression's two pictures, one per wing position */
export type BeePictures = Record<BeeExpression, readonly [HTMLCanvasElement, HTMLCanvasElement]>;

/** One picture of hers on the GPU: a canvas of its own, filled when the pictures come */
interface Frame {
  canvas: HTMLCanvasElement;
  texture: CanvasTexture;
}

export class BeeModel extends Group {
  /** Her body: the world turns and bends it; the picture faces the camera from it */
  readonly body = new Group();
  readonly plane: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly frames: Record<BeeExpression, readonly [Frame, Frame]>;
  private readonly depth: MeshDepthMaterial;
  private expression: BeeExpression = 'happy';
  private flap = 0;

  /** `height`: her height in the world's units */
  constructor(owner: Disposer, height: number) {
    super();
    this.add(this.body);
    const width = (height * 200) / 215;
    const frame = (): Frame => {
      const canvas = document.createElement('canvas');
      canvas.width = PICTURE_WIDTH;
      canvas.height = PICTURE_HEIGHT;
      const texture = owner.track(new CanvasTexture(canvas));
      texture.encoding = sRGBEncoding;
      texture.anisotropy = 4;
      return { canvas, texture };
    };
    this.frames = { happy: [frame(), frame()], sad: [frame(), frame()] };
    const material = owner.track(
      new MeshBasicMaterial({ transparent: true, alphaTest: 0.45, side: DoubleSide, toneMapped: false }),
    );
    this.plane = new Mesh(owner.track(new PlaneGeometry(width, height)), material);
    this.plane.position.y = height * 0.421 - 0.38;
    this.plane.castShadow = true;
    this.depth = owner.track(new MeshDepthMaterial({ depthPacking: RGBADepthPacking, alphaTest: 0.45 }));
    this.plane.customDepthMaterial = this.depth;
    this.body.add(this.plane);
    this.showFrame();
    this.faceCamera();
    this.plane.layers.enable(1);
  }

  /** Puts her pictures on: until then she is not seen */
  setPictures(pictures: BeePictures) {
    for (const expression of ['happy', 'sad'] as const)
      this.frames[expression].forEach(({ canvas, texture }, i) => {
        const context = canvas.getContext('2d');
        const picture = pictures[expression][i];
        if (!context || !picture) return;
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(picture, 0, 0, canvas.width, canvas.height);
        texture.needsUpdate = true;
      });
  }

  setExpression(expression: BeeExpression) {
    if (expression === this.expression) return;
    this.expression = expression;
    this.showFrame();
  }

  /** Darker, for the night (1 = as drawn) */
  tint(brightness: number) {
    this.plane.material.color.setScalar(brightness);
  }

  private showFrame() {
    const { texture } = this.frames[this.expression][this.flap] ?? this.frames.happy[0];
    this.plane.material.map = texture;
    this.depth.map = texture;
    this.plane.material.needsUpdate = true;
    this.depth.needsUpdate = true;
  }

  /** Before each drawing: the wings' picture, and the plane turned to the camera, mirrored when she faces back */
  private faceCamera() {
    const parentTurn = new Quaternion();
    const target = new Quaternion();
    const euler = new Euler();
    const position = new Vector3();
    const scale = new Vector3();
    const { plane, body } = this;
    plane.onBeforeRender = (_renderer, _scene, camera: Camera) => {
      const flap = Math.floor(performance.now() / FLAP_MS) % 2;
      if (flap !== this.flap) {
        this.flap = flap;
        const { texture } = this.frames[this.expression][flap] ?? this.frames.happy[0];
        plane.material.map = texture;
        this.depth.map = texture;
      }
      const facing = Math.cos(this.rotation.y);
      const side = Math.sign(facing || 1);
      body.matrixWorld.decompose(position, parentTurn, scale);
      target
        .copy(camera.quaternion)
        .multiply(parentTurn.setFromEuler(euler.set(0, 0, body.rotation.z * side)));
      body.matrixWorld.decompose(position, parentTurn, scale);
      plane.quaternion.copy(parentTurn.invert().multiply(target));
      plane.scale.set(side * Math.min(1, Math.abs(facing) * 3), 1, 1);
      plane.updateMatrix();
      plane.matrixWorld.multiplyMatrices(body.matrixWorld, plane.matrix);
      plane.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, plane.matrixWorld);
      plane.normalMatrix.getNormalMatrix(plane.modelViewMatrix);
    };
  }
}
