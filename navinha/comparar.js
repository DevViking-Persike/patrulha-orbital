import { textoMedicao, usarQuest2 } from './quest.js';
const resultado={a:'Codex',b:'Claude Code'};

const $=id=>document.getElementById(id);
let modo='a';
const nomes=['a','b'];
function enquadrar(area){
 const f=area.firstElementChild;
 if(!f||!area.clientWidth||!area.clientHeight)return;
 const escala=Math.min(1,area.clientHeight/720);
 f.style.width=Math.ceil(area.clientWidth/escala)+'px';
 f.style.height=Math.ceil(area.clientHeight/escala)+'px';
 f.style.transform='scale('+escala+')';
}
const dimensoes=new ResizeObserver(lista=>lista.forEach(e=>enquadrar(e.target)));
for(const k of nomes)dimensoes.observe($('area'+k));
function render(m){
 modo=m; $('vista').classList.toggle('dupla',m==='dupla');
 for(const btn of document.querySelectorAll('[data-v]'))btn.setAttribute('aria-pressed',String(btn.dataset.v===m));
 for(const k of nomes){
   const area=$('area'+k);
   area.replaceChildren();$('f'+k).hidden=(m!=='dupla'&&m!==k);
   if(!$('f'+k).hidden){
     const f=document.createElement('iframe');f.title='Voo '+k.toUpperCase();f.id=k;
     f.src='./'+k+'/';
     f.onload=()=>{if(modo===k)f.focus({preventScroll:true})};
     area.append(f);enquadrar(area);
   }
 }
 $('nota').textContent=m==='dupla'?'Clique no voo que quer pilotar. Use Esc para pausá-lo antes de trocar de lado.':'Clique no jogo para controlar. Trocar de visualização reinicia a partida.';
}
for(const btn of document.querySelectorAll('[data-v]'))btn.onclick=()=>render(btn.dataset.v);
$('retomar').onclick=()=>render(modo);
$('ampliar').onclick=async()=>{try{await $('vista').requestFullscreen()}catch{$('nota').textContent='Use a tela cheia do navegador.'}};
let escolha='';
const botoesVoto=document.querySelectorAll('[data-preferencia]');
for(const btn of botoesVoto)btn.onclick=()=>{
 escolha=escolha===btn.dataset.preferencia?'':btn.dataset.preferencia;
 for(const b of botoesVoto)b.setAttribute('aria-pressed',String(b.dataset.preferencia===escolha));
};
$('openresult').onclick=()=>{
 const abrir=$('resumo').hidden;$('resumo').hidden=!abrir;$('openresult').setAttribute('aria-expanded',String(abrir));
 $('openresult').textContent=abrir?'Ocultar autoria':'Revelar autoria ↓';
 for(const k of nomes){$('l'+k).textContent='Voo '+k.toUpperCase()+(abrir?' · '+resultado[k]:'')}
 $('voto').hidden=abrir;$('minha').hidden=!escolha;
 $('minha').textContent=escolha==='ambos'?'Na sua avaliação, os dois empataram.':escolha?'Sua escolha foi o voo '+escolha.toUpperCase()+' · '+resultado[escolha]+'.':'';
 if(abrir)$('resumo').scrollIntoView({behavior:'smooth'});
};

if (usarQuest2(location.search, navigator.userAgent)) {
  document.body.classList.add('no-quest');
  $('quest').hidden = false;
  function atualizarMedidas() {
    for (const voo of nomes) {
      let dados;
      try { dados = JSON.parse(sessionStorage.getItem('dois-voos-' + voo)); } catch {}
      $('medida-' + voo).textContent = dados
        ? textoMedicao(dados) : 'As medições aparecem ao sair de AR ou VR.';
    }
  }
  atualizarMedidas();
  window.addEventListener('pageshow', atualizarMedidas);
} else {
  render(innerWidth>940?'dupla':'a');
}
