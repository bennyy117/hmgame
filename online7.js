/* Đợt mười một: bốn trò còn thiếu so với trang gốc. Quây đất, Xây tường II, Bài chớp, Giữ lâu. Dùng DQ_AD và dqSoloRun. */
(function(){
const AD=window.DQ_AD,btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);
const table=(head,rows,meRow)=>h('table',{class:'tbl'},h('thead',null,h('tr',null,head.map(t=>h('th',{scope:'col'},t)))),h('tbody',null,rows.map((r,i)=>h('tr',{class:i===meRow?'me':null},r.map(c=>h('td',null,c))))));
const cp=o=>JSON.parse(JSON.stringify(o)),tops=(sc,lab)=>{const b=Math.max(...sc);return sc.map((s,i)=>s===b?lab(i):'').filter(Boolean).join(', ')};
const solo=(id,bots)=>(r,c)=>window.dqSoloRun(r,c,id,bots),REC={type:'count',label:v=>`thắng ${v} ván`},PH=['#ffb703','#4f9dff','#2fc795','#ff6f61'],PN=['vàng','lam','lục','đỏ'];

/* ---------- khung chung cho hai trò dựng tường ---------- */
const DX=[0,1,0,-1],DY=[-1,0,1,0],SIDE=['trên','phải','dưới','trái'];
function wallGame(N,starts,stay,min,max){
  const wi=(x,y,d)=>d===0?(y>0?['h',(y-1)*N+x]:null):d===2?(y<N-1?['h',y*N+x]:null):d===1?(x<N-1?['v',y*N+x]:null):(x>0?['v',y*N+x-1]:null);
  const open=(st,x,y,d)=>{const s=wi(x,y,d);return!!s&&!st[s[0]][s[1]]},at=(st,x,y)=>st.pcs.findIndex(q=>q[1]===x&&q[2]===y),slots=(st,x,y)=>[0,1,2,3].filter(d=>open(st,x,y,d));
  function reach(st,k){
    const q=st.pcs[k],out=[];
    if(q[3]==='s'){for(let d=0;d<4;d++){let x=q[1],y=q[2];for(let s=0;s<2;s++){if(!open(st,x,y,d))break;x+=DX[d];y+=DY[d];if(at(st,x,y)>=0)break;out.push([x,y])}}}
    else{let fr=[[q[1],q[2]]];const seen=[q[1]+','+q[2]];if(stay)out.push([q[1],q[2]]);
      for(let s=0;s<2;s++){const nf=[];for(const[x,y]of fr)for(let d=0;d<4;d++){if(!open(st,x,y,d))continue;const nx=x+DX[d],ny=y+DY[d];if(at(st,nx,ny)>=0||seen.includes(nx+','+ny))continue;seen.push(nx+','+ny);out.push([nx,ny]);nf.push([nx,ny])}fr=nf}}
    return out.filter(c=>slots(st,c[0],c[1]).length);
  }
  function tally(st,force){
    const seen=Array(N*N).fill(false),sc=Array(st.n).fill(0);let mixed=false;
    for(let i=0;i<N*N;i++){if(seen[i])continue;let cnt=0;const own=new Set(),stack=[i];seen[i]=true;
      while(stack.length){const c=stack.pop(),x=c%N,y=c/N|0;cnt++;const k=at(st,x,y);if(k>=0)own.add(st.pcs[k][0]);for(let d=0;d<4;d++)if(open(st,x,y,d)){const j=(y+DY[d])*N+x+DX[d];if(!seen[j]){seen[j]=true;stack.push(j)}}}
      if(own.size>1)mixed=true;else if(own.size===1)sc[[...own][0]]+=cnt}
    return mixed&&!force?null:sc;
  }
  const acts=(st,pl)=>{const out=[];st.pcs.forEach((q,k)=>{if(q[0]===pl)reach(st,k).forEach(([x,y])=>slots(st,x,y).forEach(d=>out.push([k,x,y,d])))});return out};
  function apply(st,a){
    const ns=cp(st),s=wi(a[1],a[2],a[3]);ns.pcs[a[0]][1]=a[1];ns.pcs[a[0]][2]=a[2];ns[s[0]][s[1]]=1;
    const sc=tally(ns);if(sc){ns.done=true;ns.score=sc;return ns}
    let t=st.turn;for(let i=0;i<st.n;i++){t=(t+1)%st.n;if(acts(ns,t).length){ns.turn=t;return ns}}
    ns.done=true;ns.score=tally(ns,true);return ns;
  }
  function land(st){
    const dist=Array(N*N).fill(99),own=Array(N*N).fill(-1),sc=Array(st.n).fill(0);let fr=st.pcs.map(q=>[q[1],q[2],q[0]]);fr.forEach(([x,y,o])=>{dist[y*N+x]=0;own[y*N+x]=o});
    for(let s=1;fr.length;s++){const nf=[];for(const[x,y,o]of fr)for(let d=0;d<4;d++)if(open(st,x,y,d)){const j=(y+DY[d])*N+x+DX[d];if(dist[j]>s){dist[j]=s;own[j]=o;nf.push([x+DX[d],y+DY[d],o])}else if(dist[j]===s&&own[j]!==o)own[j]=-2}fr=nf}
    own.forEach(o=>{if(o>=0)sc[o]++});return sc;
  }
  return{type:'turn',min,max,
   init:n=>({n,pcs:starts(n),h:Array(N*N).fill(0),v:Array(N*N).fill(0),turn:0,done:false,score:null}),
   view(box,st,me,commit){
    const mine=!st.done&&me===st.turn;let sel=-1,dest=null;const wrap=h('div',{style:'width:100%'}),dirs=h('div',{class:'actions'});
    const paint=()=>{
      const rc=mine&&sel>=0&&!dest?reach(st,sel):[];
      wrap.replaceChildren(h('div',{class:'grid',style:`--n:${N};gap:0;width:min(100%,${N*50}px)`},Array.from({length:N*N},(_,c)=>{
        const x=c%N,y=c/N|0,k=at(st,x,y),here=!!dest&&dest[0]===x&&dest[1]===y,shown=dest?(here?sel:k===sel?-1:k):k,q=shown>=0?st.pcs[shown]:null,isR=rc.some(r=>r[0]===x&&r[1]===y),own=k>=0&&st.pcs[k][0]===me;
        const sh=[y>0&&st.h[(y-1)*N+x]?'inset 0 4px 0 0 #1e2a4a':'',x>0&&st.v[y*N+x-1]?'inset 4px 0 0 0 #1e2a4a':''].filter(Boolean).join(',');
        return h('button',{class:'cell',type:'button',style:'border-radius:0;font-size:22px'+(q?';color:'+PH[q[0]]:'')+(sh?';box-shadow:'+sh:'')+(isR||here||(!dest&&k>=0&&k===sel)?';background:color-mix(in srgb,var(--glow) 24%,var(--surface))':''),disabled:!mine||!!dest||!(isR||own),
          'aria-label':`Hàng ${y+1}, cột ${x+1}`+(q?`, quân ${q[3]==='s'?'vuông':'tròn'} màu ${PN[q[0]]}`:'')+(isR?', đi tới được':''),
          onclick:()=>{if(own&&k!==sel){sel=k;paint();return}if(isR){dest=[x,y];paint()}}},q?(q[3]==='s'?'■':'●'):'')})));
      dirs.replaceChildren(...(dest?slots(st,dest[0],dest[1]).map(d=>btn('Dựng tường phía '+SIDE[d],()=>commit(apply(st,[sel,dest[0],dest[1],d])),true)).concat([btn('Chọn lại nước đi',()=>{dest=null;paint()})]):[]));
    };
    paint();box.append(wrap,dirs);
   },
   text(st,me,lab){return st.done?'Hết ván: '+st.score.map((s,i)=>`${lab(i)} giữ ${s} ô`).join(', ')+`. Thắng: ${tops(st.score,lab)}.`:`Lượt của ${lab(st.turn)}: chọn một quân của mình, chọn ô đến đang sáng, rồi chọn phía dựng tường.`},
   info:(st,lab,me)=>h('div',{class:'tbl-wrap'},table(['Người chơi','Màu quân','Số ô'],Array.from({length:st.n},(_,i)=>[lab(i),PN[i],st.done?st.score[i]:'–']),me)),
   botPlay(st,i){
    let best=null,bv=-1e9;
    for(const a of acts(st,i)){const ns=apply(st,a),sc=ns.done?ns.score:land(ns),v=(sc[i]-Math.max(...sc.filter((_,k)=>k!==i)))*(ns.done?10:1)+Math.random();if(v>bv){bv=v;best=ns}}
    return best;
   },
   won:(st,i)=>st.score[i]===Math.max(...st.score)};
}
AD['quay-dat']=wallGame(6,n=>n===2?[[0,1,1,'c'],[0,4,4,'c'],[1,4,1,'c'],[1,1,4,'c']]:[[0,1,1,'c'],[1,4,4,'c'],[2,4,1,'c'],[3,1,4,'c']].slice(0,n),true,2,4);
AD['xay-tuong-2']=wallGame(7,n=>[[0,1,1,'s'],[0,5,5,'c'],[1,5,1,'s'],[1,1,5,'c'],[2,3,1,'s'],[2,3,5,'c']].slice(0,2*n),false,2,3);

/* ---------- Bài chớp ---------- */
const FSEEN={},FR=['','','2','3','4','5','6','7','8','9','10','J','Q','K','A'],FS=['♠','♥','♦','♣'],FCAT=['mậu thầu','một đôi','hai đôi','sám cô','sảnh','thùng','cù lũ','tứ quý','thùng phá sảnh'],fName=c=>FR[c[0]]+FS[c[1]];
function fEval(cs){
  const r=cs.map(c=>c[0]).sort((a,b)=>b-a),fl=cs.every(c=>c[1]===cs[0][1]),cnt={};r.forEach(x=>{cnt[x]=(cnt[x]||0)+1});
  const g=Object.keys(cnt).map(Number).sort((a,b)=>cnt[b]-cnt[a]||b-a),sh=g.map(x=>cnt[x]).join('');let hi=0;
  if(g.length===5){if(r[0]-r[4]===4)hi=r[0];else if(r.join()==='14,5,4,3,2')hi=5}
  return[hi&&fl?8:sh==='41'?7:sh==='32'?6:fl?5:hi?4:sh==='311'?3:sh==='221'?2:sh==='2111'?1:0].concat(hi?[hi]:g);
}
const fCmp=(a,b)=>{for(let i=0;i<6;i++){const d=(a[i]||0)-(b[i]||0);if(d)return d}return 0},fHand=(st,i)=>st.cards.filter((_,c)=>st.own[c]===i);
function fPick(st,c){
  const ns=cp(st);ns.own[c]=st.turn;
  if(ns.own.filter(o=>o>=0).length>=10){const d=fCmp(fEval(fHand(ns,0)),fEval(fHand(ns,1)));ns.done=true;ns.win=d>0?0:d<0?1:-1}else ns.turn=1-st.turn;return ns;
}
AD['bai-chop']={type:'turn',min:2,max:2,
 init:()=>({n:2,id:1+rnd(1e9),cards:shuffle(Array.from({length:52},(_,i)=>[2+i%13,i/13|0])).slice(0,16),own:Array(16).fill(-1),turn:0,done:false,win:-1}),
 view(box,st,me,commit){
  const t0=FSEEN[st.id]||(FSEEN[st.id]=Date.now()),wrap=h('div',{style:'width:100%'}),tip=h('p',{class:'note'});
  const paint=()=>{
    const left=12000-(Date.now()-t0),show=left>0&&!st.done;
    tip.textContent=st.done?'':show?'Ghi nhớ 16 lá bài. Chúng sẽ úp lại sau 12 giây.':'Bài đã úp. Đến lượt thì bấm một lá úp để lấy nó về tay.';
    wrap.replaceChildren(h('div',{class:'grid',style:'--n:4;width:min(100%,300px)'},st.cards.map((c,k)=>{const taken=st.own[k]>=0,face=show||taken||st.done;
      return h('button',{class:'cell'+(taken?' seen':''),type:'button',style:'aspect-ratio:3/4;font-size:19px'+(face&&(c[1]===1||c[1]===2)?';color:#ff6f61':''),disabled:show||taken||st.done||me!==st.turn,
        'aria-label':`Lá thứ ${k+1}, `+(face?fName(c)+(taken?', đã được lấy':''):'đang úp'),onclick:()=>commit(fPick(st,k))},face?fName(c):'?')})));
    if(show)setTimeout(()=>{if(wrap.isConnected)paint()},left+40);
  };
  paint();box.append(tip,wrap);
 },
 text(st,me,lab){return st.done?(st.win<0?'Hai tay bài ngang nhau: hòa.':`${lab(st.win)} thắng với ${FCAT[fEval(fHand(st,st.win))[0]]}.`):`Lượt của ${lab(st.turn)} lấy một lá. Mỗi người lấy 5 lá.`},
 info:(st,lab,me)=>h('div',{class:'tbl-wrap'},table(['Người chơi','Bài trên tay','Tay bài'],[0,1].map(i=>{const hd=fHand(st,i);return[lab(i),hd.map(fName).join(' ')||'chưa có',hd.length===5?FCAT[fEval(hd)[0]]:'–']}),me)),
 botPlay(st,i){
  const hd=fHand(st,i);let best=-1,bv=-1;
  st.own.forEach((o,c)=>{if(o>=0)return;const cd=st.cards[c],known=(st.id+c*7919+i*104729)%10<6,v=known?hd.filter(x=>x[0]===cd[0]).length*10+hd.filter(x=>x[1]===cd[1]).length*3+cd[0]/14+Math.random():2+Math.random();if(v>bv){bv=v;best=c}});
  return fPick(st,best);
 },
 won:(st,i)=>st.win===i};

/* ---------- Giữ lâu ---------- */
const sec=t=>(t/10).toFixed(1)+' giây',hVal=(st,i)=>st.scores[i]*1000+st.bank[i];
AD['giu-lau']={type:'sim',min:2,max:8,
 init:n=>({n,r:1,total:6,bank:Array(n).fill(450),scores:Array(n).fill(0),last:null,done:false}),
 ask(box,st,me,submit){
  const bank=st.bank[me];let t0=0,iv=0;const out=h('p',{class:'status','aria-live':'off'},`Quỹ thời gian của bạn còn ${sec(bank)} cho cả ván.`);
  const held=()=>Math.min(bank,Math.floor((Date.now()-t0)/100)),fin=()=>{clearInterval(iv);if(!t0)return;const t=held();t0=0;submit(t)};
  const b=btn('Bấm để bắt đầu giữ',()=>{if(t0){fin();return}t0=Date.now();b.textContent='Thả tay';skip.disabled=true;
    iv=setInterval(()=>{if(!box.isConnected){clearInterval(iv);return}out.textContent=`Đang giữ: ${sec(held())} / ${sec(bank)}`;if(held()>=bank)fin()},100)},true,bank<1),skip=btn('Không giữ vòng này',()=>submit(0));
  box.append(out,h('div',{class:'actions'},b,skip),h('p',{class:'note'},'Bấm một lần để bắt đầu giữ, bấm lần nữa để thả. Thời gian đã giữ bị trừ vào quỹ dù bạn có thắng vòng hay không.'));
 },
 resolve(st,mv){
  const ns=cp(st),t=mv.map((v,i)=>Number.isInteger(v)?Math.max(0,Math.min(st.bank[i],v)):0),mx=Math.max(...t),w=t.map((x,i)=>x===mx?i:-1).filter(i=>i>=0),win=mx>0&&w.length===1?w[0]:-1;
  ns.bank=st.bank.map((b,i)=>b-t[i]);if(win>=0)ns.scores[win]++;ns.r++;ns.done=st.r>=st.total;ns.last={p:t.map(sec),w:win,r:st.r};return ns;
 },
 text(st,me,lab){const l=st.last,was=l?`Vòng ${l.r}: `+(l.w>=0?`${lab(l.w)} giữ lâu nhất và thắng vòng. `:'không ai thắng vòng vì thời gian dài nhất bị trùng hoặc không ai giữ. '):'';
  return st.done?was+`Hết 6 vòng. Thắng: ${tops(st.scores.map((_,i)=>hVal(st,i)),lab)}.`:was+`Vòng ${st.r}/6: mọi người cùng giữ, ai giữ lâu nhất thì thắng vòng.`},
 info:(st,lab,me)=>h('div',{class:'tbl-wrap'},table(['Người chơi','Vừa giữ','Vòng thắng','Quỹ còn lại'],st.scores.map((s,i)=>[lab(i),st.last?st.last.p[i]:'–',s,sec(st.bank[i])]),me)),
 bot:(st,i)=>Math.floor(Math.min(st.bank[i],st.bank[i]/(st.total-st.r+1)*Math.random()*2)),
 won:(st,i)=>hVal(st,i)===Math.max(...st.scores.map((_,k)=>hVal(st,k)))};

GAMES.push(
 {id:'quay-dat',name:'Quây đất',cat:'duel',players:'1 người và 1 bot, hoặc 2–4 người qua mạng',desc:'Đi quân, dựng một bức tường, quây về cho mình nhiều ô hơn.',rules:'Bàn 6 × 6. Đến lượt, bạn chọn một quân của mình, đi 0, 1 hoặc 2 ô theo hàng ngang dọc (tường và quân khác chặn đường), rồi dựng một bức tường ở một cạnh của ô quân đó đang đứng. Ván kết thúc khi không còn vùng kín nào chứa quân của hai màu khác nhau. Mỗi vùng kín tính điểm cho màu ở trong nó, mỗi ô một điểm; ai nhiều ô nhất thì thắng. Trang gốc không ghi kích thước bàn và số quân: ở đây hai người chơi thì mỗi người hai quân, ba hoặc bốn người thì mỗi người một quân.',rec:REC,mount:solo('quay-dat',1),icon:['#######','#..#..#','#.o#..#','####..#','#...o.#','#.....#','#######']},
 {id:'xay-tuong-2',name:'Xây tường II',cat:'duel',players:'1 người và 1 bot, hoặc 2–3 người qua mạng',desc:'Xây tường phần hai: quân vuông đi thẳng, quân tròn đi lòng vòng.',rules:'Bàn 7 × 7. Mỗi người có một quân vuông và một quân tròn. Quân vuông đi thẳng một hoặc hai ô theo một hướng. Quân tròn đi một bước rồi có thể đi thêm một bước nữa theo hướng bất kỳ. Sau mỗi nước đi, bạn dựng một bức tường ở một cạnh của ô quân vừa đến. Khi tường đã tách hẳn các đối thủ, mỗi người đếm số ô trong vùng của mình; ai nhiều ô nhất thì thắng. Trang gốc không ghi kích thước bàn, số quân và vị trí xuất phát, nên các phần đó do bản này tự đặt.',rec:REC,mount:solo('xay-tuong-2',1),icon:['#######','#.#...#','#.#.o.#','#.###.#','#.....#','#..#..#','#######']},
 {id:'bai-chop',name:'Bài chớp',cat:'memory',players:'1 người đấu máy, hoặc 2 người qua mạng',desc:'Nhớ 16 lá bài trong 12 giây, rồi nhặt tay xì tố khi bài đã úp.',rules:'Mười sáu lá bài được lật ngửa trong 12 giây rồi úp lại. Hai người lần lượt bấm một lá úp; lá đó về tay người bấm và được lật ngửa. Mỗi người lấy 5 lá, 6 lá còn lại nằm trên bàn. Tay xì tố mạnh hơn thì thắng, xếp từ mạnh đến yếu: thùng phá sảnh, tứ quý, cù lũ, thùng, sảnh, sám cô, hai đôi, một đôi, mậu thầu. A-2-3-4-5 là sảnh thấp nhất. Hai tay bài ngang nhau thì hòa.',rec:REC,mount:solo('bai-chop',1),icon:['.......','.##.##.','.##.##.','.......','.##.o#.','.##.##.','.......']},
 {id:'giu-lau',name:'Giữ lâu',cat:'mind',players:'1 người và 3 bot, hoặc 2–8 người qua mạng',desc:'Ai giữ lâu nhất thì thắng vòng, nhưng 45 giây phải đủ xài cho cả ván.',rules:'Mỗi người có 45 giây cho cả ván, chơi 6 vòng. Mỗi vòng, mọi người cùng giữ và thả lúc nào tùy ý. Thời gian đã giữ bị trừ vào quỹ, kể cả khi không thắng vòng. Người giữ lâu nhất thắng vòng; nếu thời gian dài nhất bị trùng thì không ai thắng. Hết 6 vòng, ai thắng nhiều vòng nhất thì đứng đầu; bằng nhau thì ai còn nhiều thời gian hơn xếp trên. Ở bản này bạn bấm một lần để bắt đầu giữ và bấm lần nữa để thả, và không nhìn thấy người khác thả tay lúc nào.',rec:REC,mount:solo('giu-lau',3),icon:['..###..','.#...#.','#..#..#','#..##.#','#.....#','.#...#.','..###..']}
);
})();
