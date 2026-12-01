/* v502: «VIGENTE HASTA» EN LOS ANUNCIOS Y FILA DE TIENDAS VERIFICADAS EN EL INICIO. Ideas tomadas de una app de avisos que mandó
   la dueña (sin copiar su marca).
   - En el anuncio abierto (arriendo, venta, vehículo), debajo de «Publicado el …», cualquier visitante ve «Vigente hasta el 30 de
     enero de 2027» (60 días desde que se publicó o se renovó, AD_DAYS). El dueño sigue viendo su aviso de días que le quedan.
     En la tarjeta de la lista, si le quedan 7 días o menos: «Vence en 3 días».
   - En el inicio, después del carrusel: «Tiendas verificadas», una fila que se desliza con el logo y el nombre de cada tienda
     verificada por el administrador (hasta 16). Solo sale si hay alguna. Envuelve hubCar (v306, ya envuelto por v493).
   Para quitarlo: borrar este archivo y su CSS de src/orden.json. */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var CAL='<svg class="v502ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
function fin(a){try{return (a.renewed||a.ts)+AD_MS}catch(e){return 0}}
function fecha(t){return new Date(t).toLocaleDateString('es-CO',{day:'numeric',month:'long',year:'numeric'})}
/* anuncio abierto */
function vigencia(){if(typeof view==='undefined'||view!=='ad')return;var art=document.querySelector('#app .adview');if(!art||art.querySelector('.v502v'))return;
 var a=null;try{a=S.ads.find(function(x){return x.id===curAd})}catch(e){}if(!a||a.closed||!(a.renewed||a.ts))return;
 var mine=false;try{mine=S.myAds.includes(a.id)}catch(e){}if(mine)return;/* el dueño ya ve sus días (expLine) */
 var t=fin(a);if(!(t>Date.now()))return;
 var m=[].filter.call(art.querySelectorAll('.muted'),function(x){return /Publicado el/.test(x.textContent)})[0];if(!m)return;
 m.insertAdjacentHTML('afterend','<p class="v502v">'+CAL+'<span>Vigente hasta el '+E(fecha(t))+'</span></p>')}
/* tarjetas de la lista: aviso cuando le quedan 7 días o menos */
function porVencer(){[].forEach.call(document.querySelectorAll('#app .adcard[data-act="openAd"]:not([data-v502])'),function(c){c.setAttribute('data-v502','1');
 var a=null;try{a=S.ads.find(function(x){return x.id===c.getAttribute('data-id')})}catch(e){}if(!a||a.closed)return;
 var d=0;try{d=daysLeft(a)}catch(e){return}if(d<1||d>7)return;var b=c.querySelector('.body .price');if(!b)return;
 b.insertAdjacentHTML('afterend','<span class="v502pv">'+(d===1?'Vence mañana':'Vence en '+d+' días')+'</span>')})}
/* tiendas verificadas en el inicio */
function fila(){var l=[];try{l=S.stores.filter(function(s){return s.verified&&vis(s)})}catch(e){}if(!l.length)return '';
 l=l.slice().sort(function(a,b){return (b.logo?1:0)-(a.logo?1:0)||String(a.name).localeCompare(String(b.name),'es')}).slice(0,16);
 return '<section class="v502t" aria-label="Tiendas verificadas"><h2 class="v502h">Tiendas verificadas</h2><div class="v502s">'+l.map(function(s){var av='';try{av=avatar(s,1)}catch(e){av=E(String(s.name).charAt(0))}
  return '<button type="button" class="v502c" data-v502s="'+E(s.id)+'" aria-label="Ver la tienda '+E(s.name)+'"><span class="v502l">'+av+'</span><span class="v502n">'+E(s.name)+'</span></button>'}).join('')+'</div></section>'}
var h0=window.hubCar;
if(typeof h0==='function')window.hubCar=function(){var h=h0.apply(this,arguments);try{if(typeof MODE!=='undefined'&&MODE==='admin')return h;return h+fila()}catch(e){return h}};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-v502s]');if(!b)return;e.preventDefault();
 try{view='store';cur=b.getAttribute('data-v502s');render();scrollTo(0,0)}catch(x){}});
var pend=0;function luego(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;try{vigencia();porVencer()}catch(e){}})}
function arrancar(){var a=document.getElementById('app');if(!a)return;new MutationObserver(luego).observe(a,{childList:true,subtree:true});luego()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar);else arrancar();
})();
