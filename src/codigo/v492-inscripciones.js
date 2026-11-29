/* v492: INSCRIPCIONES DE TIENDAS en el panel del administrador (pestaña «Inscripciones»).
   Los negocios llenan mipradera.com.co/inscribir (inscribir.html) y queda en Firestore inscripciones/<uid> (reglas v54).
   Aquí el administrador ve cada inscripción y con «Crear tienda y cuenta»:
     1. crea la cuenta de la persona (correo y una clave generada) con la conexión aparte de Firebase «sms» (authB, la misma del
        registro), así la sesión del administrador no cambia; le pone su nombre y teléfono (perfil v261) y le manda el correo
        para confirmar su dirección. Si el correo ya tiene cuenta, la tienda queda a nombre de esa cuenta (por su ownerKey) y no
        se crea clave;
     2. sube el logo y las fotos a R2 con su sesión (r2up) y crea la tienda con sus datos (id «b»+uid de la cuenta nueva: es su
        tienda gratis), en la subcategoría que elija el administrador, con los festivos (v492-festivos.js);
     3. marca la inscripción como creada (borra de ella las imágenes ya subidas) y deja listo el mensaje de WhatsApp con el correo
        y la clave. La clave no se guarda en ningún lado: si se pierde, la persona usa «Olvidé mi clave».
   Cada inscripción se ve como una tarjeta con bloques (Contacto, El negocio, Dirección, Horario, Domicilios y pagos, Redes,
   Logo y fotos), en tres grupos: Por crear, Tiendas creadas y Descartadas. «Descartar» la deja como descartada; «Eliminar
   tarjeta» la borra cuando la tienda ya está lista (la tienda no se borra). Engancha en admView (11-profilemodal.js): ADI.ins, la pestaña y el
   cuerpo. Si algo falla, borra este archivo de src/orden.json: la pestaña desaparece (los llamados revisan que exista). */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var IMG_RE=/^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/;/* las reglas solo miden el tamaño: aquí se revisa el formato */
var L=[],ok=false,un=null;
function isAdm(){try{return typeof adm!=='undefined'&&!!adm}catch(e){return false}}
function db(){return firebase.firestore()}
function listen(){if(un||!isAdm())return;try{un=db().collection('inscripciones').orderBy('act','desc').limit(150).onSnapshot(function(s){L=[];s.forEach(function(x){L.push(Object.assign({},x.data(),{id:x.id}))});ok=true;redraw()},function(){un=null;ok=true;L=[];redraw()})}catch(e){}}
function redraw(){try{if(view==='admin'&&!document.getElementById('ov'))render(true)}catch(e){}}
setInterval(function(){if(!un&&isAdm())listen()},4000);
function nuevas(){return L.filter(function(x){return (x.estado||'nueva')==='nueva'})}
window.admInsN=function(){listen();return nuevas().length};
var DL=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
function hTx(t){try{return typeof hhmm==='function'?hhmm(t):t}catch(e){return t}}
/* «0=08:00-12:00,14:00-18:00;5=08:00-13:00» → {0:'08:00-12:00,14:00-18:00',5:'08:00-13:00'} (el formato hrs de la tienda) */
function hrsDe(hor){var o={};String(hor||'').split(';').forEach(function(p){var m=/^([0-6])=(\d\d:\d\d-\d\d:\d\d(?:,\d\d:\d\d-\d\d:\d\d)?)$/.exec(p.trim());if(m)o[m[1]]=m[2]});return o}
function horTx(hor){var h=hrsDe(hor);return Object.keys(h).sort().map(function(k){return DL[k]+': '+h[k].split(',').map(function(r){var x=r.split('-');return hTx(x[0])+' a '+hTx(x[1])}).join(' y ')})}
var PAYN={cash:'Efectivo',bre:'Bre-B',nequi:'Nequi',card:'Tarjeta de crédito',debit:'Tarjeta débito',siste:'Sistecrédito'};
var DOMN={si:'Sí, hace domicilios',recoger:'Solo recoger en el negocio',convenir:'A convenir'};
function festTx(x){return x.fest==='si'?'Abre con su horario normal':x.fest==='no'?'No abre':x.fest==='hasta'?'Abre hasta las '+hTx(x.festH):''}
function fecha(t){try{return new Date(t).toLocaleString('es-CO',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}catch(e){return ''}}
function tel10(t){var d=String(t||'').replace(/\D/g,'');if(d.length===12&&d.slice(0,2)==='57')d=d.slice(2);return d}
function waUrl(t,msg){var d=tel10(t);return 'https://wa.me/'+(d.length===10?'57'+d:d)+(msg?'?text='+encodeURIComponent(msg):'')}
var IC={tienda:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18l-1.5-5h-15z"/><path d="M3 9v1.5a2.25 2.25 0 0 0 9 0 2.25 2.25 0 0 0 9 0V9"/><path d="M5 13v7h14v-7"/><path d="M10 20v-4h4v4"/></svg>',
 tel:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
 bolsa:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/></svg>',
 pin:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>',
 reloj:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
 moto:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
 red:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20"/></svg>',
 foto:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>'};
function fila(k,v){return v?'<div class="inr"><dt>'+E(k)+'</dt><dd>'+v+'</dd></div>':''}
/* un bloque de la tarjeta con su ícono y su título; si no tiene nada, no sale */
function blq(ic,t,filas){return filas?'<section class="insb2"><h4>'+IC[ic]+'<span>'+E(t)+'</span></h4><dl>'+filas+'</dl></section>':''}
function tarjeta(x){var est=x.estado||'nueva',r=x.redes||{},hs=horTx(x.hor),fotos=(x.fotos||[]).filter(function(f){return IMG_RE.test(f)}),logo=IMG_RE.test(x.logo||'')?x.logo:'';
 var cat=x.subOtra?E(x.grupo||'')+' › Otra: <b>'+E(x.subOtra)+'</b>':x.sub?E(x.grupo||'')+' › '+E(x.sub):E(x.grupo||'');
 var dom=E(DOMN[x.dom]||'')+(x.dom==='si'&&x.domG==='free'?' · gratis':x.dom==='si'&&x.domG==='paid'?' · con costo'+(x.domC?' de $ '+(+x.domC).toLocaleString('es-CO'):''):'');
 var EST={nueva:['Nueva','n'],creada:['Tienda creada','c'],descartada:['Descartada','d']}[est]||['Nueva','n'];
 return '<article class="insk insk-'+EST[1]+'" data-insk="'+E(x.id)+'">'+
  '<header class="insk-h"><span class="insk-l">'+(logo?'<img src="'+logo+'" alt="">':IC.tienda)+'</span><span class="insk-t"><b>'+E(x.negocio||'(sin nombre)')+'</b><small>'+E(x.nombre||'')+' · '+E(fecha(x.act||x.ts))+'</small></span><em class="insk-e">'+EST[0]+'</em></header>'+
  (est==='creada'?'<p class="insk-ok">La tienda ya está lista. Cuando ya no necesites esta tarjeta, elimínala: la tienda no se borra.</p>':'')+
  '<div class="insk-g">'+
   blq('tel','Contacto',fila('Dueño o representante',E(x.nombre))+fila('Correo',E(x.correo))+fila('WhatsApp','<a href="'+E(waUrl(x.tel))+'" target="_blank" rel="noopener">'+E(x.tel)+'</a>')+fila('Otro teléfono',E(x.tel2)))+
   blq('bolsa','El negocio',fila('Descripción',E(x.desc))+fila('Categoría pedida',cat))+
   blq('pin','Dirección',fila('Barrio',E(x.zona))+fila('Dirección',E(x.dir))+fila('Referencia',E(x.ref)))+
   blq('reloj','Horario',(hs.length?'<div class="inr"><dd>'+hs.map(E).join('<br>')+'</dd></div>':'')+fila('Festivos',E(festTx(x))))+
   blq('moto','Domicilios y pagos',fila('Domicilios',dom)+fila('Medios de pago',(x.pagos||[]).map(function(p){return E(PAYN[p]||p)}).join(', ')))+
   blq('red','Redes sociales',['ig','fb','tt','web'].map(function(k){return r[k]?fila({ig:'Instagram',fb:'Facebook',tt:'TikTok',web:'Web'}[k],E(r[k])):''}).join(''))+
  '</div>'+
  (logo||fotos.length?'<section class="insb2"><h4>'+IC.foto+'<span>Logo y fotos</span></h4><div class="insimg">'+(logo?'<figure><img src="'+logo+'" alt="Logo de '+E(x.negocio)+'"><figcaption>Logo</figcaption></figure>':'')+fotos.map(function(f,i){return '<figure><img src="'+f+'" alt="Foto '+(i+1)+' de '+E(x.negocio)+'"><figcaption>Foto '+(i+1)+'</figcaption></figure>'}).join('')+'</div></section>':'')+
  '<div class="insk-a">'+
  (est==='nueva'?'<button type="button" class="btn pink" data-insc="crear" data-id="'+E(x.id)+'">Crear tienda y cuenta</button><a class="btn ghost" href="'+E(waUrl(x.tel))+'" target="_blank" rel="noopener">Escribir por WhatsApp</a><button type="button" class="btn ghost" data-insc="descartar" data-id="'+E(x.id)+'">Descartar</button><button type="button" class="btn ghost" data-insc="borrar" data-id="'+E(x.id)+'">Eliminar</button>':
   est==='creada'?(x.sid?'<button type="button" class="btn ghost" data-insc="ver" data-id="'+E(x.id)+'">Ver la tienda</button>':'')+'<button type="button" class="btn pink" data-insc="borrar" data-id="'+E(x.id)+'">Eliminar tarjeta</button>':
   '<button type="button" class="btn ghost" data-insc="borrar" data-id="'+E(x.id)+'">Eliminar tarjeta</button>')+
  '</div></article>'}
function grupo(t,l,vacio,nota){return '<div class="cg insg"><h3>'+E(t)+' ('+l.length+')</h3>'+(nota&&l.length?'<p class="muted">'+nota+'</p>':'')+(l.length?'<div class="inskl">'+l.map(tarjeta).join('')+'</div>':'<p class="muted">'+vacio+'</p>')+'</div>'}
window.admInsHTML=function(){listen();var de=function(e){return L.filter(function(x){return (x.estado||'nueva')===e})},link=location.origin+'/inscribir',c=de('creada'),d=de('descartada');
 return '<div class="cg"><h3>Inscripciones de tiendas</h3><p class="muted">Cada tarjeta es un negocio que llenó el formulario de inscripción. Toca «Crear tienda y cuenta»: se crea la cuenta con una clave, la tienda con sus datos y sus fotos, y te queda el mensaje listo para enviarle por WhatsApp. Cuando la tienda ya esté lista, elimina su tarjeta.</p>'+
  '<p class="muted">Enlace del formulario: <a href="'+E(link)+'" target="_blank" rel="noopener">'+E(link.replace(/^https?:\/\//,''))+'</a> <button type="button" class="btn ghost" data-insc="copiar" data-v="'+E(link)+'">Copiar enlace</button></p></div>'+
  (!ok?'<div class="cg"><p class="muted">Cargando…</p></div>':
   grupo('Por crear',nuevas(),'No hay inscripciones nuevas. Si alguien la envió y no aparece, publica las reglas v54 de Firestore.')+
   (c.length?grupo('Tiendas creadas',c,'','Ya tienen su tienda en Mi Pradera. Elimina cada tarjeta cuando la tienda esté lista.'):'')+
   (d.length?grupo('Descartadas',d,''):''))};

/* ---------- crear la tienda y la cuenta ---------- */
/* clave fácil de dictar: dos sílabas, otras dos y cuatro números («Mola-Teri-4821») */
function clave(){var C='bcdfgjklmnprstvz',V='aeiou',r=new Uint32Array(12);crypto.getRandomValues(r);var i=0,s=function(){return C[r[i++]%C.length]+V[r[i++]%V.length]},w=function(){var x=s()+s();return x[0].toUpperCase()+x.slice(1)};
 var a=w(),b=w();return a+'-'+b+'-'+String(1000+r[8]%9000)}
var CUR=null;/* la inscripción que se está creando: {x, cat, pw} */
function crearModal(x){var sub=x.sub&&CATS.some(function(c){return c[0]===x.sub})?x.sub:'';CUR={x:x,cat:sub,pw:clave()};
 var pide=x.subOtra?'Pidió una subcategoría nueva: <b>'+E(x.subOtra)+'</b>'+(x.grupo?' (grupo '+E(x.grupo)+')':'')+'. Si la quieres, créala en Categorías y vuelve; si no, elige la más parecida.':x.sub&&!sub?'Pidió «'+E(x.sub)+'», que ya no existe. Elige la más parecida.':x.grupo&&!x.sub?'Pidió el grupo «'+E(x.grupo)+'» sin subcategoría.':'';
 modal('<h2>Crear tienda y cuenta</h2><p class="muted">Para <b>'+E(x.negocio)+'</b>, de '+E(x.nombre)+'.</p>'+
  '<label for="ic-name">Nombre de la tienda</label><input id="ic-name" type="text" maxlength="40" value="'+E(x.negocio)+'">'+
  '<label for="ic-desc">Descripción corta</label><input id="ic-desc" type="text" maxlength="80" value="'+E(x.desc)+'">'+
  '<label>Subcategoría</label>'+(pide?'<p class="muted">'+pide+'</p>':'<p class="muted">Elígela según lo que vende la tienda (descripción y fotos).</p>')+'<div class="row" id="ic-cats">'+catGroupedHTML(CATSA(),function(c){return '<button type="button" class="chip" data-inscat="'+E(c[0])+'" style="--c:'+c[2]+'" aria-pressed="'+(c[0]===sub)+'">'+E(c[0])+'</button>'},1)+'</div>'+
  '<label for="ic-mail">Correo de la cuenta</label><input id="ic-mail" type="email" maxlength="100" value="'+E(x.correo)+'">'+
  '<label for="ic-pw">Clave para entrar</label><div class="row"><input id="ic-pw" type="text" maxlength="40" value="'+E(CUR.pw)+'" style="flex:1;min-width:160px;font-family:ui-monospace,Menlo,monospace" autocomplete="off" spellcheck="false"><button type="button" class="btn ghost" data-insc="otra">Otra clave</button></div>'+
  '<p class="muted">La persona entra con este correo y esta clave. Antes de entrar debe confirmar el correo con el enlace que le llega. La clave no se guarda: cópiala o envíala por WhatsApp en el siguiente paso.</p>'+
  '<p class="err" id="err"></p><div class="row" style="margin-top:8px"><button type="button" class="btn pink" data-insc="hacer">Crear tienda y cuenta</button><button type="button" class="btn ghost" data-act="close">Cancelar</button></div>');
 if(sub){var b=document.querySelector('[data-inscat="'+CSS.escape(sub)+'"]');if(b){var d=b.closest('details');if(d)d.open=true}}}
function paso(t){var e=document.getElementById('err');if(e){e.style.color='inherit';e.textContent=t}}
function falla(t){var e=document.getElementById('err');if(e){e.style.color='';e.textContent=t}document.querySelectorAll('[data-insc="hacer"],[data-act="close"]').forEach(function(b){b.disabled=false})}
function errCuenta(c){return c==='auth/invalid-email'?'El correo no es válido. Corrígelo.':c==='auth/weak-password'?'La clave es muy corta (mínimo 6 letras o números).':c==='auth/network-request-failed'?'Sin conexión. Revisa tu internet e intenta de nuevo.':c==='auth/too-many-requests'?'Demasiados intentos. Espera unos minutos.':c==='auth/operation-not-allowed'?'En Firebase no está activado entrar con correo y clave.':'No se pudo crear la cuenta ('+(c||'error')+').'}
async function hacer(){if(!CUR)return;var x=CUR.x,name=document.getElementById('ic-name').value.trim().replace(/\s+/g,' '),desc=document.getElementById('ic-desc').value.trim().replace(/\s+/g,' '),
  em=document.getElementById('ic-mail').value.trim().toLowerCase(),pw=document.getElementById('ic-pw').value.trim();
 if(!name)return falla('Escribe el nombre de la tienda.');if(desc.length<3)return falla('Escribe una descripción corta.');if(!CUR.cat)return falla('Elige la subcategoría de la tienda.');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em))return falla('Revisa el correo de la cuenta.');if(pw.length<6)return falla('La clave debe tener al menos 6 letras o números.');
 document.querySelectorAll('[data-insc="hacer"],[data-act="close"]').forEach(function(b){b.disabled=true});
 /* 1. la cuenta, con la conexión aparte (la sesión del administrador no cambia) */
 var nuid='',existe=false,a=null,tel=tel10(x.tel);paso('Creando la cuenta…');
 try{a=await authB();var c=await a.createUserWithEmailAndPassword(em,pw);nuid=c.user.uid;
  try{await c.user.updateProfile({displayName:JSON.stringify({n:String(x.nombre||'').slice(0,30),e:em,w:tel})})}catch(e){}
  try{a.languageCode='es';await c.user.sendEmailVerification()}catch(e){}}
 catch(e){var code=e&&e.code||'';if(code!=='auth/email-already-in-use'){try{a&&await a.signOut()}catch(_){}return falla(errCuenta(code))}
  if(!await askC('Ya existe una cuenta con el correo '+em+'. ¿Creo la tienda a nombre de esa cuenta? La persona entra con la clave que ya tiene (o con «Olvidé mi clave»).','Sí, crear la tienda'))return falla('No se creó nada. Puedes cambiar el correo.');
  existe=true}
 try{a&&await a.signOut()}catch(e){}
 /* 2. el logo y las fotos a R2 (si alguna no sube, la tienda se crea sin ella y queda en la inscripción) */
 paso('Subiendo el logo y las fotos…');var logo='',gal=[],quedan=[],up=async function(d){if(!IMG_RE.test(d||''))return '';var u=await r2up(d);return /^https:\/\//.test(u)?u:''};
 if(x.logo){logo=await up(x.logo);if(!logo&&IMG_RE.test(x.logo)&&x.logo.length<60000)logo=x.logo;/* si R2 falla, un logo pequeño puede ir dentro de la tienda, como antes de R2 */}
 var fs0=(x.fotos||[]).filter(function(f){return IMG_RE.test(f)});for(var i=0;i<fs0.length;i++){var u=await up(fs0[i]);if(u)gal.push(u);else quedan.push(fs0[i])}
 /* 3. la tienda */
 paso('Creando la tienda…');var h=hrsDe(x.hor),r=x.redes||{},soc=function(k){try{return socUrl(k,r[k]||'')}catch(e){return ''}};
 var s={id:nuid?'b'+nuid:'s'+uid(),name:name.slice(0,40),cat:CUR.cat,logo:logo,emoji:'🏪',desc:desc.slice(0,80),owner:String(x.nombre||'Vecino').slice(0,30),wa:telCO(x.tel),wa2:telCO(x.tel2||''),
  zone:String(x.zona||'').slice(0,40),age:'',days:Object.keys(h).map(Number).sort(function(p,q){return p-q}),open:'',close:'',hrs:Object.keys(h).length?h:null,addr:String(x.dir||'').slice(0,100),ref:String(x.ref||'').slice(0,120),plus:'',mapfix:false,lat:null,lng:null,
  hol:['si','no','hasta'].indexOf(x.fest)>=0?x.fest:'',holC:x.fest==='hasta'&&/^\d\d:\d\d$/.test(x.festH||'')?x.festH:'',
  delivery:x.dom==='si'?DELIV[1]:x.dom==='recoger'?DELIV[2]:x.dom==='convenir'?DELIV[3]:'',dfee:x.dom==='si'&&(x.domG==='free'||x.domG==='paid')?x.domG:'',dcost:x.dom==='si'&&x.domG==='paid'&&x.domC>0?String(Math.min(+x.domC,999999)):''/* texto, como lo espera v413 */,
  pays:(x.pagos||[]).filter(function(p){return PAYN[p]}),tags:[],social:{ig:soc('ig'),fb:soc('fb'),tt:soc('tt'),web:soc('web')},gal:gal.slice(0,3),
  ownerKey:sha256('mail:'+em),ts:Date.now(),_o:Date.now(),insc:x.id};
 if(nuid)s.ownerUid=nuid;
 try{await db().collection('stores').doc(s.id).set(JSON.parse(JSON.stringify(s)))}catch(e){return falla('Se creó la cuenta, pero no la tienda ('+(e&&e.code||'error')+'). Vuelve a tocar «Crear tienda y cuenta»: el correo ya existe y la tienda queda a nombre de esa cuenta.')}
 try{if(!S.stores.some(function(o){return o.id===s.id}))S.stores.unshift(Object.assign({products:[]},s))}catch(e){}
 /* 4. la inscripción queda como creada (sin las imágenes que ya están en R2) */
 try{var upd={estado:'creada',sid:s.id,cuenta:nuid||'',hecho:Date.now()};if(!quedan.length){upd.logo='';upd.fotos=[]}else upd.fotos=quedan;await db().collection('inscripciones').doc(x.id).update(upd)}catch(e){}
 var link='';try{link=storeUrl(s.id)}catch(e){}
 var msg='Hola '+String(x.nombre||'').split(' ')[0]+', ya creamos tu tienda «'+s.name+'» en Mi Pradera.'+(link?'\n\nTu tienda: '+link:'')+
  (nuid?'\n\nPara entrar y editarla:\n1. Abre el enlace que te llegó a '+em+' para confirmar tu correo (revisa también spam).\n2. Entra a mipradera.com.co, toca «Iniciar sesión» y escribe:\nCorreo: '+em+'\nClave: '+pw+'\n3. Después puedes cambiar la clave en Mi cuenta.':'\n\nEntra a mipradera.com.co con tu correo '+em+' y tu clave de siempre. Si no la recuerdas, toca «Olvidé mi clave».');
 CUR=null;
 modal('<h2>Tienda creada</h2><p><b>'+E(s.name)+'</b> ya está en Mi Pradera'+(nuid?' con su cuenta nueva.':', a nombre de la cuenta que ya existía.')+'</p>'+
  (nuid?'<div class="cg"><p style="margin:0">Correo: <b>'+E(em)+'</b><br>Clave: <b style="font-family:ui-monospace,Menlo,monospace">'+E(pw)+'</b></p></div><p class="muted">La clave no se guarda. Envíala ahora por WhatsApp o cópiala.</p>':'')+
  (quedan.length?'<p class="err">'+quedan.length+(quedan.length===1?' foto no se pudo subir':' fotos no se pudieron subir')+'. Siguen en la inscripción: agrégalas después en «Conoce el lugar».</p>':'')+
  '<div class="row" style="margin-top:10px"><a class="btn pink" href="'+E(waUrl(x.tel,msg))+'" target="_blank" rel="noopener">Enviar por WhatsApp</a><button type="button" class="btn ghost" data-insc="copiar" data-v="'+E(msg)+'">Copiar mensaje</button><button type="button" class="btn ghost" data-insc="vertienda" data-v="'+E(s.id)+'">Ver la tienda</button><button type="button" class="btn ghost" data-act="close">Cerrar</button></div>')}
function copiar(t){try{navigator.clipboard.writeText(t).then(function(){toast('Copiado')},function(){toast('No se pudo copiar')})}catch(e){toast('No se pudo copiar')}}
function verTienda(id){try{closeModal(1)}catch(e){}cur=id;view='store';render();scrollTo(0,0)}
document.addEventListener('click',async function(e){var b=e.target.closest&&e.target.closest('[data-insc],[data-inscat]');if(!b||!isAdm())return;
 if(b.dataset.inscat){if(!CUR)return;CUR.cat=b.dataset.inscat;document.querySelectorAll('[data-inscat]').forEach(function(c){c.setAttribute('aria-pressed',String(c===b))});return}
 var k=b.dataset.insc,x=L.find(function(o){return o.id===b.dataset.id});
 if(k==='copiar')return copiar(b.dataset.v||'');
 if(k==='otra'){var p=document.getElementById('ic-pw');if(p)p.value=clave();return}
 if(k==='hacer')return hacer();
 if(k==='vertienda')return verTienda(b.dataset.v);
 if(!x)return;
 if(k==='crear')return crearModal(x);
 if(k==='ver')return verTienda(x.sid);
 if(k==='descartar'){if(!await askC('¿Descartar la inscripción de «'+(x.negocio||'')+'»? No se crea la tienda. La persona verá que no se aprobó.','Descartar'))return;
  try{await db().collection('inscripciones').doc(x.id).update({estado:'descartada',hecho:Date.now()});toast('Inscripción descartada')}catch(_){toast('No se pudo guardar. Revisa tu internet.')}return}
 if(k==='borrar'){if(!await askC((x.estado||'nueva')==='creada'?'¿Eliminar la tarjeta de «'+(x.negocio||'')+'»? La tienda no se borra: solo se quitan estos datos de la lista.':'¿Eliminar la inscripción de «'+(x.negocio||'')+'»? Se borran sus datos y sus fotos. No se puede deshacer.','Eliminar'))return;
  try{await db().collection('inscripciones').doc(x.id).delete();toast((x.estado||'nueva')==='creada'?'Tarjeta eliminada':'Inscripción eliminada')}catch(_){toast('No se pudo eliminar. Revisa tu internet.')}}});
/* estilos de la lista (usa las clases del panel: .cg, .btn, .chip) */
var st=document.createElement('style');st.id='v492-inscripciones-css';st.textContent=
 '.inskl{display:grid;gap:14px;grid-template-columns:1fr}@media (min-width:900px){.inskl{grid-template-columns:1fr 1fr}}'+
 '.insk{--qiw:#ffffff;display:flex;flex-direction:column;gap:12px;padding:16px;border:1px solid #e3e3e8;border-radius:var(--r-m,18px);background:#fff;min-width:0}'+
 '.insk-n{border-left:5px solid #0071e3}.insk-c{border-left:5px solid #14b88a}.insk-d{opacity:.75}'+
 '.insk-h{display:flex;align-items:center;gap:12px}.insk-l{flex:none;display:grid;place-items:center;width:52px;height:52px;border-radius:14px;background:#f2f2f4;overflow:hidden}.insk-l img{width:100%;height:100%;object-fit:contain;background:var(--qiw)}'+
 '.insk-l svg,.insb2 h4 svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}'+
 '.insk-t{flex:1;min-width:0;display:flex;flex-direction:column}.insk-t b{font-size:18px;line-height:1.2;overflow-wrap:anywhere}.insk-t small{color:#6e6e73;font-size:14px}'+
 '.insk-e{flex:none;padding:4px 10px;border-radius:999px;font-style:normal;font-size:13px;font-weight:600;background:#e8f1fd;color:#0062c4}.insk-c .insk-e{background:#e3f6ef;color:#0f7a57}.insk-d .insk-e{background:#f2f2f4;color:#6e6e73}'+
 '.insk-ok{margin:0;padding:10px 12px;border-radius:12px;background:#e3f6ef;color:#0f5c43;font-size:14px}'+
 '.insk-g{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}'+
 '.insb2{padding:12px;border-radius:14px;background:#f7f7f9;min-width:0}.insb2 h4{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:15px;font-weight:600}.insb2 h4 svg{width:18px;height:18px;color:#0071e3}'+
 '.insb2 dl{margin:0;display:grid;gap:6px}.inr{display:grid;grid-template-columns:104px 1fr;gap:10px;align-items:baseline}.inr>dd:only-child{grid-column:1/-1}.inr dt{color:#6e6e73;font-size:13px}.inr dd{margin:0;font-size:15px;overflow-wrap:anywhere;min-width:0}'+
 '.insimg{display:flex;flex-wrap:wrap;gap:10px}.insimg figure{margin:0;width:96px}.insimg img{display:block;width:96px;height:120px;object-fit:cover;border-radius:12px;background:var(--qiw)}.insimg figcaption{font-size:12px;color:#6e6e73;margin-top:4px}'+
 '.insk-a{display:flex;flex-wrap:wrap;gap:8px}.insk-a .btn{flex:1 1 auto;text-decoration:none}';
(document.head||document.documentElement).appendChild(st);
/* el fondo blanco de los logos va en una variable (--qiw) para que el modo oscuro automático (v219) no lo oscurezca */
/* grupos plegables de subcategorías: los mismos estilos del formulario de la tienda (v215, v283), que solo aplican dentro de #f-cats */
st.textContent+='#ic-cats .cgd{border-radius:var(--r-s,14px);overflow:hidden}#ic-cats .cgd summary i{border-radius:999px}#ic-cats{display:block}#ic-cats .cgd{width:100%;margin:0 0 6px;border:1px solid #d3d9e3;background:#fff}#ic-cats .cgd summary{list-style:none;display:flex;align-items:center;gap:10px;min-height:52px;padding:10px 12px 10px 14px;cursor:pointer;font-weight:700;font-size:16px}#ic-cats .cgd summary::-webkit-details-marker{display:none}#ic-cats .cgd summary span{flex:1;min-width:0}#ic-cats .cgd summary small{font-weight:400;font-size:13px;opacity:.7;white-space:nowrap}#ic-cats .cgd summary i{position:relative;flex:none;width:28px;height:28px;background:var(--rio,#0071e3);color:#fff}#ic-cats .cgd summary i::before,#ic-cats .cgd summary i::after{content:"";position:absolute;left:50%;top:50%;width:12px;height:2.5px;background:currentColor;transform:translate(-50%,-50%);transition:transform .2s ease}#ic-cats .cgd summary i::after{transform:translate(-50%,-50%) rotate(90deg)}#ic-cats .cgd[open] summary i::after{transform:translate(-50%,-50%) rotate(0deg)}#ic-cats .cgd:has([aria-pressed=true]){border-color:var(--rio,#0071e3);border-left:5px solid var(--rio,#0071e3)}#ic-cats .cgd:has([aria-pressed=true]) summary small::before{content:"Elegida · ";font-weight:700;color:var(--rio,#0071e3);opacity:1}#ic-cats .cgd .cgr{padding:2px 12px 12px}#ic-cats .cgd summary:focus-visible{outline:3px solid var(--rio,#0071e3);outline-offset:2px}html.dark #ic-cats .cgd{background:#1e2026!important;border-color:#3b404b!important;color:#fff!important}html.dark #ic-cats .cgd:has([aria-pressed=true]){border-color:#0a84ff!important}html.dark #ic-cats .cgd summary i{background:#0a84ff!important}html.dark #ic-cats .cgd:has([aria-pressed=true]) summary small::before{color:#4da3ff!important}#ic-cats .cgd summary i::after{transition:none}';
})();
