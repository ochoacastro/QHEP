/* v518: «AVISOS DESTACADOS» EN EL INICIO. Pedido por la dueña (1 de diciembre de 2026) con una captura de una app de avisos (se tomó
   la forma, no la marca). Debajo del carrusel de arriba, una fila que se desliza de lado con tarjetas pequeñas (qhMini, v517):
   primero los clasificados con plan pagado («Destacado») y los anuncios que el administrador destacó; después los más recientes de
   empleos, vehículos, inmuebles y clasificados, hasta 10. Etiqueta «Reciente» si tiene 3 días o menos. Sin foto, la imagen de
   muestra (empleos: v515; inmuebles y vehículos: v485/v488). Debajo, rayas que marcan la tarjeta que se ve (como los demás carruseles).
   No sale si no hay avisos, ni en el modo administrador. Envuelve hubCar (después de v502, v504 y v507).
   Para quitarlo: borrar este archivo y v518-avisos-destacados.css de src/orden.json. */
(function(){
var DIA=864e5,MAX=10;
function T(x){return Number(x&&x.ts)||0}
function items(){var L=[],now=Date.now();
 try{((typeof QH!=='undefined'&&QH.COM)||[]).forEach(function(a){if(comActive(a)&&!a.hid)L.push({d:typeof cmFeat==='function'&&cmFeat(a),t:T(a),h:function(){return qhMiniCom(a)}})})}catch(e){}
 try{(S.ads||[]).forEach(function(a){if(!['veh','arr','casa'].includes(a.type)||!vis(a)||a.closed||expired(a))return;var im=(typeof pimgs==='function'&&pimgs(a)[0])||(window.qhAdMuestra?qhAdMuestra(a):''),fe=!!a.feat;
  L.push({d:fe,t:T(a),h:function(){return qhMini({act:'openAd',id:a.id,dest:fe,tag:fe?'Destacado':now-T(a)<3*DIA?'Reciente':((ADT[a.type]||{}).one||'Anuncio'),title:a.title,img:im,zone:a.zone})}})})}catch(e){}
 return L.sort(function(x,y){return (y.d-x.d)||(y.t-x.t)}).slice(0,MAX)}
function fila(){var L=items();if(!L.length||!window.qhMini)return '';var d='';for(var k=0;k<L.length;k++)d+='<i'+(k?'':' class="on"')+'></i>';
 return '<section class="v518" aria-label="Avisos destacados"><h2 class="v518h">Avisos destacados</h2><div class="v518s">'+L.map(function(x){return x.h()}).join('')+'</div>'+(L.length>1?'<div class="v518d" aria-hidden="true">'+d+'</div>':'')+'</section>'}
function envolver(){var h0=window.hubCar;if(typeof h0!=='function'||h0._v518)return;
 var w=function(){var h=h0.apply(this,arguments);try{if(typeof MODE!=='undefined'&&MODE==='admin')return h;var f=fila();if(!f)return h;
  var i=h.indexOf('<section class="v502t"');return i>=0?h.slice(0,i)+f+h.slice(i):h+f}catch(e){return h}};w._v518=1;window.hubCar=w}
envolver();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',envolver);
/* rayas: la que corresponde a la tarjeta que se ve */
document.addEventListener('scroll',function(e){var s=e.target;if(!s.classList||!s.classList.contains('v518s'))return;var c=s.querySelector('.qmc');if(!c)return;
 var i=Math.round(s.scrollLeft/(c.offsetWidth+12)),d=s.parentNode.querySelectorAll('.v518d i');[].forEach.call(d,function(x,k){x.classList.toggle('on',k===i)})},true);
})();
