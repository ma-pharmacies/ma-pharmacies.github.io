/* attendance: the employee's page. It uses its own sign-in (Firebase app "att"), so it never touches the purchases and sales sign-in on the same device */
(()=>{const $=i=>document.getElementById(i),BR={sabry:'صبري',zayed:'زايد',mokhles:'مخلص',noha:'نهى حمدان',nazmy:'نظمي'},SLOT=30000;
const app=firebase.initializeApp(window.ATT_CFG,'att'),auth=app.auth(),db=app.firestore(),TS=()=>firebase.firestore.FieldValue.serverTimestamp();
const show=id=>['load','form','wait','off','home','err'].forEach(x=>$(x).hidden=x!==id),pad=n=>String(n).padStart(2,'0');
const msg=(t,c)=>{$('m').textContent=t||'';$('m').className='m '+(c||'')};
const num=v=>+String(v||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
const ms=t=>t&&t.toMillis?t.toMillis():t&&t.seconds!=null?t.seconds*1000:+t||0;
const clock=t=>new Date(t).toLocaleTimeString('ar-EG-u-nu-latn',{timeZone:'Africa/Cairo',hour:'numeric',minute:'2-digit'});
// the day a punch is filed under: Cairo time, with the same summer-time sum the server rules use
const dst=(m,d)=>m>=5&&m<=9||m===4&&d>=25||m===10&&d<27?3:2;
const dayOf=t=>{for(const h of[2,3]){const d=new Date(t+h*36e5);if(dst(d.getUTCMonth()+1,d.getUTCDate())===h)return d.toISOString().slice(0,10)}return new Date(t+2*36e5).toISOString().slice(0,10)};
const late=(p,t,c)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j({code:c||'timeout'}),t))]);
let U=null,D=null,OFF=0,LAST=null,stop=null,busy=false;
const q=new URLSearchParams(location.search).get('b');
$('fb').innerHTML=Object.entries(BR).map(([k,n])=>`<option value="${k}"${k===q?' selected':''}>${n}</option>`).join('');
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent),alone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
$('tipI').hidden=!ios||alone;$('tipA').hidden=ios||alone;
let inst=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;$('add').hidden=false});$('add').onclick=()=>{inst&&inst.prompt()};
auth.onAuthStateChanged(u=>{U=u;stop&&stop();stop=null;if(!u)return show('form');
  stop=db.doc('attDev/'+u.uid).onSnapshot(s=>{D=s.exists?s.data():null;if(!D)return show('form');if(D.st==='wait'){$('pin').textContent=D.pin;show('wait')}else if(D.st==='off')show('off');else{$('hn').textContent=D.sn;$('hb').textContent='صيدلية '+(BR[D.k]||D.k);show('home');recent()}},e=>fail(e))});
const fail=e=>{$('et').textContent=e&&e.code==='permission-denied'?'الخدمة لسه ما اتفعّلتش. كلم الإدارة.':'مفيش اتصال بالنت. اتأكد من النت وجرّب تاني.';show('err')};
$('retry').onclick=()=>location.reload();$('again').onclick=()=>show('form');
$('form').onsubmit=async e=>{e.preventDefault();const c=num($('fc').value),n=$('fn').value.trim().replace(/\s+/g,' '),f=$('fm');f.className='m e';if(!(Number.isInteger(c)&&c>0))return f.textContent='اكتب الكود بتاعك أرقام';if(n.length<3)return f.textContent='اكتب اسمك';
  f.textContent='';$('fs').disabled=true;try{
    if(!auth.currentUser){const r=[...crypto.getRandomValues(new Uint8Array(20))].map(b=>b.toString(16).padStart(2,'0')).join('');await late(auth.createUserWithEmailAndPassword(`d${r.slice(0,20)}@att.ma-pharmacies.app`,r.slice(20)+'Aa1'),20000)}
    await late(db.doc('attDev/'+auth.currentUser.uid).set({ty:'emp',k:$('fb').value,c,n:n.slice(0,60),pin:pad(1000+crypto.getRandomValues(new Uint16Array(1))[0]%9000),st:'wait',at:TS(),ua:navigator.userAgent.slice(0,160)}),20000)
  }catch(z){f.textContent=z.code==='permission-denied'?'الخدمة لسه ما اتفعّلتش. كلم الإدارة.':'ما اتبعتش. اتأكد من النت وجرّب تاني.'}$('fs').disabled=false};
/* ---------- home ---------- */
async function recent(){const now=Date.now()+OFF,L=[];try{for(const t of[now-864e5,now]){const s=await db.collection(`attLog/${D.k}/${dayOf(t)}`).where('dev','==',U.uid).get();s.docs.forEach(d=>L.push(d.data()))}}catch(e){}
  L.sort((a,b)=>ms(a.at)-ms(b.at));if(L.length||!LAST)LAST=L[L.length-1]||null;const T=dayOf(now),TD=L.filter(x=>dayOf(ms(x.at))===T);
  $('tl').innerHTML=TD.length?TD.map(x=>`<li><span>${x.t==='in'?'حضور':'انصراف'}</span><b>${clock(ms(x.at))}</b></li>`).join(''):'<li>لسه مفيش تسجيل النهارده</li>';btn()}
const next=()=>LAST&&LAST.t==='in'&&Date.now()+OFF-ms(LAST.at)<20*36e5?'out':'in';
let want=null;function btn(){const t=want||next();$('go').textContent=t==='in'?'تسجيل حضور':'تسجيل انصراف';$('go').className='big '+t;$('go').dataset.t=t;$('sw').textContent=t==='in'?'عايز أسجل انصراف':'عايز أسجل حضور'}
$('sw').onclick=()=>{want=(want||next())==='in'?'out':'in';btn()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&D&&D.st==='ok'&&!busy)recent()});
/* ---------- location: the best reading within 10 seconds ---------- */
const where=()=>new Promise((ok,no)=>{if(!navigator.geolocation)return no('الموبايل ده مش بيدعم تحديد الموقع.');let best=null,id=null,done=false;const end=()=>{if(done)return;done=true;navigator.geolocation.clearWatch(id);clearTimeout(t);best?ok(best):no('الموبايل مش قادر يحدد مكانك. افتح الـGPS وقف قريب من الباب وجرّب تاني.')};const t=setTimeout(end,12000);
  id=navigator.geolocation.watchPosition(p=>{const c=p.coords;if(!best||c.accuracy<best.acc)best={lat:c.latitude,lng:c.longitude,acc:Math.round(c.accuracy)};if(best.acc<=25)end()},e=>{if(e.code===1){if(done)return;done=true;clearTimeout(t);navigator.geolocation.clearWatch(id);no('لازم تسمح للصفحة بالموقع. افتح إعدادات المتصفح، واسمح بالموقع للموقع ده، وجرّب تاني.')}},{enableHighAccuracy:true,maximumAge:0,timeout:12000})});
const dist=(a,b)=>{const R=6371e3,r=Math.PI/180,x=(b.lat-a.lat)*r,y=(b.lng-a.lng)*r,h=Math.sin(x/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(y/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
/* ---------- camera ---------- */
let cancel=null;const lib=()=>window.jsQR?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='jsqr.js';s.onload=ok;s.onerror=()=>no('مفيش نت. جرّب تاني.');document.head.append(s)});
async function scan(){let st;try{st=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false})}catch(e){throw e&&e.name==='NotAllowedError'?'لازم تسمح للصفحة بالكاميرا عشان تصوّر الكود.':'الكاميرا مش راضية تفتح. اقفل أي برنامج بيستخدمها وجرّب تاني.'}
  const v=$('vid');v.srcObject=st;$('cam').hidden=false;let det=null,on=true;const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
  try{await v.play().catch(()=>{});if('BarcodeDetector'in window){try{if((await BarcodeDetector.getSupportedFormats()).includes('qr_code'))det=new BarcodeDetector({formats:['qr_code']})}catch(e){}}if(!det)await lib();
    return await new Promise((ok,no)=>{cancel=()=>{on=false;no(null)};const end=Date.now()+60000;(async function loop(){while(on){if(Date.now()>end){on=false;return no('ما لقيتش الكود. قرّب الموبايل من الشاشة وجرّب تاني.')}
      if(v.videoWidth){let r='';try{if(det)r=((await det.detect(v))[0]||{}).rawValue||'';else{const s=Math.min(1,720/Math.max(v.videoWidth,v.videoHeight));cv.width=v.videoWidth*s|0;cv.height=v.videoHeight*s|0;cx.drawImage(v,0,0,cv.width,cv.height);const g=cx.getImageData(0,0,cv.width,cv.height);r=(window.jsQR(g.data,g.width,g.height,{inversionAttempts:'dontInvert'})||{}).data||''}}catch(e){if(det){det=null;await lib().catch(()=>{})}}
        const x=/^MAQ1\|([a-z]+)\|(\d+)\|([0-9a-f]{16})$/.exec(r);if(x){on=false;return ok({k:x[1],q:+x[2],c:x[3]})}if(r)$('ct').textContent='ده مش كود الحضور. صوّر الكود اللي على شاشة الفرع.'}
      await new Promise(r=>setTimeout(r,120))}})()})}
  finally{on=false;cancel=null;st.getTracks().forEach(t=>t.stop());v.srcObject=null;$('cam').hidden=true;$('ct').textContent='وجّه الكاميرا على الكود اللي على شاشة الفرع'}}
$('cx').onclick=()=>cancel&&cancel();
$('go').onclick=async()=>{if(busy)return;const t=$('go').dataset.t;if(LAST&&LAST.t===t&&Date.now()+OFF-ms(LAST.at)<120000)return msg((t==='in'?'الحضور':'الانصراف')+' اتسجل خلاص '+clock(ms(LAST.at)),'k');
  if(LAST&&Date.now()+OFF-ms(LAST.at)<45000)return msg('لسه مسجّل من ثواني. استنى دقيقة وجرّب تاني.');
  busy=true;$('go').disabled=true;$('okb').hidden=true;msg('');const loc=where();loc.catch(()=>{});
  try{const Q=await scan();msg('بتأكد من مكانك…');const L=await loc;if(L.acc>150)throw `الموقع مش دقيق (${L.acc} متر). افتح الـGPS وقف قريب من الباب وجرّب تاني.`;
    const C=(await late(db.doc('attCfg/'+Q.k).get(),15000)).data();if(!C||!C.on)throw 'تسجيل الحضور مقفول في الفرع ده.';const m=dist(C,L);if(m>C.r)throw `انت بعيد عن الفرع بحوالي ${m<1000?Math.round(m)+' متر':(m/1000).toFixed(1)+' كيلو'}. لازم تسجّل وانت جوه الفرع.`;
    msg('بسجّل…');const at0=Q.q*SLOT+15000,ref=db.doc(`attLog/${Q.k}/${dayOf(at0)}/${D.sid}_${Q.q}_${t}`);
    await late(db.runTransaction(async x=>{x.set(ref,{dev:U.uid,sid:D.sid,n:D.sn,hk:D.k,t,at:TS(),q:Q.q,c:Q.c,lat:L.lat,lng:L.lng,acc:L.acc})}),20000);
    const s=await ref.get().catch(()=>null),at=s&&s.exists?ms(s.data().at):at0;OFF=Math.abs(at-Date.now())>60000?at-Date.now():0;LAST={t,at};want=null;msg('');
    $('okb').className='c ok '+t;$('okt').textContent=(t==='in'?'اتسجل حضورك ✓':'اتسجل انصرافك ✓');$('okc').textContent=clock(at);$('okb').hidden=false;if(navigator.vibrate)navigator.vibrate(120);await recent();
  }catch(e){if(e!=null)msg(typeof e==='string'?e:e.code==='permission-denied'?'ما اتسجلش: الكود اتغير قبل ما يوصل. صوّر الكود تاني.':'ما اتسجلش: مفيش نت. اتأكد من النت وجرّب تاني.','e')}
  busy=false;$('go').disabled=false;btn()};
})();
