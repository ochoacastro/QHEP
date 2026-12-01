/* v528: AL COMPARTIR UN ANUNCIO, LA FOTO DEL ANUNCIO. WhatsApp no lee lo que va después de «#», así que el enlace de un clasificado
   (index.html#/c/…) o de un arriendo, venta o vehículo (#/a/…) mostraba siempre la foto de la página. La acción de GitHub
   (tools/productos.mjs, cada 10 minutos) crea p/c/<id>.html y p/a/<id>.html con la foto, el título y el precio del anuncio, y la
   lista p/anuncios.json. Aquí: si el anuncio ya tiene su página, «Compartir» manda mipradera.com.co/p/c/<id>.html (o p/a/…);
   al abrirlo, la persona pasa sola al anuncio. Si aún no tiene página (recién publicado), el enlace es el de siempre.
   Para quitarlo: borrar este archivo de src/orden.json; adUrl (04-cdf.js) y cmxShare (17-cmg.js) vuelven al enlace de siempre. */
(function(){var L=null;
function load(){if(!/^https?:$/.test(location.protocol))return;fetch('/p/anuncios.json',{cache:'no-store'}).then(function(r){return r.ok?r.json():[]}).then(function(a){L=new Set(Array.isArray(a)?a:[])}).catch(function(){})}
load();setInterval(load,10*60000);
window.aLink=function(k,id){try{if(L&&(k==='a'||k==='c')&&/^[A-Za-z0-9_-]+$/.test(id)&&L.has(k+'/'+id))return location.origin+'/p/'+k+'/'+id+'.html'}catch(e){}return ''};
window.__aLinkSet=function(a){L=new Set(a)}/* pruebas */;
})();
