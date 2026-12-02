/* v535: GIF ANIMADO EN EL CARRUSEL DEL INICIO (pedido por la dueña). En Administrador → Publicidad → «Publicidad del inicio (carrusel)»
   las imágenes se recortaban en cuadrado y se reducían a JPG/WebP (cropImg + resize, 15-norm.js): un GIF quedaba quieto. Aquí, si entre
   los archivos elegidos hay un GIF, se guarda tal cual (sin recortar ni reducir) y conserva su animación; las fotos normales siguen el
   camino de siempre. El carrusel guarda la imagen dentro del documento (banners/<id>, solo escribe el administrador; un documento de
   Firestore admite hasta 1 MB), así que el GIF puede pesar hasta 700 KB; se recomienda menos de 300 KB porque lo baja cada visitante.
   El carrusel es cuadrado: un GIF que no lo sea se recorta por los lados (sale un aviso). No pasa por el worker ni cambia las reglas.
   Para quitarlo: borrar este archivo de src/orden.json; vuelve el camino de siempre (el GIF se guardaría quieto). */
(function(){
var MAX=700*1024,MAXN=6;
function aviso(t){try{toast(t)}catch(e){}}
function leer(f){return new Promise(function(ok){var r=new FileReader();r.onload=function(){ok(String(r.result||''))};r.onerror=function(){ok('')};r.readAsDataURL(f)})}
function medidas(src){return new Promise(function(ok){var i=new Image();i.onload=function(){ok([i.naturalWidth,i.naturalHeight])};i.onerror=function(){ok(null)};i.src=src})}
window.qhGifCarrusel=async function(fs){var l=bnList(),room=MAXN-l.length;
 if(fs.length>room)return aviso(room>0?'Solo caben '+room+' imagen(es) más (máximo '+MAXN+')':'Ya tienes '+MAXN+' imágenes (máximo)');
 var add=[],bad=0,notas=[];
 for(var k=0;k<fs.length;k++){var f=fs[k];
  if(f.type==='image/gif'){
   if(f.size>MAX){notas.push('El GIF «'+f.name+'» pesa '+Math.round(f.size/1024)+' KB: el máximo es 700 KB.');continue}
   var d=await leer(f);if(!/^data:image\/gif;base64,/.test(d)){bad++;continue}
   var m=await medidas(d);if(!m){bad++;continue}
   if(Math.abs(m[0]/m[1]-1)>0.05)notas.push('El GIF «'+f.name+'» no es cuadrado ('+m[0]+' × '+m[1]+'): en el carrusel se recorta por los lados.');
   add.push(d)}
  else{var cf=await cropImg(f,1,'Ajusta la imagen del carrusel'+(fs.length>1?' ('+(k+1)+' de '+fs.length+')':''),1000);if(!cf)continue;var r=await resize(cf,1000,.72);if(r)add.push(r);else bad++}}
 if(add.length){S.banners=l.concat(add.map(function(img){return {id:uid(),img:img,url:''}}));save();render(true)}
 var msg=((add.length?add.length+' imagen(es) agregada(s). ':'')+(bad?'No se pudo leer '+bad+' archivo(s). ':'')+notas.join(' ')).trim();if(msg)aviso(msg)};
document.addEventListener('change',function(e){var t=e.target;if(!t||t.id!=='bn-f')return;try{if(!adm)return}catch(x){return}
 var fs=[].slice.call(t.files||[]);if(!fs.some(function(f){return f.type==='image/gif'}))return;/* sin GIF: el camino de siempre */
 e.stopImmediatePropagation();t.value='';qhGifCarrusel(fs)},true);
/* en el panel, debajo de «Agregar imágenes», cómo subir un GIF */
var pend=0;new MutationObserver(function(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;var i=document.getElementById('bn-f');
 if(!i||document.getElementById('v535-n'))return;i.insertAdjacentHTML('afterend','<p class="muted" id="v535-n" style="font-size:13px;margin:6px 0 0">También puedes subir un GIF animado: se guarda tal cual, sin recortar. Mejor cuadrado y de menos de 300 KB (máximo 700 KB), porque lo descarga cada visitante.</p>')})}).observe(document.documentElement,{childList:true,subtree:true});
})();
