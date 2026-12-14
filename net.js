/* Chơi qua mạng khi trang KHÔNG chạy trong Claude (ví dụ khi đưa lên Vercel).
   Không có máy chủ riêng: chủ phòng giữ dữ liệu phòng trong trình duyệt của mình. Các máy không nối thẳng với nhau (kiểu đó hay bị
   mạng di động và mạng công ty chặn) mà gửi tin qua vài trạm chuyển tiếp MQTT công cộng bằng WebSocket, nối cùng lúc nhiều trạm để
   một trạm hỏng thì vẫn chơi được. Giao diện giống kho dữ liệu "db" mà online.js đang dùng. */
(function(){
const lget=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lset=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const sget=k=>{try{return sessionStorage.getItem(k)}catch(e){return null}},sset=(k,v)=>{try{sessionStorage.setItem(k,v)}catch(e){}};
const rid=n=>Array.from({length:n},()=>'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random()*36)]).join('');
/* Mỗi thẻ trình duyệt là một người chơi riêng, tải lại thẻ thì vẫn là người đó */
let uid=sget('domdom-uid');if(!uid){uid=rid(10);sset('domdom-uid',uid)}
const Q=new URLSearchParams(location.search).get('mq');
/* Trạm đầu tiên chạy trên cổng 443 nên qua được cả những mạng chặn cổng lạ; tên và mật khẩu "public" là tài khoản công khai của trạm đó */
const URLS=Q?Q.split(','):['wss://public:public@public.cloud.shiftr.io','wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://mqtt.eclipseprojects.io/mqtt','wss://test.mosquitto.org:8081/mqtt'];
const TOPIC='hmdz-game/v1/';

/* ---------- máy khách MQTT 3.1.1 tối giản: CONNECT, SUBSCRIBE, PUBLISH QoS 0, PINGREQ ---------- */
const enc=new TextEncoder(),dec=new TextDecoder(),u8=a=>Uint8Array.from(a);
const cat=(...a)=>{const o=new Uint8Array(a.reduce((s,x)=>s+x.length,0));let k=0;for(const x of a){o.set(x,k);k+=x.length}return o};
const str=s=>{const b=enc.encode(s);return cat(u8([b.length>>8,b.length&255]),b)};
function packet(type,body){const len=[];let n=body.length;do{let d=n%128;n=Math.floor(n/128);if(n)d|=128;len.push(d)}while(n);return cat(u8([type]),u8(len),body)}
let links=[],topicIn=null,topicOut=null,onMsg=()=>{},onUp=()=>{};
function link(full){
  let url=full,user='',pass='';try{const u=new URL(full);user=decodeURIComponent(u.username);pass=decodeURIComponent(u.password);u.username='';u.password='';url=u.href}catch(e){}
  const L={url,ws:null,open:false,buf:new Uint8Array(0),timer:0,ping:0,wait:1500,dead:false,tries:0,why:''};
  const sub=()=>{if(L.open&&topicIn)try{L.ws.send(packet(0x82,cat(u8([0,1]),str(topicIn),u8([0]))))}catch(e){}};
  function retry(){if(L.dead)return;clearTimeout(L.timer);L.timer=setTimeout(connect,L.wait);L.wait=Math.min(10000,L.wait*1.6)}
  function parse(ws){
    for(;;){
      const b=L.buf;if(b.length<2)return;let mul=1,len=0,i=1,d;
      do{if(i>=b.length)return;d=b[i++];len+=(d&127)*mul;mul*=128}while((d&128)&&i<5);
      if(b.length<i+len)return;const head=b[0],body=b.subarray(i,i+len);L.buf=b.slice(i+len);
      if(head>>4===2){if(body[1]!==0){L.why='trạm từ chối, mã '+body[1];try{ws.close()}catch(e){}return}L.open=true;L.why='';L.wait=1500;sub();clearInterval(L.ping);L.ping=setInterval(()=>{try{ws.send(u8([0xC0,0]))}catch(e){}},25000);onUp(L)}
      else if(head>>4===3){const tl=(body[0]<<8)|body[1],topic=dec.decode(body.subarray(2,2+tl));let m=null;try{m=JSON.parse(dec.decode(body.subarray(2+tl+((head&6)?2:0))))}catch(e){}if(m&&topic===topicIn)onMsg(m)}
    }
  }
  function connect(){
    if(L.dead)return;L.tries++;let ws;try{ws=new WebSocket(url,'mqtt')}catch(e){L.why='không mở được kết nối';retry();return}
    L.ws=ws;ws.binaryType='arraybuffer';L.buf=new Uint8Array(0);
    ws.onopen=()=>{try{ws.send(packet(0x10,user?cat(str('MQTT'),u8([4,0xC2,0,60]),str('hmdz_'+rid(12)),str(user),str(pass)):cat(str('MQTT'),u8([4,2,0,60]),str('hmdz_'+rid(12)))))}catch(e){}};
    ws.onmessage=e=>{if(L.ws!==ws||typeof e.data==='string')return;L.buf=cat(L.buf,new Uint8Array(e.data));parse(ws)};
    ws.onclose=e=>{if(L.ws!==ws)return;L.open=false;L.why='đóng với mã '+e.code;clearInterval(L.ping);retry()};
    ws.onerror=()=>{try{ws.close()}catch(e){}};
  }
  L.sub=sub;
  L.pub=m=>{if(!L.open||!topicOut)return false;try{L.ws.send(packet(0x30,cat(str(topicOut),enc.encode(JSON.stringify(m)))));return true}catch(e){return false}};
  L.close=()=>{L.dead=true;clearTimeout(L.timer);clearInterval(L.ping);const ws=L.ws;L.ws=null;L.open=false;try{if(ws)ws.close()}catch(e){}};
  connect();return L;
}
const warm=()=>{if(!links.length)links=URLS.map(link)},pub=m=>links.reduce((ok,L)=>L.pub(m)||ok,false);

/* ---------- phòng: chủ phòng giữ dữ liệu, khách gửi thay đổi và nhận bản chụp ---------- */
let role=null,code=null,docs={},seen={},ver=0,tick=0,gk='',seq=0,pend=[],lastN=0,heard=0,first=null,lost=false;
const subs=new Set(),errs=new Set(),fire=()=>subs.forEach(f=>{try{f()}catch(e){}});
const okPath=p=>typeof p==='string'&&p.length<200&&p.indexOf('rooms/'+code)===0;
function apply(p,v){if(v===undefined)delete docs[p];else docs[p]=v}
function save(){if(role==='host')sset('domdom-room',JSON.stringify({code,docs,seen}))}
function cast(){if(role!=='host')return;ver=Math.max(Date.now(),ver+1);pub({t:'state',n:ver,docs,seen})}
/* Các kết nối tới trạm được giữ suốt thời gian mở trang; đổi phòng chỉ cần đăng ký chủ đề mới */
function stop(){clearInterval(tick);role=null;code=null;docs={};seen={};pend=[];topicIn=topicOut=null;first=null;onMsg=()=>{};onUp=()=>{}}
function start(c,r){
  stop();role=r;code=c;topicIn=TOPIC+c+(r==='host'?'/up':'/down');topicOut=TOPIC+c+(r==='host'?'/down':'/up');warm();links.forEach(L=>L.sub());
}
const anyUp=()=>links.some(L=>L.open);
function host(c){
  if(role==='host'&&code===c)return Promise.resolve();
  return new Promise((res,rej)=>{
    start(c,'host');let done=false;
    try{const s=JSON.parse(sget('domdom-room')||'null');if(s&&s.code===c&&s.docs){docs=s.docs;seen=s.seen||{}}}catch(e){}
    const timer=setTimeout(()=>{if(done)return;done=true;stop();rej(new Error('timeout'))},12000);
    onUp=()=>{cast();if(!done){done=true;clearTimeout(timer);save();res()}};
    onMsg=m=>{
      if(m.t==='hi'){cast();return}
      if((m.t!=='set'&&m.t!=='del')||typeof m.u!=='string'||typeof m.k!=='string'||!Number.isInteger(m.s)||!okPath(m.p))return;
      const key=m.u.slice(0,20)+':'+m.k.slice(0,12),at=seen[key]||0;if(m.s!==at+1){if(m.s<=at)cast();return}
      if(m.t==='set'){try{if(JSON.stringify(m.v).length>60000)return}catch(e){return}apply(m.p,m.v)}else apply(m.p,undefined);
      seen[key]=m.s;save();fire();cast()};
    tick=setInterval(cast,4000);if(anyUp())onUp();
  });
}
function join(c){
  if(code===c&&role)return Promise.resolve();
  let saved=null;try{saved=JSON.parse(sget('domdom-room')||'null')}catch(e){}
  if(saved&&saved.code===c)return host(c);
  return new Promise((res,rej)=>{
    start(c,'guest');gk=rid(8);seq=0;lastN=0;heard=0;lost=false;let done=false;
    const timer=setTimeout(()=>{if(done)return;done=true;stop();rej(new Error('timeout'))},16000);
    first=()=>{if(done)return;done=true;clearTimeout(timer);res()};
    const again=()=>{if(!heard)pub({t:'hi'});pend.forEach(pub)};
    onUp=again;
    onMsg=m=>{
      if(m.t!=='state'||!m.docs||typeof m.docs!=='object'||!(m.n>lastN))return;
      lastN=m.n;heard=Date.now();lost=false;const at=(m.seen||{})[uid+':'+gk]||0;pend=pend.filter(o=>o.s>at);
      docs=m.docs;pend.forEach(o=>apply(o.p,o.t==='del'?undefined:o.v));if(first){first();first=null}fire()};
    again();tick=setInterval(()=>{again();if(heard&&!lost&&Date.now()-heard>25000){lost=true;errs.forEach(f=>{try{f({code:'unavailable'})}catch(e){}})}},1500);
  });
}
function put(p,v){
  if(!role||!okPath(p))return Promise.reject({code:'unavailable'});
  const val=v===undefined?undefined:JSON.parse(JSON.stringify(v));apply(p,val);
  if(role==='host'){save();cast()}else{const o={t:val===undefined?'del':'set',p,v:val,u:uid,k:gk,s:++seq};pend.push(o);pub(o)}
  fire();return Promise.resolve();
}
const snap=p=>{const d=docs[p];return{id:p.split('/').pop(),exists:d!==undefined,data:()=>d,metadata:{fromCache:false,hasPendingWrites:false}}};
const watch=(read,next,err)=>{let last;const f=()=>{const s=read();if(s[0]!==last){last=s[0];next(s[1]())}};subs.add(f);if(err)errs.add(err);setTimeout(f,0);return()=>{subs.delete(f);if(err)errs.delete(err)}};
const doc=p=>({id:p.split('/').pop(),path:p,get:()=>Promise.resolve(snap(p)),set:v=>put(p,v),delete:()=>put(p,undefined),collection:n=>col(p+'/'+n),
  onSnapshot:(next,err)=>watch(()=>[JSON.stringify(docs[p]),()=>snap(p)],next,err)});
const col=p=>({path:p,doc:id=>doc(p+'/'+id),onSnapshot:(next,err)=>watch(()=>{const n=p.split('/').length+1,ks=Object.keys(docs).filter(k=>k.indexOf(p+'/')===0&&k.split('/').length===n).sort();
  return[JSON.stringify(ks.map(k=>[k,docs[k]])),()=>({docs:ks.map(snap),size:ks.length,empty:!ks.length,metadata:{fromCache:false}})]},next,err)});
window.DQ_NET={uid,db:{doc,collection:col,host,join},user:{id:()=>Promise.resolve(uid),can:()=>Promise.resolve(true),profiles:()=>Promise.resolve({})},
  nick:()=>String(lget('domdom-ten')||'').slice(0,24),setNick:v=>lset('domdom-ten',String(v||'').slice(0,24)),
  warm,links:()=>[links.filter(L=>L.open).length,URLS.length],detail:()=>links.map(L=>({url:L.url,open:L.open,tries:L.tries,why:L.why}))};
})();
