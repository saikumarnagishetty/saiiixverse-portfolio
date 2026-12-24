import * as THREE from 'three'

export const C = {
  black: '#070608', graphite: '#17151a', smoke: '#a59d98', pearl: '#f5f0ea',
  ruby: '#c8203c', rubyDeep: '#5a0716', champagne: '#d8bf98', steel: '#8fa3bd',
}
export const V = (x, y, z) => new THREE.Vector3(x, y, z)
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a, b, x) => a + (b - a) * x
/** Eases from 0 to 1 while x goes from a to b. */
export const ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) }
export const settle = (a, b, x) => { x = clamp((x - a) / (b - a)); return 1 - (1 - x) ** 3 }

/** The studio lamps, seen only as reflections: long soft boxes in a black room. */
export function lamps(renderer) {
  const room = new THREE.Scene(); room.background = new THREE.Color('#040305')
  const lamp = (w, h, [x, y, z], colour, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }))
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m)
  }
  lamp(9, 1.5, [0, 6, 1.5], '#fff3e2', 9)
  lamp(0.5, 9, [-6, 0.4, 3.4], '#fff6ee', 7)
  lamp(0.3, 9, [-6.2, 0.4, 0.6], '#ffffff', 6)
  lamp(0.4, 9, [6.2, 0.3, 1.4], '#ffdcb4', 11)
  lamp(3.4, 6, [4.6, 0.5, -5], '#ff3f58', 2.4)
  lamp(2.4, 5, [-4.5, 1, -5.5], '#9db6dc', 1.3)
  lamp(6, 0.5, [0, -5.5, 3], '#ff9aa6', 0.9)
  lamp(1.8, 1.2, [2.4, 3.2, 6], '#ffffff', 2)
  const make = new THREE.PMREMGenerator(renderer), map = make.fromScene(room, 0.006).texture
  make.dispose(); return map
}

/** A flat bar or plate with soft, polished edges. */
export function plate(shape, depth, bevel = 0.03, steps = 5) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, depth - bevel * 2), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: steps, curveSegments: 28 })
  g.translate(0, 0, -Math.max(0.001, depth - bevel * 2) / 2); return g
}
export function rounded(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2)
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s
}
/** A flat screen with rounded corners whose texture fills it exactly. */
export function screen(w, h, r) {
  const g = new THREE.ShapeGeometry(rounded(w, h, r), 14), p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5)
  return g
}

export const metal = (color, roughness = 0.24, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more })
export const gloss = (color, roughness = 0.12, more = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness, clearcoat: 1, clearcoatRoughness: 0.04, ...more })
/** Glass with colour inside it. On small devices a lighter version that does not bend the light. */
export const glass = (colour, lite, more = {}) => lite
  ? new THREE.MeshPhysicalMaterial({ color: colour, metalness: 0.15, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.86, envMapIntensity: 1.5, ...more })
  : new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, thickness: 1.1, ior: 1.5, attenuationColor: new THREE.Color(colour), attenuationDistance: 0.7, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.35, ...more })
export const glow = (colour, power = 2, more = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), toneMapped: true, ...more })

export const put = (parent, geometry, material, at = [0, 0, 0], turn) => {
  const m = new THREE.Mesh(geometry, material); m.position.set(...at); if (turn) m.rotation.set(...turn); parent.add(m); return m
}
export const group = (parent, at = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...at); parent.add(g); return g }

/** The dark behind everything: a soft pool of light, never flat black. */
export function backdrop() {
  const uniforms = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, at: { value: new THREE.Vector2(0.5, 0.5) }, wide: { value: 1.6 }, size: { value: 0.6 }, t: { value: 0 } }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 a, b; uniform vec2 at; uniform float wide, size, t;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec2 p = (v - at) * vec2(wide, 1.);
        float haze = n(v * vec2(wide, 1.) * 2.2 + vec2(t * .03, -t * .02)) * .6 + n(v * vec2(wide, 1.) * 5. - vec2(t * .02, 0.)) * .4;
        float pool = exp(-dot(p, p) / (size * size)) * (.72 + .5 * haze);
        vec2 q = p - vec2(.55, -.35); float second = exp(-dot(q, q) / (size * size * 1.6)) * .45;
        gl_FragColor = vec4(vec3(.0026, .0021, .003) + a * pool + b * second * (.6 + haze * .6) + (h(gl_FragCoord.xy + t) - .5) * .0012, 1.);
      }`,
  }))
  m.frustumCulled = false; m.renderOrder = -10; return { mesh: m, uniforms }
}
