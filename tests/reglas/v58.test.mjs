import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,setDoc,updateDoc} from 'firebase/firestore';import fs from 'fs';import crypto from 'crypto';
// v58: el clasificado gratis (pl 'free') puede durar hasta 7 días y 1 hora (antes 25 horas), al crearlo y al renovarlo (v509).
const now=Date.now(),D=864e5,H=36e5,h=s=>crypto.createHash('sha256').update(s).digest('hex');
const env=await initializeTestEnvironment({projectId:'demo-qhep58',firestore:{rules:fs.readFileSync(process.env.RULES,'utf8'),host:'127.0.0.1',port:8089}});
await env.clearFirestore();
const real=(uid,email)=>env.authenticatedContext(uid,{email,email_verified:true,firebase:{sign_in_provider:'password'}}).firestore();
const YO=real('uAna','ana@x.co'),K=h('mail:ana@x.co');
const ad=x=>({id:'c1',ownerKey:K,ownerUid:'uAna',owner:'Ana',title:'Vendo nevera',text:'',img:'',wa:'3001234567',link:'',pl:'free',ts:now,exp:now+D,op:'',cat:'hog',sub:'',price:0,zone:'',cond:'',imgs:[],...x});
await env.withSecurityRulesDisabled(async c=>{await setDoc(doc(c.firestore(),'community/r1'),ad({id:'r1'}))});
const out=[];const t=async(n,want,fn)=>{let ok;try{await fn();ok=true}catch(e){ok=false}out.push([n,ok,want])};
await t('Gratis de 24 horas sigue permitido',true,()=>setDoc(doc(YO,'community/g1'),ad({id:'g1'})));
await t('Gratis de 7 días se permite',true,()=>setDoc(doc(YO,'community/g2'),ad({id:'g2',exp:now+7*D})));
await t('Gratis de 7 días y media hora (margen) se permite',true,()=>setDoc(doc(YO,'community/g3'),ad({id:'g3',exp:now+7*D+H/2})));
await t('Gratis de 8 días se rechaza',false,()=>setDoc(doc(YO,'community/g4'),ad({id:'g4',exp:now+8*D})));
await t('Gratis de 30 días se rechaza',false,()=>setDoc(doc(YO,'community/g5'),ad({id:'g5',exp:now+30*D})));
await t('Renovar un gratis por 7 días se permite',true,()=>updateDoc(doc(YO,'community/r1'),{ts:Date.now(),exp:Date.now()+7*D}));
await t('Renovar un gratis por 10 días se rechaza',false,()=>updateDoc(doc(YO,'community/r1'),{ts:Date.now(),exp:Date.now()+10*D}));
fs.writeFileSync(process.env.OUT,JSON.stringify(out));await env.cleanup();
