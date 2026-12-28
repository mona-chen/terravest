const COMMON = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uHeight;
uniform mat4 uView;
uniform float uGrow;
uniform float uSize;
uniform float uLift;
float heightAt(vec2 p){ return texture(uHeight, p / uSize + .5).r; }
`;

export const TERRAIN_VERTEX = `${COMMON}
in vec2 aGrid;
out vec2 vPos;
void main(){
  vPos = (aGrid - .5) * uSize;
  gl_Position = uView * vec4(vPos.x, max(heightAt(vPos), 0.) * uLift * uGrow, vPos.y, 1.);
}`;

export const TERRAIN_FRAGMENT = `${COMMON}
uniform vec3 uEye;
uniform float uNight;
uniform float uTime;
uniform float uCalm;
uniform float uOcean;
in vec2 vPos;
out vec4 outColor;

float contour(float v, float width){
  float w = fwidth(v);
  float d = abs(fract(v - .5) - .5) / max(w, 1e-5);
  return (1. - smoothstep(width - .5, width + .5, d)) * (1. - smoothstep(.28, .6, w));
}

void main(){
  float h = mix(heightAt(vPos), -.4, uOcean);
  float e = uSize / float(textureSize(uHeight, 0).x);
  vec3 n = normalize(vec3(
    heightAt(vPos - vec2(e, 0.)) - heightAt(vPos + vec2(e, 0.)),
    2. * e / uLift,
    heightAt(vPos - vec2(0., e)) - heightAt(vPos + vec2(0., e))));
  vec3 sun = normalize(mix(vec3(.75, .55, .35), vec3(-.8, .32, .3), uNight));
  float light = clamp(dot(n, sun), 0., 1.);

  vec3 forest = vec3(.050,.190,.145);
  vec3 slope  = vec3(.180,.390,.285);
  vec3 grass  = vec3(.670,.590,.300);
  vec3 lava   = vec3(.420,.200,.140);
  vec3 land = mix(forest, slope, smoothstep(.1, 1.7, h));
  land = mix(land, grass, smoothstep(1.8, 2.7, h));
  land = mix(land, lava, smoothstep(3., 3.9, h));
  land *= .42 + .95 * light;
  land = mix(land, land * vec3(.24,.38,.42) + vec3(.62,.22,.10) * pow(light, 2.2) * .62, uNight);

  float metres = h * 10.;
  float minor = contour(metres, .55) * .30;
  float major = contour(metres / 5., .85) * .62;
  vec3 ink = mix(vec3(.93,.97,.94), vec3(.96,.72,.58), uNight);
  float dist = length(uEye.xz - vPos);
  float quiet = mix(1., smoothstep(22., 38., dist), uCalm);
  land = mix(land, ink, max(minor, major) * quiet * smoothstep(.02, .12, h));

  vec3 sea = mix(vec3(.043,.165,.145), vec3(.020,.062,.056), uNight);
  float wave = contour(h * 26. + sin(vPos.x * .35 + uTime * .22) * .22 + uTime * .05, .5);
  sea = mix(sea, vec3(.55,.75,.67), wave * .20 * smoothstep(-.4, -.02, h));

  vec3 color = mix(sea, land, smoothstep(-.004, .004, h));
  vec3 haze = mix(vec3(.560,.730,.665), vec3(.052,.122,.098), uNight);
  color = mix(color, haze, smoothstep(30., 130., dist));
  // The modelled ground dissolves into the open ocean drawn underneath it.
  float alpha = mix(1. - smoothstep(40., 54., length(vPos)), 1., uOcean);
  outColor = vec4(color * alpha, alpha);
}`;

export const ROUTE_VERTEX = `${COMMON}
in vec3 aPoint;
in vec3 aNext;
in vec2 aSide;
uniform vec2 uPixel;
uniform float uWidth;
out float vAlong;
void main(){
  vec4 a = uView * vec4(aPoint.x, aPoint.y * uGrow, aPoint.z, 1.);
  vec4 b = uView * vec4(aNext.x, aNext.y * uGrow, aNext.z, 1.);
  vec2 d = normalize((b.xy / b.w - a.xy / a.w) / uPixel + 1e-6);
  a.xy += vec2(-d.y, d.x) * aSide.x * uWidth * uPixel * a.w;
  a.z -= .0012 * a.w;
  vAlong = aSide.y;
  gl_Position = a;
}`;

export const ROUTE_FRAGMENT = `#version 300 es
precision highp float;
uniform float uDrawn;
in float vAlong;
out vec4 outColor;
void main(){
  if (vAlong > uDrawn) discard;
  outColor = vec4(.93,.34,.20,1.);
}`;

export const CLOUD_FRAGMENT = `${COMMON}
uniform vec3 uEye;
uniform float uTime;
uniform float uCloud;
uniform float uCloudY;
in vec2 vPos;
out vec4 outColor;
float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 11.; a *= .5; } return s; }
void main(){
  vec2 p = vPos * .11 + vec2(uTime * .012, 0.);
  float d = fbm(p + fbm(p * 1.7) * .9);
  float body = smoothstep(.30, .66, d);
  float shore = smoothstep(.05, .75, uCloudY - heightAt(vPos));
  float edge = 1. - smoothstep(34., 52., length(vPos));
  float lit = smoothstep(.36, .8, fbm(p + vec2(-.18, .1)) + body * .25);
  vec3 color = mix(vec3(.09,.20,.17), vec3(.66,.37,.28), lit * .8);
  float a = body * shore * edge * uCloud;
  outColor = vec4(color * a, a);
}`;

export const CLOUD_VERTEX = `${COMMON}
in vec2 aGrid;
uniform float uCloudY;
out vec2 vPos;
void main(){
  vPos = (aGrid - .5) * uSize;
  gl_Position = uView * vec4(vPos.x, uCloudY * uLift, vPos.y, 1.);
}`;
