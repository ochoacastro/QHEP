/* v516: «POSTULAR A ESTE EMPLEO». Pedido por la dueña (1 de diciembre de 2026) con capturas de una app de avisos.
   - En los avisos de «Ofrezco empleo», el botón «WhatsApp» de la tarjeta se cambia por «Postular a este empleo» y, al lado, el botón
     para guardar el aviso (favoritos, data-act="fav", k="com"; 04-cdf.js ahora los muestra en Favoritos).
   - Al tocarlo sale «Elige cómo postular»: el aviso (inicial, título, barrio y «Vigente hasta») y las opciones
     «Postular por WhatsApp» (con el número), «Llamar al anunciante» y, si el aviso dice «al correo …», «Enviar hoja de vida por correo».
     El WhatsApp sale con el mensaje «Hola, quiero postularme al empleo «…» que vi en Mi Pradera.».
   Los avisos de «Busco empleo» siguen con su botón de WhatsApp. Envuelve comCard después de la v515.
   Para quitarlo: borrar este archivo y v516-postular-empleo.css de src/orden.json. */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var I=function(p){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'};
var IC={env:I('<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>'),gua:I('<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>'),
 wa:I('<path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 9.5c.3 2.4 2.6 4.8 5 5.2l1.2-1.3 2 1-.5 1.6c-3.6.4-8.6-4.6-8.2-8.2l1.6-.5 1 2z"/>'),
 tel:I('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
 mail:I('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>'),fl:I('<path d="m9 18 6-6-6-6"/>'),
 pin:I('<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>'),cal:I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>')};
function tel(w){var d=String(w||'').replace(/\D/g,'').slice(-10);return d.length===10?d:''}
function telTxt(d){return d?d.slice(0,3)+' '+d.slice(3,6)+' '+d.slice(6):''}
function correo(a){var m=String(a.text||'').match(/al correo\s+([^\s·,]+@[^\s·,]+\.[A-Za-z]{2,})/i);return m?m[1]:''}
function guardado(id){try{return isFav('com',id)}catch(e){return false}}
function envolver(){if(typeof comCard!=='function'||comCard._v516||!comCard._v515)return;var f0=comCard;
 var w=function(a,k){var h=f0.apply(this,arguments);try{if(!a||a.cat!=='emp'||a.op!=='oemp')return h;var id=E(a.id),g=guardado(a.id);
  return h.replace(/<button class="btn wa" data-act="cmxWa" data-id="[^"]*">WhatsApp<\/button>/,'<button type="button" class="btn v516p" data-v516="'+id+'">'+IC.env+'Postular a este empleo</button><button type="button" class="btn ghost v516g" data-act="fav" data-k="com" data-id="'+id+'" aria-pressed="'+g+'" aria-label="'+(g?'Quitar de guardados':'Guardar este aviso')+'">'+IC.gua+'</button>')}catch(e){return h}};
 w._v516=1;w._v515=1;window.comCard=w;try{comCard=w}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',envolver);else envolver();
window.addEventListener('load',function(){setTimeout(envolver,0)});
function hoja(a){var t=tel(a.wa),m=correo(a),MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],d=a.exp?new Date(a.exp):null;
 var em=(String(a.text||'').match(/^Empresa:\s*(.+)$/m)||[])[1],ini=E((String(em||a.owner||'M').trim().charAt(0)||'M').toUpperCase())/* la inicial de la empresa, como en el afiche (v515) */,op=function(cl,act,ic,b,s){return '<button type="button" class="v516o '+cl+'" data-v516o="'+act+'">'+ic+'<span><b>'+b+'</b>'+(s?'<small>'+E(s)+'</small>':'')+'</span>'+IC.fl+'</button>'};
 modal('<div class="v516h"><span class="v516i">'+ini+'</span><h2>'+E(a.title||'Empleo')+'</h2>'+(a.zone?'<p>'+IC.pin+E(a.zone)+', Pradera</p>':'')+(d&&!isNaN(d)?'<p>'+IC.cal+'Vigente hasta el '+d.getDate()+' de '+MES[d.getMonth()]+' de '+d.getFullYear()+'</p>':'')+'</div>'+
  '<h3 class="v516t">Elige cómo postular</h3><div class="v516l" data-v516id="'+E(a.id)+'">'+(t?op('wa','wa',IC.wa,'Postular por WhatsApp',telTxt(t))+op('tel','tel',IC.tel,'Llamar al anunciante',telTxt(t)):'')+(m?op('mail','mail',IC.mail,'Enviar hoja de vida por correo',m):'')+
  (!t&&!m?'<p class="muted">Este aviso no tiene un número ni un correo para postular.</p>':'')+'</div><div class="row" style="margin-top:12px"><button type="button" class="btn ghost" data-act="close">Cerrar</button></div>')}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-v516],[data-v516o]');if(!b)return;e.preventDefault();
 var id=b.dataset.v516||(b.closest('[data-v516id]')||{dataset:{}}).dataset.v516id,a=((typeof QH!=='undefined'&&QH.COM)||[]).find(function(x){return x.id===id});if(!a)return;
 if(b.dataset.v516)return hoja(a);var k=b.dataset.v516o,t=tel(a.wa);
 if(k==='wa'){try{closeModal(1)}catch(x){}waOpen(a.wa,'Hola, quiero postularme al empleo «'+a.title+'» que vi en Mi Pradera.')}
 else if(k==='tel'&&t){location.href='tel:+57'+t}
 else if(k==='mail'){location.href='mailto:'+correo(a)+'?subject='+encodeURIComponent('Postulación: '+(a.title||'empleo'))+'&body='+encodeURIComponent('Hola, quiero postularme al empleo «'+a.title+'» que vi en Mi Pradera. Adjunto mi hoja de vida.')}});
})();
