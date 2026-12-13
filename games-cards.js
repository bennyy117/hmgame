/* Đợt năm: bài và cược. Dùng h, rnd, shuffle, sfx, GAMES từ index.html. */
(function(){
const btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);
const table=(head,rows)=>h('table',{class:'tbl'},h('thead',null,h('tr',null,head.map(t=>h('th',{scope:'col'},t)))),h('tbody',null,rows.map((r,i)=>h('tr',{class:i===0?'me':null},r.map(c=>h('td',null,c))))));
const parts=()=>({status:h('p',{class:'status','aria-live':'polite'}),acts:h('div',{class:'actions'}),tbl:h('div',{class:'tbl-wrap'}),logEl:h('ol',{class:'log'})});
const winners=(names,sc)=>{const top=Math.max(...sc);return names.filter((_,i)=>sc[i]===top).join(', ')};

function baXucXac(root,ctx){
  const NAMES=['Bạn','Mochi','Bánh Bao'],PRED=['Không điểm (0)','Ít (1–6)','Khá (7–10)','Nhiều (trên 10)'],TYPE=['lẻ','đôi','sảnh','bộ ba'],ROUNDS=4,PTS=[6,3,1],{status,acts,tbl,logEl}=parts(),mine=h('div',{class:'dice'});
  let round,total,dice,pred,combo,order,step,laid,rscore,sel,phase,log;
  root.append(status,mine,acts,tbl,logEl);
  const rank=d=>{const v=d.map(x=>x.v).sort((a,b)=>a-b),t=v[0]===v[2]?3:v[1]===v[0]+1&&v[2]===v[1]+1?2:v[0]===v[1]||v[1]===v[2]?1:0;return t*100+v[0]+v[1]+v[2]};
  const inPred=(s,k)=>k===0?s===0:k===1?s>=1&&s<=6:k===2?s>=7&&s<=10:s>10;
  const die=(d,hide,on)=>h(on?'button':'span',{class:'die'+(on?'':' small')+(hide?' hid':d.k==='r'?' red':d.k==='b'?' blue':''),type:on?'button':null,'aria-pressed':on?String(sel.includes(d)):null,'aria-label':hide?'Xúc xắc úp':`Xúc xắc ${d.k==='r'?'đỏ':d.k==='b'?'xanh':'trắng'} ${d.v}`,onclick:on||null},hide?'?':d.v);
  function start(){round=0;total=[0,0,0];log=[];nextRound()}
  function nextRound(){
    round++;dice=NAMES.map(()=>Array.from({length:11},(_,i)=>({v:1+rnd(6),k:i<9?'w':i===9?'r':'b',used:false})));
    pred=[null,0,0].map((_,i)=>i?[1,1,2,2,2,3,0][rnd(7)]:null);rscore=[0,0,0];combo=0;sel=[];laid=null;phase='predict';draw();
  }
  function botPlay(p){
    const f=dice[p].filter(d=>!d.used),t=[];
    for(let a=0;a<f.length;a++)for(let b=a+1;b<f.length;b++)for(let c=b+1;c<f.length;c++)t.push([f[a],f[b],f[c]]);
    t.sort((x,y)=>rank(x)-rank(y));const k=pred[p],want=k===0?0:k===3?1:k===1?(combo===2?1:0):(combo===0?1:combo===1?0:.5);
    return t[Math.round(want*(t.length-1))];
  }
  function beginCombo(){const s=(round+combo)%3;order=[s,(s+1)%3,(s+2)%3];laid=[null,null,null];step=0;sel=[];advance()}
  function advance(){
    while(step<3){const p=order[step];if(p===0){phase='lay';draw();return}laid[p]=botPlay(p);laid[p].forEach(d=>{d.used=true});step++}
    const rk=laid.map(rank),gain=rk.map(r=>PTS[rk.filter(x=>x>r).length]);gain.forEach((g,i)=>{rscore[i]+=g});
    log.push(`Vòng ${round}, bộ ${combo+1}: `+NAMES.map((n,i)=>`${n} ra ${TYPE[rk[i]/100|0]} ${laid[i].map(d=>d.v).join('-')} (+${gain[i]})`).join('; '));
    if(gain[0]===6)sfx.good();else sfx.tap();phase='shown';draw();
  }
  function endRound(){
    const lines=NAMES.map((n,i)=>{const s=rscore[i],ok=inPred(s,pred[i]),g=ok?(pred[i]===0?40:s*2):s;total[i]+=g;return`${n} đoán ${PRED[pred[i]]}, được ${s} điểm${ok?', đoán đúng':''}: +${g}`});
    log.push(`Kết vòng ${round}: `+lines.join('; '));phase=round>=ROUNDS?'end':'roundEnd';
    if(phase==='end'&&total[0]===Math.max(...total))ctx.record();draw();
  }
  function draw(){
    mine.replaceChildren(...(phase==='end'?[]:dice[0].filter(d=>!d.used).map(d=>die(d,false,phase==='lay'?()=>{const k=sel.indexOf(d);if(k>=0)sel.splice(k,1);else if(sel.length<3)sel.push(d);sfx.tap();draw()}:null))));
    status.textContent=phase==='predict'?`Vòng ${round}/${ROUNDS}: xem 11 viên của bạn (đỏ và xanh là hai viên đối thủ không thấy), rồi đoán số điểm bạn sẽ ghi trong vòng này.`:
      phase==='lay'?`Bộ ${combo+1}/3: chọn ba viên để ra. Mạnh nhất là bộ ba, rồi sảnh, đôi, lẻ. Bạn đã đoán: ${PRED[pred[0]]}.`:
      phase==='shown'?log[log.length-1]:phase==='roundEnd'?log[log.length-1]:`Chung cuộc: ${winners(NAMES,total)} thắng.`;
    acts.replaceChildren(...(phase==='predict'?PRED.map((t,k)=>btn(t,()=>{pred[0]=k;beginCombo()},true)):phase==='lay'?[btn('Ra ba viên này',()=>{laid[0]=sel.slice();sel.forEach(d=>{d.used=true});step++;advance()},true,sel.length<3)]:
      phase==='shown'?[btn('Tiếp',()=>{combo++;if(combo<3)beginCombo();else endRound()},true)]:phase==='roundEnd'?[btn('Vòng tiếp',nextRound,true)]:[btn('Chơi lại',start,true)]));
    const hideNow=phase==='lay';
    tbl.replaceChildren(table(['Người chơi','Xúc xắc còn lại','Bộ vừa ra','Điểm vòng','Tổng'],NAMES.map((n,i)=>[n,
      i===0?'(ở trên)':h('span',{class:'dice'},dice[i].filter(d=>!d.used).map(d=>die(d,d.k!=='w'))),
      laid&&laid[i]?h('span',{class:'dice'},laid[i].map(d=>die(d,hideNow&&i!==0&&d.k!=='w'))):'–',rscore[i],total[i]])));
    logEl.replaceChildren(...log.slice(-4).map(t=>h('li',null,t)));
  }
  start();
}

function xiToBanTia(root,ctx){
  const NAMES=['Bạn','Mochi','Bánh Bao'],HN=['','Mậu thầu','Đôi','Hai đôi','Sám cô','Sảnh','Cù lũ','Tứ quý'],GOAL=75,{status,acts,tbl,logEl}=parts();
  const sharedEl=h('div',{class:'hand'}),mineEl=h('div',{class:'hand'}),snipeEl=h('div',{class:'row'});
  let chips,round,deck,priv,shared,active,pot,contrib,bet,queue,stage,snipes,log,winMsg;
  root.append(status,h('p',{class:'note'},'Bài chung:'),sharedEl,h('p',{class:'note'},'Bài riêng của bạn:'),mineEl,snipeEl,acts,tbl,logEl);
  function evalHand(cards){
    const c=Array(11).fill(0);cards.forEach(v=>{c[v]++});let four=0;const trips=[],pairs=[];
    for(let v=10;v>=1;v--){if(c[v]===4)four=four||v;else if(c[v]===3)trips.push(v);else if(c[v]===2)pairs.push(v)}
    if(four)return[7,four];
    if(trips.length>=2||(trips.length&&pairs.length))return[6,trips[0]];
    for(let top=10;top>=5;top--){let ok=true;for(let k=0;k<5;k++)if(!c[top-k]){ok=false;break}if(ok)return[5,top]}
    if(trips.length)return[4,trips[0]];
    if(pairs.length>=2)return[3,pairs[0]];
    if(pairs.length)return[2,pairs[0]];
    return[1,Math.max(...cards)];
  }
  const nameOf=e=>HN[e[0]]+' '+e[1],val=e=>e[0]*11+e[1],hand=p=>evalHand(priv[p].concat(shared)),live=()=>[0,1,2].filter(i=>active[i]);
  const pay=(p,a)=>{a=Math.min(a,chips[p]);chips[p]-=a;contrib[p]+=a;pot+=a};
  function start(){chips=[60,60,60];round=0;log=[];nextRound()}
  function nextRound(){
    round++;const ante=1+Math.floor((round-1)/3);deck=shuffle(Array.from({length:40},(_,i)=>i%10+1));
    priv=NAMES.map(()=>[deck.pop(),deck.pop()]);shared=[deck.pop(),deck.pop()];active=[true,true,true];pot=0;contrib=[0,0,0];snipes=[];winMsg='';
    [0,1,2].forEach(p=>pay(p,ante));log=[`Ván ${round}: mỗi người góp ${ante} chip.`];stage='bet1';startBet();
  }
  function startBet(){bet=0;contrib=[0,0,0];queue=live();proceed()}
  function act(p,a){
    if(a==='fold'){active[p]=false;log.push(`${NAMES[p]} bỏ bài.`)}
    else if(a==='bet'){bet=Math.max(1,Math.min(4,...live().map(i=>chips[i]+contrib[i])));pay(p,bet);log.push(`${NAMES[p]} tố ${bet} chip.`);live().forEach(i=>{if(i!==p&&!queue.includes(i))queue.push(i)})}
    else if(a==='call'){pay(p,bet-contrib[p]);log.push(`${NAMES[p]} theo.`)}
    else log.push(`${NAMES[p]} xem bài.`);
  }
  function botAct(p){
    const e=hand(p),board=shared.length===4?evalHand(shared.concat([0,0]).filter(Boolean)):[0,0];
    let s=val(e)>val(board)?e[0]+e[1]/11:1+Math.max(...priv[p])/22;if(Math.random()<.08)s+=2;
    const strong=shared.length===2?2.5:3,ok=shared.length===2?1.55:2.3;
    if(bet>contrib[p])act(p,s>=ok?'call':'fold');else act(p,s>=strong&&Math.random()<.7?'bet':'check');
  }
  function proceed(){
    for(;;){
      if(live().length===1){award(live(),`${NAMES[live()[0]]} ăn ${pot} chip vì mọi người khác đã bỏ bài.`);return}
      if(!queue.length)break;
      if(queue[0]===0){draw();return}
      botAct(queue.shift());
    }
    if(stage==='bet1'){shared.push(deck.pop(),deck.pop());stage='bet2';log.push('Lật thêm hai lá chung.');startBet()}
    else{stage='snipe';live().filter(i=>i).forEach(botSnipe);if(active[0])draw();else showdown()}
  }
  function human(a){queue.shift();act(0,a);sfx.tap();proceed()}
  function botSnipe(p){
    const seen=priv[p].concat(shared),left=Array.from({length:40},(_,i)=>i%10+1);seen.forEach(v=>{left.splice(left.indexOf(v),1)});
    const me=val(hand(p)),tally={};
    for(let a=0;a<left.length;a++)for(let b=a+1;b<left.length;b++){const e=evalHand([left[a],left[b]].concat(shared));if(val(e)>me){const k=e.join(',');tally[k]=(tally[k]||0)+1}}
    const ks=Object.keys(tally).filter(k=>!snipes.some(s=>s.join(',')===k)).sort((x,y)=>tally[y]-tally[x]);
    if(ks.length&&(tally[ks[0]]>=12||Math.random()<.5)){const e=ks[0].split(',').map(Number);snipes.push(e);log.push(`${NAMES[p]} bắn tỉa: ${nameOf(e)}.`)}
    else log.push(`${NAMES[p]} không bắn.`);
  }
  function showdown(){
    const ps=live(),hs=ps.map(p=>({p,e:hand(p),hi:Math.max(...priv[p]),lo:Math.min(...priv[p])}));
    hs.forEach(x=>{x.sniped=snipes.some(s=>s[0]===x.e[0]&&s[1]===x.e[1])});
    const ok=hs.filter(x=>!x.sniped);let win=ps;
    if(ok.length){const key=x=>val(x.e)*10000+x.hi*100+x.lo,top=Math.max(...ok.map(key));win=ok.filter(x=>key(x)===top).map(x=>x.p)}
    award(win,hs.map(x=>`${NAMES[x.p]} có ${nameOf(x.e)}${x.sniped?' (bị bắn tỉa)':''}`).join('; ')+'. '+(ok.length?`${win.map(p=>NAMES[p]).join(', ')} ăn ${pot} chip.`:'Mọi tay bài đều bị bắn, chia đều tiền cược.'));
  }
  function award(win,text){
    const share=Math.floor(pot/win.length);win.forEach(p=>{chips[p]+=share});chips[win[0]]+=pot-share*win.length;pot=0;winMsg=text;log.push(text);
    stage=chips.some(c=>c>=GOAL)||chips.some(c=>c<=0)?'end':'done';
    if(win.includes(0))sfx.good();else sfx.bad();
    if(stage==='end'&&chips[0]===Math.max(...chips))ctx.record();draw();
  }
  function draw(){
    const card=(v,down)=>h('span',{class:'pcard'+(down?' down':''),'aria-label':down?'Lá úp':'Lá '+v},down?'':v),reveal=stage==='done'||stage==='end';
    sharedEl.replaceChildren(...shared.map(v=>card(v)));mineEl.replaceChildren(...priv[0].map(v=>card(v)),h('span',{class:'note'},shared.length===4?'Tay bài: '+nameOf(hand(0)):''));
    const myTurn=(stage==='bet1'||stage==='bet2')&&queue[0]===0&&active[0],snipe=stage==='snipe'&&active[0];
    const typeSel=h('select',{class:'pickbox',id:'xt-loai','aria-label':'Loại tay bài'},HN.slice(1).map((n,i)=>h('option',{value:i+1},n))),numSel=h('select',{class:'pickbox',id:'xt-so','aria-label':'Số'},[1,2,3,4,5,6,7,8,9,10].map(v=>h('option',{value:v},v)));
    snipeEl.replaceChildren(...(snipe?[typeSel,numSel]:[]));
    acts.replaceChildren(...(myTurn?(bet>contrib[0]?[btn(`Theo ${Math.min(bet-contrib[0],chips[0])} chip`,()=>human('call'),true),btn('Bỏ bài',()=>human('fold'))]:[btn('Xem bài',()=>human('check'),true),btn('Tố',()=>human('bet'),true,chips[0]<1),btn('Bỏ bài',()=>human('fold'))]):
      snipe?[btn('Bắn tỉa tay bài này',()=>{const e=[+typeSel.value,+numSel.value];snipes.push(e);log.push(`Bạn bắn tỉa: ${nameOf(e)}.`);showdown()},true),btn('Không bắn',()=>{log.push('Bạn không bắn.');showdown()})]:
      stage==='done'?[btn('Ván tiếp',nextRound,true)]:stage==='end'?[btn('Chơi lại',start,true)]:[]));
    status.textContent=stage==='end'?`${winMsg} Kết thúc: ${winners(NAMES,chips)} nhiều chip nhất.`:stage==='done'?winMsg:
      snipe?`Trước khi lật bài, bạn có thể bắn tỉa một tay bài: gọi đúng loại và số thì tay đó thành yếu nhất bàn. Tiền cược: ${pot} chip.`:
      `Ván ${round} · tiền cược ${pot} chip · mục tiêu ${GOAL} chip. `+(bet>contrib[0]?'Có người vừa tố: theo hay bỏ?':'Xem bài, tố hay bỏ?');
    tbl.replaceChildren(table(['Người chơi','Bài riêng','Chip'],NAMES.map((n,i)=>[n+(active[i]?'':' (đã bỏ)'),h('span',{class:'hand'},priv[i].map(v=>card(v,i!==0&&!(reveal&&active[i])))),chips[i]])));
    logEl.replaceChildren(...log.slice(-7).map(t=>h('li',null,t)));
  }
  start();
}

function bingoDauGia(root,ctx){
  const NAMES=['Bạn','Mochi','Bánh Bao','Trà Sữa'],SH=['○','△','★'],SN=['tròn','tam giác','sao'],CARD=[0,1,0,2,1,2,0,1,0],CAP=[4,3,2],LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]],ROUNDS=7,{status,acts,tbl,logEl}=parts();
  const cardEl=h('div',{class:'bcard'}),shapeEl=h('div',{class:'seg',role:'group','aria-label':'Chọn hình để đấu giá'}),coinEl=h('div',{class:'row',role:'group','aria-label':'Xu của bạn'});
  let coins,tiles,round,tickets,shape,pick,log,final;
  root.append(status,cardEl,shapeEl,coinEl,acts,logEl,tbl);
  function start(){coins=NAMES.map(()=>[1,1,1,2,2,2,3,3,5,10]);tiles=NAMES.map(()=>[0,0,0]);round=0;log=[];final=null;next()}
  function next(){round++;tickets=[1+rnd(2),1+rnd(2),1];shape=null;pick=[];draw()}
  function best(t){
    let bl=-1,bm=0;const need=t.map((n,s)=>Math.min(n,CAP[s]));
    for(let m=0;m<512;m++){const cnt=[0,0,0];for(let i=0;i<9;i++)if(m>>i&1)cnt[CARD[i]]++;if(cnt.some((c,s)=>c!==need[s]))continue;const l=LINES.filter(L=>L.every(i=>m>>i&1)).length;if(l>bl){bl=l;bm=m}}
    return{lines:bl,mask:bm,filled:need[0]+need[1]+need[2]};
  }
  function bid(){
    const left=ROUNDS-round,bids=NAMES.map((_,i)=>{
      if(i===0){const amt=pick.reduce((a,k)=>a+coins[0][k],0);coins[0]=coins[0].filter((_,k)=>!pick.includes(k));return{i,s:shape,amt}}
      const cs=shuffle(coins[i].slice()),n=Math.min(cs.length-left,Math.random()<.3?2:1),use=cs.slice(0,Math.max(1,n));use.forEach(v=>{coins[i].splice(coins[i].indexOf(v),1)});
      const r=Math.random();return{i,s:r<.45?0:r<.78?1:2,amt:use.reduce((a,v)=>a+v,0)}});
    const prices=[];
    for(let s=0;s<3;s++){const bs=bids.filter(b=>b.s===s);if(!bs.length)continue;const mx=Math.max(...bs.map(b=>b.amt)),ws=bs.filter(b=>b.amt===mx),share=Math.floor(tickets[s]/ws.length);ws.forEach(b=>{tiles[b.i][s]+=share});prices.push({s,mx})}
    prices.sort((a,b)=>a.mx-b.mx);const shown=prices.slice(0,-1);
    log.push(`Vòng ${round}: `+(shown.length?'giá thắng công bố: '+shown.map(p=>`${SH[p.s]} ${p.mx} xu`).join(', ')+'; ':'')+'giá thắng cao nhất được giấu.');sfx.tap();
    if(round>=ROUNDS){
      final=NAMES.map((_,i)=>Object.assign({i,coins:coins[i].reduce((a,v)=>a+v,0)},best(tiles[i])));
      const order=final.slice().sort((a,b)=>b.lines-a.lines||b.filled-a.filled||b.coins-a.coins);final.order=order;
      if(order[0].i===0){ctx.record();sfx.good()}draw();
    }else next();
  }
  function draw(){
    const end=!!final,mask=end?final[0].mask:0;
    cardEl.replaceChildren(...CARD.map((s,i)=>h('span',{class:mask>>i&1?'fill':'','aria-label':`Ô ${SN[s]}`+(mask>>i&1?', đã lấp':'')},SH[s])));
    shapeEl.hidden=coinEl.hidden=end;
    shapeEl.replaceChildren(...SH.map((g,s)=>h('button',{type:'button','aria-pressed':String(shape===s),onclick:()=>{shape=s;draw()}},`${g} ${SN[s]}: ${tickets[s]} mảnh`)));
    coinEl.replaceChildren(...coins[0].map((v,k)=>h('button',{class:'coin',type:'button','aria-pressed':String(pick.includes(k)),'aria-label':`Xu ${v}`,onclick:()=>{const j=pick.indexOf(k);if(j>=0)pick.splice(j,1);else pick.push(k);sfx.tap();draw()}},v)));
    const left=ROUNDS-round,okBid=shape!=null&&pick.length>=1&&coins[0].length-pick.length>=left;
    acts.replaceChildren(end?btn('Chơi lại',start,true):btn(`Đặt ${pick.reduce((a,k)=>a+coins[0][k],0)} xu`,bid,true,!okBid));
    status.textContent=end?`Xếp hạng: ${final.order.map(f=>NAMES[f.i]).join(', ')}. Bạn có ${final[0].lines} đường và lấp được ${final[0].filled} ô.`:
      `Vòng ${round}/${ROUNDS}: chọn một hình để đấu giá và chọn xu để trả. Phải chừa lại ít nhất ${left} xu cho các vòng sau. Bạn không biết mình có thắng hay không cho tới cuối ván.`;
    logEl.replaceChildren(...log.slice(-7).map(t=>h('li',null,t)));
    tbl.replaceChildren(table(end?['Người chơi','Mảnh ○ △ ★','Số đường','Ô đã lấp','Xu còn']:['Người chơi','Số đồng xu còn'],NAMES.map((n,i)=>end?[n,tiles[i].join(' · '),final[i].lines,final[i].filled,final[i].coins]:[n,coins[i].length])));
  }
  start();
}

function caoThap(root,ctx){
  const NAMES=['Bạn','Mochi','Bánh Bao'],ROUNDS=6,ANTE=2,SIGNS=['+','−','÷'],{status,acts,tbl}=parts(),expr=h('div',{class:'row'}),sideEl=h('div',{class:'seg',role:'group','aria-label':'Chọn phe'});
  const perms=n=>n===1?[[0]]:perms(n-1).flatMap(p=>Array.from({length:n},(_,k)=>[...p.slice(0,k),n-1,...p.slice(k)])),P4=perms(4),P3=perms(3);
  let chips,round,cards,order,signs,side,pc,ps,last,done;
  root.append(status,expr,sideEl,acts,tbl);
  function ev(n,s){
    const nums=[n[0]],ops=[];
    for(let i=0;i<3;i++){if(s[i]==='÷'){if(!n[i+1])return null;nums[nums.length-1]/=n[i+1]}else{ops.push(s[i]);nums.push(n[i+1])}}
    let v=nums[0];ops.forEach((o,i)=>{v=o==='+'?v+nums[i+1]:v-nums[i+1]});return v;
  }
  const fmt=v=>v==null?'không tính được':Number.isInteger(v)?String(v):v.toFixed(2),str=(n,s)=>`${n[0]} ${s[0]} ${n[1]} ${s[1]} ${n[2]} ${s[2]} ${n[3]}`;
  function best(cs,target){let b=null;for(const p of P4)for(const q of P3){const n=p.map(i=>cs[i]),s=q.map(i=>SIGNS[i]),v=ev(n,s);if(v==null)continue;const d=Math.abs(v-target);if(!b||d<b.d)b={d,v,s:str(n,s)}}return b}
  function start(){chips=[20,20,20];round=0;done=false;next()}
  function next(){if(round>=ROUNDS){done=true;ctx.record(chips[0]);draw();return}
    round++;cards=NAMES.map(()=>{let c;do{c=Array.from({length:4},()=>rnd(11))}while(c.filter(Boolean).length<2);return c});order=[0,1,2,3];signs=[0,1,2];side='H';pc=ps=-1;last=null;draw()}
  const mineNow=()=>{const n=order.map(i=>cards[0][i]),s=signs.map(i=>SIGNS[i]);return{v:ev(n,s),s:str(n,s)}};
  function lock(){
    const me=mineNow(),res=[{side,v:me.v,s:me.s,d:Math.abs(me.v-(side==='H'?20:1))}];
    for(let i=1;i<3;i++){const hi=best(cards[i],20),lo=best(cards[i],1),sd=lo.d+Math.random()*.6<hi.d?'L':'H',b=sd==='H'?hi:lo;res.push({side:sd,v:b.v,s:b.s,d:b.d})}
    const pot=ANTE*3,gain=[0,0,0];chips=chips.map(c=>c-ANTE);
    const pay=(sd,amt)=>{const g=res.map((r,i)=>i).filter(i=>res[i].side===sd);if(!g.length)return false;const m=Math.min(...g.map(i=>res[i].d)),w=g.filter(i=>res[i].d-m<1e-9),sh=Math.floor(amt/w.length);w.forEach(i=>{gain[i]+=sh});return true};
    const hasH=res.some(r=>r.side==='H'),hasL=res.some(r=>r.side==='L');
    if(hasH&&hasL){pay('H',pot/2);pay('L',pot/2)}else pay(hasH?'H':'L',pot);
    gain.forEach((g,i)=>{chips[i]+=g});last={res,gain};if(gain[0]>0)sfx.good();else sfx.bad();draw();
  }
  function draw(){
    const kids=[],me=cards&&!done?mineNow():null;
    if(me&&!last){order.forEach((ci,k)=>{
      kids.push(h('button',{class:'pcard',style:'width:50px',type:'button','aria-pressed':String(pc===k),'aria-label':`Lá ${cards[0][ci]}, vị trí ${k+1}`,onclick:()=>{if(pc<0)pc=k;else{[order[pc],order[k]]=[order[k],order[pc]];pc=-1}sfx.tap();draw()}},cards[0][ci]));
      if(k<3)kids.push(h('button',{class:'pick',type:'button','aria-pressed':String(ps===k),'aria-label':`Dấu ${SIGNS[signs[k]]}, vị trí ${k+1}`,onclick:()=>{if(ps<0)ps=k;else{[signs[ps],signs[k]]=[signs[k],signs[ps]];ps=-1}sfx.tap();draw()}},SIGNS[signs[k]]))});
      kids.push(h('span',{class:'big'},'= '+fmt(me.v)))}
    expr.replaceChildren(...kids);
    sideEl.hidden=done||!!last;
    sideEl.replaceChildren(...[['H','Cao: gần 20 nhất'],['L','Thấp: gần 1 nhất']].map(([k,t])=>h('button',{type:'button','aria-pressed':String(side===k),onclick:()=>{side=k;draw()}},t)));
    status.textContent=done?`Hết ${ROUNDS} ván: bạn có ${chips[0]} chip. ${winners(NAMES,chips)} nhiều chip nhất.`:last?`Ván ${round}: bạn ${last.gain[0]?'ăn '+last.gain[0]+' chip':'không ăn được gì'}. Mỗi phe chia nửa tiền cược cho người gần đích nhất.`:
      `Ván ${round}/${ROUNDS}: xếp bốn lá và ba dấu (mỗi dấu dùng một lần), rồi chọn phe. Bấm hai lá hoặc hai dấu để đổi chỗ.`;
    acts.replaceChildren(...(done?[btn('Chơi lại',start,true)]:last?[btn(round>=ROUNDS?'Xem kết quả':'Ván tiếp',next,true)]:[btn('Chốt',lock,true,!me||me.v==null)]));
    tbl.replaceChildren(table(['Người chơi','Phe','Phép tính','Kết quả','Chip'],NAMES.map((n,i)=>[n,last?(last.res[i].side==='H'?'Cao':'Thấp'):'–',last?last.res[i].s:'–',last?fmt(last.res[i].v):'–',chips[i]])));
  }
  start();
}

GAMES.push(
 {id:'ba-xuc-xac',name:'Ba xúc xắc',cat:'mind',players:'1 người và 2 bot',desc:'Đoán trước mình ăn mấy điểm, rồi tung từng bộ ba xúc xắc.',rules:'Chơi 4 vòng. Mỗi vòng bạn có 11 viên xúc xắc: chín viên trắng ai cũng thấy, viên đỏ và viên xanh chỉ mình bạn thấy. Trước tiên, bí mật đoán số điểm mình sẽ ghi trong vòng: 0, từ 1 đến 6, từ 7 đến 10, hay trên 10. Mỗi vòng có ba lượt ra bài; mỗi lượt từng người ra ba viên, viên giấu được úp cho tới khi mọi người ra xong. Bộ ba cùng số mạnh nhất, rồi đến sảnh ba số liên tiếp, đôi, và lẻ. Bộ mạnh nhất được 6 điểm, nhì 3, ba 1. Đoán đúng thì điểm vòng nhân đôi; riêng đoán đúng 0 điểm được 40.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:baXucXac,icon:['###.###','#o#.#.#','###.###','.......','###.###','#.#.#o#','###.###']},
 {id:'xi-to-ban-tia',name:'Xì tố bắn tỉa',cat:'mind',players:'1 người và 2 bot',desc:'Xì tố bằng số, mà tay bài mạnh nhất vẫn có thể bị bắn tỉa.',rules:'Bộ bài gồm các số 1 đến 10, mỗi số bốn lá. Mỗi người bắt đầu với 60 chip, mục tiêu là 75. Mỗi ván, mọi người góp chip, nhận hai lá riêng và xem hai lá chung, cược một vòng; thêm hai lá chung rồi cược vòng nữa. Tay bài là tổ hợp năm lá mạnh nhất từ sáu lá: tứ quý, cù lũ, sảnh, sám cô, hai đôi, đôi, mậu thầu. Trước khi lật bài, mỗi người lần lượt được bắn tỉa một tay bài bằng cách gọi loại và số; tay bị gọi trúng thành yếu nhất bàn. Tay mạnh nhất không bị bắn ăn tiền cược. Bản này rút gọn phần cược: mỗi vòng chỉ có một mức tố, không tố lại.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:xiToBanTia,icon:['...#...','...#...','.#####.','##.#.##','.#####.','...#...','...#...']},
 {id:'bingo-dau-gia',name:'Bingo đấu giá',cat:'mind',players:'1 người và 3 bot',desc:'Đấu giá kín để giành mảnh ghép, và chẳng ai chắc mình đang thắng.',rules:'Ai cũng có cùng một tấm thẻ chín ô (bốn ô tròn, ba ô tam giác, hai ô sao) và mười đồng xu 1, 1, 1, 2, 2, 2, 3, 3, 5, 10; xu không đổi lẻ được. Chơi 7 vòng. Mỗi vòng, bạn chọn một hình để đấu giá và bí mật trả ít nhất một xu; xu đã trả là mất. Với mỗi hình, người trả cao nhất nhận toàn bộ số mảnh của hình đó; hòa thì chia đều, mảnh lẻ bị bỏ. Chỉ các giá thắng được công bố, trừ giá cao nhất; không ai biết ai thắng, kể cả người thắng. Hết vòng 7, mảnh tự xếp lên thẻ để tạo nhiều đường nhất. Xếp hạng theo số đường, rồi số ô đã lấp, rồi số xu còn lại.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:bingoDauGia,icon:['#.#.#..','.......','o.#.o..','.......','#.#.#..','.......','.......']},
 {id:'cao-thap',name:'Phương trình cao thấp',cat:'mind',players:'1 người và 2 bot',desc:'Xếp bốn lá và ba dấu sao cho sát 20 hoặc sát 1 hơn cả bàn.',rules:'Mỗi ván, mỗi người góp 2 chip và nhận bốn lá số từ 0 đến 10 cùng ba dấu cộng, trừ, chia, mỗi dấu dùng đúng một lần. Xếp thành một phép tính (chia làm trước cộng trừ) rồi chọn phe: Cao là gần 20 nhất, Thấp là gần 1 nhất. Người gần đích nhất ở mỗi phe ăn nửa tiền cược; nếu chỉ một phe có người thì phe đó ăn hết. Đây là bản rút gọn: không có vòng tố, lá úp, lá căn, lá nhân và lựa chọn ăn cả hai phe như trò gốc. Bắt đầu với 20 chip, chơi 6 ván.',rec:{type:'max',label:v=>`${v} chip`},mount:caoThap,icon:['..#....','.###...','#####..','.......','..ooooo','...ooo.','....o..']}
);
})();
