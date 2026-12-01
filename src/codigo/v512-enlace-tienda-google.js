/* v512: PÁGINA DE CADA TIENDA PARA GOOGLE. La acción de GitHub (tools/productos.mjs, cada 10 minutos) crea p/<tienda>.html con el
   nombre, la categoría, el barrio, la dirección, el horario, el teléfono y los productos de cada tienda, y los datos que lee Google
   (Store de schema.org); la lista va en p/tiendas.json y las direcciones en p/sitemap.xml (anotado en robots.txt).
   Aquí: al compartir o copiar el enlace de una tienda que ya tiene su página, el enlace es mipradera.com.co/p/<tienda>.html?a=1.
   WhatsApp muestra la foto y el nombre de la tienda y, al abrirlo, la persona pasa sola a la tienda (por el ?a=1). Si la tienda aún no
   tiene página, el enlace es el de siempre (?tienda=). Para quitarlo: borrar este archivo; storeUrl (04-cdf.js) vuelve al de siempre. */
(function(){var L=null;
function load(){if(!/^https?:$/.test(location.protocol))return;fetch('/p/tiendas.json',{cache:'no-store'}).then(function(r){return r.ok?r.json():[]}).then(function(a){L=new Set(Array.isArray(a)?a:[])}).catch(function(){})}
load();setInterval(load,10*60000);
window.sLink=function(id){try{if(L&&/^[A-Za-z0-9_-]+$/.test(id)&&L.has(id))return location.origin+'/p/'+id+'.html?a=1'}catch(e){}return ''};
window.__sLinkSet=function(a){L=new Set(a)}/* pruebas */;
})();
