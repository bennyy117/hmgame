/* Đợt bốn: trò bàn cờ và đối kháng. Dùng h, rnd, shuffle, sfx, modeSwitch, GAMES từ index.html. */
(function(){
const btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);

function coTheBai(root,ctx){
  const W=5,H=6,CARDS=[['Chuột','đi thẳng 1 ô'],['Mã','nhảy chữ L'],['Khỉ','đi 1 ô theo mọi hướng'],['Voi','đi chéo 1 hoặc 2 ô'],['Hươu','nhảy thẳng đúng 2 ô']];
  const ORT=[[1,0],[-1,0],[0,1],[0,-1]],DIA=[[1,1],[1,-1],[-1,1],[-1,-1]],KN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],HOME=[0,5*W+2,2];
  let b,q,turn,phase,sel,order,over,winner,timer,second,msg,firstOrder;
  const status=h('p',{class:'status','aria-live':'polite'}),info=h('div',{class:'cardrow'}),board=h('div',{class:'jg'}),pick=h('div',{class:'cardrow'}),acts=h('div',{class:'actions'});
  const cells=Array.from({length:W*H},(_,i)=>h('button',{type:'button',onclick:()=>click(i)}));
  board.append(...cells);root.append(status,info,board,pick,acts);
  function targets(i,card,bd){
    const r=i/W|0,c=i%W,p=bd[i].p,res=[];
    const add=(rr,cc)=>{if(rr<0||cc<0||rr>=H||cc>=W)return false;const t=bd[rr*W+cc];if(t&&t.p===p)return false;res.push(rr*W+cc);return!t};
    if(card===0)ORT.forEach(([dr,dc])=>add(r+dr,c+dc));
    else if(card===1)KN.forEach(([dr,dc])=>add(r+dr,c+dc));
    else if(card===2)ORT.concat(DIA).forEach(([dr,dc])=>add(r+dr,c+dc));
    else if(card===3)DIA.forEach(([dr,dc])=>{if(add(r+dr,c+dc))add(r+2*dr,c+2*dc)});
    else ORT.forEach(([dr,dc])=>add(r+2*dr,c+2*dc));
    return res;
  }
  const moves=(p,card,bd)=>{const res=[];bd.forEach((x,i)=>{if(x&&x.p===p)targets(i,card,bd).forEach(t=>res.push([i,t]))});return res};
  function start(){
    clearTimeout(timer);b=Array(W*H).fill(null);
    b[5*W+2]={p:1,g:1};[1,2,3].forEach(c=>{b[4*W+c]={p:1};b[W+c]={p:2}});b[2]={p:2,g:1};
    q=[0,[],[]];over=false;sel=-1;msg='';second=rnd(2)+1;turn=3-second;q[2]=shuffle([0,1,2,3,4]).slice(0,second===2?4:5);order=[];firstOrder=true;phase='order';draw();
  }
  function lockOrder(){q[1]=order.slice(0,second===1&&firstOrder?4:5);firstOrder=false;order=[];phase='play';msg='';draw();run()}
  function run(){clearTimeout(timer);if(over||phase!=='play')return;
    if(!moves(turn,q[turn][0],b).length){msg=`${turn===1?'Bạn':'Máy'} không có nước đi với thẻ ${CARDS[q[turn][0]][0]} nên mất lượt.`;used();return}
    if(turn===2)timer=setTimeout(ai,800)}
  function used(){
    const p=turn;q[p].shift();turn=3-p;
    if(!q[p].length){if(p===2)q[2]=shuffle([0,1,2,3,4]);else{phase='order';order=[];draw();return}}
    draw();run();
  }
  function apply(from,to){
    const p=b[from].p,cap=b[to];b[to]=b[from];b[from]=null;sel=-1;msg='';
    if(cap)sfx.bad();else sfx.tap();
    if((cap&&cap.g)||(b[to].g&&to===HOME[3-p])){over=true;winner=p;if(p===1){ctx.record();sfx.good()}draw();return}
    used();
  }
  function click(i){
    if(over||phase!=='play'||turn!==1)return;
    if(b[i]&&b[i].p===1){sel=sel===i?-1:i;draw();return}
    if(sel>=0&&targets(sel,q[1][0],b).includes(i))apply(sel,i);
  }
  function ai(){
    let best=null,bs=-1e9;const theirs=q[1].length?q[1][0]:-1;
    for(const[f,t]of moves(2,q[2][0],b)){
      const bd=b.slice(),cap=bd[t];bd[t]=bd[f];bd[f]=null;let s=Math.random()*3;
      if((cap&&cap.g)||(bd[t].g&&t===HOME[1]))s+=1000;else if(cap)s+=40;
      if(bd[t].g)s+=(t/W|0)*2;
      if(theirs>=0)for(const[hf,ht]of moves(1,theirs,bd)){const x=bd[ht];if((x&&x.g)||(bd[hf].g&&ht===HOME[2])){s-=500;break}if(x)s-=25}
      if(s>bs){bs=s;best=[f,t]}
    }
    apply(best[0],best[1]);
  }
  function draw(){
    const tg=sel>=0&&phase==='play'&&turn===1&&!over?targets(sel,q[1][0],b):[];
    cells.forEach((c,i)=>{const x=b[i];
      if(x){c.dataset.p=x.p;if(x.g)c.dataset.g=1;else delete c.dataset.g}else{delete c.dataset.p;delete c.dataset.g}
      c.className=(i===HOME[1]||i===HOME[2]?'home ':'')+(i===sel?'sel ':'')+(tg.includes(i)?'to':'');
      c.setAttribute('aria-label',`Hàng ${(i/W|0)+1}, cột ${i%W+1}: `+(x?(x.g?'quân lớn':'quân nhỏ')+(x.p===1?' của bạn':' của máy'):'trống')+(i===HOME[1]?', nhà của bạn':i===HOME[2]?', nhà của máy':''))});
    const card=(k,open)=>h('span',{class:'mcard'+(open?' open':'')},CARDS[k][0]);
    info.replaceChildren(h('span',{class:'note'},'Máy đang mở:'),q[2].length?card(q[2][0],true):'–',h('span',{class:'note'},`(còn ${Math.max(0,q[2].length-1)} thẻ úp) · Thẻ của bạn:`),...(q[1].length?q[1].map((k,n)=>card(k,n===0)):['chưa xếp']));
    pick.replaceChildren(...(phase==='order'&&!over?CARDS.map((cd,k)=>h('button',{class:'mcard',type:'button',disabled:order.includes(k),onclick:()=>{order.push(k);sfx.tap();draw()}},`${cd[0]}: ${cd[1]}`)):[]));
    acts.replaceChildren(...(over?[btn('Ván mới',start,true)]:phase==='order'?[btn('Chốt thứ tự',lockOrder,true,order.length<5),btn('Xếp lại',()=>{order=[];draw()},false,!order.length)]:[btn('Ván mới',start)]));
    status.textContent=over?(winner===1?'Bạn thắng.':'Máy thắng.')+' Quân lớn đã bị bắt hoặc đã về tới nhà đối phương.':
      phase==='order'?`Xếp thứ tự năm thẻ của bạn: ${order.map(k=>CARDS[k][0]).join(' → ')||'bấm lần lượt từng thẻ'}.`+(second===1&&firstOrder?' Bạn đi sau nên lượt đầu chỉ dùng bốn thẻ đầu.':''):
      (msg?msg+' ':'')+(turn===1?`Lượt của bạn với thẻ ${CARDS[q[1][0]][0]} (${CARDS[q[1][0]][1]}): chọn một quân rồi chọn ô đến.`:'Máy đang nghĩ…');
  }
  start();
  return()=>clearTimeout(timer);
}

function loiThoat(root,ctx){
  const W=7,H=7,EXIT=3,DIRS=[[-1,0],[1,0],[0,-1],[0,1]];
  let mode=ctx.mode||'ai',blocks,pcs,out,turn,phase,queue,sel,over,winner,timer,msg;
  const status=h('p',{class:'status','aria-live':'polite'}),board=h('div',{class:'ex'});
  root.append(modeSwitch(mode,m=>{mode=m;reset()}),status,board,h('div',{class:'actions'},btn('Ván mới',()=>reset())));
  const who=p=>mode==='ai'?(p===1?'Bạn':'Máy'):(p===1?'Quân vàng':'Quân xanh');
  const at=(r,c)=>pcs.find(x=>x.r===r&&x.c===c);
  const solid=(r,c)=>r<0||c<0||r>=H||c>=W||blocks.has(r*W+c)||!!at(r,c);
  function slide(x,d){
    if(x.r===H&&d!==0)return null;
    let r=x.r,c=x.c;const[dr,dc]=DIRS[d];
    for(;;){const nr=r+dr,nc=c+dc;if(d===0&&nr<0&&c===EXIT)return'exit';if(solid(nr,nc))break;r=nr;c=nc}
    return r===x.r&&c===x.c?null:[r,c];
  }
  const moves=p=>{const res=[];pcs.forEach(x=>{if(x.p===p)for(let d=0;d<4;d++){const t=slide(x,d);if(t)res.push([x,t])}});return res};
  const reserve=p=>4-out[p]-pcs.filter(x=>x.p===p).length;
  const freeGates=()=>[0,1,2,4,5,6].filter(c=>!at(H,c));
  function reset(){
    clearTimeout(timer);blocks=new Set();
    const flip=rnd(2),put=(r,c)=>blocks.add(r*W+(flip?6-c:c));
    [[1,0],[2,4],[3,6],[4,2]].forEach(([r,c])=>put(r,c));
    while(blocks.size<6){const r=rnd(6),c=rnd(7);if(c===EXIT||(r===2&&c<3)||(r===4&&c>3))continue;put(r,c)}
    pcs=[];out=[0,0,0];queue=[1,2,1,2];turn=1;phase='enter';sel=null;over=false;msg='';draw();
  }
  function kick(){clearTimeout(timer);if(!over&&mode==='ai'&&turn===2)timer=setTimeout(ai,700)}
  function enter(c){
    pcs.push({p:turn,r:H,c});sfx.tap();
    if(phase==='enter'){queue.shift();if(queue.length)turn=queue[0];else{phase='move';turn=1}}
    else{phase='move';turn=3-turn}
    pass();draw();kick();
  }
  function pass(){if(phase==='move'&&!moves(turn).length){msg=`${who(turn)} không có nước đi nên mất lượt.`;turn=3-turn}}
  function go(x,t){
    sel=null;msg='';
    if(t==='exit'){
      pcs.splice(pcs.indexOf(x),1);out[x.p]++;sfx.good();
      if(out[x.p]>=4){over=true;winner=x.p;if(mode==='ai'&&winner===1)ctx.record();draw();return}
      if(reserve(x.p)>0&&freeGates().length){phase='refill';draw();kick();return}
    }else{x.r=t[0];x.c=t[1];sfx.tap()}
    turn=3-turn;pass();draw();kick();
  }
  function plan(p,depth){
    let best=Infinity;
    for(const[x,t]of moves(p)){
      if(t==='exit')return 1;
      if(depth>1){const or=x.r,oc=x.c;x.r=t[0];x.c=t[1];const v=1+plan(p,depth-1);x.r=or;x.c=oc;if(v<best)best=v}
    }
    return best;
  }
  function ai(){
    if(phase!=='move'){const g=freeGates();enter(g[rnd(g.length)]);return}
    let best=null,bs=-1e9;
    for(const[x,t]of moves(2)){
      let s=Math.random()*10;
      if(t==='exit')s+=1000;
      else{const or=x.r,oc=x.c;x.r=t[0];x.c=t[1];
        const mine=plan(2,2);s+=mine===1?60:mine===2?30:0;if(plan(1,1)===1)s-=45;x.r=or;x.c=oc}
      if(s>bs){bs=s;best=[x,t]}
    }
    go(best[0],best[1]);
  }
  function click(r,c){
    if(over||(mode==='ai'&&turn===2))return;
    if(phase!=='move'){if(r===H&&c!==EXIT&&!at(H,c))enter(c);return}
    const x=at(r,c);
    if(x&&x.p===turn){sel=sel===x?null:x;draw();return}
    if(sel){for(let d=0;d<4;d++){const t=slide(sel,d);if(t&&t!=='exit'&&t[0]===r&&t[1]===c){go(sel,t);return}}}
  }
  function draw(){
    const human=!over&&!(mode==='ai'&&turn===2),tg=sel&&human?[0,1,2,3].map(d=>slide(sel,d)).filter(Boolean):[];
    const isTo=(r,c)=>tg.some(t=>t!=='exit'&&t[0]===r&&t[1]===c),kids=[];
    for(let c=0;c<W;c++)kids.push(c===EXIT?h('button',{class:'exit'+(tg.includes('exit')?' to':''),type:'button','aria-label':'Cửa ra',onclick:()=>{if(sel&&tg.includes('exit'))go(sel,'exit')}},'CỬA'):h('span'));
    for(let r=0;r<=H;r++)for(let c=0;c<W;c++){
      if(r<H&&blocks.has(r*W+c)){kids.push(h('span',{class:'blk',role:'img','aria-label':'Vật cản'}));continue}
      if(r===H&&c===EXIT){kids.push(h('span'));continue}
      const x=at(r,c);
      kids.push(h('button',{type:'button',class:(r===H?'gate ':'')+(x&&x===sel?'sel ':'')+(isTo(r,c)||(human&&phase!=='move'&&r===H&&!x)?'to':''),'data-p':x?x.p:null,'aria-label':(r===H?`Lối vào cột ${c+1}`:`Hàng ${r+1}, cột ${c+1}`)+(x?', '+who(x.p).toLowerCase():''),onclick:()=>click(r,c)}));
    }
    board.replaceChildren(...kids);
    const score=`Đã ra: ${who(1)} ${out[1]}/4, ${who(2)} ${out[2]}/4.`;
    status.textContent=over?`${who(winner)} thắng: cả bốn quân đã ra khỏi bàn.`:!human?'Máy đang nghĩ… '+score:
      phase==='enter'?`${who(turn)}: chọn một lối vào ở hàng dưới cùng cho quân của mình.`:phase==='refill'?`${who(turn)}: chọn lối vào cho quân tiếp theo. ${score}`:
      (msg?msg+' ':'')+`${who(turn)}: chọn một quân rồi chọn ô nó sẽ trượt tới. ${score}`;
  }
  reset();
  return()=>clearTimeout(timer);
}

function caRoDauGia(root,ctx){
  const N=13,DIRS=[[1,0],[0,1],[1,1],[1,-1]];
  let b,pts,picker,cand,phase,over,msg,lastSet;
  const status=h('p',{class:'status','aria-live':'polite'}),board=h('div',{class:'goban'}),bidForm=h('form',{class:'guess'}),acts=h('div',{class:'actions'});
  const cells=Array.from({length:N*N},(_,i)=>h('button',{type:'button',onclick:()=>click(i)}));
  board.append(...cells);root.append(status,board,bidForm,acts);
  const inb=(x,y)=>x>=0&&x<N&&y>=0&&y<N;
  function value(i,p){
    let total=0;const x=i%N,y=i/N|0;
    for(const[dx,dy]of DIRS){let cnt=1,open=0;
      for(const s of[1,-1]){let cx=x+dx*s,cy=y+dy*s;while(inb(cx,cy)&&b[cy*N+cx]===p){cnt++;cx+=dx*s;cy+=dy*s}if(inb(cx,cy)&&!b[cy*N+cx])open++}
      if(cnt===5)total+=1e5;else if(cnt<5&&open)total+=[0,1,12,130,1500][cnt]*(open===2?3:1)}
    return total;
  }
  function fives(p){
    let n=0;
    for(let i=0;i<N*N;i++){if(b[i]!==p)continue;const x=i%N,y=i/N|0;
      for(const[dx,dy]of DIRS){if(inb(x-dx,y-dy)&&b[(y-dy)*N+x-dx]===p)continue;let k=0,cx=x,cy=y;while(inb(cx,cy)&&b[cy*N+cx]===p){k++;cx+=dx;cy+=dy}if(k===5)n++}}
    return n;
  }
  function start(){b=Array(N*N).fill(0);pts=[0,10,10];picker=1;cand=[];phase='pick';over=false;msg='';lastSet=[];draw()}
  function lineOK(c){
    const s=c.slice().sort((a,b)=>a-b),p=s.map(i=>[i%N,i/N|0]),dx=p[1][0]-p[0][0],dy=p[1][1]-p[0][1];
    return dy>=0&&Math.abs(dx)<=1&&dy<=1&&(dx||dy)&&p[2][0]-p[1][0]===dx&&p[2][1]-p[1][1]===dy;
  }
  function click(i){
    if(over||phase!=='pick'||picker!==1||b[i])return;
    const k=cand.indexOf(i);if(k>=0)cand.splice(k,1);else if(cand.length<3)cand.push(i);
    msg='';if(cand.length===3){if(lineOK(cand)){cand.sort((a,b)=>a-b);phase='bid'}else{cand=[];msg='Ba điểm phải liền nhau trên một đường thẳng.'}}
    sfx.tap();draw();
  }
  function aiPick(){
    let best=null,bs=-1e9;const any=b.some(Boolean);
    for(let i=0;i<N*N;i++)for(const[dx,dy]of DIRS){
      const x=i%N,y=i/N|0,tri=[0,1,2].map(k=>inb(x+dx*k,y+dy*k)?(y+dy*k)*N+x+dx*k:-1);
      if(tri.some(t=>t<0||b[t]))continue;
      let s=Math.random()*2;tri.forEach(t=>{s+=value(t,2)-.6*value(t,1)});
      if(!any)s-=Math.abs(x-6)+Math.abs(y-6);
      if(s>bs){bs=s;best=tri}
    }
    if(!best){over=true;msg='Hết chỗ đặt ba điểm liền nhau: hòa.';draw();return}
    cand=best.sort((a,b)=>a-b);phase='bid';draw();
  }
  function aiBids(){
    const w=cand.map(t=>value(t,2)+value(t,1)+1),sw=w.reduce((a,x)=>a+x,0),urgent=Math.max(...w)>=1500;
    const spend=urgent?pts[2]:Math.max(3,Math.round(pts[2]*(.45+Math.random()*.3)));
    return w.map(x=>1+Math.floor((spend-3)*x/sw));
  }
  function resolve(mine){
    const theirs=aiBids();let got=0;
    cand.forEach((t,k)=>{const win=mine[k]>theirs[k]?1:theirs[k]>mine[k]?2:3-picker;b[t]=win;if(win===1)got++});
    pts[1]=10+Math.floor((pts[1]-mine.reduce((a,x)=>a+x,0))/2);pts[2]=10+Math.floor((pts[2]-theirs.reduce((a,x)=>a+x,0))/2);
    lastSet=cand;cand=[];msg=`Bạn giành được ${got}/3 điểm vừa đấu giá.`;
    const f1=fives(1),f2=fives(2);
    if(f1>f2){over=true;msg+=' Bạn có năm quân thẳng hàng: thắng!';ctx.record();sfx.good()}
    else if(f2>f1){over=true;msg+=' Máy có năm quân thẳng hàng trước.';sfx.bad()}
    else{sfx.tap();picker=3-picker;phase='pick';if(picker===2){aiPick();return}}
    draw();
  }
  bidForm.addEventListener('submit',e=>{
    e.preventDefault();if(phase!=='bid'||over)return;
    const v=[0,1,2].map(k=>Number(bidForm.querySelector('#cdg-'+k).value));
    if(v.some(x=>!(x>=1)||x%1)||v.reduce((a,x)=>a+x,0)>pts[1]){msg=`Mỗi điểm phải đặt ít nhất 1, tổng không quá ${pts[1]}.`;draw();return}
    resolve(v);
  });
  function draw(){
    cells.forEach((c,i)=>{if(b[i])c.dataset.p=b[i];else delete c.dataset.p;const k=cand.indexOf(i);
      c.className=(k>=0?'cand ':'')+(lastSet.includes(i)?'last':'');c.textContent=k>=0?(phase==='bid'?k+1:'•'):'';
      c.setAttribute('aria-label',`Hàng ${(i/N|0)+1}, cột ${i%N+1}`+(b[i]?(b[i]===1?', quân của bạn':', quân của máy'):k>=0?', điểm đấu giá '+(k+1):''))});
    bidForm.hidden=phase!=='bid'||over;
    if(!bidForm.hidden&&!bidForm.querySelector('#cdg-0'))bidForm.replaceChildren(...[0,1,2].map(k=>h('label',null,h('span',{class:'note'},'Điểm '+(k+1)),h('input',{class:'num',id:'cdg-'+k,type:'number',min:1,value:1,inputmode:'numeric','aria-label':'Giá cho điểm '+(k+1)}))),h('button',{class:'btn primary',type:'submit'},'Đặt giá'));
    if(bidForm.hidden)bidForm.replaceChildren();
    acts.replaceChildren(btn('Ván mới',start,over));
    status.textContent=over?msg:(msg?msg+' ':'')+(phase==='pick'?`Bạn có ${pts[1]} điểm. Đến lượt bạn chọn ba điểm trống liền nhau trên một đường thẳng (đã chọn ${cand.length}/3).`:
      `Bạn có ${pts[1]} điểm. ${picker===1?'Bạn':'Máy'} đã chọn ba điểm 1, 2, 3: chia điểm của bạn cho từng điểm. Hòa giá thì ${picker===1?'máy':'bạn'} được.`);
  }
  start();
}

function sacDo(root,ctx){
  const SH=['#f2efe6','#b9b5ab','#77746d','#3d3b38'],INK=['#0b0e17','#0b0e17','#f2efe6','#f2efe6'],TIER=i=>Math.abs(i-3),TN=['trắng','xám nhạt','xám đậm','đen'];
  let mine,theirs,usedM,usedT,phase,lead,pending,score,round,hist,msg,timer;
  const status=h('p',{class:'status','aria-live':'polite'}),top=h('div',{class:'cups'}),bottom=h('div',{class:'cups'}),acts=h('div',{class:'actions'}),histEl=h('ol',{class:'log'});
  root.append(status,h('p',{class:'note'},'Cốc của máy:'),top,h('p',{class:'note'},'Cốc của bạn:'),bottom,acts,histEl);
  const valid=a=>a.every((v,i)=>!i||v>=a[i-1])&&a.reduce((s,v)=>s+v,0)<=30&&a.every(v=>a.filter(x=>x===v).length<=2);
  function aiLayout(){for(;;){const a=shuffle([0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9]).slice(0,7).sort((x,y)=>x-y),s=a.reduce((p,v)=>p+v,0);if(s<=30&&s>=26)return a}}
  function start(){clearTimeout(timer);mine=[0,1,2,4,6,8,9];phase='setup';msg='';draw()}
  function lock(){theirs=aiLayout();usedM=Array(7).fill(false);usedT=Array(7).fill(false);score=[0,0];round=1;lead=1;pending=null;hist=[];phase='play';draw()}
  function aiLead(){const free=[0,1,2,3,4,5,6].filter(i=>!usedT[i]);pending=free[rnd(free.length)];draw()}
  function aiAnswer(tier){
    const guess=tier===0?4.3:(Math.random()<.5?4.3-tier*1.3:4.3+tier*1.3),free=[0,1,2,3,4,5,6].filter(i=>!usedT[i]);
    const over=free.filter(i=>theirs[i]>guess);return over.length?over[0]:free[0];
  }
  function play(i){
    if(phase!=='play'||usedM[i]||(lead===2&&pending==null))return;
    const j=lead===1?aiAnswer(TIER(i)):pending;usedM[i]=true;usedT[j]=true;pending=null;
    const a=mine[i],b=theirs[j],w=a>b?1:b>a?2:0;if(w)score[w-1]++;
    hist.push(`Vòng ${round}: bạn ra cốc ${TN[TIER(i)]} (${a}), máy ra cốc ${TN[TIER(j)]} (${b}): `+(w===1?'bạn được điểm':w===2?'máy được điểm':'hòa'));
    if(w===1)sfx.good();else if(w===2)sfx.bad();else sfx.tap();
    if(w)lead=w;
    if(round>=7){phase='end';if(score[0]>score[1])ctx.record();draw();return}
    round++;draw();if(lead===2)timer=setTimeout(aiLead,700);
  }
  function draw(){
    const cup=(i,v,used,on)=>h(on?'button':'span',{class:'cup'+(used?' used':''),style:`--pc:${SH[TIER(i)]};--ink:${INK[TIER(i)]}`,type:on?'button':null,disabled:on&&used,'aria-label':`Cốc ${TN[TIER(i)]}`+(v!==''?`, số ${v}`:''),onclick:on||null},v);
    if(phase==='setup'){
      top.replaceChildren(...[0,1,2,3,4,5,6].map(i=>cup(i,'?')));
      bottom.replaceChildren(...mine.map((v,i)=>h('div',{class:'stepper'},h('button',{type:'button','aria-label':`Tăng cốc ${i+1}`,disabled:v>=9,onclick:()=>{mine[i]++;draw()}},'+'),cup(i,v),h('button',{type:'button','aria-label':`Giảm cốc ${i+1}`,disabled:v<=0,onclick:()=>{mine[i]--;draw()}},'−'))));
      const sum=mine.reduce((s,v)=>s+v,0);
      status.textContent=`Xếp bảy số vào bảy cốc: không giảm từ trái sang phải, mỗi số dùng tối đa hai lần, tổng không quá 30. Tổng hiện tại: ${sum}.`+(valid(mine)?'':' Cách xếp này chưa hợp lệ.');
      acts.replaceChildren(btn('Chốt cách xếp',lock,true,!valid(mine)));histEl.replaceChildren();return;
    }
    const end=phase==='end';
    top.replaceChildren(...theirs.map((v,i)=>cup(i,usedT[i]||end?v:i===pending?'!':'?',usedT[i])));
    bottom.replaceChildren(...mine.map((v,i)=>cup(i,v,usedM[i],end?null:()=>play(i))));
    histEl.replaceChildren(...hist.map(t=>h('li',null,t)));
    status.textContent=end?`Hết bảy vòng: bạn ${score[0]} điểm, máy ${score[1]} điểm. `+(score[0]>score[1]?'Bạn thắng.':score[0]<score[1]?'Máy thắng.':'Hòa.'):
      `Vòng ${round}/7 · bạn ${score[0]}, máy ${score[1]}. `+(lead===1?'Bạn ra trước: chọn một cốc. Máy chỉ thấy màu cốc.':pending==null?'Máy đang chọn cốc…':`Máy ra một cốc ${TN[TIER(pending)]} (đánh dấu !). Chọn cốc của bạn để đáp lại.`);
    acts.replaceChildren(...(end?[btn('Chơi lại',start,true)]:[]));
  }
  start();
  return()=>clearTimeout(timer);
}

GAMES.push(
 {id:'co-the-bai',name:'Cờ thẻ bài',cat:'duel',players:'1 người',desc:'Mỗi lượt chỉ được đi theo thẻ đang mở, mà đối thủ cũng thấy thẻ đó luôn.',rules:'Bàn 5 × 6. Mỗi bên có một quân lớn ở giữa hàng cuối và ba quân nhỏ phía trước. Mỗi bên có năm thẻ nước đi: Chuột đi thẳng 1 ô, Mã nhảy chữ L, Khỉ đi 1 ô mọi hướng, Voi đi chéo 1 hoặc 2 ô, Hươu nhảy thẳng đúng 2 ô. Hai bên bí mật xếp thứ tự thẻ và lật thẻ đầu. Đến lượt, bạn đi một quân bất kỳ theo thẻ đang mở của mình, rồi thẻ kế tiếp lật lên; hết năm thẻ thì xếp lại. Đi vào ô có quân đối phương là bắt quân. Thắng khi bắt được quân lớn của đối phương hoặc đưa quân lớn của mình vào ô xuất phát của quân lớn đối phương.',rec:{type:'count',label:v=>`thắng máy ${v} ván`},mount:coTheBai,icon:['..o.o..','.ooooo.','.......','.......','.#####.','..#.#..','...#...']},
 {id:'loi-thoat',name:'Lối thoát',cat:'duel',players:'1–2 người',pvp:true,desc:'Quân cứ trượt tới khi đụng vật cản. Đưa đủ bốn quân ra cửa trước đối thủ.',rules:'Mỗi bên có bốn quân nhưng chỉ tối đa hai quân trên bàn. Quân bắt đầu ở các lối vào hàng dưới cùng và từ đó chỉ được đi lên. Mỗi lượt, một quân của bạn trượt theo đường thẳng và chỉ dừng khi đụng mép bàn, vật cản hoặc quân khác. Quân nào trượt lên theo cột giữa mà không bị chặn sẽ ra khỏi bàn qua cửa; ngay sau đó quân kế tiếp của bạn vào một lối vào còn trống. Ai đưa đủ bốn quân ra trước thì thắng.',rec:{type:'count',label:v=>`thắng máy ${v} ván`},mount:loiThoat,icon:['...#...','...o...','.#.o...','...o.#.','...o...','.#.....','o.o.o.o']},
 {id:'ca-ro-dau-gia',name:'Ca-rô đấu giá',cat:'duel',players:'1 người',desc:'Quân cờ nào cũng phải mua. Trả giá cao hơn mới được đặt.',rules:'Mỗi lượt, một bên chọn ba điểm trống liền nhau trên một đường thẳng. Cả hai bí mật chia điểm của mình cho ba điểm đó, mỗi điểm ít nhất 1. Điểm nào ai trả cao hơn thì đặt quân của người đó; hòa giá thì thuộc về bên không chọn. Điểm đã trả đều mất. Mỗi lượt cả hai nhận 10 điểm, cộng một nửa số điểm chưa tiêu của lượt trước. Hai bên luân phiên chọn. Ai có trước đúng năm quân thẳng hàng thì thắng; sáu quân trở lên không tính.',rec:{type:'count',label:v=>`thắng máy ${v} ván`},mount:caRoDauGia,icon:['#......','.#...o.','..#....','...#...','.o..#..','.......','..ooo..']},
 {id:'sac-do',name:'Sắc độ',cat:'mind',players:'1 người',desc:'Giấu bảy con số trong bảy chiếc cốc. Đối thủ chỉ thấy màu cốc bạn ra thôi.',rules:'Mỗi bên có bảy cốc: hai cốc ngoài cùng đậm nhất, nhạt dần vào giữa, cốc giữa màu trắng. Bạn bí mật đặt bảy số từ 0 đến 9 vào cốc, không giảm từ trái sang phải, mỗi số dùng tối đa hai lần và tổng không quá 30. Mỗi vòng, bên đi trước ra một cốc, bên kia chỉ thấy màu rồi đáp lại bằng một cốc; lật cả hai, số lớn hơn được 1 điểm. Mỗi cốc chỉ dùng một lần, người thắng vòng trước đi trước. Sau bảy vòng, ai nhiều điểm hơn thắng.',rec:{type:'count',label:v=>`thắng máy ${v} ván`},mount:sacDo,icon:['#.....#','#o...o#','#o.#.o#','#o.#.o#','#o.#.o#','#######','.......']}
);
})();
