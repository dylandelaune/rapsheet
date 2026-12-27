/* gptfx.js : post-processing chain written by ChatGPT (GPT-6.3 Astra) for this game, transferred verbatim (comments and indentation stripped).
   Local changes are marked by the names host / poster / wantDepth / TUNE / POST / POSTER_FRAGMENT: a GLSL reserved word fix (patch -> patchMix),
   a host mode that leaves lights, fog and sky to the game, a depth texture for ink outlines, tunable bloom, and the illustrated-poster composite. */
(function (window, THREE) {
"use strict";
const T = THREE;
const PI = Math.PI;
const TAU = PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;
function smooth(a, b, x) {
const t = clamp((x - a) / (b - a), 0, 1);
return t * t * (3 - 2 * t);
}
function uniform(value) {
return { value: value };
}
const U = {
uTime: uniform(0),
uHour: uniform(17.5),
uRain: uniform(0),
uWet: uniform(0),
uDay: uniform(1),
uNight: uniform(0),
uGolden: uniform(0),
uSun: uniform(new T.Vector3(1, 0.4, 0).normalize()),
uMoon: uniform(new T.Vector3(-1, 0.4, 0).normalize()),
uSunColor: uniform(new T.Color(1, 0.8, 0.55)),
uSunPower: uniform(1),
uMoonPower: uniform(0),
uZenith: uniform(new T.Color(0.1, 0.3, 0.6)),
uHorizon: uniform(new T.Color(0.75, 0.65, 0.5)),
uFogColor: uniform(new T.Color(0.5, 0.55, 0.6)),
uFogDensity: uniform(0.002),
uAmbient: uniform(new T.Color(0.3, 0.34, 0.4)),
uExposure: uniform(1),
uLampPower: uniform(0.5),
uReflection: uniform(null),
uReflectionSize: uniform(new T.Vector2(1, 1)),
uSceneSize: uniform(new T.Vector2(1, 1)),
uPlane: uniform(0),
uReflectOn: uniform(0),
uLow: uniform(0),
uHDR: uniform(1),
uLocalPos: uniform([
new T.Vector4(),
new T.Vector4(),
new T.Vector4(),
new T.Vector4(),
new T.Vector4(),
new T.Vector4()
]),
uLocalColor: uniform([
new T.Color(0, 0, 0),
new T.Color(0, 0, 0),
new T.Color(0, 0, 0),
new T.Color(0, 0, 0),
new T.Color(0, 0, 0),
new T.Color(0, 0, 0)
])
};
let renderer = null;
let scene = null;
let camera = null;
let low = false;
let hdr = false;
let initialized = false;
let host = false;
let poster = false;
let wantDepth = false;
let posterMaterial = null;
const TUNE = { threshold: -1, knee: -1, radius: 1 };
let sceneRT = null;
let reflectRT = null;
let halfA = null;
let halfB = null;
let quarterA = null;
let quarterB = null;
let sky = null;
let sunLight = null;
let moonLight = null;
let hemiLight = null;
let fog = null;
let previousFog = null;
let postScene = null;
let postCamera = null;
let postMesh = null;
let postGeometry = null;
let extractMaterial = null;
let blurMaterial = null;
let downMaterial = null;
let finalMaterial = null;
let reflectionScene = null;
let glowMesh = null;
let reflectedGlowMesh = null;
let glowGeometry = null;
let glowCapacity = 0;
let glowPosition = null;
let glowTint = null;
let glowShape = null;
let frame = 0;
let currentHour = 17.5;
let currentRain = 0;
const lamps = [];
const neons = [];
const neonLookup = new WeakSet();
const cameraPos = new T.Vector3();
const cameraForward = new T.Vector3();
const tempPos = new T.Vector3();
const tempScale = new T.Vector3();
const tempColor = new T.Color();
const drawingSize = new T.Vector2();
const oldClearColor = new T.Color();
const candidates = [];
const NOISE = `
float hash12(vec2 p) {
vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
q += dot(q, q.yzx + 33.33);
return fract((q.x + q.y) * q.z);
}
vec2 hash22(vec2 p) {
vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
q += dot(q, q.yzx + 33.33);
return fract((q.xx + q.yz) * q.zy);
}
float noise2(vec2 p) {
vec2 i = floor(p);
vec2 f = fract(p);
f = f * f * (3.0 - 2.0 * f);
float a = hash12(i);
float b = hash12(i + vec2(1.0, 0.0));
float c = hash12(i + vec2(0.0, 1.0));
float d = hash12(i + vec2(1.0, 1.0));
return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm3(vec2 p) {
mat2 m = mat2(1.60, 1.20, -1.20, 1.60);
float v = 0.5714 * noise2(p);
p = m * p + vec2(7.1, 3.7);
v += 0.2857 * noise2(p);
p = m * p + vec2(1.7, 9.2);
v += 0.1429 * noise2(p);
return v;
}
float fbm4(vec2 p) {
mat2 m = mat2(1.60, 1.20, -1.20, 1.60);
float v = 0.5333 * noise2(p);
p = m * p + vec2(7.1, 3.7);
v += 0.2667 * noise2(p);
p = m * p + vec2(1.7, 9.2);
v += 0.1333 * noise2(p);
p = m * p + vec2(8.2, 2.8);
v += 0.0667 * noise2(p);
return v;
}
float saturate1(float x) {
return clamp(x, 0.0, 1.0);
}
float pow5(float x) {
float x2 = x * x;
return x2 * x2 * x;
}
`;
const ENVIRONMENT = `
uniform float uTime;
uniform float uHour;
uniform float uRain;
uniform float uWet;
uniform float uDay;
uniform float uNight;
uniform float uGolden;
uniform float uSunPower;
uniform float uMoonPower;
uniform float uFogDensity;
uniform float uLampPower;
uniform float uLow;
uniform float uHDR;
uniform vec3 uSun;
uniform vec3 uMoon;
uniform vec3 uSunColor;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uFogColor;
uniform vec3 uAmbient;
vec3 atmosphere(vec3 direction) {
vec3 d = normalize(direction);
float elevation = max(d.y, 0.0);
float scatter = 1.0 - exp(-4.1 * elevation);
float zenithWeight = pow(scatter, 0.72);
vec3 skyColor = mix(uHorizon, uZenith, zenithWeight);
float sunDot = max(dot(d, uSun), 0.0);
float moonDot = max(dot(d, uMoon), 0.0);
float forwardScatter =
0.11 * pow(sunDot, 4.0) +
0.31 * pow(sunDot, 19.0) +
0.38 * pow(sunDot, 76.0);
skyColor += uSunColor * forwardScatter *
uSunPower * (0.38 + 0.87 * uGolden) *
(1.0 - 0.48 * uRain);
skyColor += vec3(0.26, 0.36, 0.57) *
(0.22 * pow(moonDot, 18.0) +
0.19 * pow(moonDot, 110.0)) *
uMoonPower;
float haze = exp(-elevation * 12.0);
skyColor += uHorizon *
haze * (0.055 + 0.10 * uRain);
if (d.y < 0.0) {
skyColor = mix(
skyColor,
uFogColor * 0.63,
smoothstep(0.0, 0.27, -d.y)
);
}
return max(skyColor, vec3(0.0));
}
vec3 applyAtmosphere(vec3 rgb, float distanceToEye) {
float f = min(distanceToEye * uFogDensity, 8.0);
float amount = 1.0 - exp(-f * f);
return mix(rgb, uFogColor, amount);
}
`;
const LOCAL_LIGHTS = `
uniform vec4 uLocalPos[6];
uniform vec3 uLocalColor[6];
vec3 nearbyLights(
vec3 worldPosition,
vec3 surfaceNormal,
vec3 reflectedView,
float wetness,
float water
) {
vec3 result = vec3(0.0);
for (int i = 0; i < 6; i++) {
vec4 source = uLocalPos[i];
if (source.w > 0.001) {
vec3 delta = source.xyz - worldPosition;
float d2 = max(dot(delta, delta), 0.25);
float inverseDistance = inversesqrt(d2);
vec3 lightDir = delta * inverseDistance;
float rangeFade =
1.0 - smoothstep(100.0, 625.0, d2);
float diffuse = max(dot(surfaceNormal, lightDir), 0.0);
float attenuation = rangeFade / (1.0 + 0.065 * d2);
float alignment = max(dot(reflectedView, lightDir), 0.0);
float specular = pow(
alignment,
mix(42.0, 125.0, wetness)
);
float broadSpecular = pow(alignment, 17.0);
vec3 radiance = uLocalColor[i] * source.w;
result += radiance * attenuation * (
diffuse * mix(0.21, 0.035, water) +
wetness * (
specular * mix(2.7, 4.2, water) +
broadSpecular * 0.19
)
);
}
}
return result;
}
`;
const SKY_VERTEX = `
varying vec3 vDirection;
void main() {
vDirection = position;
vec3 viewDirection = mat3(viewMatrix) * position;
vec4 clip = projectionMatrix * vec4(viewDirection, 1.0);
gl_Position = clip.xyww;
}
`;
const SKY_FRAGMENT = `
varying vec3 vDirection;
${NOISE}
${ENVIRONMENT}
float starField(vec3 direction) {
vec3 d = normalize(direction);
float angle = uTime * 0.00032;
float cs = cos(angle);
float sn = sin(angle);
d.xz = mat2(cs, sn, -sn, cs) * d.xz;
vec2 p = d.xz / (0.35 + max(d.y, 0.0));
p *= 137.0;
vec2 cell = floor(p);
vec2 f = fract(p);
vec2 center = 0.16 + 0.68 * hash22(cell);
float id = hash12(cell + 17.37);
float brightness = smoothstep(0.958, 1.0, id);
float radius = mix(0.026, 0.087, id);
float dist = length(f - center);
float star = 1.0 - smoothstep(0.0, radius, dist);
float twinkle = 0.82 + 0.18 *
sin(uTime * (0.7 + id * 1.6) + id * 150.0);
return star * brightness * twinkle *
smoothstep(0.025, 0.25, d.y);
}
float cloudDensity(vec3 direction) {
float elevation = max(direction.y, 0.0);
vec2 p = direction.xz / (0.20 + elevation);
p *= 2.18;
p += vec2(uTime * 0.0064, uTime * 0.0021);
float broad = noise2(p * 0.52 + vec2(5.2, 8.7));
#ifdef FX_LOW
float detail = fbm3(p);
#else
float detail = fbm4(p);
detail += (
noise2(p * 8.2 - vec2(uTime * 0.004, 0.0)) - 0.5
) * 0.061;
#endif
float density = detail * 0.76 + broad * 0.24;
float threshold = mix(0.502, 0.319, uRain);
return smoothstep(threshold, threshold + 0.207, density) *
smoothstep(-0.005, 0.105, direction.y);
}
void main() {
vec3 d = normalize(vDirection);
vec3 rgb = atmosphere(d);
float sunDot = clamp(dot(d, uSun), -1.0, 1.0);
float moonDot = clamp(dot(d, uMoon), -1.0, 1.0);
float sunDistance = length(d - uSun);
float moonDistance = length(d - uMoon);
float sunDisc = 1.0 - smoothstep(
0.0083, 0.0112, sunDistance
);
float moonDisc = 1.0 - smoothstep(
0.0105, 0.0131, moonDistance
);
float sunVisible = smoothstep(-0.022, 0.013, uSun.y);
float moonVisible = smoothstep(-0.025, 0.015, uMoon.y);
float horizonMask = smoothstep(-0.007, 0.004, d.y);
float cloud = cloudDensity(d);
if (uNight > 0.01 && d.y > 0.0) {
float stars = starField(d);
rgb += vec3(0.75, 0.86, 1.0) *
stars * uNight * (1.0 - uRain) * 2.25;
}
float sunHalo =
0.19 * pow(max(sunDot, 0.0), 160.0) +
0.36 * pow(max(sunDot, 0.0), 870.0);
rgb += uSunColor * sunHalo *
uSunPower * (1.0 - 0.74 * uRain);
rgb += uSunColor * sunDisc *
mix(2.8, 15.0, uHDR) *
sunVisible * horizonMask *
(1.0 - 0.83 * uRain);
if (moonDisc > 0.001) {
vec3 east = normalize(
cross(vec3(0.001, 1.0, 0.002), uMoon)
);
vec3 north = cross(uMoon, east);
vec2 moonUV = vec2(dot(d, east), dot(d, north)) * 86.0;
float maria = noise2(moonUV * 3.7 + 21.0) * 0.14 +
noise2(moonUV * 8.1) * 0.06;
float limb = sqrt(max(0.0, 1.0 - dot(moonUV, moonUV)));
vec3 moonColor = vec3(0.72, 0.81, 0.94) *
(0.87 + 0.22 * limb - maria);
rgb += moonColor * moonDisc *
mix(1.0, 2.6, uHDR) *
moonVisible * horizonMask * uNight;
}
rgb += vec3(0.27, 0.36, 0.53) *
pow(max(moonDot, 0.0), 530.0) *
0.23 * uMoonPower;
float forward = pow(max(sunDot, 0.0), 8.0);
vec3 cloudShadow = mix(
vec3(0.025, 0.035, 0.064),
mix(uZenith, uHorizon, 0.44) * 0.85,
uDay
);
vec3 cloudLight = mix(
vec3(0.055, 0.073, 0.116),
vec3(0.84, 0.86, 0.88),
uDay
);
cloudLight = mix(
cloudLight,
uSunColor * 1.24,
uGolden * (0.38 + 0.55 * forward)
);
float elevationLight = 0.31 +
0.46 * max(d.y, 0.0) +
0.32 * forward;
vec3 cloudColor = mix(
cloudShadow,
cloudLight,
clamp(elevationLight, 0.0, 1.0)
);
cloudColor *= 1.0 - 0.49 * uRain;
cloudColor += uSunColor *
pow(max(sunDot, 0.0), 30.0) *
uSunPower * 0.34 *
(1.0 - cloud) * (1.0 - uRain);
rgb = mix(
rgb,
cloudColor,
cloud * mix(0.74, 0.972, uRain)
);
gl_FragColor = vec4(max(rgb, vec3(0.0)), 1.0);
}
`;
const SURFACE_VERTEX = `
varying vec3 vWorld;
varying vec3 vNormalWorld;
varying vec2 vTex;
uniform mat3 uMapMatrix;
void main() {
vec4 world = modelMatrix * vec4(position, 1.0);
vWorld = world.xyz;
vec3 viewNormal = normalize(normalMatrix * normal);
vNormalWorld = normalize(vec3(
dot(viewMatrix[0].xyz, viewNormal),
dot(viewMatrix[1].xyz, viewNormal),
dot(viewMatrix[2].xyz, viewNormal)
));
vTex = (uMapMatrix * vec3(uv, 1.0)).xy;
gl_Position = projectionMatrix * viewMatrix * world;
}
`;
const REFLECTION_SAMPLE = `
uniform sampler2D uReflection;
uniform vec2 uReflectionSize;
uniform vec2 uSceneSize;
uniform float uReflectOn;
vec3 mirrorSample(
vec2 distortion,
float roughness,
float grazing
) {
#ifdef FX_LOW
return vec3(0.0);
#else
if (uReflectOn < 0.5) return vec3(0.0);
vec2 uv = gl_FragCoord.xy / uSceneSize;
vec2 texel = 1.0 / uReflectionSize;
vec2 p = uv + distortion;
float stretch = (1.3 + 5.7 * roughness) *
(0.62 + 0.77 * grazing);
vec2 vertical = vec2(0.0, texel.y * stretch);
vec2 lateral = vec2(texel.x * (0.62 + roughness), 0.0);
vec3 r = texture2D(uReflection, p).rgb * 0.28;
r += texture2D(uReflection, p + vertical).rgb * 0.17;
r += texture2D(uReflection, p - vertical).rgb * 0.17;
r += texture2D(
uReflection, p + vertical * 2.45 + lateral
).rgb * 0.105;
r += texture2D(
uReflection, p - vertical * 2.45 - lateral
).rgb * 0.105;
r += texture2D(uReflection, p + lateral).rgb * 0.085;
r += texture2D(uReflection, p - lateral).rgb * 0.085;
vec2 edge = min(p, 1.0 - p);
float border = smoothstep(
0.0, 0.026, min(edge.x, edge.y)
);
return r * border;
#endif
}
`;
const GROUND_FRAGMENT = `
varying vec3 vWorld;
varying vec3 vNormalWorld;
varying vec2 vTex;
uniform sampler2D uBaseMap;
uniform float uHasMap;
uniform vec3 uBaseColor;
${NOISE}
${ENVIRONMENT}
${LOCAL_LIGHTS}
${REFLECTION_SAMPLE}
void main() {
vec3 eye = cameraPosition - vWorld;
float distanceToEye = max(length(eye), 0.001);
vec3 V = eye / distanceToEye;
vec3 geometricNormal = normalize(vNormalWorld);
if (dot(geometricNormal, V) < 0.0) {
geometricNormal = -geometricNormal;
}
vec2 p = vWorld.xz;
float horizontal = smoothstep(
0.48, 0.95, abs(geometricNormal.y)
);
float macro = noise2(p * 0.177 + vec2(1.5, 7.8));
float medium = noise2(p * 0.91 + vec2(8.1, 2.3));
float closeDetail = 1.0 - smoothstep(16.0, 78.0, distanceToEye);
float aggregate = 0.5;
if (closeDetail > 0.01) {
aggregate = noise2(p * 24.5);
}
vec3 albedo = uBaseColor;
if (uHasMap > 0.5) {
albedo = texture2D(uBaseMap, vTex).rgb;
} else {
float asphalt = 0.89 +
0.16 * macro +
0.09 * (medium - 0.5) +
0.24 * (aggregate - 0.5) * closeDetail;
albedo *= asphalt;
}
float patchMix = macro * 0.65 + medium * 0.35;
float puddle = smoothstep(
0.73 - 0.34 * uWet,
0.89 - 0.34 * uWet,
patchMix
);
float wetness = horizontal * uWet *
(0.48 + 0.52 * puddle);
float roughness = mix(0.89, 0.13, puddle * uWet);
float rainRipple = 0.0;
vec2 disturbance = vec2(0.0);
if (wetness > 0.012) {
disturbance = vec2(
noise2(p * 2.35 + vec2(11.1, 3.7)),
noise2(p * 2.35 + vec2(2.7, 17.9))
) - 0.5;
disturbance *= 0.022 * (1.04 - 0.65 * puddle);
#ifndef FX_LOW
if (uRain > 0.035 && closeDetail > 0.02) {
vec2 q = p * 1.47;
vec2 cell = floor(q);
vec2 seed = hash22(cell);
vec2 delta = fract(q) - (0.15 + seed * 0.70);
float radius = length(delta);
float phase = fract(uTime * 0.83 + hash12(cell + 8.4));
float wave = radius - phase * 0.43;
float ring = exp(-abs(wave) * 42.0) *
(1.0 - phase) * (1.0 - phase);
rainRipple = ring * uRain * closeDetail;
disturbance += delta / max(radius, 0.001) *
sin(wave * 94.0) * rainRipple * 0.054;
disturbance += (
vec2(
noise2(p * 9.1 + uTime * 0.19),
noise2(p * 9.1 - uTime * 0.15 + 6.7)
) - 0.5
) * 0.009 * uRain * closeDetail;
}
#endif
}
vec3 N = normalize(
geometricNormal +
vec3(disturbance.x, 0.0, disturbance.y) * wetness
);
float ndv = clamp(dot(N, V), 0.0, 1.0);
float grazing = pow5(1.0 - ndv);
float fresnel = 0.028 + 0.972 * grazing;
vec3 R = reflect(-V, N);
float sunDiffuse = max(dot(N, uSun), 0.0);
float moonDiffuse = max(dot(N, uMoon), 0.0);
vec3 illumination = uAmbient +
uSunColor * sunDiffuse * uSunPower * 0.89 +
vec3(0.21, 0.30, 0.49) * moonDiffuse *
uMoonPower * 0.23;
vec3 rgb = albedo * illumination;
rgb *= 1.0 - wetness * 0.39;
vec3 skyReflection = atmosphere(R);
float skyAmount = wetness *
(0.065 + 0.57 * fresnel) *
(0.58 + 0.42 * puddle);
rgb = mix(rgb, skyReflection, skyAmount);
if (wetness > 0.012) {
float sunAlignment = max(dot(R, uSun), 0.0);
float moonAlignment = max(dot(R, uMoon), 0.0);
float sunSpecular =
pow(sunAlignment, mix(88.0, 690.0, puddle)) * 2.35 +
pow(sunAlignment, 29.0) * 0.17;
float moonSpecular =
pow(moonAlignment, 160.0) * 0.42;
rgb += uSunColor * sunSpecular *
uSunPower * wetness *
(0.13 + 0.87 * fresnel);
rgb += vec3(0.42, 0.57, 0.82) *
moonSpecular * uMoonPower *
wetness * (0.2 + fresnel);
vec2 distortion = disturbance *
(0.40 + grazing * 0.87) *
(0.72 + 0.28 * closeDetail);
distortion.y += (medium - 0.5) *
0.003 * roughness;
vec3 reflected = mirrorSample(
distortion,
roughness,
grazing
);
float reflectionStrength =
wetness *
(0.29 + 1.12 * fresnel) *
(0.58 + 0.42 * puddle);
rgb += reflected * reflectionStrength;
rgb += skyReflection * rainRipple * 0.075;
}
rgb += nearbyLights(
vWorld, N, R, wetness, 0.0
) * horizontal;
rgb = applyAtmosphere(rgb, distanceToEye);
gl_FragColor = vec4(max(rgb, vec3(0.0)), 1.0);
}
`;
const WATER_FRAGMENT = `
varying vec3 vWorld;
varying vec3 vNormalWorld;
varying vec2 vTex;
${NOISE}
${ENVIRONMENT}
${LOCAL_LIGHTS}
${REFLECTION_SAMPLE}
vec2 waveSlope(
vec2 p,
vec2 direction,
float frequency,
float speed,
float amplitude
) {
float phase = dot(p, direction) * frequency + uTime * speed;
return direction * cos(phase) * amplitude;
}
void main() {
vec3 eye = cameraPosition - vWorld;
float distanceToEye = max(length(eye), 0.001);
vec3 V = eye / distanceToEye;
vec2 p = vWorld.xz;
float detailFade = 1.0 - smoothstep(
25.0, 175.0, distanceToEye
);
vec2 slope = vec2(0.0);
slope += waveSlope(
p, vec2(0.9701, 0.2425), 1.14, 0.71, 0.046
);
slope += waveSlope(
p, vec2(-0.3939, 0.9191), 2.07, -1.18, 0.032
);
slope += waveSlope(
p, vec2(0.7894, 0.6139), 3.87, 1.43, 0.019
);
slope += waveSlope(
p, vec2(0.1736, -0.9848), 6.21, 1.87,
0.018 * detailFade
);
#ifndef FX_LOW
slope += waveSlope(
p, vec2(-0.8575, 0.5145), 9.56, -2.48,
0.013 * detailFade
);
slope += waveSlope(
p, vec2(0.6732, -0.7395), 14.33, 3.76,
0.009 * detailFade
);
vec2 drift = vec2(uTime * 0.075, -uTime * 0.043);
slope += (
vec2(
noise2(p * 2.95 + drift),
noise2(p * 3.37 - drift + 19.6)
) - 0.5
) * 0.039 * detailFade;
#endif
slope *= (1.0 + 0.86 * uRain);
vec3 baseNormal = normalize(vNormalWorld);
if (dot(baseNormal, V) < 0.0) {
baseNormal = -baseNormal;
}
vec3 N = normalize(
baseNormal + vec3(-slope.x, 0.0, -slope.y)
);
vec3 R = reflect(-V, N);
float ndv = clamp(dot(N, V), 0.0, 1.0);
float fresnel = 0.022 + 0.978 * pow5(1.0 - ndv);
float current = noise2(
p * 0.069 + vec2(uTime * 0.007, uTime * 0.003)
);
vec3 deep = mix(
vec3(0.018, 0.057, 0.052),
vec3(0.077, 0.091, 0.052),
current
);
vec3 riverColor = deep *
(uAmbient * 1.22 +
uSunColor * uSunPower * max(uSun.y, 0.0) * 0.44);
riverColor += vec3(0.003, 0.008, 0.011) * uNight;
vec3 reflectedSky = atmosphere(R);
#ifndef FX_LOW
vec2 cloudUV = R.xz / (0.30 + abs(R.y));
float reflectedCloud = fbm3(
cloudUV * 1.89 +
vec2(uTime * 0.0064, uTime * 0.0021)
);
reflectedCloud = smoothstep(
0.53 - uRain * 0.15,
0.73 - uRain * 0.15,
reflectedCloud
);
reflectedSky = mix(
reflectedSky,
uHorizon * (0.95 - 0.31 * uRain),
reflectedCloud * 0.38
);
#endif
vec3 rgb = mix(
riverColor,
reflectedSky,
0.17 + 0.83 * fresnel
);
float sunDot = max(dot(R, uSun), 0.0);
float moonDot = max(dot(R, uMoon), 0.0);
float glitter =
pow(sunDot, 920.0) * 5.6 +
pow(sunDot, 186.0) * 1.36 +
pow(sunDot, 43.0) * 0.19;
float moonGlitter =
pow(moonDot, 480.0) * 1.36 +
pow(moonDot, 99.0) * 0.29;
rgb += uSunColor * glitter *
uSunPower * (0.14 + 0.86 * fresnel);
rgb += vec3(0.47, 0.62, 0.91) *
moonGlitter * uMoonPower *
(0.21 + 0.79 * fresnel);
vec3 artificial = mirrorSample(
vec2(slope.x, -slope.y) * 0.061,
0.76,
fresnel
);
rgb += artificial * (0.22 + 0.79 * fresnel);
rgb += nearbyLights(
vWorld, N, R, 1.0, 1.0
);
rgb = applyAtmosphere(rgb, distanceToEye);
gl_FragColor = vec4(max(rgb, vec3(0.0)), 1.0);
}
`;
const GLOW_VERTEX = `
attribute vec3 aTint;
attribute vec3 aShape;
uniform float uTime;
uniform float uLampPower;
uniform float uPlane;
uniform float uRain;
varying vec2 vGlowUV;
varying vec3 vGlowColor;
varying float vKind;
varying float vDistance;
void main() {
vec3 center = position;
#ifdef FX_MIRROR
center.y = 2.0 * uPlane - center.y;
#endif
vec4 mv = viewMatrix * vec4(center, 1.0);
float distanceToEye = length(mv.xyz);
float radius = aShape.x;
float intensity = aShape.y;
float kind = aShape.z;
float farFade = 1.0 - smoothstep(69.0, 175.0, distanceToEye);
float nearFade = smoothstep(0.17, 1.03, distanceToEye);
float lamp = 1.0 - step(0.5, kind);
float scale = radius *
(1.0 + min(distanceToEye, 85.0) * 0.0053);
vec2 extent = vec2(scale);
#ifdef FX_MIRROR
extent.x *= mix(0.81, 1.0, kind);
extent.y *= mix(2.35, 1.37, kind);
#else
extent.y *= mix(1.06, 0.71, kind);
float push = min(
0.36,
max(0.018, radius * 0.125)
);
mv.xyz *= 1.0 - min(
0.18,
push / max(distanceToEye, 0.1)
);
#endif
mv.xy += uv * extent;
float weatherGlow = 1.0 + 0.34 * uRain;
vGlowUV = uv;
vGlowColor = aTint *
intensity *
farFade *
nearFade *
mix(0.13 + 0.87 * uLampPower, uLampPower, lamp) *
weatherGlow;
vKind = kind;
vDistance = distanceToEye;
gl_Position = projectionMatrix * mv;
}
`;
const GLOW_FRAGMENT = `
varying vec2 vGlowUV;
varying vec3 vGlowColor;
varying float vKind;
varying float vDistance;
uniform float uFogDensity;
uniform float uRain;
void main() {
float r2 = dot(vGlowUV, vGlowUV);
if (r2 >= 1.0) discard;
float edge = 1.0 - r2;
float soft = exp(-5.4 * r2) * edge * edge;
float halo = edge * edge / (1.0 + 16.0 * r2);
float lampCore = exp(-155.0 * r2);
float signCore = exp(-18.0 * r2);
float core = mix(lampCore, signCore * 0.20, vKind);
float intensity =
soft * 0.23 +
halo * (0.45 + 0.24 * uRain) +
core * 3.95;
#ifdef FX_MIRROR
intensity =
soft * 0.47 +
halo * 0.37 +
core * 4.3;
float streak = exp(-abs(vGlowUV.x) * 15.0) *
(1.0 - abs(vGlowUV.y));
intensity += streak * 0.22 * (1.0 - vKind);
#endif
float fogAmount = vDistance * uFogDensity;
float transmittance = exp(-fogAmount * fogAmount * 0.61);
vec3 rgb = vGlowColor * intensity * transmittance;
gl_FragColor = vec4(rgb, 1.0);
}
`;
const NEON_VERTEX = `
uniform float uPlane;
uniform mat3 uMapMatrix;
varying vec2 vNeonUV;
varying float vDistance;
void main() {
vec4 world = modelMatrix * vec4(position, 1.0);
world.y = 2.0 * uPlane - world.y;
vNeonUV = (uMapMatrix * vec3(uv, 1.0)).xy;
vDistance = length(cameraPosition - world.xyz);
gl_Position = projectionMatrix * viewMatrix * world;
}
`;
const NEON_FRAGMENT = `
uniform sampler2D uSignMap;
uniform float uMapped;
uniform float uOpacity;
uniform float uLampPower;
uniform float uFogDensity;
uniform vec3 uEmission;
varying vec2 vNeonUV;
varying float vDistance;
void main() {
vec4 texel = vec4(1.0);
if (uMapped > 0.5) {
texel = texture2D(uSignMap, vNeonUV);
}
float alpha = texel.a * uOpacity;
if (alpha < 0.035) discard;
float f = vDistance * uFogDensity;
vec3 emission = texel.rgb * uEmission * alpha;
emission *= (0.19 + 0.81 * uLampPower) *
exp(-f * f);
gl_FragColor = vec4(emission, 1.0);
}
`;
const POST_VERTEX = `
varying vec2 vUv;
void main() {
vUv = position.xy * 0.5 + 0.5;
gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;
const EXTRACT_FRAGMENT = `
uniform sampler2D uInput;
uniform vec2 uTexel;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
vec3 prefilter(vec3 c) {
float brightness = max(max(c.r, c.g), c.b);
float soft = clamp(
brightness - uThreshold + uKnee,
0.0,
2.0 * uKnee
);
soft = soft * soft / (4.0 * uKnee + 0.0001);
float contribution = max(
soft,
brightness - uThreshold
) / max(brightness, 0.0001);
return min(c * contribution, vec3(12.0));
}
void main() {
vec2 d = uTexel;
vec3 a = prefilter(texture2D(
uInput, vUv + d * vec2(-0.5, -0.5)
).rgb);
vec3 b = prefilter(texture2D(
uInput, vUv + d * vec2(0.5, -0.5)
).rgb);
vec3 c = prefilter(texture2D(
uInput, vUv + d * vec2(-0.5, 0.5)
).rgb);
vec3 e = prefilter(texture2D(
uInput, vUv + d * vec2(0.5, 0.5)
).rgb);
gl_FragColor = vec4((a + b + c + e) * 0.25, 1.0);
}
`;
const BLUR_FRAGMENT = `
uniform sampler2D uInput;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
vec3 c = texture2D(uInput, vUv).rgb * 0.2270270270;
c += texture2D(
uInput, vUv + uStep * 1.3846153846
).rgb * 0.3162162162;
c += texture2D(
uInput, vUv - uStep * 1.3846153846
).rgb * 0.3162162162;
c += texture2D(
uInput, vUv + uStep * 3.2307692308
).rgb * 0.0702702703;
c += texture2D(
uInput, vUv - uStep * 3.2307692308
).rgb * 0.0702702703;
gl_FragColor = vec4(c, 1.0);
}
`;
const DOWN_FRAGMENT = `
uniform sampler2D uInput;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
vec2 d = uTexel * 0.79;
vec3 c = texture2D(
uInput, vUv + vec2(-d.x, -d.y)
).rgb;
c += texture2D(
uInput, vUv + vec2(d.x, -d.y)
).rgb;
c += texture2D(
uInput, vUv + vec2(-d.x, d.y)
).rgb;
c += texture2D(
uInput, vUv + vec2(d.x, d.y)
).rgb;
gl_FragColor = vec4(c * 0.25, 1.0);
}
`;
const FINAL_FRAGMENT = `
varying vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uBloomHalf;
uniform sampler2D uBloomQuarter;
uniform float uExposure;
uniform float uDay;
uniform float uNight;
uniform float uGolden;
uniform float uRain;
uniform float uFrame;
uniform float uEncode;
uniform float uHDR;
vec3 filmic(vec3 x) {
x = max(x, vec3(0.0));
vec3 numerator = x * (2.51 * x + 0.03);
vec3 denominator = x * (2.43 * x + 0.59) + 0.14;
return clamp(numerator / denominator, 0.0, 1.0);
}
vec3 linearToDisplay(vec3 c) {
c = max(c, vec3(0.0));
vec3 lower = c * 12.92;
vec3 upper = 1.055 * pow(
c, vec3(1.0 / 2.4)
) - 0.055;
return mix(
lower,
upper,
step(vec3(0.0031308), c)
);
}
float grainHash(vec2 p) {
vec3 q = fract(vec3(p.xyx) * 0.1031);
q += dot(q, q.yzx + 33.33);
return fract((q.x + q.y) * q.z);
}
void main() {
vec3 rgb = texture2D(uScene, vUv).rgb;
vec3 bloom = texture2D(uBloomQuarter, vUv).rgb;
#ifdef FX_LOW
bloom *= 0.88;
#else
bloom = bloom * 0.62 +
texture2D(uBloomHalf, vUv).rgb * 0.50;
#endif
float bloomPower =
0.19 + 0.22 * uNight +
0.066 * uGolden + 0.105 * uRain;
bloomPower *= mix(1.88, 1.0, uHDR);
rgb += bloom * bloomPower;
rgb *= uExposure;
float luminance = dot(
rgb, vec3(0.2126, 0.7152, 0.0722)
);
float shadows = 1.0 - smoothstep(
0.065, 0.57, luminance
);
float highlights = smoothstep(
0.19, 1.37, luminance
);
vec3 shadowTint = mix(
vec3(0.968, 0.995, 1.034),
vec3(0.875, 0.971, 1.115),
uNight
);
vec3 highlightTint = mix(
vec3(1.021, 1.003, 0.976),
vec3(1.127, 1.013, 0.862),
uGolden
);
rgb *= mix(vec3(1.0), shadowTint, shadows);
rgb *= mix(vec3(1.0), highlightTint, highlights);
rgb *= mix(
vec3(1.0),
vec3(0.963, 0.994, 1.039),
uRain * 0.72
);
float saturation =
1.045 + 0.065 * uGolden -
0.105 * uRain - 0.028 * uNight;
float gray = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
rgb = mix(vec3(gray), rgb, saturation);
rgb = filmic(rgb);
vec2 centered = (vUv - 0.5) * 2.0;
float radius2 = dot(centered, centered);
float vignette = 1.0 -
(0.103 + 0.038 * uNight) *
smoothstep(0.19, 1.91, radius2);
rgb *= vignette;
if (uEncode > 0.5) {
rgb = linearToDisplay(rgb);
}
vec2 grainOffset = vec2(
fract(uFrame * 0.754877666) * 157.0,
fract(uFrame * 0.569840296) * 113.0
);
float grain = grainHash(
floor(gl_FragCoord.xy) + grainOffset
) - 0.5;
float displayLuma = dot(
rgb, vec3(0.2126, 0.7152, 0.0722)
);
float grainStrength = mix(
0.008, 0.014, uNight
) * (0.48 + 0.52 * (1.0 - displayLuma));
rgb += grain * grainStrength *
mix(0.34, 1.0, uEncode);
gl_FragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
}
`;
const POSTER_FRAGMENT = `
varying vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uBloomHalf;
uniform sampler2D uBloomQuarter;
uniform sampler2D uDepth;
uniform vec2 uPx;
uniform vec2 uNearFar;
uniform vec3 uInk;
uniform float uInkAmt;
uniform float uInkFar;
uniform vec3 uTintS;
uniform vec3 uTintH;
uniform float uSat;
uniform float uBloomAmt;
uniform float uVig;
uniform vec3 uVigCol;
uniform float uGrain;
uniform float uCell;
uniform float uEncode;
float pHash(vec2 p) {
vec3 q = fract(vec3(p.xyx) * 0.1031);
q += dot(q, q.yzx + 33.33);
return fract((q.x + q.y) * q.z);
}
vec3 toDisplay(vec3 c) {
c = max(c, vec3(0.0));
return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
#ifdef FX_INK
float invZ(vec2 uv) {
float d = texture2D(uDepth, uv).x;
return (uNearFar.y - d * (uNearFar.y - uNearFar.x)) / (uNearFar.x * uNearFar.y);
}
#endif
void main() {
vec3 rgb = texture2D(uScene, vUv).rgb;
#ifdef FX_INK
float qc = invZ(vUv);
float ql = invZ(vUv - vec2(uPx.x, 0.0));
float qr = invZ(vUv + vec2(uPx.x, 0.0));
float qd = invZ(vUv - vec2(0.0, uPx.y));
float qu = invZ(vUv + vec2(0.0, uPx.y));
float lap = max(abs(ql + qr - 2.0 * qc), abs(qd + qu - 2.0 * qc)) / max(min(min(ql, qr), min(qd, qu)), 1e-7);
float zc = 1.0 / max(qc, 1e-7);
float ink = smoothstep(0.012, 0.045, lap) * (1.0 - smoothstep(uInkFar * 0.45, uInkFar, zc));
rgb = mix(rgb, uInk, ink * uInkAmt);
#endif
vec3 bloom = texture2D(uBloomQuarter, vUv).rgb;
#ifndef FX_LOW
bloom = bloom * 0.6 + texture2D(uBloomHalf, vUv).rgb * 0.5;
#endif
rgb += bloom * uBloomAmt;
float lum = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
rgb *= mix(uTintS, vec3(1.0), smoothstep(0.0, 0.42, lum));
rgb *= mix(vec3(1.0), uTintH, smoothstep(0.35, 1.0, lum));
lum = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
rgb = mix(vec3(lum), rgb, uSat);
vec3 over = max(rgb - 0.8, vec3(0.0));
rgb = min(rgb, vec3(0.8)) + 0.2 * (1.0 - exp(-over * 3.2));
vec2 cc = (vUv - 0.5) * 2.0;
rgb = mix(rgb, rgb * uVigCol, uVig * smoothstep(0.35, 1.9, dot(cc, cc)));
if (uEncode > 0.5) rgb = toDisplay(rgb);
vec2 px = floor(gl_FragCoord.xy);
float fine = pHash(px) - 0.5;
px = floor(px / uCell);
float stip = pHash(floor(px * 0.5) + 71.3);
fine = mix(fine, pHash(px) - 0.5, step(1.5, uCell));
float dl = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
float mid = 1.0 - abs(dl * 2.0 - 1.0);
rgb += fine * uGrain * 0.03;
rgb *= 1.0 - step(0.9, stip) * uGrain * 0.045 * (0.3 + 0.7 * mid);
rgb += step(stip, 0.05) * uGrain * 0.02 * mid;
gl_FragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
}
`;
const POST = {
uScene: uniform(null), uBloomHalf: uniform(null), uBloomQuarter: uniform(null), uDepth: uniform(null),
uPx: uniform(new T.Vector2(1, 1)), uNearFar: uniform(new T.Vector2(1, 1000)),
uInk: uniform(new T.Color(0.02, 0.09, 0.1)), uInkAmt: uniform(0.75), uInkFar: uniform(900),
uTintS: uniform(new T.Color(1, 1, 1)), uTintH: uniform(new T.Color(1, 1, 1)), uSat: uniform(1.05),
uBloomAmt: uniform(0.3), uVig: uniform(0.35), uVigCol: uniform(new T.Color(0.55, 0.6, 0.8)), uGrain: uniform(1), uCell: uniform(1), uEncode: uniform(1)
};
function sharedUniforms(extra) {
return Object.assign({}, U, extra || {});
}
function fxDefines() {
return low ? { FX_LOW: 1 } : {};
}
function makeShader(vertex, fragment, uniforms, options) {
return new T.ShaderMaterial(Object.assign({
vertexShader: vertex,
fragmentShader: fragment,
uniforms: uniforms,
defines: fxDefines(),
toneMapped: false,
fog: false
}, options || {}));
}
function groundMaterial(baseMap) {
if (baseMap && baseMap.matrixAutoUpdate) {
baseMap.updateMatrix();
}
const mat = makeShader(
SURFACE_VERTEX,
GROUND_FRAGMENT,
sharedUniforms({
uBaseMap: uniform(baseMap || null),
uHasMap: uniform(baseMap ? 1 : 0),
uBaseColor: uniform(new T.Color(0.109, 0.112, 0.117)),
uMapMatrix: uniform(
baseMap && baseMap.matrix ?
baseMap.matrix : new T.Matrix3()
)
}),
{
side: T.DoubleSide,
depthTest: true,
depthWrite: true
}
);
mat.name = "GPTFX_WetAsphalt";
return mat;
}
function waterMaterial() {
const mat = makeShader(
SURFACE_VERTEX,
WATER_FRAGMENT,
sharedUniforms({
uMapMatrix: uniform(new T.Matrix3())
}),
{
side: T.DoubleSide,
depthTest: true,
depthWrite: true
}
);
mat.name = "GPTFX_River";
return mat;
}
function makeTarget(w, h, depth, name) {
const target = new T.WebGLRenderTarget(
Math.max(1, Math.floor(w)),
Math.max(1, Math.floor(h)),
{
minFilter: T.LinearFilter,
magFilter: T.LinearFilter,
wrapS: T.ClampToEdgeWrapping,
wrapT: T.ClampToEdgeWrapping,
format: T.RGBAFormat,
type: hdr ? T.HalfFloatType : T.UnsignedByteType,
depthBuffer: !!depth,
stencilBuffer: false,
generateMipmaps: false
}
);
target.texture.name = name;
target.texture.encoding = T.LinearEncoding;
target.texture.generateMipmaps = false;
return target;
}
function disposeTargets() {
const targets = [
sceneRT, reflectRT,
halfA, halfB,
quarterA, quarterB
];
for (let i = 0; i < targets.length; i++) {
if (targets[i]) targets[i].dispose();
}
sceneRT = null;
reflectRT = null;
halfA = null;
halfB = null;
quarterA = null;
quarterB = null;
U.uReflection.value = null;
}
function allocateTargets(width, height) {
const capPixels = low ? 650000 : 2200000;
const capEdge = low ? 1152 : 2304;
const maxTexture = renderer.capabilities.maxTextureSize;
const scale = Math.min(
1,
Math.sqrt(capPixels / Math.max(1, width * height)),
capEdge / Math.max(width, height),
maxTexture / Math.max(width, height)
);
const w = Math.max(1, Math.floor(width * scale));
const h = Math.max(1, Math.floor(height * scale));
const hw = Math.max(1, Math.floor(w * 0.5));
const hh = Math.max(1, Math.floor(h * 0.5));
const qw = Math.max(1, Math.floor(w * 0.25));
const qh = Math.max(1, Math.floor(h * 0.25));
if (
sceneRT &&
sceneRT.width === w &&
sceneRT.height === h
) {
return;
}
disposeTargets();
sceneRT = makeTarget(w, h, true, "GPTFX.Scene");
if (wantDepth) {
sceneRT.depthTexture = new T.DepthTexture(w, h);
sceneRT.depthTexture.minFilter = T.NearestFilter;
sceneRT.depthTexture.magFilter = T.NearestFilter;
}
if (!low) {
reflectRT = makeTarget(qw, qh, false, "GPTFX.Reflection");
halfA = makeTarget(hw, hh, false, "GPTFX.BloomHalfA");
halfB = makeTarget(hw, hh, false, "GPTFX.BloomHalfB");
}
quarterA = makeTarget(qw, qh, false, "GPTFX.BloomQuarterA");
quarterB = makeTarget(qw, qh, false, "GPTFX.BloomQuarterB");
U.uSceneSize.value.set(w, h);
U.uReflectionSize.value.set(qw, qh);
U.uReflection.value = reflectRT ? reflectRT.texture : null;
}
function resize(w, h) {
if (!renderer) return;
w = Math.max(1, Math.floor(Number(w) || 1));
h = Math.max(1, Math.floor(Number(h) || 1));
renderer.setSize(w, h, false);
if (camera && camera.isPerspectiveCamera) {
camera.aspect = w / h;
camera.updateProjectionMatrix();
}
renderer.getDrawingBufferSize(drawingSize);
allocateTargets(drawingSize.x, drawingSize.y);
}
function createSky() {
const geometry = new T.SphereGeometry(
1,
low ? 24 : 36,
low ? 12 : 20
);
const material = makeShader(
SKY_VERTEX,
SKY_FRAGMENT,
sharedUniforms(),
{
side: T.BackSide,
depthWrite: false,
depthTest: true,
depthFunc: T.LessEqualDepth,
transparent: false,
blending: T.NoBlending
}
);
sky = new T.Mesh(geometry, material);
sky.name = "GPTFX_Atmosphere";
sky.frustumCulled = false;
sky.renderOrder = 100000;
sky.layers.enableAll();
scene.add(sky);
}
function createLighting() {
hemiLight = new T.HemisphereLight(0xffffff, 0xffffff, 1);
sunLight = new T.DirectionalLight(0xffffff, 1);
moonLight = new T.DirectionalLight(0xffffff, 0);
hemiLight.name = "GPTFX_Hemisphere";
sunLight.name = "GPTFX_Sun";
moonLight.name = "GPTFX_Moon";
sunLight.castShadow = false;
moonLight.castShadow = false;
hemiLight.layers.enableAll();
sunLight.layers.enableAll();
moonLight.layers.enableAll();
scene.add(hemiLight);
scene.add(sunLight);
scene.add(moonLight);
scene.add(sunLight.target);
scene.add(moonLight.target);
previousFog = scene.fog;
fog = new T.FogExp2(0x8296a1, 0.002);
scene.fog = fog;
}
function positionLighting() {
if (!sunLight) return;
sunLight.target.position.copy(cameraPos);
moonLight.target.position.copy(cameraPos);
sunLight.position.copy(cameraPos).addScaledVector(
U.uSun.value, 140
);
moonLight.position.copy(cameraPos).addScaledVector(
U.uMoon.value, 140
);
}
function setTime(hour0to24, rainAmount0to1) {
let hour = Number(hour0to24);
let rain = Number(rainAmount0to1);
if (!Number.isFinite(hour)) hour = currentHour;
if (!Number.isFinite(rain)) rain = currentRain;
hour = ((hour % 24) + 24) % 24;
rain = clamp(rain, 0, 1);
currentHour = hour;
currentRain = rain;
const angle = (hour - 6) * PI / 12;
const sinAngle = Math.sin(angle);
const cosAngle = Math.cos(angle);
const sun = U.uSun.value;
const moon = U.uMoon.value;
sun.set(
cosAngle,
sinAngle * 0.9063078,
-sinAngle * 0.4226183
).normalize();
moon.set(
-cosAngle * 0.979 - 0.118 * sinAngle,
-sinAngle * 0.867 + 0.073 * cosAngle,
sinAngle * 0.445 - 0.185 * cosAngle
).normalize();
const elevation = sun.y;
const day = smooth(-0.17, 0.22, elevation);
const night = 1 - smooth(-0.22, 0.041, elevation);
const twilight =
smooth(-0.23, -0.015, elevation) *
(1 - smooth(0.055, 0.31, elevation));
const golden =
smooth(-0.075, 0.025, elevation) *
(1 - smooth(0.16, 0.53, elevation));
const directVisibility = smooth(-0.055, 0.045, elevation);
const sunPower =
directVisibility *
(0.49 + 1.19 * Math.pow(Math.max(0, elevation), 0.56)) *
(1 - rain * 0.81);
const moonPower =
smooth(-0.031, 0.28, moon.y) *
night *
(0.84 - rain * 0.61);
const wet = Math.pow(rain, 0.67);
U.uHour.value = hour;
U.uRain.value = rain;
U.uWet.value = wet;
U.uDay.value = day;
U.uNight.value = night;
U.uGolden.value = golden;
U.uSunPower.value = sunPower;
U.uMoonPower.value = moonPower;
U.uLampPower.value = clamp(
0.055 + (1 - smooth(-0.086, 0.189, elevation)) * 0.945 +
rain * 0.22,
0.055, 1
);
const sunColor = U.uSunColor.value;
sunColor.setRGB(1.0, 0.382, 0.139);
tempColor.setRGB(1.0, 0.755, 0.478);
sunColor.lerp(tempColor, smooth(-0.027, 0.164, elevation));
tempColor.setRGB(1.0, 0.952, 0.828);
sunColor.lerp(tempColor, smooth(0.14, 0.65, elevation));
tempColor.setRGB(0.85, 0.89, 0.94);
sunColor.lerp(tempColor, rain * 0.59);
const zenith = U.uZenith.value;
zenith.setRGB(0.0046, 0.0091, 0.024);
tempColor.setRGB(0.046, 0.103, 0.235);
zenith.lerp(tempColor, smooth(-0.20, 0.055, elevation));
tempColor.setRGB(0.111, 0.303, 0.635);
zenith.lerp(tempColor, smooth(0.025, 0.74, elevation));
tempColor.setRGB(
mix(0.011, 0.185, day),
mix(0.016, 0.229, day),
mix(0.028, 0.278, day)
);
zenith.lerp(tempColor, rain * 0.91);
const horizon = U.uHorizon.value;
horizon.setRGB(0.025, 0.037, 0.066);
tempColor.setRGB(0.734, 0.309, 0.137);
horizon.lerp(tempColor, twilight * 0.91);
tempColor.setRGB(0.945, 0.635, 0.362);
horizon.lerp(tempColor, golden * 0.79);
tempColor.setRGB(0.651, 0.768, 0.848);
horizon.lerp(tempColor, smooth(0.11, 0.62, elevation));
tempColor.setRGB(
mix(0.031, 0.361, day),
mix(0.044, 0.414, day),
mix(0.061, 0.466, day)
);
horizon.lerp(tempColor, rain * 0.82);
const fogColor = U.uFogColor.value;
fogColor.copy(horizon);
fogColor.lerp(zenith, 0.13);
fogColor.multiplyScalar(0.88 + 0.09 * day);
U.uFogDensity.value =
0.00178 +
0.00057 * night +
0.00052 * golden +
0.00415 * rain;
const ambient = U.uAmbient.value;
ambient.setRGB(0.069, 0.089, 0.139);
tempColor.setRGB(0.49, 0.537, 0.61);
ambient.lerp(tempColor, day);
tempColor.setRGB(0.43, 0.376, 0.337);
ambient.lerp(tempColor, golden * 0.64);
ambient.multiplyScalar(1.0 - rain * 0.235);
U.uExposure.value =
(0.935 + night * 0.458 + golden * 0.029 + rain * 0.102) *
(hdr ? 1 : 1.065);
U.uReflectOn.value =
!low && reflectRT && (wet > 0.015 || waterVisible()) ? 1 : 0;
if (fog) {
fog.color.copy(fogColor);
fog.density = U.uFogDensity.value;
}
if (sunLight) {
const physicalScale =
renderer && renderer.physicallyCorrectLights ? PI : 1;
sunLight.color.copy(sunColor);
sunLight.intensity = sunPower * 1.075 * physicalScale;
moonLight.color.setRGB(0.38, 0.53, 0.81);
moonLight.intensity = moonPower * 0.157 * physicalScale;
hemiLight.color.copy(ambient).multiplyScalar(1.35);
hemiLight.groundColor.setRGB(
mix(0.039, 0.251, day),
mix(0.036, 0.218, day),
mix(0.044, 0.188, day)
);
hemiLight.groundColor.multiplyScalar(1 - rain * 0.28);
hemiLight.intensity = 0.95 * physicalScale;
positionLighting();
}
}
let waterMaterialCount = 0;
function waterVisible() {
return waterMaterialCount > 0;
}
function makeWaterMaterial() {
const material = waterMaterial();
waterMaterialCount++;
let disposed = false;
material.addEventListener("dispose", function () {
if (!disposed) {
disposed = true;
waterMaterialCount = Math.max(0, waterMaterialCount - 1);
}
});
return material;
}
function makePostMaterial(fragment, uniforms) {
return makeShader(
POST_VERTEX,
fragment,
uniforms,
{
depthTest: false,
depthWrite: false,
blending: T.NoBlending,
transparent: false
}
);
}
function createPost() {
postScene = new T.Scene();
postCamera = new T.Camera();
postGeometry = new T.BufferGeometry();
postGeometry.setAttribute(
"position",
new T.Float32BufferAttribute([
-1, -1, 0,
3, -1, 0,
-1,  3, 0
], 3)
);
extractMaterial = makePostMaterial(
EXTRACT_FRAGMENT,
{
uInput: uniform(null),
uTexel: uniform(new T.Vector2()),
uThreshold: uniform(0.9),
uKnee: uniform(0.32)
}
);
blurMaterial = makePostMaterial(
BLUR_FRAGMENT,
{
uInput: uniform(null),
uStep: uniform(new T.Vector2())
}
);
downMaterial = makePostMaterial(
DOWN_FRAGMENT,
{
uInput: uniform(null),
uTexel: uniform(new T.Vector2())
}
);
finalMaterial = makePostMaterial(
FINAL_FRAGMENT,
{
uScene: uniform(null),
uBloomHalf: uniform(null),
uBloomQuarter: uniform(null),
uExposure: U.uExposure,
uDay: U.uDay,
uNight: U.uNight,
uGolden: U.uGolden,
uRain: U.uRain,
uHDR: U.uHDR,
uFrame: uniform(0),
uEncode: uniform(1)
}
);
if (poster) {
posterMaterial = makePostMaterial(POSTER_FRAGMENT, POST);
if (wantDepth) posterMaterial.defines.FX_INK = 1;
}
postMesh = new T.Mesh(postGeometry, finalMaterial);
postMesh.name = "GPTFX_PostTriangle";
postMesh.frustumCulled = false;
postScene.add(postMesh);
}
function postPass(material, destination) {
postMesh.material = material;
renderer.setRenderTarget(destination);
renderer.render(postScene, postCamera);
}
function blur(input, intermediate, radius) {
const uniforms = blurMaterial.uniforms;
uniforms.uInput.value = input.texture;
uniforms.uStep.value.set(radius / input.width, 0);
postPass(blurMaterial, intermediate);
uniforms.uInput.value = intermediate.texture;
uniforms.uStep.value.set(0, radius / intermediate.height);
postPass(blurMaterial, input);
}
function renderBloom() {
const u = extractMaterial.uniforms;
u.uInput.value = sceneRT.texture;
const threshold = hdr ?
0.89 - 0.25 * U.uNight.value :
0.69 - 0.18 * U.uNight.value;
u.uThreshold.value = TUNE.threshold >= 0 ? TUNE.threshold : threshold;
u.uKnee.value = TUNE.knee >= 0 ? TUNE.knee : (hdr ? 0.31 : 0.205);
if (low) {
u.uTexel.value.set(
2 / sceneRT.width,
2 / sceneRT.height
);
postPass(extractMaterial, quarterA);
blur(quarterA, quarterB, 1.28 * TUNE.radius);
} else {
u.uTexel.value.set(
1 / sceneRT.width,
1 / sceneRT.height
);
postPass(extractMaterial, halfA);
blur(halfA, halfB, 1.04 * TUNE.radius);
downMaterial.uniforms.uInput.value = halfA.texture;
downMaterial.uniforms.uTexel.value.set(
1 / halfA.width,
1 / halfA.height
);
postPass(downMaterial, quarterA);
blur(quarterA, quarterB, 1.54 * TUNE.radius);
}
}
function glowMaterial(mirrored) {
const defines = fxDefines();
if (mirrored) defines.FX_MIRROR = 1;
return makeShader(
GLOW_VERTEX,
GLOW_FRAGMENT,
sharedUniforms(),
{
defines: defines,
blending: T.AdditiveBlending,
transparent: true,
depthWrite: false,
depthTest: !mirrored,
side: T.FrontSide
}
);
}
function allocateGlows(capacity) {
const oldGeometry = glowGeometry;
glowCapacity = Math.max(16, capacity);
glowGeometry = new T.BufferGeometry();
glowPosition = new Float32Array(glowCapacity * 18);
glowTint = new Float32Array(glowCapacity * 18);
glowShape = new Float32Array(glowCapacity * 18);
const uv = new Float32Array(glowCapacity * 12);
const corners = [
-1, -1,
1, -1,
1,  1,
-1, -1,
1,  1,
-1,  1
];
for (let i = 0; i < glowCapacity; i++) {
uv.set(corners, i * 12);
}
const posAttribute = new T.BufferAttribute(glowPosition, 3);
const tintAttribute = new T.BufferAttribute(glowTint, 3);
const shapeAttribute = new T.BufferAttribute(glowShape, 3);
posAttribute.setUsage(T.DynamicDrawUsage);
tintAttribute.setUsage(T.DynamicDrawUsage);
shapeAttribute.setUsage(T.DynamicDrawUsage);
glowGeometry.setAttribute("position", posAttribute);
glowGeometry.setAttribute("aTint", tintAttribute);
glowGeometry.setAttribute("aShape", shapeAttribute);
glowGeometry.setAttribute("uv", new T.BufferAttribute(uv, 2));
glowGeometry.setDrawRange(0, 0);
if (glowMesh) glowMesh.geometry = glowGeometry;
if (reflectedGlowMesh) reflectedGlowMesh.geometry = glowGeometry;
if (oldGeometry) oldGeometry.dispose();
}
function createGlows() {
allocateGlows(Math.max(32, lamps.length + neons.length));
glowMesh = new T.Mesh(glowGeometry, glowMaterial(false));
glowMesh.name = "GPTFX_LightHalos";
glowMesh.frustumCulled = false;
glowMesh.renderOrder = 99000;
glowMesh.layers.enableAll();
scene.add(glowMesh);
if (!low) {
reflectedGlowMesh = new T.Mesh(
glowGeometry, glowMaterial(true)
);
reflectedGlowMesh.name = "GPTFX_ReflectedHalos";
reflectedGlowMesh.frustumCulled = false;
reflectedGlowMesh.renderOrder = 10000;
reflectedGlowMesh.layers.enableAll();
reflectionScene.add(reflectedGlowMesh);
}
}
function writeGlow(index, pos, tint, radius, power, kind) {
let at = index * 18;
for (let i = 0; i < 6; i++) {
glowPosition[at] = pos.x;
glowPosition[at + 1] = pos.y;
glowPosition[at + 2] = pos.z;
glowTint[at] = tint.r;
glowTint[at + 1] = tint.g;
glowTint[at + 2] = tint.b;
glowShape[at] = radius;
glowShape[at + 1] = power;
glowShape[at + 2] = kind;
at += 3;
}
}
function addLamp(x, y, z, colorHex) {
if (
!Number.isFinite(x) ||
!Number.isFinite(y) ||
!Number.isFinite(z)
) {
return;
}
const color = new T.Color(
colorHex === undefined ? 0xffbf73 : colorHex
);
const lamp = {
position: new T.Vector3(x, y, z),
color: color,
radius: clamp(1.08 + Math.abs(y) * 0.19, 1.1, 3.55),
intensity: 1.37,
kind: 0,
distanceSq: Infinity
};
lamps.push(lamp);
}
function brightestMaterial(material) {
if (!Array.isArray(material)) return material;
let selected = material[0] || null;
let best = -1;
for (let i = 0; i < material.length; i++) {
const m = material[i];
if (!m) continue;
const c = m.emissive || m.color;
const brightness = c ?
Math.max(c.r, c.g, c.b) : 0;
const value = brightness *
(m.emissiveIntensity === undefined ? 1 : m.emissiveIntensity);
if (value > best) {
best = value;
selected = m;
}
}
return selected;
}
function signEmission(material, out) {
if (!material) {
out.setRGB(1, 0.38, 0.12);
return 1;
}
let intensity = 1;
if (
material.emissive &&
Math.max(
material.emissive.r,
material.emissive.g,
material.emissive.b
) > 0.0001
) {
out.copy(material.emissive);
intensity = material.emissiveIntensity === undefined ?
1 : material.emissiveIntensity;
} else if (material.color) {
out.copy(material.color);
} else {
out.setRGB(1, 0.38, 0.12);
}
const peak = Math.max(out.r, out.g, out.b);
if (peak > 0.0001) {
out.multiplyScalar(1 / peak);
}
return clamp(intensity * peak, 0, 12);
}
function makeSignMaterial(source) {
const map = source && (
source.emissiveMap || source.map
);
if (map && map.matrixAutoUpdate) map.updateMatrix();
return makeShader(
NEON_VERTEX,
NEON_FRAGMENT,
{
uPlane: U.uPlane,
uLampPower: U.uLampPower,
uFogDensity: U.uFogDensity,
uSignMap: uniform(map || null),
uMapped: uniform(map ? 1 : 0),
uMapMatrix: uniform(
map && map.matrix ? map.matrix : new T.Matrix3()
),
uOpacity: uniform(1),
uEmission: uniform(new T.Color(1, 1, 1))
},
{
depthTest: false,
depthWrite: false,
blending: T.AdditiveBlending,
transparent: true,
side: T.DoubleSide
}
);
}
function makeNeonProxy(neon) {
if (low || !reflectionScene || neon.proxy) return;
const mesh = neon.mesh;
const source = mesh.material;
const material = Array.isArray(source) ?
source.map(makeSignMaterial) :
makeSignMaterial(source);
const proxy = new T.Mesh(mesh.geometry, material);
proxy.name = "GPTFX_NeonReflection";
proxy.matrixAutoUpdate = false;
proxy.frustumCulled = false;
proxy.visible = false;
proxy.layers.enableAll();
neon.proxy = proxy;
reflectionScene.add(proxy);
}
function addNeon(mesh) {
if (!mesh || !mesh.isMesh || !mesh.geometry) return;
if (neonLookup.has(mesh)) return;
neonLookup.add(mesh);
if (!mesh.geometry.boundingSphere) {
mesh.geometry.computeBoundingSphere();
}
const neon = {
mesh: mesh,
proxy: null,
position: new T.Vector3(),
color: new T.Color(1, 1, 1),
intensity: 1,
radius: 1,
kind: 1,
distanceSq: Infinity
};
neons.push(neon);
if (initialized && !low) makeNeonProxy(neon);
}
function visibleInScene(object) {
let p = object;
while (p) {
if (!p.visible) return false;
if (p === scene) return true;
p = p.parent;
}
return false;
}
function syncSignMaterial(proxyMaterial, sourceMaterial) {
if (!proxyMaterial) return;
if (!sourceMaterial || sourceMaterial.visible === false) {
proxyMaterial.visible = false;
return;
}
proxyMaterial.visible = true;
const u = proxyMaterial.uniforms;
const intensity = signEmission(
sourceMaterial, u.uEmission.value
);
u.uEmission.value.multiplyScalar(
intensity * (hdr ? 1.72 : 1.16)
);
u.uOpacity.value = sourceMaterial.opacity === undefined ?
1 : sourceMaterial.opacity;
const map = sourceMaterial.emissiveMap || sourceMaterial.map || null;
if (map && map.matrixAutoUpdate) map.updateMatrix();
u.uSignMap.value = map;
u.uMapped.value = map ? 1 : 0;
if (map && map.matrix) u.uMapMatrix.value = map.matrix;
}
function updateNeon(neon) {
const mesh = neon.mesh;
if (
!mesh ||
!mesh.geometry ||
!visibleInScene(mesh) ||
!mesh.layers.test(camera.layers)
) {
if (neon.proxy) neon.proxy.visible = false;
return false;
}
mesh.updateWorldMatrix(true, false);
if (!mesh.geometry.boundingSphere) {
mesh.geometry.computeBoundingSphere();
}
const sphere = mesh.geometry.boundingSphere;
if (!sphere || !Number.isFinite(sphere.radius)) {
if (neon.proxy) neon.proxy.visible = false;
return false;
}
neon.position.copy(sphere.center).applyMatrix4(mesh.matrixWorld);
neon.distanceSq = neon.position.distanceToSquared(cameraPos);
if (neon.distanceSq > 180 * 180) {
if (neon.proxy) neon.proxy.visible = false;
return false;
}
tempScale.setFromMatrixScale(mesh.matrixWorld);
neon.radius = clamp(
sphere.radius *
Math.max(tempScale.x, tempScale.y, tempScale.z) *
1.46,
0.49, 6.35
);
const source = brightestMaterial(mesh.material);
neon.intensity = signEmission(source, neon.color);
if (source && source.opacity !== undefined) {
neon.intensity *= source.opacity;
}
if (!source || source.visible === false || neon.intensity < 0.001) {
if (neon.proxy) neon.proxy.visible = false;
return false;
}
if (neon.proxy) {
const proxy = neon.proxy;
proxy.visible = U.uReflectOn.value > 0.5;
if (proxy.visible) {
proxy.geometry = mesh.geometry;
proxy.matrix.copy(mesh.matrixWorld);
proxy.matrixWorldNeedsUpdate = true;
if (Array.isArray(proxy.material)) {
for (let i = 0; i < proxy.material.length; i++) {
syncSignMaterial(
proxy.material[i],
Array.isArray(mesh.material) ?
mesh.material[i] : mesh.material
);
}
} else {
syncSignMaterial(proxy.material, source);
}
}
}
return true;
}
function considerLocal(source) {
if (source.distanceSq > 60 * 60) return;
const limit = low ? 3 : 6;
const dx = source.position.x - cameraPos.x;
const dz = source.position.z - cameraPos.z;
const along = dx * cameraForward.x + dz * cameraForward.z;
const score = source.distanceSq +
Math.max(0, -along) * 10;
source.localScore = score;
let index = candidates.length;
while (
index > 0 &&
candidates[index - 1].localScore > score
) {
index--;
}
if (index < limit + 1) {
candidates.splice(index, 0, source);
if (candidates.length > limit + 1) candidates.pop();
}
}
function applyLocalLights() {
const limit = low ? 3 : 6;
const cutoff = candidates.length > limit ?
candidates[limit].localScore : 3600;
for (let i = 0; i < 6; i++) {
const p = U.uLocalPos.value[i];
const c = U.uLocalColor.value[i];
const source = i < limit ? candidates[i] : null;
if (!source) {
p.set(0, 0, 0, 0);
c.setRGB(0, 0, 0);
continue;
}
const distance = Math.sqrt(source.distanceSq);
const farFade = 1 - smooth(31, 60, distance);
const rankFade = 1 - smooth(
cutoff * 0.73,
Math.max(cutoff * 0.73 + 0.01, cutoff),
source.localScore
);
const strength =
source.intensity *
U.uLampPower.value *
farFade *
rankFade *
(source.kind === 0 ? 1 : 0.68);
p.set(
source.position.x,
source.position.y,
source.position.z,
strength
);
c.copy(source.color);
}
}
function updateGlows() {
const required = lamps.length + neons.length;
if (required > glowCapacity) {
let size = glowCapacity;
while (size < required) size *= 2;
allocateGlows(size);
}
candidates.length = 0;
let count = 0;
const farDistance = low ? 125 : 175;
const farSq = farDistance * farDistance;
for (let i = 0; i < lamps.length; i++) {
const lamp = lamps[i];
lamp.distanceSq = lamp.position.distanceToSquared(cameraPos);
if (lamp.distanceSq > farSq) continue;
considerLocal(lamp);
tempPos.copy(lamp.position).sub(cameraPos);
if (tempPos.dot(cameraForward) < -lamp.radius * 2) continue;
writeGlow(
count++,
lamp.position,
lamp.color,
lamp.radius,
lamp.intensity,
0
);
}
for (let i = 0; i < neons.length; i++) {
const neon = neons[i];
if (!updateNeon(neon)) continue;
considerLocal(neon);
if (neon.distanceSq > farSq) continue;
tempPos.copy(neon.position).sub(cameraPos);
if (tempPos.dot(cameraForward) < -neon.radius * 2) continue;
writeGlow(
count++,
neon.position,
neon.color,
neon.radius,
Math.min(3.2, neon.intensity * 0.59),
1
);
}
applyLocalLights();
glowGeometry.setDrawRange(0, count * 6);
if (count > 0) {
const attributes = glowGeometry.attributes;
const changed = [
attributes.position,
attributes.aTint,
attributes.aShape
];
for (let i = 0; i < changed.length; i++) {
changed[i].updateRange.offset = 0;
changed[i].updateRange.count = count * 18;
changed[i].needsUpdate = true;
}
}
glowMesh.visible = count > 0;
if (reflectedGlowMesh) {
reflectedGlowMesh.visible = count > 0;
}
}
function supportsHalfFloat(r) {
const ext = r.extensions;
if (r.capabilities.isWebGL2) {
return ext.has("EXT_color_buffer_float") ||
ext.has("EXT_color_buffer_half_float");
}
return ext.has("OES_texture_half_float") &&
ext.has("OES_texture_half_float_linear") &&
ext.has("EXT_color_buffer_half_float");
}
function discardMaterial(m) {
if (!m) return;
if (Array.isArray(m)) {
for (let i = 0; i < m.length; i++) {
if (m[i]) m[i].dispose();
}
} else {
m.dispose();
}
}
function cleanup() {
if (!initialized) return;
disposeTargets();
if (scene) {
if (sky) scene.remove(sky);
if (glowMesh) scene.remove(glowMesh);
if (hemiLight) scene.remove(hemiLight);
if (sunLight) {
scene.remove(sunLight);
scene.remove(sunLight.target);
}
if (moonLight) {
scene.remove(moonLight);
scene.remove(moonLight.target);
}
if (scene.fog === fog) scene.fog = previousFog;
}
if (sky) {
sky.geometry.dispose();
sky.material.dispose();
}
if (glowMesh) glowMesh.material.dispose();
if (reflectedGlowMesh) reflectedGlowMesh.material.dispose();
if (glowGeometry) glowGeometry.dispose();
for (let i = 0; i < neons.length; i++) {
if (neons[i].proxy) {
discardMaterial(neons[i].proxy.material);
neons[i].proxy = null;
}
}
if (postGeometry) postGeometry.dispose();
discardMaterial(extractMaterial);
discardMaterial(blurMaterial);
discardMaterial(downMaterial);
discardMaterial(finalMaterial);
discardMaterial(posterMaterial);
posterMaterial = null;
sky = null;
glowMesh = null;
reflectedGlowMesh = null;
glowGeometry = null;
glowCapacity = 0;
hemiLight = null;
sunLight = null;
moonLight = null;
fog = null;
reflectionScene = null;
postScene = null;
postCamera = null;
postMesh = null;
postGeometry = null;
initialized = false;
}
function init(r, s, c, opts) {
if (
!r || !r.isWebGLRenderer ||
!s || !s.isScene ||
!c || !c.isCamera
) {
throw new TypeError(
"GPTFX.init requires a THREE.WebGLRenderer, THREE.Scene and THREE.Camera."
);
}
cleanup();
renderer = r;
scene = s;
camera = c;
low = !!(opts && opts.low);
host = !!(opts && opts.host);
poster = !!(opts && opts.poster);
wantDepth = poster && !!(opts && opts.depth) && (r.capabilities.isWebGL2 || r.extensions.has("WEBGL_depth_texture"));
hdr = !low && supportsHalfFloat(renderer);
U.uLow.value = low ? 1 : 0;
U.uHDR.value = hdr ? 1 : 0;
U.uTime.value = 0;
U.uPlane.value = 0;
frame = 0;
camera.updateWorldMatrix(true, false);
camera.getWorldPosition(cameraPos);
camera.getWorldDirection(cameraForward);
renderer.getDrawingBufferSize(drawingSize);
allocateTargets(drawingSize.x, drawingSize.y);
if (!low) {
reflectionScene = new T.Scene();
reflectionScene.name = "GPTFX_ReflectionScene";
reflectionScene.background = null;
}
if (!host) {
createLighting();
createSky();
}
createPost();
createGlows();
if (!low) {
for (let i = 0; i < neons.length; i++) {
makeNeonProxy(neons[i]);
}
}
initialized = true;
setTime(currentHour, currentRain);
}
function render(dt) {
if (!initialized) {
throw new Error("Call GPTFX.init before GPTFX.render.");
}
dt = Number.isFinite(dt) ? clamp(dt, 0, 0.15) : 1 / 60;
U.uTime.value += dt;
if (U.uTime.value > 65536) {
U.uTime.value -= 65536;
}
frame = (frame + 1) % 4096;
camera.updateWorldMatrix(true, false);
camera.getWorldPosition(cameraPos);
camera.getWorldDirection(cameraForward);
positionLighting();
renderer.getDrawingBufferSize(drawingSize);
allocateTargets(drawingSize.x, drawingSize.y);
const reflectionEnabled =
!low &&
reflectRT !== null &&
(U.uWet.value > 0.015 || waterVisible()) &&
(lamps.length > 0 || neons.length > 0);
U.uReflectOn.value = reflectionEnabled ? 1 : 0;
updateGlows();
const previousTarget = renderer.getRenderTarget();
const previousAutoClear = renderer.autoClear;
const previousToneMapping = renderer.toneMapping;
const previousClearAlpha = renderer.getClearAlpha();
renderer.getClearColor(oldClearColor);
const previousXR = renderer.xr ? renderer.xr.enabled : false;
try {
if (renderer.xr) renderer.xr.enabled = false;
renderer.autoClear = false;
renderer.toneMapping = T.NoToneMapping;
renderer.setClearColor(0x000000, 0);
if (reflectionEnabled) {
renderer.setRenderTarget(reflectRT);
renderer.clear(true, false, false);
renderer.render(reflectionScene, camera);
}
renderer.setRenderTarget(sceneRT);
renderer.clear(true, true, false);
renderer.render(scene, camera);
renderBloom();
const finalUniforms = finalMaterial.uniforms;
finalUniforms.uScene.value = sceneRT.texture;
finalUniforms.uBloomHalf.value = low ?
quarterA.texture : halfA.texture;
finalUniforms.uBloomQuarter.value = quarterA.texture;
finalUniforms.uFrame.value = frame;
finalUniforms.uEncode.value = previousTarget ? 0 : 1;
if (posterMaterial) {
POST.uScene.value = sceneRT.texture;
POST.uBloomHalf.value = finalUniforms.uBloomHalf.value;
POST.uBloomQuarter.value = quarterA.texture;
POST.uDepth.value = sceneRT.depthTexture || null;
POST.uPx.value.set(1 / sceneRT.width, 1 / sceneRT.height).multiplyScalar(Math.max(1, sceneRT.height / 760));
POST.uNearFar.value.set(camera.near, camera.far);
POST.uCell.value = Math.max(1, Math.round(sceneRT.height / 900));
POST.uEncode.value = previousTarget ? 0 : 1;
postPass(posterMaterial, previousTarget);
} else {
postPass(finalMaterial, previousTarget);
}
} finally {
renderer.setRenderTarget(previousTarget);
renderer.setClearColor(oldClearColor, previousClearAlpha);
renderer.autoClear = previousAutoClear;
renderer.toneMapping = previousToneMapping;
if (renderer.xr) renderer.xr.enabled = previousXR;
}
}
window.GPTFX = {
init: init,
setTime: setTime,
render: render,
resize: resize,
addNeon: addNeon,
addLamp: addLamp,
groundMaterial: groundMaterial,
waterMaterial: makeWaterMaterial,
post: POST,
tune: TUNE,
uniforms: U,
dispose: cleanup,
info: function () { return { low: low, hdr: hdr, ink: wantDepth, poster: poster, ready: initialized }; },
materials: function () { return [extractMaterial, blurMaterial, downMaterial, finalMaterial, posterMaterial]; }
};
})(window, window.THREE);
