/* Đợt chín: bảy trò đấu giá, suy luận và luật ẩn, chơi với bot hoặc qua mạng. Dùng DQ_AD và dqSoloRun. */
(function(){
const AD=window.DQ_AD,btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);
const table=(head,rows,meRow)=>h('table',{class:'tbl'},h('thead',null,h('tr',null,head.map(t=>h('th',{scope:'col'},t)))),h('tbody',null,rows.map((r,i)=>h('tr',{class:i===meRow?'me':null},r.map(c=>h('td',null,c))))));
const cp=o=>JSON.parse(JSON.stringify(o)),pick=(label,on,pressed,disabled)=>h('button',{class:'pick',type:'button','aria-pressed':String(!!pressed),disabled,onclick:on},label);
const tops=(sc,lab,low)=>{const b=low?Math.min(...sc):Math.max(...sc);return sc.map((s,i)=>s===b?lab(i):'').filter(Boolean).join(', ')};
const solo=(id,bots)=>(r,c)=>window.dqSoloRun(r,c,id,bots),REC={type:'count',label:v=>`thắng ${v} ván`};
const bidBox=(box,id,max,label,submit)=>{const inp=h('input',{class:'num',id,type:'number',min:0,max,value:0,'aria-label':label});box.append(h('div',{class:'row'},inp,btn('Chốt giá',()=>{const v=Number(inp.value);if(v>=0&&v<=max&&v%1===0)submit(v)},true)))};
const auction=(mv,cash)=>{const bids=mv.map((v,i)=>Number.isInteger(v)&&v>=0&&v<=cash[i]?v:0),mx=Math.max(...bids),w=bids.map((b,i)=>b===mx?i:-1).filter(i=>i>=0);return{bids,mx,win:mx>0&&w.length===1?w[0]:-1}};

/* ---------- Sở thú ---------- */
const ZA=['hổ','voi','khỉ','hạc','rùa'],zCount=(z,a)=>z.filter(x=>x===a).length;
const zScore=(st,i)=>{const z=st.zoo[i],g=st.goal[i];let k=0;z.forEach(a=>{if(k<3&&a===g.seq[k])k++});return z.length+(k===3?5:0)+(zCount(z,g.more[0])>zCount(z,g.more[1])?3:0)};
AD['so-thu']={type:'sim',min:2,max:6,
 init:n=>({n,r:1,total:10,tiles:Array.from({length:10},()=>rnd(5)),cash:Array(n).fill(20),zoo:Array.from({length:n},()=>[]),goal:Array.from({length:n},()=>{const s=shuffle([0,1,2,3,4]);return{seq:s.slice(0,3),more:[s[3],s[4]]}}),scores:Array(n).fill(0),last:null,done:false}),
 ask(box,st,me,submit){box.append(h('p',{class:'note'},`Đang lên sàn: ${ZA[st.tiles[st.r-1]]}. Bạn còn ${st.cash[me]} xu. Trả giá kín; giá cao nhất và không trùng ai mới thắng.`));bidBox(box,'st-gia',st.cash[me],'Giá bạn trả',submit)},
 resolve(st,mv){
  const ns=cp(st),a=auction(mv,st.cash),t=st.tiles[st.r-1];
  if(a.win>=0){ns.cash[a.win]-=a.mx;ns.zoo[a.win].push(t)}
  ns.scores=ns.zoo.map((_,i)=>zScore(ns,i));ns.r++;ns.done=st.r>=st.total;
  ns.last={p:a.bids,w:a.win,t,text:a.win>=0?'':`Không ai lấy được con ${ZA[t]} vì ${a.mx?'giá cao nhất bị trùng':'không ai trả giá'}.`};return ns;
 },
 text(st,me,lab){
  const l=st.last,was=l?(l.w>=0?`${lab(l.w)} mua con ${ZA[l.t]} với giá ${l.p[l.w]} xu. `:l.text+' '):'';
  return st.done?was+`Hết 10 lượt đấu giá. Thắng: ${tops(st.scores,lab)}.`:was+`Lượt ${st.r}/10: đấu giá con ${ZA[st.tiles[st.r-1]]}.`;
 },
 info(st,lab,me){
  const g=me>=0?st.goal[me]:null;
  return h('div',{class:'game'},h('p',{class:'note'},'Thứ tự lên sàn: '+st.tiles.map((t,k)=>(k===st.r-1&&!st.done?'['+ZA[t]+']':ZA[t])).join(', ')+'.'),
    g?h('p',{class:'note'},`Nhiệm vụ kín của bạn: mua được theo đúng thứ tự ${g.seq.map(a=>ZA[a]).join(' → ')} (+5 điểm), và có nhiều ${ZA[g.more[0]]} hơn ${ZA[g.more[1]]} (+3 điểm). Mỗi con thú là 1 điểm.`):null,
    h('div',{class:'tbl-wrap'},table(['Người chơi','Xu','Chuồng thú','Giá vừa trả','Điểm'],st.cash.map((c,i)=>[lab(i),c,st.zoo[i].map(a=>ZA[a]).join(', ')||'trống',st.last?st.last.p[i]:'–',st.done||i===me?st.scores[i]:'giấu kín']),me)));
 },
 bot(st,i){const t=st.tiles[st.r-1],g=st.goal[i];return Math.min(st.cash[i],1+(g.seq.includes(t)?3:0)+(t===g.more[0]?2:0)+rnd(3))},
 won:(st,i)=>st.scores[i]===Math.max(...st.scores)};

/* ---------- Đảo kho báu ---------- */
const tDir=(b,T)=>{const dy=(T/9|0)-(b/9|0),dx=T%9-b%9;return(dy<0?'phía bắc':dy>0?'phía nam':'cùng hàng')+', '+(dx<0?'phía tây':dx>0?'phía đông':'cùng cột')},tDist=(a,b)=>Math.abs(a%9-b%9)+Math.abs((a/9|0)-(b/9|0));
const tMap=(st,sel,onPick)=>h('div',{class:'grid',style:'--n:9;gap:3px;width:min(100%,360px)'},Array.from({length:81},(_,c)=>{const k=st.boxes.indexOf(c),isT=st.done&&c===st.T,dug=st.done&&st.dig?st.dig.map((d,i)=>d===c?i+1:0).filter(Boolean):[];
  return h('button',{class:'cell'+(isT?' bad':c===sel?' here':k>=0?' seen':''),type:'button',style:'border-radius:6px;font-size:12px',disabled:!onPick,'aria-label':`Hàng ${(c/9|0)+1}, cột ${c%9+1}`+(k>=0?`, hòm số ${k+1}`:'')+(isT?', kho báu':'')+(dug.length?', người số '+dug.join(', ')+' đào ở đây':''),onclick:onPick?()=>onPick(c):null},isT?'✕':dug.length?dug.join(' '):k>=0?k+1:'')}));
AD['dao-kho-bau']={type:'sim',min:2,max:6,
 init:n=>({n,r:1,total:7,T:rnd(81),boxes:shuffle(Array.from({length:81},(_,i)=>i)).slice(0,6),cash:Array(n).fill(12),clue:Array.from({length:n},()=>[]),scores:Array(n).fill(0),dig:null,last:null,done:false}),
 ask(box,st,me,submit){
  if(st.r<7){box.append(h('p',{class:'note'},`Đấu giá mũi tên của hòm số ${st.r}. Bạn còn ${st.cash[me]} xu. Chỉ người trả cao nhất và không trùng ai mới được xem mũi tên.`));bidBox(box,'dkb-gia',st.cash[me],'Giá bạn trả',submit);return}
  let sel=40;const wrap=h('div',{style:'width:100%'}),paint=()=>wrap.replaceChildren(tMap(st,sel,c=>{sel=c;paint()}));
  paint();box.append(h('p',{class:'note'},'Chọn ô bạn sẽ đào. Các ô đánh số là hòm manh mối.'),wrap,h('div',{class:'actions'},btn('Đào ở ô đang chọn',()=>submit(sel),true)));
 },
 resolve(st,mv){
  const ns=cp(st);
  if(st.r<7){const a=auction(mv,st.cash);if(a.win>=0){ns.cash[a.win]-=a.mx;ns.clue[a.win].push(st.r-1)}ns.r++;ns.last={p:a.bids,w:a.win,k:st.r};return ns}
  ns.dig=mv.map(v=>Number.isInteger(v)&&v>=0&&v<81?v:40);ns.scores=ns.dig.map(d=>tDist(d,st.T));ns.done=true;return ns;
 },
 text(st,me,lab){
  const l=st.last,was=l?(l.w>=0?`${lab(l.w)} thắng mũi tên của hòm số ${l.k} với giá ${l.p[l.w]} xu. `:`Không ai lấy được mũi tên của hòm số ${l.k}. `):'';
  return st.done?`Kho báu nằm ở hàng ${(st.T/9|0)+1}, cột ${st.T%9+1}. Đào gần nhất: ${tops(st.scores,lab,true)} (cách ${Math.min(...st.scores)} ô).`:was+(st.r<7?`Vòng ${st.r}/6: đấu giá mũi tên của hòm số ${st.r}.`:'Vòng cuối: mỗi người chọn một ô để đào.');
 },
 info(st,lab,me){
  const mine=me>=0?st.clue[me]:[];
  return h('div',{class:'game'},st.r<7||st.done?tMap(st,-1,null):null,
    me>=0&&!st.done?h('p',{class:'note'},mine.length?'Mũi tên của bạn: '+mine.map(k=>`từ hòm số ${k+1}, kho báu ở ${tDir(st.boxes[k],st.T)}`).join('; ')+'.':'Bạn chưa có mũi tên nào.'):null,
    h('div',{class:'tbl-wrap'},table(['Số','Người chơi','Xu','Số mũi tên','Giá vừa trả','Cách kho báu'],st.cash.map((c,i)=>[i+1,lab(i),c,st.clue[i].length,st.last&&st.last.p?st.last.p[i]:'–',st.done?st.scores[i]+' ô':'–']),me)));
 },
 bot(st,i){
  if(st.r<7)return rnd(Math.min(5,st.cash[i]+1));
  const ok=Array.from({length:81},(_,c)=>c).filter(c=>st.clue[i].every(k=>tDir(st.boxes[k],c)===tDir(st.boxes[k],st.T)));return ok[rnd(ok.length)];
 },
 won:(st,i)=>st.scores[i]===Math.min(...st.scores)};

/* ---------- Chợ đen đá quý ---------- */
const GG=['hồng ngọc','lam ngọc','lục bảo','hổ phách'];
AD['cho-den-da-quy']={type:'sim',min:3,max:8,
 init:n=>({n,r:1,total:6,val:shuffle([2,4,6,8]),knows:Array.from({length:n},()=>rnd(4)),cash:Array(n).fill(12),gems:Array.from({length:n},()=>[0,0,0,0]),scores:Array(n).fill(0),last:null,done:false}),
 ask(box,st,me,submit){
  const k=st.knows[me];
  box.append(h('p',{class:'note'},`Tin riêng của bạn: mỗi viên ${GG[k]} cuối ván trị giá ${st.val[k]} xu. Bạn có ${st.cash[me]} xu. Mua một viên giá 3 xu; nếu có người báo tin về loại đó trong cùng vòng thì hàng bị tịch thu.`),
    h('div',{class:'actions'},GG.map((nm,g)=>btn('Mua '+nm,()=>submit({a:'b',g}),true,st.cash[me]<3))),h('div',{class:'actions'},GG.map((nm,g)=>btn('Báo tin về '+nm,()=>submit({a:'t',g}))),btn('Đứng ngoài',()=>submit(null))));
 },
 resolve(st,mv){
  const ns=cp(st),act=mv.map(v=>v&&(v.a==='b'||v.a==='t')&&[0,1,2,3].includes(v.g)?v:null),tipped=g=>act.some(v=>v&&v.a==='t'&&v.g===g),caught=[0,0,0,0],p=act.map(()=>'đứng ngoài');
  act.forEach((v,i)=>{if(v&&v.a==='b'&&ns.cash[i]>=3){ns.cash[i]-=3;if(tipped(v.g)){caught[v.g]++;p[i]='mua '+GG[v.g]+', bị tịch thu'}else{ns.gems[i][v.g]++;p[i]='mua '+GG[v.g]}}});
  act.forEach((v,i)=>{if(v&&v.a==='t'){if(caught[v.g]){ns.cash[i]+=2*caught[v.g];p[i]=`báo tin ${GG[v.g]}, thưởng ${2*caught[v.g]} xu`}else{ns.cash[i]=Math.max(0,ns.cash[i]-1);p[i]=`báo tin ${GG[v.g]}, trượt, mất 1 xu`}}});
  ns.r++;ns.done=st.r>=st.total;if(ns.done)ns.scores=ns.cash.map((c,i)=>c+ns.gems[i].reduce((a,x,g)=>a+x*st.val[g],0));ns.last={p};return ns;
 },
 text(st,me,lab){return st.done?'Giá trị thật: '+GG.map((nm,g)=>`${nm} ${st.val[g]} xu`).join(', ')+`. Giàu nhất: ${tops(st.scores,lab)}.`:`Vòng ${st.r}/6: bí mật mua một viên đá, báo tin về một loại đá, hoặc đứng ngoài.`},
 info:(st,lab,me)=>h('div',{class:'tbl-wrap'},table(['Người chơi','Xu'].concat(GG,['Vòng vừa rồi','Tổng tài sản']),st.cash.map((c,i)=>[lab(i),c].concat(st.gems[i],[st.last?st.last.p[i]:'–',st.done?st.scores[i]+' xu':'–'])),me)),
 bot(st,i){
  const k=st.knows[i],other=()=>[0,1,2,3].filter(g=>g!==k)[rnd(3)];
  if(st.cash[i]<3)return{a:'t',g:rnd(4)};
  if(st.val[k]>=6)return Math.random()<.75?{a:'b',g:k}:{a:'t',g:other()};
  return Math.random()<.6?{a:'b',g:other()}:{a:'t',g:Math.random()<.5?k:other()};
 },
 won:(st,i)=>st.scores[i]===Math.max(...st.scores)};

/* ---------- Quái vật Halloween ---------- */
AD['quai-vat-halloween']={type:'sim',min:2,max:6,
 init:n=>({n,r:1,total:6,mon:Array.from({length:6},()=>{const s=n+1+rnd(2*n);return{s,rw:3+Math.round(3*(s-n-1)/(2*n))}}),hands:Array.from({length:n},()=>Array.from({length:6},()=>1+rnd(5)).sort()),scores:Array(n).fill(0),last:null,done:false}),
 ask(box,st,me,submit){
  const m=st.mon[st.r-1];
  box.append(h('p',{class:'note'},`Quái vật vòng này có sức mạnh ${m.s}, thưởng ${m.rw} kẹo. Chọn một lá vũ khí để góp sức, hoặc không ra tay.`),h('div',{class:'row',role:'group','aria-label':'Vũ khí của bạn'},st.hands[me].map(v=>pick(v,()=>submit(v)))),h('div',{class:'actions'},btn('Không ra tay',()=>submit(0),true)));
 },
 resolve(st,mv){
  const ns=cp(st),m=st.mon[st.r-1],play=mv.map((v,i)=>st.hands[i].includes(v)?v:0);
  play.forEach((v,i)=>{if(v)ns.hands[i].splice(ns.hands[i].indexOf(v),1)});
  const tot=play.reduce((a,b)=>a+b,0),ord=play.map((v,i)=>[v,i]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]||a[1]-b[1]);let text;
  if(tot>=m.s){ord.slice(0,3).forEach((x,k)=>{ns.scores[x[1]]+=k?2:m.rw});text=`Tổng sức mạnh ${tot} đủ hạ quái vật ${m.s}. Người góp lá lớn nhất nhận ${m.rw} kẹo, hai người kế tiếp nhận 2 kẹo.`}
  else{ns.scores=ns.scores.map(s=>s-1);text=`Tổng sức mạnh ${tot} không hạ nổi quái vật ${m.s}: mọi người mất 1 kẹo.`}
  ns.r++;ns.done=st.r>=st.total;ns.last={p:play.map(v=>v||'không ra tay'),text};return ns;
 },
 text(st,me,lab){return(st.last?st.last.text+' ':'')+(st.done?`Hết sáu quái vật. Nhiều kẹo nhất: ${tops(st.scores,lab)}.`:`Vòng ${st.r}/6: quái vật sức mạnh ${st.mon[st.r-1].s}, thưởng ${st.mon[st.r-1].rw} kẹo.`)},
 info:(st,lab,me)=>h('div',{class:'game'},h('p',{class:'note'},'Các quái vật sắp tới: '+(st.mon.slice(st.r-1).map(m=>`sức mạnh ${m.s} (thưởng ${m.rw})`).join(', ')||'không còn')+'.'),
   h('div',{class:'tbl-wrap'},table(['Người chơi','Lá còn lại','Vừa ra','Kẹo'],st.scores.map((s,i)=>[lab(i),i===me||st.done?st.hands[i].join(', ')||'hết':st.hands[i].length+' lá',st.last?st.last.p[i]:'–',s]),me))),
 bot(st,i){const hd=st.hands[i];return hd.length&&Math.random()<.8?hd[rnd(hd.length)]:0},
 won:(st,i)=>st.scores[i]===Math.max(...st.scores)};

/* ---------- Đường đua luật riêng ---------- */
const QF=[1,2,2,3,'tù','thoát'],QL=20,QH=['#ffb703','#4f9dff','#2fc795','#ff6f61','#c79bff','#ff9838'];
const QR=['mặt 1 được đi 3 ô','mặt 3 được đi 5 ô','không bao giờ bị giam','mặt "thoát" được đi 4 ô','mặt 2 được đi 3 ô','khi đang đứng cuối đoàn, mỗi lần đi được thêm 1 ô'];
const qEnd=(ns,i)=>{if(ns.pos[i]>=QL){ns.done=true;ns.win=i}else ns.turn=(i+1)%ns.n;return ns};
function qRoll(st){
  const ns=cp(st),i=st.turn,f=QF[rnd(6)],r=st.open[i]?-1:st.rule[i];let mv=0,note='';
  if(f==='tù'){if(r===2){note=' nhưng không bị giam';ns.seen[i]=true}else{ns.jail[i]=2;note=' và bị giam'}}
  else if(f==='thoát'){ns.jail[i]=0;if(r===3){mv=4;ns.seen[i]=true}}
  else if(st.jail[i]>0){ns.jail[i]--;note=ns.jail[i]?' nhưng đang bị giam':' nhưng đang bị giam, lượt sau sẽ được thả'}
  else{mv=f;if((r===0&&f===1)||(r===4&&f===2)){mv=3;ns.seen[i]=true}if(r===1&&f===3){mv=5;ns.seen[i]=true}}
  if(mv&&r===5&&st.pos.every((p,k)=>k===i||p>st.pos[i])){mv++;ns.seen[i]=true}
  ns.pos[i]=Math.min(QL,st.pos[i]+mv);ns.ev={k:'r',by:i,f,mv,note};return qEnd(ns,i);
}
function qAccuse(st,t,r){
  const ns=cp(st),i=st.turn,ok=!st.open[t]&&st.rule[t]===r;
  if(ok){ns.open[t]=true;ns.pos[t]=Math.max(0,st.pos[t]-3);ns.pos[i]=Math.min(QL,st.pos[i]+2)}else ns.pos[i]=Math.max(0,st.pos[i]-2);
  ns.ev={k:'a',by:i,t,r,ok};return qEnd(ns,i);
}
AD['duong-dua-luat-rieng']={type:'turn',min:2,max:6,
 init:n=>({n,pos:Array(n).fill(0),jail:Array(n).fill(0),rule:shuffle([0,1,2,3,4,5]).slice(0,n),open:Array(n).fill(false),seen:Array(n).fill(false),turn:0,ev:null,done:false,win:-1}),
 view(box,st,me,commit,lab){
  if(me>=0&&!st.done)box.append(h('p',{class:'note'},st.open[me]?'Luật riêng của bạn đã bị tố đúng và mất hiệu lực.':`Luật riêng của bạn: ${QR[st.rule[me]]}.`));
  if(st.done||me!==st.turn)return;
  const tg=st.pos.map((_,i)=>i).filter(i=>i!==me&&!st.open[i]),who=h('select',{class:'pickbox','aria-label':'Người bị tố'},tg.map(i=>h('option',{value:i},lab?lab(i):'Người số '+(i+1)))),what=h('select',{class:'pickbox','aria-label':'Luật bạn cho là của họ'},QR.map((t,k)=>h('option',{value:k},t)));
  box.append(h('div',{class:'actions'},btn('Tung xúc xắc',()=>commit(qRoll(st)),true)),tg.length?h('div',{class:'row'},h('span',{class:'note'},'Hoặc dùng lượt để tố luật:'),who,what,btn('Tố',()=>commit(qAccuse(st,Number(who.value),Number(what.value))))):null);
 },
 text(st,me,lab){
  const e=st.ev,was=!e?'':e.k==='r'?`${lab(e.by)} tung ra mặt ${e.f}${e.note}, đi ${e.mv} ô. `:`${lab(e.by)} tố ${lab(e.t)} có luật "${QR[e.r]}": ${e.ok?`đúng, ${lab(e.t)} mất luật và lùi 3 ô, người tố tiến 2 ô`:'sai, người tố lùi 2 ô'}. `;
  return st.done?was+`${lab(st.win)} về đích trước và thắng.`:was+`Lượt của ${lab(st.turn)}.`;
 },
 info:(st,lab,me)=>h('div',{class:'game'},h('div',{class:'track'},st.pos.map((p,i)=>h('div',{class:'lane',style:'--pc:'+QH[i]},h('span',null,lab(i)),h('i',null,h('b',{style:`width:${p/QL*100}%`})),h('span',null,p)))),
   h('div',{class:'tbl-wrap'},table(['Người chơi','Ô','Tình trạng','Luật riêng'],st.pos.map((p,i)=>[lab(i),p+'/'+QL,st.jail[i]>0?'đang bị giam':'tự do',st.open[i]?QR[st.rule[i]]+' (đã bị tố, hết hiệu lực)':st.done||i===me?QR[st.rule[i]]:'giấu kín']),me))),
 botPlay(st,i){const tg=st.pos.map((_,k)=>k).filter(k=>k!==i&&st.seen[k]&&!st.open[k]);if(tg.length&&Math.random()<.45){const t=tg[rnd(tg.length)];return qAccuse(st,t,st.rule[t])}return qRoll(st)},
 won:(st,i)=>st.win===i};

/* ---------- Ẩn số ---------- */
const uOnly=c=>c.filter(x=>c.filter(y=>y===x).length===1);
const UR=[['số nhỏ nhất mà không trùng ai được 3 điểm',(c,i)=>{const u=uOnly(c);return u.length&&c[i]===Math.min(...u)?3:0}],
 ['số lớn nhất mà không trùng ai được 3 điểm',(c,i)=>{const u=uOnly(c);return u.length&&c[i]===Math.max(...u)?3:0}],
 ['chọn số chẵn được 2 điểm',(c,i)=>c[i]%2?0:2],
 ['chọn trùng số với ít nhất một người khác được 2 điểm',(c,i)=>c.filter(y=>y===c[i]).length>1?2:0],
 ['chọn đúng số thứ tự của vòng được 3 điểm (vòng 6, 7, 8 tính là 1, 2, 3)',(c,i,r)=>c[i]===(r-1)%5+1?3:0],
 ['chọn số khác với số của chính mình ở vòng trước được 2 điểm',(c,i,r,prev)=>prev&&prev[i]!==c[i]?2:0],
 ['chọn số 1 hoặc số 5 được 2 điểm',(c,i)=>c[i]===1||c[i]===5?2:0]];
AD['an-so']={type:'sim',min:2,max:8,
 init:n=>({n,r:1,total:8,rules:shuffle([0,1,2,3,4,5,6]).slice(0,2),prev:null,scores:Array(n).fill(0),last:null,done:false}),
 ask(box,st,me,submit){box.append(h('p',{class:'note'},'Chọn một số. Cách tính điểm đang bị giấu; hãy nhìn điểm mỗi vòng để đoán ra luật.'),h('div',{class:'row',role:'group','aria-label':'Số bạn chọn'},[1,2,3,4,5].map(v=>pick(v,()=>submit(v)))))},
 resolve(st,mv){
  const ns=cp(st),c=mv.map(v=>[1,2,3,4,5].includes(v)?v:1),f=UR[st.rules[st.r<=4?0:1]][1],pts=c.map((_,i)=>f(c,i,st.r,st.prev));
  ns.scores=st.scores.map((s,i)=>s+pts[i]);ns.prev=c;ns.r++;ns.done=st.r>=st.total;ns.last={p:c.map((x,i)=>`${x} → +${pts[i]}`)};return ns;
 },
 text(st,me,lab){return st.done?`Luật ẩn ở vòng 1 đến 4: ${UR[st.rules[0]][0]}. Luật ẩn ở vòng 5 đến 8: ${UR[st.rules[1]][0]}. Thắng: ${tops(st.scores,lab)}.`:`Vòng ${st.r}/8.`+(st.r===5?' Từ vòng này, luật tính điểm đã đổi sang một luật ẩn khác.':'')+' Mọi người bí mật chọn một số từ 1 đến 5.'},
 info:(st,lab,me)=>h('div',{class:'tbl-wrap'},table(['Người chơi','Vòng vừa rồi','Tổng điểm'],st.scores.map((s,i)=>[lab(i),st.last?st.last.p[i]:'–',s]),me)),
 bot:()=>1+rnd(5),
 won:(st,i)=>st.scores[i]===Math.max(...st.scores)};

/* ---------- Hỏi và thật ---------- */
const HC=(()=>{const L=[];for(let a=1;a<=10;a++)for(let b=a+1;b<=10;b++)for(let c=b+1;c<=10;c++)L.push([a,b,c]);return L})(),num=(a,b)=>a-b;
const hAns=(hd,q,k)=>q==='gt'?hd.filter(x=>x>k).length:q==='has'?(hd.includes(k)?1:0):hd[0]+hd[1]+hd[2];
const hQ=l=>l.q==='gt'?`Bạn có mấy lá lớn hơn ${l.k}?`:l.q==='has'?`Bạn có lá ${l.k} không?`:l.q==='sum'?'Tổng ba lá của bạn là bao nhiêu?':`Đoán bài: ${l.g.join(', ')}`,hA=l=>l.q==='has'?(l.a?'có':'không'):l.q==='no'?'sai':String(l.a);
function hAsk(st,q,k){const ns=cp(st),i=st.turn;ns.tok[i]-=q==='sum'?3:1;ns.log.push({by:i,q,k,a:hAns(st.hands[1-i],q,k)});ns.turn=1-i;return ns}
function hGuess(st,g0){const ns=cp(st),i=st.turn,g=g0.slice().sort(num);if(g.join()===st.hands[1-i].join()){ns.done=true;ns.win=i;ns.log.push({by:i,q:'no',g,a:1,ok:true})}else{ns.tok[1-i]+=2;ns.log.push({by:i,q:'no',g,a:0});ns.turn=1-i}return ns}
const hCand=(st,i)=>HC.filter(hd=>!hd.some(x=>st.hands[i].includes(x))&&st.log.every(l=>l.by!==i||(l.q==='no'?hd.join()!==l.g.join():hAns(hd,l.q,l.k)===l.a)));
AD['hoi-va-that']={type:'turn',min:2,max:2,
 init:()=>{const d=shuffle([1,2,3,4,5,6,7,8,9,10]);return{n:2,hands:[d.slice(0,3).sort(num),d.slice(3,6).sort(num)],tok:[6,6],log:[],turn:0,done:false,win:-1}},
 view(box,st,me,commit){
  if(me>=0)box.append(h('p',{class:'note'},`Ba lá của bạn: ${st.hands[me].join(', ')}. Bạn còn ${st.tok[me]} thẻ hỏi.`));
  if(st.done||me!==st.turn)return;
  let g=[];const t=st.tok[me],kSel=h('select',{class:'pickbox','aria-label':'Con số dùng trong câu hỏi'},[1,2,3,4,5,6,7,8,9,10].map(k=>h('option',{value:k},k))),nums=h('div',{class:'row',role:'group','aria-label':'Ba lá bạn đoán'}),go=h('div',{class:'actions'});
  const paint=()=>{nums.replaceChildren(...[1,2,3,4,5,6,7,8,9,10].map(v=>pick(v,()=>{const x=g.indexOf(v);if(x>=0)g.splice(x,1);else if(g.length<3)g.push(v);paint()},g.includes(v),st.hands[me].includes(v))));go.replaceChildren(btn('Đoán ba lá này',()=>commit(hGuess(st,g)),true,g.length<3))};
  paint();box.append(h('div',{class:'row'},h('span',{class:'note'},'Hỏi với con số'),kSel,btn('Mấy lá lớn hơn số này? (1 thẻ)',()=>commit(hAsk(st,'gt',Number(kSel.value))),false,t<1),btn('Có lá này không? (1 thẻ)',()=>commit(hAsk(st,'has',Number(kSel.value))),false,t<1),btn('Tổng ba lá? (3 thẻ)',()=>commit(hAsk(st,'sum',0)),false,t<3)),
    h('p',{class:'note'},'Hoặc đoán thẳng ba lá của đối thủ. Đoán sai thì đối thủ được thêm 2 thẻ hỏi.'),nums,go);
 },
 text(st,me,lab){const l=st.log[st.log.length-1],was=l?`${lab(l.by)}: "${hQ(l)}" → ${l.ok?'đúng':hA(l)}. `:'Mỗi người giữ ba lá khác nhau trong bộ 1 đến 10. ';return st.done?was+`${lab(st.win)} đoán trúng cả ba lá và thắng.`:was+`Lượt của ${lab(st.turn)}: hỏi một câu hoặc đoán bài.`},
 info:(st,lab,me)=>h('div',{class:'game'},h('div',{class:'tbl-wrap'},table(['Người chơi','Thẻ hỏi','Bài'],[0,1].map(i=>[lab(i),st.tok[i],st.done||i===me?st.hands[i].join(', '):'giấu kín']),me)),
   st.log.length?h('div',{class:'tbl-wrap'},table(['Người hỏi','Câu hỏi','Trả lời'],st.log.map(l=>[lab(l.by),hQ(l),l.ok?'đúng':hA(l)]))):null),
 botPlay(st,i){
  const cand=hCand(st,i);if(cand.length<=2||st.tok[i]<1)return hGuess(st,cand[rnd(cand.length)]||[1,2,3]);
  let best=null,bs=1e9;const tryQ=(q,k)=>{const m={};cand.forEach(hd=>{const a=hAns(hd,q,k);m[a]=(m[a]||0)+1});const s=Math.max(...Object.values(m))+Math.random();if(s<bs){bs=s;best=[q,k]}};
  for(let k=1;k<=10;k++){tryQ('gt',k);tryQ('has',k)}return hAsk(st,best[0],best[1]);
 },
 won:(st,i)=>st.win===i};

GAMES.push(
 {id:'so-thu',name:'Sở thú',cat:'mind',players:'1 người và 3 bot, hoặc 2–6 người qua mạng',desc:'Đấu giá kín từng bé thú để xong nhiệm vụ riêng của bạn.',rules:'Mười con thú lần lượt lên sàn, thứ tự được công bố từ đầu. Mỗi người có 20 xu và một nhiệm vụ kín. Mỗi lượt, mọi người trả giá kín; người trả cao nhất và không trùng ai sẽ trả tiền và nhận con thú. Cuối ván, mỗi con thú là 1 điểm; mua được ba loài theo đúng thứ tự trong nhiệm vụ được thêm 5 điểm; có nhiều loài này hơn loài kia như nhiệm vụ yêu cầu được thêm 3 điểm. Luật chi tiết do bản này tự đặt, dựa trên ý tưởng chuỗi ba con thú, điều kiện nhiều hơn và đấu giá của trò gốc.',rec:REC,mount:solo('so-thu',3),icon:['.#...#.','#######','#.#.#.#','#.#.#.#','#.#o#.#','#.#.#.#','#######']},
 {id:'dao-kho-bau',name:'Đảo kho báu',cat:'mind',players:'1 người và 3 bot, hoặc 2–6 người qua mạng',desc:'Đấu giá từng mũi tên chỉ hướng kho báu, rồi chọn chỗ đào.',rules:'Hòn đảo có 81 ô và một kho báu giấu kín. Sáu hòm manh mối nằm ở các ô đã biết. Trong sáu vòng, mọi người trả giá kín cho mũi tên của từng hòm; người trả cao nhất và không trùng ai sẽ được xem riêng kho báu nằm về hướng nào so với hòm đó. Vòng cuối, mỗi người chọn một ô để đào; ai đào gần kho báu nhất thì thắng. Bản gốc có 10 hòm; số hòm, số xu và cách phân thắng thua ở đây do bản này tự đặt.',rec:REC,mount:solo('dao-kho-bau',3),icon:['.......','..##...','.####..','.##o##.','..####.','...##..','.......']},
 {id:'cho-den-da-quy',name:'Chợ đen đá quý',cat:'mind',players:'1 người và 3 bot, hoặc 3–8 người qua mạng',desc:'Mua đá quý theo tin riêng, hoặc méc để người khác bị tịch thu.',rules:'Bốn loại đá quý có giá trị cuối ván là 2, 4, 6, 8 xu, xếp ngẫu nhiên; mỗi người biết riêng giá trị của một loại. Mỗi người có 12 xu. Trong 6 vòng, mỗi người bí mật chọn: mua một viên (3 xu), báo tin về một loại, hoặc đứng ngoài. Loại đá nào bị báo tin thì mọi viên mua trong vòng đó bị tịch thu, và mỗi người báo tin được 2 xu cho mỗi viên bị bắt; báo tin trượt thì mất 1 xu. Cuối ván, ai có tổng xu cộng giá trị đá cao nhất thì thắng. Luật này do bản này tự đặt, vì trang gốc không ghi rõ luật.',rec:REC,mount:solo('cho-den-da-quy',3),icon:['...#...','..###..','.#####.','#######','.#####.','..###..','...#...']},
 {id:'quai-vat-halloween',name:'Quái vật Halloween',cat:'mind',players:'1 người và 3 bot, hoặc 2–6 người qua mạng',desc:'Cùng góp vũ khí hạ quái vật, nhưng kẹo chỉ chia cho ba người góp nhiều nhất.',rules:'Mỗi người có 6 lá vũ khí mang số 1 đến 5. Mỗi vòng xuất hiện một quái vật có sức mạnh và phần thưởng đã biết. Mọi người bí mật ra một lá hoặc không ra tay; lá đã ra bị bỏ. Nếu tổng các lá đạt sức mạnh của quái vật, ba người góp lá lớn nhất lập thành liên minh: người góp lớn nhất nhận phần thưởng, hai người kia nhận 2 kẹo. Nếu không hạ được, mọi người mất 1 kẹo. Sau 6 quái vật, ai nhiều kẹo nhất thì thắng. Luật chi tiết do bản này tự đặt, dựa trên ý tưởng liên minh tối đa ba người và lá vũ khí của trò gốc.',rec:REC,mount:solo('quai-vat-halloween',3),icon:['..###..','.#####.','#o###o#','#######','#.#.#.#','.#####.','.......']},
 {id:'duong-dua-luat-rieng',name:'Đường đua luật riêng',cat:'mind',players:'1 người và 3 bot, hoặc 2–6 người qua mạng',desc:'Ai cũng giấu một luật riêng. Đua về đích và tố luật của nhau.',rules:'Đường đua dài 20 ô. Xúc xắc có sáu mặt: 1, 2, 2, 3, "tù" và "thoát". Ra mặt "tù" thì bị giam: hai lượt tung kế tiếp không được đi, trừ khi tung ra "thoát". Mỗi người có một luật riêng giấu kín làm thay đổi kết quả tung của mình. Đến lượt, bạn tung xúc xắc, hoặc dùng lượt để tố luật của một người: tố đúng thì họ mất luật và lùi 3 ô, bạn tiến 2 ô; tố sai thì bạn lùi 2 ô. Ai về đích trước thì thắng. Bộ luật riêng và cách tố do bản này tự đặt; bản này không có bốn văn phòng và thẻ về đích của trò gốc.',rec:REC,mount:solo('duong-dua-luat-rieng',3),icon:['.......','#.#.#.#','.......','o......','.......','#.#.#.#','.......']},
 {id:'an-so',name:'Ẩn số',cat:'mind',players:'1 người và 3 bot, hoặc 2–8 người qua mạng',desc:'Không ai biết luật tính điểm. Chọn số, nhìn điểm, rồi tự đoán ra luật.',rules:'Trong 8 vòng, mọi người bí mật chọn một số từ 1 đến 5. Điểm mỗi vòng được tính theo một luật ẩn; sau vòng 4, luật đổi sang một luật ẩn khác. Sau mỗi vòng, lựa chọn và số điểm của từng người được công bố, nên bạn có thể suy ra luật. Ai nhiều điểm nhất sau 8 vòng thì thắng, và hai luật ẩn được công bố. Trò gốc giấu luật theo cách riêng; bộ luật ẩn ở đây do bản này tự soạn.',rec:REC,mount:solo('an-so',3),icon:['.###...','#...#..','....#..','...#...','..#....','.......','..#....']},
 {id:'hoi-va-that',name:'Hỏi và thật',cat:'duel',players:'1 người đấu máy, hoặc 2 người qua mạng',desc:'Mỗi người giấu ba lá bài. Hỏi cho khéo rồi đoán trúng trước.',rules:'Bộ bài có các lá 1 đến 10; mỗi người giữ kín ba lá, bốn lá còn lại bị loại. Mỗi người có 6 thẻ hỏi. Đến lượt, bạn hỏi một câu và đối thủ phải trả lời thật: "Bạn có mấy lá lớn hơn số này?" (1 thẻ), "Bạn có lá này không?" (1 thẻ), "Tổng ba lá là bao nhiêu?" (3 thẻ); hoặc đoán thẳng ba lá của đối thủ. Đoán trúng thì thắng ngay; đoán sai thì đối thủ được thêm 2 thẻ. Mọi câu hỏi và câu trả lời đều công khai. Luật này do bản này tự đặt, dựa trên ý tưởng câu hỏi và thẻ của trò gốc.',rec:REC,mount:solo('hoi-va-that',1),icon:['.###...','#...#..','...#...','..#....','.......','..#.ooo','....ooo']}
);
})();
