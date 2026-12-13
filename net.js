/* Chơi qua mạng khi trang KHÔNG chạy trong Claude (ví dụ khi đưa lên Vercel).
   Không có máy chủ: chủ phòng giữ dữ liệu phòng trong trình duyệt của mình, khách nối thẳng tới chủ phòng bằng WebRTC
   qua thư viện PeerJS (peerjs.min.js, chỉ tải khi cần). Giao diện giống kho dữ liệu "db" mà online.js đang dùng. */
(function(){
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let uid=get('domdom-uid');
if(!uid){uid=Array.from({length:10},()=>'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random()*36)]).join('');set('domdom-uid',uid)}
let Peer=null,peer=null,role=null,code=null,docs={},conns=[],hostConn=null;const subs=new Set(),errs=new Set();
const fire=()=>subs.forEach(f=>{try{f()}catch(e){}}),pid=c=>'domdom-phong-'+c;
function lib(){return Peer?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='peerjs.min.js';s.onload=()=>{Peer=window.Peer;if(Peer)res();else rej(new Error('peer'))};s.onerror=()=>rej(new Error('peer'));document.head.append(s)})}
function opts(){const o=new URLSearchParams(location.search).get('peer');if(!o)return{};const a=o.split(':');return{host:a[0],port:+a[1]||9000,path:'/',secure:false}}
function stop(){try{if(peer)peer.destroy()}catch(e){}peer=null;role=null;code=null;docs={};conns=[];hostConn=null}
function save(){if(role==='host')try{sessionStorage.setItem('domdom-room',JSON.stringify({code,docs}))}catch(e){}}
const okPath=p=>typeof p==='string'&&p.length<200&&p.indexOf('rooms/'+code)===0;
function apply(p,v){if(v===undefined)delete docs[p];else docs[p]=v}
function cast(){const m={t:'state',docs};conns.forEach(c=>{try{if(c.open)c.send(m)}catch(e){}})}
function host(c){
  if(role==='host'&&code===c)return Promise.resolve();
  return lib().then(()=>new Promise((res,rej)=>{
    stop();const p=new Peer(pid(c),opts());let done=false;
    const fail=e=>{if(done)return;done=true;clearTimeout(timer);try{p.destroy()}catch(x){}rej(e||new Error('timeout'))},timer=setTimeout(fail,15000);
    p.on('open',()=>{if(done)return;done=true;clearTimeout(timer);peer=p;role='host';code=c;
      try{const s=JSON.parse(sessionStorage.getItem('domdom-room')||'null');if(s&&s.code===c&&s.docs)docs=s.docs}catch(e){}
      save();res()});
    p.on('error',fail);
    p.on('disconnected',()=>{try{p.reconnect()}catch(e){}});
    p.on('connection',conn=>{conns.push(conn);
      conn.on('open',()=>{try{conn.send({t:'state',docs})}catch(e){}});
      conn.on('data',m=>{
        if(!m||!okPath(m.p))return;
        if(m.t==='set'){try{if(JSON.stringify(m.v).length>60000)return}catch(e){return}apply(m.p,m.v)}else if(m.t==='del')apply(m.p,undefined);else return;
        save();fire();cast()});
      conn.on('close',()=>{conns=conns.filter(x=>x!==conn)})});
  }));
}
let tries=0,rt=0;
function retry(){
  if(role!=='guest'||!peer||peer.destroyed)return;
  if(++tries>20){errs.forEach(f=>{try{f({code:'unavailable'})}catch(e){}});errs.clear();return}
  clearTimeout(rt);rt=setTimeout(()=>{if(role!=='guest'||!peer||peer.destroyed)return;if(peer.disconnected){try{peer.reconnect()}catch(e){}}link(peer,code)},1500);
}
function link(p,c,first){
  const conn=p.connect(pid(c),{reliable:true});
  conn.on('data',m=>{if(!m||m.t!=='state'||!m.docs||typeof m.docs!=='object')return;docs=m.docs;hostConn=conn;tries=0;if(first){first();first=null}fire()});
  conn.on('close',()=>{if(hostConn===conn)retry()});
}
function join(c,n){
  if(code===c&&role)return Promise.resolve();
  let saved=null;try{saved=JSON.parse(sessionStorage.getItem('domdom-room')||'null')}catch(e){}
  if(saved&&saved.code===c)return host(c).catch(e=>(n||0)<5?new Promise(r=>setTimeout(r,1500)).then(()=>join(c,(n||0)+1)):Promise.reject(e));
  return lib().then(()=>new Promise((res,rej)=>{
    stop();const p=new Peer(opts());let done=false;tries=0;
    const fail=e=>{if(done){retry();return}done=true;clearTimeout(timer);try{p.destroy()}catch(x){}rej(e||new Error('timeout'))},timer=setTimeout(()=>{if(!done)fail()},20000);
    p.on('error',fail);
    p.on('open',()=>{if(done)return;link(p,c,()=>{done=true;clearTimeout(timer);peer=p;role='guest';code=c;res()})});
  }));
}
function put(p,v){
  if(!role||!okPath(p))return Promise.reject({code:'unavailable'});
  apply(p,v===undefined?undefined:JSON.parse(JSON.stringify(v)));
  if(role==='host'){save();cast()}else{try{hostConn.send(v===undefined?{t:'del',p}:{t:'set',p,v})}catch(e){return Promise.reject({code:'unavailable'})}}
  fire();return Promise.resolve();
}
const snap=p=>{const d=docs[p];return{id:p.split('/').pop(),exists:d!==undefined,data:()=>d,metadata:{fromCache:false,hasPendingWrites:false}}};
const watch=(read,next,err)=>{let last;const f=()=>{const s=read();if(s[0]!==last){last=s[0];next(s[1]())}};subs.add(f);if(err)errs.add(err);setTimeout(f,0);return()=>{subs.delete(f);if(err)errs.delete(err)}};
const doc=p=>({id:p.split('/').pop(),path:p,get:()=>Promise.resolve(snap(p)),set:v=>put(p,v),delete:()=>put(p,undefined),collection:n=>col(p+'/'+n),
  onSnapshot:(next,err)=>watch(()=>[JSON.stringify(docs[p]),()=>snap(p)],next,err)});
const col=p=>({path:p,doc:id=>doc(p+'/'+id),onSnapshot:(next,err)=>watch(()=>{const n=p.split('/').length+1,ks=Object.keys(docs).filter(k=>k.indexOf(p+'/')===0&&k.split('/').length===n).sort();
  return[JSON.stringify(ks.map(k=>[k,docs[k]])),()=>({docs:ks.map(snap),size:ks.length,empty:!ks.length,metadata:{fromCache:false}})]},next,err)});
window.DQ_NET={uid,db:{doc,collection:col,host,join},user:{id:()=>Promise.resolve(uid),can:()=>Promise.resolve(true),profiles:()=>Promise.resolve({})},
  nick:()=>String(get('domdom-ten')||'').slice(0,24),setNick:v=>set('domdom-ten',String(v||'').slice(0,24))};
})();
