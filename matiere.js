// Aspect « tissu vivant » des pièces dessinées pour l'atlas (utérus, ovaires, testicule en coupe, rein en coupe…).
// Partagé par l'atlas (app.js) et l'Espace Étude (vue3d.js).
// Un modèle de data/<section>.json peut porter deux champs, écrits par outils/sculpture.py :
//   matiere : { f: finesse du grain, b: relief du grain, m: marbrures } (f = nombre de grains sur la longueur de la pièce)
//   teinte  : un octet par sommet (base64) ; 128 = couleur de la pièce, moins = plus sombre et plus rouge, plus = plus pâle.
// La couleur de la pièce ou de la partie reste celle choisie par l'atlas : la matière ne fait que la moduler.
import * as THREE from 'three';

const SOMMETS = `
attribute vec3 grain; attribute float teinte;
varying vec3 vGrain; varying float vTeinte;
`;
const BRUIT = `
varying vec3 vGrain; varying float vTeinte;
uniform vec3 uMatiere; uniform float uTaille;
float hacher(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float bruitM(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hacher(i), hacher(i + vec3(1,0,0)), f.x), mix(hacher(i + vec3(0,1,0)), hacher(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hacher(i + vec3(0,0,1)), hacher(i + vec3(1,0,1)), f.x), mix(hacher(i + vec3(0,1,1)), hacher(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// axes tournés entre deux finesses : sinon les mailles du bruit s'alignent et la surface ressemble à un tissu tressé
const mat3 TOUR = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6), TOUR2 = mat3(.6, 0., .8, .48, .8, -.36, -.64, .6, .48);
float hauteurM(vec3 p, float net) { return bruitM(TOUR * p * .6 + 3.) * .6 + bruitM(TOUR2 * p * 1.7) * .4 * net; }
`;

const octets = (b64) => { const s = atob(b64), t = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) t[i] = s.charCodeAt(i); return t; };

// Attributs du maillage : à poser une seule fois, sur la géométrie centrée (positions de départ : le grain suit la pièce quand elle se déforme)
export function preparerMatiere(g, d) {
  if (!d.matiere) return false;
  const pos = g.attributes.position.array, n = pos.length / 3, grain = new Float32Array(pos.length);
  let max = 0; for (let i = 0; i < pos.length; i++) max = Math.max(max, Math.abs(pos[i]));
  for (let i = 0; i < pos.length; i++) grain[i] = pos[i] / (2 * max);
  g.setAttribute('grain', new THREE.BufferAttribute(grain, 3));
  g.setAttribute('teinte', new THREE.BufferAttribute(d.teinte ? octets(d.teinte) : new Uint8Array(n).fill(128), 1, true));
  g.userData.matiere = { ...d.matiere, taille: 2 * max };
  return true;
}

export function habiller(mat, g) {
  const M = g.userData.matiere; if (!M) return;
  mat.onBeforeCompile = (s) => {
    s.uniforms.uMatiere = { value: new THREE.Vector3(M.f, M.b, M.m) }; s.uniforms.uTaille = { value: M.taille };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + SOMMETS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = grain; vTeinte = teinte;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + BRUIT)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 gp = vGrain * uMatiere.x;
        float gGros = bruitM(gp * .22 + 7.), gMoyen = bruitM(TOUR * gp * .6 + 3.), gFin = bruitM(TOUR2 * gp * 1.7);
        float gNet = 1. - smoothstep(.25, .9, length(fwidth(gp)) * 1.7);   // de loin, le grain fin s'efface au lieu de scintiller
        float gHaut = gMoyen * .6 + gFin * .4 * gNet;   // = hauteurM(gp, gNet)
        float gT = clamp(vTeinte * 2. - 1.004, -1., 1.);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.48, .24, .26), max(-gT, 0.));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .95, .9), max(gT, 0.) * .7);
        float gMar = (gGros * .6 + gMoyen * .4 - .5) * 2. * uMatiere.z;
        diffuseColor.rgb *= vec3(1.) + gMar * vec3(.5, .8, .75) + (gFin - .5) * .16 * gNet * uMatiere.z;`)
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
        {
          // relief : hauteur du grain au point et à un pixel de côté (recalculée, car dériver le bruit lui-même donnerait des carrés de 2 pixels)
          vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), gx = dFdx(gp), gy = dFdy(gp);
          float k = uMatiere.y * uTaille / uMatiere.x * (1. - smoothstep(.35, 1.1, length(fwidth(gp))));
          float hx = (hauteurM(gp + gx, gNet) - gHaut) * k, hy = (hauteurM(gp + gy, gNet) - gHaut) * k;
          vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1) * faceDirection;
          vec3 grad = sign(det) * (hx * r1 + hy * r2);
          vec3 nb = normalize(abs(det) * normal - grad * faceDirection);
          if (abs(det) > 1e-12) { normal = nb;
          #ifdef USE_CLEARCOAT
            clearcoatNormal = normalize(mix(clearcoatNormal, nb, .55));
          #endif
          }
        }`);
  };
  mat.customProgramCacheKey = () => 'matiere';
}
