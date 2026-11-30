/* v495: SEDES DEL NEGOCIO. Para los negocios que tienen el mismo negocio en varios locales. Pedido por la dueña.
   - En «Crea tu tienda» y «Editar tienda» (paso Ubicación), debajo de la dirección y su referencia, sale «Otras sedes» con el
     botón «+ Agregar otra sede», igual que «+ Agregar otro teléfono». Cada sede tiene: nombre (opcional, ej. «Sede Centro»),
     barrio o corregimiento, dirección, referencia y teléfono o WhatsApp de esa sede. Hasta 5 sedes además de la principal.
   - Se guardan en la tienda como s.sedes = [{n, zone, addr, ref, tel}] (la dirección de siempre sigue siendo la sede principal).
   - En la ficha de la tienda (v337), «Ubicación» pasa a «Sede principal» y debajo sale cada sede con su dirección, barrio,
     referencia y su teléfono para llamar.
   - Desde la inscripción (inscribir.html, campo «sedes») el administrador las recibe y pasan a la tienda al crearla (v492).
   Enganches: readHours (09-rateform.js) suma sedesRead(); shopInfo (v337) llama sedesRows(). Si se quita este archivo de
   src/orden.json, los formularios y la ficha quedan como antes (las sedes guardadas quedan en la tienda, sin mostrarse). */
(function(){
var MAX=5;
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var tel=function(v){try{if(typeof telCO==='function')return telCO(v)}catch(e){}return String(v||'').replace(/\D/g,'')};
var str=function(v,n){return String(v==null?'':v).replace(/\s+/g,' ').trim().slice(0,n)};
/* una sede guardada, limpia (sirve para la tienda y para la inscripción) */
function limpia(x){if(!x||typeof x!=='object')return null;var o={n:str(x.n,40),zone:str(x.zone,40),addr:str(x.addr,100),ref:str(x.ref,120),tel:tel(x.tel).slice(0,15)};
 return o.addr||o.zone||o.tel?o:null}
window.qhSedes=function(s){var l=s&&Array.isArray(s.sedes)?s.sedes:[];return l.map(limpia).filter(Boolean).slice(0,MAX)};
window.qhSedeLimpia=limpia;
/* inscripción (inscribir.html): las sedes llegan como un texto JSON (campo «sedes», máximo 1.500 letras, reglas v55) */
window.qhSedesInsc=function(x){var l=[];try{l=JSON.parse(String(x&&x.sedes||'[]'))}catch(e){}return Array.isArray(l)?l.map(limpia).filter(Boolean).slice(0,MAX):[]};
/* barrio de la sede: la misma lista del barrio principal (v317) con «Otro lugar» */
function zonas(){var z=document.querySelector('#x-zone');var w=z&&z.closest('.znw'),s=w&&w.querySelector('select.znsel');return s?s.innerHTML.replace(/ selected(="")?/g,''):''}
function sedeHTML(i,x){x=x||{};var id='x-sd'+i,zo=zonas();
 return '<fieldset class="v495s" data-v495i="'+i+'"><legend>Sede '+(i+2)+'</legend>'+
  '<button type="button" class="v495x" data-v495="quitar" aria-label="Quitar la sede '+(i+2)+'">Quitar</button>'+
  '<label for="'+id+'-n">Nombre de la sede (opcional)</label><input id="'+id+'-n" data-v495k="n" type="text" maxlength="40" value="'+E(x.n)+'" placeholder="Ej: Sede Centro, Local 2">'+
  '<label for="'+id+'-z">Barrio o corregimiento</label>'+(zo?'<select id="'+id+'-zs" data-v495z aria-label="Barrio o corregimiento de la sede '+(i+2)+'">'+zo+'</select>':'')+
  '<input id="'+id+'-z" data-v495k="zone" type="text" maxlength="40" value="'+E(x.zone)+'" placeholder="Escribe el barrio, vereda o lugar"'+(zo?' hidden':'')+'>'+
  '<label for="'+id+'-a">Dirección de la sede</label><input id="'+id+'-a" data-v495k="addr" type="text" maxlength="100" value="'+E(x.addr)+'" placeholder="Ej: Carrera 10 # 4-15">'+
  '<label for="'+id+'-r">Referencia (opcional)</label><input id="'+id+'-r" data-v495k="ref" type="text" maxlength="120" value="'+E(x.ref)+'" placeholder="Ej: al lado de la iglesia">'+
  '<label for="'+id+'-t">Teléfono o WhatsApp de la sede (opcional)</label><input id="'+id+'-t" data-v495k="tel" type="tel" inputmode="tel" maxlength="20" value="'+E(x.tel)+'" placeholder="300 123 4567">'+
  '</fieldset>'}
/* pone el barrio guardado en la lista (o «Otro lugar» con el texto) */
function zonaSel(f){var s=f.querySelector('[data-v495z]'),i=f.querySelector('[data-v495k="zone"]');if(!s||!i)return;var v=i.value.trim(),hit='';
 [].forEach.call(s.options,function(o){if(o.value&&o.value!=='@otro'&&o.value.toLowerCase()===v.toLowerCase())hit=o.value});
 s.value=hit||(v?'@otro':'');i.hidden=!(v&&!hit)}
function bloque(l){return '<div class="v495" id="x-sedes"><p class="v495t">Otras sedes <small>(opcional)</small></p>'+
 '<p class="muted v495d">¿Tu negocio tiene más de un local? Agrega cada sede con su dirección y su teléfono. La dirección de arriba es la sede principal.</p>'+
 '<div class="v495l">'+l.map(function(x,i){return sedeHTML(i,x)}).join('')+'</div>'+
 '<button type="button" class="btn ghost v495a" data-v495="agregar">+ Agregar otra sede</button></div>'}
function numera(){var w=document.getElementById('x-sedes');if(!w)return;var fs=w.querySelectorAll('.v495s');
 [].forEach.call(fs,function(f,i){f.setAttribute('data-v495i',i);var lg=f.querySelector('legend');if(lg)lg.textContent='Sede '+(i+2);var q=f.querySelector('[data-v495="quitar"]');if(q)q.setAttribute('aria-label','Quitar la sede '+(i+2))});
 var a=w.querySelector('[data-v495="agregar"]');if(a)a.hidden=fs.length>=MAX}
/* la tienda que se edita (Editar tienda) o ninguna (Crea tu tienda) */
function tiendaDe(m){if(!m.querySelector('[data-act="saveEditShop"]'))return null;try{return S.stores.find(function(x){return x.id===cur})||null}catch(e){return null}}
function poner(){var m=document.querySelector('#ov > .modal');if(!m||m.querySelector('#x-sedes'))return;
 if(!m.querySelector('[data-act="saveShop"],[data-act="saveEditShop"]'))return;var r=m.querySelector('#x-ref');if(!r)return;
 r.insertAdjacentHTML('afterend',bloque(qhSedes(tiendaDe(m))));[].forEach.call(m.querySelectorAll('.v495s'),zonaSel);numera()}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-v495]');if(!b)return;var w=document.getElementById('x-sedes');if(!w||!w.contains(b))return;e.preventDefault();
 if(b.getAttribute('data-v495')==='agregar'){var l=w.querySelector('.v495l'),n=l.querySelectorAll('.v495s').length;if(n>=MAX)return;
  l.insertAdjacentHTML('beforeend',sedeHTML(n));var f=l.lastElementChild;zonaSel(f);numera();var i=f.querySelector('input');if(i)i.focus()}
 else{var f2=b.closest('.v495s');if(f2){f2.remove();numera();var a=w.querySelector('[data-v495="agregar"]');if(a&&!a.hidden)a.focus()}}});
document.addEventListener('change',function(e){var s=e.target;if(!s||!s.hasAttribute||!s.hasAttribute('data-v495z'))return;var f=s.closest('.v495s'),i=f&&f.querySelector('[data-v495k="zone"]');if(!i)return;
 if(s.value==='@otro'){i.hidden=false;i.value='';i.focus()}else{i.hidden=true;i.value=s.value}});
/* lo que se guarda: readHours (09-rateform.js) lo suma a la tienda, al crearla y al editarla */
function lee(){var w=document.getElementById('x-sedes');if(!w)return null;return [].map.call(w.querySelectorAll('.v495s'),function(f){var o={};
 [].forEach.call(f.querySelectorAll('[data-v495k]'),function(i){o[i.getAttribute('data-v495k')]=i.value});return limpia(o)}).filter(Boolean).slice(0,MAX)}
window.sedesRead=function(){var l=lee();return l?{sedes:l}:{}};
/* antes de guardar: cada sede necesita dirección o barrio, y si tiene número, que esté completo (si no, no se guarda) */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-act="saveShop"],[data-act="saveEditShop"]');if(!b)return;
 var w=document.getElementById('x-sedes');if(!w)return;var fs=w.querySelectorAll('.v495s'),msg='',foco=null;
 for(var i=0;i<fs.length&&!msg;i++){var g=function(k){return (fs[i].querySelector('[data-v495k="'+k+'"]')||{value:''}).value.trim()},vacia=!g('n')&&!g('zone')&&!g('addr')&&!g('ref')&&!g('tel');if(vacia)continue;
  if(!g('addr')&&!g('zone')){msg='Sede '+(i+2)+': escribe la dirección o elige el barrio (o quita esa sede).';foco=fs[i].querySelector('[data-v495k="addr"]')}
  else if(g('tel')&&g('tel').replace(/\D/g,'').length<7){msg='Sede '+(i+2)+': el número de contacto está incompleto.';foco=fs[i].querySelector('[data-v495k="tel"]')}}
 if(!msg)return;e.stopPropagation();e.preventDefault();
 try{if(window.qhPasos)qhPasos.ver('#x-sedes')}catch(x){}var er=document.getElementById('err');if(er)er.textContent=msg;if(foco)try{foco.focus()}catch(x){}},true);
/* ficha de la tienda (v337): una fila por sede, con su teléfono */
var fmt=function(d){d=String(d||'').replace(/\D/g,'');if(d.length===12&&d.slice(0,2)==='57')d=d.slice(2);return d.length===10?{h:'+57'+d,t:d.slice(0,3)+' '+d.slice(3,6)+' '+d.slice(6)}:{h:d,t:d}};
window.sedesRows=function(s,row,ic){var l=qhSedes(s);return l.map(function(x,i){var t=x.tel?fmt(x.tel):null;
 return row(ic,E(x.n||'Sede '+(i+2)),'<div class="si-t">'+E(x.addr||x.zone)+'</div>'+(x.addr&&x.zone?'<small>Barrio '+E(x.zone)+'</small>':'')+(x.ref?'<small>'+E(x.ref)+'</small>':'')+
  (t?'<a class="si-t v495tel" href="tel:'+E(t.h)+'">Tel. '+E(t.t)+'</a>':''))}).join('')};
var pend=0;new MutationObserver(function(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;try{poner()}catch(e){}})}).observe(document.documentElement,{childList:true,subtree:true});
document.head.insertAdjacentHTML('beforeend','<style id="v495-css">.v495{margin:10px 0 4px}.v495t{font-weight:700;margin:0 0 2px}.v495t small{font-weight:400;opacity:.7}.v495d{margin:0 0 8px}'+
 '.v495s{position:relative;border:1px solid var(--line2,#d2d2d7);border-radius:14px;padding:6px 12px 12px;margin:0 0 10px;min-width:0}.v495s legend{font-weight:700;padding:0 6px}'+
 '.v495x{position:absolute;top:-4px;right:10px;background:var(--card,#fff);border:1px solid var(--line2,#d2d2d7);border-radius:999px;padding:4px 12px;font:inherit;font-size:13px;color:inherit;cursor:pointer;min-height:32px}'+
 '.v495s select,.v495s input{width:100%}.v495a{width:100%}.si-v .v495tel{display:inline-block;margin-top:2px}</style>');
})();
