/* v501: MÁS PARA VER AL FINAL DEL PRODUCTO Y DEL ANUNCIO. Idea tomada de una app de avisos que mandó la dueña (sin copiar su marca).
   - Producto: ya tenía su fila (13-af.js); solo cambia su título a «Más de esta tienda y parecidos» (decía «Quienes vieron este
     producto también compraron», pero no sale de lo que la gente vio: son productos de la misma tienda y de la misma categoría).
   - Anuncio (arriendo, venta, vehículo): «Más de este anunciante» (sus otros anuncios) y «Anuncios parecidos» (mismo tipo de
     anuncio; primero los del mismo tipo de inmueble o de vehículo y del mismo barrio). Solo anuncios visibles y sin cerrar.
   Usa la acción de siempre (openAd): no cambia cómo se abre nada. Para quitarlo: borrar este archivo y su CSS. */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var MAX=10;
function fila(t,cards,id){return cards.length?'<section class="v501" data-v501="'+id+'" aria-label="'+E(t)+'"><h3 class="v501h">'+E(t)+'</h3><div class="v501s">'+cards.join('')+'</div></section>':''}
function visible(a){try{return vis(a)&&!a.closed&&!expired(a)}catch(e){return !a.closed}}
function parecidos(){var a=null;try{a=S.ads.find(function(x){return x.id===curAd})}catch(e){}if(!a||typeof adCard!=='function')return '';
 var suyos=S.ads.filter(function(x){return x.id!==a.id&&visible(x)&&a.ownerKey&&x.ownerKey===a.ownerKey}).slice(0,MAX);
 var ya={};suyos.forEach(function(x){ya[x.id]=1});
 var tp=function(x){return (x.f&&(x.f.ptype||x.f.vtype))||''},pts=function(x){return (tp(x)===tp(a)?2:0)+((x.zone||'')===(a.zone||'')&&a.zone?1:0)};
 var otros=S.ads.filter(function(x){return x.id!==a.id&&!ya[x.id]&&x.type===a.type&&visible(x)}).sort(function(x,y){return pts(y)-pts(x)||(y.ts||0)-(x.ts||0)}).slice(0,MAX);
 var c=function(x){return '<div class="v501a">'+adCard(x)+'</div>'};
 return fila('Más de este anunciante',suyos.map(c),'anunciante')+fila(a.type==='veh'?'Vehículos parecidos':'Inmuebles parecidos',otros.map(c),'parecidos')}
function poner(){var app=document.getElementById('app');if(!app||typeof view==='undefined')return;
 var clave=view==='ad'?'a:'+curAd:'',w=app.querySelector(':scope > .v501w');
 if(!clave){if(w)w.remove();return}
 if(w&&w.getAttribute('data-k')===clave)return;
 var h=parecidos();if(w)w.remove();if(!h)return;
 w=document.createElement('div');w.className='v501w';w.setAttribute('data-k',clave);w.innerHTML=h;app.appendChild(w)}
/* al abrir otro producto o anuncio desde la fila, la página sube al principio */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.v501w [data-act]');if(b)setTimeout(function(){try{scrollTo(0,0)}catch(x){}},0)});
var pend=0;function luego(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;try{poner()}catch(e){}})}
function arrancar(){var a=document.getElementById('app');if(!a)return;new MutationObserver(function(l){for(var i=0;i<l.length;i++){var t=l[i].target;if(t.closest&&t.closest('.v501w'))continue;luego();return}}).observe(a,{childList:true,subtree:true});luego()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar);else arrancar();
})();
