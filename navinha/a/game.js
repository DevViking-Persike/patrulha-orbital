import * as T from 'three';
import { prepararVisor, quest2 } from '../visor.js';
import {criarSala, criarBase} from './ambiente.js';
const $=s=>document.querySelector(s),canvas=$('#scene'),r=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
r.setPixelRatio(Math.min(devicePixelRatio,quest2?1:1.7));r.xr.enabled=true;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.05,230),rig=new T.Group();scene.add(rig);rig.add(camera);
const world=new T.Group();scene.add(world);scene.fog=new T.FogExp2(0xbc8d99,.009);
const nevoa=scene.fog, voo=new T.Group();
scene.add(voo);
const {base,aro}=criarBase();
voo.add(base);base.visible=false;
let sala, previa=false, sessao=null, abrindo=false;
const ESCALA=0.065;
let seed=813;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const mat=(c,metal=.1)=>new T.MeshStandardMaterial({color:c,metalness:metal,roughness:.63,flatShading:true}),lit=c=>new T.MeshBasicMaterial({color:c});
function mesh(g,m,p,x=0,y=0,z=0){const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o}
function box(p,m,x,y,z,a,b,c){return mesh(new T.BoxGeometry(a,b,c),m,p,x,y,z)}
function cyl(p,m,x,y,z,a,b,h,n=12){return mesh(new T.CylinderGeometry(a,b,h,n),m,p,x,y,z)}
function beam(p,m,a,b,w){const v=new T.Vector3(...a),u=new T.Vector3(...b),o=cyl(p,m,0,0,0,w,w,v.distanceTo(u),6);o.position.copy(v).lerp(u,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u.sub(v).normalize());return o}
scene.add(new T.HemisphereLight(0xffdfca,0x8d7796,2.1));const sunLight=new T.DirectionalLight(0xffe1b0,3);sunLight.position.set(-22,32,-15);scene.add(sunLight);
const sky=mesh(new T.SphereGeometry(180,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 d;void main(){vec3 n=normalize(d);float h=n.y;vec3 c=mix(vec3(.99,.65,.48),vec3(.62,.46,.63),smoothstep(-.03,.20,h));c=mix(c,vec3(.19,.21,.39),smoothstep(.15,.65,h));float s=distance(n,normalize(vec3(.30,.16,-1.)));c+=vec3(.13,.065,.025)*exp(-s*8.);float disc=1.-smoothstep(.082,.083,s);float lines=smoothstep(.04,.24,fract(h*165.))+step(.153,h);c=mix(c,vec3(1.,.86,.64),disc*clamp(lines,0.,1.));gl_FragColor=vec4(c,1.);}`}),world);
const stars=[];for(let i=0;i<470;i++){let az=rand()*Math.PI*2,el=.16+rand()*1.2;stars.push(148*Math.cos(el)*Math.sin(az),148*Math.sin(el),148*Math.cos(el)*Math.cos(az))}
const skyDots=new T.BufferGeometry();skyDots.setAttribute('position',new T.Float32BufferAttribute(stars,3));world.add(new T.Points(skyDots,new T.PointsMaterial({color:0xffe9cd,size:.15,fog:false,transparent:true,opacity:.73})));
const ground=box(world,mat(0xba9399),0,-5.2,-55,310,.4,340);
function inst(g,m,points){const o=new T.InstancedMesh(g,m,points.length),d=new T.Object3D();points.forEach(([x,y,z,a,b,c,angle],i)=>{d.position.set(x,y,z);d.scale.set(a,b,c);d.rotation.y=angle||0;d.updateMatrix();o.setMatrixAt(i,d.matrix)});world.add(o);return o}
let flecks=[];for(let i=0;i<800;i++)flecks.push([(rand()-.5)*155,-4.96,-rand()*158+12,.2+rand()*6,.018,.02+rand()*.19]);const salt=inst(new T.BoxGeometry(),lit(0xe1b9ae),flecks);
const strata=['#594763','#795970','#a3717c','#cc9087','#e3ac94'].map(c=>mat(c));
// No Quest, cada paredão usa só uma chamada de desenho por olho.
const rochaXR = mat(0xffffff);
rochaXR.vertexColors = true;
function unirEstratos(p) {
  const vertices = [], cores = [];
  for (const parte of p.children) {
    const entrada = parte.geometry.attributes.position;
    vertices.push(...entrada.array);
    const c = parte.material.color;
    for (let i=0; i<entrada.count; i++) cores.push(c.r,c.g,c.b);
    parte.geometry.dispose();
  }
  p.clear();
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(cores,3));
  geo.computeVertexNormals();
  mesh(geo,rochaXR,p);
}
function mesa(x,z,w,h,depth){const p=new T.Group();world.add(p);p.position.set(x,-5,z);const n=9,rad=Array.from({length:n},()=>.79+rand()*.27),levels=[0,.42,.48,.73,.79,1],width=[1,.85,.9,.76,.79,.64];for(let j=0;j<5;j++){const vs=[];function point(k,l){let a=k*2*Math.PI/n;return [Math.cos(a)*w*rad[k%n]*width[l],h*levels[l],Math.sin(a)*depth*rad[k%n]*width[l]]}for(let k=0;k<n;k++){const a=point(k,j),b=point(k+1,j),c=point(k,j+1),d=point(k+1,j+1);vs.push(...a,...c,...b,...b,...c,...d);if(j===4)vs.push(...c,0,h,0,...d)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.computeVertexNormals();mesh(g,strata[j],p)}if(quest2)unirEstratos(p);return p}
const mesas=[];for(let i=0;i<36;i++){const side=i%2?1:-1;mesas.push(mesa(side*(16+rand()*52),9-i*3.8,4+rand()*13,4+rand()*17,5+rand()*9))}for(let i=0;i<17;i++)mesa(-110+i*14,-142,12+rand()*8,9+rand()*17,12);
const ivory=mat(0xe8d7b6,.32),red=mat(0xce5038,.38),dark=mat(0x303140,.5),trim=mat(0x7c777a,.6),glass=mat(0x224653,.6),mint=lit(0x98f8df),amber=lit(0xffb168);
function plate(p,m,poly,y,t){const shape=new T.Shape();poly.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth:t,bevelEnabled:true,bevelThickness:.045,bevelSize:.055,bevelSegments:1});g.rotateX(-Math.PI/2);return mesh(g,m,p,0,y,0)}
const ship=new T.Group();voo.add(ship);
function hull(p,m,sections){const verts=[],n=8;const at=(s,i)=>[Math.cos(i*Math.PI*2/n)*s[1],s[3]+Math.sin(i*Math.PI*2/n)*s[2],s[0]];for(let j=1;j<sections.length;j++)for(let i=0;i<n;i++){const a=at(sections[j-1],i),b=at(sections[j-1],i+1),c=at(sections[j],i),d=at(sections[j],i+1);verts.push(...a,...b,...c,...b,...d,...c)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();m.side=T.DoubleSide;return mesh(g,m,p)}
hull(ship,ivory,[[-3.2,.065,.07,-.05],[-1.6,.46,.32,0],[.1,.76,.43,0],[1.65,.62,.36,0],[2,.4,.25,0]]);
hull(ship,glass,[[-1.5,.06,.08,.23],[-.75,.4,.35,.32],[.18,.48,.36,.34],[.58,.37,.12,.37]]);for(let s of [-1,1]){
const poly=a=>a.map(([x,z])=>[x*s,z]);plate(ship,ivory,poly([[.35,-1.35],[1.08,-.76],[3.45,1.15],[3.35,1.67],[1.38,1.12],[.45,1.8]]),-.15,.21);
plate(ship,red,poly([[1.4,-.40],[1.82,-.1],[3.42,1.19],[3.31,1.49],[2.81,1.31]]),.086,.035);
plate(ship,dark,poly([[.78,.21],[1.3,.45],[2.36,1.15],[1.31,.96]]),.085,.025);
let pod=new T.Group();ship.add(pod);pod.position.x=s*1.03;hull(pod,red,[[-1.15,.13,.14,0],[-.64,.34,.32,0],[1.4,.37,.34,0],[1.98,.28,.27,0]]);
for(let j=0;j<3;j++){let e=cyl(pod,j===2?mint:dark,0,0,1.8+j*.13,.28-j*.045,.29-j*.045,.16);e.rotation.x=Math.PI/2}
for(let j=0;j<6;j++)box(pod,dark,0,.302,.27+j*.13,.33,.045,.055);
const fin=plate(ship,red,poly([[.57,.48],[.71,.62],[.84,1.85],[.55,1.62]]),.24,.19);fin.rotation.z=s*.34;
beam(ship,trim,[s*.41,.37,-.78],[s*.47,.55,.15],.035);beam(ship,ivory,[s*.47,.53,.14],[0,.72,.14],.035);
box(ship,amber,s*3.22,.07,1.24,.25,.08,.16)}
plate(ship,red,[[-.08,-2.95],[.08,-2.95],[.18,-1.62],[-.18,-1.62]],.13,.025);
// Identificação pintada sobre a asa de estibordo.
const stencil=document.createElement('canvas');stencil.width=256;stencil.height=128;
const ink=stencil.getContext('2d');ink.fillStyle='#30313b';ink.font='900 94px sans-serif';ink.textAlign='center';ink.fillText('07',128,98);
const marking=new T.CanvasTexture(stencil);marking.colorSpace=T.SRGBColorSpace;
const decal=mesh(new T.PlaneGeometry(.78,.39),new T.MeshBasicMaterial({map:marking,transparent:true,depthWrite:false}),ship,1.86,.114,.65);decal.rotation.x=-Math.PI/2;
for(let side of [-1,1]){for(let n=0;n<3;n++){let stripe=box(ship,ivory,side*1.03,.316,-.21+n*.12,.35,.024,.05);stripe.rotation.y=side*.18}
const plume=mesh(new T.ConeGeometry(.17,.54,10),new T.MeshBasicMaterial({color:0xffb474,transparent:true,opacity:.68}),ship,side*1.03,0,2.35);plume.rotation.x=Math.PI/2;}
const cabin=new T.Group();rig.add(cabin);cabin.visible=false;
const panelMat=mat(0x292935),dash=box(cabin,panelMat,0,-.43,-1.04,1.90,.43,.40);dash.rotation.x=-.14;
for(let s of [-1,1]){beam(cabin,dark,[s*.82,-.48,-.73],[s*.6,.57,-.82],.038);beam(cabin,trim,[s*.6,.57,-.82],[s*.38,.83,-.34],.025);box(cabin,dark,s*.72,-.5,-.34,.32,.24,.64);for(let j=0;j<6;j++)box(cabin,j%3?trim:amber,s*(.64+.085*(j%2)),-.373,-.54+.13*Math.floor(j/2),.055,.022,.065)}
const sight=new T.Group();voo.add(sight);for(let i=0;i<4;i++){let arc=mesh(new T.TorusGeometry(.37,.018,4,8,.75),mint,sight);arc.rotation.z=i*Math.PI/2+.4}mesh(new T.SphereGeometry(.032,6,4),amber,sight);
function display(x,w){let c=document.createElement('canvas');c.width=512;c.height=192;let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;let o=mesh(new T.PlaneGeometry(w,w*192/512),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),cabin,x,-.305,-.765);o.rotation.x=-.22;return {ctx:c.getContext('2d'),tex,tela:o}}
const sonar=display(-.39,.68),equip=display(.39,.68);
let mode='intro',elapsed=0,hp=100,score=0,next=0,wave=0,weapon=0,cool=0,inv=0,cam=false,x=0,y=0,clock=0,flash=0,toast=0,xrMode='',xrTrigger=false,lastButtons=[],lastScreen=-1;
const keys=new Set(),entities=[],shots=[],controllers=[];
const rockGeo=new T.DodecahedronGeometry(1,0),ringGeo=new T.TorusGeometry(.84,.12,8,32),coreGeo=new T.OctahedronGeometry(.42),rockMat=mat(0x785367);
function spawn(kind,sx,sy,z){let o=new T.Group();voo.add(o);o.position.set(sx,sy,z);
if(kind==='core'){mesh(ringGeo,amber,o);mesh(coreGeo,mint,o)}else if(kind==='rock'){mesh(rockGeo,rockMat,o).scale.set(1.55,1.22,1.3);mesh(new T.TorusGeometry(1.17,.055,5,12),strata[4],o).rotation.x=1.1}else{mesh(coreGeo,dark,o).scale.setScalar(2.3);mesh(ringGeo,red,o).rotation.x=1.05;box(o,amber,0,0,.65,.66,.13,.14);for(let s of [-1,1])box(o,ivory,s*.94,0,0,.94,.11,.33)}
entities.push({o,kind,base:sx,phase:wave});}
const shotGeo=new T.BoxGeometry(.09,.09,1.7);
function fire(){if(mode!=='play'||cool>0)return;cool=weapon?.14:.24;for(const offset of weapon?[-.43,.43]:[0])shots.push(mesh(shotGeo,weapon?mint:amber,voo,x+offset,y,-2.2))}
function remove(o){o.removeFromParent();o.traverse(n=>{if(n.geometry&&![rockGeo,ringGeo,coreGeo,shotGeo].includes(n.geometry))n.geometry.dispose()})}
function msg(t){$('#notice').textContent=t;toast=2}
function hud(){$('#time').innerHTML='00:'+String(Math.floor(elapsed)).padStart(2,'0')+' <sup>/ 00:45</sup>';$('#score').textContent=String(score).padStart(6,'0');$('#hp').innerHTML=hp+' <sup>%</sup>';$('#cells').style.setProperty('--hp',hp+'%');$('#bar').style.width=elapsed/45*100+'%'}
function ui(){let playing=mode==='play';document.body.classList.toggle('flight',playing||mode==='pause');$('#intro').hidden=playing;$('#craft').hidden=mode!=='intro';if(!playing){let data={intro:['Travessia','de Nácar','Atravesse o mar de sal. Recolha os núcleos de energia e abra caminho entre as sentinelas.','INICIAR VOO'],pause:['Voo em','pausa','Sua posição está mantida. Retome para continuar a travessia.','RETOMAR VOO'],win:['Travessia','concluída','Você alcançou a margem de Nácar com '+score+' pontos.','VOAR DE NOVO'],lose:['Sinal','perdido','A integridade chegou a zero. Pontuação final de '+score+' pontos.','TENTAR DE NOVO']}[mode];$('h1').innerHTML=data[0]+'<br><em>'+data[1]+'</em>';$('#brief').textContent=data[2];$('#start').innerHTML=data[3]+' <strong>↗</strong>';$('#enter').textContent=mode==='pause'?'PRESSIONE ESC':'PRESSIONE ENTER'}hud()}
function start(interior=previa||xrMode==='ar'?cam:false){if(mode==='pause'){pause();return}for(let e of entities)remove(e.o);entities.length=0;for(let s of shots)remove(s);shots.length=0;elapsed=next=wave=weapon=cool=inv=x=y=score=0;hp=100;cam=!!interior;ship.rotation.set(0,0,0);keys.clear();mode='play';msg('RECOLHA O NÚCLEO ÂMBAR');ui()}
function pause(){if(mode==='play'||mode==='pause'){mode=mode==='play'?'pause':'play';keys.clear();xrTrigger=false;ui()}}
$('#start').onclick=()=>start();
function alternar(interna){
  if(mode==='intro')return;
  cam=interna;
  document.body.dataset.camera=cam?'interna':'externa';
  $('#externa').setAttribute('aria-pressed',String(!cam));
  $('#interna').setAttribute('aria-pressed',String(cam));
  lastScreen=-1;
}
onkeydown=e=>{
  if(e.target?.tagName==='SELECT' || (e.target?.tagName==='BUTTON' && (e.code==='Enter'||e.code==='Space')))return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Escape','KeyC'].includes(e.code))e.preventDefault();
  keys.add(e.code);if(e.repeat)return;
  if(e.code==='Enter'&&mode!=='play')start();
  if(e.code==='Escape')pause();
  if(e.code==='KeyC')alternar(!cam);
};
onkeyup=e=>keys.delete(e.code);
onblur=()=>{keys.clear();if(mode==='play'&&!xrMode)pause()};
for(const el of document.querySelectorAll('button'))el.addEventListener('click',()=>el.blur());
$('#inicial').onchange=()=>$('#inicial').blur();
function panels(){const {ctx:g,tex}=sonar;g.fillStyle='#102428';g.fillRect(0,0,512,192);g.fillStyle='#9ce6cc';g.font='bold 25px monospace';g.fillText('SONAR / PROXIMIDADE',16,32);g.strokeStyle='#46736c';for(let i=1;i<=3;i++){g.beginPath();g.ellipse(256,171,i*75,i*41,0,Math.PI,2*Math.PI);g.stroke()}g.fillText('▲',247,182);for(let e of entities){let dz=-e.o.position.z;if(dz<0||dz>56)continue;g.fillStyle=e.kind==='core'?'#ffd094':'#ff785e';g.fillRect(252+(e.o.position.x-x)*17,165-dz*2.2,10,9)}tex.needsUpdate=true;
const k=equip.ctx;k.fillStyle='#26242e';k.fillRect(0,0,512,192);k.font='bold 25px monospace';k.fillStyle='#ffc790';k.fillText('EQUIPAMENTO / '+(weapon?'02':'01'),16,32);k.font='bold 39px monospace';k.fillText(weapon?'PULSO DUPLO':'PULSO SIMPLES',16,91);k.fillStyle='#a8decb';k.font='24px monospace';k.fillText('CASCO '+hp+'%   '+Math.floor(elapsed)+'/45 s',16,151);equip.tex.needsUpdate=true}
function update(dt,ax,ay){elapsed=Math.min(45,elapsed+dt);cool-=dt;inv-=dt;let dx=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+ax,dy=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-ay;
x=T.MathUtils.clamp(x+dx*dt*10,-10,10);y=T.MathUtils.clamp(y+dy*dt*8,-2.8,6);ship.rotation.z=T.MathUtils.damp(ship.rotation.z,-dx*.34,7,dt);ship.rotation.x=T.MathUtils.damp(ship.rotation.x,dy*.13,7,dt);
if(keys.has('Space')||xrTrigger)fire();if(elapsed>=next){let first=wave===0;let kind=wave%6===0?'core':wave%3===1?'drone':'rock';spawn(kind,first?0:T.MathUtils.clamp(x+(rand()-.5)*10,-10,10),first?0:T.MathUtils.clamp(y+(rand()-.5)*5,-2.7,6),-52);wave++;next+=wave===1?2.4:1.22}
for(let i=shots.length-1;i>=0;i--){let s=shots[i];s.position.z-=dt*54;let j=entities.findIndex(e=>e.kind!=='core'&&Math.abs(e.o.position.z-s.position.z)<2&&Math.hypot(e.o.position.x-s.position.x,e.o.position.y-s.position.y)<1.45);if(j>=0){score+=entities[j].kind==='drone'?150:75;remove(entities[j].o);entities.splice(j,1)}if(j>=0||s.position.z< -85){remove(s);shots.splice(i,1)}}
for(let i=entities.length-1;i>=0;i--){let {o,kind,base,phase}=entities[i];o.position.z+=dt*(13+elapsed*.07);o.rotation.z+=dt*(kind==='core'?.85:.31);if(kind==='drone')o.position.x=base+Math.sin(elapsed*1.7+phase)*1.4;let hit=Math.abs(o.position.z)<1.55&&Math.hypot(o.position.x-x,o.position.y-y)<(kind==='core'?1.9:1.6);if(hit){if(kind==='core'){score+=250;weapon=1;hp=Math.min(100,hp+15);msg('NÚCLEO +250  /  PULSO DUPLO')}else if(inv<=0){hp=Math.max(0,hp-25);inv=1.2;flash=.32;msg('IMPACTO  /  CASCO '+hp+'%')}}if(hit||o.position.z>5){if(!hit&&kind!=='core')score+=10;remove(o);entities.splice(i,1)}}
for(let m of mesas){m.position.z+=dt*8;if(m.position.z>23)m.position.z-=137}salt.position.z=(salt.position.z+dt*7)%12;
if(!hp||elapsed>=45){mode=hp?'win':'lose';if(hp)score+=hp*5;ui()}if(!xrMode)hud()}
const beacon=new T.Group();world.add(beacon);for(let j=0;j<7;j++){let s=j%2?1:-1,p=new T.Group();beacon.add(p);p.position.set(s*(12+j*.45),-5,2-j*11);cyl(p,strata[1],0,.55,0,1,1.4,1.1,6);cyl(p,trim,0,2.1,0,.24,.6,3.2,5);box(p,dark,0,4,0,.75,1.3,.6);for(let h=0;h<3;h++)box(p,amber,0,3.65+h*.29,0,.81,.09,.65)}
const xrCanvas=document.createElement('canvas');xrCanvas.width=1024;xrCanvas.height=160;const xrTex=new T.CanvasTexture(xrCanvas);xrTex.colorSpace=T.SRGBColorSpace;const visor=mesh(new T.PlaneGeometry(1.55,.242),new T.MeshBasicMaterial({map:xrTex,transparent:true,depthTest:false}),rig,0,.58,-2.5);visor.renderOrder=20;visor.visible=false;
function xrHud(){const g=xrCanvas.getContext('2d');g.clearRect(0,0,1024,160);g.fillStyle='rgba(26,26,40,.9)';g.fillRect(0,0,1024,160);g.textAlign='center';g.fillStyle='#ffc89b';g.font='bold 35px monospace';g.fillText('NÁCAR   '+Math.floor(elapsed)+' / 45 s    '+score+' PTS    CASCO '+hp+'%',512,65);g.font='29px monospace';g.fillStyle='#ccf2e3';g.fillText(mode==='play'?($('#notice').textContent||'Gatilho: tiro   A/X: câmera   B/Y: pausa'):({pause:elapsed===0?'Gatilho para partir · A/X para mudar a vista':'PAUSA · Gatilho para retomar',win:'TRAVESSIA CONCLUÍDA · Gatilho para reiniciar',lose:'SINAL PERDIDO · Gatilho para reiniciar',intro:'Gatilho para iniciar'})[mode],512,121);xrTex.needsUpdate=true}

function enquadrar(){
  const ar=previa||xrMode==='ar',maquete=ar&&!cam;
  world.visible=!ar;
  if(sala)sala.visible=previa;
  scene.fog=ar?null:nevoa;
  base.visible=maquete;
  aro.position.x=x;
  voo.scale.setScalar(maquete?ESCALA:1);
  if(maquete)voo.position.set(0,-.23,-1.35);
  else if(ar)voo.position.set(-x,-y-.54,.3);
  else voo.position.set(0,0,0);
  // Separam-se as coordenadas do jogo e a pose física do visor.
  const intro=mode==='intro',inside=cam&&!intro;
  cabin.visible=inside;ship.visible=!inside;visor.visible=!!xrMode;
  sight.visible=mode==='play';sight.position.set(x,y,-21);
  if(intro){
    const a=camera.aspect;
    rig.position.set(0,2.35,9.6);rig.rotation.set(-.12,0,0);
    ship.position.set(Math.min(4,a*2.1),.6+.13*Math.sin(clock*.8),-.75);
    ship.rotation.set(.095,1.04+.10*Math.sin(clock*.24),-.17);
    ship.scale.setScalar(a<1?.69:1.13);
  }else{
    ship.position.set(x,y,0);ship.scale.setScalar(1);ship.rotation.y=0;
    if(ar){
      rig.position.set(0,0,0);rig.rotation.set(0,0,0);
    }else{
      rig.position.set(x,inside?y+.54:y+2.4,inside?-.3:7.6);
      rig.rotation.set(inside||xrMode?0:-.14,0,0);
      if(flash>0&&!xrMode)rig.position.x+=Math.sin(clock*90)*flash*.35;
    }
  }
  // No monitor o enquadramento inclui as telas inteiras. Em XR a projeção é do visor.
  if(!xrMode){
    const a=camera.aspect;
    const z=inside?Math.max(.19,1.52/Math.max(.32,a)-.75):0;
    camera.position.set(0,0,z);
    camera.rotation.set(inside?-.105:maquete?-.12:0,0,0);
    const fov=maquete?T.MathUtils.clamp(2*Math.atan(.72/a)*180/Math.PI,59,118):59;
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  }
  if(clock-lastScreen>.1){
    if(inside)panels();
    if(xrMode)xrHud();
    lastScreen=clock;
  }
}

function apresentarPrevia(ativa){
  if(sessao||abrindo)return;
  if(ativa&&!sala){sala=criarSala();scene.add(sala)}
  previa=ativa;
  document.body.classList.toggle('preview',ativa);
  $('#vistas').hidden=!ativa;
  if(ativa){
    if(mode!=='play'&&mode!=='pause') start();
    alternar($('#inicial').value==='interna');
  }else{
    alternar(false);
    if(mode==='play')pause();
  }
  enquadrar();
}
$('#preview').onclick=()=>apresentarPrevia(true);
$('#externa').onclick=()=>alternar(false);
$('#interna').onclick=()=>alternar(true);
$('#sair').onclick=()=>apresentarPrevia(false);

function zerarControles(){
  keys.clear();lastButtons=[];xrTrigger=false;
  for(const c of controllers)c.userData.firing=false;
}
for(let i=0;i<2;i++){
  const c=r.xr.getController(i);
  rig.add(c);controllers.push(c);
  c.addEventListener('selectstart',()=>{
    if(!sessao||sessao.visibilityState!=='visible')return;
    if(['intro','win','lose'].includes(mode))start();
    if(mode==='pause')pause();
    c.userData.firing=true;
  });
  for(const tipo of ['selectend','disconnected'])c.addEventListener(tipo,()=>c.userData.firing=false);
}
function gamepad(){
  let ax=0,ay=0,gatilho=false;
  if(!xrMode||sessao?.visibilityState!=='visible')return [ax,ay];
  const vistos=[];
  for(const src of sessao?.inputSources||[]){
    const p=src.gamepad;if(!p)continue;
    const a=p.axes.slice(-2);
    if(Math.abs(a[0])>.15)ax=a[0];
    if(Math.abs(a[1])>.15)ay=a[1];
    const anterior=lastButtons.find(item=>item.src===src)?.botoes||[];
    const botoes=Array.from(p.buttons,b=>b.pressed);
    vistos.push({src,botoes});
    if(botoes[0]&&!anterior[0]&&mode!=='play')start();
    gatilho||=botoes[0];
    if(botoes[4]&&!anterior[4])alternar(!cam);
    if((botoes[5]&&!anterior[5])||(botoes[3]&&!anterior[3]))pause();
  }
  lastButtons=vistos;
  xrTrigger=mode==='play'&&(gatilho||controllers.some(c=>c.userData.firing));
  return [ax,ay];
}
function restaurarTela(s){
  if(s!==sessao)return;
  sessao=null;xrMode='';zerarControles();r.setClearAlpha(1);
  if(mode==='play')pause();
  resize();enquadrar();
}
export async function abrirXR(kind,interna=false){
  if(abrindo||sessao||previa||!['ar','vr'].includes(kind))return false;
  abrindo=true;
  let s;
  try{
    s=await navigator.xr.requestSession('immersive-'+kind,{requiredFeatures:['local']});
    sessao=s;
    r.xr.setReferenceSpaceType('local');
    await r.xr.setSession(s);
    s.addEventListener('end',()=>restaurarTela(s),{once:true});
    s.addEventListener('visibilitychange',()=>{
      if(sessao===s&&s.visibilityState!=='visible'){
        zerarControles();if(mode==='play')pause();
      }
    });
    xrMode=kind;
    r.setClearAlpha(kind==='ar'?0:1);
    zerarControles();
    if(mode!=='play'&&mode!=='pause')start(interna);
    if(quest2 && mode==='play')pause();
    if(!quest2 && mode==='pause')pause();
    perfil?.iniciar(s,kind);
    alternar(interna);enquadrar();return true;
  }catch{
    if(s){try{await s.end()}catch{}restaurarTela(s)}
    msg('VISOR INDISPONÍVEL · TENTE A PRÉVIA AR');
    $('#suporte').textContent='O visor não abriu a sessão. Confira as permissões ou use a prévia.';
    return false;
  }finally{abrindo=false}
}
async function prepararXR(){
  const suporte=$('#suporte');
  if(window.top!==window.self){suporte.textContent='Use Abrir voo A para entrar em VR ou AR no visor.';return;}
  for(const kind of ['ar','vr']){
    const btn=$('#'+kind);
    try{
      if(!await navigator.xr?.isSessionSupported('immersive-'+kind))continue;
      btn.hidden=false;
      btn.onclick=()=>abrirXR(kind,kind==='ar'&&$('#inicial').value==='interna');
    }catch{btn.hidden=true}
  }
  suporte.textContent=$('#ar').hidden?
    'Prévia AR com sala simulada. O visor compatível libera a opção de entrar em AR.':
    'No visor, use A ou X para mudar de vista. A prévia usa uma sala simulada.';
}
function resize(){
  if(r.xr.isPresenting)return;
  r.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
onresize=resize;resize();ui();
const perfil=prepararVisor('a',r,abrirXR);
if(!perfil)prepararXR();
let prev=0;
r.setAnimationLoop(ms=>{
  const dt=Math.max(0,Math.min(.05,(ms-prev)/1000));prev=ms;clock+=dt;
  perfil?.quadro(ms,mode==='play');
  const axes=gamepad();
  if(mode==='play')update(dt,...axes);
  if(toast>0&&(toast-=dt)<=0)$('#notice').textContent='';
  flash=Math.max(0,flash-dt);
  enquadrar();r.render(scene,camera);
});
