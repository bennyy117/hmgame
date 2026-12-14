/* Đợt mười: sáu trò cuối. Trồng cỏ, Rải cỏ, Trò vi-rút, Cảnh sát biến chất, Nối màu, Từ ẩn. Dùng DQ_AD và dqSoloRun. */
(function(){
const AD=window.DQ_AD,btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);
const table=(head,rows,meRow)=>h('table',{class:'tbl'},h('thead',null,h('tr',null,head.map(t=>h('th',{scope:'col'},t)))),h('tbody',null,rows.map((r,i)=>h('tr',{class:i===meRow?'me':null},r.map(c=>h('td',null,c))))));
const cp=o=>JSON.parse(JSON.stringify(o)),pick=(label,on,pressed,disabled)=>h('button',{class:'pick',type:'button','aria-pressed':String(!!pressed),disabled,onclick:on},label);
const tops=(sc,lab,low)=>{const b=low?Math.min(...sc):Math.max(...sc);return sc.map((s,i)=>s===b?lab(i):'').filter(Boolean).join(', ')};
const solo=(id,bots)=>(r,c)=>window.dqSoloRun(r,c,id,bots),REC={type:'count',label:v=>`thắng ${v} ván`},PH=['#ffb703','#4f9dff','#2fc795','#ff6f61'];

/* ---------- mảnh ghép dùng chung cho Trồng cỏ và Rải cỏ ---------- */
const SH=[[[0,0],[1,0]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[1,1]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[1,1]],[[0,0],[0,1],[0,2],[1,2]],[[1,0],[2,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[3,0]],[[0,0],[1,0],[0,1],[1,1],[0,2]],[[0,0],[1,0],[2,0],[0,1],[2,1]]];
const orient=(s,o)=>{let c=o>=4?s.map(([x,y])=>[-x,y]):s;for(let k=0;k<o%4;k++)c=c.map(([x,y])=>[-y,x]);const mx=Math.min(...c.map(p=>p[0])),my=Math.min(...c.map(p=>p[1]));return c.map(([x,y])=>[x-mx,y-my])};
const cellsAt=(W,s,o,c)=>{const x0=c%W,y0=c/W|0,out=[];for(const[x,y]of orient(s,o)){if(x0+x>=W||y0+y>=W)return null;out.push((y0+y)*W+x0+x)}return out};
const preview=(s,o)=>{const cs=orient(s,o).map(([x,y])=>y*4+x);return h('div',{class:'grid',style:'--n:4;gap:2px;width:84px','aria-hidden':'true'},Array.from({length:16},(_,c)=>h('span',{class:'cell'+(cs.includes(c)?' here':''),style:'border-radius:4px'})))};
const turnBtns=(get,set)=>[btn('Xoay mảnh',()=>set((get()&4)|((get()+1)%4))),btn('Lật mảnh',()=>set(get()^4))];

/* ---------- Trồng cỏ ---------- */
const GW=10,GC=[0,99,9,90];
const gLegal=(st,p,cells)=>!!cells&&cells.every(c=>st.g[c]<0)&&(st.g.includes(p)?cells.some(c=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>{const X=c%GW+dx,Y=(c/GW|0)+dy;return X>=0&&X<GW&&Y>=0&&Y<GW&&st.g[Y*GW+X]===p})):cells.includes(GC[p]));
const gSq=(g,p)=>{let best=0;const d=Array(GW*GW).fill(0);for(let c=0;c<GW*GW;c++)if(g[c]===p){d[c]=c%GW&&c>=GW?1+Math.min(d[c-1],d[c-GW],d[c-GW-1]):1;if(d[c]>best)best=d[c]}return best};
const gArea=(g,p)=>g.filter(x=>x===p).length,gVal=(st,p)=>gSq(st.g,p)*1000+gArea(st.g,p);
function gNext(ns){ns.left[ns.turn]--;if(ns.left.every(x=>x<=0)){ns.done=true;return ns}let j=ns.turn;do{j=(j+1)%ns.n}while(ns.left[j]<=0);ns.turn=j;ns.tile=rnd(SH.length);return ns}
function gPlace(st,cells){const ns=cp(st);cells.forEach(c=>{ns.g[c]=st.turn});ns.ev={by:st.turn,k:cells.length};return gNext(ns)}
function gSkip(st){const ns=cp(st);ns.ev={by:st.turn,k:0};return gNext(ns)}
AD['trong-co']={type:'turn',min:2,max:4,
 init:n=>({n,g:Array(100).fill(-1),turn:0,tile:rnd(SH.length),left:Array(n).fill(8),ev:null,done:false}),
 view(box,st,me,commit){
  const mine=!st.done&&me===st.turn;let o=0;const wrap=h('div',{style:'width:100%'}),side=h('div',{class:'row'}),warn=h('p',{class:'note'});
  const paint=()=>{
    wrap.replaceChildren(h('div',{class:'grid',style:'--n:10;gap:3px;width:min(100%,380px)'},st.g.map((v,c)=>h('button',{class:'cell',type:'button',style:'border-radius:5px'+(v>=0?';background:'+PH[v]+';border-color:transparent':''),disabled:!mine||v>=0,
      'aria-label':`Hàng ${(c/GW|0)+1}, cột ${c%GW+1}, `+(v>=0?'cỏ của người số '+(v+1):GC.indexOf(c)>=0&&GC.indexOf(c)<st.n?'góc xuất phát của người số '+(GC.indexOf(c)+1):'trống'),
      onclick:()=>{const cells=cellsAt(GW,SH[st.tile],o,c);if(gLegal(st,me,cells))commit(gPlace(st,cells));else warn.textContent=st.g.includes(me)?'Mảnh phải nằm gọn trên ô trống và chạm cạnh vào cỏ của bạn.':'Mảnh đầu tiên phải phủ lên ô góc xuất phát của bạn.'}},v<0&&GC.indexOf(c)>=0&&GC.indexOf(c)<st.n?String(GC.indexOf(c)+1):''))));
    side.replaceChildren(...(mine?[preview(SH[st.tile],o),...turnBtns(()=>o,v=>{o=v;paint()}),btn('Bỏ mảnh này',()=>commit(gSkip(st)))]:[]));
  };
  paint();box.append(wrap,side,warn);if(mine)warn.textContent='Bấm vào ô sẽ là góc trên bên trái của mảnh.';
 },
 text(st,me,lab){const e=st.ev,was=e?(e.k?`${lab(e.by)} trồng một mảnh ${e.k} ô. `:`${lab(e.by)} bỏ một mảnh. `):'';return st.done?was+`Hết mảnh. Thắng nhờ ô vuông cỏ lớn nhất: ${tops(Array.from({length:st.n},(_,i)=>gVal(st,i)),lab)}.`:was+`Lượt của ${lab(st.turn)}.`},
 info:(st,lab,me)=>h('div',{class:'tbl-wrap'},table(['Số','Người chơi','Ô vuông lớn nhất','Tổng số ô','Mảnh còn lại'],st.left.map((l,i)=>{const s=gSq(st.g,i);return[i+1,lab(i),s+' × '+s,gArea(st.g,i),l]}),me)),
 botPlay(st,i){
  let best=null,bv=-1;
  for(let o=0;o<8;o++)for(let c=0;c<100;c++){const cells=cellsAt(GW,SH[st.tile],o,c);if(!gLegal(st,i,cells))continue;const g=st.g.slice();cells.forEach(x=>{g[x]=i});const v=gSq(g,i)*10+Math.random()*9;if(v>bv){bv=v;best=cells}}
  return best?gPlace(st,best):gSkip(st);
 },
 won:(st,i)=>gVal(st,i)===Math.max(...Array.from({length:st.n},(_,k)=>gVal(st,k)))};

/* ---------- Rải cỏ (một người) ---------- */
function raiCo(root,ctx){
  const W=8,N=12;let g,q,k,o,done,msg;
  const status=h('p',{class:'status','aria-live':'polite'}),wrap=h('div',{style:'width:100%'}),side=h('div',{class:'row'}),acts=h('div',{class:'actions'});
  root.append(status,wrap,side,acts);
  const next=()=>{k++;o=0;if(k>=N){done=true;const s=g.filter(Boolean).length;msg=`Hết mảnh: bạn phủ được ${s}/64 ô.`;ctx.record(s);sfx.good()}draw()};
  function draw(){
    status.textContent=done?msg:`Mảnh ${k+1}/${N}. Đã phủ ${g.filter(Boolean).length}/64 ô.`+(msg?' '+msg:'')+' Bấm vào ô sẽ là góc trên bên trái của mảnh.';
    wrap.replaceChildren(h('div',{class:'grid',style:'--n:8;gap:3px;width:min(100%,340px)'},g.map((v,c)=>h('button',{class:'cell'+(v?' here':''),type:'button',style:'border-radius:6px',disabled:done||!!v,'aria-label':`Hàng ${(c/W|0)+1}, cột ${c%W+1}, `+(v?'đã có cỏ':'trống'),
      onclick:()=>{const cells=cellsAt(W,SH[q[k]],o,c);if(cells&&cells.every(x=>!g[x])){cells.forEach(x=>{g[x]=1});msg='';sfx.tap();next()}else{msg='Mảnh không nằm gọn ở đó.';sfx.bad();draw()}}}))));
    side.replaceChildren(...(done?[]:[preview(SH[q[k]],o),...turnBtns(()=>o,v=>{o=v;draw()}),k+1<N?h('span',{class:'note'},'Mảnh kế tiếp:'):null,k+1<N?preview(SH[q[k+1]],0):null].filter(Boolean)));
    acts.replaceChildren(...(done?[btn('Chơi lại',start,true)]:[btn('Bỏ mảnh này',()=>{msg='';next()})]));
  }
  function start(){g=Array(W*W).fill(0);q=Array.from({length:N},()=>rnd(SH.length));k=0;o=0;done=false;msg='';draw()}
  /* Trò này không có một đáp án duy nhất, nên đây là gợi ý: chỗ đặt mảnh hiện tại áp sát mép sân và cỏ đã có nhiều nhất, để ít tạo ô trống lẻ. */
  const hint=dqMemo(()=>k+'|'+o+'|'+g.join(''),()=>{
    let best=null;const cost=x=>((x&3)-(o&3)+4)%4+((x^o)&4?1:0);
    for(const oo of[0,1,2,3,4,5,6,7].sort((a,b)=>cost(a)-cost(b)))for(let c=0;c<W*W;c++){
      const cs=cellsAt(W,SH[q[k]],oo,c);if(!cs||cs.some(x=>g[x]))continue;const set=new Set(cs);let sc=0;
      cs.forEach(x=>{const X=x%W,Y=x/W|0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const a=X+dx,b=Y+dy;if(a<0||b<0||a>=W||b>=W||g[b*W+a])sc+=1;else if(!set.has(b*W+a))sc-=.1})});
      if(!best||sc>best.sc)best={sc,cs,c,oo}}
    return best});
  ctx.answer=()=>{
    if(done)return null;const b=hint();if(!b)return 'Mảnh này không còn chỗ nào đặt vừa. Bấm "Bỏ mảnh này".';
    const rot=((b.oo&3)-(o&3)+4)%4,steps=[(b.oo^o)&4?'bấm "Lật mảnh"':'',rot?`bấm "Xoay mảnh" ${rot} lần`:''].filter(Boolean);
    return['Trò này không có một đáp án duy nhất, đây là gợi ý cho mảnh đang cầm: '+(steps.length?steps.join(', ')+', rồi ':'')+'bấm vào ô có dấu ● trên sân. Mảnh sẽ nằm đúng các ô vàng (ô xám là cỏ đã có).',dqGrid(8,g.map((v,i)=>({on:b.cs.includes(i),bg:v?'#b9c6e0':null,t:i===b.c?'●':''})))];
  };
  start();
}

/* ---------- Trò vi-rút ---------- */
const vStep=(st,i,d)=>{for(let k=1;k<st.n;k++){const j=((i+d*k)%st.n+st.n)%st.n;if(st.alive[j])return j}return -1},vNb=(st,i)=>{const out=[];for(const d of[1,-1]){let j=i;for(let k=0;k<2;k++){j=vStep(st,j,d);if(j<0||j===i)break;if(!out.includes(j))out.push(j)}}return out};
const vRole={V:'vi-rút',D:'bác sĩ',C:'dân thường'},vIdx=(v,n)=>Number.isInteger(v)&&v>=0&&v<n?v:-1;
AD['tro-vi-rut']={type:'sim',min:5,max:8,
 init(n){const role=Array(n).fill('C'),ids=shuffle(Array.from({length:n},(_,i)=>i));role[ids[0]]='V';if(n>=8)role[ids[1]]='V';role[ids[2]]='D';
  return{n,r:1,total:8,role,alive:Array(n).fill(true),fate:Array(n).fill(''),tests:[],sus:Array(n).fill(0),scores:Array(n).fill(0),last:null,done:false,win:''}},
 ask(box,st,me,submit){
  if(st.fate[me]==='cách ly'){box.append(h('p',{class:'note'},'Bạn đã bị cách ly nên không còn bỏ phiếu, nhưng vẫn theo dõi được.'),h('div',{class:'actions'},btn('Xem tiếp vòng này',()=>submit(null),true)));return}
  const others=st.alive.map((a,i)=>a&&i!==me?i:-1).filter(i=>i>=0),role=st.alive[me]?st.role[me]:'',tg=role==='V'?vNb(st,me).filter(j=>st.role[j]!=='V'):role==='D'?others:[];
  let vote=-1,act=tg.length?tg[0]:-1;const vr=h('div',{class:'row',role:'group','aria-label':'Phiếu cách ly'}),ar=h('div',{class:'row',role:'group','aria-label':'Hành động riêng'});
  const paint=()=>{vr.replaceChildren(pick('Không bỏ phiếu',()=>{vote=-1;paint()},vote<0),...others.map(j=>pick('Số '+(j+1),()=>{vote=j;paint()},vote===j)));ar.replaceChildren(...tg.map(j=>pick('Số '+(j+1),()=>{act=j;paint()},act===j)))};
  paint();box.append(h('p',{class:'note'},(st.alive[me]?'':'Bạn đang ốm nhưng vẫn được bỏ phiếu. ')+'Bỏ phiếu cách ly một người còn khỏe. Cần ít nhất 2 phiếu và nhiều phiếu nhất thì người đó mới bị cách ly.'),vr,
    tg.length?h('p',{class:'note'},role==='V'?'Bạn là vi-rút: chọn một người cách bạn không quá hai ghế để lây bệnh.':'Bạn là bác sĩ: chọn một người để xét nghiệm riêng.'):null,tg.length?ar:null,h('div',{class:'actions'},btn('Chốt lựa chọn',()=>submit({vote,act}),true)));
 },
 resolve(st,mv){
  const ns=cp(st),n=st.n,cnt=Array(n).fill(0),votes=mv.map((v,i)=>{const t=st.fate[i]!=='cách ly'&&v?vIdx(v.vote,n):-1;return t>=0&&t!==i&&st.alive[t]?t:-1});
  votes.forEach(t=>{if(t>=0)cnt[t]++});const mx=Math.max(...cnt),top=cnt.map((c,i)=>c===mx?i:-1).filter(i=>i>=0),out=mx>=2&&top.length===1?top[0]:-1,sick=[];
  if(out>=0){ns.alive[out]=false;ns.fate[out]='cách ly'}
  mv.forEach((v,i)=>{
    if(!ns.alive[i])return;const a=v?vIdx(v.act,n):-1;
    if(st.role[i]==='D'&&a>=0&&a!==i&&st.alive[a])ns.tests.push([i,a,st.role[a]==='V'?1:0,st.r]);
    if(st.role[i]==='V'&&!sick.length){const nb=vNb(st,i).filter(j=>st.role[j]!=='V'&&ns.alive[j]),t=nb.includes(a)?a:nb.length?nb[rnd(nb.length)]:-1;if(t>=0)sick.push(t)}
  });
  sick.forEach(t=>{ns.alive[t]=false;ns.fate[t]='ốm';vNb(st,t).forEach(j=>{ns.sus[j]++})});
  const va=ns.alive.filter((a,i)=>a&&st.role[i]==='V').length,oa=ns.alive.filter((a,i)=>a&&st.role[i]!=='V').length;
  if(!va){ns.done=true;ns.win='C'}else if(oa<=va||st.r>=st.total){ns.done=true;ns.win='V'}
  ns.last={p:votes.map((t,i)=>st.fate[i]==='cách ly'?'–':t>=0?'số '+(t+1):'không bỏ phiếu'),out,sick,r:st.r};ns.r++;return ns;
 },
 text(st,me,lab){
  const l=st.last,was=l?`Vòng ${l.r}: `+(l.out>=0?`${lab(l.out)} bị cách ly và ${st.role[l.out]==='V'?'đúng là vi-rút':'không phải vi-rút'}. `:'không ai bị cách ly. ')+(l.sick.length?`${l.sick.map(lab).join(', ')} đổ bệnh. `:''):'';
  return st.done?was+(st.win==='C'?'Mọi vi-rút đã bị cách ly: phe người khỏe thắng.':'Vi-rút thắng.')+' Vi-rút là: '+st.role.map((r,i)=>r==='V'?lab(i):'').filter(Boolean).join(', ')+'.':was+`Vòng ${st.r}: mọi người bí mật bỏ phiếu. Vi-rút chỉ lây được cho người cách nó không quá hai ghế.`;
 },
 info(st,lab,me){
  const role=me>=0?st.role[me]:'',mine=st.tests.filter(t=>t[0]===me);
  return h('div',{class:'game'},me>=0?h('p',{class:'note'},`Vai của bạn: ${vRole[role]}.`+(role==='V'?' Vi-rút trong ván: '+st.role.map((r,i)=>r==='V'?'số '+(i+1):'').filter(Boolean).join(', ')+'.':'')+(mine.length?' Kết quả xét nghiệm: '+mine.map(t=>`số ${t[1]+1} ${t[2]?'là vi-rút':'không phải vi-rút'}`).join(', ')+'.':'')):null,
    h('div',{class:'tbl-wrap'},table(['Ghế','Người chơi','Tình trạng','Phiếu vòng trước'],st.role.map((r,i)=>[i+1,lab(i),(st.alive[i]?'khỏe':st.fate[i])+(st.done||st.fate[i]==='cách ly'?' ('+vRole[r]+')':''),st.last?st.last.p[i]:'–']),me)),
    h('p',{class:'note'},'Ghế xếp vòng tròn theo số. Khi tính khoảng cách hai ghế, chỉ đếm những người còn khỏe.'));
 },
 bot(st,i){
  if(st.fate[i]==='cách ly')return null;
  const role=st.alive[i]?st.role[i]:'C',others=st.alive.map((a,k)=>a&&k!==i?k:-1).filter(k=>k>=0),pool=others.filter(j=>!(role==='V'&&st.role[j]==='V')),known=st.tests.filter(t=>t[0]===i&&t[2]&&st.alive[t[1]]).map(t=>t[1]);
  const mxs=Math.max(-1,...pool.map(j=>st.sus[j])),cand=pool.filter(j=>st.sus[j]===mxs),vote=known.length?known[0]:mxs>0?cand[rnd(cand.length)]:-1;let act=-1;
  if(role==='V'){const nb=vNb(st,i).filter(j=>st.role[j]!=='V');act=nb.length?nb[rnd(nb.length)]:-1}
  if(role==='D'){const un=others.filter(j=>!st.tests.some(t=>t[0]===i&&t[1]===j)),p2=(un.length?un:others).slice().sort((a,b)=>st.sus[b]-st.sus[a]);act=p2.length?p2[0]:-1}
  return{vote,act};
 },
 won:(st,i)=>(st.win==='V')===(st.role[i]==='V')};

/* ---------- Cảnh sát biến chất ---------- */
const CD='ABCDE',cTips=(st,r)=>st.bad.map(b=>b||Math.random()<.6?st.target[r-1]:[0,1,2,3,4].filter(d=>d!==st.target[r-1])[rnd(4)]);
AD['canh-sat-bien-chat']={type:'sim',min:4,max:8,
 init(n){const ids=shuffle(Array.from({length:n},(_,i)=>i)),bad=Array(n).fill(false);bad[ids[0]]=true;if(n>=6)bad[ids[1]]=true;
  const st={n,r:1,total:7,bad,target:Array.from({length:6},()=>rnd(5)),tip:null,scores:Array(n).fill(0),sab:Array(n).fill(0),hist:[],last:null,done:false};st.tip=cTips(st,1);return st},
 ask(box,st,me,submit){
  if(st.r<7){box.append(h('p',{class:'note'},st.bad[me]?`Bạn là cảnh sát biến chất và biết chắc băng cướp sẽ đánh quận ${CD[st.tip[me]]}. Có mặt ở đó, bạn sẽ vô hiệu một cảnh sát ngay thẳng.`:`Tin báo của bạn: băng cướp sẽ đánh quận ${CD[st.tip[me]]}. Tin của cảnh sát ngay thẳng đúng khoảng 6 trên 10 lần.`),
    h('div',{class:'row',role:'group','aria-label':'Quận bạn đi tuần'},CD.split('').map((nm,d)=>pick('Quận '+nm,()=>submit(d)))));return}
  box.append(h('p',{class:'note'},'Vòng cuối: bạn cho rằng ai là cảnh sát biến chất?'),h('div',{class:'row',role:'group','aria-label':'Người bạn tố'},st.bad.map((_,i)=>i).filter(i=>i!==me).map(i=>pick('Số '+(i+1),()=>submit(i)))));
 },
 resolve(st,mv){
  const ns=cp(st),n=st.n;
  if(st.r<7){
    const d=mv.map(v=>[0,1,2,3,4].includes(v)?v:0),T=st.target[st.r-1],H=d.filter((x,i)=>x===T&&!st.bad[i]).length,B=d.filter((x,i)=>x===T&&st.bad[i]).length,stop=H-B>=1;
    d.forEach((x,i)=>{if(stop&&x===T&&!st.bad[i])ns.scores[i]++;if(!stop&&st.bad[i])ns.scores[i]+=3;if(!stop&&x===T)ns.sab[i]++});
    ns.hist.push([T,stop?1:0]);ns.last={p:d.map(x=>'quận '+CD[x]),text:`Vòng ${st.r}: băng cướp đánh quận ${CD[T]} và ${stop?'bị chặn':'trót lọt'}.`};ns.r++;if(ns.r<7)ns.tip=cTips(ns,ns.r);return ns;
  }
  const v=mv.map((x,i)=>Number.isInteger(x)&&x>=0&&x<n&&x!==i?x:-1),hon=st.bad.filter(b=>!b).length;
  v.forEach((t,i)=>{if(!st.bad[i]&&t>=0&&st.bad[t])ns.scores[i]+=2});
  st.bad.forEach((b,i)=>{if(b&&v.filter((t,j)=>t===i&&!st.bad[j]).length*2<hon)ns.scores[i]+=2});
  ns.done=true;ns.r++;ns.last={p:v.map(t=>t>=0?'tố số '+(t+1):'không tố'),text:'Mọi người đã tố xong.'};return ns;
 },
 text(st,me,lab){return(st.last?st.last.text+' ':'')+(st.done?`Cảnh sát biến chất là: ${st.bad.map((b,i)=>b?lab(i):'').filter(Boolean).join(', ')}. Nhiều điểm nhất: ${tops(st.scores,lab)}.`:st.r<7?`Vòng ${st.r}/6: mỗi người bí mật chọn một quận để đi tuần.`:'Vòng tố giác.')},
 info:(st,lab,me)=>h('div',{class:'game'},st.hist.length?h('p',{class:'note'},'Các vụ đã qua: '+st.hist.map((x,k)=>`vòng ${k+1} quận ${CD[x[0]]} ${x[1]?'bị chặn':'trót lọt'}`).join('; ')+'.'):null,
   h('div',{class:'tbl-wrap'},table(['Số','Người chơi','Vòng vừa rồi','Có mặt ở vụ trót lọt','Điểm'],st.scores.map((s,i)=>[i+1,lab(i),st.last?st.last.p[i]:'–',st.sab[i]+' lần',st.done||i===me?s:'giấu kín']),me))),
 bot(st,i){
  if(st.r<7){const T=st.target[st.r-1];return st.bad[i]?(Math.random()<.55?T:rnd(5)):Math.random()<.85?st.tip[i]:rnd(5)}
  const pool=st.bad.map((b,k)=>k).filter(k=>k!==i&&!(st.bad[i]&&st.bad[k])),mx=Math.max(...pool.map(k=>st.sab[k])),c=st.bad[i]?pool:pool.filter(k=>st.sab[k]===mx);return c[rnd(c.length)];
 },
 won:(st,i)=>st.scores[i]===Math.max(...st.scores)};

/* ---------- Nối màu ---------- */
const NW=5,NL=4,NH=['#ff6f61','#4f9dff','#2fc795','#ffb703'],NN=['đỏ','lam','lục','vàng'];
const nNb=c=>{const x=c%NW,o=[];if(x)o.push(c-1);if(x<NW-1)o.push(c+1);if(c>=NW)o.push(c-NW);if(c<NW*(NW-1))o.push(c+NW);return o};
function nSolve(g){
  const ends=[0,1,2,3].map(k=>g.map((v,c)=>v===k?c:-1).filter(c=>c>=0)),order=[0,1,2,3].sort((a,b)=>ends[b].length-ends[a].length),used=g.map(v=>v>=0),paths=[[],[],[],[]];let budget=200000;
  function ext(oi,k,e,path){
    if(--budget<0)return false;
    if(e.length<2&&path.length===NL){paths[k]=path.slice();return col(oi+1)}
    for(const nb of nNb(path[path.length-1])){
      if(e.length===2&&nb===e[1]){if(path.length+1>=NL){paths[k]=path.concat(nb);if(col(oi+1))return true}continue}
      if(used[nb])continue;used[nb]=true;path.push(nb);if(ext(oi,k,e,path))return true;path.pop();used[nb]=false;
    }
    return false;
  }
  function col(oi){
    if(oi===4)return true;const k=order[oi],e=ends[k],starts=e.length?[e[0]]:g.map((_,c)=>c).filter(c=>!used[c]);
    for(const s of starts){const was=used[s];used[s]=true;if(ext(oi,k,e,[s]))return true;used[s]=was}
    return false;
  }
  const ok=col(0);return budget<0?{ok:true,paths:null}:ok?{ok:true,paths}:{ok:false,paths:null};
}
function nRound(ns,w,ev,g){
  ns.pts[w]++;ns.ev=Object.assign(ev,{w});ns.shown={g,paths:ev.paths};
  if(ns.pts[w]>=2){ns.done=true;ns.win=w;return ns}
  ns.rd++;ns.first=1-ns.first;ns.turn=ns.first;ns.g=Array(25).fill(-1);ns.left=[2,2,2,2];ns.lastBy=-1;ns.lastC=-1;return ns;
}
function nPlace(st,c,k){
  const ns=cp(st),i=st.turn;ns.g[c]=k;ns.left[k]--;ns.lastBy=i;ns.lastC=c;ns.ev=null;ns.shown=null;
  if(ns.left.every(x=>x===0)){const s=nSolve(ns.g);return nRound(ns,s.ok?i:1-i,{k:'full',ok:s.ok,paths:s.paths},ns.g.slice())}
  ns.turn=1-i;return ns;
}
function nChallenge(st){const ns=cp(st),i=st.turn,s=nSolve(st.g);return nRound(ns,s.ok?st.lastBy:i,{k:'ch',by:i,ok:s.ok,paths:s.paths},st.g.slice())}
const nBoard=(g,paths,last,onPick)=>h('div',{class:'grid',style:'--n:5;width:min(100%,280px)'},g.map((v,c)=>{const pk=paths?paths.findIndex(p=>p.includes(c)):-1;
  return h('button',{class:'cell'+(c===last?' next':''),type:'button',style:(v>=0?'color:'+NH[v]+';font-size:24px':'')+(pk>=0?';background:color-mix(in srgb,'+NH[pk]+' 32%,var(--surface))':''),disabled:!onPick||v>=0,
    'aria-label':`Hàng ${(c/NW|0)+1}, cột ${c%NW+1}, `+(v>=0?'quân '+NN[v]:pk>=0?'đường nối '+NN[pk]:'trống'),onclick:onPick?()=>onPick(c):null},v>=0?'●':'')}));
AD['noi-mau']={type:'turn',min:2,max:2,
 init:()=>({n:2,g:Array(25).fill(-1),left:[2,2,2,2],turn:0,first:0,pts:[0,0],rd:1,lastBy:-1,lastC:-1,shown:null,ev:null,done:false,win:-1}),
 view(box,st,me,commit){
  const mine=!st.done&&me===st.turn;let k=st.left.findIndex(x=>x>0);const cols=h('div',{class:'row',role:'group','aria-label':'Màu quân sẽ đặt'});
  const paint=()=>cols.replaceChildren(...NN.map((nm,c)=>h('button',{class:'pick',type:'button',style:'color:'+NH[c],'aria-pressed':String(k===c),disabled:st.left[c]<1,onclick:()=>{k=c;paint()}},`● ${nm} (còn ${st.left[c]})`)));
  if(!st.done)box.append(nBoard(st.g,null,st.lastC,mine?c=>commit(nPlace(st,c,k)):null));
  if(mine){paint();box.append(cols,h('div',{class:'actions'},st.lastBy===1-me?btn('Tuyên bố: không thể nối xong được nữa',()=>commit(nChallenge(st))):null))}
 },
 text(st,me,lab){
  const e=st.ev,was=!e?'':e.k==='full'?`Bàn đã đủ quân và ${e.ok?'nối được hết':'không nối được'}: ${lab(e.w)} được 1 điểm. `:`${lab(e.by)} tuyên bố không thể nối xong: ${e.ok?'sai, vẫn nối được':'đúng'}, ${lab(e.w)} được 1 điểm. `;
  return st.done?was+`${lab(st.win)} thắng ${st.pts[st.win]}–${st.pts[1-st.win]}.`:was+`Ván ${st.rd}. Lượt của ${lab(st.turn)}: đặt một quân`+(st.lastBy>=0?', hoặc tuyên bố bàn không thể nối xong.':'.');
 },
 info:(st,lab,me)=>h('div',{class:'game'},h('div',{class:'tbl-wrap'},table(['Người chơi','Điểm'],[0,1].map(i=>[lab(i),st.pts[i]]),me)),
   st.shown?h('p',{class:'note'},'Bàn của ván vừa xong'+(st.shown.paths?', kèm một cách nối:':st.ev&&st.ev.ok?' (máy không kịp vẽ đường nối):':':')):null,st.shown?nBoard(st.shown.g,st.shown.paths,-1,null):null),
 botPlay(st,i){
  if(st.lastBy===1-i&&!nSolve(st.g).ok&&Math.random()<.9)return nChallenge(st);
  const free=st.g.map((v,c)=>v<0?c:-1).filter(c=>c>=0),cols=[0,1,2,3].filter(c=>st.left[c]>0);let c=free[rnd(free.length)],k=cols[rnd(cols.length)];
  for(let t=0;t<30;t++){const c2=free[rnd(free.length)],k2=cols[rnd(cols.length)],g=st.g.slice();g[c2]=k2;if(nSolve(g).ok){c=c2;k=k2;break}}
  return nPlace(st,c,k);
 },
 won:(st,i)=>st.win===i};

/* ---------- Từ ẩn ---------- */
const TW=[[['biển','mặn'],['sông','phù sa'],['hồ','gương'],['suối','róc rách'],['mưa','ô dù']],[['cơm','nồi'],['phở','bò'],['bánh mì','giòn'],['bún','chả'],['xôi','nếp']],
 [['mặt trời','nắng'],['mặt trăng','rằm'],['ngôi sao','lấp lánh'],['mây','bồng bềnh'],['gió','diều']],[['bảng','phấn'],['sách','trang'],['bút','mực'],['cặp','quai'],['thước','đo']],
 [['cửa','khóa'],['ghế','ngồi'],['giường','ngủ'],['đèn','sáng'],['tủ','quần áo']],[['xe đạp','bàn đạp'],['xe máy','xăng'],['tàu hỏa','đường ray'],['máy bay','cánh'],['thuyền','chèo']],
 [['trống','dùi'],['sáo','trúc'],['đàn','dây'],['kèn','thổi'],['chuông','ngân']],[['hoa','hương'],['lá','xanh'],['rễ','đất'],['quả','chín'],['hạt','gieo']]];
const wPut=(st,k,clue)=>{const ns=cp(st);ns.secret=k;ns.clue=String(clue).trim().slice(0,24);ns.sim=true;return ns};
AD['tu-an']={type:'mix',min:3,max:6,
 init:n=>({n,rd:1,total:n<4?2*n:n,setter:0,turn:0,set:rnd(TW.length),sim:false,secret:-1,clue:'',scores:Array(n).fill(0),last:null,done:false}),
 view(box,st,me,commit){
  if(st.done||me!==st.turn)return;
  let k=0;const row=h('div',{class:'row',role:'group','aria-label':'Từ bạn chọn làm từ ẩn'}),inp=h('input',{class:'num',id:'ta-goi-y',type:'text',maxlength:24,style:'width:220px','aria-label':'Gợi ý một từ của bạn'}),warn=h('p',{class:'note'});
  const paint=()=>row.replaceChildren(...TW[st.set].map((w,x)=>pick(w[0],()=>{k=x;paint()},k===x)));
  paint();box.append(h('p',{class:'note'},'Chọn từ ẩn rồi gõ một gợi ý ngắn. Gợi ý quá lộ thì ai cũng đoán trúng, quá kín thì không ai trúng: cả hai trường hợp bạn đều không có điểm.'),row,
    h('div',{class:'row'},inp,btn('Đưa gợi ý',()=>{const c=inp.value.trim().toLowerCase();if(!c||TW[st.set].some(w=>c.includes(w[0]))){warn.textContent='Gợi ý không được để trống và không được chứa một trong năm từ.';return}commit(wPut(st,k,c))},true)),warn);
 },
 ask(box,st,me,submit){
  if(me===st.setter){box.append(h('p',{class:'note'},'Bạn là người ra đề. Bấm nút để chờ mọi người đoán.'),h('div',{class:'actions'},btn('Sẵn sàng xem kết quả',()=>submit(-1),true)));return}
  box.append(h('p',{class:'note'},`Gợi ý: "${st.clue}". Từ ẩn là từ nào?`),h('div',{class:'row',role:'group','aria-label':'Từ bạn đoán'},TW[st.set].map((w,x)=>pick(w[0],()=>submit(x)))));
 },
 resolve(st,mv){
  const ns=cp(st),gs=mv.map((_,i)=>i).filter(i=>i!==st.setter),right=gs.filter(i=>mv[i]===st.secret),some=right.length>0&&right.length<gs.length;
  right.forEach(i=>{ns.scores[i]++});if(some)ns.scores[st.setter]+=2;
  ns.last={p:mv.map((v,i)=>i===st.setter?'ra đề':TW[st.set][v]?TW[st.set][v][0]:'không đoán'),text:`Từ ẩn là "${TW[st.set][st.secret][0]}" với gợi ý "${st.clue}": ${right.length}/${gs.length} người đoán trúng`+(some?', người ra đề được 2 điểm.':', người ra đề không có điểm.')};
  ns.rd++;if(ns.rd>st.total){ns.done=true;return ns}
  let s;do{s=rnd(TW.length)}while(s===st.set);ns.set=s;ns.setter=(st.setter+1)%st.n;ns.turn=ns.setter;ns.sim=false;ns.secret=-1;ns.clue='';return ns;
 },
 text(st,me,lab){return(st.last?st.last.text+' ':'')+(st.done?`Hết ván. Thắng: ${tops(st.scores,lab)}.`:st.sim?`Lượt ${st.rd}/${st.total}: ${lab(st.setter)} gợi ý "${st.clue}". Những người còn lại đoán từ ẩn.`:`Lượt ${st.rd}/${st.total}: ${lab(st.setter)} đang chọn từ ẩn và nghĩ gợi ý.`)},
 info:(st,lab,me)=>h('div',{class:'game'},st.done?null:h('p',{class:'note'},'Năm từ của lượt này: '+TW[st.set].map(w=>w[0]).join(', ')+'.'),h('div',{class:'tbl-wrap'},table(['Người chơi','Lượt vừa rồi','Điểm'],st.scores.map((s,i)=>[lab(i),st.last?st.last.p[i]:'–',s]),me))),
 bot:(st,i)=>i===st.setter?-1:Math.random()<.5?st.secret:rnd(5),
 botPlay(st){const k=rnd(5);return wPut(st,k,TW[st.set][k][1])},
 won:(st,i)=>st.scores[i]===Math.max(...st.scores)};

GAMES.push(
 {id:'trong-co',name:'Trồng cỏ',cat:'duel',players:'1 người và 1 bot, hoặc 2–4 người qua mạng',desc:'Ghép các mảnh cỏ từ góc nhà mình để có ô vuông cỏ to nhất.',rules:'Bàn 10 × 10. Mỗi người xuất phát từ một góc và có 8 lượt. Mỗi lượt bạn nhận một mảnh ghép ngẫu nhiên, có thể xoay hoặc lật, rồi đặt lên các ô trống: mảnh đầu phải phủ ô góc của bạn, các mảnh sau phải chạm cạnh vào cỏ của bạn. Không đặt được hoặc không muốn đặt thì bỏ mảnh. Cuối ván, ai có ô vuông kín cỏ của mình lớn nhất thì thắng; nếu bằng nhau thì so tổng số ô. Trò gốc chơi trên bàn 30 × 30; bàn nhỏ, số lượt và bộ mảnh ở đây do bản này tự đặt.',rec:REC,mount:solo('trong-co',1),icon:['##.....','##o....','.oo....','.......','....oo.','....o##','.....##']},
 {id:'rai-co',name:'Rải cỏ',cat:'logic',players:'1 người',desc:'Mười hai mảnh cỏ, một cái sân 8 × 8. Phủ được bao nhiêu ô?',rules:'Bạn lần lượt nhận 12 mảnh cỏ và nhìn trước được mảnh kế tiếp. Mỗi mảnh có thể xoay hoặc lật rồi đặt lên các ô trống của sân 8 × 8, hoặc bỏ đi. Kết quả là số ô được phủ khi hết mảnh. Đây là bản một người do bản này tự đặt luật, cùng họ với trò Trồng cỏ.',rec:{type:'max',label:v=>`${v}/64 ô`},mount:raiCo,icon:['#######','#oo...#','#o..oo#','#...o.#','#.oo..#','#..o..#','#######']},
 {id:'tro-vi-rut',name:'Trò vi-rút',cat:'mind',players:'1 người và 4 bot, hoặc 5–8 người qua mạng',desc:'Vi-rút chỉ lây được cho người ngồi gần. Tìm ra nó trước khi quá muộn.',rules:'Mọi người ngồi thành vòng tròn. Một người là vi-rút (hai nếu đủ 8 người), một người là bác sĩ, còn lại là dân thường. Mỗi vòng, mọi người bí mật bỏ phiếu cách ly một người còn khỏe; người nhiều phiếu nhất và có ít nhất 2 phiếu bị cách ly và lộ vai. Cùng lúc đó, phe vi-rút lây bệnh cho một người còn khỏe cách một vi-rút không quá hai ghế (chỉ đếm người còn khỏe), và bác sĩ xét nghiệm riêng một người. Người đổ bệnh không làm gì được nữa ngoài bỏ phiếu. Phe người khỏe thắng khi mọi vi-rút bị cách ly; vi-rút thắng khi số người khỏe còn lại không nhiều hơn số vi-rút, hoặc sau 8 vòng. Luật này do bản này tự đặt, vì trang gốc chỉ nêu có 12 người và các vai.',rec:REC,mount:solo('tro-vi-rut',4),icon:['#..#..#','.#.#.#.','..###..','###o###','..###..','.#.#.#.','#..#..#']},
 {id:'canh-sat-bien-chat',name:'Cảnh sát biến chất',cat:'mind',players:'1 người và 4 bot, hoặc 4–8 người qua mạng',desc:'Chặn sáu vụ cướp, trong khi có người trong đội đang lén phá.',rules:'Thành phố có năm quận. Trong 6 vòng, băng cướp đánh một quận mỗi vòng. Cảnh sát ngay thẳng nhận tin báo riêng, đúng khoảng 6 trên 10 lần; cảnh sát biến chất (một người, hoặc hai nếu có từ 6 người) biết chắc quận bị đánh. Mọi người bí mật chọn quận đi tuần. Vụ cướp bị chặn khi số cảnh sát ngay thẳng có mặt nhiều hơn số cảnh sát biến chất có mặt. Chặn được thì mỗi cảnh sát ngay thẳng có mặt được 1 điểm; trót lọt thì mỗi cảnh sát biến chất được 3 điểm. Vòng cuối, mọi người tố một người: cảnh sát ngay thẳng tố trúng được 2 điểm, cảnh sát biến chất bị ít hơn nửa số người ngay thẳng tố thì được 2 điểm. Luật này do bản này tự đặt, vì trang gốc không ghi rõ luật.',rec:REC,mount:solo('canh-sat-bien-chat',4),icon:['..###..','.#####.','.#o#o#.','.#####.','..###..','.#####.','#######']},
 {id:'noi-mau',name:'Nối màu',cat:'duel',players:'1 người đấu máy, hoặc 2 người qua mạng',desc:'Đặt quân sao cho các cặp màu vẫn nối được, hoặc bắt bài đối thủ.',rules:'Bàn 5 × 5, bốn màu, mỗi màu hai quân. Hai người lần lượt đặt một quân bất kỳ vào ô trống. Bàn được coi là nối được nếu có thể nối mỗi cặp quân cùng màu bằng một đường đi qua các ô kề cạnh, dài ít nhất 4 ô tính cả hai đầu, và các đường không dùng chung ô. Sau khi đối thủ đặt quân, bạn có thể tuyên bố bàn không thể nối xong: máy sẽ kiểm tra, ai đúng người đó được 1 điểm. Nếu đặt đủ tám quân mà vẫn nối được thì người đặt quân cuối được điểm, không nối được thì đối thủ được điểm. Ai được 2 điểm trước thì thắng. So với trò gốc, bàn nhỏ hơn, mỗi lượt đặt một quân, đường nối ngắn hơn và máy làm trọng tài.',rec:REC,mount:solo('noi-mau',1),icon:['o.....#','o.....#','oooo..#','.......','#..oooo','#.....o','#.....o']},
 {id:'tu-an',name:'Từ ẩn',cat:'mind',players:'1 người và 2 bot, hoặc 3–6 người qua mạng',desc:'Gợi ý vừa đủ để chỉ vài người đoán ra từ bạn giấu.',rules:'Mỗi lượt có năm từ. Người ra đề bí mật chọn một từ ẩn và gõ một gợi ý ngắn, không chứa từ nào trong năm từ. Những người còn lại cùng lúc đoán từ ẩn. Ai đoán trúng được 1 điểm. Người ra đề được 2 điểm nếu có người đoán trúng nhưng không phải tất cả. Mọi người lần lượt ra đề. Trò gốc dùng mô hình ngôn ngữ để chấm độ gần của gợi ý; bản này chạy không cần máy chủ nên đổi sang cách tính điểm trên. Bot đoán theo may rủi vì không hiểu gợi ý, nên trò này hay nhất khi chơi với người thật.',rec:REC,mount:solo('tu-an',2),icon:['.......','#.#.#.#','.......','.#####.','.#ooo#.','.#####.','.......']}
);
})();
