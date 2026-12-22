// Portada: logo de Noba en 3D con fondo de shader.
import { THREE, createStage, roomEnv, markGeometries, pointer, lerp, clamp, easeIO } from './common.js';

const BG_FRAG = /* glsl */`
  precision highp float;
  uniform float uTime; uniform vec2 uRes; uniform vec2 uMouse; uniform float uFade;
  varying vec2 vUv;
  vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
  vec2 mod289(vec2 x){return x-floor(x*(1./289.))*289.;}
  vec3 permute(vec3 x){return mod289(((x*34.)+1.)*x);}
  float snoise(vec2 v){const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);
    vec2 i=floor(v+dot(v,C.yy));vec2 x0=v-i+dot(i,C.xx);vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);
    vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=mod289(i);
    vec3 p=permute(permute(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
    vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);m=m*m;m=m*m;
    vec3 x=2.*fract(p*C.www)-1.;vec3 h=abs(x)-.5;vec3 ox=floor(x+.5);vec3 a0=x-ox;
    m*=1.79284291400159-.85373472095314*(a0*a0+h*h);
    vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;return 130.*dot(m,g);}
  void main(){
    vec2 uv=vUv; vec2 p=(uv-.5)*vec2(uRes.x/uRes.y,1.);
    float t=uTime*.05;
    float n1=snoise(p*1.2+vec2(t,-t*.6));
    float n2=snoise(p*2.1-vec2(t*.8,t*.4)+n1*.6);
    float band=smoothstep(.35,.9,n2*.5+.5);
    float band2=smoothstep(.45,.95,snoise(p*1.6+vec2(-t*.7,t*.9)+n2*.4)*.5+.5);
    vec3 col=vec3(.039);
    col+=vec3(.133,.773,.369)*band*.07;
    col+=vec3(.231,.510,.965)*band2*.08;
    float m=length(p-uMouse*vec2(uRes.x/uRes.y,1.)*.5);
    col+=mix(vec3(.133,.773,.369),vec3(.231,.510,.965),uv.x)*smoothstep(.55,0.,m)*.06;
    // rejilla de puntos muy sutil
    vec2 g=fract(uv*uRes/34.)-.5; col+=vec3(.06)*smoothstep(.06,.0,length(g))*.6;
    col*=1.-smoothstep(.6,1.4,length(p))*.6;
    gl_FragColor=vec4(col*uFade+vec3(.039)*(1.-uFade),1.);
  }`;

let introPlayed = false;

export function initHero(canvas) {
  const S = createStage(canvas, { fov: 32, exposure: 1.05 });
  const { scene, camera, renderer } = S;
  camera.position.set(0, 0, 14);
  scene.environment = roomEnv(renderer);

  // Fondo con shader
  const bgMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uMouse: { value: new THREE.Vector2() }, uFade: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,.999,1.); }',
    fragmentShader: BG_FRAG, depthWrite: false, depthTest: false
  });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
  bg.frustumCulled = false; bg.renderOrder = -10;
  scene.add(bg);

  // Logo
  const [gBig, gSmall] = markGeometries(24, 3.2);
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xF4EEE6, roughness: 0.3, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.75 });
  const logo = new THREE.Group();
  const big = new THREE.Mesh(gBig, mat);
  const small = new THREE.Mesh(gSmall, mat);
  logo.add(big, small);
  logo.scale.setScalar(0.034);
  const holder = new THREE.Group();
  holder.add(logo);
  scene.add(holder);

  // Luces de borde en verde y azul
  const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(-3, 6, 8); scene.add(key);
  const green = new THREE.PointLight(0x22C55E, 140, 30, 2); green.position.set(-4, 2, -1); scene.add(green);
  const blue = new THREE.PointLight(0x3B82F6, 160, 30, 2); blue.position.set(6, -2, 1); scene.add(blue);
  scene.add(new THREE.AmbientLight(0xffffff, 0.15));

  const ptr = pointer();
  // La entrada del logo solo se ve una vez; si la escena se vuelve a crear, aparece ya montado
  let introAt = introPlayed ? performance.now() - 5000 : null;
  const startIntro = () => { if (introAt === null) { introAt = performance.now(); introPlayed = true; } };
  if (document.body.classList.contains('is-ready')) startIntro();
  document.addEventListener('noba:ready', startIntro, { once: true });
  setTimeout(startIntro, 2600);

  let base = { x: 2.7, y: 0.1, s: 1 };
  S.onResize((st) => {
    bgMat.uniforms.uRes.value.set(st.w, st.h);
    if (st.aspect < 0.9) base = { x: 0.7, y: 2.6, s: 0.38 };
    else if (st.aspect < 1.3) base = { x: 2.1, y: 0.6, s: 0.8 };
    else base = { x: 2.9, y: 0.15, s: 1 };
  });

  S.start((t, still) => {
    ptr.update(0.05);
    bgMat.uniforms.uTime.value = t;
    bgMat.uniforms.uMouse.value.set(ptr.x, ptr.y);
    const p = clamp(window.scrollY / innerHeight);
    // Montaje de las dos piezas
    const k = still ? 1 : introAt === null ? 0 : easeIO((performance.now() - introAt) / 1800);
    big.position.set(lerp(40, 0, k), lerp(40, 0, k), lerp(-60, 0, k));
    big.rotation.z = lerp(-Math.PI / 2, 0, k);
    small.position.set(lerp(-50, 0, k), lerp(-40, 0, k), lerp(40, 0, k));
    small.rotation.z = lerp(Math.PI, 0, k);
    mat.opacity = k;
    holder.visible = k > 0.001;
    holder.position.set(base.x, base.y + p * 2.2 + (still ? 0 : Math.sin(t * 0.8) * 0.08), 0);
    holder.scale.setScalar(base.s * lerp(0.6, 1, k));
    holder.rotation.y = lerp(holder.rotation.y, -0.62 + ptr.x * 0.55 + p * 1.2, still ? 1 : 0.08);
    holder.rotation.x = lerp(holder.rotation.x, 0.22 - ptr.y * 0.35 + p * 0.4, still ? 1 : 0.08);
    green.position.x = -4 + Math.sin(t * 0.6) * 2;
    blue.position.y = -2 + Math.cos(t * 0.5) * 2;
  });
  canvas.closest('html').classList.add('gl-ready');
  return S;
}
