/* v540: «AVISOS DESTACADOS» PASA SOLO Y «TIENDAS VERIFICADAS» SE DESLIZA SIN PARAR (pedido por la dueña).
   - Avisos destacados (v518, .v518s): cada 4,5 s pasa a la siguiente tarjeta con desplazamiento suave; al llegar a la última vuelve a la
     primera. Si la persona toca o desliza la fila, se detiene y sigue 6 s después.
   - Tiendas verificadas (v502, .v502s): se desliza a velocidad constante (35 px por segundo). Para que no se acabe, se pone una copia de
     las tiendas al final (copias ocultas para lectores de pantalla y sin foco) y al llegar a la mitad vuelve al principio sin que se note.
     Al tocarla se detiene y sigue 3 s después; con el mouse encima se detiene. Solo se mueve si hay más tiendas de las que caben.
   - Las dos se quedan quietas si no se ven en la pantalla, si la página está en segundo plano o con «reducir movimiento».
   No cambia v502 ni v518. Para quitarlo: borrar este archivo de src/orden.json. */
(function(){
var RM=false;try{RM=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}if(RM)return;
function enVista(el){var r=el.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.width>0}
var quieto=new WeakMap();/* hasta cuándo se queda quieta cada fila después de tocarla */
function tocar(el,ms){quieto.set(el,Date.now()+ms)}
function pausada(el){return (quieto.get(el)||0)>Date.now()||el.matches(':hover')}
['pointerdown','touchstart','wheel'].forEach(function(ev){document.addEventListener(ev,function(e){var s=e.target.closest&&e.target.closest('.v518s,.v502s');if(s)tocar(s,s.classList.contains('v518s')?6000:3000)},{passive:true,capture:true})});
/* 1) avisos destacados: una tarjeta cada 4,5 s */
setInterval(function(){if(document.hidden)return;var s=document.querySelector('.v518s');if(!s||pausada(s)||!enVista(s))return;
 var c=s.querySelector('.qmc');if(!c)return;var paso=c.offsetWidth+12,fin=s.scrollWidth-s.clientWidth;if(fin<4)return;
 s.scrollTo({left:s.scrollLeft+paso>fin+4?0:s.scrollLeft+paso,behavior:'smooth'})},4500);
/* 2) tiendas verificadas: cinta continua */
var VEL=35,ult=0,pos=new WeakMap();
function preparar(s){if(s.getAttribute('data-v540'))return true;var orig=[].filter.call(s.children,function(x){return !x.hasAttribute('data-v540c')});
 s.setAttribute('data-v540','1');if(!orig.length)return false;
 var ancho=orig[orig.length-1].getBoundingClientRect().right-orig[0].getBoundingClientRect().left;if(ancho<=s.clientWidth+4){s.setAttribute('data-v540','corta');return false}
 orig.forEach(function(x){var k=x.cloneNode(true);k.setAttribute('data-v540c','1');k.setAttribute('aria-hidden','true');k.tabIndex=-1;s.appendChild(k)});
 s.style.scrollSnapType='none';return true}
function paso(t){requestAnimationFrame(paso);var dt=ult?Math.min(64,t-ult):0;ult=t;if(document.hidden)return;
 var s=document.querySelector('.v502s');if(!s||!enVista(s))return;if(!preparar(s)||s.getAttribute('data-v540')==='corta')return;
 var k=s.querySelector('[data-v540c]');if(!k)return;var mitad=k.offsetLeft-s.firstElementChild.offsetLeft;if(mitad<=0)return;
 if(pausada(s)){pos.set(s,s.scrollLeft);return}
 var p=pos.has(s)?pos.get(s):s.scrollLeft;p+=VEL*dt/1000;if(p>=mitad)p-=mitad;pos.set(s,p);s.scrollLeft=p}
requestAnimationFrame(paso);
})();
