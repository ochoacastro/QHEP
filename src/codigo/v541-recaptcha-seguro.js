/* v541: LA PÁGINA FUNCIONA AUNQUE reCAPTCHA NO CARGUE (reportado por la dueña: en el computador no salían publicaciones, tiendas ni
   banners). App Check (v379) carga reCAPTCHA de Google; si un bloqueador de anuncios, Brave, una extensión o la red lo bloquean, Firebase
   se queda esperando la prueba de App Check y nunca pide los datos: la página queda vacía. Aquí (en la cabecera, para empezar cuanto antes)
   se carga reCAPTCHA y se anota si cargó o falló. v379 llama qhRecaptcha(activar): si ya cargó, activa App Check enseguida (como antes);
   si está cargando, cuando cargue (hasta 4 s); si falló o tardó más, no lo activa y Firebase trabaja sin App Check (hoy no es obligatorio;
   si algún día se activa «Aplicar» en la consola, esas personas no podrán entrar, que es lo que se busca). Solo en mipradera.com.co
   (o con ?appcheck=1), como v379. Para quitarlo: borrar este archivo de src/orden.json y de EN_CABECERA (v379 vuelve a activar siempre). */
(function(){try{
 if(!/(^|\.)mipradera\.com\.co$/.test(location.hostname)&&!/[?&]appcheck=1/.test(location.search))return;
 var estado='cargando',esperan=[];
 function fin(ok){if(estado!=='cargando')return;estado=ok?'ok':'error';if(!ok){window.__APPCHECK=0;try{console.warn('App Check: reCAPTCHA no cargó; la página sigue sin App Check')}catch(e){}}
  var l=esperan;esperan=[];l.forEach(function(f){try{f(ok)}catch(e){}})}
 var s=document.createElement('script');s.async=true;s.src='https://www.google.com/recaptcha/enterprise.js?render=explicit'/* como lo carga Firebase App Check: sin segunda insignia */;
 s.onload=function(){fin(!!(window.grecaptcha&&window.grecaptcha.enterprise))};s.onerror=function(){fin(false)};
 (document.head||document.documentElement).appendChild(s);
 setTimeout(function(){fin(false)},4000);
 /* activar(): lo que v379 hacía de una vez; solo corre si reCAPTCHA cargó */
 window.qhRecaptcha=function(activar){if(estado==='ok')return activar();if(estado==='error')return;esperan.push(function(ok){if(ok)activar()})};
 window.qhRecaptchaEstado=function(){return estado}/* pruebas */;
}catch(e){}})();
