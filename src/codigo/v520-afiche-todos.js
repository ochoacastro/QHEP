/* v520: EL AFICHE PARA TODOS LOS ANUNCIOS. Pedido por la dueña (1 de diciembre de 2026) después de ver el de empleo (v515).
   Mismo diseño (clases y colores de v515-afiche-empleo.css): toldo de cuatro colores, azul oscuro, inicial de quien publica, barrio,
   título, datos con viñetas, WhatsApp y «Vigente hasta»; la foto a la derecha.
   - Clasificados (todos menos empleo, que ya tiene el suyo, y los de video): la imagen de la tarjeta se cambia por el afiche con
     Tipo (vendo, arriendo, regalo…), Categoría, Precio y Estado. La foto de la derecha se sigue ampliando con un toque y las fotos
     extra siguen debajo; el texto completo también sigue debajo.
   - Arriendos, ventas de inmuebles y vehículos: en el anuncio abierto, la foto grande de arriba se cambia por el afiche con los datos
     del anuncio (tipo, habitaciones, baños, área, marca, año…, los mismos de la ficha) y el precio; la foto se amplía con un toque y
     las miniaturas siguen debajo. Sin foto, la imagen de muestra (v485/v488) con «Imagen de referencia».
   Las tarjetas pequeñas de las listas no cambian. Para quitarlo: borrar este archivo y v520-afiche-todos.css de src/orden.json. */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var I=function(p){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'};
var IC={pin:I('<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
 wa:I('<path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 9.5c.3 2.4 2.6 4.8 5 5.2l1.2-1.3 2 1-.5 1.6c-3.6.4-8.6-4.6-8.2-8.2l1.6-.5 1 2z"/>'),
 cal:I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>')};
var MES=['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
function fecha(t){var d=new Date(t);return isNaN(d)?'':d.getDate()+' '+MES[d.getMonth()]+' '+d.getFullYear()}
function tel(w){var d=String(w||'').replace(/\D/g,'').slice(-10);return d.length===10?d.slice(0,3)+' '+d.slice(3,6)+' '+d.slice(6):''}
function txt(h){return String(h||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()}
/* o = {quien, zona, titulo, S: [[clave, valor]], wa, vence, der (HTML de la derecha), aria} */
function afiche(o){return '<div class="v515 v520" role="group" aria-label="'+E(o.aria||o.titulo)+'"><i class="v515t" aria-hidden="true"></i>'+
 '<div class="v515l"><div class="v515e"><span>'+E((String(o.quien||'M').trim().charAt(0)||'M').toUpperCase())+'</span><b>'+E(o.quien||'Vecino')+'</b></div>'+
 (o.op?'<span class="v525op v525'+o.op[0]+'">'+E(o.op[1])+'</span>':'')/* v525: «Se arrienda» / «Se vende» */+'<span class="v515z">'+IC.pin+E(o.zona||'Pradera')+'</span><h3>'+E(o.titulo)+'</h3>'+
 (o.S.length?'<dl>'+o.S.slice(0,6).map(function(x){return '<dt>'+E(x[0])+':</dt><dd>'+E(x[1])+'</dd>'}).join('')+'</dl>':'<span class="v520f"></span>')+
 (o.wa?'<span class="v515w">'+IC.wa+E(o.wa)+'</span>':'')+'</div>'+
 '<div class="v515r">'+o.der+(o.vence?'<span class="v515v">'+IC.cal+'<span>Vigente hasta<b>'+E(o.vence)+'</b></span></span>':'')+'</div></div>'}
window.qhAficheG=afiche;
/* ---------- clasificados ---------- */
function deCom(a){var S=[],op=typeof cmOp==='function'?cmOp(a.op):null,ct=typeof cmCat==='function'?cmCat(a.cat):null,pr=Number(a.price)||0;
 if(op)S.push(['Tipo',op[2]]);if(ct)S.push(['Categoría',ct[2]+(a.sub?' › '+a.sub:'')]);
 S.push(['Precio',pr?'$'+pr.toLocaleString('es-CO'):a.op==='regalo'?'Gratis':'A convenir']);if(a.cond)S.push(['Estado',a.cond]);
 S.push(['Lugar',(a.zone?a.zone+', ':'')+'Pradera']);
 var der='<button type="button" class="v520i" data-act="cmxZoom" data-id="'+E(a.id)+'" data-i="0" aria-label="Ampliar la foto de '+E(a.title)+'"><img src="'+E(a.img)+'" alt="" loading="lazy"></button>';
 return afiche({quien:a.owner,zona:a.zone,titulo:a.title,S:S,wa:tel(a.wa),vence:a.exp?fecha(a.exp):'',der:der,aria:'Anuncio: '+a.title})}
function envolver(){if(typeof comCard!=='function'||comCard._v520)return;var f0=comCard;
 var w=function(a,k){var h=f0.apply(this,arguments);try{if(!a||a.cat==='emp'||!a.img||(typeof cmVid==='function'&&cmVid(a.link)))return h;
  return h.replace(/<img class="cmi" data-act="cmxZoom"[^>]*>/,function(){return deCom(a)})}catch(e){return h}};
 ['_v515','_v516'].forEach(function(k){if(f0[k])w[k]=1});w._v520=1;window.comCard=w;try{comCard=w}catch(e){}}
function tarde(){setTimeout(envolver,0)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tarde);else tarde();
window.addEventListener('load',tarde);
/* ---------- arriendos, ventas y vehículos (anuncio abierto) ---------- */
var CORTO={'Servicios públicos con los que cuenta la vivienda':'Servicios','Servicios que ya están pagos en el valor del arriendo (el inquilino no los paga aparte)':'Incluye en el canon'};
function datosAd(a){var T=ADT[a.type]||{F:[]},f=a.f||{},S=[],no=['title','price','zone','desc','addr','ref','mapok','docs','svc','inc'];
 S.push([a.type==='arr'?'Canon':'Precio',txt(typeof adPrice==='function'?adPrice(a):a.price)]);
 T.F.forEach(function(sp){if(no.indexOf(sp.k)>=0||sp.hide||(sp.v&&sp.v.indexOf(f.vtype)<0))return;var v=f[sp.k];if(v===''||v==null||(Array.isArray(v)&&!v.length))return;
  var l=CORTO[sp.l]||String(sp.l).replace(/\s*\([^)]*\)\s*$/,'');try{if(sp.k==='areaL'&&typeof areaLName==='function')l=areaLName(f.ptype)}catch(e){}
  var val;try{val=typeof fmtV==='function'?fmtV(sp,v):String(v)}catch(e){val=String(v)}if(sp.u&&!/\D$/.test(val))val+=' '+sp.u;S.push([l,val])});
 S.push(['Lugar',(a.zone?a.zone+', ':'')+'Pradera']);return S}
function vence(a){try{var ms=typeof AD_MS==='number'?AD_MS:(typeof AD_DAYS==='number'?AD_DAYS:60)*864e5;return fecha((a.renewed||a.ts||0)+ms)}catch(e){return ''}}
function poner(){if(typeof view==='undefined'||view!=='ad')return;var g=document.querySelector('#app .adview > .gal');if(!g||g.querySelector('.v520'))return;
 var a=(S.ads||[]).find(function(x){return x.id===curAd});if(!a)return;var im=typeof pimgs==='function'?pimgs(a):[],mu=!im.length&&window.qhAdMuestra?qhAdMuestra(a):'';
 var der=im.length?'<button type="button" class="v520i" data-act="zoomAd" data-i="0" aria-label="Ampliar fotos de '+E(a.title)+'"><img src="'+E(im[0])+'" alt="">'+(im.length>1?'<span class="v520n">'+im.length+' fotos</span>':'')+'</button>':
  mu?'<div class="v520i v520mu"><img src="'+E(mu)+'" alt="Imagen de referencia: '+E((a.f&&(a.f.ptype||a.f.vtype))||'anuncio')+'"><small aria-hidden="true">Imagen de referencia</small></div>':'<div class="v515m" style="--mu:#5433eb"><small>Sin foto</small></div>';
 var h=afiche({op:a.type==='arr'?['arr','Se arrienda']:a.type==='casa'?['ven','Se vende']:a.type==='veh'?['veh','Se vende']:null/* v525 */,quien:a.owner,zona:a.zone,titulo:a.title,S:datosAd(a),wa:tel(a.wa),vence:a.closed?'':vence(a),der:der,aria:(ADT[a.type]||{}).one+': '+a.title});
 var z=g.querySelector(':scope > .zoom, :scope > .adpic');if(z)z.remove();g.insertAdjacentHTML('afterbegin',h)}
var pend=0;function luego(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;try{poner()}catch(e){}})}
function arrancar(){var app=document.getElementById('app');if(!app)return;new MutationObserver(function(l){for(var i=0;i<l.length;i++){var t=l[i].target;if(t.closest&&t.closest('.v520'))continue;luego();return}}).observe(app,{childList:true,subtree:true});luego()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar);else arrancar();
})();
