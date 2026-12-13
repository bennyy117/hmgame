/* Đợt tám: sáu trò đông người chơi được với bot hoặc qua mạng. Dùng DQ_AD và dqSoloRun. */
(function(){
const AD=window.DQ_AD,btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);
const table=(head,rows,meRow)=>h('table',{class:'tbl'},h('thead',null,h('tr',null,head.map(t=>h('th',{scope:'col'},t)))),h('tbody',null,rows.map((r,i)=>h('tr',{class:i===meRow?'me':null},r.map(c=>h('td',null,c))))));
const cp=o=>JSON.parse(JSON.stringify(o)),pick=(label,on,pressed,disabled)=>h('button',{class:'pick',type:'button','aria-pressed':String(!!pressed),disabled,onclick:on},label);
const tops=(sc,lab,low)=>{const b=low?Math.min(...sc):Math.max(...sc);return sc.map((s,i)=>s===b?lab(i):'').filter(Boolean).join(', ')};
const nextOk=(n,i,ok)=>{for(let k=1;k<=n;k++){const j=(i+k)%n;if(ok(j))return j}return i};
const solo=(id,bots)=>(r,c)=>window.dqSoloRun(r,c,id,bots),REC={type:'count',label:v=>`thắng ${v} ván`};

/* ---------- Nghi và cược ---------- */
const DC=['đỏ','vàng','lục','lam','tím'],dName=c=>c===5?'cầu vồng':DC[c];
const dDeal=st=>{st.hands=st.chips.map(c=>c>0?Array.from({length:5},()=>[0,1,2,3,4,0,1,2,3,4,5][rnd(11)]).sort():[]);st.claim=null;return st};
const dCount=(st,c)=>st.hands.reduce((a,hd)=>a+hd.filter(x=>x===c||x===5).length,0),dHigher=(cl,n,c)=>!cl||n>cl.n||(n===cl.n&&c>cl.c);
function dClaim(st,n,c,bet){const ns=cp(st);ns.claim={n,c,by:st.turn,bet};ns.ev=null;ns.turn=nextOk(st.n,st.turn,j=>st.chips[j]>0);return ns}
function dDoubt(st){
  const ns=cp(st),cl=st.claim,d=st.turn,cnt=dCount(st,cl.c),ok=cnt>=cl.n,win=ok?cl.by:d,lose=ok?d:cl.by,pay=Math.min(cl.bet,ns.chips[lose]);
  ns.chips[lose]-=pay;ns.chips[win]+=pay;ns.shown=st.hands;ns.ev={d,by:cl.by,n:cl.n,c:cl.c,cnt,win,lose,pay};ns.deal++;ns.claim=null;
  if(ns.deal>ns.total||ns.chips.filter(x=>x>0).length<2){ns.done=true;return ns}
  ns.turn=ns.chips[lose]>0?lose:nextOk(ns.n,lose,j=>ns.chips[j]>0);return dDeal(ns);
}
AD['nghi-va-cuoc']={type:'turn',min:3,max:6,
 init:n=>dDeal({n,deal:1,total:6,chips:Array(n).fill(8),turn:0,hands:[],claim:null,shown:null,ev:null,done:false}),
 view(box,st,me,commit){
  if(me>=0&&!st.done&&st.hands[me].length)box.append(h('p',{class:'note'},'Bài của bạn: '+st.hands[me].map(dName).join(', ')+'.'));
  if(st.done||me!==st.turn)return;
  let c=st.claim?st.claim.c:0,bet=1;const maxN=st.hands.reduce((a,x)=>a+x.length,0),warn=h('p',{class:'note'}),cols=h('div',{class:'row',role:'group','aria-label':'Màu tuyên bố'}),bets=h('div',{class:'row',role:'group','aria-label':'Số chip cược'});
  const inp=h('input',{class:'num',id:'nvc-so',type:'number',min:1,max:maxN,value:st.claim?Math.min(maxN,st.claim.n+1):1,'aria-label':'Số lá bạn tuyên bố'});
  const paint=()=>{cols.replaceChildren(...DC.map((nm,k)=>pick(nm,()=>{c=k;paint()},c===k)));bets.replaceChildren(h('span',{class:'note'},'Cược:'),...[1,2,3].filter(b=>b<=st.chips[me]).map(b=>pick(b,()=>{bet=b;paint()},bet===b)))};
  paint();box.append(h('div',{class:'row'},h('label',{class:'note',for:'nvc-so'},'Ít nhất'),inp,h('span',{class:'note'},'lá màu')),cols,bets,warn,
    h('div',{class:'actions'},btn('Tuyên bố',()=>{const n=Number(inp.value);if(!(n>=1&&n<=maxN&&n%1===0&&dHigher(st.claim,n,c))){warn.textContent='Lời tuyên bố phải cao hơn lời trước: nhiều lá hơn, hoặc cùng số lá nhưng màu đứng sau trong dãy đỏ, vàng, lục, lam, tím.';return}commit(dClaim(st,n,c,bet))},true),
      st.claim?btn(`Nghi ngờ (cược theo ${Math.min(st.claim.bet,st.chips[me])} chip)`,()=>commit(dDoubt(st))):null));
 },
 text(st,me,lab){
  const e=st.ev,was=e?`${lab(e.d)} nghi ngờ lời "ít nhất ${e.n} lá ${DC[e.c]}" của ${lab(e.by)}: lật bài ra có ${e.cnt} lá. ${lab(e.lose)} mất ${e.pay} chip cho ${lab(e.win)}. `:'';
  if(st.done)return was+`Hết ván. Nhiều chip nhất: ${tops(st.chips,lab)}.`;
  const cl=st.claim;return was+`Ván bài ${st.deal}/${st.total}. `+(cl?`${lab(cl.by)} tuyên bố cả bàn có ít nhất ${cl.n} lá ${DC[cl.c]} (cầu vồng tính cho mọi màu), cược ${cl.bet} chip. Lượt của ${lab(st.turn)}: tuyên bố cao hơn hoặc nghi ngờ.`:`Lượt của ${lab(st.turn)} mở lời tuyên bố.`);
 },
 info:(st,lab,me)=>h('div',{class:'tbl-wrap'},table(['Người chơi','Chip','Bài ở ván vừa lật'],st.chips.map((c,i)=>[lab(i),c,st.shown&&st.shown[i].length?st.shown[i].map(dName).join(', '):'–']),me)),
 botPlay(st,i){
  const hd=st.hands[i],others=st.hands.reduce((a,x,j)=>a+(j===i?0:x.length),0),exp=c=>hd.filter(x=>x===c||x===5).length+others*3/11,cl=st.claim;
  if(cl&&cl.n>exp(cl.c)+.5+Math.random())return dDoubt(st);
  let bc=0;for(let c=1;c<5;c++)if(exp(c)>exp(bc))bc=c;
  if(!cl)return dClaim(st,Math.max(1,Math.floor(exp(bc))),bc,1);
  for(const[n,c]of(cl.c<4?[[cl.n,cl.c+1+rnd(4-cl.c)]]:[]).concat([[cl.n+1,bc]]))if(n<=exp(c)+1)return dClaim(st,n,c,1);
  return dDoubt(st);
 },
 won:(st,i)=>st.chips[i]===Math.max(...st.chips)};

/* ---------- Ổ đạn xoay ---------- */
const RL='ABCDEF',rF=(rot,s)=>((s-rot)%6+6)%6,rSay=v=>v?'có đạn':'trống';
function rAdv(ns){
  ns.t++;if(ns.cred.filter(c=>c<=0).length>=3||ns.t>=30){ns.done=true;ns.dead=[0,1,2,3,4,5].filter(s=>ns.b[rF(ns.rot,s)]);return ns}
  ns.turn=nextOk(6,ns.turn,j=>ns.cred[j]>0);return ns;
}
function rAct(st,a,k){
  const ns=cp(st),me=st.turn,j=(k+1)%6;
  if(a==='swap'){const x=ns.b[k];ns.b[k]=ns.b[j];ns.b[j]=x;const kn=ns.know[me],y=kn[k];kn[k]=kn[j];kn[j]=y;ns.swap=false;ns.ev={by:me,k:'h'};return rAdv(ns)}
  if(a==='open'){ns.cred[me]-=1;ns.know.forEach(kn=>{kn[k]=st.b[k];kn[j]=st.b[j]});ns.ev={by:me,k:'o',c:k,v:[st.b[k],st.b[j]]};return rAdv(ns)}
  if(a==='peek'){ns.cred[me]-=2;ns.know[me][k]=st.b[k];ns.know[me][j]=st.b[j];ns.ev={by:me,k:'h'};return rAdv(ns)}
  if(a==='rot'){ns.cred[me]-=k+2;ns.rot=(st.rot+k)%6;ns.ev={by:me,k:'r',d:k};return rAdv(ns)}
  if(a==='pay'){ns.cred[me]-=k;ns.fund+=k;ns.ev={by:me,k:'h'};if(ns.fund>=6){ns.fund-=6;ns.swap=true;return ns}return rAdv(ns)}
  ns.ev={by:me,k:'p'};return rAdv(ns);
}
AD['o-dan-xoay']={type:'turn',min:6,max:6,
 init:()=>({n:6,b:shuffle([1,1,0,0,0,0]),rot:0,cred:Array(6).fill(16),know:Array.from({length:6},()=>Array(6).fill(null)),fund:0,turn:0,t:0,swap:false,ev:null,done:false,dead:null}),
 view(box,st,me,commit){
  if(st.done||me!==st.turn)return;
  const pair=k=>RL[k]+' và '+RL[(k+1)%6],c=st.cred[me];
  if(st.swap){box.append(h('p',{class:'note'},'Quỹ tráo vừa đủ 6. Bí mật chọn hai ổ kề nhau để đổi chỗ cho nhau.'),h('div',{class:'row'},[0,1,2,3,4,5].map(k=>btn('Tráo '+pair(k),()=>commit(rAct(st,'swap',k))))));return}
  let k=rF(st.rot,me);const prs=h('div',{class:'row',role:'group','aria-label':'Cặp ổ đạn muốn xem'}),acts=h('div',{class:'actions'});
  const paint=()=>{prs.replaceChildren(...[0,1,2,3,4,5].map(x=>pick(pair(x),()=>{k=x;paint()},k===x)));
    acts.replaceChildren(btn(`Mở công khai ${pair(k)} (1)`,()=>commit(rAct(st,'open',k)),false,c<1),btn(`Xem riêng ${pair(k)} (2)`,()=>commit(rAct(st,'peek',k)),true,c<2),
      btn('Xoay ổ đạn 1 ghế (3)',()=>commit(rAct(st,'rot',1)),false,c<3),btn('Xoay ổ đạn 2 ghế (4)',()=>commit(rAct(st,'rot',2)),false,c<4),
      ...[1,2,3].map(x=>btn(`Góp kín ${x} vào quỹ tráo`,()=>commit(rAct(st,'pay',x)),false,c<x)),btn('Bỏ lượt',()=>commit(rAct(st,'pass',0))))};
  paint();box.append(h('p',{class:'note'},`Bạn còn ${c} tín dụng. Số trong ngoặc là giá của mỗi việc.`),prs,acts);
 },
 text(st,me,lab){
  const e=st.ev,was=!e?'Hai viên đạn nằm trong sáu ổ, mỗi ổ chĩa vào một người. ':e.k==='o'?`${lab(e.by)} mở công khai: ổ ${RL[e.c]} ${rSay(e.v[0])}, ổ ${RL[(e.c+1)%6]} ${rSay(e.v[1])}. `:e.k==='r'?`${lab(e.by)} xoay ổ đạn đi ${e.d} ghế. `:e.k==='p'?`${lab(e.by)} bỏ lượt. `:`${lab(e.by)} vừa làm một việc kín. `;
  if(st.done)return was+`Súng nổ. Trúng đạn: ${st.dead.map(lab).join(', ')}. Những người còn lại thắng.`;
  return was+(st.swap?`${lab(st.turn)} đang bí mật tráo hai ổ.`:`Lượt của ${lab(st.turn)}. Súng sẽ nổ khi ba người cạn tín dụng hoặc sau ${30-st.t} lượt nữa.`);
 },
 info(st,lab,me){
  const kn=me>=0?st.know[me].map((v,k)=>v==null?'':`${RL[k]} ${rSay(v)}`).filter(Boolean):[];
  return h('div',{class:'game'},h('div',{class:'tbl-wrap'},table(['Người chơi','Ổ đang chĩa vào','Tín dụng'].concat(st.done?['Trong ổ']:[]),st.cred.map((c,i)=>[lab(i),RL[rF(st.rot,i)],c<=0?'đã cạn':st.done||i===me?c:'giấu kín'].concat(st.done?[rSay(st.b[rF(st.rot,i)])]:[])),me)),
    me>=0&&!st.done?h('p',{class:'note'},kn.length?'Theo lần xem gần nhất của bạn: '+kn.join(', ')+'. Một lần tráo kín của người khác có thể đã làm điều này sai đi.':'Bạn chưa biết ổ nào có đạn.'):null);
 },
 botPlay(st,i){
  const f=rF(st.rot,i),kn=st.know[i],c=st.cred[i];
  if(st.swap)return rAct(st,'swap',kn[f]===1?f:rnd(6));
  if(kn[f]===1){for(const d of[1,2])if(c>=d+2&&kn[rF((st.rot+d)%6,i)]!==1)return rAct(st,'rot',d);return c>=1?rAct(st,'pay',Math.min(3,c)):rAct(st,'pass',0)}
  if(kn[f]==null&&c>=2)return rAct(st,'peek',f);
  if(c>4&&Math.random()<.35)return Math.random()<.5?rAct(st,'open',rnd(6)):rAct(st,'pay',1+rnd(2));
  return rAct(st,'pass',0);
 },
 won:(st,i)=>!st.dead.includes(i)};

/* ---------- Heo đất ---------- */
const pLeft=s=>s[0]+s[1];
function pDrop(st,c){const ns=cp(st);ns.stock[st.turn][c]--;ns.pend={by:st.turn,c};ns.phase='judge';ns.turn=(st.turn+1)%st.n;ns.ev=null;return ns}
function pJudge(st,doubt){
  const ns=cp(st),p=st.pend,j=st.turn;
  if(doubt){const lose=p.c===1?p.by:j;ns.pen[lose]++;ns.rev[p.by][p.c]++;ns.ev={k:'d',j,by:p.by,c:p.c,lose}}else ns.ev={k:'b',j,by:p.by};
  ns.pend=null;ns.phase='drop';if(ns.stock.every(s=>pLeft(s)===0)){ns.done=true;return ns}
  ns.turn=pLeft(ns.stock[j])>0?j:nextOk(ns.n,j,x=>pLeft(ns.stock[x])>0);return ns;
}
AD['heo-dat']={type:'turn',min:3,max:6,
 init:n=>({n,stock:Array.from({length:n},()=>[3,3]),pen:Array(n).fill(0),rev:Array.from({length:n},()=>[0,0]),turn:0,phase:'drop',pend:null,ev:null,done:false}),
 view(box,st,me,commit){
  if(st.done||me!==st.turn)return;
  if(st.phase==='drop'){const s=st.stock[me];box.append(h('p',{class:'note'},'Bí mật thả một đồng xu vào heo. Dù thả màu gì, bạn cũng sẽ nói "đen".'),h('div',{class:'actions'},btn(`Thả xu đen (còn ${s[0]})`,()=>commit(pDrop(st,0)),true,s[0]<1),btn(`Thả xu trắng (còn ${s[1]})`,()=>commit(pDrop(st,1)),false,s[1]<1)))}
  else box.append(h('p',{class:'note'},'Người vừa thả xu nói đó là xu đen. Bạn tin hay nghi ngờ?'),h('div',{class:'actions'},btn('Tin',()=>commit(pJudge(st,false)),true),btn('Nghi ngờ, mở xu ra',()=>commit(pJudge(st,true)))));
 },
 text(st,me,lab){
  const e=st.ev,was=!e?'':e.k==='b'?`${lab(e.j)} tin lời ${lab(e.by)}, đồng xu vào heo mà không ai xem. `:`${lab(e.j)} nghi ngờ ${lab(e.by)}: đồng xu là xu ${e.c?'trắng':'đen'}, ${lab(e.lose)} nhận 1 điểm phạt. `;
  if(st.done)return was+`Hết xu. Ít điểm phạt nhất: ${tops(st.pen,lab,true)}.`;
  return was+(st.phase==='drop'?`Lượt thả xu của ${lab(st.turn)}.`:`${lab(st.pend.by)} đã thả một đồng xu và nói "đen". ${lab(st.turn)} quyết định tin hay nghi ngờ.`);
 },
 info:(st,lab,me)=>h('div',{class:'tbl-wrap'},table(['Người chơi','Xu còn lại','Xu đã bị mở','Điểm phạt'],st.stock.map((s,i)=>[lab(i),i===me?`${s[0]} đen, ${s[1]} trắng`:pLeft(s),`${st.rev[i][0]} đen, ${st.rev[i][1]} trắng`,st.pen[i]]),me)),
 botPlay(st,i){
  if(st.phase==='drop'){const s=st.stock[i];return pDrop(st,s[0]<1?1:s[1]<1?0:rnd(2))}
  const r=st.rev[st.pend.by],p=(3-r[1])/Math.max(1,6-r[0]-r[1]);return pJudge(st,Math.random()<p*.8);
 },
 won:(st,i)=>st.pen[i]===Math.min(...st.pen)};

/* ---------- Số bí mật ---------- */
const sHint=(st,me,m)=>{const o=m[0]===me?m[1]:m[0],a=st.nums[me],b=st.nums[o],d=Math.abs(a-b);
  return`Gặp người số ${o+1} ở vòng ${m[3]}: `+(m[2]===1?`số của họ ${b>a?'lớn':'nhỏ'} hơn số của bạn`:m[2]===2?`hai số cách nhau ${d<10?'dưới 10':d<30?'từ 10 đến 29':'từ 30 trở lên'}`:m[2]===3?`tổng hai số có chữ số hàng đơn vị là ${(a+b)%10}`:`hai số cách nhau đúng ${d}`)+'.'};
AD['so-bi-mat']={type:'sim',min:3,max:8,
 init:n=>({n,r:1,total:4,nums:shuffle(Array.from({length:100},(_,i)=>i+1)).slice(0,n),tix:Array(n).fill(3),meet:[],scores:Array(n).fill(0),guess:null,last:null,done:false}),
 ask(box,st,me,submit){
  const others=Array.from({length:st.n},(_,i)=>i).filter(i=>i!==me);
  if(st.r<4){box.append(h('p',{class:'note'},`Số bí mật của bạn là ${st.nums[me]}. Bạn còn ${st.tix[me]} vé gặp riêng. Mỗi lần gặp cùng một người, gợi ý về hai số sẽ rõ hơn.`),
    h('div',{class:'actions'},others.map(o=>btn(`Gặp người số ${o+1}`,()=>submit(o),false,st.tix[me]<1)),btn('Không gặp ai',()=>submit(-1),true)));return}
  let t=others[0];const row=h('div',{class:'row',role:'group','aria-label':'Người bạn muốn đoán số'}),inp=h('input',{class:'num',id:'sbm-so',type:'number',min:1,max:100,value:50,'aria-label':'Số bạn đoán'});
  const paint=()=>row.replaceChildren(...others.map(o=>pick('Số '+(o+1),()=>{t=o;paint()},t===o)));
  paint();box.append(h('p',{class:'note'},'Chọn một người và đoán số bí mật của họ. Ai đoán lệch ít nhất thì thắng.'),row,h('div',{class:'row'},inp,btn('Chốt lời đoán',()=>{const g=Number(inp.value);if(g>=1&&g<=100&&g%1===0)submit({t,g})},true)));
 },
 resolve(st,mv){
  const ns=cp(st);
  if(st.r<4){let cnt=0;mv.forEach((v,i)=>{if(Number.isInteger(v)&&v>=0&&v<st.n&&v!==i&&ns.tix[i]>0){ns.tix[i]--;cnt++;const a=Math.min(i,v),b=Math.max(i,v);ns.meet.push([a,b,ns.meet.filter(m=>m[0]===a&&m[1]===b).length+1,st.r])}});
    ns.r++;ns.last={text:`Vòng ${st.r} có ${cnt} cuộc gặp riêng.`};return ns}
  ns.guess=mv.map((v,i)=>v&&Number.isInteger(v.t)&&v.t>=0&&v.t<st.n&&v.t!==i&&v.g>=1&&v.g<=100?[v.t,Math.round(v.g)]:null);
  ns.scores=ns.guess.map(g=>g?Math.abs(g[1]-st.nums[g[0]]):100);ns.done=true;ns.last={text:'Mọi người đã đoán xong.'};return ns;
 },
 text(st,me,lab){return st.done?`Lời đoán lệch ít nhất: ${tops(st.scores,lab,true)} (lệch ${Math.min(...st.scores)}).`:(st.last?st.last.text+' ':'')+(st.r<4?`Vòng gặp riêng ${st.r}/3: bí mật chọn một người để gặp, hoặc không gặp ai.`:'Vòng cuối: đoán số của một người khác.')},
 info(st,lab,me){
  const mine=me>=0?st.meet.filter(m=>m[0]===me||m[1]===me):[];
  return h('div',{class:'game'},h('div',{class:'tbl-wrap'},table(['Số','Người chơi','Vé còn','Số bí mật','Lời đoán'],st.nums.map((v,i)=>[i+1,lab(i),st.tix[i],st.done||i===me?v:'giấu kín',st.done?(st.guess[i]?`người số ${st.guess[i][0]+1} là ${st.guess[i][1]}, lệch ${st.scores[i]}`:'không đoán'):'–']),me)),
    mine.length?h('ul',{class:'note'},mine.map(m=>h('li',null,sHint(st,me,m)))):null);
 },
 bot(st,i){
  const others=Array.from({length:st.n},(_,k)=>k).filter(k=>k!==i);
  if(st.r<4)return st.tix[i]>0?others[rnd(others.length)]:-1;
  const cnt=o=>st.meet.filter(m=>(m[0]===i&&m[1]===o)||(m[1]===i&&m[0]===o)).length,t=others.slice().sort((a,b)=>cnt(b)-cnt(a))[0],k=cnt(t);
  if(!k)return{t,g:1+rnd(100)};
  const d=Math.abs(st.nums[t]-st.nums[i]),mid=k<2?25:d<10?5:d<30?20:45;return{t,g:Math.max(1,Math.min(100,st.nums[i]+(st.nums[t]>st.nums[i]?mid:-mid)))};
 },
 won:(st,i)=>st.scores[i]===Math.min(...st.scores)};

/* ---------- Mancala cân bằng ---------- */
const mCol=i=>i===0||i===7?-1:(i<7?i-1:i-8)%3,MN=['đỏ','lam','lục'],MH=['#ff6f61','#4f9dff','#2fc795'],mFinal=(st,i)=>Math.min(...st.sc[i])*100+st.sc[i][0]+st.sc[i][1]+st.sc[i][2];
function mMove(st,i){
  const ns=cp(st);let s=ns.pits[i],p=i;ns.pits[i]=0;while(s-->0){p=(p+1)%14;ns.pits[p]++}
  const c=mCol(p);let got=0;if(c>=0){got=ns.pits[p];ns.pits[p]=0;ns.sc[st.turn][c]+=got}
  ns.ev={by:st.turn,from:i,to:p,got,c};if(p!==0){ns.left--;ns.turn=(st.turn+1)%st.n}
  if(ns.left<=0||!ns.pits.some((x,k)=>x>0&&mCol(k)>=0))ns.done=true;return ns;
}
AD['mancala-can-bang']={type:'turn',min:2,max:6,
 init:n=>({n,pits:Array.from({length:14},(_,i)=>mCol(i)<0?0:3),sc:Array.from({length:n},()=>[0,0,0]),turn:0,left:n*5,ev:null,done:false}),
 view(box,st,me,commit){
  const mine=!st.done&&me===st.turn,pit=i=>{const c=mCol(i);return h('button',{class:'pick',type:'button',style:'border-color:'+(c<0?'var(--glow)':MH[c]),disabled:!mine||c<0||st.pits[i]<1,
    'aria-label':`Hố ${i+1}, ${c<0?(i?'hố trống':'hố thưởng'):'màu '+MN[c]}, ${st.pits[i]} viên`,onclick:()=>commit(mMove(st,i))},(c<0?(i?'○ ':'★ '):'')+st.pits[i])};
  box.append(h('div',{class:'row'},[0,1,2,3,4,5,6].map(pit)),h('div',{class:'row'},[13,12,11,10,9,8,7].map(pit)),
    h('p',{class:'note'},'Đá được rải theo chiều kim đồng hồ: hàng trên từ trái sang phải, rồi hàng dưới từ phải sang trái. Viền hố cho biết màu; ★ là hố thưởng, ○ là hố trống.'));
 },
 text(st,me,lab){
  const e=st.ev,was=e?`${lab(e.by)} rải đá từ hố ${e.from+1}, viên cuối rơi vào hố ${e.to+1}`+(e.c>=0?` và thu ${e.got} viên ${MN[e.c]}. `:e.to===0?', là hố thưởng nên được đi tiếp. ':', là hố trống nên không thu được gì. '):'';
  return st.done?was+`Hết ván. Thắng theo màu thấp nhất: ${tops(st.sc.map((_,i)=>mFinal(st,i)),lab)}.`:was+`Lượt của ${lab(st.turn)}: chọn một hố màu còn đá. Còn ${st.left} lượt.`;
 },
 info:(st,lab,me)=>h('div',{class:'tbl-wrap'},table(['Người chơi','Đỏ','Lam','Lục','Màu thấp nhất'],st.sc.map((s,i)=>[lab(i),s[0],s[1],s[2],Math.min(...s)]),me)),
 botPlay(st,i){let best=null,bv=-1;st.pits.forEach((x,k)=>{if(x<1||mCol(k)<0)return;const ns=mMove(st,k),v=mFinal(ns,i)+(ns.turn===i&&!ns.done?50:0)+Math.random()*20;if(v>bv){bv=v;best=ns}});return best},
 won:(st,i)=>mFinal(st,i)===Math.max(...st.sc.map((_,k)=>mFinal(st,k)))};

/* ---------- Bốn người ba ô ---------- */
const FL=(()=>{const L=[];for(let y=0;y<5;y++)for(let x=0;x<5;x++)for(const[dx,dy]of[[1,0],[0,1],[1,1],[1,-1]]){const x2=x+2*dx,y2=y+2*dy;if(x2>=0&&x2<5&&y2>=0&&y2<5)L.push([y*5+x,(y+dy)*5+x+dx,y2*5+x2])}return L})();
const fWin=(b,p)=>FL.some(l=>l.every(c=>b[c]===p)),FM=['●','▲','■','◆'],FH=['#ffb703','#4f9dff','#2fc795','#ff6f61'];
function fMove(st,c){const ns=cp(st);ns.b[c]=st.turn;ns.lastC=c;if(fWin(ns.b,st.turn)){ns.done=true;ns.win=st.turn}else if(ns.b.every(x=>x>=0))ns.done=true;else ns.turn=(st.turn+1)%st.n;return ns}
AD['bon-nguoi-ba-o']={type:'turn',min:3,max:4,
 init:n=>({n,b:Array(25).fill(-1),turn:0,done:false,win:-1,lastC:-1}),
 view(box,st,me,commit){
  const mine=!st.done&&me===st.turn;
  box.append(h('div',{class:'grid',style:'--n:5;width:min(100%,300px)'},st.b.map((v,c)=>h('button',{class:'cell'+(c===st.lastC?' next':''),type:'button',style:v>=0?'color:'+FH[v]:null,disabled:!mine||v>=0,
    'aria-label':`Hàng ${(c/5|0)+1}, cột ${c%5+1}, `+(v>=0?'quân '+FM[v]:'trống'),onclick:()=>commit(fMove(st,c))},v>=0?FM[v]:''))));
 },
 text:(st,me,lab)=>st.done?(st.win>=0?`${lab(st.win)} thắng với ba quân thẳng hàng.`:'Bàn đã kín, không ai thắng.'):`Lượt của ${lab(st.turn)} (quân ${FM[st.turn]}). Ai xếp được ba quân liền nhau trước thì thắng.`,
 info:(st,lab,me)=>h('div',{class:'tbl-wrap'},table(['Người chơi','Quân'],Array.from({length:st.n},(_,i)=>[lab(i),FM[i]]),me)),
 botPlay(st,i){
  const free=st.b.map((v,c)=>v<0?c:-1).filter(c=>c>=0),wins=p=>free.find(c=>{const b=st.b.slice();b[c]=p;return fWin(b,p)});
  for(let k=0;k<st.n;k++){const c=wins((i+k)%st.n);if(c!=null&&(!k||Math.random()<.8))return fMove(st,c)}
  const near=free.filter(c=>FL.some(l=>l.includes(c)&&l.some(x=>st.b[x]===i)&&l.every(x=>st.b[x]===i||st.b[x]<0))),pool=near.length?near:free;return fMove(st,pool[rnd(pool.length)]);
 },
 won:(st,i)=>st.win===i};

GAMES.push(
 {id:'nghi-va-cuoc',name:'Nghi và cược',cat:'mind',players:'1 người và 3 bot, hoặc 3–6 người qua mạng',desc:'Hô số lá cùng màu trên cả bàn, kèm tiền cược. Tin hay nghi đây?',rules:'Mỗi ván bài, mỗi người nhận 5 lá úp gồm năm màu và lá cầu vồng (tính cho mọi màu). Đến lượt, bạn tuyên bố cả bàn có ít nhất bao nhiêu lá của một màu và đặt cược 1 đến 3 chip. Người kế tiếp phải tuyên bố cao hơn kèm tiền cược của mình, hoặc nghi ngờ. Khi có người nghi ngờ, mọi lá bài được lật: nếu số lá thực tế ít hơn lời tuyên bố thì người nghi ngờ thắng, ngược lại người tuyên bố thắng; người thua trả số chip đã cược cho người thắng. Ai hết chip thì bị loại. Sau 6 ván bài, ai nhiều chip nhất thì thắng. Bản này giản lược phần đấu cược tố thêm, bỏ thẻ ô bài và chơi theo số ván cố định.',rec:REC,mount:solo('nghi-va-cuoc',3),icon:['.......','.##.##.','.##.##.','...o...','.##.##.','.##.##.','.......']},
 {id:'o-dan-xoay',name:'Ổ đạn xoay',cat:'mind',players:'1 người và 5 bot, hoặc đủ 6 người qua mạng',desc:'Hai viên đạn, sáu ổ, sáu người. Dùng tín dụng để xem, xoay và tráo.',rules:'Sáu ổ đạn A đến F, mỗi ổ chĩa vào một người; hai ổ có đạn. Mỗi người có 16 tín dụng, giữ kín. Đến lượt, bạn chọn một việc: mở công khai hai ổ kề nhau (1 tín dụng), xem riêng hai ổ kề nhau (2), xoay cả ổ đạn đi một ghế (3) hoặc hai ghế (4), góp kín 1 đến 3 tín dụng vào quỹ tráo, hoặc bỏ lượt. Khi quỹ tráo đủ 6, người vừa góp được bí mật đổi chỗ hai ổ kề nhau. Người khác không phân biệt được xem riêng, góp quỹ và tráo. Súng nổ khi ba người cạn tín dụng hoặc sau 30 lượt: hai người đang bị ổ có đạn chĩa vào bị loại, những người còn lại thắng. Giới hạn 30 lượt và việc bỏ lượt là do bản này thêm vào.',rec:REC,mount:solo('o-dan-xoay',5),icon:['..###..','.#o.o#.','#.....#','#o.#.o#','#.....#','.#o.o#.','..###..']},
 {id:'heo-dat',name:'Heo đất',cat:'mind',players:'1 người và 3 bot, hoặc 3–6 người qua mạng',desc:'Ai cũng bảo mình thả xu đen. Một nửa số lần là xạo đó.',rules:'Mỗi người có 3 xu đen và 3 xu trắng, giữ kín. Đến lượt, bạn bí mật thả một xu vào heo đất và luôn nói đó là xu đen. Người kế tiếp chọn tin hoặc nghi ngờ. Nếu nghi ngờ, đồng xu được mở ra: xu trắng thì người thả nhận 1 điểm phạt, xu đen thì người nghi ngờ nhận 1 điểm phạt. Rồi đến lượt người đó thả xu. Ai cũng phải thả hết cả sáu xu, nên ai cũng phải nói dối ba lần. Hết xu, ai ít điểm phạt nhất thì thắng. Luật này do bản này tự đặt dựa trên ý tưởng của trò gốc, vì trang gốc không ghi rõ luật.',rec:REC,mount:solo('heo-dat',3),icon:['.......','..###..','.#####o','#######','#######','.#.#.#.','.......']},
 {id:'so-bi-mat',name:'Số bí mật',cat:'mind',players:'1 người và 3 bot, hoặc 3–8 người qua mạng',desc:'Dùng vé gặp riêng để dò số của người ta, rồi đoán.',rules:'Mỗi người giữ một số bí mật từ 1 đến 100 và có 3 vé gặp riêng. Trong ba vòng, mỗi người bí mật chọn gặp một người khác (tốn 1 vé) hoặc không gặp ai. Mỗi cuộc gặp cho cả hai người một gợi ý về cặp số: lần đầu là số nào lớn hơn, lần hai là hai số cách nhau khoảng bao nhiêu, lần ba là chữ số hàng đơn vị của tổng, lần bốn là khoảng cách chính xác. Vòng cuối, mỗi người chọn một người khác và đoán số của họ; ai đoán lệch ít nhất thì thắng. Luật chi tiết do bản này tự đặt, vì trang gốc chỉ mô tả sơ lược.',rec:REC,mount:solo('so-bi-mat',3),icon:['.###...','#...#..','...#...','..#....','..#....','.......','..#....']},
 {id:'mancala-can-bang',name:'Mancala cân bằng',cat:'duel',players:'1 người và 2 bot, hoặc 2–6 người qua mạng',desc:'Rải đá quanh vòng, gom đủ ba màu. Điểm của bạn là màu ít nhất.',rules:'Bàn có 14 hố xếp vòng: 12 hố mang ba màu đỏ, lam, lục và hai hố đặc biệt. Mỗi hố màu bắt đầu với 3 viên đá. Đến lượt, bạn chọn một hố màu còn đá, bốc hết và rải từng viên vào các hố kế tiếp theo chiều kim đồng hồ. Nếu viên cuối rơi vào hố màu, bạn thu toàn bộ đá trong hố đó vào điểm của màu ấy. Nếu rơi vào hố thưởng, bạn được đi tiếp; nếu rơi vào hố trống thì không thu được gì. Mỗi người có 5 lượt. Điểm cuối cùng là điểm của màu thấp nhất, nên phải thu đều cả ba màu. Bàn 14 hố ba màu theo trò gốc; cách rải và thu đá do bản này tự đặt.',rec:REC,mount:solo('mancala-can-bang',2),icon:['.......','.o.o.o.','#.....#','.......','#.....#','.o.o.o.','.......']},
 {id:'bon-nguoi-ba-o',name:'Bốn người ba ô',cat:'duel',players:'1 người và 3 bot, hoặc 3–4 người qua mạng',desc:'Ca-rô ba quân cho bốn người: chặn người này là mở đường cho người kia.',rules:'Bàn 5 × 5. Mỗi người một loại quân, lần lượt đặt một quân vào ô trống. Ai xếp được ba quân của mình liền nhau theo hàng ngang, dọc hoặc chéo trước thì thắng. Vì có nhiều người, mỗi lượt bạn chỉ chặn được một mối nguy. Kích thước bàn do bản này tự chọn.',rec:REC,mount:solo('bon-nguoi-ba-o',3),icon:['.......','.#.o.#.','.......','.o.#.o.','.......','.#.#.#.','.......']}
);
})();
