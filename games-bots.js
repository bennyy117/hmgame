/* Đợt ba: các trò cân não với bot. Dùng h, rnd, shuffle, sfx, GAMES từ index.html. */
(function(){
const btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);
const table=(head,rows)=>h('table',{class:'tbl'},h('thead',null,h('tr',null,head.map(t=>h('th',{scope:'col'},t)))),h('tbody',null,rows.map((r,i)=>h('tr',{class:i===0?'me':null},r.map(c=>h('td',null,c))))));
const BOTS=['Mochi','Bánh Bao','Trà Sữa','Kẹo Dẻo','Su Kem','Bắp Rang'];
const winners=(names,sc)=>{const top=Math.max(...sc);return names.filter((_,i)=>sc[i]===top).join(', ')};
const parts=()=>({status:h('p',{class:'status','aria-live':'polite'}),acts:h('div',{class:'actions'}),tbl:h('div',{class:'tbl-wrap'})});

function thieuSo(root,ctx){
  const NAMES=['Bạn',...BOTS],ROUNDS=7,{status,acts,tbl}=parts();
  let round,scores,last,done,bias;
  root.append(status,acts,tbl);
  function start(){round=1;scores=NAMES.map(()=>0);last=null;done=false;bias=NAMES.map(()=>.35+Math.random()*.3);draw()}
  function play(d){
    const picks=NAMES.map((_,i)=>i===0?d:(Math.random()<bias[i]+(last?(last.minor===1?-.12:.12):0)?1:0));
    const nB=picks.reduce((a,b)=>a+b,0),nA=NAMES.length-nB,minor=!nA||!nB||nA===nB?-1:nA<nB?0:1;
    if(minor>=0)picks.forEach((p,i)=>{if(p===minor)scores[i]+=minor===0?nB:nA});
    last={picks,nA,nB,minor,round};if(minor===d)sfx.good();else sfx.tap();
    if(round>=ROUNDS){done=true;if(scores[0]===Math.max(...scores))ctx.record()}else round++;
    draw();
  }
  function draw(){
    let s=last?`Vòng ${last.round}: cửa A có ${last.nA} người, cửa B có ${last.nB} người. `+(last.minor<0?'Không ai ghi điểm. ':`Cửa ${'AB'[last.minor]} ít người hơn, mỗi người ở đó được ${last.minor===0?last.nB:last.nA} điểm. `):'';
    s+=done?`Chung cuộc: ${winners(NAMES,scores)} thắng.`:`Vòng ${round}/${ROUNDS}: bạn chọn cửa nào?`;
    status.textContent=s;
    acts.replaceChildren(...(done?[btn('Chơi lại',start,true)]:[btn('Cửa A',()=>play(0),true),btn('Cửa B',()=>play(1),true)]));
    tbl.replaceChildren(table(['Người chơi','Cửa vừa chọn','Điểm'],NAMES.map((n,i)=>[n,last?'AB'[last.picks[i]]:'–',scores[i]])));
  }
  start();
}

function laThap(root,ctx){
  const NAMES=['Bạn',...BOTS.slice(0,3)],ROUNDS=6,{status,acts,tbl}=parts(),hand=h('div',{class:'hand'});
  let hands,scores,round,last,done;
  root.append(status,hand,acts,tbl);
  function start(){hands=NAMES.map(()=>[1,2,3,4,5,6,7]);scores=NAMES.map(()=>0);round=1;last=null;done=false;draw()}
  function play(c){
    const played=hands.map((hd,i)=>i===0?c:hd[Math.floor(Math.pow(Math.random(),1.4)*hd.length)]);
    hands=hands.map((hd,i)=>hd.filter(x=>x!==played[i]));
    const cnt={};played.forEach(v=>{cnt[v]=(cnt[v]||0)+1});
    const u=played.filter(v=>cnt[v]===1),low=u.length?Math.min(...u):0,w=low?played.indexOf(low):-1;
    if(w>=0)scores[w]+=low;last={played,w,low,round};if(w===0)sfx.good();else sfx.tap();
    if(round>=ROUNDS){done=true;if(scores[0]===Math.max(...scores))ctx.record()}else round++;
    draw();
  }
  function draw(){
    let s=last?`Vòng ${last.round}: `+(last.w<0?'lá nào cũng trùng, không ai ghi điểm. ':`${NAMES[last.w]} thắng với lá ${last.low}, +${last.low} điểm. `):'';
    s+=done?`Chung cuộc: ${winners(NAMES,scores)} thắng.`:`Vòng ${round}/${ROUNDS}: chọn một lá để đánh.`;
    status.textContent=s;
    hand.replaceChildren(...(done?[]:hands[0].map(c=>h('button',{class:'pcard',type:'button','aria-label':'Đánh lá '+c,onclick:()=>play(c)},c))));
    acts.replaceChildren(...(done?[btn('Chơi lại',start,true)]:[]));
    tbl.replaceChildren(table(['Người chơi','Lá vừa đánh','Điểm','Lá còn lại'],NAMES.map((n,i)=>[n,last?last.played[i]:'–',scores[i],hands[i].join(' ')||'–'])));
  }
  start();
}

function quaTai(root,ctx){
  const NAMES=['Bạn',...BOTS.slice(0,3)],CAP=6+NAMES.length,{status,acts,tbl}=parts(),picks=h('div',{class:'row',role:'group','aria-label':'Quả cân của bạn'});
  let left,scores,round,last,done,w;
  root.append(status,picks,acts,tbl);
  function start(){left=NAMES.map(()=>[1,2,3,4,5,6]);scores=NAMES.map(()=>0);round=1;last=null;done=false;w=null;draw()}
  function play(sc){
    if(w==null)return;
    const put=left.map((l,i)=>i===0?{w,s:sc}:{w:l[rnd(l.length)],s:rnd(3)});
    left=left.map((l,i)=>l.filter(x=>x!==put[i].w));
    const gain=NAMES.map(()=>0),info=[];
    for(let s=0;s<3;s++){
      const on=put.map((p,i)=>({i,w:p.w,s:p.s})).filter(p=>p.s===s),tot=on.reduce((a,p)=>a+p.w,0);
      if(!on.length){info.push(`cân ${'ABC'[s]} trống`);continue}
      if(tot>CAP){info.push(`cân ${'ABC'[s]} gãy vì nặng ${tot}`);continue}
      const mx=Math.max(...on.map(p=>p.w)),solo=on.filter(p=>p.w===mx).length===1&&on.length>=2;
      on.forEach(p=>{gain[p.i]+=p.w*(solo&&p.w===mx?2:1)});info.push(`cân ${'ABC'[s]} trụ được với ${tot}`);
    }
    gain.forEach((g,i)=>{scores[i]+=g});last={put,gain,info,round};w=null;if(gain[0])sfx.good();else sfx.bad();
    if(round>=6){done=true;if(scores[0]===Math.max(...scores))ctx.record()}else round++;
    draw();
  }
  function draw(){
    let s=last?`Vòng ${last.round}: ${last.info.join(', ')}. Bạn được ${last.gain[0]} điểm. `:'';
    s+=done?`Chung cuộc: ${winners(NAMES,scores)} thắng.`:`Vòng ${round}/6: chọn một quả cân rồi chọn cân. Mỗi cân chịu tối đa ${CAP}.`;
    status.textContent=s;
    picks.replaceChildren(...(done?[]:left[0].map(v=>h('button',{class:'pick',type:'button','aria-pressed':String(w===v),onclick:()=>{w=v;sfx.tap();draw()}},v))));
    acts.replaceChildren(...(done?[btn('Chơi lại',start,true)]:[0,1,2].map(k=>btn('Đặt lên cân '+'ABC'[k],()=>play(k),true,w==null))));
    tbl.replaceChildren(table(['Người chơi','Vừa đặt','Điểm vòng','Tổng','Quả còn lại'],NAMES.map((n,i)=>[n,last?`${last.put[i].w} → ${'ABC'[last.put[i].s]}`:'–',last?last.gain[i]:'–',scores[i],left[i].join(' ')||'–'])));
  }
  start();
}

function nang13(root,ctx){
  const NAMES=['Bạn',...BOTS.slice(0,3)],PL=['Đỏ','Lục','Lam'],PCOL=['#ff6f61','#2fc795','#4f9dff'],ROUNDS=14,{status,acts,tbl}=parts();
  const boxes=h('div',{class:'boxes'}),picks=h('div',{class:'row',role:'group','aria-label':'Đá của bạn'}),logEl=h('ol',{class:'log'});
  let plat,rocks,chips,pen,stamp,clock,first,round,rock,log,done;
  root.append(status,boxes,picks,acts,logEl,tbl);
  function fresh(){rocks=NAMES.map(()=>[0,1,2,3,4,5,6]);chips=NAMES.map(()=>[2,2,2,1])}
  function start(){plat=PL.map(()=>({w:0,n:0}));pen=NAMES.map(()=>0);stamp=NAMES.map(()=>0);clock=0;first=0;round=1;rock=null;log=[];done=false;fresh();draw()}
  function bot(i){
    const r=rocks[i][rnd(rocks[i].length)],opts=[];
    chips[i].forEach((c,k)=>{if(!c)return;if(k<3)opts.push({chip:k,p:k});else for(let p=0;p<3;p++)opts.push({chip:3,p})});
    const safe=opts.filter(o=>plat[o.p].w+r<13),pool=safe.length?safe:opts.slice().sort((a,b)=>plat[a.p].n-plat[b.p].n).slice(0,1),o=pool[rnd(pool.length)];
    return{i,r,chip:o.chip,p:o.p};
  }
  function play(chip,p){
    if(rock==null)return;
    const ent=NAMES.map((_,i)=>i===0?{i,r:rock,chip,p}:bot(i)),seat=i=>(i-first+NAMES.length)%NAMES.length;
    ent.forEach(e=>{rocks[e.i]=rocks[e.i].filter(x=>x!==e.r);chips[e.i][e.chip]--});
    ent.sort((a,b)=>(b.chip===3)-(a.chip===3)||(a.chip===3?0:b.r-a.r)||seat(a.i)-seat(b.i));
    log=[];let lastPen=-1;
    for(const e of ent){
      const pf=plat[e.p],tag=`${NAMES[e.i]} đặt đá ${e.r} lên nền ${PL[e.p].toLowerCase()}${e.chip===3?' bằng thẻ cầu vồng':''}`;
      if(pf.w+e.r>=13){pen[e.i]+=pf.n;stamp[e.i]=++clock;lastPen=e.i;log.push(`${tag}: nền sập, +${pf.n} điểm phạt`);pf.w=0;pf.n=0}
      else{pf.w+=e.r;pf.n++;log.push(`${tag}: nền nặng ${pf.w}`)}
    }
    if(lastPen>=0)first=lastPen;
    if(log.some(l=>l.startsWith('Bạn')&&l.includes('sập')))sfx.bad();else sfx.tap();
    rock=null;
    if(round>=ROUNDS){done=true;const order=NAMES.map((_,i)=>i).sort((a,b)=>pen[a]-pen[b]||stamp[a]-stamp[b]);if(order[0]===0)ctx.record();log.push(`Xếp hạng: ${order.map(i=>NAMES[i]).join(', ')}`)}
    else{if(round===7)fresh();round++}
    draw();
  }
  function draw(){
    boxes.replaceChildren(...plat.map((pf,k)=>h('div',{class:'box'},h('small',null,h('i',{style:'--pc:'+PCOL[k]}),'Nền '+PL[k].toLowerCase()),h('b',null,pf.w),h('small',null,pf.n+' viên đá'))));
    picks.replaceChildren(...(done?[]:rocks[0].map(v=>h('button',{class:'pick',type:'button','aria-pressed':String(rock===v),onclick:()=>{rock=v;sfx.tap();draw()}},v))));
    const cb=[];
    if(!done){for(let k=0;k<3;k++)cb.push(btn(`Thẻ ${PL[k].toLowerCase()} (còn ${chips[0][k]})`,()=>play(k,k),true,rock==null||!chips[0][k]));
      if(chips[0][3])for(let k=0;k<3;k++)cb.push(btn('Cầu vồng → '+PL[k].toLowerCase(),()=>play(3,k),false,rock==null))}
    else cb.push(btn('Chơi lại',start,true));
    acts.replaceChildren(...cb);
    logEl.replaceChildren(...log.map(t=>h('li',null,t)));
    status.textContent=done?`Hết 14 vòng. Bạn có ${pen[0]} điểm phạt; ai ít điểm phạt nhất thắng.`:`Vòng ${round}/${ROUNDS}: chọn một viên đá, rồi chọn thẻ để quyết định nền. Nền nào chạm 13 là sập.`;
    tbl.replaceChildren(table(['Người chơi','Điểm phạt','Đá còn lại'],NAMES.map((n,i)=>[n,pen[i],rocks[i].join(' ')||'–'])));
  }
  start();
}

function goiMau(root,ctx){
  const NAMES=['Bạn','Mochi','Bánh Bao'],CN=['Vàng','Lam','Lục','Tím'],CC=['#ffb703','#4f9dff','#2fc795','#a17bf7'],{status,acts,tbl}=parts();
  const mine=h('div',{class:'tiles'}),histEl=h('ol',{class:'log'}),ctl=h('div',{class:'row'});
  let cnt,hands,claim,turn,phase,msg,loser,timer,hist;
  root.append(status,mine,histEl,ctl,acts,tbl);
  const total=()=>cnt.reduce((a,b)=>a+b,0),nextAlive=i=>{do{i=(i+1)%3}while(!cnt[i]);return i};
  const tile=c=>h('span',{class:'chip',style:'--pc:'+CC[c],'aria-label':CN[c]},CN[c][0]);
  const higher=(n,c)=>!claim||n>claim.n||(n===claim.n&&c>claim.c);
  function start(){cnt=[5,5,5];deal(0)}
  function deal(starter){hands=cnt.map(n=>Array.from({length:n},()=>rnd(4)).sort());claim=null;hist=[];turn=cnt[starter]?starter:nextAlive(starter);phase='play';msg='';draw();kick()}
  function kick(){clearTimeout(timer);if(phase==='play'&&turn!==0)timer=setTimeout(botTurn,1000)}
  function say(n,c){claim={n,c,by:turn};hist.push(`${NAMES[turn]}: cả bàn có ít nhất ${n} quân ${CN[c].toLowerCase()}`);sfx.tap();turn=nextAlive(turn);draw();kick()}
  function liar(){
    const actual=hands.flat().filter(x=>x===claim.c).length,truth=actual>=claim.n;loser=truth?turn:claim.by;
    msg=`${NAMES[turn]} hô nói dối. Cả bàn có ${actual} quân ${CN[claim.c].toLowerCase()}, lời tuyên bố ${truth?'đúng':'sai'}: ${NAMES[loser]} mất một quân.`;
    cnt[loser]--;phase='reveal';if(loser===0)sfx.bad();else sfx.good();
    if(!cnt[0]){phase='end';msg+=' Bạn hết quân và bị loại.'}
    else if(cnt.filter(Boolean).length===1){phase='end';msg+=' Bạn là người cuối cùng còn quân.';ctx.record()}
    draw();
  }
  function botTurn(){
    const own=c=>hands[turn].filter(x=>x===c).length,unk=total()-cnt[turn],exp=c=>own(c)+unk/4;
    if(claim&&claim.n>exp(claim.c)+.8+Math.random()*.8){liar();return}
    let best=null,bm=-9;
    for(let c=0;c<4;c++){const n=claim?(c>claim.c?claim.n:claim.n+1):Math.max(1,Math.round(exp(c)-.6)),m=exp(c)-n+Math.random()*.3;if(m>bm){bm=m;best=[n,c]}}
    if(claim&&bm<-1.3){liar();return}
    say(best[0],best[1]);
  }
  function draw(){
    const myTurn=phase==='play'&&turn===0,show=phase!=='play';
    mine.replaceChildren(h('span',{class:'note'},'Quân của bạn:'),...hands[0].map(tile));
    histEl.replaceChildren(...hist.map(t=>h('li',null,t)));
    status.textContent=phase==='play'?(myTurn?(claim?'Đến lượt bạn: tuyên bố cao hơn hoặc hô nói dối.':'Bạn mở đầu: tuyên bố cả bàn có ít nhất bao nhiêu quân của một màu.'):`${NAMES[turn]} đang nghĩ…`):msg;
    const inp=h('input',{class:'num',id:'gm-so',type:'number',min:1,max:total(),value:claim?claim.n:1,'aria-label':'Số quân'});
    ctl.replaceChildren(...(myTurn?[inp,...CN.map((n,c)=>h('button',{class:'chip',type:'button',style:'--pc:'+CC[c]+';width:auto;padding:0 12px','aria-label':'Tuyên bố màu '+n.toLowerCase(),onclick:()=>{const v=Number(inp.value);if(v>=1&&v<=total()&&v%1===0&&higher(v,c))say(v,c);else status.textContent='Tuyên bố phải cao hơn: tăng số quân, hoặc giữ số và chọn màu cao hơn (vàng < lam < lục < tím).'}},n))]:[]));
    acts.replaceChildren(...(myTurn?[btn('Nói dối!',liar,true,!claim)]:phase==='reveal'?[btn('Vòng tiếp',()=>deal(loser),true)]:phase==='end'?[btn('Chơi lại',start,true)]:[]));
    tbl.replaceChildren(table(show?['Người chơi','Số quân','Quân vừa lật']:['Người chơi','Số quân'],NAMES.map((n,i)=>show?[n,cnt[i],h('span',{class:'tiles'},hands[i].map(tile))]:[n,cnt[i]])));
  }
  start();
  return()=>clearTimeout(timer);
}

function rutHayDung(root,ctx){
  const NAMES=['Bạn','Mochi','Bánh Bao'],ROUNDS=8,ANTE=2,{status,acts,tbl}=parts(),mineEl=h('div',{class:'hand'});
  let chips,round,deck,limit,hands,phase,msg;
  root.append(status,mineEl,acts,tbl);
  const sum=i=>hands[i].reduce((a,b)=>a+b,0);
  function start(){chips=[30,30,30];round=0;msg='';next()}
  function next(){
    if(round>=ROUNDS||chips[0]<ANTE||chips.filter(c=>c>=ANTE).length<2){phase='end';ctx.record(chips[0]);draw();return}
    round++;deck=shuffle([7,6,6,5,5,5,4,4,4,4,3,3,3,3,3,2,2,2,2,2,2].concat(Array(7).fill(1),Array(7).fill(-1)));limit=5+rnd(8);
    hands=NAMES.map((_,i)=>chips[i]>=ANTE?[deck.pop(),deck.pop(),deck.pop()]:null);phase='hit';draw();
  }
  function stay(){
    for(let i=1;i<3;i++){if(!hands[i])continue;let extra=0;
      while(deck.length){const s=sum(i);if(s>limit){if(extra++>=2)break}else if(s>=limit-1)break;hands[i].push(deck.pop())}}
    const inn=NAMES.map((_,i)=>i).filter(i=>hands[i]),ok=inn.filter(i=>sum(i)<=limit),pot=ANTE*inn.length;
    inn.forEach(i=>{chips[i]-=ANTE});
    let win=inn;
    if(ok.length){const bs=Math.max(...ok.map(sum)),top=ok.filter(i=>sum(i)===bs),mc=Math.max(...top.map(i=>hands[i].length));win=top.filter(i=>hands[i].length===mc)}
    const share=Math.floor(pot/win.length);win.forEach(i=>{chips[i]+=share});chips[win[0]]+=pot-share*win.length;
    msg=(ok.length?`${win.map(i=>NAMES[i]).join(', ')} gần ${limit} nhất và ăn ${pot} chip.`:'Ai cũng vượt giới hạn, chia lại tiền cược.')+` Bạn có tổng ${sum(0)}.`;
    if(win.includes(0)&&ok.length)sfx.good();else sfx.bad();
    phase='show';draw();
  }
  function draw(){
    const end=phase==='end',card=(v,down)=>h('span',{class:'pcard'+(down?' down':v<0?' red':''),'aria-label':down?'Lá úp':'Lá '+v},down?'':v);
    mineEl.replaceChildren(...(end?[]:hands[0]?hands[0].map(v=>card(v)):[]));
    status.textContent=end?`${msg} Kết thúc với ${chips[0]} chip.`:phase==='hit'?`Ván ${round}/${ROUNDS} · giới hạn ${limit} · tổng của bạn ${sum(0)}${sum(0)>limit?' (đang vượt)':''}. Rút thêm hay dừng?`:msg;
    acts.replaceChildren(...(end?[btn('Chơi lại',start,true)]:phase==='hit'?[btn('Rút thêm',()=>{hands[0].push(deck.pop());sfx.tap();draw()},true,!deck.length),btn('Dừng',stay,true)]:[btn(round>=ROUNDS?'Xem kết quả':'Ván tiếp',next,true)]));
    tbl.replaceChildren(table(['Người chơi','Bài','Tổng','Chip'],NAMES.map((n,i)=>{const hd=hands&&hands[i],open=phase!=='hit'||i===0;
      return[n,hd?h('span',{class:'hand'},hd.map((v,k)=>card(v,!open&&k>0))):'–',hd&&open?sum(i):'?',chips[i]]})));
  }
  start();
}

function haiMuoi(root,ctx){
  const NAMES=['Bạn','Mochi','Bánh Bao'],ROUNDS=5,OPS=['+','−','×','÷'],T=20,PERM=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]],{status,acts,tbl}=parts(),expr=h('div',{class:'row'});
  let round,scores,cards,order,ops,pickA,last,done;
  root.append(status,expr,acts,tbl);
  const ap=(x,o,y)=>o==='+'?x+y:o==='−'?x-y:o==='×'?x*y:x/y,md=o=>o==='×'||o==='÷';
  const calc=(a,o1,b,o2,c)=>md(o2)&&!md(o1)?ap(a,o1,ap(b,o2,c)):ap(ap(a,o1,b),o2,c);
  const fmt=v=>Number.isInteger(v)?String(v):v.toFixed(2);
  function options(cs){const all=[];for(const p of PERM)for(const o1 of OPS)for(const o2 of OPS){const v=calc(cs[p[0]],o1,cs[p[1]],o2,cs[p[2]]);all.push({d:Math.abs(v-T),v,s:`${cs[p[0]]} ${o1} ${cs[p[1]]} ${o2} ${cs[p[2]]}`})}return all.sort((a,b)=>a.d-b.d)}
  function start(){round=0;scores=[0,0,0];last=null;done=false;next()}
  function next(){if(round>=ROUNDS){done=true;if(scores[0]===Math.max(...scores))ctx.record();draw();return}
    round++;cards=NAMES.map(()=>[1+rnd(10),1+rnd(10),1+rnd(10)]);order=[0,1,2];ops=['+','+'];pickA=-1;last=null;draw()}
  const mineNow=()=>{const c=order.map(i=>cards[0][i]);return{v:calc(c[0],ops[0],c[1],ops[1],c[2]),s:`${c[0]} ${ops[0]} ${c[1]} ${ops[1]} ${c[2]}`}};
  function lock(){
    const me=mineNow(),res=[{d:Math.abs(me.v-T),v:me.v,s:me.s}];
    for(let i=1;i<3;i++){const o=options(cards[i]);res.push(Math.random()<.7?o[0]:o[1+rnd(4)])}
    const m=Math.min(...res.map(r=>r.d));res.forEach((r,i)=>{if(r.d-m<1e-9)scores[i]++});last=res;
    if(res[0].d-m<1e-9)sfx.good();else sfx.bad();draw();
  }
  function draw(){
    const me=cards&&!done?mineNow():null,kids=[];
    if(me&&!last){order.forEach((ci,k)=>{
      kids.push(h('button',{class:'pcard',style:'width:54px',type:'button','aria-pressed':String(pickA===k),'aria-label':`Lá ${cards[0][ci]}, vị trí ${k+1}`,onclick:()=>{if(pickA<0)pickA=k;else{[order[pickA],order[k]]=[order[k],order[pickA]];pickA=-1}sfx.tap();draw()}},cards[0][ci]));
      if(k<2)kids.push(h('button',{class:'pick',type:'button','aria-label':'Đổi phép tính, hiện là '+ops[k],onclick:()=>{ops[k]=OPS[(OPS.indexOf(ops[k])+1)%4];sfx.tap();draw()}},ops[k]))});
      kids.push(h('span',{class:'big'},'= '+fmt(me.v)))}
    expr.replaceChildren(...kids);
    status.textContent=done?`Chung cuộc: ${winners(NAMES,scores)} thắng.`:last?`Vòng ${round}: gần ${T} nhất là ${NAMES.filter((_,i)=>last[i].d===Math.min(...last.map(r=>r.d))).join(', ')}.`:`Vòng ${round}/${ROUNDS}: xếp ba lá và hai phép tính sao cho kết quả gần ${T} nhất. Bấm hai lá để đổi chỗ, bấm phép tính để đổi dấu.`;
    acts.replaceChildren(...(done?[btn('Chơi lại',start,true)]:last?[btn(round>=ROUNDS?'Xem kết quả':'Vòng tiếp',next,true)]:[btn('Chốt',lock,true)]));
    tbl.replaceChildren(table(['Người chơi','Phép tính','Kết quả','Điểm'],NAMES.map((n,i)=>[n,last?last[i].s:'–',last?fmt(last[i].v):'–',scores[i]])));
  }
  start();
}

GAMES.push(
 {id:'thieu-so',name:'Thiểu số',cat:'mind',players:'1 người và 6 bot',desc:'Có hai cánh cửa. Bên nào ít người hơn thì ăn điểm.',rules:'Mỗi vòng, bảy người chơi bí mật chọn cửa A hoặc cửa B rồi mở cùng lúc. Bên ít người hơn thắng: mỗi người ở đó được số điểm bằng số người ở cửa bên kia. Nếu tất cả chọn cùng một cửa thì không ai ghi điểm. Sau 7 vòng, ai nhiều điểm nhất thắng.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:thieuSo,icon:['###.ooo','#.#.o.o','#.#.o.o','#.#.o.o','#.#.o.o','#.#.o.o','###.ooo']},
 {id:'la-thap',name:'Lá thấp',cat:'mind',players:'1 người và 3 bot',desc:'Lá nhỏ nhất thắng, miễn là đừng ai đánh trùng.',rules:'Mỗi người có bảy lá từ 1 đến 7. Mỗi vòng, ai cũng bí mật đánh một lá rồi lật cùng lúc; lá đã đánh bị bỏ hẳn. Lá nhỏ nhất mà không ai khác đánh trùng sẽ thắng vòng và được số điểm bằng số trên lá. Sau 6 vòng, ai nhiều điểm nhất thắng.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:laThap,icon:['.......','.#####.','.#...#.','.#.#.#.','.#...#.','.#####.','.......']},
 {id:'qua-tai',name:'Quá tải',cat:'mind',players:'1 người và 3 bot',desc:'Lén đặt quả cân lên một trong ba cái cân. Đừng làm gãy cân nha.',rules:'Mỗi người có sáu quả cân từ 1 đến 6, mỗi vòng bí mật đặt một quả lên cân A, B hoặc C. Mỗi cân chịu tối đa 10. Cân quá tải thì gãy và không ai trên đó ghi điểm; cân trụ được thì mỗi người trên đó được số điểm bằng quả cân của mình. Nếu cân có từ hai người và chỉ một người đặt quả nặng nhất, người đó được gấp đôi. Chơi 6 vòng.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:quaTai,icon:['.......','#######','#..#..#','#..#..#','o..#..o','...#...','.#####.']},
 {id:'nang-13',name:'Nặng 13',cat:'mind',players:'1 người và 3 bot',desc:'Chất đá lên ba cái nền. Ai làm nền chạm 13 là lãnh phạt.',rules:'Mỗi người có bảy viên đá nặng từ 0 đến 6 và bảy thẻ: hai đỏ, hai lục, hai lam, một cầu vồng. Mỗi vòng, ai cũng bí mật chọn một viên đá và một thẻ; thẻ quyết định nền. Thẻ cầu vồng được đặt trước và tự chọn nền; sau đó đá được đặt từ nặng đến nhẹ. Viên nào làm nền chạm 13 trở lên thì nền sập, và người đặt nhận một điểm phạt cho mỗi viên đang nằm trên nền. Sau vòng 7, mọi người nhận bộ đá và thẻ mới. Hết 14 vòng, ai ít điểm phạt nhất thắng.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:nang13,icon:['.......','..#....','.###...','#####.#','#####.#','#######','#######']},
 {id:'goi-mau',name:'Gọi màu',cat:'mind',players:'1 người và 2 bot',desc:'Hô số quân cùng màu trên cả bàn, hoặc bắt quả tang người nói dối.',rules:'Mỗi người giữ kín 5 quân, mỗi quân một trong bốn màu. Đến lượt, bạn tuyên bố cả bàn có ít nhất bao nhiêu quân của một màu; lời sau phải cao hơn lời trước (tăng số quân, hoặc giữ số và chọn màu cao hơn theo thứ tự vàng, lam, lục, tím). Hoặc hô nói dối để lật hết quân: lời tuyên bố đúng thì người hô mất một quân, sai thì người tuyên bố mất. Hết quân là bị loại; người cuối cùng còn quân thắng.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:goiMau,icon:['##.oo.#','##.oo.#','.......','oo.##.o','oo.##.o','.......','#.oo.##']},
 {id:'rut-hay-dung',name:'Rút hay dừng',cat:'mind',players:'1 người và 2 bot',desc:'Rút thêm hay dừng? Cộng bài cho sát giới hạn mà đừng lố.',rules:'Bộ bài có 35 lá từ −1 đến 7, lá càng lớn càng hiếm. Mỗi ván, xúc xắc đặt giới hạn từ 5 đến 12 và mỗi người góp 2 chip, nhận ba lá úp. Bạn rút thêm tùy ý rồi dừng; vượt giới hạn là thua ván, trừ khi lá −1 kéo bạn trở lại. Ai có tổng sát giới hạn nhất ăn tiền cược; bằng nhau thì người nhiều lá hơn thắng. Bản này bỏ các vòng tố của trò gốc. Bắt đầu với 30 chip, chơi 8 ván.',rec:{type:'max',label:v=>`${v} chip`},mount:rutHayDung,icon:['.#####.','.#...#.','.#.#.#.','.#...#.','.#####.','...#...','..###..']},
 {id:'hai-muoi',name:'Hai mươi',cat:'mind',players:'1 người và 2 bot',desc:'Ba lá bài, hai phép tính. Ai ra sát 20 nhất thì thắng vòng.',rules:'Mỗi vòng, mỗi người nhận ba lá từ 1 đến 10. Xếp ba lá theo thứ tự tùy ý và chọn hai phép tính xen giữa; nhân chia làm trước cộng trừ. Ai có kết quả gần 20 nhất được 1 điểm, hòa thì cùng được. Chơi 5 vòng.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:haiMuoi,icon:['##..###','..#.#.#','.#..#.#','#...#.#','###.###','.......','.......']}
);
})();
