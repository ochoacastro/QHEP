/* v523: «IR ARRIBA» E «IR ABAJO». Pedido por la dueña (1 de diciembre de 2026).
   Dos botones redondos a la derecha, uno encima del otro, en las páginas largas (más de una pantalla y media):
   - «Ir arriba» sale cuando ya se bajó un poco (más de 300 px); «Ir abajo» sale mientras falte más de 300 px para el final.
   - En el celular van encima del botón de WhatsApp y del carrito (que están abajo a la derecha); en el computador, encima del WhatsApp.
   - No salen con una ventana abierta. Aparecen y se van con un fundido corto; con «reducir movimiento» el salto es directo.
   Para quitarlo: borrar este archivo y v523-ir-arriba-abajo.css de src/orden.json. */
(function(){
var I=function(p){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'};
var w=null,up=null,dn=null,pend=0;
function quieto(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}}
function crear(){if(w||!document.body)return;w=document.createElement('div');w.className='v523';
 w.innerHTML='<button type="button" class="v523b" data-v523="up" aria-label="Ir arriba" title="Ir arriba">'+I('<path d="m18 15-6-6-6 6"/><path d="M6 5h12"/>')+'</button>'+
  '<button type="button" class="v523b" data-v523="dn" aria-label="Ir abajo" title="Ir abajo">'+I('<path d="m6 9 6 6 6-6"/><path d="M6 19h12"/>')+'</button>';
 document.body.appendChild(w);up=w.firstChild;dn=w.lastChild;
 w.addEventListener('click',function(e){var b=e.target.closest('[data-v523]');if(!b)return;var h=document.documentElement.scrollHeight;
  scrollTo({top:b.dataset.v523==='up'?0:h,behavior:quieto()?'auto':'smooth'})})}
function poner(){pend=0;crear();if(!w)return;var h=document.documentElement.scrollHeight,vh=innerHeight,y=scrollY||0,larga=h>vh*1.5,ov=!!document.getElementById('ov');
 up.classList.toggle('on',larga&&!ov&&y>300);dn.classList.toggle('on',larga&&!ov&&y+vh<h-300);
 up.tabIndex=up.classList.contains('on')?0:-1;dn.tabIndex=dn.classList.contains('on')?0:-1}
function luego(){if(!pend)pend=requestAnimationFrame(poner)}
addEventListener('scroll',luego,{passive:true});addEventListener('resize',luego);
new MutationObserver(luego).observe(document.documentElement,{childList:true,subtree:true});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',luego);else luego();
})();
