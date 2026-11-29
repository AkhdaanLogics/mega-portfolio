uniform float uTime;
uniform float uProgress;

varying vec3 vLocalPos;
varying vec3 vNormal;
varying vec3 vViewDir;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

void main() {
  vec3 p = position;

  // Directional dissolve from top (cranium) down to shoulders on scroll
  float heightFactor = clamp((0.9 - p.y) / 1.8, 0.0, 1.0);
  float localProg = clamp((uProgress - heightFactor * 0.45) / 0.55, 0.0, 1.0);
  float n = noise(p * 3.5 + vec3(0.0, uTime * 0.3, 0.0));
  p += normal * (localProg * 0.38 * (0.5 + n));
  p.z += localProg * localProg * 1.4;

  vec4 worldPos = modelMatrix * vec4(p, 1.0);
  vLocalPos = position;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - worldPos.xyz);

  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
