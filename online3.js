/* Hai trò đông người chơi được với bot hoặc qua mạng: Kẻ nội gián và Chợ tin đồn. Dùng DQ_AD và dqSoloRun. */
(function(){
const AD=window.DQ_AD,btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);
const table=(head,rows,meRow)=>h('table',{class:'tbl'},h('thead',null,h('tr',null,head.map(t=>h('th',{scope:'col'},t)))),h('tbody',null,rows.map((r,i)=>h('tr',{class:i===meRow?'me':null},r.map(c=>h('td',null,c))))));
const cp=o=>JSON.parse(JSON.stringify(o));

/* ---------- Kẻ nội gián ---------- */
const K=6,kd=(a,b)=>Math.abs(a%K-b%K)+Math.abs((a/K|0)-(b/K|0)),kNear=c=>Array.from({length:K*K},(_,i)=>i).filter(i=>kd(i,c)<=2);
const kF=st=>st.roles.indexOf('F'),kRole={F:'Kẻ chạy trốn',H:'Thợ săn',M:'Nội gián'};
function kSay(st){
  while(st.k<st.order.length){const hn=st.order[st.k];if(st.roles[hn]==='M'){st.turn=hn;return st}st.said[hn]=kd(st.pos[hn],st.pos[kF(st)]);st.k++}
  st.phase='hunt';st.k=0;st.turn=st.order[0];return st;
}
function kFlee(st,c){const ns=cp(st);ns.pos[kF(st)]=c;ns.phase='say';ns.k=0;ns.said=st.roles.map(()=>null);ns.at=ns.pos.slice();ns.last=`Vòng ${st.round}: kẻ chạy trốn đã di chuyển.`;return kSay(ns)}
function kLie(st,v){const ns=cp(st);ns.said[st.turn]=v;ns.k++;return kSay(ns)}
function kHunt(st,c){
  const ns=cp(st),hn=st.turn;ns.pos[hn]=c;
  if(c===st.pos[kF(st)]){ns.done=true;ns.win='H';ns.last=`Người chơi số ${hn+1} đã bước vào đúng ô của kẻ chạy trốn.`;return ns}
  ns.k++;if(ns.k<ns.order.length){ns.turn=ns.order[ns.k];return ns}
  ns.round++;if(ns.round>8){ns.done=true;ns.win='F';ns.last='Kẻ chạy trốn vẫn tự do sau 8 vòng.';return ns}
  ns.phase='flee';ns.turn=kF(st);return ns;
}
AD['ke-noi-gian']={type:'turn',min:4,max:10,
 init(n,solo){
  const ids=Array.from({length:n},(_,i)=>i),pool=solo?ids.slice(1):ids,f=pool[rnd(pool.length)],roles=ids.map(i=>i===f?'F':'H');
  shuffle(ids.filter(i=>i!==f&&!(solo&&i===0))).slice(0,n>=6?2:1).forEach(i=>{roles[i]='M'});
  const starts=[0,5,30,35,2,33,12,23,18],pos=[];let s=0;ids.forEach(i=>{pos[i]=i===f?[14,15,20,21][rnd(4)]:starts[s++]});
  return{n,roles,pos,at:pos.slice(),round:1,phase:'flee',turn:f,k:0,order:ids.filter(i=>i!==f),said:ids.map(()=>null),done:false,win:'',last:''};
 },
 view(box,st,me,commit){
  const f=kF(st),see=st.done||me===f,mine=!st.done&&me===st.turn,near=mine&&st.phase!=='say'?kNear(st.pos[me]).filter(c=>st.phase==='hunt'||!st.order.some(x=>st.pos[x]===c)):[];
  const grid=h('div',{class:'grid',style:'--n:6;width:min(100%,330px)'});
  for(let c=0;c<K*K;c++){const here=st.order.filter(x=>st.pos[x]===c),isF=see&&st.pos[f]===c;
    grid.append(h('button',{class:'cell'+(isF?' bad':here.includes(me)?' here':here.length?' seen':'')+(near.includes(c)?' next':''),type:'button',disabled:!near.includes(c),
      'aria-label':`Hàng ${(c/K|0)+1}, cột ${c%K+1}`+(here.length?', thợ săn số '+here.map(x=>x+1).join(', '):'')+(isF?', kẻ chạy trốn':''),
      onclick:()=>commit(st.phase==='flee'?kFlee(st,c):kHunt(st,c))},isF?'✕':here.map(x=>x+1).join(' ')))}
  box.append(grid);
  if(me>=0)box.append(h('p',{class:'note'},`Vai của bạn: ${kRole[st.roles[me]]}`+(st.roles[me]==='M'?'. Bạn đứng về phe kẻ chạy trốn và được báo sai khoảng cách.':st.roles[me]==='F'?'. Dấu ✕ là vị trí của bạn; các số là thợ săn.':'. Số của bạn là '+(me+1)+'.')));
  if(mine&&st.phase==='say'){const real=kd(st.pos[me],st.pos[f]),inp=h('input',{class:'num',id:'kng-so',type:'number',min:0,max:10,value:real,'aria-label':'Khoảng cách bạn sẽ báo'});
    box.append(h('p',{class:'note'},`Khoảng cách thật của bạn tới kẻ chạy trốn là ${real}. Bạn muốn báo bao nhiêu?`),h('div',{class:'row'},inp,btn('Báo khoảng cách',()=>{const v=Number(inp.value);if(v>=0&&v<=10&&v%1===0)commit(kLie(st,v))},true)))}
 },
 text(st,me,lab){
  if(st.done)return`${st.last} `+(st.win==='H'?'Phe thợ săn thắng.':'Kẻ chạy trốn và nội gián thắng.')+' Nội gián: '+st.roles.map((r,i)=>r==='M'?lab(i):'').filter(Boolean).join(', ')+'.';
  return`Vòng ${st.round}/8. `+(st.phase==='flee'?`${lab(st.turn)} (kẻ chạy trốn) đang bí mật di chuyển tối đa 2 ô.`:st.phase==='say'?`${lab(st.turn)} đang báo khoảng cách.`:`Lượt của ${lab(st.turn)}: đi tối đa 2 ô; bước vào ô của kẻ chạy trốn là bắt được.`);
 },
 info:(st,lab,me)=>h('div',{class:'tbl-wrap'},table(['Số','Người chơi','Vai','Khoảng cách vừa báo'],st.roles.map((r,i)=>[i+1,lab(i),r==='F'?kRole.F:st.done?kRole[r]:'Thợ săn',r==='F'?'–':st.said[i]==null?'chưa báo':st.said[i]]),me)),
 botPlay(st,i){
  const f=kF(st);
  if(st.phase==='flee'){const cs=kNear(st.pos[i]).filter(c=>!st.order.some(x=>st.pos[x]===c));let best=cs[0],bs=-1;cs.forEach(c=>{const s=Math.min(...st.order.map(x=>kd(c,st.pos[x])))+Math.random();if(s>bs){bs=s;best=c}});return kFlee(st,best)}
  if(st.phase==='say'){const real=kd(st.pos[i],st.pos[f]);let v;do{v=Math.max(0,Math.min(10,real+(rnd(2)?1:-1)*(2+rnd(2))))}while(v===real);return kLie(st,v)}
  const cs=kNear(st.pos[i]);if(st.roles[i]==='M')return kHunt(st,cs[rnd(cs.length)]);
  let goal=0,gs=1e9;for(let c=0;c<K*K;c++){const s=st.order.reduce((a,x)=>a+Math.abs(kd(c,st.at[x])-st.said[x]),0)+Math.random()*.5;if(s<gs){gs=s;goal=c}}
  let best=cs[0],bd=1e9;cs.forEach(c=>{const d=kd(c,goal)+Math.random()*.3;if(d<bd){bd=d;best=c}});return kHunt(st,best);
 },
 won:(st,i)=>(st.win==='H')===(st.roles[i]==='H')};

/* ---------- Chợ tin đồn và Thị trường bí ẩn ---------- */
const R_RULES=[['tăng 2 mỗi vòng',p=>p+2],['giảm 1 mỗi vòng',p=>p-1],['vòng lẻ tăng 3, vòng chẵn giảm 2',(p,r)=>p+(r%2?3:-2)],['vòng lẻ giảm 3, vòng chẵn tăng 4',(p,r)=>p+(r%2?-3:4)],
 ['nửa đầu ván tăng 1, nửa sau tăng 4',(p,r,T)=>p+(r<=T/2?1:4)],['nửa đầu ván giảm 2, nửa sau tăng 5',(p,r,T)=>p+(r<=T/2?-2:5)],['nửa đầu ván tăng 4, nửa sau giảm 5',(p,r,T)=>p+(r<=T/2?4:-5)],
 ['đứng yên, riêng một vòng ở quá nửa ván nhảy vọt thêm 12',(p,r,T)=>p+(r===Math.ceil(T*.6)?12:0)],['mỗi vòng tiến nửa quãng đường về mức 20',p=>p+Math.round((20-p)/2)]];
const market=(S,T,CASH,REV)=>{
 const N=S.length,ix=Array.from({length:N},(_,i)=>i),L=S.split(''),rNext=(st,s)=>Math.max(1,R_RULES[st.rules[s]][1](st.price[s],st.r,T));
 return{type:'sim',min:2,max:8,
 init:n=>({n,r:1,total:T,price:ix.map(()=>10),rules:shuffle([0,1,2,3,4,5,6,7,8]).slice(0,N),cash:Array(n).fill(CASH),shares:Array.from({length:n},()=>ix.map(()=>0)),revealed:[],tips:Array(n).fill(-1),scores:Array(n).fill(CASH),last:null,done:false}),
 ask(box,st,me,submit){
  let orders=[],tip=-1;const list=h('p',{class:'note'}),grid=h('div',{class:'row'}),tipRow=h('div',{class:'row'}),acts=h('div',{class:'actions'});
  const paint=()=>{
    grid.replaceChildren(...L.flatMap((nm,s)=>[btn(`Mua ${nm}`,()=>{if(orders.length<2){orders.push([s,1]);paint()}},false,orders.length>=2),btn(`Bán ${nm}`,()=>{if(orders.length<2){orders.push([s,-1]);paint()}},false,orders.length>=2||st.shares[me][s]<1)]));
    list.textContent='Lệnh vòng này (tối đa 2): '+(orders.map(o=>(o[1]>0?'mua ':'bán ')+S[o[0]]).join(', ')||'chưa có')+(tip>=0?` · mua tin về ${S[tip]} (5 xu)`:'');
    tipRow.replaceChildren(...(st.tips[me]<0&&st.cash[me]>=5?[h('span',{class:'note'},'Một lần mỗi ván, trả 5 xu để biết riêng luật của:'),...L.map((nm,s)=>h('button',{class:'pick',type:'button','aria-pressed':String(tip===s),disabled:st.revealed.includes(s),onclick:()=>{tip=tip===s?-1:s;paint()}},nm))]:[]));
    acts.replaceChildren(btn('Chốt lệnh',()=>submit({t:orders,tip}),true),btn('Xóa lệnh',()=>{orders=[];tip=-1;paint()},false,!orders.length&&tip<0));
  };
  paint();box.append(h('p',{class:'note'},`Bạn có ${st.cash[me]} xu. Mua và bán đều theo giá hiện tại, mỗi lệnh một cổ phiếu.`),grid,tipRow,list,acts);
 },
 resolve(st,mv){
  const ns=cp(st);
  mv.forEach((v,i)=>{
    if(v&&Number.isInteger(v.tip)&&v.tip>=0&&v.tip<N&&ns.tips[i]<0&&ns.cash[i]>=5){ns.cash[i]-=5;ns.tips[i]=v.tip}
    (v&&Array.isArray(v.t)?v.t.slice(0,2):[]).forEach(o=>{const s=o&&o[0],p=st.price[s];if(!(s>=0&&s<N))return;
      if(o[1]>0&&ns.cash[i]>=p){ns.cash[i]-=p;ns.shares[i][s]++}else if(o[1]<0&&ns.shares[i][s]>0){ns.cash[i]+=p;ns.shares[i][s]--}});
  });
  ns.price=st.price.map((_,s)=>rNext(st,s));let note='';
  if(REV.includes(st.r)){const left=ix.filter(s=>!ns.revealed.includes(s));if(left.length){const s=left[rnd(left.length)];ns.revealed.push(s);note=` Luật của ${S[s]} vừa được công bố.`}}
  ns.scores=ns.cash.map((c,i)=>c+ns.shares[i].reduce((a,k,s)=>a+k*ns.price[s],0));ns.r=st.r+1;ns.done=st.r>=st.total;
  ns.last={text:`Giá sau vòng ${st.r}: `+ns.price.map((p,s)=>`${S[s]} ${p}`).join(', ')+'.'+note};return ns;
 },
 text(st,me,lab){const top=Math.max(...st.scores);return st.done?`${st.last.text} Hết ${T} vòng. Giàu nhất: ${st.scores.map((s,i)=>s===top?lab(i):'').filter(Boolean).join(', ')} với ${top} xu.`:`Vòng ${st.r}/${T}. `+(st.last?st.last.text:`${N} cổ phiếu đều bắt đầu ở giá 10, mỗi cổ phiếu chạy theo một luật ẩn.`)},
 info(st,lab,me){
  const rule=s=>st.done||st.revealed.includes(s)?R_RULES[st.rules[s]][0]:me>=0&&st.tips[me]===s?R_RULES[st.rules[s]][0]+' (tin riêng của bạn)':'chưa lộ';
  return h('div',{class:'game'},h('div',{class:'tbl-wrap'},table(['Cổ phiếu','Giá','Luật giá','Bạn giữ'],L.map((nm,s)=>[nm,st.price[s],rule(s),me>=0?st.shares[me][s]:'–']))),
    h('div',{class:'tbl-wrap'},table(['Người chơi','Tổng tài sản'],st.scores.map((s,i)=>[lab(i),st.done||i===me?s+' xu':'giấu kín']),me)));
 },
 bot(st,i){
  const t=[];for(let k=0;k<2;k++){const s=rnd(N),known=st.revealed.includes(s),up=rNext(st,s)-st.price[s];
    if(known?up>0:Math.random()<.55){if(st.cash[i]>=st.price[s]*(t.length+1))t.push([s,1])}else if(st.shares[i][s]>0&&(known?up<0:Math.random()<.5))t.push([s,-1])}
  return{t,tip:-1};
 },
 won:(st,i)=>st.scores[i]===Math.max(...st.scores)}};
AD['cho-tin-don']=market('ABCDE',8,30,[2,4,6]);
AD['thi-truong-bi-an']=market('ABCDEFG',15,100,[5,10]);

GAMES.push(
 {id:'ke-noi-gian',name:'Kẻ nội gián',cat:'mind',players:'1 người và 4 bot, hoặc 4–10 người qua mạng',desc:'Săn một kẻ chạy trốn vô hình, trong khi vài thợ săn đang nói dối.',rules:'Bàn 6 × 6. Một người là kẻ chạy trốn, những người còn lại là thợ săn; một hoặc hai thợ săn bí mật là nội gián, đứng về phe kẻ chạy trốn. Mỗi vòng, kẻ chạy trốn bí mật đi tối đa 2 ô. Sau đó mọi thợ săn báo khoảng cách từ mình tới kẻ chạy trốn (tính theo số bước ngang dọc); nội gián được báo sai. Rồi các thợ săn lần lượt đi tối đa 2 ô. Thợ săn nào bước vào đúng ô của kẻ chạy trốn thì phe thợ săn thật thắng. Nếu sau 8 vòng kẻ chạy trốn vẫn tự do thì kẻ chạy trốn và nội gián thắng. Khi chơi với bot, bạn luôn là thợ săn thật.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:(r,c)=>window.dqSoloRun(r,c,'ke-noi-gian',4),icon:['#.....#','.......','..o.o..','...#...','..o.o..','.......','#.....#']},
 {id:'thi-truong-bi-an',name:'Thị trường bí ẩn',cat:'mind',players:'1 người và 3 bot, hoặc 2–8 người qua mạng',desc:'Bảy cổ phiếu, mười lăm vòng, cứ năm vòng lại lộ một luật giá.',rules:'Bản dài hơi của Chợ tin đồn: bảy cổ phiếu bắt đầu ở giá 10, mỗi cổ phiếu chạy theo một luật ẩn trong 15 vòng, và mỗi người có 100 xu. Mỗi vòng bạn bí mật đặt tối đa 2 lệnh mua hoặc bán một cổ phiếu theo giá hiện tại. Sau vòng 5 và vòng 10, một luật được công bố cho mọi người; một lần mỗi ván, bạn có thể trả 5 xu để biết riêng một luật. Hết vòng 15, ai có tổng tài sản cao nhất thì thắng. Bản này phỏng theo ý tưởng của trò gốc; số tiền, bộ luật giá và cách lộ luật là tự đặt, và không có quyền giấu cổ phiếu.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:(r,c)=>window.dqSoloRun(r,c,'thi-truong-bi-an',3),icon:['.....#.','....#.#','.#.#...','#.#....','.......','#######','.......']},
 {id:'cho-tin-don',name:'Chợ tin đồn',cat:'mind',players:'1 người và 3 bot, hoặc 2–8 người qua mạng',desc:'Năm cổ phiếu chạy theo luật ẩn. Mua bán kín trước khi luật lộ ra.',rules:'Năm cổ phiếu bắt đầu ở giá 10 và mỗi cổ phiếu chạy theo một luật ẩn riêng trong 8 vòng. Mỗi người có 30 xu. Mỗi vòng, bạn bí mật đặt tối đa 2 lệnh, mỗi lệnh mua hoặc bán một cổ phiếu theo giá hiện tại. Sau các vòng 2, 4 và 6, một luật ẩn được công bố cho mọi người. Một lần mỗi ván, bạn có thể trả 5 xu để biết riêng luật của một cổ phiếu. Hết vòng 8, ai có tổng tiền mặt cộng giá trị cổ phiếu cao nhất thì thắng. Số xu ban đầu và bộ luật giá là do bản này tự đặt.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:(r,c)=>window.dqSoloRun(r,c,'cho-tin-don',3),icon:['......#','.....#.','..#.#..','.#.#...','#......','.......','#######']}
);
})();
