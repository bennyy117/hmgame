/* Đợt ba: trò bàn cờ và đối kháng. Dùng h, rnd, sfx, modeSwitch, GAMES từ index.html. */
(function(){
const btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);

function xayTuong(root,ctx){
  const N=7,S=46,P=8,W=N*S+2*P,DX=[0,1,0,-1],DY=[-1,0,1,0],COL=['','#ffb703','#4f9dff'],SIDE=['trên','phải','dưới','trái'];
  let mode=ctx.mode||'ai',pcs,hw,vw,turn,phase,queue,sel,dest,origin,result,timer;
  const status=h('p',{class:'status','aria-live':'polite'}),board=h('div'),acts=h('div',{class:'actions'});
  root.append(modeSwitch(mode,m=>{mode=m;reset()}),status,board,acts);
  const who=p=>mode==='ai'?(p===1?'Bạn':'Máy'):(p===1?'Quân vàng':'Quân xanh');
  const at=(x,y)=>pcs.find(p=>p.x===x&&p.y===y);
  const slot=(x,y,d)=>{const nx=x+DX[d],ny=y+DY[d];if(nx<0||ny<0||nx>=N||ny>=N)return null;return d===0?['h',x,ny]:d===2?['h',x,y]:d===1?['v',x,y]:['v',nx,y]};
  const has=s=>(s[0]==='h'?hw:vw)[s[2]][s[1]];
  const setW=(s,v)=>{(s[0]==='h'?hw:vw)[s[2]][s[1]]=v};
  const open=(x,y,d)=>{const s=slot(x,y,d);return!!s&&!has(s)};
  const wallsAt=(x,y)=>[0,1,2,3].map(d=>({d,s:slot(x,y,d)})).filter(o=>o.s&&!has(o.s));
  function reach(p){
    const out=[[p.x,p.y]];let fr=[[p.x,p.y]];
    for(let k=0;k<2;k++){const nf=[];for(const[x,y]of fr)for(let d=0;d<4;d++){if(!open(x,y,d))continue;const nx=x+DX[d],ny=y+DY[d];if(at(nx,ny)||out.some(c=>c[0]===nx&&c[1]===ny))continue;out.push([nx,ny]);nf.push([nx,ny])}fr=nf}
    return out.filter(c=>wallsAt(c[0],c[1]).length);
  }
  const canMove=pl=>pcs.some(q=>q.p===pl&&reach(q).length);
  function tally(force){
    const seen=Array(N*N).fill(false),sc=[0,0,0];let mixed=false;
    for(let i=0;i<N*N;i++){
      if(seen[i])continue;let n=0;const own=new Set(),st=[i];seen[i]=true;
      while(st.length){const c=st.pop(),x=c%N,y=c/N|0;n++;const p=at(x,y);if(p)own.add(p.p);for(let d=0;d<4;d++)if(open(x,y,d)){const j=(y+DY[d])*N+x+DX[d];if(!seen[j]){seen[j]=true;st.push(j)}}}
      if(own.size>1)mixed=true;else if(own.size===1)sc[[...own][0]]+=n;
    }
    return mixed&&!force?null:sc;
  }
  function estimate(){
    const dist=[null,Array(N*N).fill(99),Array(N*N).fill(99)];
    for(const pl of[1,2]){
      let fr=pcs.filter(p=>p.p===pl).map(p=>p.y*N+p.x),dd=0;fr.forEach(i=>{dist[pl][i]=0});
      while(fr.length){dd++;const nf=[];for(const c of fr){const x=c%N,y=c/N|0;for(let d=0;d<4;d++)if(open(x,y,d)){const j=(y+DY[d])*N+x+DX[d];if(dist[pl][j]>dd){dist[pl][j]=dd;nf.push(j)}}}fr=nf}
    }
    let s=0;for(let i=0;i<N*N;i++){if(dist[2][i]<dist[1][i])s++;else if(dist[1][i]<dist[2][i])s--}
    return s;
  }
  function reset(){
    clearTimeout(timer);pcs=[{p:1,x:1,y:1},{p:1,x:5,y:5},{p:2,x:5,y:1},{p:2,x:1,y:5}];
    hw=Array.from({length:N-1},()=>Array(N).fill(false));vw=Array.from({length:N},()=>Array(N-1).fill(false));
    queue=[1,2,2,1];turn=1;phase='place';sel=null;dest=null;result=null;draw();
  }
  function finish(sc){phase='end';result=sc;sel=null;dest=null;if(mode==='ai'&&sc[1]>sc[2])ctx.record();sfx.good();draw()}
  function after(){
    if(phase==='place'){queue.shift();if(queue.length)turn=queue[0];else{phase='move';turn=1}}
    else{
      const sc=tally();if(sc){finish(sc);return}
      turn=3-turn;if(!canMove(turn)){turn=3-turn;if(!canMove(turn)){finish(tally(true));return}}
    }
    sel=null;dest=null;draw();
    if(mode==='ai'&&turn===2)timer=setTimeout(ai,600);
  }
  function clickCell(x,y){
    if(phase==='end'||(mode==='ai'&&turn===2))return;
    if(phase==='place'){if(!at(x,y)){pcs.push({p:turn,x,y});sfx.tap();after()}return}
    if(dest)return;
    const p=at(x,y);
    if(sel&&(!p||p===sel)&&reach(sel).some(c=>c[0]===x&&c[1]===y)){origin=[sel.x,sel.y];sel.x=x;sel.y=y;dest=[x,y];sfx.tap();draw('w');return}
    if(p&&p.p===turn){sel=p;draw()}
  }
  function ai(){
    if(phase==='place'){
      let best=null,bs=-99;
      for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(at(x,y))continue;const q={p:2,x,y};pcs.push(q);const s=estimate()+Math.random();pcs.pop();if(s>bs){bs=s;best=q}}
      pcs.push(best);after();return;
    }
    let best=null,bs=-99;
    for(const q of pcs.filter(q=>q.p===2)){
      const ox=q.x,oy=q.y,cells=reach(q);
      for(const[x,y]of cells){q.x=x;q.y=y;for(const o of wallsAt(x,y)){setW(o.s,true);const v=estimate()+Math.random()*.6;setW(o.s,false);if(v>bs){bs=v;best=[q,x,y,o.s]}}}
      q.x=ox;q.y=oy;
    }
    if(best){best[0].x=best[1];best[0].y=best[2];setW(best[3],true);sfx.tap()}
    after();
  }
  function draw(focus){
    const human=phase!=='end'&&!(mode==='ai'&&turn===2),rc=sel&&!dest&&human?reach(sel):[];
    const line=(t,x,y)=>t==='h'?`x1="${P+x*S+5}" y1="${P+(y+1)*S}" x2="${P+(x+1)*S-5}" y2="${P+(y+1)*S}"`:`x1="${P+(x+1)*S}" y1="${P+y*S+5}" x2="${P+(x+1)*S}" y2="${P+(y+1)*S-5}"`;
    let s=`<svg class="wg" viewBox="0 0 ${W} ${W}" role="group" aria-label="Bàn xây tường">`;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const p=at(x,y);s+=`<rect class="c${rc.some(c=>c[0]===x&&c[1]===y)?' reach':''}" data-c="${x},${y}" x="${P+x*S}" y="${P+y*S}" width="${S}" height="${S}" tabindex="0" role="button" aria-label="Hàng ${y+1}, cột ${x+1}${p?', '+who(p.p).toLowerCase():''}"/>`}
    hw.forEach((row,y)=>row.forEach((v,x)=>{if(v)s+=`<line class="wall" ${line('h',x,y)}/>`}));
    vw.forEach((row,y)=>row.forEach((v,x)=>{if(v)s+=`<line class="wall" ${line('v',x,y)}/>`}));
    for(const p of pcs)s+=`<circle cx="${P+p.x*S+S/2}" cy="${P+p.y*S+S/2}" r="${S*.3}" fill="${COL[p.p]}"${p===sel?' stroke="#1e2a4a" stroke-width="3"':''}/>`;
    if(dest&&human)for(const o of wallsAt(dest[0],dest[1]))s+=`<line class="wopt" data-w="${o.s.join(',')}" tabindex="0" role="button" aria-label="Dựng tường phía ${SIDE[o.d]}" ${line(o.s[0],o.s[1],o.s[2])}/>`;
    board.innerHTML=s+'</svg>';
    if(focus==='w'){const el=board.querySelector('.wopt');if(el&&document.activeElement&&document.activeElement.tagName!=='BODY')el.focus()}
    status.textContent=phase==='end'?`Hết ván: ${who(1)} giữ ${result[1]} ô, ${who(2)} giữ ${result[2]} ô. `+(result[1]===result[2]?'Hòa.':who(result[1]>result[2]?1:2)+' thắng.'):
      !human?'Máy đang nghĩ…':phase==='place'?`${who(turn)}: đặt thêm một quân vào ô trống.`:
      dest?'Chọn một vạch đỏ quanh quân vừa đi để dựng tường.':sel?'Chọn ô đến trong vòng hai bước, hoặc bấm lại chính ô đó để đứng yên.':`${who(turn)}: chọn một quân của mình.`;
    acts.replaceChildren(btn('Chọn lại',()=>{sel.x=origin[0];sel.y=origin[1];dest=null;draw()},false,!dest||!human),btn('Ván mới',()=>reset()));
  }
  board.addEventListener('click',e=>{
    const d=e.target.dataset;if(!d)return;
    if(d.w){if(!dest)return;const a=d.w.split(',');setW([a[0],+a[1],+a[2]],true);sfx.tap();after()}
    else if(d.c){const a=d.c.split(',');clickCell(+a[0],+a[1])}
  });
  board.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset&&(e.target.dataset.c||e.target.dataset.w)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
  reset();
  return()=>clearTimeout(timer);
}

function hoVaDe(root,ctx){
  const NB=Array.from({length:25},(_,i)=>{
    const x=i%5,y=i/5|0,dirs=[[1,0],[-1,0],[0,1],[0,-1]].concat((x+y)%2?[]:[[1,1],[1,-1],[-1,1],[-1,-1]]),res=[];
    for(const[dx,dy]of dirs){const ax=x+dx,ay=y+dy;if(ax<0||ay<0||ax>4||ay>4)continue;const jx=x+2*dx,jy=y+2*dy;res.push({to:ay*5+ax,jump:jx<0||jy<0||jx>4||jy>4?-1:jy*5+jx})}
    return res;
  });
  let side=ctx.mode==='pvp'?0:1,b,inHand,dead,turn,sel,over,winner,timer;
  const status=h('p',{class:'status','aria-live':'polite'}),board=h('div',{class:'morris'});
  board.innerHTML='<svg viewBox="-0.5 -0.5 5 5" aria-hidden="true" fill="none" stroke="#cdb7dc" stroke-width=".05"><path d="M0 0H4M0 1H4M0 2H4M0 3H4M0 4H4M0 0V4M1 0V4M2 0V4M3 0V4M4 0V4M0 0L4 4M4 0L0 4M2 0L4 2L2 4L0 2Z"/></svg>';
  const pts=Array.from({length:25},(_,i)=>h('button',{type:'button',style:`left:${10+(i%5)*20}%;top:${10+(i/5|0)*20}%`,onclick:()=>click(i)}));
  board.append(...pts);
  const seg=h('div',{class:'seg',role:'group','aria-label':'Chế độ chơi'});
  root.append(seg,status,board,h('div',{class:'actions'},btn('Ván mới',()=>reset())));
  const isAI=()=>side!==0&&turn!==side;
  const who=p=>side===0?(p===1?'Bên dê':'Bên hổ'):(p===side?'Bạn':'Máy');
  function tigerMoves(bd){const res=[];bd.forEach((v,i)=>{if(v!==2)return;for(const s of NB[i]){if(!bd[s.to])res.push([i,s.to,-1]);else if(bd[s.to]===1&&s.jump>=0&&!bd[s.jump])res.push([i,s.jump,s.to])}});return res}
  function goatMoves(){const res=[];if(inHand>0)b.forEach((v,i)=>{if(!v)res.push([-1,i])});else b.forEach((v,i)=>{if(v===1)for(const s of NB[i])if(!b[s.to])res.push([i,s.to])});return res}
  function reset(){clearTimeout(timer);b=Array(25).fill(0);[0,4,20,24].forEach(i=>{b[i]=2});inHand=20;dead=0;turn=1;sel=-1;over=false;draw();kick()}
  function kick(){clearTimeout(timer);if(!over&&isAI())timer=setTimeout(ai,650)}
  function end(w){over=true;winner=w;if(side!==0&&w===side)ctx.record();sfx.good()}
  function apply(m){
    if(turn===1){if(m[0]<0)inHand--;else b[m[0]]=0;b[m[1]]=1;sfx.tap()}
    else{b[m[0]]=0;b[m[1]]=2;if(m[2]>=0){b[m[2]]=0;dead++;sfx.bad()}else sfx.tap()}
    sel=-1;turn=3-turn;
    if(dead>=5)end(2);else if(turn===2&&!tigerMoves(b).length)end(1);else if(turn===1&&!goatMoves().length)end(2);
    draw();kick();
  }
  function click(i){
    if(over||isAI())return;
    const ms=turn===1?goatMoves():tigerMoves(b);
    if(turn===1&&inHand>0){const m=ms.find(m=>m[1]===i);if(m)apply(m);return}
    if(b[i]===turn){sel=sel===i?-1:i;draw();return}
    const m=ms.find(m=>m[0]===sel&&m[1]===i);if(m)apply(m);
  }
  function ai(){
    let best=null,bs=-1e9;
    if(turn===2){
      for(const m of tigerMoves(b)){const bd=b.slice();bd[m[0]]=0;bd[m[1]]=2;if(m[2]>=0)bd[m[2]]=0;
        const s=(m[2]>=0?50:0)+tigerMoves(bd).filter(x=>x[2]>=0).length*4+Math.random();if(s>bs){bs=s;best=m}}
    }else{
      for(const m of goatMoves()){const bd=b.slice();if(m[0]>=0)bd[m[0]]=0;bd[m[1]]=1;const tm=tigerMoves(bd);
        const s=-tm.filter(x=>x[2]>=0).length*20-tm.length*.4+Math.random();if(s>bs){bs=s;best=m}}
    }
    if(best)apply(best);
  }
  function draw(){
    seg.replaceChildren(...[[1,'Bạn cầm dê'],[2,'Bạn cầm hổ'],[0,'2 người']].map(([v,t])=>h('button',{type:'button','aria-pressed':String(side===v),onclick:()=>{side=v;reset()}},t)));
    const human=!over&&!isAI(),ms=human?(turn===1?goatMoves():tigerMoves(b)):[];
    pts.forEach((p,i)=>{
      if(b[i])p.dataset.p=b[i];else delete p.dataset.p;
      p.className=(i===sel?'sel ':'')+(human&&sel>=0&&ms.some(m=>m[0]===sel&&m[1]===i)?'to':'');
      p.setAttribute('aria-label',`Hàng ${(i/5|0)+1}, cột ${i%5+1}: `+(b[i]===1?'dê':b[i]===2?'hổ':'trống'));
    });
    const info=` Dê chưa đặt: ${inHand} · dê bị bắt: ${dead}/5.`;
    status.textContent=over?`${who(winner)} thắng: `+(winner===2?(dead>=5?'hổ đã bắt đủ năm con dê.':'dê hết nước đi.'):'bốn con hổ đã bị vây kín.'):
      !human?'Máy đang nghĩ…'+info:turn===1?(inHand>0?`${who(1)} (dê, màu vàng): đặt một con dê vào điểm trống.`:`${who(1)} (dê, màu vàng): chọn một con dê rồi chọn điểm trống kề bên.`)+info:`${who(2)} (hổ, màu xanh): chọn một con hổ rồi đi sang điểm kề hoặc nhảy qua một con dê.`+info;
  }
  reset();
  return()=>clearTimeout(timer);
}

function matMaDoiDau(root,ctx){
  const COLORS=['#ff6f61','#ffb703','#2fc795','#4f9dff','#a17bf7','#1e2a4a'];
  let mine,theirs,cur,myG,aiG,cands,phase,msg;
  const status=h('p',{class:'status','aria-live':'polite'}),curEl=h('div',{class:'mm-pegs'}),pal=h('div',{class:'mm-pal',role:'group','aria-label':'Chọn màu'}),acts=h('div',{class:'actions'}),lists=h('div',{class:'boxes'});
  root.append(status,curEl,pal,acts,lists);
  const peg=(c,extra)=>h(extra?'button':'span',Object.assign({class:'peg'+(c==null?' empty':''),style:c==null?null:`--pc:${COLORS[c]}`},extra?Object.assign({type:'button'},extra):{}),c==null?'':String(c+1));
  function score(g,s){let e=0;const cs=Array(6).fill(0),cg=Array(6).fill(0);g.forEach((v,i)=>{if(v===s[i])e++;else{cs[s[i]]++;cg[v]++}});let n=0;for(let i=0;i<6;i++)n+=Math.min(cs[i],cg[i]);return[e,n]}
  function start(){mine=null;cur=[];myG=[];aiG=[];msg='';phase='set';draw()}
  function lock(){
    if(phase==='set'){mine=cur;cur=[];theirs=Array.from({length:4},()=>rnd(6));cands=[];for(let i=0;i<1296;i++)cands.push([i%6,(i/6|0)%6,(i/36|0)%6,i/216|0]);phase='play';sfx.tap();draw();return}
    const fb=score(cur,theirs);myG.push({g:cur,fb});cur=[];
    const g=Math.random()<.25?[rnd(6),rnd(6),rnd(6),rnd(6)]:cands[rnd(cands.length)],fa=score(g,mine);aiG.push({g,fb:fa});
    cands=cands.filter(c=>{const f=score(g,c);return f[0]===fa[0]&&f[1]===fa[1]});
    if(fb[0]===4||fa[0]===4){
      phase='end';
      if(fb[0]===4&&fa[0]===4){msg='Cả hai cùng giải được trong một lượt: hòa.';sfx.tap()}
      else if(fb[0]===4){msg=`Bạn giải được mật mã của máy sau ${myG.length} lượt.`;ctx.record();sfx.good()}
      else{msg='Máy giải được mật mã của bạn trước.';sfx.bad()}
    }else sfx.tap();
    draw();
  }
  function draw(){
    const live=phase!=='end';
    curEl.replaceChildren(...(live?[0,1,2,3].map(i=>peg(cur[i]==null?null:cur[i],{'aria-label':cur[i]==null?`Ô ${i+1} còn trống`:`Bỏ màu ở ô ${i+1}`,onclick:()=>{if(i<cur.length){cur.splice(i,1);draw()}}})):[]));
    pal.replaceChildren(...(live?COLORS.map((_,c)=>peg(c,{'aria-label':'Màu '+(c+1),disabled:cur.length>=4,onclick:()=>{cur.push(c);sfx.tap();draw()}})):[]));
    acts.replaceChildren(live?btn(phase==='set'?'Chốt mật mã của tôi':'Đoán',lock,true,cur.length<4):btn('Chơi lại',start,true));
    const col=(title,list,secret)=>h('div',{class:'box'},h('small',null,title),secret?h('div',{class:'mm-pegs',style:'margin:6px 0'},secret.map(c=>peg(c))):null,h('ol',{class:'mm-rows',style:'margin-top:8px'},list.map(r=>h('li',null,h('span',{class:'mm-pegs'},r.g.map(c=>peg(c))),h('span',{class:'mm-fb'},h('b',null,r.fb[0]+' đúng chỗ'),' · '+r.fb[1]+' sai chỗ')))));
    lists.replaceChildren(...(phase==='set'?[]:[col('Bạn đoán mật mã của máy',myG,phase==='end'?theirs:null),col('Máy đoán mật mã của bạn',aiG,mine)]));
    status.textContent=phase==='set'?'Chọn bốn màu làm mật mã của bạn; màu được phép lặp lại.':phase==='play'?`Lượt ${myG.length+1}: đoán mật mã của máy. Máy sẽ đoán mật mã của bạn cùng lúc.`:msg;
  }
  start();
}

GAMES.push(
 {id:'xay-tuong',name:'Xây tường',cat:'duel',players:'1–2 người',pvp:true,desc:'Đi một quân, dựng một bức tường. Ai rào được nhiều đất hơn là thắng.',rules:'Bàn 7 × 7, mỗi bên có bốn quân: hai quân đặt sẵn, hai quân tự đặt. Mỗi lượt, đi một quân tối đa hai bước theo hàng hoặc cột (không xuyên tường, không vào ô có quân, được đứng yên), rồi dựng một bức tường ở một cạnh của ô vừa đến. Ván kết thúc khi tường đã tách quân hai bên vào các vùng riêng; mỗi bên được số ô của những vùng chỉ có quân mình.',rec:{type:'count',label:v=>`thắng máy ${v} ván`},mount:xayTuong,icon:['#..#...','#..#...','#..####','#......','####..#','...#..#','...#..#']},
 {id:'ho-va-de',name:'Hổ và dê',cat:'duel',players:'1–2 người',pvp:true,desc:'Bốn bé hổ đi săn, hai mươi bé dê rủ nhau vây hổ.',rules:'Bàn 5 × 5 điểm nối bằng đường kẻ. Bốn con hổ đứng ở bốn góc; bên dê đi trước, mỗi lượt đặt một con dê cho đến khi đủ hai mươi con, sau đó mới di chuyển. Mỗi lượt hổ đi sang một điểm kề theo đường kẻ, hoặc nhảy qua một con dê kề bên sang điểm trống phía sau để bắt nó. Hổ thắng khi bắt được năm con dê; dê thắng khi không con hổ nào còn nước đi.',rec:{type:'count',label:v=>`thắng máy ${v} ván`},mount:hoVaDe,icon:['#.o.o.#','.......','o.o.o.o','.......','o.o.o.o','.......','#.o.o.#']},
 {id:'mat-ma-doi-dau',name:'Mật mã đối đầu',cat:'duel',players:'1 người',desc:'Đua với máy xem ai giải được mật mã của người kia trước.',rules:'Bạn và máy mỗi bên giấu một mật mã bốn ô màu. Mỗi lượt cả hai cùng đoán mật mã của nhau và nhận gợi ý: bao nhiêu ô đúng cả màu lẫn vị trí, bao nhiêu ô đúng màu nhưng sai vị trí. Ai giải được trước thì thắng; cùng giải trong một lượt thì hòa.',rec:{type:'count',label:v=>`thắng máy ${v} ván`},mount:matMaDoiDau,icon:['###.ooo','#.#.o.o','###.ooo','.......','ooo.###','o.o.#.#','ooo.###']}
);
})();
