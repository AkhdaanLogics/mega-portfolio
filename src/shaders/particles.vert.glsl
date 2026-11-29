uniform float uTime;
uniform float uProgress;
uniform float uPixelRatio;

attribute vec3 aTarget;
attribute float aDelay;
attribute float aRandom;

varying float vAlpha;

float hash(float n) {
  return fract(sin(n) * 43758.5453123);
}

void main() {
  // Staggered disintegration: hair (low aDelay) detaches before face & shoulders
  float localP = clamp((uProgress - aDelay * 0.55) / 0.45, 0.0, 1.0);
  float ease = localP * localP * (3.0 - 2.0 * localP);

  vec3 pos = position;

  // Subtle idle shimmer before disintegration
  pos.y += sin(uTime * 1.3 + aRandom * 6.2831) * 0.008 * (1.0 - ease);

  // Turbulence + forward stream toward camera tunnel
  vec3 swirl = vec3(
    sin(uTime * 1.8 + aRandom * 12.0),
    cos(uTime * 1.5 + aRandom * 9.0),
    sin(aRandom * 17.0)
  ) * 0.35 * sin(ease * 3.14159);

  vec3 streamed = mix(pos, aTarget, ease) + swirl;

  vec4 mvPosition = modelViewMatrix * vec4(streamed, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float baseSize = (1.6 + hash(aRandom * 91.0) * 2.2) * uPixelRatio;
  gl_PointSize = baseSize * (1.0 + ease * 0.7) * (3.2 / max(0.6, -mvPosition.z));

  // Fade in as bust disintegrates, stay visible in tunnel, fade out at very end
  vAlpha = smoothstep(0.02, 0.22, uProgress) * (1.0 - smoothstep(0.88, 1.0, uProgress)) * (0.45 + 0.55 * aRandom);
}
