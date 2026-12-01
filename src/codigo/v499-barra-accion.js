/* v499: BARRA DE ACCIÓN FIJA ABAJO en el anuncio y en el producto (celular). Idea tomada de una app de avisos que mandó la dueña:
   una acción principal siempre a la vista. Va encima de la barra de navegación de abajo (#bnav).
   - Anuncio (arriendo, venta, vehículo): la barra «Llamar · WhatsApp» que ya tenía el anuncio (.stbar, de antes) quedaba detrás
     de la barra de navegación y no se veía; ahora queda fija y visible.
   - Producto: precio, «Agregar al carrito» (o «Consultar por WhatsApp» si no tiene precio, o «Agotado») y el corazón de guardar.
     Los botones usan las mismas acciones de la página (addP, ask, fav): no cambia cómo se agrega ni cómo se guarda.
   En computador no sale (la caja de compra ya va fija a la derecha, v430). Para quitarlo: borrar este archivo y su CSS. */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
function cel(){return matchMedia('(max-width:900px)').matches}
function txt(el){return el?String(el.textContent||'').replace(/\s+/g,' ').trim():''}
function barraProducto(){var app=document.getElementById('app'),b=document.getElementById('v499b');
 var add=app&&app.querySelector('.pvbtn[data-act="addP"]'),ask=app&&app.querySelector('.pvbtn[data-act="ask"]');
 if(typeof view==='undefined'||view!=='prod'||(!add&&!ask)){if(b)b.remove();return false}
 var s=null,p=null;try{s=S.stores.find(function(x){return x.id===cur});p=s&&s.products.find(function(x){return x.id===curP})}catch(e){}
 var pr=txt(app.querySelector('.pvpr b')),fav=false;try{fav=isFav('prod',s.id+'__'+p.id)}catch(e){}
 var btn=add?'<button type="button" class="btn pink" data-act="addP"'+(add.disabled?' disabled':'')+'>'+(add.disabled?'Agotado':'Agregar al carrito')+'</button>':'<button type="button" class="btn pink" data-act="ask" data-id="'+E(ask.getAttribute('data-id'))+'">Consultar por WhatsApp</button>';
 var h='<div class="v499p"><b>'+E(pr||'Consultar precio')+'</b><small>'+E(p?p.name:'')+'</small></div>'+btn+
  (s&&p?'<button type="button" class="v499f" data-act="fav" data-k="prod" data-id="'+E(s.id+'__'+p.id)+'" aria-pressed="'+fav+'" aria-label="'+(fav?'Quitar de favoritos':'Guardar en favoritos')+'">'+(fav?'♥':'♡')+'</button>':'');
 if(!b){b=document.createElement('div');b.id='v499b';b.setAttribute('role','region');b.setAttribute('aria-label','Comprar');document.body.appendChild(b)}
 if(b.getAttribute('data-h')!==h){b.innerHTML=h;b.setAttribute('data-h',h)}return true}
function mide(){var n=document.getElementById('bnav'),r=document.documentElement;r.style.setProperty('--v499n',(n&&getComputedStyle(n).display!=='none'?Math.round(n.getBoundingClientRect().height):0)+'px');/* #bnav es fijo: offsetParent siempre es null */
 var b=document.getElementById('v499b')||document.querySelector('.adview .stbar');if(b)r.style.setProperty('--v499h',b.offsetHeight+'px')}
function revisa(){var on=false;try{if(cel()){on=barraProducto();if(!on&&typeof view!=='undefined'&&view==='ad'&&document.querySelector('#app .adview .stbar'))on=true}else{var b=document.getElementById('v499b');if(b)b.remove()}}catch(e){}
 document.body.classList.toggle('v499on',on);if(on)mide()}
var pend=0;function luego(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;revisa()})}
function arrancar(){new MutationObserver(function(l){for(var i=0;i<l.length;i++){var t=l[i].target;if(t&&t.id==='v499b'||(t&&t.closest&&t.closest('#v499b')))continue;luego();return}}).observe(document.body,{childList:true,subtree:true,characterData:true});addEventListener('resize',luego);luego()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar);else arrancar();
})();
