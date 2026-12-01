/* v511: AVISOS DE PUBLICACIONES NUEVAS PARA LOS VECINOS («Nuevo desde tu última visita»). Recomendación aceptada por la dueña
   (1 de diciembre de 2026), en su versión dentro de la página (sin avisos del teléfono).
   - Cada teléfono recuerda cuándo fue su última visita (qh_ultvis en este navegador; nada se guarda en Firebase).
   - En «Lo más reciente» del inicio sale arriba «3 publicaciones nuevas desde tu última visita (hace 2 días)» y cada
     publicación nueva lleva la marca «Nuevo». Cuenta tiendas, servicios, inmuebles, vehículos, clasificados y noticias
     publicados después de la última visita; no cuenta los propios.
   - Quien tiene cuenta recibe además el aviso en la campana (una vez por visita).
   - La primera visita no marca nada. Mientras dure la visita (aunque recargue la página) se sigue comparando con la visita
     anterior; la visita cuenta como nueva cuando pasan 30 minutos sin abrir la página.
   Envuelve hubTodo (v375) sin cambiarlo. Para quitarlo: borrar este archivo y su CSS de src/orden.json. */
(function(){
var K='qh_ultvis',PAUSA=30*60000,prev=0;
/* qh_ultvis = {prev: último momento de la visita anterior, ult: último momento de esta visita} */
function lee(){try{var o=JSON.parse(localStorage.getItem(K)||'null');return o&&typeof o==='object'?o:{}}catch(e){return {}}}
function guarda(t){try{localStorage.setItem(K,JSON.stringify({prev:prev,ult:t}))}catch(e){}}
(function(){var o=lee(),t=Date.now();prev=o.ult&&t-o.ult<PAUSA?(Number(o.prev)||0):(Number(o.ult)||0);guarda(t)})();
/* mientras la página siga abierta, la visita sigue viva */
function vivo(){guarda(Date.now())}
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')vivo()});setInterval(vivo,5*60000);
window.qhUltVisita=function(){return prev};
function T(x){var v=Number(x&&(x.ts||x.created||0));return isFinite(v)?v:0}
function admin(){try{return typeof MODE!=='undefined'&&MODE==='admin'}catch(e){return false}}
function mio(x){try{var k=QH.key();return !!k&&x.ownerKey===k}catch(e){return false}}
/* las publicaciones nuevas, con la misma acción y el mismo id de su fila en «Lo más reciente» */
function nuevas(){var N={};if(!prev||admin())return N;var add=function(a,x){if(T(x)>prev&&!mio(x))N[a+'|'+x.id]=1};
 try{S.stores.forEach(function(s){if(vis(s)&&!ageBlock(s))add('open',s)})}catch(e){}
 try{S.services.forEach(function(x){if(vis(x))add('serv',x)})}catch(e){}
 try{S.ads.forEach(function(a){if(['veh','arr','casa'].includes(a.type)&&vis(a)&&!a.closed&&!expired(a))add('openAd',a)})}catch(e){}
 try{(QH.COM||[]).forEach(function(a){if(comActive(a)&&!a.hid)add('cmxOpen',a)})}catch(e){}
 try{(QH.NEWS||[]).forEach(function(n){add('nwOpen',n)})}catch(e){}
 return N}
function hace(t){var m=Math.floor((Date.now()-t)/60000),h=Math.floor(m/60),d=Math.floor(h/24);return d>=2?'hace '+d+' días':d===1?'ayer':h>=1?'hace '+h+(h===1?' hora':' horas'):'hace '+Math.max(m,1)+' min'}
function frase(n){return n+(n===1?' publicación nueva':' publicaciones nuevas')+' desde tu última visita'}
function envolver(){var f=window.hubTodo;if(typeof f!=='function'||f._v511)return;
 var w=function(){var h=f.apply(this,arguments),N=nuevas(),n=Object.keys(N).length;if(!n)return h;
  h=h.replace(/<button type="button" class="tdr" data-act="([^"]+)" data-id="([^"]+)">/g,function(m,a,id){return N[a+'|'+id]?m.replace('class="tdr"','class="tdr v511"'):m});
  return '<p class="v511s" role="status"><b>'+frase(n)+'</b> ('+hace(prev)+')</p>'+h};
 w._v511=1;window.hubTodo=w}
envolver();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',envolver);
/* campana: una vez por visita, cuando ya llegaron los datos */
var avisado=false;
function campana(){if(avisado)return;if(!prev){avisado=true;return}try{if(!S.user)return}catch(e){return}var n=Object.keys(nuevas()).length;avisado=true;
 try{var cl='qh_ultvis_nf';if(localStorage.getItem(cl)===String(prev))return;localStorage.setItem(cl,String(prev))}catch(e){}
 if(n&&typeof window.nfAdd==='function')nfAdd('Hay '+frase(n)+'. Míralas en «Lo más reciente» del inicio.',false)}
function listo(){var sp=document.getElementById('splash');if(sp&&!sp.classList.contains('off'))return false;if(document.documentElement.classList.contains('qh-esq-wait'))return false;try{return (S.stores||[]).length+(S.ads||[]).length>0}catch(e){return false}}
var vueltas=0,iv=setInterval(function(){if(avisado||++vueltas>60)return clearInterval(iv);if(listo())setTimeout(campana,1500)},1000);
})();
