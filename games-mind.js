/* Trò cân não với bot và trò đối kháng đợt hai. Dùng h, rnd, shuffle, sfx, askNumber, modeSwitch, caRo, GAMES từ index.html. */
(function(){
const btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);
const table=(head,rows)=>h('table',{class:'tbl'},h('thead',null,h('tr',null,head.map(t=>h('th',{scope:'col'},t)))),h('tbody',null,rows.map((r,i)=>h('tr',{class:i===0?'me':null},r.map(c=>h('td',null,c))))));

function haiPhanBa(root,ctx){
  const NAMES=['Bạn','Mochi','Bánh Bao','Trà Sữa','Kẹo Dẻo'],ROUNDS=5;
  let round,scores,prev,last,done;
  const status=h('p',{class:'status','aria-live':'polite'}),tbl=h('div',{class:'tbl-wrap'}),acts=h('div',{class:'actions'});
  root.append(status,acts,tbl);
  const clamp=v=>Math.max(0,Math.min(100,Math.round(v)));
  function start(){round=1;scores=[0,0,0,0,0];prev=null;last=null;done=false;draw()}
  function play(v){
    if(v<0||v>100||v%1){status.textContent='Hãy nhập một số nguyên từ 0 đến 100.';return}
    const g=[v];
    for(let k=0;k<4;k++){const depth=k%3+(Math.random()<.3?1:0),base=prev==null?50*Math.pow(2/3,depth):prev*Math.pow(2/3,Math.max(0,depth-1));g.push(clamp(base+(Math.random()-.5)*10))}
    const avg=g.reduce((a,b)=>a+b,0)/5,t=avg*2/3,d=g.map(x=>Math.abs(x-t)),m=Math.min(...d),win=d.map(x=>x-m<1e-9);
    win.forEach((w,i)=>{if(w)scores[i]++});prev=t;last={g,avg,t,win,round};
    if(win[0])sfx.good();else sfx.tap();
    if(round>=ROUNDS){done=true;if(scores[0]===Math.max(...scores))ctx.record()}else round++;
    draw();
  }
  function draw(){
    let s=last?`Vòng ${last.round}: trung bình ${last.avg.toFixed(1)}, hai phần ba là ${last.t.toFixed(1)}. Gần nhất: ${NAMES.filter((_,i)=>last.win[i]).join(', ')}. `:'';
    if(done){const top=Math.max(...scores);s+='Chung cuộc: '+NAMES.filter((_,i)=>scores[i]===top).join(', ')+' thắng.'}
    else s+=`Vòng ${round}/${ROUNDS}: chọn một số từ 0 đến 100.`;
    status.textContent=s;
    acts.replaceChildren(done?btn('Chơi lại',start,true):askNumber('hpb-so','Số bạn chọn',play,{min:0,max:100,step:1}));
    tbl.replaceChildren(table(['Người chơi','Số vừa chọn','Điểm'],NAMES.map((n,i)=>[n,last?last.g[i]:'–',scores[i]])));
  }
  start();
}

function dauGia(root,ctx){
  const NAMES=['Bạn','Mochi','Bánh Bao','Trà Sữa'],ROUNDS=9,BUDGET=60;
  let round,time,tokens,phase,t0,raf,msg,botBids;
  const status=h('p',{class:'status','aria-live':'polite'}),big=h('p',{class:'big','aria-label':'Quỹ giờ của bạn'}),hold=h('button',{class:'hold',type:'button'},'Giữ để đấu giá');
  const skip=btn('Bỏ vòng này',()=>{if(phase==='ready')resolve(0)}),again=btn('Chơi lại',start,true),tbl=h('div',{class:'tbl-wrap'});
  root.append(status,big,hold,h('div',{class:'actions'},skip,again),tbl);
  function start(){round=1;time=NAMES.map(()=>BUDGET);tokens=NAMES.map(()=>0);msg='';ready()}
  function ready(){
    phase='ready';const leftR=ROUNDS-round+1;
    botBids=[1,2,3].map(k=>{const rem=time[k];if(rem<1||Math.random()<.3)return 0;return Math.min(rem,+(1+Math.random()*rem/leftR*2.2).toFixed(1))});
    draw();
  }
  function down(e){if(phase!=='ready'||time[0]<=0)return;if(e&&e.preventDefault)e.preventDefault();phase='hold';t0=performance.now();hold.classList.add('on');loop()}
  function loop(){const el=(performance.now()-t0)/1000;if(el>=time[0]){up();return}big.textContent=(time[0]-el).toFixed(1)+' giây';raf=requestAnimationFrame(loop)}
  function up(){if(phase!=='hold')return;cancelAnimationFrame(raf);hold.classList.remove('on');resolve(Math.min(time[0],(performance.now()-t0)/1000))}
  function resolve(my){
    const bids=[+my.toFixed(1),...botBids];bids.forEach((b,i)=>{time[i]=Math.max(0,+(time[i]-b).toFixed(1))});
    const m=Math.max(...bids),w=bids.map((b,i)=>b===m?i:-1).filter(i=>i>=0);
    if(m>0&&w.length===1){tokens[w[0]]++;msg=`Vòng ${round}: ${NAMES[w[0]]} thắng với ${m.toFixed(1)} giây.`+(w[0]?` Bạn đã giữ ${bids[0].toFixed(1)} giây.`:'');if(w[0]===0)sfx.good();else sfx.tap()}
    else{msg=`Vòng ${round}: không ai thắng.`;sfx.tap()}
    if(round>=ROUNDS){phase='end';const top=Math.max(...tokens);if(top>0&&tokens[0]===top)ctx.record();draw()}else{round++;ready()}
  }
  function draw(){
    const end=phase==='end',top=Math.max(...tokens);
    status.textContent=(msg?msg+' ':'')+(end?'Chung cuộc: '+(top?NAMES.filter((_,i)=>tokens[i]===top).join(', ')+' nhiều thẻ nhất.':'không ai có thẻ.'):`Vòng ${round}/${ROUNDS}.`+(time[0]<=0?' Bạn đã hết giờ, chỉ còn cách bỏ vòng.':''));
    big.textContent=time[0].toFixed(1)+' giây';
    hold.disabled=end||time[0]<=0;skip.hidden=end;again.hidden=!end;
    tbl.replaceChildren(table(end?['Người chơi','Thẻ thắng','Giờ còn lại']:['Người chơi','Thẻ thắng'],NAMES.map((n,i)=>end?[n,tokens[i],time[i].toFixed(1)+' giây']:[n,tokens[i]])));
  }
  hold.addEventListener('pointerdown',down);
  ['pointerup','pointerleave','pointercancel'].forEach(t=>hold.addEventListener(t,up));
  hold.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat)down(e)});
  hold.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter')up()});
  hold.addEventListener('contextmenu',e=>e.preventDefault());
  start();
  return()=>cancelAnimationFrame(raf);
}

function boMot(root,ctx){
  const NAMES=['Bạn','Mochi','Bánh Bao','Trà Sữa'],ROUNDS=6;
  let P,round,phase,pick,pairs,choice,msg;
  const status=h('p',{class:'status','aria-live':'polite'}),hand=h('div',{class:'hand'}),acts=h('div',{class:'actions'}),tbl=h('div',{class:'tbl-wrap'});
  root.append(status,hand,acts,tbl);
  const avail=p=>p.cards.filter(c=>c!==p.rest);
  function start(){P=NAMES.map(()=>({cards:[1,2,3,4,5,6,7,8],rest:null,pts:0,tok:0}));round=1;msg='';lay()}
  function lay(){phase='lay';pick=[];pairs=null;choice=null;draw()}
  function reveal(){pairs=P.map((p,i)=>i===0?pick.slice():shuffle(avail(p)).slice(0,2));phase='choose';sfx.tap();draw()}
  function choose(side){
    choice=P.map((p,i)=>{if(i===0)return side;const low=pairs[i][0]<pairs[i][1]?0:1;return Math.random()<.6?low:1-low});
    const played=pairs.map((pr,i)=>pr[choice[i]]),cnt={};played.forEach(v=>{cnt[v]=(cnt[v]||0)+1});
    const uniq=played.filter(v=>cnt[v]===1),lowest=uniq.length?Math.min(...uniq):null,w=lowest==null?-1:played.indexOf(lowest);
    if(w>=0){P[w].pts+=lowest;P[w].tok++;msg=`${NAMES[w]} thắng vòng ${round} với lá ${lowest}: +${lowest} điểm và 1 thẻ.`;if(w===0)sfx.good();else sfx.tap()}
    else{msg=`Vòng ${round}: lá nào cũng trùng, không ai thắng.`;sfx.tap()}
    P.forEach((p,i)=>{p.cards=p.cards.filter(c=>c!==played[i]);p.rest=pairs[i][1-choice[i]]});
    phase=round>=ROUNDS?'end':'result';
    if(phase==='end'){const tot=P.map(p=>p.pts+p.tok);if(tot[0]===Math.max(...tot))ctx.record()}
    draw();
  }
  function draw(){
    const cardCell=(i,s)=>!pairs?'–':choice&&choice[i]===s?h('b',null,pairs[i][s]):pairs[i][s];
    tbl.replaceChildren(table(['Người chơi','Trái','Phải','Điểm','Thẻ'],P.map((p,i)=>[NAMES[i],cardCell(i,0),cardCell(i,1),p.pts,p.tok])));
    hand.replaceChildren(...(phase==='lay'?P[0].cards.map(c=>h('button',{class:'pcard'+(c===P[0].rest?' rest':''),type:'button',disabled:c===P[0].rest,'aria-pressed':String(pick.includes(c)),'aria-label':'Lá '+c+(c===P[0].rest?', đang nghỉ':''),
      onclick:()=>{const k=pick.indexOf(c);if(k>=0)pick.splice(k,1);else if(pick.length<2)pick.push(c);sfx.tap();draw()}},c)):[]));
    const tot=P.map(p=>p.pts+p.tok),top=Math.max(...tot);
    status.textContent=phase==='lay'?(msg?msg+' ':'')+`Vòng ${round}/${ROUNDS}: chọn hai lá, lá chọn trước nằm bên trái.`:phase==='choose'?'Mọi người đã lật hai lá. Bạn đánh lá nào?':phase==='result'?msg+' Lá được đánh có nền sáng.':msg+` Chung cuộc (điểm cộng thẻ): ${NAMES.filter((_,i)=>tot[i]===top).join(', ')} thắng với ${top}.`;
    acts.replaceChildren(...(phase==='lay'?[btn('Úp hai lá',reveal,true,pick.length<2)]:phase==='choose'?[btn(`Đánh lá trái (${pairs[0][0]})`,()=>choose(0),true),btn(`Đánh lá phải (${pairs[0][1]})`,()=>choose(1),true)]:phase==='result'?[btn('Vòng tiếp',()=>{round++;lay()},true)]:[btn('Chơi lại',start,true)]));
  }
  start();
}

function lonNho(root,ctx){
  const ROUNDS=10;
  let deck,chips,round,dealer,hidden,bet=1,phase,msg,seen;
  const status=h('p',{class:'status','aria-live':'polite'}),cardsEl=h('div',{class:'hand'}),seg=h('div',{class:'seg',role:'group','aria-label':'Số xu đặt'}),acts=h('div',{class:'actions'}),note=h('p',{class:'note'});
  root.append(status,cardsEl,seg,acts,note);
  function start(){deck=shuffle(Array.from({length:40},(_,i)=>i%10+1));chips=20;round=0;seen=[];msg='';next()}
  function next(){
    if(round>=ROUNDS||chips<=0){phase='end';ctx.record(chips);draw();return}
    round++;dealer=deck.pop();hidden=deck.pop();seen.push(dealer);bet=Math.max(1,Math.min(bet,chips,5));phase='bet';draw();
  }
  function call(high){
    seen.push(hidden);
    if(hidden===dealer){msg=`Lá úp cũng là ${hidden}: hòa, giữ nguyên xu.`;sfx.tap()}
    else if(high?hidden>dealer:hidden<dealer){chips+=bet;msg=`Lá úp là ${hidden}: bạn đoán đúng, +${bet} xu.`;sfx.good()}
    else{chips-=bet;msg=`Lá úp là ${hidden}: đoán sai, −${bet} xu.`;sfx.bad()}
    phase='shown';draw();
  }
  function draw(){
    const end=phase==='end';
    cardsEl.replaceChildren(...(end?[]:[h('span',{class:'pcard','aria-label':'Lá của nhà cái: '+dealer},dealer),h('span',{class:'pcard'+(phase==='bet'?' down':''),'aria-label':phase==='bet'?'Lá úp':'Lá úp: '+hidden},phase==='bet'?'':hidden)]));
    seg.hidden=phase!=='bet';
    seg.replaceChildren(...[1,2,3,4,5].map(n=>h('button',{type:'button',disabled:n>chips,'aria-pressed':String(bet===n),onclick:()=>{bet=n;draw()}},n+' xu')));
    status.textContent=end?(msg?msg+' ':'')+`Kết thúc với ${chips} xu`+(chips>20?', lãi '+(chips-20)+'.':chips<20?', lỗ '+(20-chips)+'.':', hòa vốn.'):phase==='bet'?`Ván ${round}/${ROUNDS} · ${chips} xu · nhà cái lật lá ${dealer}. Lá úp lớn hơn hay nhỏ hơn?`:msg+` Bạn còn ${chips} xu.`;
    acts.replaceChildren(...(end?[btn('Chơi lại',start,true)]:phase==='bet'?[btn('Lớn hơn',()=>call(true),true),btn('Nhỏ hơn',()=>call(false),true)]:[btn(round>=ROUNDS||chips<=0?'Xem kết quả':'Ván tiếp',next,true)]));
    const cnt=Array(11).fill(0);seen.forEach(v=>{cnt[v]++});
    note.textContent=end?'':'Bộ bài có bốn lá cho mỗi số từ 1 đến 10. Đã ra: '+(cnt.map((c,v)=>c?`${v} (${c} lá)`:'').filter(Boolean).join(', ')||'chưa có')+'.';
  }
  start();
}

function coCoiXay(root,ctx){
  const XY=[[0,0],[3,0],[6,0],[1,1],[3,1],[5,1],[2,2],[3,2],[4,2],[0,3],[1,3],[2,3],[4,3],[5,3],[6,3],[2,4],[3,4],[4,4],[1,5],[3,5],[5,5],[0,6],[3,6],[6,6]];
  const MILLS=[[0,1,2],[3,4,5],[6,7,8],[9,10,11],[12,13,14],[15,16,17],[18,19,20],[21,22,23],[0,9,21],[3,10,18],[6,11,15],[1,4,7],[16,19,22],[8,12,17],[5,13,20],[2,14,23]];
  const ADJ=XY.map(()=>[]);MILLS.forEach(m=>{ADJ[m[0]].push(m[1]);ADJ[m[1]].push(m[0],m[2]);ADJ[m[2]].push(m[1])});
  let mode=ctx.mode||'ai',b,hand,turn,sel,removing,over,winner,timer;
  const status=h('p',{class:'status','aria-live':'polite'}),board=h('div',{class:'morris'});
  board.innerHTML='<svg viewBox="-0.5714 -0.5714 7.143 7.143" aria-hidden="true" fill="none" stroke="#cdb7dc" stroke-width=".07"><rect x="0" y="0" width="6" height="6"/><rect x="1" y="1" width="4" height="4"/><rect x="2" y="2" width="2" height="2"/><path d="M3 0V2M3 4V6M0 3H2M4 3H6"/></svg>';
  const pts=XY.map(([x,y],i)=>h('button',{type:'button',style:`left:${8+x*14}%;top:${8+y*14}%`,onclick:()=>click(i)}));
  board.append(...pts);
  root.append(modeSwitch(mode,m=>{mode=m;reset()}),status,board,h('div',{class:'actions'},btn('Ván mới',()=>reset())));
  const who=p=>mode==='ai'?(p===1?'Bạn':'Máy'):(p===1?'Quân vàng':'Quân xanh');
  const inMill=(i,p,bd)=>MILLS.some(m=>m.includes(i)&&m.every(k=>(bd||b)[k]===p));
  const count=p=>b.filter(v=>v===p).length;
  const stage=p=>hand[p]>0?'place':count(p)===3?'fly':'move';
  function moves(p){
    const st=stage(p),res=[];
    if(st==='place')b.forEach((v,i)=>{if(!v)res.push([-1,i])});
    else b.forEach((v,i)=>{if(v===p)(st==='fly'?b.map((_,k)=>k):ADJ[i]).forEach(k=>{if(!b[k])res.push([i,k])})});
    return res;
  }
  function removable(p){const all=[];b.forEach((v,i)=>{if(v===3-p)all.push(i)});const free=all.filter(i=>!inMill(i,3-p));return free.length?free:all}
  function reset(){clearTimeout(timer);b=Array(24).fill(0);hand=[0,9,9];turn=1;sel=-1;removing=false;over=false;draw()}
  function apply(from,to){
    if(from>=0)b[from]=0;else hand[turn]--;
    b[to]=turn;sel=-1;sfx.tap();
    if(inMill(to,turn)){removing=true;draw();if(mode==='ai'&&turn===2)timer=setTimeout(aiRemove,700)}else endTurn();
  }
  function remove(i){b[i]=0;removing=false;sfx.bad();endTurn()}
  function endTurn(){
    turn=3-turn;
    if(hand[turn]===0&&(count(turn)<3||!moves(turn).length)){over=true;winner=3-turn;if(mode==='ai'&&winner===1)ctx.record();sfx.good()}
    draw();
    if(!over&&mode==='ai'&&turn===2)timer=setTimeout(aiMove,650);
  }
  function click(i){
    if(over||(mode==='ai'&&turn===2))return;
    if(removing){if(removable(turn).includes(i))remove(i);return}
    const st=stage(turn);
    if(st==='place'){if(!b[i])apply(-1,i);return}
    if(b[i]===turn){sel=sel===i?-1:i;draw();return}
    if(sel>=0&&!b[i]&&(st==='fly'||ADJ[sel].includes(i)))apply(sel,i);
  }
  function aiMove(){
    let best=null,bs=-1e9;
    for(const[f,t]of moves(2)){
      let s=Math.random();const bd=b.slice();if(f>=0)bd[f]=0;bd[t]=2;
      if(inMill(t,2,bd))s+=100;
      const b2=b.slice();b2[t]=1;if(inMill(t,1,b2))s+=40;
      MILLS.forEach(m=>{if(m.includes(t)&&m.filter(k=>bd[k]===2).length===2&&m.filter(k=>!bd[k]).length===1)s+=8});
      if(f>=0){const b3=bd.slice();b3[f]=1;if(inMill(f,1,b3))s-=30}
      if(s>bs){bs=s;best=[f,t]}
    }
    if(best)apply(best[0],best[1]);
  }
  function aiRemove(){
    let best=-1,bs=-1;
    removable(2).forEach(i=>{let s=Math.random();MILLS.forEach(m=>{if(m.includes(i)&&m.filter(k=>b[k]===1).length===2&&m.filter(k=>!b[k]).length===1)s+=10});if(s>bs){bs=s;best=i}});
    remove(best);
  }
  function draw(){
    const human=!over&&!(mode==='ai'&&turn===2),rem=removing&&human?removable(turn):[],st=stage(turn);
    pts.forEach((p,i)=>{
      if(b[i])p.dataset.p=b[i];else delete p.dataset.p;
      p.className=(i===sel?'sel ':'')+(rem.includes(i)?'can ':'')+(human&&!removing&&sel>=0&&!b[i]&&(st==='fly'||ADJ[sel].includes(i))?'to':'');
      p.setAttribute('aria-label','Điểm '+(i+1)+(b[i]?', '+who(b[i]).toLowerCase():', trống'));
    });
    status.textContent=over?`${who(winner)} thắng: ${who(3-winner).toLowerCase()} ${count(3-winner)<3?'chỉ còn hai quân':'không còn nước đi'}.`:
      removing?(human?`${who(turn)} vừa xếp được ba quân thẳng hàng: chọn một quân viền đỏ của đối thủ để bắt.`:'Máy xếp được ba quân thẳng hàng và sắp bắt một quân của bạn…'):
      !human?'Máy đang nghĩ…':
      st==='place'?`${who(turn)}: đặt quân vào một điểm trống (còn ${hand[turn]} quân trên tay).`:
      st==='fly'?`${who(turn)}: chỉ còn ba quân nên được nhảy tới bất kỳ điểm trống nào.`:`${who(turn)}: chọn một quân rồi chọn điểm trống kề bên.`;
  }
  reset();
  return()=>clearTimeout(timer);
}

GAMES.push(
 {id:'hai-phan-ba',name:'Hai phần ba',cat:'mind',players:'1 người và 4 bot',desc:'Chọn số sát nhất với hai phần ba trung bình của cả bàn.',rules:'Mỗi vòng, năm người chơi bí mật chọn một số nguyên từ 0 đến 100. Lấy trung bình của cả năm số rồi nhân với hai phần ba; ai gần kết quả đó nhất được 1 điểm, hòa thì cùng được điểm. Sau 5 vòng, ai nhiều điểm nhất thắng.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:haiPhanBa,icon:['##.....','.#.....','#...#..','##.#...','..#.##.','.#...#.','....##.']},
 {id:'dau-gia-thoi-gian',name:'Đấu giá thời gian',cat:'mind',players:'1 người và 3 bot',desc:'Giữ nút lâu nhất là thắng vòng, nhưng quỹ giờ phải đủ xài cho cả ván.',rules:'Mỗi người có 60 giây cho cả 9 vòng. Giữ nút để đấu giá và thả ra để chốt; không ai thấy người khác giữ bao lâu. Ai giữ lâu nhất thắng vòng và nhận một thẻ. Thời gian đã giữ bị trừ dù thắng hay thua. Sau vòng 9, ai nhiều thẻ nhất thắng.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:dauGia,icon:['#######','.#####.','..###..','...#...','..#o#..','.#ooo#.','#######']},
 {id:'bo-mot',name:'Bỏ một',cat:'mind',players:'1 người và 3 bot',desc:'Lật hai lá, đánh một. Lá nhỏ nhất mà không đụng hàng thì thắng.',rules:'Mỗi người có tám lá từ 1 đến 8. Mỗi vòng, ai cũng lật hai lá cho cả bàn xem, rồi bí mật chọn đánh một trong hai. Số nào có từ hai người đánh thì bị loại; lá nhỏ nhất còn lại thắng, được số điểm bằng số trên lá và một thẻ. Lá đã đánh bị bỏ; lá còn lại phải nghỉ một vòng. Sau 6 vòng, cộng điểm và thẻ để xếp hạng.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:boMot,icon:['###.ooo','###.o.o','###.ooo','###.o.o','###.ooo','.......','.......']},
 {id:'lon-nho',name:'Lớn nhỏ',cat:'mind',players:'1 người',desc:'Lá úp lớn hơn hay nhỏ hơn lá của nhà cái? Đặt xu vào cửa bạn tin.',rules:'Nhà cái lật một lá từ 1 đến 10 rồi rút một lá úp. Bạn đặt từ 1 đến 5 xu rằng lá úp lớn hơn hoặc nhỏ hơn; đúng thì ăn số xu đã đặt, sai thì mất, bằng nhau thì hòa. Bài không xáo lại giữa các ván, nên nhớ những lá đã ra sẽ có lợi. Bắt đầu với 20 xu, chơi 10 ván.',rec:{type:'max',label:v=>`${v} xu`},mount:lonNho,icon:['..#....','.###...','#####..','.......','..ooooo','...ooo.','....o..']},
 {id:'ca-ro-mu',name:'Ca-rô mù',cat:'duel',players:'1–2 người',pvp:true,desc:'Ca-rô, nhưng quân nào trông cũng y chang nhau cho tới hết ván.',rules:'Luật như ca-rô: ai có trước năm quân liền nhau thì thắng. Điểm khác là quân của hai bên có cùng một màu, chỉ quân vừa đặt được viền sáng. Bạn phải tự nhớ quân nào của ai; màu thật chỉ hiện khi ván kết thúc.',rec:{type:'count',label:v=>`thắng máy ${v} ván`},mount:(r,c)=>caRo(r,c,true),icon:['o.....o','.o..o..','..o....','.o.o...','....o..','..o....','o......']},
 {id:'co-coi-xay',name:'Cờ cối xay',cat:'duel',players:'1–2 người',pvp:true,desc:'Xếp ba quân thẳng hàng để bắt quân của đối thủ.',rules:'Mỗi bên có 9 quân, lần lượt đặt lên các điểm trống. Đặt xong thì mỗi lượt đi một quân sang điểm kề bên. Cứ xếp được ba quân thẳng hàng trên một đường kẻ là được bắt một quân của đối thủ (ưu tiên quân không nằm trong hàng ba). Bên nào còn ba quân thì được nhảy tới điểm bất kỳ. Thua khi chỉ còn hai quân hoặc hết nước đi.',rec:{type:'count',label:v=>`thắng máy ${v} ván`},mount:coCoiXay,icon:['#..#..#','.o.o.o.','..###..','#o#.#o#','..###..','.o.o.o.','#..#..#']}
);
})();
