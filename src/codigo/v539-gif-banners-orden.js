/* v539: GIF EN LOS BANNERS Y «BANNER SUPERIOR DEL INICIO» PRIMERO EN EL PANEL (pedido por la dueña).
   1) En Administrador → Publicidad, los banners de cada espacio (input .tb-file: «Banner superior del inicio» y los de las secciones)
      recortaban y reducían la imagen (cropImg + resize, 15-norm.js): un GIF quedaba quieto. Como en el carrusel (v535), si entre los
      archivos hay un GIF, se guarda tal cual en topAds (con su espacio k); las fotos normales siguen el camino de siempre. Hasta 700 KB
      (la imagen va dentro del documento); si su proporción no es la del espacio (2:1 en el banner superior), se guarda y avisa.
   2) El bloque «Banner superior del inicio» se muestra en el panel antes de «Publicidad del inicio (carrusel)».
   No pasa por el worker ni cambia las reglas. Para quitarlo: borrar este archivo de src/orden.json. */
(function(){
var MAX=700*1024,MAXN=5;
function aviso(t){try{toast(t)}catch(e){}}
function leer(f){return new Promise(function(ok){var r=new FileReader();r.onload=function(){ok(String(r.result||''))};r.onerror=function(){ok('')};r.readAsDataURL(f)})}
function medidas(src){return new Promise(function(ok){var i=new Image();i.onload=function(){ok([i.naturalWidth,i.naturalHeight])};i.onerror=function(){ok(null)};i.src=src})}
window.qhGifBanner=async function(tk,fs){var l=tbList(tk),room=MAXN-l.length,ratio=adRatio(tk);
 if(fs.length>room)return aviso(room>0?'Solo caben '+room+' banner(s) más (máximo '+MAXN+')':'Ya tienes '+MAXN+' banners (máximo)');
 var add=[],bad=0,notas=[];
 for(var k=0;k<fs.length;k++){var f=fs[k];
  if(f.type==='image/gif'){
   if(f.size>MAX){notas.push('El GIF «'+f.name+'» pesa '+Math.round(f.size/1024)+' KB: el máximo es 700 KB.');continue}
   var d=await leer(f);if(!/^data:image\/gif;base64,/.test(d)){bad++;continue}
   var m=await medidas(d);if(!m){bad++;continue}
   if(Math.abs((m[0]/m[1])/ratio-1)>0.05)notas.push('El GIF «'+f.name+'» mide '+m[0]+' × '+m[1]+': este espacio es '+adSizeTxt(tk)+', así que se recorta un poco.');
   add.push(d)}
  else{var cf=await cropImg(f,ratio,'Ajusta el banner'+(fs.length>1?' ('+(k+1)+' de '+fs.length+')':''),1200);if(!cf)continue;var r=await resize(cf,1200,.75);if(r)add.push(r);else bad++}}
 if(add.length){S.topAds=(S.topAds||[]).concat(add.map(function(img){return {id:uid(),img:img,url:'',k:tk}}));save();render(true)}
 var msg=((add.length?add.length+' banner(es) agregado(s). ':'')+(bad?'No se pudo leer '+bad+' archivo(s). ':'')+notas.join(' ')).trim();if(msg)aviso(msg)};
document.addEventListener('change',function(e){var t=e.target;if(!t||!t.classList||!t.classList.contains('tb-file'))return;try{if(!adm)return}catch(x){return}
 var fs=[].slice.call(t.files||[]);if(!fs.some(function(f){return f.type==='image/gif'}))return;/* sin GIF: el camino de siempre */
 e.stopImmediatePropagation();var tk=t.dataset.k||'';t.value='';qhGifBanner(tk,fs)},true);
/* en el panel: la nota del GIF debajo de cada «Agregar banners», y el banner superior antes del carrusel */
function ordenar(){var bn=document.getElementById('bn-f'),sup=document.getElementById('tb-f-');
 [].forEach.call(document.querySelectorAll('.tb-file'),function(i){if(i.nextElementSibling&&i.nextElementSibling.classList.contains('v539n'))return;
  i.insertAdjacentHTML('afterend','<p class="muted v539n" style="font-size:13px;margin:6px 0 0">También puedes subir un GIF animado: se guarda tal cual, sin recortar. Mejor con la medida del espacio y de menos de 300 KB (máximo 700 KB).</p>')});
 if(!bn||!sup)return;var cBn=bn.closest('.cg'),cSup=sup.closest('.cg');
 if(cBn&&cSup&&cBn!==cSup&&cSup.nextElementSibling!==cBn&&cBn.parentNode===cSup.parentNode)cBn.parentNode.insertBefore(cSup,cBn)}
var pend=0;new MutationObserver(function(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;try{ordenar()}catch(e){}})}).observe(document.documentElement,{childList:true,subtree:true});
})();
