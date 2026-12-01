/* v508: ESTADÍSTICAS PARA EL COMERCIANTE. Recomendación aceptada por la dueña (1 de diciembre de 2026): que cada negocio vea que
   Mi Pradera le trae clientes.
   - Se cuenta por tienda y por día (Firestore vistas/<id de la tienda>_<AAAAMMDD>, campos v, w, l; reglas v57):
       v = personas que vieron la tienda o uno de sus productos,
       w = personas que le escribieron por WhatsApp (cualquier botón: pedir, preguntar, la ficha…),
       l = personas que la llamaron (enlaces tel: en la tienda).
     Cada persona cuenta una vez al día por tienda (se recuerda en este navegador), así que son personas, no toques.
     No se cuentan el dueño (sus tiendas, S.mine) ni el administrador.
   - El dueño ve en su tienda, arriba de la ficha, la tarjeta «Tu tienda en los últimos 7 días» (personas que la vieron, que te
     escribieron y que te llamaron, y las de hoy). El administrador ve la misma tarjeta en cualquier tienda.
   WhatsApp se cuenta envolviendo window.open (todos los botones de WhatsApp pasan por ahí, también v490) y los enlaces
   wa.me/tel: con un clic. Para quitarlo: borrar este archivo de src/orden.json (los conteos guardados quedan). */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var pad=function(n){return String(n).padStart(2,'0')};
function dia(t){var d=new Date(t==null?Date.now():t);return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())}
function db(){return firebase.firestore()}
function esAdmin(){try{return (typeof MODE!=='undefined'&&MODE==='admin')||(typeof adm!=='undefined'&&!!adm)}catch(e){return false}}
function propia(sid){try{return (S.mine||[]).includes(sid)}catch(e){return false}}
var MEM={};
function yaContado(k){if(MEM[k])return true;try{if(localStorage.getItem(k))return true}catch(e){}return false}
function marcar(k){MEM[k]=1;try{localStorage.setItem(k,'1')}catch(e){}}
/* suma 1 a v, w o l de la tienda, una vez al día por persona */
function suma(sid,k){if(!sid||esAdmin()||propia(sid))return;var d=dia(),m='qh_st_'+k+'_'+sid+'_'+d;if(yaContado(m))return;marcar(m);
 try{var o={};o[k]=firebase.firestore.FieldValue.increment(1);db().collection('vistas').doc(sid+'_'+d).set(o,{merge:true}).catch(function(){})}catch(e){}
 /* limpia marcas de días anteriores (una vez por carga) */
 if(!suma._l){suma._l=1;try{Object.keys(localStorage).forEach(function(x){if(/^qh_st_/.test(x)&&x.slice(-8)!==d)localStorage.removeItem(x)})}catch(e){}}}
window.qhStSuma=suma;/* para las pruebas */
var dig=function(t){var s=String(t||'').replace(/\D/g,'');if(s.length===12&&s.slice(0,2)==='57')s=s.slice(2);return s.slice(-10)};
function tiendaDeTel(t){var n=dig(t);if(n.length<7)return '';var S0=null;try{S0=S.stores}catch(e){return ''}
 var tels=function(s){var l=[s.wa,s.wa2];try{(s.sedes||[]).forEach(function(x){l.push(x&&x.tel)})}catch(e){}return l.map(dig)};
 try{if((view==='store'||view==='prod')&&cur){var c=S0.find(function(s){return s.id===cur});if(c&&tels(c).indexOf(n)>=0)return c.id}}catch(e){}
 var h=S0.find(function(s){return tels(s).indexOf(n)>=0});return h?h.id:''}
/* WhatsApp: todos los botones abren wa.me con window.open */
var abrir=window.open;window.open=function(u){try{var m=/^https:\/\/(?:wa\.me|api\.whatsapp\.com\/send\?phone=)\/?(\d{7,15})/.exec(String(u||''));if(m)suma(tiendaDeTel(m[1]),'w')}catch(e){}return abrir.apply(this,arguments)};
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="https://wa.me/"],a[href^="tel:"]');if(!a)return;var h=a.getAttribute('href')||'';
 if(/^tel:/.test(h)){var s=tiendaDeTel(h.slice(4));if(s)suma(s,'l')}else{var m=/wa\.me\/(\d{7,15})/.exec(h);if(m)suma(tiendaDeTel(m[1]),'w')}},true);
/* visitas: al abrir una tienda o uno de sus productos */
var ultima='';
function visita(){try{if((view==='store'||view==='prod')&&cur){var k=view+cur;if(k!==ultima){ultima=k;suma(cur,'v')}}else ultima=''}catch(e){}}
/* tarjeta del dueño (y del administrador) */
var CACHE={};
function leer(sid){var c=CACHE[sid];if(c&&Date.now()-c.t<60000)return c.p;
 var hoy=new Date(),ids=[];for(var i=0;i<7;i++){var d=new Date(hoy.getFullYear(),hoy.getMonth(),hoy.getDate()-i);ids.push(sid+'_'+dia(d))}
 var p=Promise.all(ids.map(function(id){return db().collection('vistas').doc(id).get().then(function(s){return s.exists?(s.data()||{}):{}}).catch(function(){return null})})).then(function(l){
  if(l.every(function(x){return x===null}))return null;var t={v:0,w:0,l:0},h=l[0]||{};l.forEach(function(x){x=x||{};['v','w','l'].forEach(function(k){t[k]+=Number(x[k])||0})});return {t:t,h:{v:Number(h.v)||0,w:Number(h.w)||0,l:Number(h.l)||0}}});
 CACHE[sid]={t:Date.now(),p:p};return p}
var SV=function(d){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'};
var IC={v:SV('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),w:SV('<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>'),l:SV('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>')};
function num(n,uno,var_){return '<b>'+n+'</b><span>'+(n===1?uno:var_)+'</span>'}
function tarjeta(r,adm){if(!r)return '<p class="v508e">Las estadísticas todavía no están disponibles. Vuelve a intentarlo más tarde.</p>';var t=r.t,h=r.h;
 return '<div class="v508g">'+
  '<div class="v508n">'+IC.v+num(t.v,'persona vio tu tienda','personas vieron tu tienda')+'</div>'+
  '<div class="v508n">'+IC.w+num(t.w,'te escribió por WhatsApp','te escribieron por WhatsApp')+'</div>'+
  '<div class="v508n">'+IC.l+num(t.l,'te llamó','te llamaron')+'</div></div>'+
  '<p class="v508h">Hoy: '+h.v+' '+(h.v===1?'visita':'visitas')+' · '+h.w+' WhatsApp · '+h.l+' '+(h.l===1?'llamada':'llamadas')+'</p>'+
  (t.v+t.w+t.l===0?'<p class="v508h">Comparte el enlace de tu tienda por WhatsApp y en tus redes para que te encuentren más vecinos.</p>':'')}
function poner(){var app=document.getElementById('app');if(!app)return;
 if(typeof view==='undefined'||view!=='store'||!cur){return}
 var adm=esAdmin();if(!propia(cur)&&!adm)return;
 if(app.querySelector('.v508[data-sid="'+cur+'"]'))return;
 var ancla=app.querySelector('.sinfo');if(!ancla)return;var sid=cur;
 var s=document.createElement('section');s.className='v508';s.setAttribute('data-sid',sid);s.setAttribute('aria-label','Estadísticas de la tienda');
 s.innerHTML='<h3>'+(adm&&!propia(sid)?'Esta tienda':'Tu tienda')+' en los últimos 7 días</h3><p class="v508h">Cargando…</p>';
 ancla.parentNode.insertBefore(s,ancla);
 leer(sid).then(function(r){if(!s.isConnected)return;s.innerHTML='<h3>'+(adm&&!propia(sid)?'Esta tienda':'Tu tienda')+' en los últimos 7 días</h3>'+tarjeta(r,adm)})}
var pend=0;function luego(){if(pend)return;pend=requestAnimationFrame(function(){pend=0;visita();try{poner()}catch(e){}})}
function arrancar(){var a=document.getElementById('app');if(!a)return;new MutationObserver(function(l){for(var i=0;i<l.length;i++){var t=l[i].target;if(t.closest&&t.closest('.v508'))continue;luego();return}}).observe(a,{childList:true,subtree:true});luego()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar);else arrancar();
document.head.insertAdjacentHTML('beforeend','<style id="v508-css">.v508{margin:0 0 14px;padding:14px 16px;border-radius:18px;background:var(--card,#fff);border:1px solid var(--line,#e3e3e8)}.v508 h3{margin:0 0 10px;font-size:17px}'+
 '.v508g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.v508n{display:grid;justify-items:start;align-content:start;gap:2px;padding:10px;border-radius:14px;background:var(--soft,#f2f2f4);min-width:0}'+
 '.v508n svg{width:20px;height:20px;color:var(--rio,#0071e3)}.v508n b{font-size:24px;line-height:1.1}.v508n span{font-size:12px;line-height:1.25;opacity:.8;overflow-wrap:anywhere}'+
 '.v508h{margin:8px 0 0;font-size:13px;opacity:.8}.v508e{margin:0;font-size:14px;opacity:.8}</style>');
})();
