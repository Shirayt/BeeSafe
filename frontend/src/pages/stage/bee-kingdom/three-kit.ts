/* Materials, shapes and meshes for the 3D of stage 2, as legacy/js/shared/three-helpers.js made them. The old
   helpers were global and kept everything for the page's life; here a kit belongs to one view, and what it made
   is disposed of with it */
import {
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Mesh,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  type Material,
} from 'three';

type Vector = readonly [number, number, number];

/** p: position, s: scale, r: rotation, sh: whether it casts a shadow */
export interface Placement {
  p?: Vector;
  s?: Vector;
  r?: Vector;
  sh?: boolean;
}

/** r: roughness, op: opacity (transparent when given), em and ei: glow colour and strength */
export interface Finish {
  r?: number;
  op?: number;
  em?: string;
  ei?: number;
}

interface Disposable {
  dispose: () => void;
}

/** Things made for a while (a world), disposed of together */
export class Disposer {
  private readonly owned = new Set<Disposable>();

  track<T extends Disposable>(thing: T): T {
    this.owned.add(thing);
    return thing;
  }

  dispose() {
    for (const thing of this.owned) thing.dispose();
    this.owned.clear();
  }
}

/** A colour as the old page gave it to three.js: written in sRGB, used linear */
export const linearColor = (hex: string) => new Color(hex).convertSRGBToLinear();

export class ThreeKit {
  /* The shapes most meshes share */
  readonly sphere = new SphereGeometry(1, 24, 18);
  /** A rougher sphere, for small things */
  readonly smallSphere = new SphereGeometry(1, 12, 8);
  readonly cylinder = new CylinderGeometry(1, 1, 1, 16);
  readonly cone = new ConeGeometry(1, 1, 12);
  /** Each material is made once and shared by every mesh that uses it */
  readonly materials = new Map<string, MeshStandardMaterial>();
  private readonly owned = new Disposer();

  constructor() {
    for (const shape of [this.sphere, this.smallSphere, this.cylinder, this.cone]) this.owned.track(shape);
  }

  material(hex: string, { r = 0.38, op, em, ei = 0 }: Finish = {}): MeshStandardMaterial {
    const key = JSON.stringify([hex, r, op, em, ei]);
    let made = this.materials.get(key);
    if (!made) {
      made = new MeshStandardMaterial({
        color: linearColor(hex),
        roughness: r,
        metalness: 0,
        transparent: Boolean(op),
        opacity: op ?? 1,
        ...(em && { emissive: linearColor(em), emissiveIntensity: ei }),
      });
      this.materials.set(key, made);
    }
    return made;
  }

  /** A box with rounded corners, kept by `owner` */
  roundedBox(owner: Disposer, width: number, height: number, depth: number, radius: number): BufferGeometry {
    const right = width / 2 - radius;
    const top = height / 2 - radius;
    const outline = new Shape();
    outline.moveTo(-right, -top);
    outline.lineTo(right, -top);
    outline.lineTo(right, top);
    outline.lineTo(-right, top);
    outline.lineTo(-right, -top);
    const box = new ExtrudeGeometry(outline, {
      depth: Math.max(0.01, depth - 2 * radius),
      bevelEnabled: true,
      bevelThickness: radius,
      bevelSize: radius,
      bevelSegments: 4,
      curveSegments: 6,
    });
    box.center();
    return owner.track(box);
  }

  mesh(
    geometry: BufferGeometry,
    material: Material,
    { p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], sh = true }: Placement = {},
  ) {
    const result = new Mesh(geometry, material);
    result.position.set(...p);
    result.scale.set(...s);
    result.rotation.set(...r);
    result.castShadow = sh;
    result.receiveShadow = true;
    return result;
  }

  dispose() {
    this.owned.dispose();
    for (const material of this.materials.values()) material.dispose();
    this.materials.clear();
  }
}
