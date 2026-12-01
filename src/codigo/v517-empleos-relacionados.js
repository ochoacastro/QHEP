/* v517: EMPLEOS RELACIONADOS y la tarjeta pequeña de aviso. Pedido por la dueña (1 de diciembre de 2026) con capturas de una app de
   avisos (se tomó la forma, no la marca).
   - Tarjeta pequeña (window.qhMini, la usa también «Avisos destacados», v518): etiqueta arriba («Reciente», «Destacado» o el tipo),
     título en mayúsculas, la foto o la imagen de muestra a la derecha y el barrio abajo. Al tocarla abre el aviso.
   - Los clasificados no tienen pantalla propia: al abrir un aviso de Empleo (desde su enlace #/c/…, desde el inicio o desde otra
     tarjeta), la página lleva hasta él y lo resalta (v209, cmxOpen). En ese momento, justo debajo del aviso sale la fila
     «Empleos relacionados»: otros empleos vigentes del mismo tipo (ofrezco o busco), primero los de la misma subcategoría y del mismo
     barrio, hasta 8, que se deslizan de lado.
   Para quitarlo: borrar este archivo y v517-empleos-relacionados.css de src/orden.json. */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var PIN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>';
/* o = {act, id, tag, dest (true: «Destacado»), title, img, mu: [color, svg], zone} */
window.qhMini=function(o){var im=o.img?'<img src="'+E(o.img)+'" alt="" loading="lazy">':o.mu?'<span class="qmm" style="--mu:'+o.mu[0]+'">'+o.mu[1]+'</span>':'';
 return '<button type="button" class="qmc" data-act="'+E(o.act)+'" data-id="'+E(o.id)+'"><em class="qmt'+(o.dest?' d':'')+'">'+E(o.tag)+'</em><b class="qmb">'+E(o.title)+'</b>'+
  (im?'<span class="qmi">'+im+'</span>':'')+'<small class="qmz">'+PIN+E(o.zone||'Pradera')+'</small></button>'};
var DIA=864e5;
window.qhMiniCom=function(a){var f=(Array.isArray(a.imgs)?a.imgs:[]).find(function(x){return typeof x==='string'&&/^(https:|data:image\/)/.test(x)});
 var emp=a.cat==='emp',feat=typeof cmFeat==='function'&&cmFeat(a);
 if(!f&&!emp&&typeof a.img==='string'&&/^(https:|data:image\/)/.test(a.img))f=a.img;
 return qhMini({act:'cmxOpen',id:a.id,dest:feat,tag:feat?'Destacado':Date.now()-(a.ts||0)<3*DIA?'Reciente':emp?'Empleo':'Clasificado',title:a.title,img:f,mu:!f&&emp&&window.qhAfMu?qhAfMu(a.sub):null,zone:a.zone})};
function vivo(a){try{return comActive(a)&&!a.hid}catch(e){return (a.exp||0)>Date.now()&&!a.hid}}
function parecidos(a){var L=((typeof QH!=='undefined'&&QH.COM)||[]).filter(function(x){return x.id!==a.id&&x.cat==='emp'&&x.op===a.op&&vivo(x)});
 var pts=function(x){return (x.sub&&x.sub===a.sub?2:0)+(x.zone&&x.zone===a.zone?1:0)};
 return L.sort(function(x,y){return pts(y)-pts(x)||(y.ts||0)-(x.ts||0)}).slice(0,8)}
function poner(card){var id=card.getAttribute('data-cid'),a=((typeof QH!=='undefined'&&QH.COM)||[]).find(function(x){return x.id===id});
 if(!a||a.cat!=='emp')return;var n=card.nextElementSibling;if(n&&n.classList.contains('v517')&&n.getAttribute('data-de')===id)return;
 [].forEach.call(document.querySelectorAll('.v517'),function(x){x.remove()});var L=parecidos(a);if(!L.length)return;
 card.insertAdjacentHTML('afterend','<section class="v517" data-de="'+E(id)+'" aria-label="Empleos relacionados"><h3>Empleos relacionados</h3><div class="v517s">'+L.map(qhMiniCom).join('')+'</div></section>')}
function arrancar(){var app=document.getElementById('app');if(!app)return;
 new MutationObserver(function(L){L.forEach(function(m){var t=m.target;if(t.classList&&t.classList.contains('cmc')&&t.classList.contains('cmhl'))try{poner(t)}catch(e){}})}).observe(app,{subtree:true,attributes:true,attributeFilter:['class']})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar);else arrancar();
})();
