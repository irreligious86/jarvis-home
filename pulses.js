// Soft glowing pulses for data flows: one shader for all points, no textures.
// Attributes: position, color (vec3), aFade (0..1, head = 1, tail fades out),
// aKind (0 = a bright pulse along a cable, 1 = a wave ring for Bluetooth / Wi-Fi).
export function makePulseMaterial(THREE, size) {
  return new THREE.ShaderMaterial({
    uniforms: { uSize: { value: size }, uScale: { value: 300 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `
      attribute vec3 color;
      attribute float aFade;
      attribute float aKind;
      uniform float uSize, uScale;
      varying vec3 vColor; varying float vFade, vKind;
      void main() {
        vColor = color; vFade = aFade; vKind = aKind;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize * (0.35 + 0.65 * aFade) * (1.0 + aKind * 0.8) * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vFade, vKind;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float core = exp(-d * d * 9.0), halo = exp(-d * d * 2.5) * 0.35;
        float r = (d - 0.62) * 7.0;
        float ring = exp(-r * r) * 0.9;
        float a = mix(core + halo, ring + core * 0.45, vKind) * vFade;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor * a, a);
      }`
  });
}
