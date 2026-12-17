import * as T from 'three';

// Só a prévia usa esta sala ilustrada. O visor recebe fundo transparente.
export function criarSala(){
  const sala=new T.Group();
  const cores=new Map();
  function tinta(cor){
    if(!cores.has(cor)) cores.set(cor,new T.MeshBasicMaterial({color:cor}));
    return cores.get(cor);
  }
  const cubo=new T.BoxGeometry(1,1,1);
  function bloco(c,x,y,z,w,h,d){
    const o=new T.Mesh(cubo,tinta(c));o.scale.set(w,h,d);o.position.set(x,y,z);sala.add(o);return o;
  }
  const luz='#f2d1a1',parede='#9d8279',friso='#382f39',turquesa='#72b4b3';
  bloco('#64525a',0,-1.45,-4,20,.1,17);
  bloco(parede,0,1,-8.9,18,7,.1);
  bloco('#554657',0,3.6,-4,16,.1,10);
  for(const s of [-1,1]){
    bloco('#77606a',s*5.1,.8,-4,.1,6,11);
    for(let i=0;i<8;i++)bloco('#937873',s*5.02,.98,-1-i,.08,4.9,.04);
  }
  for(let i=0;i<18;i++)bloco('#524755',(i-9)*.65,-1.395,-4,.012,.008,12);
  for(let i=0;i<9;i++)bloco('#524755',0,-1.395,-i,16,.008,.012);
  // Galeria costeira com janelas, sol e recortes de morros.
  bloco(friso,0,1,-8.76,9.6,3.95,.18);
  const tela=document.createElement('canvas');tela.width=1280;tela.height=512;
  const g=tela.getContext('2d'),ceu=g.createLinearGradient(0,0,0,512);
  ceu.addColorStop(0,'#607597');ceu.addColorStop(.5,'#edb39a');ceu.addColorStop(1,'#ffdeb2');
  g.fillStyle=ceu;g.fillRect(0,0,1280,512);
  g.fillStyle='#fff1c9';g.beginPath();g.arc(925,202,62,0,Math.PI*2);g.fill();
  for(let j=0;j<3;j++){
    g.fillStyle=['#936b75','#725a6a','#494857'][j];g.beginPath();g.moveTo(0,512);
    for(let i=0;i<35;i++)g.lineTo(i*40,300+j*51+Math.cos(i*.71+j*2)*39+Math.sin(i*.33)*27);
    g.lineTo(1280,512);g.fill();
  }
  const mural=new T.CanvasTexture(tela);mural.colorSpace=T.SRGBColorSpace;
  const janela=new T.Mesh(new T.PlaneGeometry(9.35,3.7),new T.MeshBasicMaterial({map:mural}));
  janela.position.set(0,1,-8.63);sala.add(janela);
  for(let j=-3;j<=3;j++) bloco(friso,1.68*j+.82,1,-8.55,.075,3.86,.11);
  for(const x of [-3.4,3.4]){
    bloco(friso,x,-.75,-6.9,2.25,1.3,.82);
    bloco('#c0977c',x,-.06,-6.9,2.35,.095,.94);
    for(let i=0;i<3;i++)bloco('#79605c',x+(i-1)*.72,-.74,-6.47,.68,1.12,.03);
    for(let j=0;j<5;j++)bloco([luz,turquesa,friso][j%3],x+.15*j,.18,-6.72,.12,.42+j*.024,.3);
    bloco(friso,x-.4,2.44,-5,.025,2.35,.025);
    bloco('#60444a',x-.4,1.35,-5,.66,.22,.66);bloco(luz,x-.4,1.22,-5,.59,.04,.59);
  }
  // O tampo fica abaixo da altitude mínima da maquete.
  bloco('#393440',0,-.565,-2.28,2.6,.09,2.6);
  bloco('#66505a',0,-.515,-2.28,2.6,.02,2.6);
  for(const s of [-1,1]) bloco(friso,s*1.09,-1,-1.17,.1,.9,.1);
  sala.traverse(o=>{if(o.isMesh){o.renderOrder=-20;o.material.depthWrite=false;}});
  return sala;
}

// Referência de escala translúcida. Não há detecção do piso ou de objetos do cômodo.
export function criarBase(){
  const base=new T.Group();
  const segmento=(a,b,c,opacidade)=>{
    const geo=new T.BufferGeometry().setFromPoints([new T.Vector3(...a),new T.Vector3(...b)]);
    base.add(new T.Line(geo,new T.LineBasicMaterial({color:c,transparent:true,opacity:opacidade,depthWrite:false})));
  };
  for(let i=-6;i<=6;i++)segmento([i*2,-4,3],[i*2,-4,-32],0xa6e9dc,Math.abs(i)===6?.95:.25);
  for(let i=0;i<13;i++)segmento([-12,-4,3-i*3],[12,-4,3-i*3],0xffdcab,i%4?.24:.8);
  const aro=new T.Mesh(new T.RingGeometry(1.95,2.04,48),new T.MeshBasicMaterial({color:0xa4f5df,side:T.DoubleSide}));
  aro.rotation.x=-Math.PI/2;aro.position.y=-3.98;base.add(aro);
  return {base,aro};
}
