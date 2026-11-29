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
   «Descartar» la deja como descartada; «Eliminar» la borra. Engancha en admView (11-profilemodal.js): ADI.ins, la pestaña y el
   cuerpo. Si algo falla, borra este archivo de src/orden.json: la pestaña desaparece (los llamados revisan que exista). */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var IMG_RE=/^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/;/* las reglas solo miden el tamaño: aquí se revisa el formato */
var L=[],ok=false,un=null,OPEN={},SHOW_OLD=false;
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
function fila(k,v){return v?'<div><dt>'+E(k)+'</dt><dd>'+v+'</dd></div>':''}
function ficha(x){var r=x.redes||{},hs=horTx(x.hor),fotos=(x.fotos||[]).filter(function(f){return IMG_RE.test(f)});
 var cat=x.subOtra?E(x.grupo||'')+' › Otra: <b>'+E(x.subOtra)+'</b>':x.sub?E(x.grupo||'')+' › '+E(x.sub):E(x.grupo||'');
 return '<dl class="insd">'+fila('Dueño o representante',E(x.nombre))+fila('Correo',E(x.correo))+fila('WhatsApp del negocio','<a href="'+E(waUrl(x.tel))+'" target="_blank" rel="noopener">'+E(x.tel)+'</a>')+fila('Otro teléfono',E(x.tel2))+
  fila('Descripción',E(x.desc))+fila('Categoría pedida',cat)+fila('Barrio',E(x.zona))+fila('Dirección',E(x.dir))+fila('Referencia',E(x.ref))+
  fila('Horario',hs.length?hs.map(E).join('<br>'):'')+fila('Festivos',E(festTx(x)))+
  fila('Domicilios',E(DOMN[x.dom]||'')+(x.dom==='si'&&x.domG==='free'?' · gratis':x.dom==='si'&&x.domG==='paid'?' · con costo'+(x.domC?' de $ '+(+x.domC).toLocaleString('es-CO'):''):''))+
  fila('Medios de pago',(x.pagos||[]).map(function(p){return E(PAYN[p]||p)}).join(', '))+
  fila('Redes',['ig','fb','tt','web'].filter(function(k){return r[k]}).map(function(k){return E({ig:'Instagram',fb:'Facebook',tt:'TikTok',web:'Web'}[k]+': '+r[k])}).join('<br>'))+'</dl>'+
  (IMG_RE.test(x.logo||'')||fotos.length?'<div class="insimg">'+(IMG_RE.test(x.logo||'')?'<figure><img src="'+x.logo+'" alt="Logo de '+E(x.negocio)+'"><figcaption>Logo</figcaption></figure>':'')+fotos.map(function(f,i){return '<figure><img src="'+f+'" alt="Foto '+(i+1)+' de '+E(x.negocio)+'"><figcaption>Foto '+(i+1)+'</figcaption></figure>'}).join('')+'</div>':'')}
function item(x){var est=x.estado||'nueva',o=!!OPEN[x.id];
 return '<details class="insc'+(est!=='nueva'?' viejo':'')+'" data-insopen="'+E(x.id)+'"'+(o?' open':'')+'><summary><span><b>'+E(x.negocio||'(sin nombre)')+'</b><small>'+E(x.nombre||'')+' · '+E(fecha(x.act||x.ts))+(est==='creada'?' · Tienda creada':est==='descartada'?' · Descartada':'')+'</small></span><i aria-hidden="true"></i></summary>'+
  '<div class="insb">'+ficha(x)+'<div class="row">'+
  (est==='nueva'?'<button type="button" class="btn pink" data-insc="crear" data-id="'+E(x.id)+'">Crear tienda y cuenta</button><a class="btn ghost" href="'+E(waUrl(x.tel))+'" target="_blank" rel="noopener">Escribir por WhatsApp</a><button type="button" class="btn ghost" data-insc="descartar" data-id="'+E(x.id)+'">Descartar</button>':
   (x.sid?'<button type="button" class="btn ghost" data-insc="ver" data-id="'+E(x.id)+'">Ver la tienda</button>':''))+
  '<button type="button" class="btn ghost" data-insc="borrar" data-id="'+E(x.id)+'">Eliminar</button></div></div></details>'}
window.admInsHTML=function(){listen();var n=nuevas(),v=L.filter(function(x){return (x.estado||'nueva')!=='nueva'}),link=location.origin+'/inscribir';
 return '<div class="cg"><h3>Inscripciones de tiendas</h3><p class="muted">Negocios que llenaron el formulario de inscripción. Revisa los datos y toca «Crear tienda y cuenta»: se crea la cuenta con una clave, la tienda con sus datos y sus fotos, y te queda el mensaje listo para enviarle por WhatsApp.</p>'+
  '<p class="muted">Enlace del formulario: <a href="'+E(link)+'" target="_blank" rel="noopener">'+E(link.replace(/^https?:\/\//,''))+'</a> <button type="button" class="btn ghost" data-insc="copiar" data-v="'+E(link)+'">Copiar enlace</button></p></div>'+
  (!ok?'<div class="cg"><p class="muted">Cargando…</p></div>':
   '<div class="cg"><h3>Por crear ('+n.length+')</h3>'+(n.length?n.map(item).join(''):'<p class="muted">No hay inscripciones nuevas. Si alguien la envió y no aparece, publica las reglas v54 de Firestore.</p>')+'</div>'+
   (v.length?'<div class="cg"><details class="cgd"'+(SHOW_OLD?' open':'')+' data-insold="1"><summary><span>Ya revisadas ('+v.length+')</span><i aria-hidden="true"></i></summary><div class="cgr">'+v.map(item).join('')+'</div></details></div>':''))};
/* recordar qué quedó abierto al volver a dibujar */
document.addEventListener('toggle',function(e){var d=e.target;if(!d||!d.dataset)return;if(d.dataset.insopen)OPEN[d.dataset.insopen]=d.open;if(d.dataset.insold)SHOW_OLD=d.open},true);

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
 if(k==='borrar'){if(!await askC('¿Eliminar la inscripción de «'+(x.negocio||'')+'»? Se borran sus datos y sus fotos. No se puede deshacer.','Eliminar'))return;
  try{await db().collection('inscripciones').doc(x.id).delete();toast('Inscripción eliminada')}catch(_){toast('No se pudo eliminar. Revisa tu internet.')}}});
/* estilos de la lista (usa las clases del panel: .cg, .btn, .chip) */
var st=document.createElement('style');st.id='v492-inscripciones-css';st.textContent=
 '.insc{border-top:1px solid var(--line,#e3e3e8)}.insc:first-of-type{border-top:0}.insc>summary{display:flex;align-items:center;gap:10px;min-height:56px;padding:10px 2px;cursor:pointer;list-style:none}.insc>summary::-webkit-details-marker{display:none}'+
 '.insc>summary>span{flex:1;min-width:0;display:flex;flex-direction:column}.insc>summary small{color:var(--muted,#6e6e73);font-size:14px}.insc>summary i::before{content:"+";font-style:normal;font-size:22px;color:var(--muted,#6e6e73)}.insc[open]>summary i::before{content:"−"}'+
 '.insc.viejo>summary b{font-weight:500}.insb{padding:0 2px 16px}'+
 '.insd{margin:0 0 12px;display:grid;gap:8px}.insd>div{display:grid;grid-template-columns:150px 1fr;gap:10px}.insd dt{color:var(--muted,#6e6e73);font-size:14px}.insd dd{margin:0;overflow-wrap:anywhere}'+
 '@media (max-width:480px){.insd>div{grid-template-columns:1fr;gap:0}}'+
 '.insimg{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 14px}.insimg figure{margin:0;width:104px}.insimg img{display:block;width:104px;height:130px;object-fit:cover;border-radius:12px;background:#fff}.insimg figcaption{font-size:13px;color:var(--muted,#6e6e73);margin-top:4px}';
(document.head||document.documentElement).appendChild(st);
/* grupos plegables de subcategorías: los mismos estilos del formulario de la tienda (v215, v283), que solo aplican dentro de #f-cats */
st.textContent+='#ic-cats .cgd{border-radius:var(--r-s,14px);overflow:hidden}#ic-cats .cgd summary i{border-radius:999px}#ic-cats{display:block}#ic-cats .cgd{width:100%;margin:0 0 6px;border:1px solid #d3d9e3;background:#fff}#ic-cats .cgd summary{list-style:none;display:flex;align-items:center;gap:10px;min-height:52px;padding:10px 12px 10px 14px;cursor:pointer;font-weight:700;font-size:16px}#ic-cats .cgd summary::-webkit-details-marker{display:none}#ic-cats .cgd summary span{flex:1;min-width:0}#ic-cats .cgd summary small{font-weight:400;font-size:13px;opacity:.7;white-space:nowrap}#ic-cats .cgd summary i{position:relative;flex:none;width:28px;height:28px;background:var(--rio,#0071e3);color:#fff}#ic-cats .cgd summary i::before,#ic-cats .cgd summary i::after{content:"";position:absolute;left:50%;top:50%;width:12px;height:2.5px;background:currentColor;transform:translate(-50%,-50%);transition:transform .2s ease}#ic-cats .cgd summary i::after{transform:translate(-50%,-50%) rotate(90deg)}#ic-cats .cgd[open] summary i::after{transform:translate(-50%,-50%) rotate(0deg)}#ic-cats .cgd:has([aria-pressed=true]){border-color:var(--rio,#0071e3);border-left:5px solid var(--rio,#0071e3)}#ic-cats .cgd:has([aria-pressed=true]) summary small::before{content:"Elegida · ";font-weight:700;color:var(--rio,#0071e3);opacity:1}#ic-cats .cgd .cgr{padding:2px 12px 12px}#ic-cats .cgd summary:focus-visible{outline:3px solid var(--rio,#0071e3);outline-offset:2px}html.dark #ic-cats .cgd{background:#1e2026!important;border-color:#3b404b!important;color:#fff!important}html.dark #ic-cats .cgd:has([aria-pressed=true]){border-color:#0a84ff!important}html.dark #ic-cats .cgd summary i{background:#0a84ff!important}html.dark #ic-cats .cgd:has([aria-pressed=true]) summary small::before{color:#4da3ff!important}#ic-cats .cgd summary i::after{transition:none}';
})();
