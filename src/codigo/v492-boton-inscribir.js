/* v492: BOTÓN «INSCRIBE TU NEGOCIO» abajo de la página principal, encima de «Escríbenos» (v370). Lleva a la página de
   inscripción (inscribir.html, mipradera.com.co/inscribir). Solo se ve en el inicio (html.qcl, que pone v370).
   Además, ?legal=terms (o priv) abre los Términos de uso (o la Política): lo usa el enlace de la página de inscripción.
   Si algo falla, borra este archivo de src/orden.json. */
(function(){
/* los colores van en variables --qia…--qig (sin palabras como ink, bg o line) para que el modo oscuro automático (v219) no los
   cambie; la versión oscura está escrita a mano (html.dark) */
var CSS='.qhins{--qia:#ffa800;--qib:#ff4d79;--qic:#14b88a;--qid:#5433eb;--qie:#1d1d1f;--qif:#ffffff;--qig:#ffffff1f;position:relative;display:flex;align-items:center;gap:16px;width:100%;max-width:680px;margin:8px auto 14px;padding:26px 20px 20px;border-radius:var(--r-m,18px);background:var(--qie);color:var(--qif);text-align:left;text-decoration:none;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,.18)}'+
 /* el toldo de la tienda arriba, con los cuatro colores de Mi Pradera */
 '.qhins::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;background:repeating-linear-gradient(90deg,var(--qia) 0 25%,var(--qib) 0 50%,var(--qic) 0 75%,var(--qid) 0 100%);background-size:96px 8px}'+
 '.qhins .qhins-i{flex:none;display:grid;place-items:center;width:56px;height:56px;border-radius:16px;background:var(--qig)}'+
 '.qhins svg{width:30px;height:30px;fill:none;stroke:var(--qif);stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}'+
 '.qhins .qhins-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}'+
 '.qhins b{font-family:Onest,Outfit,system-ui,sans-serif;font-size:22px;font-weight:650;letter-spacing:-.03em;line-height:1.15;color:var(--qif)}'+
 '.qhins small{font-size:15px;color:var(--qif);opacity:.8;line-height:1.3}'+
 '.qhins .qhins-a{flex:none;width:24px;height:24px}'+
 '.qhins:focus-visible{outline:3px solid #0071e3;outline-offset:3px}'+
 '@media (prefers-reduced-motion:no-preference){.qhins{transition:transform .15s ease}.qhins:active{transform:scale(.985)}}'+
 'html:not(.qcl) .qhins{display:none}'+
 'html.dark .qhins{--qie:#1c1c1e;box-shadow:none;outline:1px solid #2c2c2e}';
var st=document.createElement('style');st.id='v492-boton-inscribir-css';st.textContent=CSS;(document.head||document.documentElement).appendChild(st);
function pon(){if(document.querySelector('.qhins'))return true;var r=document.querySelector('.qcl-ct')||document.querySelector('.qctw');if(!r||!r.parentNode)return false;
 var a=document.createElement('a');a.className='qhins';a.href='inscribir';
 a.innerHTML='<span class="qhins-i" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 9h18l-1.5-5h-15z"/><path d="M3 9v1.5a2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0V9"/><path d="M5 13v7h14v-7"/><path d="M10 20v-4h4v4"/></svg></span>'+
  '<span class="qhins-t"><b>Inscribe tu negocio</b><small>Llena un formulario y te creamos la tienda en Mi Pradera. Es gratis.</small></span>'+
  '<svg class="qhins-a" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
 r.parentNode.insertBefore(a,r);return true}
var t=0,mo=new MutationObserver(function(){if(t)return;t=1;requestAnimationFrame(function(){t=0;if(pon())mo.disconnect()})});
function go(){if(!pon())mo.observe(document.documentElement,{childList:true,subtree:true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
/* ?legal=terms abre los Términos de uso (legalModal, de la página principal) */
var lg=new URLSearchParams(location.search).get('legal');
if(lg==='terms'||lg==='priv')addEventListener('load',function(){var n=0,iv=setInterval(function(){if(++n>40){clearInterval(iv);return}if(typeof legalModal==='function'){clearInterval(iv);try{legalModal(lg)}catch(e){}}},250)});
})();
