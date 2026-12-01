/* v515: AFICHE DE LOS AVISOS DE EMPLEO. Pedido por la dueña (1 de diciembre de 2026) con capturas de una app de avisos; se tomó la
   forma (afiche con los datos a la izquierda y la foto a la derecha), no su marca ni sus colores: el afiche lleva el toldo de cuatro
   colores y el azul de Mi Pradera.
   - En los clasificados de Empleo («Ofrezco empleo» y «Busco empleo») la imagen de la tarjeta se cambia por el afiche, armado con
     los renglones que deja la plantilla de empleo (v288): «Empresa: …», «Jornada: …», «Pago: …», «Funciones: …». Sirve también
     para los avisos ya publicados. Arriba, la empresa (o quien publica) con su inicial, el barrio y el título; en el centro Puesto,
     Funciones, Jornada, Horario, Sueldo, Requisitos y Lugar; abajo el WhatsApp y «Vigente hasta».
   - A la derecha va la foto que subió quien publica (la primera de las fotos extra); si no subió, una imagen de muestra según la
     subcategoría del empleo (dibujo de línea propio), con la etiqueta «Imagen de referencia».
   - El texto del aviso no se repite debajo del afiche (el afiche ya lo muestra); el título y los botones siguen igual.
   Envuelve comCard (16-cmfeat.js) cuando carga el programa principal; no cambia cómo se guarda nada.
   Para quitarlo: borrar este archivo y v515-afiche-empleo.css de src/orden.json. */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var SV=function(p){return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'};
/* imágenes de muestra por subcategoría de Empleo (15-norm.js): color de fondo y dibujo */
var MU={
 'Ventas y atención al cliente':['#ff4d79',SV('<path d="M14 22h36l-3 32H17z"/><path d="M24 22v-4a8 8 0 0 1 16 0v4"/><path d="M26 36a6 6 0 0 0 12 0"/>')],
 'Oficios varios':['#ffa800',SV('<path d="M40 12a10 10 0 0 0-11 14L12 43a4 4 0 0 0 6 6l17-17a10 10 0 0 0 14-11l-6 6-6-2-2-6z"/><path d="M44 40l8 8M38 46l8 8"/>')],
 'Construcción':['#f97316',SV('<path d="M10 40a22 22 0 0 1 44 0"/><path d="M6 40h52v6H6z"/><path d="M26 18v10M38 18v10"/><path d="M12 54h14v-6H12zM30 54h22v-6H30z"/>')],
 'Restaurantes y cocina':['#ef4444',SV('<path d="M20 34a10 10 0 1 1 6-18 10 10 0 0 1 12 0 10 10 0 1 1 6 18v12H20z"/><path d="M20 40h24"/><path d="M14 54h36"/>')],
 'Conductores y domicilios':['#38bdf8',SV('<circle cx="16" cy="46" r="7"/><circle cx="48" cy="46" r="7"/><path d="M23 46h18l6-14h-9l-6 8H20"/><path d="M38 32l-4-10h-6"/><path d="M8 22h14v12H8z"/>')],
 'Campo y agro':['#14b88a',SV('<path d="M32 56V28"/><path d="M32 36c-10 0-16-6-16-16 10 0 16 6 16 16z"/><path d="M32 30c0-10 6-16 16-16 0 10-6 16-16 16z"/><path d="M12 56h40"/>')],
 'Oficina y administración':['#5433eb',SV('<rect x="8" y="22" width="48" height="30" rx="4"/><path d="M24 22v-6h16v6"/><path d="M8 34h48"/><path d="M30 34v4h4v-4"/>')],
 'Salud':['#ff4d79',SV('<path d="M32 54S10 41 10 25a11 11 0 0 1 22-4 11 11 0 0 1 22 4c0 16-22 29-22 29z"/><path d="M32 24v14M25 31h14"/>')],
 'Educación':['#5433eb',SV('<path d="M8 16c8-3 16-3 24 2 8-5 16-5 24-2v34c-8-3-16-3-24 2-8-5-16-5-24-2z"/><path d="M32 18v34"/>')],
 'Servicio doméstico':['#14b88a',SV('<path d="M8 30L32 10l24 20"/><path d="M14 26v26h36V26"/><path d="M27 52V38h10v14"/>')],
 'Trabajo temporal':['#ffa800',SV('<rect x="10" y="14" width="44" height="40" rx="4"/><path d="M10 26h44M22 8v10M42 8v10"/><circle cx="32" cy="40" r="7"/><path d="M32 37v3l2 2"/>')],
 'Prácticas':['#38bdf8',SV('<path d="M4 26l28-12 28 12-28 12z"/><path d="M16 31v12c8 6 24 6 32 0V31"/><path d="M60 26v14"/>')]};
var MU0=['#5433eb',SV('<rect x="8" y="22" width="48" height="30" rx="4"/><path d="M24 22v-6h16v6"/><path d="M8 34h48"/>')];
var IC={pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
 wa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 9.5c.3 2.4 2.6 4.8 5 5.2l1.2-1.3 2 1-.5 1.6c-3.6.4-8.6-4.6-8.2-8.2l1.6-.5 1 2z"/></svg>',
 cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'};
window.qhAfMu=function(sub){return MU[sub]||MU0}/* v517, v518: imagen de muestra de una subcategoría de Empleo */
function esEmpleo(a){return !!a&&a.cat==='emp'&&(a.op==='oemp'||a.op==='bemp')}
/* los renglones «Clave: valor» del texto */
function renglones(t){var M={},otros=[];String(t||'').split('\n').forEach(function(l){l=l.trim();if(!l)return;
 l.split(' · ').forEach(function(p){var m=p.match(/^([A-Za-zÁÉÍÓÚÑáéíóúñ ]{3,24}):\s*(.+)$/);if(m)M[m[1].trim().toLowerCase()]=m[2].trim();else otros.push(p)})});return {M:M,otros:otros}}
var MES=['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
function fecha(t){var d=new Date(t);return isNaN(d)?'':d.getDate()+' '+MES[d.getMonth()]+' '+d.getFullYear()}
function tel(w){var d=String(w||'').replace(/\D/g,'').slice(-10);return d.length===10?d.slice(0,3)+' '+d.slice(3,6)+' '+d.slice(6):''}
function foto(a){var l=Array.isArray(a.imgs)?a.imgs:[];var u=l.find(function(x){return typeof x==='string'&&/^(https:|data:image\/)/.test(x)});return u||''}
window.qhAfiche=function(a){var R=renglones(a.text),M=R.M,of=a.op==='oemp';
 var cargo=String(a.title||'').replace(/^(Se busca|Busco empleo)\s*:\s*/i,'').trim()||a.title||'';
 var quien=M['empresa']||a.owner||'Vecino';
 var S=[];var add=function(k,v){if(v&&S.length<6)S.push([k,v])};
 if(of){add('Puesto',cargo);add('Funciones',M['funciones']);add('Jornada',[M['jornada'],M['contrato']||M['forma de trabajo']].filter(Boolean).join(' · '));add('Horario',M['horario']);
  add('Sueldo',M['salario']||M['pago']||(Number(a.price)?'$'+Number(a.price).toLocaleString('es-CO'):''));add('Requisitos',M['requisitos']||M['experiencia'])}
 else{add('Busco trabajo de',cargo);add('Sé hacer',M['sé hacer']);add('Jornada',M['jornada']);add('Experiencia',M['experiencia']);add('Aspiración',M['aspiración salarial']);add('Estudios',M['estudios'])}
 if(!S.length&&R.otros.length)add('Detalles',R.otros.join(' '));
 add('Lugar',(a.zone?a.zone+', ':'')+'Pradera');
 var f=foto(a),mu=MU[a.sub]||MU0,w=tel(a.wa),v=a.exp?fecha(a.exp):'';
 var der=f?'<img src="'+E(f)+'" alt="" loading="lazy">':'<div class="v515m" style="--mu:'+mu[0]+'">'+mu[1]+'<small>Imagen de referencia</small></div>';
 return '<div class="v515" role="img" aria-label="'+E((of?'Empleo: ':'Busco empleo: ')+cargo+(a.zone?' en '+a.zone:''))+'"><i class="v515t" aria-hidden="true"></i>'+
  '<div class="v515l"><div class="v515e"><span>'+E(quien.trim().charAt(0).toUpperCase()||'M')+'</span><b>'+E(quien)+'</b></div>'+
  '<span class="v515z">'+IC.pin+E(a.zone||'Pradera')+'</span><h3>'+E(of?(a.title||''):'Busco empleo: '+cargo)+'</h3>'+
  '<dl>'+S.map(function(x){return '<dt>'+E(x[0])+':</dt><dd>'+E(x[1])+'</dd>'}).join('')+'</dl>'+
  (w?'<span class="v515w">'+IC.wa+E(w)+'</span>':'')+'</div>'+
  '<div class="v515r">'+der+(v?'<span class="v515v">'+IC.cal+'<span>Vigente hasta<b>'+E(v)+'</b></span></span>':'')+'</div></div>'};
function envolver(){if(typeof comCard!=='function'||comCard._v515)return;var f0=comCard;
 var w=function(a,k){var h=f0.apply(this,arguments);try{if(!esEmpleo(a)||(typeof cmVid==='function'&&cmVid(a.link)))return h;
  h=h.replace(/<img class="cmi" data-act="cmxZoom"[^>]*>(<div class="cmths">[\s\S]*?<\/div>)?/,function(){return qhAfiche(a)});
  return h.replace('<article class="cmc','<article class="cmc v515a')}catch(e){return h}};
 w._v515=1;window.comCard=w;try{comCard=w}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',envolver);else envolver();
window.addEventListener('load',envolver);
})();
