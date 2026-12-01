/* v527: LA PUBLICIDAD DE ARRIBA YA NO SE QUEDA FIJA EN EL COMPUTADOR. Reportado por la dueña (1 de diciembre de 2026) con una foto:
   al bajar, la imagen de publicidad de arriba se quedaba quieta y tapaba el resto de la página.
   Causa: la publicidad se dibuja en #hbn, que está dentro del encabezado (<header>), y desde la v430 el encabezado del computador
   (1024 px o más) se queda pegado arriba (position: sticky), así que arrastraba la imagen con él.
   Arreglo: en el computador, #hbn sale del encabezado y queda justo debajo de él; la publicidad baja con la página y el
   encabezado sigue fijo arriba. En el celular no cambia nada (#hbn se queda en el encabezado, que ahí no es fijo).
   13-af.js sigue llenando #hbn por su id. Para quitarlo: borrar este archivo y v527-publicidad-no-fija.css de src/orden.json. */
(function(){
var mq=null;
function ubicar(){var h=document.getElementById('hbn'),hd=h&&(h.closest('header')||document.querySelector('body > header'));if(!h||!hd)return;
 if(!mq)try{mq=matchMedia('(min-width:1024px)')}catch(e){return}
 if(mq.matches){if(h.parentNode===hd)hd.insertAdjacentElement('afterend',h)}else if(h.parentNode!==hd)hd.appendChild(h)}
function arrancar(){ubicar();try{(mq||matchMedia('(min-width:1024px)')).addEventListener('change',ubicar)}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar);else arrancar();
})();
