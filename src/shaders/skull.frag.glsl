uniform float uTime;
uniform vec3 uHeadColor;
uniform vec2 uCursor;
uniform float uCursorR;
uniform float uCursorP;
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
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vViewDir);

  // Sharp studio key + rim lighting for matte ceramic/titanium robot armor
  vec3 keyDir = normalize(vec3(-0.55, 0.72, 0.80));
  vec3 fillDir = normalize(vec3(0.75, 0.15, 0.45));

  float keyNdotL = max(dot(n, keyDir), 0.0);
  float spec = pow(max(dot(reflect(-keyDir, n), v), 0.0), 36.0) * 0.28;
  float fill = max(dot(n, fillDir), 0.0) * 0.26;
  float rim = pow(1.0 - max(dot(n, v), 0.0), 2.4) * 0.42;

  // Brushed titanium micro-grain + subtle panel seam lines
  float brushed = (noise(vec3(vLocalPos.x * 48.0, vLocalPos.y * 8.0, vLocalPos.z * 8.0)) - 0.5) * 0.025;
  float seamY = smoothstep(0.014, 0.0, abs(fract(vLocalPos.y * 2.2) - 0.5));
  float seamX = smoothstep(0.012, 0.0, abs(abs(vLocalPos.x) - 0.22));
  float seamMask = max(seamY * 0.18, seamX * 0.12);

  vec3 shadowCol = vec3(0.10, 0.16, 0.28);
  vec3 litArmor = uHeadColor * (0.88 + spec) + vec3(brushed) - vec3(seamMask);
  vec3 baseCol = mix(shadowCol, litArmor, clamp(0.24 + keyNdotL * 0.78 + fill, 0.0, 1.0));
  baseCol += uHeadColor * rim;

  // Circular cursor scanner reveal in head-space XY
  float dist = distance(vLocalPos.xy, uCursor);
  float edgeNoise = (noise(vLocalPos * 12.0 + uTime * 0.8) - 0.5) * 0.06;
  float maskRadius = uCursorR * uCursorP;
  float insideScanner = 1.0 - smoothstep(maskRadius - 0.10, maskRadius + 0.02, dist + edgeNoise);

  // Dissolve outer armor inside scanner to expose inner neural core
  if (insideScanner > 0.68 && vLocalPos.z > -0.22 && vLocalPos.y > -0.15) {
    discard;
  }

  // Highlight scanner rim in bright cream
  float scannerRim = smoothstep(0.25, 0.68, insideScanner) * (1.0 - smoothstep(0.68, 0.95, insideScanner));
  baseCol = mix(baseCol, vec3(0.98, 0.96, 0.92), scannerRim * 0.72);

  // Scroll-driven disintegration dissolve
  float heightFactor = clamp((0.92 - vLocalPos.y) / 2.0, 0.0, 1.0);
  float dissolveThreshold = clamp((uProgress - heightFactor * 0.4) / 0.6, 0.0, 1.0);
  if (noise(vLocalPos * 8.0) < dissolveThreshold * 1.15) {
    discard;
  }

  float alpha = 1.0 - smoothstep(0.75, 1.0, uProgress);
  gl_FragColor = vec4(baseCol, alpha);
}
