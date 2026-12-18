(function(){
const C=window.Capacitor,NAT=!!(C&&C.isNativePlatform&&C.isNativePlatform()),LN=NAT&&C.Plugins&&C.Plugins.LocalNotifications;
/* Вход по почте и паролю (Google блокирует вход через встроенный браузер приложения) */
vSync=function(){return'<h1 style="margin-top:32px">Синхронизация</h1>'+(!window.FBCFG?'<p class="mu">Не настроена: заполни файл firebase-config.js.</p>':usr?'<p>Вы вошли как '+esc(usr.email)+'.</p><p class="mu">'+esc(stx)+'</p><div class="bar"><button data-a="so">Выйти</button>'+(usr.providerData.some(p=>p.providerId=='password')?'':'<button data-a="lk">Задать пароль для Android</button>')+'</div>':'<p class="mu">Войди, чтобы задачи были одинаковыми на всех устройствах. '+esc(stx)+'</p><div class="bar">'+(NAT?'':'<button class="p" data-a="si">Войти через Google</button>')+'<button '+(NAT?'class="p" ':'')+'data-a="ei">Войти по почте и паролю</button></div>')};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a="ei"],[data-a="lk"]');if(!b)return;
if(b.dataset.a=='ei'){const m=prompt('Почта Google-аккаунта:');if(!m)return;const p=prompt('Пароль:');if(!p)return;firebase.auth().signInWithEmailAndPassword(m.trim(),p).catch(x=>{stx='Ошибка входа: '+x.code;render()})}
else{const p=prompt('Придумай пароль (не меньше 6 символов) для входа в приложении Android:');if(!p)return;usr.linkWithCredential(firebase.auth.EmailAuthProvider.credential(usr.email,p)).then(()=>{stx='Пароль задан';render()}).catch(x=>{stx='Ошибка: '+x.code;render()})}});
if(!LN)return;
/* Системные напоминания и будильники (работают при закрытом приложении) */
notify=function(){};ring=function(){};
const h32=s=>{let x=0;for(const c of s)x=(x*31+c.charCodeAt(0))|0;return Math.abs(x)%2147483000+1};
let sig='';
function build(){const out=[],now=Date.now(),P=plan(),lead=+S.lead||30;
for(let i=0;i<7;i++){const dt=new Date();dt.setHours(0,0,0,0);dt.setDate(dt.getDate()+i);const d=ymd(dt),at=m=>new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),0,m);
classes(d).forEach(x=>out.push({k:'c'+d+x.s+x.n,t:x.n,b:'Пара в '+hm(x.s)+', '+x.m,w:at(x.s-lead),ch:'plan'}));
[...fixed(d),...(P.res[d]||[])].forEach(x=>{const t=S.tasks.find(q=>q.id==x.id);out.push({k:'t'+d+x.s+x.id,t:x.n,b:'Начало в '+hm(x.s),w:at(x.s-lead),ch:'plan'});if(t&&t.al)out.push({k:'a'+d+x.s+x.id,t:'Будильник',b:x.n,w:at(x.s-(t.alm||0)),ch:'alarm'})})}
if(ft)out.push({k:'focus',t:'Фокус завершён',b:'Сделай перерыв, телефон не трогай.',w:new Date(ft.end),ch:'plan'});
return out.filter(o=>o.w.getTime()>now+5000)}
async function sync(){try{const L=build().slice(0,200),s=JSON.stringify(L.map(o=>[o.k,+o.w]));if(s==sig)return;sig=s;const pd=await LN.getPending();if(pd.notifications.length)await LN.cancel({notifications:pd.notifications.map(n=>({id:n.id}))});if(L.length)await LN.schedule({notifications:L.map(o=>({id:h32(o.k),title:o.t,body:o.b,channelId:o.ch,schedule:{at:o.w,allowWhileIdle:true}}))})}catch(e){}}
(async()=>{try{await LN.createChannel({id:'plan',name:'Напоминания',importance:4,vibration:true});await LN.createChannel({id:'alarm',name:'Будильники',importance:5,vibration:true});await LN.requestPermissions();try{const x=await LN.checkExactNotificationSetting();if(x.exact_alarm==='denied'&&confirm('Для точных напоминаний разреши «Будильники и напоминания» в настройках приложения.'))await LN.changeExactNotificationSetting()}catch(e){}}catch(e){}
sync();setInterval(sync,20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})})();
})();
