/* v492: FESTIVOS EN LAS TIENDAS. Campo nuevo de la tienda: hol ('' sin decir, 'si' abre con su horario normal, 'hasta' abre hasta
   una hora, 'no' no abre) y holC (la hora, «HH:MM», solo con 'hasta'). Lo piden la inscripción (inscribir.html) y los formularios
   «Crea tu tienda» y «Editar tienda» (después del horario). En la ficha de la tienda sale la fila «Festivos» (v337) y, en un día
   festivo de Colombia, el letrero «Abierto / Cerrado» lo tiene en cuenta (openBadge, 09-rateform.js).
   Festivos de Colombia (Ley 51 de 1983): fijos; los que se pasan al lunes siguiente; y los que dependen de la Pascua.
   Las reglas de Firestore no cambian (las tiendas aceptan campos nuevos). Si algo falla, borra este archivo de src/orden.json:
   los llamados (festHTML, festRead, festBadge, festTxt) revisan que existan. */
(function(){
var E=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var MEMO={};
function pascua(y){var a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mes=Math.floor((h+l-7*m+114)/31),dia=(h+l-7*m+114)%31+1;return new Date(y,mes-1,dia)}
function clave(d){return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function lunes(d){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()+(8-x.getDay())%7);return x}/* si ya es lunes, queda igual */
function delAnio(y){if(MEMO[y])return MEMO[y];var S={},p=pascua(y),mas=function(n){var x=new Date(p);x.setDate(x.getDate()+n);return x};
 [[1,1],[5,1],[7,20],[8,7],[12,8],[12,25]].forEach(function(f){S[clave(new Date(y,f[0]-1,f[1]))]=1});
 [[1,6],[3,19],[6,29],[8,15],[10,12],[11,1],[11,11]].forEach(function(f){S[clave(lunes(new Date(y,f[0]-1,f[1])))]=1});
 S[clave(mas(-3))]=1;S[clave(mas(-2))]=1;/* Jueves y Viernes Santo */
 S[clave(mas(43))]=1;S[clave(mas(64))]=1;S[clave(mas(71))]=1;/* Ascensión, Corpus Christi y Sagrado Corazón, ya en lunes */
 return MEMO[y]=S}
window.qhFestivo=function(d){d=d||new Date();return !!delAnio(d.getFullYear())[clave(d)]};
var HORAS=[];for(var m=0;m<1440;m+=30)HORAS.push(('0'+Math.floor(m/60)).slice(-2)+':'+('0'+m%60).slice(-2));
function hTx(t){try{if(typeof hhmm==='function')return hhmm(t)}catch(e){}return t}
/* texto para la ficha: «Abre con su horario normal», «Abre hasta las 2:00 p. m.», «No abre» */
window.festTxt=function(s){if(!s)return '';if(s.hol==='si')return 'Abre con su horario normal';if(s.hol==='no')return 'No abre';if(s.hol==='hasta'&&/^\d\d:\d\d$/.test(s.holC||''))return 'Abre hasta las '+hTx(s.holC);return ''};
/* letrero en un día festivo; '' = que decida el horario de siempre */
window.festBadge=function(s){if(!s||!s.hol||s.hol==='si'||!qhFestivo())return '';if(s.hol==='no')return '<b>· Cerrado hoy (festivo)</b>';
 if(s.hol!=='hasta'||!/^\d\d:\d\d$/.test(s.holC||''))return '';var n=new Date(),m=n.getHours()*60+n.getMinutes(),mm=function(t){var p=String(t).split(':');return +p[0]*60+(+p[1])},c=mm(s.holC);
 /* abre a la hora en que abre ese día; si ese día no abre, a la primera hora de apertura de la semana */
 var o=null;try{var h=typeof hrsGet==='function'?hrsGet(s):{},di=(n.getDay()+6)%7,L=h[di]||[].concat.apply([],Object.keys(h).map(function(k){return h[k]}));L.forEach(function(p){var v=mm(p[0]);if(o===null||v<o)o=v})}catch(e){}
 if(o===null&&s.open)o=mm(s.open);if(o===null)o=0;
 return m>=o&&m<c?'<b>· Abierto hasta las '+E(hTx(s.holC))+' (festivo)</b>':'<b>· Cerrado ahora (festivo)</b>'};
/* campos del formulario de la tienda (van después del horario, en el paso «Horario») */
window.festHTML=function(s){s=s||{};var v=s.hol||'',c=/^\d\d:\d\d$/.test(s.holC||'')?s.holC:'14:00';
 return '<label for="x-hol">¿Trabajas los festivos? (opcional)</label><select id="x-hol">'+[['','Sin especificar'],['si','Sí, con mi horario normal'],['hasta','Sí, hasta cierta hora'],['no','No abro los festivos']].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===v?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select>'+
  '<div id="x-holc-w"'+(v==='hasta'?'':' hidden')+'><label for="x-holc">¿Hasta qué hora trabajas los festivos?</label><select id="x-holc">'+HORAS.map(function(t){return '<option value="'+t+'"'+(t===c?' selected':'')+'>'+E(hTx(t))+'</option>'}).join('')+'</select></div>'};
window.festRead=function(){var a=document.getElementById('x-hol');if(!a)return {};var v=['si','hasta','no'].indexOf(a.value)>=0?a.value:'',c=document.getElementById('x-holc');return {hol:v,holC:v==='hasta'&&c?c.value:''}};
document.addEventListener('change',function(e){if(!e.target||e.target.id!=='x-hol')return;var w=document.getElementById('x-holc-w');if(w)w.hidden=e.target.value!=='hasta'});
})();
