/* Chơi qua mạng. Mỗi phòng là một tài liệu trong kho dữ liệu chung của trang (capability "db"):
   rooms/<mã>            do chủ phòng ghi (và người đang tới lượt ở trò đi theo lượt)
   rooms/<mã>/seats/<id> mỗi người tự ghi chỗ ngồi của mình
   rooms/<mã>/moves/<id> mỗi người tự ghi lựa chọn của mình trong vòng hiện tại
   Danh tính lấy từ capability "user". Dữ liệu của người khác luôn được coi là chưa tin cậy và chỉ đưa vào trang dưới dạng chữ. */
(function(){
const btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);
const table=(head,rows,meRow)=>h('table',{class:'tbl'},h('thead',null,h('tr',null,head.map(t=>h('th',{scope:'col'},t)))),h('tbody',null,rows.map((r,i)=>h('tr',{class:i===meRow?'me':null},r.map(c=>h('td',null,c))))));
const O={db:null,user:null,uid:null,canWrite:null},names={};
let initP=null;
function init(){
  if(initP)return initP;
  initP=(async()=>{
    if(!window.claude||typeof window.claude.use!=='function'){const N=window.DQ_NET;if(!N)return false;O.db=N.db;O.user=N.user;O.uid=N.uid;O.canWrite=true;O.alone=true;return true}
    const wait=p=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),20000))]);
    const db=await wait(window.claude.use('db')),user=await wait(window.claude.use('user'));
    if(!db||!user)return false;
    const uid=await user.id();if(!uid)return false;
    let cw=null;try{cw=await user.can('data.write')}catch(e){}
    O.db=db;O.user=user;O.uid=uid;O.canWrite=cw;return true;
  })().catch(()=>false);
  return initP;
}

/* ---------- luật từng trò, viết lại dạng hàm thuần để mọi máy tính ra cùng kết quả ---------- */
const sim=(total,extra)=>n=>Object.assign({r:1,total,scores:Array(n).fill(0),last:null},extra?extra(n):{});
const AD={
 'thieu-so':{type:'sim',min:3,max:8,init:sim(7),
  ask(box,st,me,submit){box.append(h('p',{class:'note'},'Bên ít người hơn sẽ ăn điểm.'),h('div',{class:'actions'},btn('Cửa A',()=>submit(0),true),btn('Cửa B',()=>submit(1),true)))},
  resolve(st,mv){
    const p=mv.map(v=>v===1?1:0),nB=p.reduce((a,b)=>a+b,0),nA=p.length-nB,minor=!nA||!nB||nA===nB?-1:nA<nB?0:1,sc=st.scores.slice();
    if(minor>=0)p.forEach((x,i)=>{if(x===minor)sc[i]+=minor===0?nB:nA});
    return{r:st.r+1,total:st.total,scores:sc,last:{p:p.map(x=>'AB'[x]),text:`Cửa A có ${nA} người, cửa B có ${nB} người.`+(minor<0?' Không ai ghi điểm.':` Cửa ${'AB'[minor]} thắng.`)},done:st.r>=st.total};
  }},
 'hai-phan-ba':{type:'sim',min:2,max:8,init:sim(5),
  ask(box,st,me,submit){box.append(h('p',{class:'note'},'Chọn một số nguyên từ 0 đến 100. Ai gần hai phần ba trung bình nhất được điểm.'),askNumber('on-so','Số bạn chọn',v=>{if(v>=0&&v<=100&&v%1===0)submit(v)},{min:0,max:100,step:1}))},
  resolve(st,mv){
    const g=mv.map(v=>Math.max(0,Math.min(100,Math.round(Number(v)||0)))),t=g.reduce((a,b)=>a+b,0)/g.length*2/3,d=g.map(x=>Math.abs(x-t)),m=Math.min(...d);
    return{r:st.r+1,total:st.total,scores:st.scores.map((s,i)=>s+(d[i]-m<1e-9?1:0)),last:{p:g,text:`Hai phần ba của trung bình là ${t.toFixed(1)}.`},done:st.r>=st.total};
  }},
 'la-thap':{type:'sim',min:2,max:8,init:sim(6,n=>({hands:Array.from({length:n},()=>[1,2,3,4,5,6,7])})),
  ask(box,st,me,submit){box.append(h('p',{class:'note'},'Lá nhỏ nhất mà không ai đánh trùng sẽ thắng vòng.'),h('div',{class:'hand'},st.hands[me].map(c=>h('button',{class:'pcard',type:'button','aria-label':'Đánh lá '+c,onclick:()=>submit(c)},c))))},
  resolve(st,mv){
    const played=mv.map((v,i)=>st.hands[i].includes(v)?v:st.hands[i][0]),hands=st.hands.map((hd,i)=>hd.filter(x=>x!==played[i])),cnt={};played.forEach(v=>{cnt[v]=(cnt[v]||0)+1});
    const u=played.filter(v=>cnt[v]===1),low=u.length?Math.min(...u):0,w=low?played.indexOf(low):-1,sc=st.scores.slice();if(w>=0)sc[w]+=low;
    return{r:st.r+1,total:st.total,scores:sc,hands,last:{p:played,text:w<0?'Lá nào cũng trùng, không ai ghi điểm.':`Lá ${low} thắng vòng này.`},done:st.r>=st.total};
  }},
 'qua-tai':{type:'sim',min:2,max:8,init:sim(6,n=>({left:Array.from({length:n},()=>[1,2,3,4,5,6])})),
  ask(box,st,me,submit){
    let w=null;const row=h('div',{class:'row',role:'group','aria-label':'Quả cân của bạn'}),acts=h('div',{class:'actions'});
    const paint=()=>{row.replaceChildren(...st.left[me].map(v=>h('button',{class:'pick',type:'button','aria-pressed':String(w===v),onclick:()=>{w=v;paint()}},v)));acts.replaceChildren(...[0,1,2].map(k=>btn('Đặt lên cân '+'ABC'[k],()=>submit({w,s:k}),true,w==null)))};
    paint();box.append(h('p',{class:'note'},`Chọn một quả cân rồi chọn cân. Mỗi cân chịu tối đa ${6+st.scores.length}.`),row,acts);
  },
  resolve(st,mv){
    const cap=6+mv.length,put=mv.map((v,i)=>({w:v&&st.left[i].includes(v.w)?v.w:st.left[i][0],s:v&&[0,1,2].includes(v.s)?v.s:0})),left=st.left.map((l,i)=>l.filter(x=>x!==put[i].w)),sc=st.scores.slice(),info=[];
    for(let s=0;s<3;s++){
      const on=put.map((p,i)=>({i,w:p.w,s:p.s})).filter(p=>p.s===s),tot=on.reduce((a,p)=>a+p.w,0);if(!on.length)continue;
      if(tot>cap){info.push(`cân ${'ABC'[s]} gãy vì nặng ${tot}`);continue}
      const mx=Math.max(...on.map(p=>p.w)),solo=on.length>=2&&on.filter(p=>p.w===mx).length===1;on.forEach(p=>{sc[p.i]+=p.w*(solo&&p.w===mx?2:1)});info.push(`cân ${'ABC'[s]} trụ được với ${tot}`);
    }
    return{r:st.r+1,total:st.total,scores:sc,left,last:{p:put.map(p=>`${p.w} → ${'ABC'[p.s]}`),text:'Vòng vừa rồi: '+info.join(', ')+'.'},done:st.r>=st.total};
  }},
 'ca-ro':{type:'turn',min:2,max:2,init:()=>({b:'0'.repeat(169),turn:0,last:-1,line:[],winner:-1}),
  view(box,st,me,commit){
    const N=13,grid=h('div',{class:'goban'});
    for(let i=0;i<N*N;i++){const v=st.b[i];grid.append(h('button',{type:'button','data-p':v==='0'?null:v,class:(i===st.last?'last ':'')+(st.line.includes(i)?'win':''),'aria-label':`Hàng ${(i/N|0)+1}, cột ${i%N+1}`+(v==='1'?', quân vàng':v==='2'?', quân xanh':''),
      onclick:()=>{
        if(st.winner>=0||me!==st.turn||v!=='0')return;
        const p=String(st.turn+1),b=st.b.slice(0,i)+p+st.b.slice(i+1),x=i%N,y=i/N|0;let line=[];
        for(const[dx,dy]of[[1,0],[0,1],[1,1],[1,-1]]){const run=[i];for(const s of[1,-1]){let cx=x+dx*s,cy=y+dy*s;while(cx>=0&&cy>=0&&cx<N&&cy<N&&b[cy*N+cx]===p){run.push(cy*N+cx);cx+=dx*s;cy+=dy*s}}if(run.length>=5){line=run;break}}
        commit({b,turn:1-st.turn,last:i,line,winner:line.length?st.turn:b.includes('0')?-1:2});
      }}))}
    box.append(grid);
  },
  text:(st,me,label)=>st.winner===2?'Hòa, bàn đã kín.':st.winner>=0?`${label(st.winner)} thắng với năm quân thẳng hàng.`:`Lượt của ${label(st.turn)} (${st.turn?'quân xanh':'quân vàng'}).`,
  info:(st,lab)=>h('p',{class:'note'},`${lab(0)}: quân vàng · ${lab(1)}: quân xanh`)},
 'nim':{type:'turn',min:2,max:2,init:()=>({heaps:[1,3,5,7],turn:0,winner:-1}),
  view(box,st,me,commit){
    const lock=st.winner>=0||me!==st.turn;
    box.append(h('div',{class:'nim'},st.heaps.map((n,r)=>h('div',{class:'nim-row'},Array.from({length:n},(_,i)=>h('button',{class:'stone',type:'button',disabled:lock,'aria-label':`Hàng ${r+1}, lấy ${n-i} viên`,
      onclick:()=>{const heaps=st.heaps.slice();heaps[r]-=n-i;commit({heaps,turn:1-st.turn,winner:heaps.every(x=>!x)?1-st.turn:-1})}}))))));
  },
  text:(st,me,label)=>st.winner>=0?`${label(st.winner)} thắng: ${label(1-st.winner)} đã phải lấy viên cuối.`:`Lượt của ${label(st.turn)}. Bấm một viên để lấy nó cùng các viên bên phải.`,
  info:(st,lab)=>h('p',{class:'note'},`${lab(0)} đi trước · ${lab(1)} đi sau`)}
};
AD['thieu-so'].bot=()=>rnd(2);AD['hai-phan-ba'].bot=()=>8+rnd(34);AD['la-thap'].bot=(st,i)=>st.hands[i][rnd(st.hands[i].length)];AD['qua-tai'].bot=(st,i)=>({w:st.left[i][rnd(st.left[i].length)],s:rnd(3)});
window.DQ_AD=AD;
/* Trò nào không có luật đấu trực tiếp thì vào phòng theo kiểu thi đấu: mỗi người tự chơi trên máy mình, cùng một hạt giống ngẫu nhiên, rồi so kết quả */
const seatText=a=>{const bots=a.type==='sim'?!!a.bot:a.type==='turn'?!!a.botPlay:!!(a.bot&&a.botPlay),lo=bots?Math.min(2,a.min):a.min;return(lo===a.max?lo:lo+'–'+a.max)+' bạn'+(bots&&a.min>2?', thiếu người thì thêm bot':'')},DUEL={type:'duel',min:2,max:8},BOTN=['Mochi','Bánh Bao','Trà Sữa','Kẹo Dẻo','Su Kem','Bắp Rang'],isBot=id=>String(id).slice(0,4)==='bot-';

/* ---------- màn hình phòng ---------- */
window.onlineView=function(app,rawCode){
  const code=(rawCode||'').toUpperCase().replace(/[^A-Z]/g,'');
  let busy=false,redo=false,dead=false,R=null,unsubs=[],sig='',askKey='',loadTimer=0,doneRound=-1,note='',duelStop=null,duelRand=null,botTimer=0,botRound=-1,stopAsk=-1,goneFor='';
  const status=h('p',{class:'status','aria-live':'polite'}),askBox=h('div',{class:'game'}),info=h('div',{class:'game',style:'margin-top:18px'}),acts=h('div',{class:'actions',style:'margin-top:16px'});
  app.append(h('a',{class:'back',href:code?'#phong':'#'},code?'← Danh sách phòng':'← Quay lại'),h('h1',{class:'page-title',style:'font-size:clamp(28px,5vw,42px);margin-bottom:14px'},code?'Phòng '+code:'Rủ bạn chơi qua mạng'),status,askBox,info,acts);
  /* Trò chuyện trong phòng. Mỗi người giữ 8 tin gần nhất của mình trong tài liệu rooms/<mã>/chat/<id của mình>; mọi máy gộp lại theo giờ gửi. */
  const chatLog=h('div',{class:'chat-log',role:'log','aria-live':'polite','aria-label':'Tin nhắn trong phòng',tabindex:0}),
    chatIn=h('input',{class:'num',type:'text',maxlength:200,autocomplete:'off',enterkeyhint:'send',placeholder:'Nhắn gì đó cho cả phòng…','aria-label':'Tin nhắn gửi cả phòng'}),
    chat=h('form',{class:'chat',hidden:true,onsubmit:e=>{e.preventDefault();chatSend()}},h('h2',{class:'chat-t'},'Trò chuyện'),chatLog,h('div',{class:'chat-f'},chatIn,h('button',{class:'btn primary',type:'submit'},'Gửi')));
  let chatDocs={},chatMine=[],chatTop=0,chatSeen=-1,chatAt=0,chatOut=[];
  if(code)app.append(chat);
  function chatPaint(){
    const all=[];Object.keys(chatDocs).forEach(id=>{if(chatOut.includes(id))return;const d=chatDocs[id]||{},nm=String(d.name||names[id]||'Một bạn').slice(0,24);
      (Array.isArray(d.m)?d.m:[]).slice(-8).forEach(x=>{if(Array.isArray(x)&&typeof x[1]==='string'&&x[1])all.push({t:Number(x[0])||0,id,nm,text:x[1].slice(0,200)})})});
    all.sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));const show=all.slice(-40),top=show.length?show[show.length-1].t:0;
    const stick=chatLog.scrollHeight-chatLog.scrollTop-chatLog.clientHeight<40;
    chatLog.replaceChildren(...(show.length?show.map(m=>h('p',{class:m.id===O.uid?'me':''},h('b',null,(m.id===O.uid?'Bạn':m.nm)+': '),m.text)):[h('p',{class:'note'},'Chưa ai nói gì. Bạn mở lời trước đi nè.')]));
    if(stick)chatLog.scrollTop=chatLog.scrollHeight;
    if(chatSeen>=0&&top>chatSeen&&show[show.length-1].id!==O.uid&&typeof sfx!=='undefined')sfx.tap();
    chatSeen=top;chatTop=Math.max(chatTop,top);
  }
  function chatSend(){
    const text=chatIn.value.replace(/\s+/g,' ').trim().slice(0,200);if(!text||!R||!R.ref||Date.now()-chatAt<600)return;chatAt=Date.now();
    chatMine=chatMine.concat([[Math.max(Date.now(),chatTop+1),text]]).slice(-8);chatIn.value='';
    const nm=String((O.alone?window.DQ_NET.nick():names[O.uid])||(O.alone?'Khách '+O.uid.slice(0,3):'')).slice(0,24);
    chatDocs[O.uid]={name:nm,m:chatMine};chatPaint();chatLog.scrollTop=chatLog.scrollHeight;
    R.ref.collection('chat').doc(O.uid).set({name:nm,m:chatMine}).catch(fail);
  }
  const fail=e=>{note=e&&e.code==='invalid_argument'?'Trang không cho bạn ghi dữ liệu. Chủ trang cần chia sẻ trang này cho bạn với quyền chỉnh sửa hoặc đóng góp, không phải chỉ xem.':'Không ghi được dữ liệu, thử lại sau ít phút.';sig='';paint()};
  const seat=()=>O.alone?{t:Date.now(),name:window.DQ_NET.nick()||'Khách '+O.uid.slice(0,3)}:{t:Date.now()};
  const label=(order,i)=>isBot(order[i])?'Bot '+(BOTN[+String(order[i]).slice(4)-1]||order[i]):(names[order[i]]||'Người chơi '+(i+1))+(order[i]===O.uid?' (bạn)':'');
  function stopDuel(){if(duelStop){try{duelStop()}catch(e){}duelStop=null}if(duelRand){Math.random=duelRand;duelRand=null}}
  function loadNames(ids){const need=ids.filter(id=>!isBot(id)&&!(id in names));if(!need.length)return;need.forEach(id=>{names[id]=''});
    Promise.resolve(O.user.profiles(need)).then(ps=>{need.forEach(id=>{const nm=String((ps&&ps[id]&&ps[id].name)||'').slice(0,40);if(nm)names[id]=nm});sig='';paint()}).catch(()=>{})}
  status.textContent='Đang kết nối tới kho dữ liệu chung…';
  init().then(ok=>{if(dead)return;if(!ok){initP=null;status.textContent='Chưa kết nối được. Chơi qua mạng chỉ chạy khi bạn mở trang này trên claude.ai và đã đăng nhập.';acts.replaceChildren(btn('Thử lại',()=>render(),true));return}if(code)open();else lobby()});

  function lobby(){
    const can=O.canWrite!==false;
    if(O.alone){const nm=h('input',{class:'num',id:'on-ten',type:'text',maxlength:24,autocomplete:'off',style:'width:200px',value:window.DQ_NET.nick(),'aria-label':'Tên hiển thị của bạn',oninput:e=>window.DQ_NET.setNick(e.target.value)});
      askBox.append(h('label',{class:'note',for:'on-ten'},'Tên của bạn trong phòng:'),nm)}
    status.textContent=can?'Mở một phòng rồi gửi mã phòng cho bạn. Khi đã ở trong phòng thì gửi luôn đường dẫn cũng được.':'Bạn đang ở chế độ chỉ xem nên không tạo hay tham gia phòng được. Hãy nhờ chủ trang chia sẻ với quyền chỉnh sửa hoặc đóng góp.';
    if(window.dqPendingRoom){const id=window.dqPendingRoom;window.dqPendingRoom=null;if(can&&GAMES.some(x=>x.id===id)){create(id);return}}
    const inp=h('input',{class:'num',id:'on-ma',type:'text',maxlength:4,autocomplete:'off',style:'width:120px;text-transform:uppercase','aria-label':'Mã phòng gồm bốn chữ cái'});
    const warn=h('p',{class:'note',role:'status'});
    askBox.append(h('h2',{style:'font-size:20px'},'Bạn có mã phòng rồi? Nhập vào đây'),h('form',{class:'ask-num',onsubmit:e=>{e.preventDefault();const c=inp.value.toUpperCase().replace(/[^A-Z]/g,'');if(c.length===4)go('phong-'+c.toLowerCase());else warn.textContent='Mã phòng gồm đúng bốn chữ cái, ví dụ GWZH.'}},inp,h('button',{class:'btn primary',type:'submit'},'Vào phòng')),warn);
    if(O.alone){window.DQ_NET.warm();const net=h('p',{class:'note'}),show=()=>{if(dead||!net.isConnected){clearInterval(iv);return}const l=window.DQ_NET.links();net.textContent=l[0]?`Đường truyền sẵn sàng: đã nối ${l[0]}/${l[1]} trạm chuyển tiếp.`:'Đang nối tới các trạm chuyển tiếp…'},iv=setInterval(show,1200);askBox.append(net);setTimeout(show,0)}
    askBox.append(h('h2',{style:'font-size:20px;margin-top:10px'},'Mở phòng đấu trực tiếp'),h('div',{class:'choices',style:'width:100%'},Object.keys(AD).map(id=>{const g=GAMES.find(x=>x.id===id),a=AD[id];
      return h('button',{class:'choice',type:'button',disabled:!can,style:`--c:var(--${g.cat})`,onclick:()=>create(id)},window.icon?window.icon(g,46):h('span',{class:'pip'}),h('span',{class:'choice-text'},h('b',null,g.name),h('small',null,g.desc),h('small',{class:'tag net',style:'justify-self:start;margin-top:5px'},seatText(a))))})),
      h('h2',{style:'font-size:20px;margin-top:10px'},'Mở phòng thi điểm'),h('p',{class:'note'},'Dành cho mấy trò còn lại: mỗi bạn tự chơi trên máy mình với cùng một đề, bảng điểm cập nhật theo từng người.'),
      h('div',{class:'row'},GAMES.filter(x=>!AD[x.id]).map(x=>h('button',{class:'btn',type:'button',disabled:!can,style:'font-size:14px;padding:7px 12px',onclick:()=>create(x.id)},x.name))),);
    info.append(h('p',{class:'note'},O.alone?'Không cần tài khoản: ai có đường dẫn trang này đều vào chơi được. Dữ liệu phòng nằm trên máy của chủ phòng nên chủ phòng phải mở trang suốt ván. Các máy trao đổi với nhau qua trạm chuyển tiếp công cộng, nên Wi-Fi hay 4G, 5G đều chơi được. Đây là chỗ chơi vui giữa bạn bè chứ không chống gian lận.':'Ai chơi được: bạn bè phải có tài khoản Claude và được bạn chia sẻ trang này với quyền ghi dữ liệu (chỉnh sửa hoặc đóng góp). Người chỉ có quyền xem thì theo dõi được nhưng không tham gia được. Lựa chọn của mỗi người được lưu trong kho dữ liệu chung, nên đây là chỗ chơi vui giữa bạn bè chứ không chống gian lận.'));
  }
  async function create(game){
    status.textContent='Đang mở phòng…';
    try{
      let c,ref;
      for(let k=0;k<6;k++){c=Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[rnd(24)]).join('');ref=O.db.doc('rooms/'+c);
        if(O.db.host){await O.db.host(c);break}else{const s=await ref.get();if(!s.exists)break}}
      await ref.set({game,host:O.uid,order:[],status:'lobby',round:0,state:{},t:Date.now()});
      await ref.collection('seats').doc(O.uid).set(seat());
      if(!dead)go('phong-'+c.toLowerCase());
    }catch(e){if(!dead){if(O.alone)status.textContent='Chưa mở được phòng vì máy này chưa nối được tới trạm chuyển tiếp nào. Bạn kiểm tra mạng rồi thử lại, hoặc mở trang ket-noi.html để xem chi tiết.';else fail(e)}}
  }
  function open(){
    if(O.db.join&&!open.ready){status.textContent='Đang gõ cửa nhà chủ phòng…';
      O.db.join(code).then(()=>{if(!dead){open.ready=true;open()}}).catch(()=>{if(!dead)status.textContent='Không vào được phòng này. Bạn xem lại mã phòng, và nhắn chủ phòng mở lại trang phòng rồi thử lại nha.'});return}
    const ref=O.db.doc('rooms/'+code);R={ref,room:undefined,seats:[],moves:{},fresh:false};
    const err=()=>{if(!dead){clearTimeout(loadTimer);note='Rớt kết nối với phòng mất rồi. Bạn mở lại trang giúp nha.';sig='';paint()}};
    loadTimer=setTimeout(()=>{if(!dead&&R.room===undefined){status.textContent='Chưa tải được dữ liệu phòng. Mạng có thể đang chậm, trang sẽ tự cập nhật khi có dữ liệu.'}},10000);
    unsubs.push(ref.onSnapshot(s=>{if(!s.exists&&s.metadata&&s.metadata.fromCache)return;clearTimeout(loadTimer);R.room=s.exists?s.data():null;paint()},err));
    unsubs.push(ref.collection('seats').onSnapshot(q=>{R.seats=q.docs.map(d=>({id:d.id,t:Number((d.data()||{}).t)||0,name:String((d.data()||{}).name||'').slice(0,24)})).sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));loadNames(R.seats.map(s=>s.id));R.seats.forEach(x=>{if(x.name&&!names[x.id])names[x.id]=x.name});paint()},err));
    unsubs.push(ref.collection('moves').onSnapshot(q=>{R.moves={};q.docs.forEach(d=>{R.moves[d.id]=d.data()||{}});paint()},err));
    unsubs.push(ref.collection('chat').onSnapshot(q=>{const mine=chatDocs[O.uid];chatDocs={};q.docs.forEach(d=>{chatDocs[d.id]=d.data()||{}});
      const got=chatDocs[O.uid];if(got&&Array.isArray(got.m)&&!chatMine.length)chatMine=got.m.slice(-8);else if(mine&&chatMine.length)chatDocs[O.uid]=mine;chatPaint()},()=>{}));
  }
  const keep=d=>{const k=R.room&&R.room.kicked;if(k&&k.length&&!('kicked' in d))d.kicked=k;return d};
  const write=data=>R.ref.set(keep(data)).catch(fail);
  function paint(){
    if(dead||!R||R.room===undefined)return;
    if(busy){redo=true;return}
    const s=JSON.stringify([R.room,R.seats.map(x=>x.id),Object.keys(R.moves).sort().map(k=>[k,R.moves[k].round]),Object.keys(names).map(k=>names[k]),note]);
    if(s===sig)return;sig=s;
    busy=true;
    try{draw()}catch(e){status.textContent='Dữ liệu của phòng này không đọc được.';askBox.replaceChildren();info.replaceChildren();acts.replaceChildren()}
    busy=false;if(redo){redo=false;paint()}
  }
  function draw(){
    const room=R.room;
    if(!room){status.textContent='Không thấy phòng này đâu hết. Bạn xem lại mã phòng nha.';askBox.replaceChildren();info.replaceChildren();acts.replaceChildren();return}
    const g=GAMES.find(x=>x.id===room.game),ad=AD[room.game]||DUEL;if(!g)throw new Error('game');
    const kicked=Array.isArray(room.kicked)?room.kicked.map(String):[],out=kicked.includes(O.uid);
    chat.hidden=out;if(kicked.join()!==chatOut.join()){chatOut=kicked;chatPaint()}
    const host=room.host===O.uid,seated=!out&&R.seats.some(x=>x.id===O.uid),ids=R.seats.map(x=>x.id).filter(id=>!kicked.includes(id));
    if(room.status==='lobby'){
      askKey='';stopDuel();askBox.replaceChildren();
      if(out){
        if(R.seats.some(x=>x.id===O.uid)&&goneFor!==code){goneFor=code;R.ref.collection('seats').doc(O.uid).delete().catch(()=>{})}
        status.textContent='Chủ phòng đã mời bạn ra khỏi phòng này rồi. Muốn chơi tiếp thì nhắn chủ phòng cho vào lại nha.';info.replaceChildren();acts.replaceChildren();return}
      goneFor='';
      const setKick=list=>write(Object.assign({},room,{kicked:list.slice(-40),t:Date.now()}));
      const kick=id=>{setKick(kicked.concat(id));R.ref.collection('seats').doc(id).delete().catch(()=>{})};
      const who=id=>names[id]||'một bạn';
      const canBot=ad.type==='sim'?!!ad.bot:ad.type==='turn'?!!ad.botPlay:ad.type==='mix'?!!(ad.bot&&ad.botPlay):false,bots=canBot?Math.max(0,Math.min(6,Number(room.bots)||0)):0;
      const n=ids.length+bots,okN=n>=ad.min&&n<=ad.max,all=ids.concat(Array.from({length:bots},(_,k)=>'bot-'+(k+1))).slice(0,ad.max),setBots=k=>write(Object.assign({},room,{bots:k,t:Date.now()}));
      status.textContent=(note?note+' ':'')+`${g.name} · phòng chờ. Gửi mã ${code} hoặc đường dẫn trang này cho bạn bè. Cần ${ad.min===ad.max?ad.min:ad.min+' đến '+ad.max} người, đang có ${n}.`+(ad===DUEL?' Đây là phòng thi đấu so kết quả: mỗi người tự chơi trên máy mình.':'');
      info.replaceChildren(...[h('div',{class:'tbl-wrap'},table(['Người chơi','Vai trò'],all.map((id,i)=>[label(all,i),isBot(id)?'Bot':id===room.host?'Chủ phòng':host?h('span',{class:'seat-act'},'Khách',h('button',{class:'btn kick',type:'button','aria-label':'Mời '+who(id)+' ra khỏi phòng',onclick:()=>kick(id)},'Mời ra')):'Khách']),all.indexOf(O.uid))),
        host&&kicked.length?h('p',{class:'note seat-act'},'Đã mời ra: ',kicked.map(id=>h('span',{class:'seat-act'},who(id),h('button',{class:'btn kick',type:'button','aria-label':'Cho '+who(id)+' vào lại phòng',onclick:()=>setKick(kicked.filter(x=>x!==id))},'Cho vào lại')))):null,
        h('p',{class:'note'},g.rules)].filter(Boolean));
      acts.replaceChildren(...[host&&btn('Bắt đầu',()=>write({game:room.game,host:room.host,order:all,bots,status:'play',round:(Number(room.round)||0)+1,state:ad===DUEL?{seed:1+rnd(2147483000),over:false}:ad.init(all.length),t:Date.now()}),true,!okN),
        host&&canBot&&btn('Thêm bot',()=>setBots(bots+1),false,n>=ad.max),host&&canBot&&bots>0&&btn('Bớt bot',()=>setBots(bots-1)),
        !seated&&btn('Tham gia phòng',()=>R.ref.collection('seats').doc(O.uid).set(seat()).catch(fail),true,O.canWrite===false),
        seated&&!host&&btn('Rời phòng',()=>R.ref.collection('seats').doc(O.uid).delete().catch(fail))].filter(Boolean));
      return;
    }
    const order=room.order,me=order.indexOf(O.uid),st=room.state,lab=i=>label(order,i);loadNames(order);
    const again=()=>write({game:room.game,host:room.host,order:[],bots:room.bots||0,status:'lobby',round:room.round,state:{},t:Date.now()});
    if(ad===DUEL){
      const done=!!st.over,val=id=>{const m=R.moves[id];return m&&m.round===room.round&&m.v!=null?m.v:null},vals=order.map(val),have=vals.filter(v=>v!=null),best=have.length?(g.rec.type==='min'?Math.min(...have):Math.max(...have)):null;
      status.textContent=(note?note+' ':'')+`${g.name} · thi đấu so kết quả. `+(done?(best==null?'Chưa ai ghi được kết quả.':`Thắng: ${order.map((_,i)=>i).filter(i=>vals[i]===best).map(lab).join(', ')} với ${g.rec.label(best)}.`):'Mỗi người tự chơi ở khung bên dưới; bảng cuối trang ghi kết quả tốt nhất của từng người. Chủ phòng bấm chốt khi muốn so kết quả.');
      const key='duel|'+room.round+'|'+done+'|'+(me>=0);
      if(key!==askKey){askKey=key;stopDuel();askBox.replaceChildren();
        if(me>=0&&!done){
          let agg=val(O.uid),sent=agg,sd=(Number(st.seed)||1)>>>0;
          duelRand=Math.random;Math.random=function(){sd=(sd+0x6D2B79F5)|0;let t=Math.imul(sd^(sd>>>15),1|sd);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
          const box=h('div',{class:'game',style:`--c:var(--${g.cat})`}),rid=room.round;askBox.append(box);
          duelStop=g.mount(box,{mode:'ai',record(v){const t=g.rec.type;agg=t==='count'?(agg||0)+1:agg==null?v:t==='max'?Math.max(agg,v):Math.min(agg,v);
            if(window.dqSaveRecord)window.dqSaveRecord(g,v);if(agg!==sent){sent=agg;R.ref.collection('moves').doc(O.uid).set({round:rid,v:agg}).catch(fail)}}})||(()=>{});
        }}
      info.replaceChildren(h('div',{class:'tbl-wrap'},table(['Người chơi',g.rec.type==='count'?'Thành tích trong phòng':'Kết quả tốt nhất trong phòng'],order.map((id,i)=>[lab(i),vals[i]==null?'chưa có':g.rec.label(vals[i])]),me)));
      acts.replaceChildren(...(host?[done?btn('Về phòng chờ để chơi ván mới',again,true):btn('Chốt kết quả',()=>write({game:room.game,host:room.host,order,bots:0,status:'play',round:room.round,state:{seed:st.seed,over:true},t:Date.now()}),true)]:[]));
      return;
    }
    const over=!!st.done||st.winner>=0,simNow=ad.type==='sim'||(ad.type==='mix'&&!!st.sim);
    const inRound=id=>isBot(id)||(R.moves[id]&&R.moves[id].round===room.round),waiting=simNow?order.filter(id=>!inRound(id)).length:0;
    let text;
    if(ad.text)text=ad.text(st,me,lab);
    else{const best=ad.low?Math.min(...st.scores):Math.max(...st.scores);
      text=st.done?`Hết ${st.total} vòng. ${st.last.text} Thắng: ${order.map((_,i)=>i).filter(i=>st.scores[i]===best).map(lab).join(', ')}.`:`Vòng ${st.r}/${st.total}. `+(st.last?st.last.text:'')}
    status.textContent=(note?note+' ':'')+`${g.name}. ${text}`+(over?'':me<0?' Bạn đang xem ván này.':simNow?(inRound(O.uid)?` Bạn đã chọn, còn chờ ${waiting} người.`:' Đến lượt bạn chọn.'):'');
    if(simNow){
      const key=room.round+'|'+(me>=0&&!over&&!inRound(O.uid));
      if(key!==askKey){askKey=key;askBox.replaceChildren();if(me>=0&&!over&&!inRound(O.uid))ad.ask(askBox,st,me,v=>{R.ref.collection('moves').doc(O.uid).set({round:room.round,v}).catch(fail)})}
      if(host&&!over&&!waiting&&doneRound!==room.round){doneRound=room.round;const ns=ad.resolve(st,order.map((id,i)=>isBot(id)?ad.bot(st,i):R.moves[id].v));
        R.ref.set(keep({game:room.game,host:room.host,order,bots:room.bots||0,status:'play',round:room.round+1,state:ns,t:Date.now()})).catch(e=>{doneRound=-1;fail(e)})}
    }else{askKey='';askBox.replaceChildren();ad.view(askBox,st,me,ns=>write({game:room.game,host:room.host,order,bots:room.bots||0,status:'play',round:room.round+1,state:ns,t:Date.now()}),lab);
      if(host&&!over&&isBot(order[st.turn])&&botRound!==room.round){botRound=room.round;const rid=room.round;clearTimeout(botTimer);
        botTimer=setTimeout(()=>{if(dead||!R.room||R.room.round!==rid)return;write({game:room.game,host:room.host,order,bots:room.bots||0,status:'play',round:rid+1,state:ad.botPlay(R.room.state,R.room.state.turn),t:Date.now()})},900)}}
    info.replaceChildren(ad.info?ad.info(st,lab,me):h('div',{class:'tbl-wrap'},table(['Người chơi','Vòng này','Vừa chọn',ad.low?'Điểm phạt':'Điểm'],order.map((id,i)=>[lab(i),over?'–':inRound(id)?'Đã chọn':'Đang nghĩ',st.last?st.last.p[i]:'–',st.scores[i]]),me)));
    acts.replaceChildren(...(!host?[]:over?[btn('Về phòng chờ để chơi ván mới',again,true)]:[btn(stopAsk===room.round?'Bấm lần nữa để dừng ván':'Dừng ván, về phòng chờ',()=>{if(stopAsk===room.round){stopAsk=-1;again()}else{stopAsk=room.round;sig='';paint()}})]));
  }
  return()=>{dead=true;stopDuel();clearTimeout(botTimer);clearTimeout(loadTimer);unsubs.forEach(u=>{try{u()}catch(e){}})};
};
})();
