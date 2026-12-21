import * as THREE from 'three';
import { screenVertex } from '../engine/render/shaders/composite';

// The diorama normally composites straight to the native drawing buffer.
// Enable only to restore the optional palette and zoom-dependent pixel grid.
export const PIXELATION_ENABLED = false;
export const NATIVE_INK = { width: 0.95, strength: 0.9 } as const;

// Live adaptation of nb3-pixel-scene-craft's box → logical pixels → Point pipeline.
// Block sizes are CSS pixels. The overview resolves down to one device pixel.
// Orthographic zoom is measured relative to the fitted whole-map view.
export const MIN_PIXEL_SIZE = 0.5;
export const MAX_PIXEL_SIZE = 2;
export const OVERVIEW_ZOOM = 1.05;
export const CLOSE_ZOOM = 2.5;
export const PIXEL = {
  quantize: true,
  overviewStrength: 0.43,
  paletteStrength: 0.8,
  outline: 0.99,
};

export const displayRatio = () => Math.min(2, globalThis.devicePixelRatio || 1);
export const fitZoom = (aspect: number) => Math.min(48 / 45, (48 * aspect) / 100);

export function pixelStyle(relativeZoom: number, ratio: number) {
  const t = THREE.MathUtils.smoothstep(relativeZoom, OVERVIEW_ZOOM, CLOSE_ZOOM);
  const lerp = (a: number, b: number) => a + (b - a) * t;
  return {
    block: lerp(Math.max(1, MIN_PIXEL_SIZE * ratio), Math.max(1, MAX_PIXEL_SIZE * ratio)),
    strength: PIXEL.quantize ? lerp(PIXEL.overviewStrength, PIXEL.paletteStrength) : 0,
    ink: PIXEL.outline * lerp(0.86, 1),
    lineWidth: lerp(0.85, 1),
  };
}

// Fixed perceptual palette instead of re-clustering every frame (which flickers).
// These ramps include the paper, sea, concrete, foliage, signage and plum shadows.
const swatches = `
211c2d 30273b 41344a 4c4559 676074 898397 b2adad ded5c6
472c31 654038 84503a 9e684a b78255 d49b64 eab97d f4d1a0
655150 80665b 9a8071 b79679 ceac88 dfc59e f0dcba ffeaca
243648 305166 467589 559695 6bbdb6 88d7cc b2e6db e0f4e9
4a7095 568ebc 73acd9 8ec3ea 9dcef1 b2dcf7 cceafa e4f4ff
273f46 325951 41725a 579360 77ac65 99c875 b9df8d dbefa9
495333 647642 839c52 a0b964 bbd481 d0e599 e1efb7 eaf3d5
802e39 b4363a d74b3e f06447 ff9054 ffb133 ffd569 fff5b4
62529e 8564b8 b789c9 f497ad f3e4c9 f6eddd fbf6ec fffefa`;
function lab(r: number, g: number, b: number) {
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b);
  const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b);
  const s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  return [
    0.21045 * l + 0.79362 * m - 0.00407 * s,
    1.978 * l - 2.429 * m + 0.451 * s,
    0.026 * l + 0.783 * m - 0.809 * s,
  ];
}
function paletteTexture() {
  const palette = swatches
    .trim()
    .split(/\s+/)
    .map((hex) => {
      const c = new THREE.Color('#' + hex);
      return { p: lab(c.r, c.g, c.b), rgb: parseInt(hex, 16) };
    });
  const n = 32,
    bytes = new Uint8Array(n ** 3 * 4);
  const linear = Array.from({ length: n }, (_, i) => new THREE.Color(i / (n - 1), 0, 0).convertSRGBToLinear().r);
  for (let i = 0; i < n ** 3; i++) {
    const [l, a, b] = lab(linear[i % n], linear[Math.floor(i / n) % n], linear[Math.floor(i / (n * n))]);
    let best = Infinity,
      color = 0;
    for (const { p, rgb } of palette) {
      const d = (l - p[0]) ** 2 + 1.45 * ((a - p[1]) ** 2 + (b - p[2]) ** 2);
      if (d < best) {
        best = d;
        color = rgb;
      }
    }
    bytes.set([color >> 16, (color >> 8) & 255, color & 255, 255], i * 4);
  }
  const tex = new THREE.Data3DTexture(bytes, n, n, n);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export function pixelPass(geometry: THREE.BufferGeometry) {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
  });
  const palette = paletteTexture();
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: screenVertex,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      picture: { value: target.texture },
      palette: { value: palette },
      strength: { value: 0 },
      block: { value: 1 },
    },
    fragmentShader: `
      precision highp float;
      uniform sampler2D picture;
      uniform highp sampler3D palette;
      uniform float strength;
      uniform float block;
      in vec2 vUv;
      out vec4 color;
      // Crossfade anchored integer grids. No target reallocation while orbiting
      // and no fractional sampling across the edge of a pixel block.
      vec4 sampleGrid(ivec2 p, int n) {
        ivec2 last = textureSize(picture,0)-1;
        if(n==1) return texelFetch(picture,min(p,last),0);
        ivec2 start=(p/n)*n;
        int a=n/4, b=n-1-a;
        return .25*(texelFetch(picture,min(start+ivec2(a,a),last),0)
                  + texelFetch(picture,min(start+ivec2(a,b),last),0)
                  + texelFetch(picture,min(start+ivec2(b,a),last),0)
                  + texelFetch(picture,min(start+ivec2(b,b),last),0));
      }
      void main(){
        ivec2 p=ivec2(vUv*vec2(textureSize(picture,0)));
        int size=int(floor(block));
        vec4 sampleColor=sampleGrid(p,size);
        if(fract(block)>.001) sampleColor=mix(sampleColor,sampleGrid(p,size+1),smoothstep(0.,1.,fract(block)));
        if(sampleColor.a==0.0){color=vec4(sampleColor.rgb,1.);return;}
        vec3 c=sampleColor.rgb;
        float light=dot(c,vec3(.299,.587,.114));
        vec3 graded=clamp((mix(vec3(light),c,1.12)-.5)*1.045+.5,0.,1.);
        vec3 ramp=texture(palette,(graded*31.+.5)/32.).rgb;
        // Retain fine variations in pale highlights.
        float paper=smoothstep(.84,.95,light)*step(c.b,c.r);
        color=vec4(mix(graded,ramp,strength*(1.-.78*paper)),1.);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return {
    target,
    scene: new THREE.Scene().add(mesh),
    update(zoom: number, aspect: number, ratio: number) {
      const style = pixelStyle(zoom / fitZoom(aspect), ratio);
      material.uniforms.block.value = style.block;
      material.uniforms.strength.value = style.strength;
      return style;
    },
    dispose() {
      target.dispose();
      material.dispose();
      palette.dispose();
    },
  };
}
