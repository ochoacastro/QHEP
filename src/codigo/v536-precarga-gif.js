/* v536: PRECARGA A PANTALLA COMPLETA CON LA IMAGEN DE LA PRECARGA (pedido por la dueña: «que sea una página completa y que se reproduzca
   completo antes de pasar a la página»). Va en la cabecera (EN_CABECERA en tools/armar.mjs), para que salga antes que la página.
   Si hay imagen de la precarga (Administrador → imagen de la precarga: S.site.splash / splashD; este teléfono la guarda en qh_splash, v203),
   al abrir la página (menos el panel del administrador) la pantalla completa muestra esa imagen (la oscura en modo oscuro) sobre blanco
   o casi negro. Se quita cuando pasan las dos cosas: el GIF terminó una vuelta completa (la duración se lee del propio GIF) y llegaron
   los datos (hideSplash, splash.js). Por si los datos no llegan, se quita a los 10 s. Si la imagen no es un GIF, se quita al llegar los datos.
   La primera visita de un teléfono no la ve (todavía no tiene la imagen guardada). Para quitarlo: borrar este archivo de src/orden.json
   y de EN_CABECERA. */
(function(){try{
 var q=new URLSearchParams(location.search);if(q.has('admin')||q.has('panel'))return;
 var c=JSON.parse(localStorage.getItem('qh_splash')||'{}')||{},t=localStorage.getItem('qh_theme'),dk=t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
 var v=(dk&&c.d)?c.d:c.s;if(!v||v==='none'||!/^(data:image\/(gif|png|jpeg|webp);base64,|https:\/\/)/.test(v))return;
 var H=document.documentElement,ov=document.createElement('div');ov.id='v536';ov.setAttribute('role','status');ov.setAttribute('aria-label','Cargando Mi Pradera');
 ov.style.cssText='position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:'+(dk?'#0a0b0f':'#ffffff')+';transition:opacity .26s cubic-bezier(.23,1,.32,1)';
 var im=new Image();im.alt='';im.decoding='async';im.className='ld'/* v538: sin el fondo con brillo de las imágenes que cargan (img:not(.ld)), que se veía como un cuadro detrás del GIF transparente */;
 im.style.cssText='width:min(340px,78vw);height:auto;display:block;background:none!important;animation:none!important';ov.appendChild(im);
 H.appendChild(ov);/* antes de que exista <body>: así no se ve la página un instante */
 var datos=false,gif=false,fuera=false,t0=0,dur=0;
 function salir(){if(fuera)return;fuera=true;ov.style.opacity='0';setTimeout(function(){if(ov.parentNode)ov.parentNode.removeChild(ov)},300)}
 function probar(){if(datos&&gif)salir()}
 /* duración de una vuelta del GIF: suma de los retardos de sus cuadros (los de 0 o 1 centésima valen 10, como en los navegadores) */
 function durGif(b){var p=13,f=b[10],t=0;if(b[0]!==71)return 0;if(f&128)p+=3*(1<<((f&7)+1));
  function sub(){while(p<b.length){var s=b[p++];if(!s)return;p+=s}}
  while(p<b.length){var k=b[p];if(k===59)break;
   if(k===33){if(b[p+1]===249){var d=b[p+4]|(b[p+5]<<8);t+=d<2?10:d}p+=2;sub()}
   else if(k===44){var pf=b[p+9];p+=10;if(pf&128)p+=3*(1<<((pf&7)+1));p++;sub()}else break}
  return t*10}
 function bytes(){if(/^data:/.test(v)){var s=atob(v.split(',')[1]),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return Promise.resolve(u)}
  return fetch(v).then(function(r){return r.arrayBuffer()}).then(function(a){return new Uint8Array(a)})}
 im.onload=function(){t0=Date.now();bytes().then(function(u){dur=Math.min(durGif(u),9000)}).catch(function(){dur=0}).then(function(){
  setTimeout(function(){gif=true;probar()},Math.max(0,dur-(Date.now()-t0)))})};
 im.onerror=function(){gif=true;probar()};
 im.src=v;
 setTimeout(salir,10000);
 /* el aviso de que llegaron los datos (hideSplash lo define splash.js, después de los archivos vNNN) */
 document.addEventListener('DOMContentLoaded',function(){var h=window.hideSplash;window.hideSplash=function(){datos=true;probar();if(typeof h==='function')return h.apply(this,arguments)}});
 window.qhPrecarga={dur:function(){return dur},fuera:function(){return fuera}}/* pruebas */;
}catch(e){}})();
