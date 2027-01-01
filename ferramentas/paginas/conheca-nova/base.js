const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
const reais=(v,c=0)=>'R$\u00a0'+Number(v).toLocaleString('pt-BR',{minimumFractionDigits:c,maximumFractionDigits:c});
const lim=(v,a,b)=>Math.min(b,Math.max(a,v));
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const d=$(a.getAttribute('href'));if(d){e.preventDefault();d.scrollIntoView({behavior:calmo?'auto':'smooth'})}});
{const o=new IntersectionObserver(l=>l.forEach(x=>{if(x.isIntersecting){x.target.classList.add('on');o.unobserve(x.target)}}),{rootMargin:'0px 0px -8% 0px'});$$('.sobe').forEach(x=>o.observe(x))}
/* sequência de quadros reais do app desenhada num canvas */
class Seq{
  constructor(cv,lista){this.cv=cv;this.x=cv.getContext('2d');this.l=lista;this.im=[];this.i=-1;this.alvo=0}
  carrega(){if(this.ok)return this.ok;return this.ok=Promise.all(this.l.map((s,i)=>new Promise(r=>{const m=new Image();m.onload=()=>{this.im[i]=m;if(i===this.alvo){this.i=-1;this.vai(i)}r()};m.onerror=r;m.src=s})))}
  vai(i){i=lim(Math.round(i),0,this.l.length-1);this.alvo=i;const m=this.im[i];if(!m||i===this.i)return;if(this.cv.width!==m.naturalWidth){this.cv.width=m.naturalWidth;this.cv.height=m.naturalHeight}this.x.drawImage(m,0,0,this.cv.width,this.cv.height);this.i=i}
  toca(de,ate,ms){return this.carrega().then(()=>new Promise(r=>{const t0=performance.now(),p=t=>{const k=lim((t-t0)/ms,0,1);this.vai(de+(ate-de)*k);k<1?requestAnimationFrame(p):r()};requestAnimationFrame(p)}))}
}
const quadros=(n,q)=>Array.from({length:q},(_,i)=>`img/${n}-${String(i).padStart(2,'0')}.webp`);
const perto=(el,f,m='900px')=>{const o=new IntersectionObserver(l=>{if(l.some(x=>x.isIntersecting)){o.disconnect();f()}},{rootMargin:m});o.observe(el)};
/* escreve um texto letra a letra; o leitor de tela recebe o texto inteiro */
let escr=0;function escreve(el,t,v=14){const n=++escr;el.setAttribute('aria-label',t);if(calmo){el.textContent=t;return}let i=0;const p=()=>{if(n!==escr)return;i+=2;el.textContent=t.slice(0,i);if(i<t.length)setTimeout(p,v)};p()}
async function copia(t,b,ok='Copiado'){const a=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent=ok}catch{b.textContent='Selecione o texto e copie'}setTimeout(()=>b.textContent=a,2200)}
