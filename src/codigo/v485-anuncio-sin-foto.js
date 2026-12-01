/* v485: IMAGEN DE MUESTRA PARA ANUNCIOS SIN FOTO. Un arriendo, una venta de inmueble o un vehículo sin fotos mostraba «Sin foto» sobre
   un fondo vacío (en la tarjeta de la lista y en el anuncio abierto). Ahora sale un dibujo de línea según el tipo: casa, apartamento
   (también apartaestudio y oficina), habitación, local, bodega, finca, lote; carro (y camioneta), moto o bicicleta. Va en el color del
   tipo de anuncio (--c) sobre un fondo suave, con la etiqueta «Imagen de referencia» para que nadie crea que es una foto del inmueble.
   No cambia adCard ni adView: cambia el contenido de cada <span class="nop"> dentro de .adpic cuando aparece en la página.
   Si algo falla, quita este archivo y su CSS de src/orden.json: vuelve el «Sin foto». */
(function(){
var F='class="f"',G='<path d="M14 150H306"/>',SOL='<circle class="s" cx="266" cy="38" r="13"/><path class="n" d="M196 44a12 12 0 0 1 22-6 9 9 0 0 1 14 8h-36z"/>';
var D={
 local:SOL+'<rect '+F+' x="92" y="70" width="136" height="80" rx="2"/><path '+F+' d="M84 70h152l-6-20H90z"/><path d="M84 70q9.5 12 19 0q9.5 12 19 0q9.5 12 19 0q9.5 12 19 0q9.5 12 19 0q9.5 12 19 0q9.5 12 19 0q9.5 12 19 0"/><rect '+F+' x="104" y="94" width="60" height="40" rx="2"/><rect '+F+' x="178" y="98" width="34" height="52" rx="2"/><path d="M206 124v4"/>'+G
};
/* v488: casa, apartamento, habitación, finca y lote usan las imágenes de muestra que mandó la dueña (img/muestra/, ya traen su nombre) */
var IMG={casa:'casa',apto:'apartamento',aptoest:'apartaestudio',oficina:'oficina',hab:'habitacion',bodega:'bodega',finca:'finca',lote:'lote',carro:'carro',camioneta:'camioneta',moto:'moto',bici:'bicicleta'};/* v489: + oficina, apartaestudio, bodega y los vehículos */
function clave(a){var f=(a&&a.f)||{},t=String(f.ptype||f.vtype||'');
 if(a&&a.type==='veh')return /moto/i.test(t)?'moto':/bici/i.test(t)?'bici':/camioneta|campero/i.test(t)?'camioneta':'carro';
 if(/apartaestudio/i.test(t))return 'aptoest';if(/oficina/i.test(t))return 'oficina';if(/apart/i.test(t))return 'apto';if(/habitaci/i.test(t))return 'hab';if(/local/i.test(t))return 'local';if(/bodega/i.test(t))return 'bodega';
 if(/finca/i.test(t))return 'finca';if(/lote/i.test(t))return 'lote';return 'casa'}
window.qhAdMuestra=function(a){var k=clave(a);return IMG[k]?'/img/muestra/'+IMG[k]+'.webp':''}/* v518: imagen de muestra de un anuncio sin foto («Avisos destacados») */
function anuncio(n){var b=n.closest('[data-act="openAd"][data-id]'),id=b?b.getAttribute('data-id'):(typeof curAd!=='undefined'?curAd:'');
 try{return (S.ads||[]).find(function(x){return x.id===id})||null}catch(e){return null}}
function poner(){var L=document.querySelectorAll('.adpic>.nop:not(.v485)');for(var i=0;i<L.length;i++){var n=L[i],a=anuncio(n);if(!a)continue;
 var k=clave(a);n.classList.add('v485');n.parentNode.classList.add('v485p');
 if(IMG[k]){n.parentNode.classList.add('v485i');n.innerHTML='<img src="/img/muestra/'+IMG[k]+'.webp" alt="" loading="lazy" decoding="async"><b class="v485t">Sin fotos</b>'}
 else n.innerHTML='<svg viewBox="8 22 304 132" aria-hidden="true" preserveAspectRatio="xMidYMid meet">'+D[k]+'</svg><small>Imagen de referencia</small><b class="v485t">Sin fotos</b>';
 n.setAttribute('role','img');n.setAttribute('aria-label','Anuncio sin fotos: imagen de referencia')}}
var pend=0;function luego(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;try{poner()}catch(e){}})}
new MutationObserver(luego).observe(document.documentElement,{childList:true,subtree:true});
if(document.readyState!=='loading')luego();else document.addEventListener('DOMContentLoaded',luego);
})();
