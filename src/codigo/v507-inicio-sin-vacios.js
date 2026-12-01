/* v507: INICIO SIN ACCESOS VACÍOS Y CARRUSEL MÁS CORTO. Recomendación aceptada por la dueña (1 de diciembre de 2026):
   - Cuadrícula de secciones del inicio (HUB, 05-mlc.js): un acceso cuya sección no tiene nada publicado no se muestra
     (Tiendas, Comidas, Peluquerías, Servicios, Vehículos, Inmuebles, Clasificados, Empleo, Comunidad, Noticias, Mapa).
     Vuelve solo cuando haya algo. Guías siempre sale (es contenido fijo). Mientras llegan los datos no se esconde nada
     (se espera a hideSplash, como los esqueletos de la v448). En el modo administrador se ven todos.
   - Carrusel del inicio: se quitan «¿Quieres arrendar o vender tu casa?» (bzh) y «¿Vendes tu moto o tu carro?» (bzv), que ya
     cubre «Te lo publicamos». Quedan Inscribe tu negocio, Te lo publicamos y Publica tu anuncio gratis, más los avisos
     personales (plan por vencer, anuncio vencido…). Envuelve hubCar (después de v493, v502 y v504).
   Para quitarlo: borrar este archivo de src/orden.json. */
(function(){
function admin(){try{return typeof MODE!=='undefined'&&MODE==='admin'}catch(e){return false}}
var listo=false;
function marcaListo(){listo=true;luego()}
function engancha(){var h0=window.hideSplash;if(typeof h0!=='function'||h0._v507)return;var w=function(){var r=h0.apply(this,arguments);setTimeout(marcaListo,0);return r};w._v507=1;window.hideSplash=w}
function yaListo(){if(listo)return true;var sp=document.getElementById('splash');if((!sp||sp.classList.contains('off'))&&!document.documentElement.classList.contains('qh-esq-wait')){try{if(S&&(S.stores||[]).length)listo=true}catch(e){}}return listo}
/* cuántas publicaciones visibles tiene cada acceso (data-act + data-v del botón) */
function cuantos(act,v){try{
 var V=function(o){try{return vis(o)}catch(e){return !o.hidden}};
 var tiendas=function(f){return (S.stores||[]).filter(function(s){return V(s)&&f(s)}).length};
 var com=function(f){return (QH.COM||[]).filter(function(a){try{return comActive(a)&&!a.hid&&f(a)}catch(e){return false}}).length};
 var ads=function(t){return (S.ads||[]).filter(function(a){return t.indexOf(a.type)>=0&&V(a)&&!a.closed}).length};
 if(act==='hubStores'){if(v==='@comidas')return tiendas(function(s){return COMIDAS.includes(s.cat)});if(v==='@pelu')return tiendas(function(s){return PELU.includes(s.cat)});
  if(v==='@nocom')return tiendas(function(s){return !COMIDAS.includes(s.cat)&&!PELU.includes(s.cat)});return tiendas(function(){return true})}
 if(act==='serv')return (S.services||[]).filter(V).length;
 if(act==='miniTab'){if(v==='veh')return ads(['veh']);if(v==='arr')return ads(['arr','casa']);if(v==='com')return com(function(){return true});if(v==='news')return (QH.NEWS||[]).length;return 1}
 if(act==='cmxCatGo')return com(function(a){return a.cat===v});
 if(act==='tab'&&v==='map')return tiendas(function(s){try{return hasPin(s)}catch(e){return true}});
 return 1}catch(e){return 1}}
function aplicar(){var g=document.querySelector('#app .hubg');if(!g)return;var adm=admin(),ok=yaListo();
 [].forEach.call(g.querySelectorAll('.hubt'),function(b){var n=adm||!ok?1:cuantos(b.getAttribute('data-act'),b.getAttribute('data-v')),off=!(n>0);if(b.hidden!==off)b.hidden=off})}
var pend=0;function luego(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;engancha();try{aplicar()}catch(e){}})}
new MutationObserver(luego).observe(document.documentElement,{childList:true,subtree:true});
document.head.insertAdjacentHTML('beforeend','<style id="v507-css">.hubg .hubt[hidden]{display:none!important}</style>');
/* carrusel: sin las tarjetas de inmuebles y vehículos */
var c0=window.hubCar;
if(typeof c0==='function')window.hubCar=function(){var h=c0.apply(this,arguments);
 try{var h2=h.replace(/<section class="bzc bz[hv]"[\s\S]*?<\/section>/g,'');if(h2===h)return h;h=h2;
  var n=(h.match(/<section class="bzc /g)||[]).length,d='';for(var k=0;k<n;k++)d+='<button type="button" data-bzdot="'+k+'" aria-label="Anuncio '+(k+1)+' de '+n+'"'+(k?'':' aria-current="true"')+'></button>';
  h=h.replace(/<div class="bzcd">[\s\S]*?<\/div>/,'<div class="bzcd">'+d+'</div>')}catch(e){}
 return h};
})();
