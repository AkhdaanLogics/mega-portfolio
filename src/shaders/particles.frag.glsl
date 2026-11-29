uniform vec3 uColor;
varying float vAlpha;

void main() {
  if (vAlpha <= 0.01) discard;
  vec2 c = gl_PointCoord - vec2(0.5);
  float d = dot(c, c);
  if (d > 0.25) discard;
  float soft = smoothstep(0.25, 0.02, d);
  gl_FragColor = vec4(uColor, soft * vAlpha);
}
