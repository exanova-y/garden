import{r as e}from"./rolldown-runtime-BLXQ4ufn.js";import{a as t,h as n,i as r,n as i,s as a,t as o}from"./weather-DYVqgxQY.js";import{i as s,t as c}from"./jsx-runtime-ClzWMLhf.js";import{Co as l,Cr as u,H as d,Mt as f,R as p,U as m,Ur as h,Wa as g,_r as _,c as v,en as y,fa as b,gr as x,ho as S,l as ee,mo as C,pa as w,tt as T,ua as te,vr as ne,yn as re}from"./palette-Dt3J_m3F.js";import{Et as E,It as ie,Tt as D,Vt as ae,a as oe,c as se,f as ce,i as le,kt as O,l as ue,n as de,o as k,r as fe,t as pe}from"./cull-BhGmkopd.js";import{g as me,h as A,m as he,s as ge,u as _e}from"./timeline-D7MqnNon.js";import{a as j,r as M,s as N}from"./variants-Dk1SsPEt.js";import{t as ve}from"./tuning-DOA15nUH.js";import{a as ye,i as be,l as P,o as xe,s as F}from"./gamut-ChNSqNKI.js";var I=e(s(),1),L={bendAxis:{value:new C(0,-1)},bendRadii:{value:new C(D.along,D.across)},bendOn:{value:0},bendWalls:{value:[new S,new S,new S,new S]},bendFar:{value:0}},Se=`
  #define STREET_CELL
  uniform vec3 bendWalls[4];
  uniform vec2 bendAxis;   // the mall's direction in world xz
  uniform vec2 bendRadii;  // along, across
  uniform float bendOn;
  varying vec2 vUnbent;    // where the vertex is on the flat street, world xz
  varying float vReach;    // how far from the viewer it is drawn
  // The last two planes in cellWalls are the ends along the street.
  float streetEndDistance(vec2 ground) {
    vec3 p = vec3(ground, 1.0);
    return min(dot(bendWalls[2], p), dot(bendWalls[3], p));
  }
  vec4 bend(vec4 world) {
    vUnbent = world.xz;
    vReach = 0.0;
    if (bendOn < 0.5) return world;
    vec2 across = vec2(-bendAxis.y, bendAxis.x);
    vec2 d = world.xz - cameraPosition.xz;
    float along = dot(d, bendAxis);
    float height = world.y;
    // An along radius of 0 is a straight mall: the O'Neill cylinder.
    if (bendRadii.x > 0.0) {
      float t = clamp(along / bendRadii.x, -${E}, ${E});
      float r = max(5.0, bendRadii.x - world.y);
      along = r * sin(t);
      height = bendRadii.x - r * cos(t);
    }
    float p = clamp(dot(d, across) / bendRadii.y, -${E}, ${E});
    float q = max(5.0, bendRadii.y - height);
    vec2 ground = cameraPosition.xz + bendAxis * along + across * q * sin(p);
    vec3 drawn = vec3(ground.x, bendRadii.y - q * cos(p), ground.y);
    vReach = distance(drawn, cameraPosition);
    return vec4(drawn, world.w);
  }
`,Ce=`
  vec4 mvPosition = vec4(transformed, 1.0);
  #ifdef USE_BATCHING
    mvPosition = batchingMatrix * mvPosition;
  #endif
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition;
  #endif
  mvPosition = viewMatrix * bend(modelMatrix * mvPosition);
  gl_Position = projectionMatrix * mvPosition;
`,we=`
  uniform float bendOn;
  uniform vec3 bendWalls[4];
  uniform float bendFar;
  varying vec2 vUnbent;
  varying float vReach;
  void main() {
    if (bendOn > 0.5) {
      if (vReach > bendFar) discard;
      for (int i = 0; i < 4; i++) {
        if (dot(bendWalls[i].xy, vUnbent) + bendWalls[i].z < 0.0) discard;
      }
    }
`,Te=new WeakSet;function R(e){if(Te.has(e)||`isShaderMaterial`in e)return;Te.add(e);let t=e.onBeforeCompile.bind(e),n=e.customProgramCacheKey();e.onBeforeCompile=(e,n)=>{t(e,n),Object.assign(e.uniforms,L),e.vertexShader.includes(`#include <project_vertex>`)&&(e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>\n${Se}`).replace(`#include <project_vertex>`,Ce),e.fragmentShader=e.fragmentShader.replace(`void main() {`,we))},e.customProgramCacheKey=()=>`${n}|curved`,e.needsUpdate=!0}function Ee(e){e.traverse(e=>{if(e.userData.backdrop||!(`material`in e))return;e.frustumCulled=!1;let{material:t}=e;for(let e of Array.isArray(t)?t:[t])R(e);e.userData.inkMaterial&&R(e.userData.inkMaterial)})}function De(e){e.traverse(e=>{!e.userData.backdrop&&`material`in e&&(e.frustumCulled=!0)})}function Oe(e,t){L.bendOn.value=+!!e,L.bendFar.value=t,L.bendRadii.value.set(D.along,D.across),e&&(L.bendAxis.value.set(Math.cos(e.angle),-Math.sin(e.angle)),me(e).forEach(({normal:e,constant:t},n)=>L.bendWalls.value[n].set(e[0],-e[1],t)))}var ke=400,Ae=7,je=new S,z=new p,B=new S,V=new y,H=new x,Me=new C,Ne=([e,t])=>new S(e,0,-t);function Pe([e,t,n,r],i,a){z.makeEmpty();for(let o=0;o<Ae;o++)for(let s=0;s<Ae;s++){let[c,l]=[o/6,s/6];B.copy(e).lerp(t,c).lerp(je.copy(r).lerp(n,c),l);for(let e of[-1,ke])B.y=e,z.expandByPoint(de(je,B,i,a))}return z.expandByScalar(5)}function Fe(e,t,n,r,i){let{matrixWorldAutoUpdate:a}=t;M(`both`),t.updateMatrixWorld(),t.matrixWorldAutoUpdate=!1;let o=oe(t),{autoUpdate:s}=e.shadowMap;e.shadowMap.autoUpdate=!1,pe(e,t,o);let c=ge(r).map(Ne),l=[Math.cos(r.angle),-Math.sin(r.angle)],u=n.position.clone(),d=e=>{n.position.copy(e),n.updateMatrixWorld()},f=ce(n,e.getDrawingBufferSize(Me).y),p=[],m=he(O.rows,O.columns);return _e(r,O.rows,O.columns).forEach(([e,t],r)=>{let a=new S(u.x-e,u.y,u.z+t);if(d(a),H.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),V.setFromProjectionMatrix(H),r>0){let e=Pe(c,a,l);if(e.distanceToPoint(a)>i||!V.intersectsBox(e))return}let s=fe(o,a,V,l,i,f);p.push({eye:a,shown:s,ahead:m[r][1]})}),d(u),{views:p.length,draw(){let{autoClear:r}=e,{background:i}=t,a=!0,s=({eye:r,shown:i,ahead:s},c)=>{if(d(r),le(o,i,c),M(N(s)),e.render(t,n),a){a=!1,e.autoClear=!1,t.background=null;for(let e of o.backdrops)e.visible=!1}};for(let e of p)s(e,`opaque`);let c=e=>e.eye.distanceToSquared(u);for(let e of[...p].sort((e,t)=>c(t)-c(e)))s(e,`glass`);d(u),M(N(0));for(let e of o.backdrops)e.visible=!0;t.background=i,e.autoClear=r},done(){le(o),t.matrixWorldAutoUpdate=a,e.shadowMap.autoUpdate=s}}}var U=6,W=new WeakMap,G=new WeakSet;function Ie(e,t){let n=e.index?e.toNonIndexed():e,r=[`position`,...Object.keys(n.attributes).filter(e=>e!==`position`)],i=r.map(e=>n.attributes[e].itemSize),a=i.reduce((e,t)=>e+t,0),o=e=>r.flatMap(t=>{let r=n.attributes[t];return Array.from({length:r.itemSize},(t,n)=>r.getComponent(e,n))}),s=[],c=(e,t)=>(e[0]-t[0])**2+(e[1]-t[1])**2+(e[2]-t[2])**2,l=(e,t)=>e.map((e,n)=>(e+t[n])/2),u=e=>{for(let n=0;n<40;n++){let n=[],r=!1;for(let[i,a,o]of e){let e=[c(i,a),c(a,o),c(o,i)].map(e=>e>t*t),s=e.filter(Boolean).length;if(s===0){n.push([i,a,o]);continue}if(r=!0,s===3){let[e,t,r]=[l(i,a),l(a,o),l(o,i)];n.push([i,e,r],[e,a,t],[r,t,o],[e,t,r]);continue}let u=s===1?e.indexOf(!0):(e.indexOf(!1)+1)%3,[d,f,p]=u===0?[i,a,o]:u===1?[a,o,i]:[o,i,a],m=l(d,f);if(s===1)n.push([d,m,p],[m,f,p]);else{let e=l(f,p);n.push([m,f,e],[d,m,e],[d,e,p])}}if(e=n,!r)break}for(let[t,n,r]of e)s.push(...t,...n,...r)},f=new m,p=[{start:0,count:n.attributes.position.count,materialIndex:0}];for(let{start:e,count:t,materialIndex:r}of n.groups.length?n.groups:p){let i=s.length/a,c=[];for(let n=e;n+2<e+t;n+=3)c.push([o(n),o(n+1),o(n+2)]);u(c),n.groups.length&&f.addGroup(i,s.length/a-i,r)}let h=s.length/a,g=0;return r.forEach((e,t)=>{let n=i[t],r=new Float32Array(h*n);for(let e=0;e<h;e++)for(let t=0;t<n;t++)r[e*n+t]=s[e*a+g+t];f.setAttribute(e,new d(r,n)),g+=n}),f.computeBoundingSphere(),f}function Le(e){e.traverse(e=>{let t=e;if(!t.isMesh||t.isInstancedMesh||t.userData.backdrop||t.userData.waterGrid)return;let n=t.geometry;if(G.has(n))return;let r=W.get(n);if(!r){n.computeBoundingBox();let e=n.boundingBox;if(Math.max(e.max.x-e.min.x,e.max.y-e.min.y,e.max.z-e.min.z)<=U||n.morphAttributes.position){G.add(n);return}r=Ie(n,U),W.set(n,r),G.add(r)}t.geometry=r})}var{ior:K}=ve.water,Re=((K-1)/(K+1))**2,ze=e=>`vec3(${new T(e).toArray().join(`,`)})`,Be=`
  bool isCanal(float tag) { return abs(tag - 0.5) < 0.01; }

  vec2 canalUV(vec3 p) {
    vec2 extent = vec2(inverseProjection[0][0], inverseProjection[1][1]);
    return 0.5 - 0.5 * p.xy / (p.z * extent);
  }

  float canalEdge(vec2 uv) {
    vec2 edge = min(uv, 1.0 - uv);
    return smoothstep(0.0, 0.06, min(edge.x, edge.y));
  }

  vec3 reflectCanal(vec3 body, vec3 n) {
    vec4 view = inverseProjection * vec4(vUv * 2.0 - 1.0, texture2D(tDepth, vUv).r * 2.0 - 1.0, 1.0);
    vec3 start = view.xyz / view.w;
    vec3 incident = normalize(start);
    vec3 ray = reflect(incident, n);
    float facing = clamp(-dot(n, incident), 0.0, 1.0);
    float fresnel = mix(${Re}, 1.0, pow(1.0 - facing, 5.0));
    vec3 sky = mix(${ze(v.islandBreeze)}, ${ze(v.navyBlue)}, facing);
    if (hazeRange.y > 0.0 && ray.z < -0.01) {
      vec2 beyond = canalUV(ray);
      sky = mix(sky, texture2D(tSky, beyond).rgb, canalEdge(beyond));
    }

    // Geometrically spaced samples keep contact with nearby hulls but reach
    // across the canal. Reject reflections of water and foreground silhouettes.
    float travel = 0.08;
    if (start.z > -65.0 && facing < 0.92) {
      for (int i = 0; i < 15; ++i) {
        vec3 p = start + ray * travel;
        if (p.z > -0.05) break;
        vec2 at = canalUV(p);
        float edge = canalEdge(at);
        if (edge <= 0.0) break;
        float depth = texture2D(tDepth, at).r * 2.0 - 1.0;
        float sceneDistance = 1.0 / (inverseProjection[2][3] * depth + inverseProjection[3][3]);
        float behind = -p.z - sceneDistance;
        if (behind > 0.005 && behind < travel * 0.42 + 0.12 && !isCanal(texture2D(tNormal, at).a)) {
          sky = mix(sky, texture2D(tColor, at).rgb, edge * (1.0 - smoothstep(35.0, 65.0, -start.z)));
          break;
        }
        travel *= 1.55;
      }
    }
    return mix(body, sky, 0.86 * fresnel);
  }
`,Ve=`
  vec3 planterPoint(vec2 uv) {
    float z = texture2D(tDepth, uv).r;
    vec4 p = inverseProjection * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
    return p.xyz / p.w;
  }

  vec3 lightMarble(vec3 stone, vec3 normal) {
    vec3 origin = planterPoint(vUv);
    float nearWeight = 1.0 - smoothstep(10.0, 25.0, -origin.z);
    if (nearWeight <= 0.0) return stone;

    // Project a 65 cm neighbourhood. A fixed spiral avoids boiling under
    // camera motion in this renderer, which has no temporal accumulation.
    vec2 radius = 0.325 / (max(-origin.z, 0.5) *
      vec2(inverseProjection[0][0], inverseProjection[1][1]));
    vec3 bounce = vec3(0.0);
    float blocked = 0.0;
    for (int i = 0; i < 12; ++i) {
      float angle = float(i) * 2.399963;
      vec2 uv = vUv + radius * vec2(cos(angle), sin(angle)) * ((float(i) + 0.5) / 12.0);
      if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) continue;
      vec3 delta = planterPoint(uv) - origin;
      float range = max(length(delta), 0.001);
      vec3 ray = delta / range;
      // Reject coplanar samples and distant silhouettes across a depth break.
      float weight = max(0.0, dot(normal, ray) - 0.05) * (1.0 - smoothstep(0.25, 0.9, range));
      blocked += weight;
      float facing = max(0.0, dot(normalAt(uv), -ray));
      bounce += texture2D(tColor, uv).rgb * weight * facing;
    }
    return stone * (1.0 + nearWeight * (1.8 * bounce - 0.65 * blocked) / 12.0);
  }
`,He=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,Ue=`
  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform sampler2D tNormal;
  uniform vec2 resolution;
  uniform float stroke; // line half-width in device pixels
  uniform vec3 ink;
  uniform mat4 inverseProjection;
  uniform sampler2D tSky; // the sky alone, which distant things dissolve into
  uniform vec2 hazeRange; // metres where the fade begins and is complete; (0, 0) for none
  uniform vec3 aura;      // the light foliage gives off
  varying vec2 vUv;

  bool skipsGlow(float tag) {
    return abs(tag - ${ue}) < 0.005;
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  // 1 − depth is affine in 1/z, and 1/z is linear across any plane in screen
  // space. Its second difference is therefore zero on flat ground and walls at
  // every viewing angle, and non-zero only at creases and silhouettes.
  float inverseDepth(vec2 uv) {
    return 1.0 - texture2D(tDepth, uv).r;
  }
  vec3 normalAt(vec2 uv) {
    return texture2D(tNormal, uv).rgb * 2.0 - 1.0;
  }

  ${Be}
  ${Ve}

  void main() {
    vec2 pixel = vUv * resolution;
    vec2 texel = 1.0 / resolution;

    // A hand does not draw a ruler line: drift the trace by a slow noise and
    // let the pen pressure vary along it. The fill is not drifted, so lines
    // sit slightly off the colour edges, as in a hand-inked print.
    vec2 drift = vec2(noise(pixel / (70.0 * stroke)), noise(pixel / (70.0 * stroke) + 31.7)) - 0.5;
    vec2 uv = vUv + drift * texel * stroke * 2.2;
    float pressure = mix(0.65, 1.35, noise(pixel / (45.0 * stroke) + 7.3));
    vec2 dx = vec2(texel.x, 0.0) * stroke * pressure;
    vec2 dy = vec2(0.0, texel.y) * stroke * pressure;

    float c = inverseDepth(uv);
    float l = inverseDepth(uv - dx), r = inverseDepth(uv + dx);
    float d = inverseDepth(uv - dy), u = inverseDepth(uv + dy);
    float curvature = abs(l + r - 2.0 * c) + abs(d + u - 2.0 * c);
    vec3 n = normalAt(uv);
    float bend = 4.0 - dot(n, normalAt(uv - dx)) - dot(n, normalAt(uv + dx))
                     - dot(n, normalAt(uv - dy)) - dot(n, normalAt(uv + dy));
    float normalEdge = smoothstep(0.25, 0.8, bend);

    float depthEdge = smoothstep(0.02, 0.07, curvature / max(max(max(l, r), max(d, u)), 1e-7));

    // Foliage is flagged with alpha 0 in the normal buffer and gets no ink at all: leaves are
    // left as soft paint in their aura (below). The flag is read a stroke out each way as well,
    // or the line a crown's silhouette throws onto whatever is behind it would remain.
    vec4 surface = texture2D(tNormal, vUv);
    float bare = surface.a;
    bare = min(bare, min(texture2D(tNormal, uv - dx).a, texture2D(tNormal, uv + dx).a));
    bare = min(bare, min(texture2D(tNormal, uv - dy).a, texture2D(tNormal, uv + dy).a));
    float line = max(depthEdge, normalEdge) * step(0.1, bare);
    vec3 color = texture2D(tColor, vUv).rgb;
    if (isCanal(surface.a)) color = reflectCanal(color, normalize(surface.rgb * 2.0 - 1.0));
    else if (abs(surface.a - 0.75) < 0.01) color = lightMarble(color, normalize(surface.rgb * 2.0 - 1.0));
    // Faint paper tooth so flat fills do not look digital.
    float tooth = 1.0 - 0.05 * noise(pixel / (1.5 * stroke));
    color *= tooth;
    color = mix(color, ink, line * 0.95);

    // The dream: light bleeds out of whatever is bright (lamps, the hub star, pale glass), and
    // plants stand in a faint aura of their own, the garden being the habitat's other lamp.
    // Twelve taps on a sunflower spiral about 16 strokes wide: a blur soft enough to read as
    // glow, cheap enough to run at 2× resolution. Laid over the ink, so lines soften inside it.
    if (!skipsGlow(surface.a)) {
      vec3 bleed = vec3(0.0);
      float verdure = 0.0;
      for (int i = 0; i < 12; i++) {
        float turn = float(i) * 2.399963;
        vec2 at = vUv + vec2(cos(turn), sin(turn)) * sqrt((float(i) + 0.5) / 12.0) * texel * stroke * 16.0;
        float tag = textureLod(tNormal, at, 0.0).a;
        // Preserve filtered aura edges elsewhere. Only fractional tags could
        // contain the opt-out. Confirm the exact texel to avoid false matches.
        if (tag > 0.0 && tag < 1.0) {
          ivec2 coord = ivec2(clamp(at * resolution, vec2(0.0), resolution - 1.0));
          if (skipsGlow(texelFetch(tNormal, coord, 0).a)) continue;
        }
        vec3 tap = textureLod(tColor, at, 0.0).rgb;
        bleed += tap * smoothstep(0.7, 1.0, max(tap.r, max(tap.g, tap.b)));
        verdure += 1.0 - step(0.1, tag);
      }
      color += 0.45 * bleed / 12.0 + 0.16 * aura * verdure / 12.0;
    }

    // Distance haze, over paint and ink alike: a fade into the sky behind, so
    // that where things stop being drawn there is no edge to see. Measured to
    // the nearest surface around the pixel, so a line drawn just outside a far
    // silhouette, on the sky, fades with the thing it outlines.
    float nearest = 1.0 - max(max(c, max(l, r)), max(d, u));
    if (hazeRange.y > 0.0 && nearest < 1.0) {
      vec4 view = inverseProjection * vec4(vUv * 2.0 - 1.0, nearest * 2.0 - 1.0, 1.0);
      vec3 sky = texture2D(tSky, vUv).rgb * tooth;
      color = mix(color, sky, smoothstep(hazeRange.x, hazeRange.y, length(view.xyz / view.w)));
    }
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`,We=.9,Ge=new T(.5,.5,1);function Ke(){let e=new l(1,1,{depthTexture:new f(1,1)}),t=new l(1,1),n=new l(1,1,{depthBuffer:ae===`ink`}),r=new b,i=new w({vertexShader:He,fragmentShader:Ue,depthTest:!1,uniforms:{tColor:{value:e.texture},tDepth:{value:e.depthTexture},tNormal:{value:t.texture},resolution:{value:new C(1,1)},stroke:{value:We},ink:{value:new T(ee.ink)},inverseProjection:{value:new x},tSky:{value:n.texture},hazeRange:{value:new C(0,0)},aura:{value:new T(xe.aura)}}}),a=new _(new h(2,2),i);a.frustumCulled=!1;let o=new b;return o.add(a),{paint:e,normals:t,sky:n,heavens:r,material:i,screen:o,normalMaterial:new u}}function qe({cell:e}){let t=(0,I.useRef)(null),r=(0,I.useRef)(!1);return n(({gl:n,scene:i,camera:a,size:o,viewport:s},c)=>{let l=t.current??=Ke(),u=performance.now();n.info.autoReset=!1,n.info.reset();let d=Math.round(o.width*s.dpr),f=Math.round(o.height*s.dpr);(l.paint.width!==d||l.paint.height!==f)&&(l.paint.setSize(d,f),l.normals.setSize(d,f),l.sky.setSize(d,f),l.material.uniforms.resolution.value.set(d,f),l.material.uniforms.stroke.value=We*s.dpr);let{uniforms:p}=l.material;p.inverseProjection.value.copy(a.projectionMatrixInverse),p.hazeRange.value.set(e?O.near:0,e?O.far:0),e?(Le(i),Ee(i),R(l.normalMaterial)):r.current&&De(i),r.current=!!e,Oe(e,O.far);let m=[],h=i.background;if(e){l.heavens.children.length||i.traverse(e=>{e.userData.backdrop&&l.heavens.add(e.clone())});for(let e of l.heavens.children)e.position.copy(a.position);n.setRenderTarget(l.sky),n.render(l.heavens,a),i.traverseVisible(e=>void(e.userData.backdrop&&m.push(e)));for(let e of m)e.visible=!1;i.background=l.sky.texture}n.setRenderTarget(l.paint);let g=e&&Fe(n,i,a,e,O.far);g||M(N(0));let _=()=>g?g.draw():n.render(i,a);_();let v=[],y=[];i.traverse(e=>{e.userData.hairline&&e.visible&&(y.push(e),e.visible=!1);let t=e;t.isMesh&&(v.push([t,t.material]),t.material=t.userData.inkMaterial??l.normalMaterial)});let b=i.background;i.background=Ge,n.setRenderTarget(l.normals),_(),g?.done(),i.background=b;for(let[e,t]of v)e.material=t;for(let e of y)e.visible=!0;for(let e of m)e.visible=!0;i.background=h,n.setRenderTarget(null),n.render(l.screen,a),j.interval+=(c*1e3-j.interval)*.1,j.submit+=(performance.now()-u-j.submit)*.1,j.calls=n.info.render.calls,j.triangles=n.info.render.triangles,j.views=g?g.views:1},1),null}var Je=384,Ye=[2,6,16,48],Xe=Object.fromEntries(a.map(({map:e},t)=>[`swell`+t,{value:e}])),Ze=a.map(({span:e,velocity:t,slope:n,map:r},i)=>{let a=1536/(Ye[i]??48),[o,s]=t.map(t=>t*Math.sqrt(a/e));return`swell(swell${i}, g - vec2(${o}, ${s}) * time, grain, ${a}.0, ${r.image.width}.0) * ${n}`}).join(` +
      `),Qe=`
  ${a.map((e,t)=>`uniform sampler2D swell`+t+`;`).join(`
  `)}
  // Grain is metres per pixel. Choose the mip explicitly because chart
  // coordinates wrap at the seam and adjacent pixels can hit the end window.
  float swell(sampler2D waves, vec2 p, float grain, float span, float size) {
    float lod = log2(max(1.0, grain * size / span));
    return textureLod(waves, p / span, lod).b * 2.0 - 1.0;
  }

  /**
   * The sea at q (continuous space) and g (flat chart, metres), offshore metres out from the
   * coast. Shaded, not cel-flat: the light is the star at the cylinder's hub, low along the
   * mall, so a facet is lit by how far it tilts that way, and the steepest carry gold glints.
   */
  vec3 ocean(vec3 q, vec2 g, float grain, float offshore) {
    float tilt = ${Ze};
    float lit = clamp(0.5 + 2.4 * tilt, 0.0, 1.0);
    vec3 body = mix(sea, abyss, smoothstep(40.0, 400.0, offshore));
    vec3 color = mix(0.7 * body, mix(body, shallows, 0.5), lit);
    color = mix(color, shallows, 0.5 * (1.0 - smoothstep(0.0, 70.0, offshore)));
    color += 0.55 * glint * pow(lit, 7.0) * (1.0 - smoothstep(1.0, 9.0, grain));

    // The great wave: a wall of water every ${Je} m, dark on its face, spray torn from its crest.
    float wall = sin(6.2831853 * (g.x / ${Je}.0 + 0.004 * time) + 2.0 * noise3(q / 220.0));
    color = mix(color, 0.75 * abyss, 0.45 * smoothstep(0.1, 0.9, wall));
    color = mix(color, spray, 0.7 * smoothstep(0.88, 1.0, wall) * noise3(q / 18.0 + 5.0));
    // Sea mist takes whatever is far enough to have lost its chop.
    return mix(color, spray, 0.38 * smoothstep(2.0, 18.0, grain));
  }
`,q={slab:250,city:500,meadow:250,endcap:1150},$e=`
  uniform sampler2D moonImage;
  uniform sampler2D saturnImage;
  uniform sampler2D marbleImage;
  // How solid each photograph is over the drawing: the pale moon most, Saturn's saturated false
  // colour and the marble less, so they sit in the drawn sky.
  const float MOON = 0.8;
  const float SATURN = 0.65;
  const float MARBLE = 0.6;

  // One star to a cell of a grid laid through the unit sphere; half the cells are empty.
  // Returns its brightness and, in tint, where it sits between warm and cool.
  float stars(vec3 d, float cells, float size, out float tint) {
    vec3 p = d * cells;
    vec3 cell = floor(p);
    vec3 q = p - (cell + 0.25 + 0.5 * vec3(hash3(cell), hash3(cell + 11.3), hash3(cell + 23.7)));
    vec3 e1 = normalize(cross(d, vec3(0.31, 0.9, 0.3)));
    vec2 l = vec2(dot(q, e1), dot(q, cross(d, e1)));
    float r = size * mix(0.45, 1.0, hash3(cell + 5.1));
    float core = 1.0 - smoothstep(r * 0.5, r, length(l));
    // A four-point glint, the drawn sparkle of a star on a card.
    float glint = (1.0 - smoothstep(0.0, r * 4.5, length(l)))
                * (1.0 - smoothstep(0.0, r * r * 0.5, abs(l.x * l.y)));
    float twinkle = 0.72 + 0.28 * sin(time * (0.8 + 2.4 * hash3(cell + 2.2)) + 40.0 * hash3(cell + 9.9));
    tint = hash3(cell + 7.7);
    return max(core, 0.75 * glint) * twinkle * step(0.5, hash3(cell + 3.3));
  }

  // An image laid on a plane at point p (x right, y up), centred on at: w from its centre to either
  // side, its height its width times aspect. Where it is transparent (the space keyed out round
  // it) base shows through. The end windows (endcap.glsl.ts) lay them on the glass. Opacity below 1
  // lets the drawn sky through the photograph too, so a photograph does not sit on the drawing
  // like a sticker.
  vec3 pasted(vec3 base, vec2 p, vec2 at, float w, float aspect, sampler2D image, float opacity) {
    vec2 uv = vec2(0.5 + 0.5 * (p.x - at.x) / w, 0.5 + 0.5 * (p.y - at.y) / (w * aspect));
    // Sampled everywhere and masked after, so the texture's mip level is not upset at the edge.
    vec4 texel = texture2D(image, clamp(uv, 0.0, 1.0));
    float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    return mix(base, texel.rgb, texel.a * inside * opacity);
  }

  // A photograph hung in the sky, centred on unit direction c, upright and the right way round,
  // w radians from its centre to either side.
  vec3 picture(vec3 base, vec3 d, vec3 c, float w, float aspect, sampler2D image, float opacity) {
    if (dot(d, c) < 0.6) return base;
    vec3 e1 = normalize(cross(vec3(0.0, 1.0, 0.0), c)); // to the viewer's left
    return pasted(base, vec2(-dot(d, e1), dot(d, cross(c, e1))), vec2(0.0), w, aspect, image, opacity);
  }

  // The direction e radians above the horizon and o radians to the side of the mall's
  // direction (turn 0) or its reverse (turn 1).
  vec3 toward(float turn, float e, float o) {
    vec2 a = mallAxis * (1.0 - 2.0 * turn);
    return normalize(vec3(a.x - a.y * o, tan(e), a.y + a.x * o));
  }

  /**
   * The sky in direction d (OUTER_SPACE: the blue day or starry space). up (0 horizon … 1
   * overhead) picks the gradient and how many stars show through its glow; the caller gives it, since through the cylinder's end window "up" is
   * measured across the glass and not from the horizon. This is the drawing alone; celestial()
   * hangs the photographs in it.
   */
  vec3 space(vec3 d, float up) {
    up = clamp(up, 0.0, 1.0);
    // The blue's own curve: callers pass up as (height)^0.6, the gradient wants (height)^0.45, so
    // the pale band stays thin at the horizon and most of the dome is the deep zenith blue.
    if (false) return mix(horizon, zenith, pow(up, 0.75));
    vec3 color = mix(spaceLow, spaceMid, smoothstep(0.0, 0.2, up));
    color = mix(color, spaceHigh, smoothstep(0.2, 0.5, up));
    color = mix(color, spaceDeep, smoothstep(0.5, 1.0, up));
    float band = exp(-9.0 * pow(dot(d, vec3(0.5, 0.6, -0.62)), 2.0));
    color = mix(color, nebula, 0.4 * band * fbm(d.xz * 4.0 + d.y * 3.0) * smoothstep(0.1, 0.5, up));

    float seen = smoothstep(0.0, 0.03, up) * mix(0.45, 1.0, smoothstep(0.0, 0.35, up));
    float tint;
    float bright = stars(d, 34.0, 0.05, tint);
    color = mix(color, mix(starWarm, starCool, tint), bright * seen);
    bright = stars(d, 90.0, 0.075, tint);
    return mix(color, mix(starWarm, starCool, tint), 0.8 * bright * seen);
  }

  /** The drawn sky in direction d with the photographs hung in it. */
  vec3 celestial(vec3 d, float up) {
    vec3 color = space(d, up);
    // Open sky (the flat street, the torus): Saturn large down the mall, its rings well clear of
    // the globe; the moon the other way; the marbled planet high overhead to one side.
    color = picture(color, d, toward(0.0, 0.3, -0.12), 0.3, 816.0 / 1024.0, saturnImage, SATURN);
    color = picture(color, d, toward(1.0, 0.2, 0.05), 0.045, 1.0, moonImage, MOON);
    return picture(color, d, normalize(vec3(mallAxis.y, 1.1, -mallAxis.x) + 0.5 * vec3(mallAxis.x, 0.0, mallAxis.y)),
                   0.14, 1.0, marbleImage, MARBLE);
  }
`,et=.724375,tt=.2,J={saturn:.1,moon:.5,marble:.1},nt=6,rt=`
  uniform sampler2D nebulaImage;

  /**
   * What the sight line d meets. The bend (curvature.ts) draws the viewer's own ground point where
   * it is and rolls the street round an axis tubeRadius overhead, so in drawn space the viewer
   * stands cameraPosition.y up from the bottom of a straight tube: a ray against a circle, then
   * whichever comes first of the wall and the end.
   */
  vec3 interior(vec3 d) {
    float R = tubeRadius;
    vec2 o = vec2(0.0, cameraPosition.y - R);
    vec2 v = vec2(dot(d.xz, vec2(-mallAxis.y, mallAxis.x)), d.y);
    float along = dot(d.xz, mallAxis);
    float a = max(dot(v, v), 1e-6), b = dot(o, v), c = dot(o, o) - R * R;
    float t = (-b + sqrt(max(b * b - a * c, 0.0))) / a;
    float s = t * along;
    // The star at each end, a little below the hub. Its flare is laid over land and glass alike, measured in
    // angle from the star, so the beams cross the whole view and not just the window.
    vec3 hubward = normalize(vec3(mallAxis.x * sign(along), (-o.y - 30.0) / ${q.endcap}.0, mallAxis.y * sign(along)));
    vec2 off = vec2(dot(d.xz, vec2(-mallAxis.y, mallAxis.x)), d.y - hubward.y) * step(0.0, dot(d, hubward));
    float flare = exp(-${k.core}.0 * length(off)) + ${k.haloGain} * exp(-${k.halo}.0 * length(off))
                + ${k.rayGain} * exp(-${k.thin}.0 * abs(off.y) - ${k.level} * abs(off.x))
                + ${k.rayGain} * exp(-${k.thin}.0 * abs(off.x) - ${k.upright}.0 * abs(off.y));
    vec3 spill = hub * flare * step(0.0, dot(d, hubward));

    if (abs(s) < ${q.endcap}.0) {
      vec2 hit = o + t * v;
      // Metres round the wall from the mall's axis: the city is the strip ${q.slab} m either side.
      float arc = atan(hit.x, -hit.y) * R + astride;
      arc -= 6.2831853 * R * floor(arc / (6.2831853 * R) + 0.5);
      float beside = abs(arc) - ${q.slab}.0, beyond = abs(s) - ${q.city}.0;
      float afield = length(max(vec2(beside, beyond), 0.0));
      // Round the wall the land is a closed loop: the coast and islands are drawn from the point
      // in space, which has no seam, and the patchwork from the arc scaled to a whole lap of tiles.
      // Toward the glass the land and water fade into the drawn sky, and the window's rim carries
      // the same drawing on, so nothing marks where the wall stops and the glass begins. Each is
      // shaded only where it shows: most pixels are one or the other, and both are costly.
      float last = smoothstep(0.5 * ${q.endcap}.0, ${q.endcap}.0, abs(s));
      // (fwidth in hinterland is undefined where neighbouring pixels branch apart; there its weight
      // is all but nil, so nothing shows.)
      vec3 land = vec3(0.0), drawn = vec3(0.0);
      if (last < 1.0) land = hinterland(vec3(hit, s), vec2(arc * ${nt*256}.0 / (6.2831853 * R), s), ${nt}.0, afield);
      if (last > 0.0) drawn = space(d, mix(0.04, 0.8, 0.5 + 0.5 * hit.y / R));
      return mix(land, drawn, last) + spill;
    }

    vec2 hit = (o + v * ${q.endcap}.0 / max(abs(along), 1e-5)) / R;
    // Through the glass, the nebula: the star cluster high in the window, the gas below. The far
    // end shows it mirrored, so the two windows are not one picture seen twice.
    vec2 frame = vec2(0.5 + 0.5 * hit.x * sign(along), 0.5 + 0.5 * hit.y * ${et});
    // The photograph over the drawn space, as solid as NEBULA_OPACITY (whole at 1).
    vec3 sky = space(d, mix(0.04, 0.8, 0.5 + 0.5 * hit.y));
    vec3 color = mix(sky, texture2D(nebulaImage, frame).rgb, ${tt.toFixed(2)});
    // In front of the nebula, laid on the glass (x across it, y up, 1 at its rim) and kept off the
    // hub star at its centre: Saturn the width of the far window, so its rings read; the
    // moon and the marbled planet in the near one.
    vec2 glass = vec2(hit.x * sign(along), hit.y);
    if (along > 0.0) {
      color = pasted(color, glass, vec2(-0.08, 0.3), 1.0, 816.0 / 1024.0, saturnImage, ${J.saturn.toFixed(2)});
    } else {
      color = pasted(color, glass, vec2(0.42, 0.48), 0.2, 1.0, moonImage, ${J.moon.toFixed(2)});
      color = pasted(color, glass, vec2(-0.42, 0.3), 0.36, 1.0, marbleImage, ${J.marble.toFixed(2)});
    }
    // The drawing over the photograph: whole at the rim, where the land has faded into it, thinning
    // toward the middle so the nebula and the planets come through.
    float rim = length(hit);
    color = mix(color, sky, smoothstep(0.3, 1.0, rim)); // the same drawing, shaded once
    // Glass lit from inside: a faint warm milk at its foot only, so the photograph reads; none at
    // the rim itself, which must match the land beside it.
    float milk = mix(0.22, 0.0, smoothstep(-0.95, -0.4, hit.y)) * (1.0 - smoothstep(0.85, 1.0, rim));
    return mix(color, mix(glassDawn, glassDusk, smoothstep(-0.8, 0.5, hit.y)), milk) + spill;
  }
`,Y=256,it=5,at=`
  /**
   * A patchwork built by recursion, as tiles merge in 2048: a tile is either one field or four
   * tiles of half the side, each again a field or four. A field takes a paint of its own, mixed
   * half-and-half into its parent's, so a tile's four quarters average out near what the tile
   * shows when it is too far off to be seen divided; the recursion stops where a tile would be
   * under a few pixels (grain is metres per pixel), which is the level of detail. A whole field
   * is ruled with crop rows. lap is how many largest tiles go round the cylinder (0 on flat
   * ground), so the pattern meets itself overhead. lane comes back 1 on the lanes between tiles.
   */
  vec3 patchwork(vec2 g, float lap, float grain, vec3 base, vec3 a, vec3 b, vec3 c, out float lane) {
    float side = ${Y}.0;
    vec3 color = base;
    lane = 0.0;
    for (int i = 0; i <= ${it}; i++) {
      float seen = 1.0 - smoothstep(side / 14.0, side / 5.0, grain);
      if (seen <= 0.0) break;
      vec2 cell = floor(g / side);
      if (lap > 0.0) cell.x = mod(cell.x, lap * ${Y}.0 / side);
      vec2 key = cell + side;
      float pick = hash(key);
      color = mix(color, pick < 0.34 ? a : pick < 0.67 ? b : c, 0.5 * seen);
      vec2 inset = min(fract(g / side), 1.0 - fract(g / side)) * side;
      float width = 0.5 + side / 100.0;
      lane = max(lane, seen * (1.0 - smoothstep(width, width + grain, min(inset.x, inset.y))));
      if (hash(key + 3.7) > 0.7 || i == ${it}) {
        float pitch = max(side / 14.0, 1.6);
        float row = step(0.5, fract((hash(key + 9.1) < 0.5 ? g.x : g.y) / pitch));
        return color * (1.0 - 0.13 * row * seen * (1.0 - smoothstep(pitch / 5.0, pitch / 1.5, grain)));
      }
      side *= 0.5;
    }
    return color;
  }

  /**
   * q: where on the land, in a space the land is continuous in (round a cylinder it closes on
   * itself, so no seam overhead); the coastline and islands are drawn from it. g: the same place
   * on a flat chart in metres, for the patchwork. s: metres out from the city's edge.
   */
  vec3 hinterland(vec3 q, vec2 g, float lap, float s) {
    float grain = length(fwidth(q));
    float coarse = 1.0 - smoothstep(12.0, 60.0, grain);
    float lane;
    vec3 grass = mix(meadowNear, meadowFar, smoothstep(0.0, ${q.meadow}.0, s));
    grass = patchwork(g, lap, grain, grass, cropLeaf, cropStraw, cropSage, lane);
    grass = mix(grass, copse, 0.7 * lane);

    // The shore wanders 50 m either side of where the farmland ends.
    float offshore = s - ${q.meadow}.0 - 100.0 * (fbm3(q / 170.0) - 0.5);
    float edge = fwidth(offshore);
    // Open water is not tiled: ocean.glsl.ts.
    vec3 water = ocean(q, g, grain, offshore);
    vec3 color = mix(grass, strand, smoothstep(-16.0 - edge, -16.0 + edge, offshore));
    color = mix(color, water, smoothstep(-edge, edge, offshore));

    // Islands: where a slow noise rises above the sea, away from the mainland's shallows.
    float rise = fbm3(q / 120.0 + 13.0) - 0.6 + 0.08 * smoothstep(60.0, 200.0, offshore);
    rise = min(rise, (offshore - 70.0) / 400.0);
    float shoal = fwidth(rise);
    color = mix(color, shallows, coarse * smoothstep(-0.05, -0.01, rise));
    color = mix(color, strand, coarse * smoothstep(-shoal, shoal, rise));
    // Plain islands: grass over sand with a darker crown inland, no fields and no ink line.
    color = mix(color, island, coarse * smoothstep(-shoal, shoal, rise - 0.02));
    return mix(color, islandCrown, coarse * smoothstep(-shoal, shoal, rise - 0.075));
  }
`,ot=(...e)=>e.flatMap(Object.keys).map(e=>`uniform vec3 ${e};`).join(`
`),st=(...e)=>Object.fromEntries(e.flatMap(Object.entries).map(([e,t])=>[e,{value:new T(t)}])),ct=`
  varying vec3 vDirection;
  void main() {
    // The dome is centred on the camera, so a local position is a view direction.
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,lt=`
  ${ot(ye,F,be)}
  uniform vec3 zenith;
  uniform vec3 horizon;
  uniform vec3 overcast;
  uniform vec3 sun;
  uniform vec3 cloudLit;
  uniform vec3 cloudShade;
  uniform vec3 ink;
  uniform vec3 sunDirection;
  uniform float coverage; // 0 clear … 1 overcast
  uniform float time;
  uniform float habitat;  // 0 flat street, 1 Stanford torus, 2 O'Neill cylinder
  uniform vec2 mallAxis;  // the mall's direction in world xz
  uniform float tubeRadius;
  uniform float astride;  // metres the viewer stands across from the mall's axis
  varying vec3 vDirection;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float hash3(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float sum = 0.0, amplitude = 0.5;
    for (int i = 0; i < 5; i++) {
      sum += amplitude * noise(p);
      p = p * 2.03 + 17.1;
      amplitude *= 0.5;
    }
    return sum;
  }
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 n = vec2(1.0, 0.0);
    return mix(mix(mix(hash3(i), hash3(i + n.xyy), f.x), mix(hash3(i + n.yxy), hash3(i + n.xxy), f.x), f.y),
               mix(mix(hash3(i + n.yyx), hash3(i + n.xyx), f.x), mix(hash3(i + n.yxx), hash3(i + n.xxx), f.x), f.y),
               f.z);
  }
  float fbm3(vec3 p) {
    float sum = 0.0, amplitude = 0.5;
    for (int i = 0; i < 4; i++) {
      sum += amplitude * noise3(p);
      p = p * 2.03 + 17.1;
      amplitude *= 0.5;
    }
    return sum;
  }
  ${$e}
  ${Qe}
  ${at}
  ${rt}

  // The open sky: space, greyed by cloud cover, with the printed sun and inked clouds over it.
  vec3 heavens(vec3 d) {
    // A low exponent keeps the warm band thin at the horizon, so most of the dome is deep space.
    vec3 color = celestial(d, pow(max(d.y, 0.0), 0.6));
    color = mix(color, overcast, coverage * 0.9);

    // Flat disc (about 2° across) with one narrow halo ring, like a printed sun.
    float facing = dot(d, sunDirection);
    float visible = 1.0 - coverage;
    color = mix(color, mix(color, sun, 0.22), step(0.9982, facing) * visible);
    color = mix(color, sun, step(0.99985, facing) * visible);

    // Clouds lie on a flat layer overhead: project the view ray onto it, so
    // they shrink and crowd towards the horizon. Fading out below 5° hides the
    // stretched projection there.
    vec2 layer = d.xz / max(d.y, 0.05) * 1.2 + vec2(time * 0.012, time * 0.004);
    float density = fbm(layer);
    float threshold = mix(1.05, 0.3, coverage);
    float cloud = step(threshold, density) * smoothstep(0.0, 0.09, d.y);
    // Two tones: thick cores take the shaded underside colour.
    vec3 cloudColor = mix(cloudLit, cloudShade, step(threshold + 0.14, density));
    color = mix(color, cloudColor, cloud);

    // Ink the cloud rims so they match the traced buildings. fwidth keeps the
    // line a constant width on screen wherever the layer is foreshortened.
    float rim = 1.0 - smoothstep(0.0, 1.6 * fwidth(density), abs(density - threshold));
    return mix(color, ink, 0.85 * rim * smoothstep(0.0, 0.09, d.y));
  }

  // The flat street's surroundings: the ground plane past the slab, meeting the sky in haze.
  vec3 plain(vec3 d, vec3 sky) {
    vec2 p = cameraPosition.xz + d.xz * cameraPosition.y / max(-d.y, 1e-4);
    vec3 land = hinterland(vec3(p, 0.0), p, 0.0, length(max(abs(p) - ${q.slab}.0, 0.0)));
    return mix(sky, land, smoothstep(0.0, 0.03, -d.y));
  }

  void main() {
    vec3 d = normalize(vDirection);
    vec3 color;
    if (habitat > 1.5) {
      color = interior(d);
    } else {
      color = heavens(d);
      if (habitat < 0.5 && d.y < 0.0) color = plain(d, color);
    }

    // Half a step of noise breaks the 8-bit banding rings in the wide gradient.
    color += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;

    gl_FragColor = vec4(color, 1.0);
  }
`,ut=`
  uniform float habitat, tubeRadius, astride;
  uniform vec2 mallAxis;
  attribute vec3 color;
  varying vec3 pigment, worldPoint;
  void main() {
    vec3 p = (instanceMatrix * vec4(position, 1.0)).xyz;
    pigment = color;
    if (habitat > 1.5) {
      float angle = (p.y - astride) / tubeRadius;
      float r = tubeRadius - p.z;
      vec2 across = vec2(-mallAxis.y, mallAxis.x);
      vec2 ground = cameraPosition.xz + mallAxis * p.x + across * (r * sin(angle));
      worldPoint = vec3(ground.x, tubeRadius - r * cos(angle), ground.y);
    } else if (habitat < 0.5) {
      // Pull the ends in to the shorter flat map without squeezing crowns.
      worldPoint = vec3(p.x - 0.5 * instanceMatrix[3].x, p.z, p.y);
    } else {
      // The Stanford torus has no farmland.
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    gl_Position = projectionMatrix * viewMatrix * vec4(worldPoint, 1.0);
  }
`,dt=`
  uniform float coverage;
  uniform vec3 sunDirection;
  varying vec3 pigment, worldPoint;
  void main() {
    // The separate sky scene has no lights. Reproduce the preview's faceted
    // sun on top of the root-to-tip gradient baked into the tree geometry.
    vec3 n = normalize(cross(dFdx(worldPoint), dFdy(worldPoint)));
    float direct = max(dot(n, sunDirection), 0.0);
    gl_FragColor = vec4(pigment * (0.77 + 0.7 * direct * (1.0 - coverage)), 1.0);
  }
`;function ft(e){let{habitat:t,tubeRadius:n,astride:r,mallAxis:i,coverage:a,sunDirection:o}=e.uniforms,s=new w({uniforms:{habitat:t,tubeRadius:n,astride:r,mallAxis:i,coverage:a,sunDirection:o},vertexShader:ut,fragmentShader:dt,side:1}),c=ie(141),l=[],u=new S,d=()=>32*(c()+c()-1);for(let e=0;e<145;e++){let e=(2*c()-1)*(q.city+q.meadow),t=(2*c()-1)*(q.slab+q.meadow),n=3+Math.floor(8*c());for(let r=0;r<n;r++){let n=e+d(),r=t+d(),i=Math.abs(n)-q.city,a=Math.abs(r)-q.slab;if(Math.max(i/2,a)<12||Math.hypot(Math.max(i,0),Math.max(a,0))>q.meadow-75)continue;let o=4+c()*7,s=o*(.8+.4*c()),f=new x().makeRotationZ(2*Math.PI*c());l.push(f.scale(u.set(s,s,o)).setPosition(n,r,0))}}let f=new re(se(),s,l.length);return l.forEach((e,t)=>f.setMatrixAt(t,e)),f.frustumCulled=!1,f.userData={backdrop:!0,hairline:!0},f}var X=c(),pt=2500,Z=e=>{let t=new g().load(`/walk/textures/sky/${e}`);return t.colorSpace=te,t},Q=new w({vertexShader:ct,fragmentShader:lt,side:1,depthWrite:!1,uniforms:{...Xe,...st(ye,F,be),zenith:{value:new T(P.zenith)},horizon:{value:new T(P.horizon)},overcast:{value:new T(P.overcast)},sun:{value:new T(P.sun)},cloudLit:{value:new T(P.cloudLit)},cloudShade:{value:new T(P.cloudShade)},ink:{value:new T(ee.ink)},sunDirection:{value:new S(...i).normalize()},coverage:{value:0},time:{value:0},habitat:{value:0},mallAxis:{value:new C(0,-1)},tubeRadius:{value:D.across},astride:{value:0},moonImage:{value:Z(`moon.png`)},saturnImage:{value:Z(`saturn.png`)},marbleImage:{value:Z(`marble.png`)},nebulaImage:{value:Z(`pismis24.jpg`)}}}),mt=ae===`ink`?ft(Q):null,ht=new ne({color:new T(.5,.5,1),side:1,depthWrite:!1}),gt={overhead:.55,end:.5},$={along:1150,up:170};function _t({weather:e,reach:a,mall:s}){let c=(0,I.useRef)(null),l=(0,I.useRef)(null),u=(0,I.useRef)(null),d=(0,I.useRef)([]),f=(0,I.useRef)(o[e]);return n(({camera:n},a)=>{f.current=t(f.current,o[e],Math.min(a,.1)),Q.uniforms.coverage.value=f.current,Q.uniforms.time.value+=a,Q.uniforms.habitat.value=A.cell?D.along>0?1:2:0,Q.uniforms.tubeRadius.value=D.across,Q.uniforms.mallAxis.value.set(Math.cos(s),-Math.sin(s));let[p,m]=A.cell?.origin??[0,0];Q.uniforms.astride.value=-Math.sin(s)*(n.position.x-p)+Math.cos(s)*(-n.position.z-m),c.current?.position.copy(n.position);let h=r(f.current),g=Q.uniforms.habitat.value===2;l.current&&(l.current.intensity=h.sun*(g?gt.overhead:1),g?l.current.position.set(0,300,.01):l.current.position.set(...i)),d.current.forEach((e,t)=>{if(!e)return;e.visible=g,e.intensity=h.sun*gt.end;let n=t?-$.along:$.along;e.position.set(Math.cos(s)*n,$.up,-Math.sin(s)*n)}),u.current&&(u.current.intensity=h.sky)}),(0,X.jsxs)(X.Fragment,{children:[(0,X.jsx)(`mesh`,{ref:c,material:Q,renderOrder:-1,frustumCulled:!1,userData:{inkMaterial:ht,backdrop:!0},children:(0,X.jsx)(`sphereGeometry`,{args:[pt,48,24]})}),mt&&(0,X.jsx)(`primitive`,{object:mt}),(0,X.jsx)(`ambientLight`,{ref:u}),(0,X.jsx)(`directionalLight`,{ref:l,position:i,castShadow:!0,"shadow-mapSize":[4096,4096],"shadow-camera-left":-a,"shadow-camera-right":a,"shadow-camera-top":a,"shadow-camera-bottom":-a,"shadow-camera-far":1500}),[0,1].map(e=>(0,X.jsx)(`directionalLight`,{ref:t=>void(d.current[e]=t),visible:!1},e))]})}var vt={canvas:{shadows:!0,flat:!0},Lighting:_t,Effects:qe};export{vt as ink};