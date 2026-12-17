// Cânion de Jurema: céu ao entardecer, gigante gasoso, paredões estratificados e espelho d'água raso.
import * as T from 'three';
import { Montador } from './formas.js';
import { sorteador } from './regras.js';

export const SOL = new T.Vector3(-0.42, 0.17, -0.9).normalize();
const NEVOA = new T.Color('#8f4238');

const comum = `
  uniform vec3 uSol; uniform float uDist; uniform float uT;
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  uniform int uOit;
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ if(i>=uOit){ s+=a*.94; break; } s+=a*n2(p); p=p*2.03+17.1; a*=.5; } return s; }
  vec3 ceu(vec3 d){
    float y=max(d.y,0.);
    vec3 c=mix(vec3(.6,.21,.13),vec3(.36,.11,.2),smoothstep(0.,.17,y));
    c=mix(c,vec3(.12,.05,.2),smoothstep(.1,.36,y));
    c=mix(c,vec3(.022,.02,.075),smoothstep(.3,.85,y));
    float s=max(dot(d,uSol),0.);
    c+=vec3(1.,.42,.14)*pow(s,9.)*.3+vec3(1.,.66,.3)*pow(s,90.)*.6;
    return c;
  }`;

const saida = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

export function criarCenario(cena) {
  const u = { uOit: { value: 4 }, uSol: { value: SOL }, uDist: { value: 0 }, uT: { value: 0 }, uNevoa: { value: NEVOA } };
  const fundo = new T.Group();
  cena.add(fundo);
  cena.fog = new T.Fog(NEVOA.clone(), 70, 275);

  const ceu = new T.Mesh(new T.SphereGeometry(820, 48, 32), new T.ShaderMaterial({
    uniforms: u, side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; ${comum}
      void main(){ vec3 d=normalize(vD); vec3 c=ceu(d);
        float s=dot(d,uSol); c+=vec3(3.2,2.1,1.1)*smoothstep(.99935,.9997,s);
        vec2 q=d.xz/(abs(d.y)+.25);
        float nuv=fbm(q*2.2+3.)*fbm(q*5.+9.); c+=vec3(.34,.12,.3)*nuv*smoothstep(.12,.5,d.y);
        float faixa=fbm(vec2(atan(d.x,-d.z)*3.5+uT*.004,d.y*26.)); c=mix(c,vec3(1.,.5,.3),smoothstep(.5,.78,faixa)*smoothstep(.02,.07,d.y)*smoothstep(.3,.1,d.y)*.5);
        vec3 g=d*190.; vec3 ig=floor(g); float e=h21(ig.xy+ig.z*7.13); vec3 f=fract(g)-.5;
        c+=vec3(1.,.93,.85)*step(.9925,e)*smoothstep(.3,.05,length(f))*smoothstep(.16,.5,d.y)*(1.2+sin(uT*3.+e*900.)*.5);
        gl_FragColor=vec4(c,1.); ${saida} }`,
  }));
  ceu.frustumCulled = false; ceu.renderOrder = -10; fundo.add(ceu);

  // Gigante gasoso com anéis.
  const planeta = new T.Group(); planeta.position.set(250, 205, -640);
  const inclina = new T.Euler(0.42, 0, -0.38);
  const bola = new T.Mesh(new T.SphereGeometry(122, 64, 40), new T.ShaderMaterial({
    uniforms: u, depthWrite: false,
    vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec3 vW; void main(){ vP=position/122.; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=normalize(w.xyz-cameraPosition); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vN; varying vec3 vP; varying vec3 vW; ${comum}
      void main(){ float l=vP.y*9.+fbm(vec2(atan(vP.x,vP.z)*3.+uT*.006,vP.y*7.))*2.1;
        float b=.5+.5*sin(l*2.1), b2=fbm(vec2(atan(vP.x,vP.z)*9.,l*3.));
        vec3 c=mix(vec3(.36,.2,.34),vec3(.95,.62,.42),b); c=mix(c,vec3(.98,.84,.68),b2*.55);
        float m=length((vP.xy-vec2(-.35,-.28))*vec2(1.,2.1)); c=mix(vec3(.72,.24,.2),c,smoothstep(.1,.2,m));
        float lz=smoothstep(-.25,.85,dot(vN,normalize(vec3(-.75,.1,.5))));
        float borda=pow(1.-max(dot(vN,-vW),0.),2.4);
        c=c*(.06+lz*.95)+vec3(.9,.42,.36)*borda*(.18+lz*.8);
        c=mix(c,ceu(normalize(vW)),.36); gl_FragColor=vec4(c,1.); ${saida} }`,
  }));
  bola.rotation.copy(inclina); bola.renderOrder = -9;
  const aro = new T.Mesh(new T.RingGeometry(158, 262, 128, 1), new T.ShaderMaterial({
    uniforms: u, side: T.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vP; varying vec3 vC; void main(){ vP=position; vC=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vP; varying vec3 vC; ${comum}
      void main(){ float r=(length(vP.xy)-158.)/104.; float a=.35+.65*n2(vec2(r*46.,1.)); a*=smoothstep(0.,.05,r)*smoothstep(1.,.82,r)*(1.-.85*smoothstep(.03,.0,abs(r-.52)));
        vec3 o=vec3(250.,205.,-640.); vec3 d=normalize(vC-cameraPosition); vec3 oc=cameraPosition-o; float b=dot(oc,d); float q=b*b-dot(oc,oc)+122.*122.;
        float frente=-b-sqrt(max(q,0.)); if(q>0. && length(vC-cameraPosition)>frente) discard;
        gl_FragColor=vec4(mix(vec3(.95,.72,.55),vec3(.7,.45,.5),r),a*.62); ${saida} }`,
  }));
  aro.rotation.set(-Math.PI / 2 + 0.36, 0.34, 0); aro.renderOrder = -8;
  planeta.add(bola, aro); fundo.add(planeta);

  // Terreno: a malha anda em passos de uma célula, então o relevo não ondula.
  const CEL = 3.2, NX = 130, NZ = 120;
  const gChao = new T.PlaneGeometry(CEL * NX, CEL * NZ, NX, NZ); gChao.rotateX(-Math.PI / 2); gChao.translate(0, 0, -(CEL * NZ) / 2 + 34);
  const chao = new T.Mesh(gChao, new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec3 vW; varying vec3 vN; varying float vA; ${comum}
      float alt(vec2 p){ float m=sin(p.y*.011)*9.+sin(p.y*.027+1.)*4.; float ax=abs(p.x+m);
        float f=fbm(p*.031+7.); float par=smoothstep(17.,44.+f*26.,ax);
        float deg=floor(f*6.+par*5.)/6.; float r=fbm(p*.11);
        return -10.6+(fbm(p*.07)*3.4-1.3)+par*(13.+f*34.)+par*deg*9.+smoothstep(.3,.9,par)*r*7.; }
      void main(){ vec4 w=modelMatrix*vec4(position,1.); vec2 p=vec2(w.x,w.z-uDist);
        float h=alt(p); vA=h; float e=1.6; vN=normalize(vec3(alt(p-vec2(e,0.))-alt(p+vec2(e,0.)),2.*e,alt(p-vec2(0.,e))-alt(p+vec2(0.,e))));
        w.y=max(h,-10.2); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vW; varying vec3 vN; varying float vA; uniform vec3 uNevoa; ${comum}
      void main(){ vec2 p=vec2(vW.x,vW.z-uDist); vec3 V=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW); vec3 c;
        float margem=vA+10.2;
        if(margem<0.){
          float lg=smoothstep(130.,12.,dist);
          float a=sin(p.x*1.3+p.y*.7+uT*2.1+n2(p*.5)*5.)*.5+sin(p.x*3.1-p.y*2.3-uT*3.)*.3+(n2(p*5.+uT)-.5)*.9;
          float b=sin(p.y*1.1-p.x*.5-uT*1.7+n2(p*.43+9.)*5.)*.5+sin(p.y*3.7+p.x*1.9+uT*2.6)*.3+(n2(p*5.3-uT)-.5)*.9;
          vec3 n=normalize(vec3(a*.055*lg,1.,b*.085*lg)); vec3 R=reflect(-V,n); R.y=abs(R.y)+.015;
          float fr=.1+.9*pow(1.-max(dot(n,V),0.),3.);
          c=mix(vec3(.03,.016,.04),ceu(normalize(R))*1.15,fr);
          c+=vec3(2.2,1.3,.6)*pow(max(dot(R,uSol),0.),190.)*1.6;
          c+=vec3(.03,.5,.4)*smoothstep(-.3,0.,margem)*(.4+.25*sin(uT*2.+p.y*.3+p.x));
        } else {
          float perto=smoothstep(150.,30.,dist), d=fbm(p*.9), g=n2(p*4.6);
          vec3 fN=normalize(cross(dFdx(vW),dFdy(vW))); fN*=sign(fN.y+1e-4);
          vec3 N=normalize(mix(normalize(vN),fN,.72)+vec3(d-.5,0.,g-.5)*.35*perto);
          float yb=vW.y+fbm(p*.045)*7.+d*.5, k=yb*.3, id=floor(k), b=fract(k);
          float h1=h21(vec2(id,3.1)), h2=h21(vec2(floor(yb*1.7),7.7));
          vec3 rocha=h1<.28?vec3(.2,.075,.085):h1<.55?vec3(.44,.17,.105):h1<.8?vec3(.33,.12,.12):vec3(.6,.33,.2);
          rocha*=mix(1.,.74+.5*h2,perto);
          rocha*=1.-.62*smoothstep(.1,0.,b)-.18*smoothstep(.84,1.,b);
          float fr=abs(n2(vec2(p.x*.5+p.y*.42,id*5.))-.5); rocha*=1.-.5*smoothstep(.035,0.,fr)*perto;
          float topo=smoothstep(.72,.94,N.y); rocha=mix(rocha,vec3(.2,.085,.095)*(.75+g*.5),topo*.9);
          rocha*=.72+.55*d;
          float sol=max(dot(N,normalize(uSol+vec3(0.,.22,0.))),0.); float ceuL=.5+.5*N.y; float lat=max(dot(N,normalize(vec3(.55,.5,.66))),0.);
          c=rocha*(vec3(3.1,1.6,.8)*sol+vec3(.36,.25,.5)*ceuL+vec3(.5,.4,.62)*lat);
          float veio=abs(fbm(p*.16+31.)-.5); float vv=smoothstep(.009,.0,veio)*smoothstep(3.2,.2,margem);
          c=mix(c,vec3(.02,.62,.48)*(.8+.35*sin(uT*1.6+p.y*.12)),vv*.85);
          c=mix(vec3(.04,.025,.04),c,smoothstep(0.,.55,margem)*.6+.4);
        }
        vec3 nev=mix(uNevoa,ceu(normalize(vec3(-V.x,.015,-V.z))),.72);
        float f=1.-exp(-pow(dist*.0058,2.1)); f=max(f,smoothstep(230.,345.,dist)); f=clamp(f*.94+exp(-(vW.y+10.2)*.28)*.1*smoothstep(20.,120.,dist),0.,1.);
        gl_FragColor=vec4(mix(c,nev,f),1.); ${saida} }`,
  }));
  chao.frustumCulled = false; fundo.add(chao);

  // Faróis antigos e blocos soltos à margem: dão escala e velocidade sem entrar no corredor.
  const rnd = sorteador(5), laterais = new T.Group(); fundo.add(laterais);
  const F = new Montador(), FL = new Montador();
  F.cano('#3d2c33', [0, -2, 0], 1.5, 26, { lados: 8, razao: 0.62, rot: [0, 0, 0] }); F.cano('#3d2c33', [0, -27, 0], 1.75, 26, { lados: 8, razao: 0.86, rot: [0, 0, 0] });
  for (const y of [-8, -2, 4, 8]) F.cano('#5e4540', [0, y, 0], 1.45 - y * 0.03, 0.7, { lados: 8, rot: [0, 0, 0] });
  F.caixa('#2c2026', [0, 11.6, 0], [2.6, 1.4, 2.6]); F.cano('#6b4c43', [0, 12.9, 0], 1.6, 1.1, { lados: 8, razao: 0.3, rot: [0, 0, 0] });
  for (const s of [-1, 1]) { F.caixa('#4b3538', [s * 1.7, 6, 0], [0.5, 7, 1.1], [0, 0, s * 0.12]); FL.caixa('#ffb35c', [s * 1.31, 11.6, 0], [0.05, 0.5, 1.8], undefined, 2); }
  FL.caixa('#ffb35c', [0, 11.6, 1.31], [1.8, 0.5, 0.05], undefined, 2);
  for (let i = 0; i < 6; i++) FL.caixa('#58d6b8', [0, -9 + i * 3, 1.42 - i * 0.07], [0.16, 1.1, 0.05], undefined, 1.5);
  const matF = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.15 });
  const nF = 16, farois = new T.InstancedMesh(F.malha(matF).geometry, matF, nF), luzes = new T.InstancedMesh(FL.malha(matF).geometry, new T.MeshBasicMaterial({ vertexColors: true }), nF);
  const gB = new T.IcosahedronGeometry(1, 1); { const a = gB.attributes.position; for (let i = 0; i < a.count; i++) { const k = 0.8 + 0.35 * Math.abs(Math.sin(a.getX(i) * 5.1 + a.getY(i) * 3.3 + a.getZ(i) * 4.7)); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k * 0.8, a.getZ(i) * k); } gB.computeVertexNormals(); }
  const nB = 46, blocos = new T.InstancedMesh(gB, new T.MeshStandardMaterial({ color: '#6d4038', roughness: 0.95, flatShading: true }), nB);
  const FAIXA = 340;
  const dF = Array.from({ length: nF }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (21 + rnd() * 17), y: -4 + rnd() * 7, z: (i / nF) * FAIXA, g: rnd() * 6, e: 0.7 + rnd() * 0.6 }));
  const dB = Array.from({ length: nB }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (23 + rnd() * 30), y: 5 + rnd() * 30, z: rnd() * FAIXA, g: rnd() * 6, e: 0.5 + rnd() ** 2 * 3 }));
  for (const m of [farois, luzes, blocos]) { m.frustumCulled = false; laterais.add(m); }

  // Riscos de velocidade.
  const nR = 130, pR = new Float32Array(nR * 6), dR = Array.from({ length: nR }, () => { const a = rnd() * 6.283, r = 8 + rnd() * 26; return { x: Math.cos(a) * r, y: Math.max(-9, Math.sin(a) * r * 0.7 + 2), z: rnd() * 180, l: 2 + rnd() * 6 }; });
  const gR = new T.BufferGeometry(); gR.setAttribute('position', new T.BufferAttribute(pR, 3));
  const riscos = new T.LineSegments(gR, new T.LineBasicMaterial({ color: '#ffd9b0', transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
  riscos.frustumCulled = false; cena.add(riscos);

  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3();
  return {
    fundo, riscos,
    // No visor, cada pixel conta em dobro: o ruído perde as duas oitavas mais finas.
    leve(v) { u.uOit.value = v ? 2 : 4; },
    atualizar(dist, t, camera) {
      u.uDist.value = dist % 20000; u.uT.value = t % 1000;
      chao.position.z = dist % CEL;
      ceu.position.copy(camera); planeta.position.set(camera.x * 0.96 + 250, 205, -640);
      dF.forEach((d, i) => { M.compose(V.set(d.x, d.y, ((d.z + dist) % FAIXA) - FAIXA + 30), Q.setFromEuler(E.set(0, d.g, 0.05 * Math.sin(d.g * 9))), S.setScalar(d.e)); farois.setMatrixAt(i, M); luzes.setMatrixAt(i, M); });
      dB.forEach((d, i) => { M.compose(V.set(d.x, d.y + Math.sin(t * 0.5 + d.g) * 0.5, ((d.z + dist) % FAIXA) - FAIXA + 30), Q.setFromEuler(E.set(d.g + t * 0.1, d.g * 2 + t * 0.07, 0)), S.setScalar(d.e)); blocos.setMatrixAt(i, M); });
      farois.instanceMatrix.needsUpdate = luzes.instanceMatrix.needsUpdate = blocos.instanceMatrix.needsUpdate = true;
      dR.forEach((d, i) => { const z = ((d.z + dist * 1.7) % 180) - 160; pR.set([d.x, d.y, z, d.x, d.y, z - d.l], i * 6); });
      gR.attributes.position.needsUpdate = true;
    },
  };
}

// Pequeno estúdio para os reflexos metálicos: céu quente, faixa do sol e luz de recorte.
export function ambienteReflexo(renderer) {
  const s = new T.Scene();
  s.add(new T.Mesh(new T.SphereGeometry(40, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vD; void main(){ float y=vD.y; vec3 c=mix(vec3(1.25,.62,.36),vec3(.2,.13,.34),smoothstep(0.,.55,y)); c=mix(c,vec3(.12,.06,.07),smoothstep(0.02,-.25,y)); gl_FragColor=vec4(c,1.); }',
  })));
  const painel = (cor, f, pos, tam) => { const m = new T.Mesh(new T.PlaneGeometry(...tam), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(f), side: T.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m); };
  painel('#ffb27a', 9, [-14, 6, -26], [10, 8]); painel('#ffe9d2', 5, [12, 18, 14], [18, 8]); painel('#7fd9ff', 2.4, [-22, 8, 12], [5, 20]); painel('#ffffff', 2.2, [4, 24, -6], [24, 3]);
  const p = new T.PMREMGenerator(renderer);
  const t = p.fromScene(s, 0.03).texture;
  p.dispose();
  return t;
}
