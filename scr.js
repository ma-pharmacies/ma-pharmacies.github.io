/* attendance: the QR screen of a branch. A new code every 30 seconds, made from the branch's secret and the server's time */
(()=>{const $=i=>document.getElementById(i),BR={sabry:'صبري',zayed:'زايد',mokhles:'مخلص',noha:'نهى حمدان',nazmy:'نظمي'},SLOT=30000;
const app=firebase.initializeApp(window.ATT_CFG,'scr'),auth=app.auth(),db=app.firestore(),TS=()=>firebase.firestore.FieldValue.serverTimestamp();
const show=id=>['load','form','wait','off','qr','err'].forEach(x=>$(x).hidden=x!==id),late=(p,t)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j({code:'timeout'}),t))]);
$('fb').innerHTML=Object.entries(BR).map(([k,n])=>`<option value="${k}"${k===new URLSearchParams(location.search).get('b')?' selected':''}>${n}</option>`).join('');
let U=null,D=null,SEC=null,OFF=0,good=0,cur=-1,stop=null,syn=false;const ms=t=>t&&t.toMillis?t.toMillis():t&&t.seconds!=null?t.seconds*1000:0;
auth.onAuthStateChanged(u=>{U=u;stop&&stop();stop=null;if(!u)return show('form');
  stop=db.doc('attDev/'+u.uid).onSnapshot(s=>{D=s.exists?s.data():null;if(!D)return show('form');if(D.st==='wait'){$('pin').textContent=D.pin;show('wait')}else if(D.st==='off'){SEC=null;show('off')}else{$('bn').textContent='صيدلية '+(BR[D.k]||D.k);show('qr');if(!SEC)sync()}},e=>{$('et').textContent=e.code==='permission-denied'?'الخدمة لسه ما اتفعّلتش.':'مفيش اتصال بالنت.';show('err')})});
$('retry').onclick=()=>location.reload();$('again').onclick=()=>show('form');
$('form').onsubmit=async e=>{e.preventDefault();$('fs').disabled=true;$('fm').textContent='';try{
    if(!auth.currentUser){const r=[...crypto.getRandomValues(new Uint8Array(20))].map(b=>b.toString(16).padStart(2,'0')).join('');await late(auth.createUserWithEmailAndPassword(`s${r.slice(0,20)}@att.ma-pharmacies.app`,r.slice(20)+'Aa1'),20000)}
    await late(db.doc('attDev/'+auth.currentUser.uid).set({ty:'scr',k:$('fb').value,c:0,n:'شاشة الفرع',pin:String(1000+crypto.getRandomValues(new Uint16Array(1))[0]%9000),st:'wait',at:TS(),ua:navigator.userAgent.slice(0,160)}),20000)
  }catch(z){$('fm').textContent=z.code==='permission-denied'?'الخدمة لسه ما اتفعّلتش.':'ما اتبعتش. اتأكد من النت وجرّب تاني.'}$('fs').disabled=false};
// the code follows the server's clock, so a wrong clock on this computer does no harm
async function sync(){if(syn||!D||D.st!=='ok')return;syn=true;try{const r=db.doc('attDev/'+U.uid);if(!SEC){const s=await late(db.doc('attSec/'+D.k).get(),15000);SEC=(s.data()||{}).s||null;if(!SEC)throw 0}
    const a=Date.now();await late(r.update({ping:TS()}),15000);const b=Date.now(),p=ms((await late(r.get(),15000)).data().ping);if(p){OFF=p-(a+b)/2;good=Date.now();cur=-1}}catch(e){}syn=false;tick()}
setInterval(sync,10*60000);addEventListener('online',sync);
const hash=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,16);
async function tick(){if($('qr').hidden)return;const now=Date.now()+OFF,dead=!SEC||!good||Date.now()-good>35*60000;$('dead').hidden=!dead;$('code').hidden=dead;if(dead){if(!syn&&Date.now()%15000<1000)sync();return}
  $('ck').textContent=new Date(now).toLocaleTimeString('ar-EG-u-nu-latn',{timeZone:'Africa/Cairo',hour:'numeric',minute:'2-digit'});const s=Math.floor(now/SLOT);$('bar').style.width=100-(now%SLOT)/SLOT*100+'%';
  if(s!==cur){cur=s;const t=`MAQ1|${D.k}|${s}|${await hash(SEC+'|'+s)}`,g=qrcode(0,'M');g.addData(t);g.make();$('code').innerHTML=g.createSvgTag({cellSize:8,margin:16,scalable:true});$('code').dataset.q=t}}
setInterval(tick,500);
let wl=null;const wake=async()=>{try{if(!document.hidden&&navigator.wakeLock)wl=await navigator.wakeLock.request('screen')}catch(e){}};wake();document.addEventListener('visibilitychange',()=>{wake();if(!document.hidden){cur=-1;if(Date.now()-good>10*60000)sync();tick()}});
})();
