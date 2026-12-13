/* Thêm trò cho phòng chơi qua mạng, viết dạng hàm thuần trên trạng thái của phòng. Dùng DQ_AD từ online.js. */
(function(){
const AD=window.DQ_AD,btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);
const table=(head,rows,meRow)=>h('table',{class:'tbl'},h('thead',null,h('tr',null,head.map(t=>h('th',{scope:'col'},t)))),h('tbody',null,rows.map((r,i)=>h('tr',{class:i===meRow?'me':null},r.map(c=>h('td',null,c))))));
const cp=o=>JSON.parse(JSON.stringify(o));

/* ---------- Cờ cối xay ---------- */
const M_XY=[[0,0],[3,0],[6,0],[1,1],[3,1],[5,1],[2,2],[3,2],[4,2],[0,3],[1,3],[2,3],[4,3],[5,3],[6,3],[2,4],[3,4],[4,4],[1,5],[3,5],[5,5],[0,6],[3,6],[6,6]];
const M_MILLS=[[0,1,2],[3,4,5],[6,7,8],[9,10,11],[12,13,14],[15,16,17],[18,19,20],[21,22,23],[0,9,21],[3,10,18],[6,11,15],[1,4,7],[16,19,22],[8,12,17],[5,13,20],[2,14,23]];
const M_ADJ=M_XY.map(()=>[]);M_MILLS.forEach(m=>{M_ADJ[m[0]].push(m[1]);M_ADJ[m[1]].push(m[0],m[2]);M_ADJ[m[2]].push(m[1])});
const mCount=(b,p)=>b.filter(v=>v===p).length,mInMill=(b,i,p)=>M_MILLS.some(m=>m.includes(i)&&m.every(k=>b[k]===p));
const mStage=(st,pi)=>st.hand[pi]>0?'place':mCount(st.b,pi+1)===3?'fly':'move';
function mMoves(st,pi){const sg=mStage(st,pi),res=[];if(sg==='place')st.b.forEach((v,i)=>{if(!v)res.push([-1,i])});else st.b.forEach((v,i)=>{if(v===pi+1)(sg==='fly'?st.b.map((_,k)=>k):M_ADJ[i]).forEach(k=>{if(!st.b[k])res.push([i,k])})});return res}
function mPass(st){const nt=1-st.turn,ns=Object.assign({},st,{turn:nt,rm:false});if(ns.hand[nt]===0&&(mCount(ns.b,nt+1)<3||!mMoves(ns,nt).length))ns.winner=st.turn;return ns}
AD['co-coi-xay']={type:'turn',min:2,max:2,init:()=>({b:Array(24).fill(0),hand:[9,9],turn:0,rm:false,winner:-1}),
 view(box,st,me,commit){
  let sel=-1;const p=st.turn+1,mine=st.winner<0&&me===st.turn,board=h('div',{class:'morris'});
  board.innerHTML='<svg viewBox="-0.5714 -0.5714 7.143 7.143" aria-hidden="true" fill="none" stroke="#cdb7dc" stroke-width=".07"><rect x="0" y="0" width="6" height="6"/><rect x="1" y="1" width="4" height="4"/><rect x="2" y="2" width="2" height="2"/><path d="M3 0V2M3 4V6M0 3H2M4 3H6"/></svg>';
  const removable=()=>{const all=[];st.b.forEach((v,i)=>{if(v===3-p)all.push(i)});const free=all.filter(i=>!mInMill(st.b,i,3-p));return free.length?free:all};
  const pts=M_XY.map(([x,y],i)=>h('button',{type:'button',style:`left:${8+x*14}%;top:${8+y*14}%`,onclick:()=>click(i)}));board.append(...pts);
  function apply(f,t){const b=st.b.slice(),hand=st.hand.slice();if(f>=0)b[f]=0;else hand[st.turn]--;b[t]=p;const ns=Object.assign({},st,{b,hand});commit(mInMill(b,t,p)?Object.assign(ns,{rm:true}):mPass(ns))}
  function click(i){
    if(!mine)return;
    if(st.rm){if(removable().includes(i)){const b=st.b.slice();b[i]=0;commit(mPass(Object.assign({},st,{b})))}return}
    const sg=mStage(st,st.turn);if(sg==='place'){if(!st.b[i])apply(-1,i);return}
    if(st.b[i]===p){sel=sel===i?-1:i;paint();return}
    if(sel>=0&&!st.b[i]&&(sg==='fly'||M_ADJ[sel].includes(i)))apply(sel,i);
  }
  function paint(){const rem=mine&&st.rm?removable():[],sg=mStage(st,st.turn);
    pts.forEach((el,i)=>{if(st.b[i])el.dataset.p=st.b[i];else delete el.dataset.p;
      el.className=(i===sel?'sel ':'')+(rem.includes(i)?'can ':'')+(mine&&!st.rm&&sel>=0&&!st.b[i]&&(sg==='fly'||M_ADJ[sel].includes(i))?'to':'');
      el.setAttribute('aria-label','Điểm '+(i+1)+(st.b[i]===1?', quân vàng':st.b[i]===2?', quân xanh':', trống'))})}
  paint();box.append(board);
 },
 text(st,me,lab){if(st.winner>=0)return`${lab(st.winner)} thắng.`;const sg=mStage(st,st.turn);
  return st.rm?`${lab(st.turn)} vừa xếp được ba quân thẳng hàng và được bắt một quân viền đỏ.`:`Lượt của ${lab(st.turn)}: `+(sg==='place'?'đặt một quân vào điểm trống.':sg==='fly'?'còn ba quân nên được nhảy tới điểm trống bất kỳ.':'chọn một quân rồi chọn điểm trống kề bên.')},
 info:(st,lab)=>h('p',{class:'note'},`${lab(0)}: quân vàng, còn ${st.hand[0]} quân trên tay · ${lab(1)}: quân xanh, còn ${st.hand[1]} quân trên tay`)};

/* ---------- Xây tường ---------- */
const W_N=7,W_DX=[0,1,0,-1],W_DY=[-1,0,1,0];
const wSlot=(x,y,d)=>{const nx=x+W_DX[d],ny=y+W_DY[d];if(nx<0||ny<0||nx>=W_N||ny>=W_N)return null;return d===0?['h',x,ny]:d===2?['h',x,y]:d===1?['v',x,y]:['v',nx,y]};
const wHas=(st,s)=>!!(s[0]==='h'?st.hw:st.vw)[s[2]][s[1]],wOpen=(st,x,y,d)=>{const s=wSlot(x,y,d);return!!s&&!wHas(st,s)};
const wAt=(st,x,y)=>st.pcs.findIndex(q=>q[1]===x&&q[2]===y);
const wWalls=(st,x,y)=>[0,1,2,3].map(d=>({d,s:wSlot(x,y,d)})).filter(o=>o.s&&!wHas(st,o.s));
function wReach(st,k){
  const q=st.pcs[k],out=[[q[1],q[2]]];let fr=[[q[1],q[2]]];
  for(let n=0;n<2;n++){const nf=[];for(const[x,y]of fr)for(let d=0;d<4;d++){if(!wOpen(st,x,y,d))continue;const nx=x+W_DX[d],ny=y+W_DY[d];if(wAt(st,nx,ny)>=0||out.some(c=>c[0]===nx&&c[1]===ny))continue;out.push([nx,ny]);nf.push([nx,ny])}fr=nf}
  return out.filter(c=>wWalls(st,c[0],c[1]).length);
}
function wTally(st,force){
  const seen=Array(49).fill(false),sc=[0,0];let mixed=false;
  for(let i=0;i<49;i++){if(seen[i])continue;let n=0;const own=new Set(),stack=[i];seen[i]=true;
    while(stack.length){const c=stack.pop(),x=c%7,y=c/7|0;n++;const k=wAt(st,x,y);if(k>=0)own.add(st.pcs[k][0]);for(let d=0;d<4;d++)if(wOpen(st,x,y,d)){const j=(y+W_DY[d])*7+x+W_DX[d];if(!seen[j]){seen[j]=true;stack.push(j)}}}
    if(own.size>1)mixed=true;else if(own.size===1)sc[[...own][0]]+=n}
  return mixed&&!force?null:sc;
}
function wAfter(st){
  const fin=sc=>Object.assign(st,{winner:sc[0]===sc[1]?2:sc[0]>sc[1]?0:1,score:sc}),sc=wTally(st);if(sc)return fin(sc);
  const can=pl=>st.pcs.some((q,k)=>q[0]===pl&&wReach(st,k).length);let t=1-st.turn;
  if(!can(t)){t=st.turn;if(!can(t))return fin(wTally(st,true))}
  st.turn=t;return st;
}
AD['xay-tuong']={type:'turn',min:2,max:2,init:()=>({pcs:[[0,1,1],[0,5,5],[1,5,1],[1,1,5]],hw:Array.from({length:6},()=>Array(7).fill(0)),vw:Array.from({length:7},()=>Array(6).fill(0)),turn:0,phase:'place',queue:[0,1,1,0],winner:-1,score:null}),
 view(box,st,me,commit){
  const S=46,P=8,W=7*S+2*P,COL=['#ffb703','#4f9dff'],SIDE=['trên','phải','dưới','trái'],mine=st.winner<0&&me===st.turn,holder=h('div');
  let sel=-1,dest=null,cur=st;
  const line=(t,x,y)=>t==='h'?`x1="${P+x*S+5}" y1="${P+(y+1)*S}" x2="${P+(x+1)*S-5}" y2="${P+(y+1)*S}"`:`x1="${P+(x+1)*S}" y1="${P+y*S+5}" x2="${P+(x+1)*S}" y2="${P+(y+1)*S-5}"`;
  function paint(){
    const rc=mine&&st.phase==='move'&&sel>=0&&!dest?wReach(st,sel):[];let s=`<svg class="wg" viewBox="0 0 ${W} ${W}" role="group" aria-label="Bàn xây tường">`;
    for(let y=0;y<7;y++)for(let x=0;x<7;x++){const k=wAt(cur,x,y);s+=`<rect class="c${rc.some(c=>c[0]===x&&c[1]===y)?' reach':''}" data-c="${x},${y}" x="${P+x*S}" y="${P+y*S}" width="${S}" height="${S}" tabindex="0" role="button" aria-label="Hàng ${y+1}, cột ${x+1}${k>=0?(cur.pcs[k][0]?', quân xanh':', quân vàng'):''}"/>`}
    st.hw.forEach((row,y)=>row.forEach((v,x)=>{if(v)s+=`<line class="wall" ${line('h',x,y)}/>`}));st.vw.forEach((row,y)=>row.forEach((v,x)=>{if(v)s+=`<line class="wall" ${line('v',x,y)}/>`}));
    cur.pcs.forEach((q,k)=>{s+=`<circle cx="${P+q[1]*S+S/2}" cy="${P+q[2]*S+S/2}" r="${S*.3}" fill="${COL[q[0]]}"${k===sel?' stroke="#1e2a4a" stroke-width="3"':''}/>`});
    if(dest)for(const o of wWalls(st,dest[0],dest[1]))s+=`<line class="wopt" data-w="${o.s.join(',')}" tabindex="0" role="button" aria-label="Dựng tường phía ${SIDE[o.d]}" ${line(o.s[0],o.s[1],o.s[2])}/>`;
    holder.innerHTML=s+'</svg>';
  }
  holder.addEventListener('click',e=>{
    const d=e.target.dataset;if(!d||!mine)return;
    if(d.w&&dest){const a=d.w.split(','),ns=cp(cur);(a[0]==='h'?ns.hw:ns.vw)[+a[2]][+a[1]]=1;commit(wAfter(ns));return}
    if(!d.c||dest)return;const[x,y]=d.c.split(',').map(Number),k=wAt(st,x,y);
    if(st.phase==='place'){if(k<0){const ns=cp(st);ns.pcs.push([st.turn,x,y]);ns.queue.shift();if(ns.queue.length)ns.turn=ns.queue[0];else{ns.phase='move';ns.turn=0}commit(ns)}return}
    if(sel>=0&&(k<0||k===sel)&&wReach(st,sel).some(c=>c[0]===x&&c[1]===y)){cur=cp(st);cur.pcs[sel][1]=x;cur.pcs[sel][2]=y;dest=[x,y];paint();return}
    if(k>=0&&st.pcs[k][0]===st.turn){sel=k;paint()}
  });
  holder.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset&&(e.target.dataset.c||e.target.dataset.w)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
  paint();box.append(holder,h('div',{class:'actions'},btn('Chọn lại nước đi',()=>{cur=st;dest=null;paint()},false,!mine||st.phase!=='move')));
 },
 text(st,me,lab){return st.winner>=0?`Hết ván: ${lab(0)} giữ ${st.score[0]} ô, ${lab(1)} giữ ${st.score[1]} ô. `+(st.winner===2?'Hòa.':lab(st.winner)+' thắng.'):
  `Lượt của ${lab(st.turn)}: `+(st.phase==='place'?'đặt thêm một quân vào ô trống.':'chọn một quân, chọn ô đến trong vòng hai bước (bấm lại ô đang đứng để ở yên), rồi chọn một vạch đỏ để dựng tường.')},
 info:(st,lab)=>h('p',{class:'note'},`${lab(0)}: quân vàng · ${lab(1)}: quân xanh`)};

/* ---------- Hổ và dê ---------- */
const T_NB=Array.from({length:25},(_,i)=>{const x=i%5,y=i/5|0,dirs=[[1,0],[-1,0],[0,1],[0,-1]].concat((x+y)%2?[]:[[1,1],[1,-1],[-1,1],[-1,-1]]),res=[];
  for(const[dx,dy]of dirs){const ax=x+dx,ay=y+dy;if(ax<0||ay<0||ax>4||ay>4)continue;const jx=x+2*dx,jy=y+2*dy;res.push({to:ay*5+ax,jump:jx<0||jy<0||jx>4||jy>4?-1:jy*5+jx})}return res});
const tTiger=b=>{const res=[];b.forEach((v,i)=>{if(v===2)for(const s of T_NB[i]){if(!b[s.to])res.push([i,s.to,-1]);else if(b[s.to]===1&&s.jump>=0&&!b[s.jump])res.push([i,s.jump,s.to])}});return res};
const tGoat=st=>{const res=[];if(st.inHand>0)st.b.forEach((v,i)=>{if(!v)res.push([-1,i])});else st.b.forEach((v,i)=>{if(v===1)for(const s of T_NB[i])if(!st.b[s.to])res.push([i,s.to])});return res};
AD['ho-va-de']={type:'turn',min:2,max:2,init:()=>{const b=Array(25).fill(0);[0,4,20,24].forEach(i=>{b[i]=2});return{b,inHand:20,dead:0,turn:0,winner:-1}},
 view(box,st,me,commit){
  let sel=-1;const mine=st.winner<0&&me===st.turn,ms=st.turn===0?tGoat(st):tTiger(st.b),board=h('div',{class:'morris'});
  board.innerHTML='<svg viewBox="-0.5 -0.5 5 5" aria-hidden="true" fill="none" stroke="#cdb7dc" stroke-width=".05"><path d="M0 0H4M0 1H4M0 2H4M0 3H4M0 4H4M0 0V4M1 0V4M2 0V4M3 0V4M4 0V4M0 0L4 4M4 0L0 4M2 0L4 2L2 4L0 2Z"/></svg>';
  const pts=Array.from({length:25},(_,i)=>h('button',{type:'button',style:`left:${10+(i%5)*20}%;top:${10+(i/5|0)*20}%`,onclick:()=>click(i)}));board.append(...pts);
  function apply(m){const ns=cp(st);if(st.turn===0){if(m[0]<0)ns.inHand--;else ns.b[m[0]]=0;ns.b[m[1]]=1}else{ns.b[m[0]]=0;ns.b[m[1]]=2;if(m[2]>=0){ns.b[m[2]]=0;ns.dead++}}
    ns.turn=1-st.turn;if(ns.dead>=5)ns.winner=1;else if(ns.turn===1&&!tTiger(ns.b).length)ns.winner=0;else if(ns.turn===0&&!tGoat(ns).length)ns.winner=1;commit(ns)}
  function click(i){if(!mine)return;if(st.turn===0&&st.inHand>0){const m=ms.find(m=>m[1]===i);if(m)apply(m);return}
    if(st.b[i]===st.turn+1){sel=sel===i?-1:i;paint();return}const m=ms.find(m=>m[0]===sel&&m[1]===i);if(m)apply(m)}
  function paint(){pts.forEach((el,i)=>{if(st.b[i])el.dataset.p=st.b[i];else delete el.dataset.p;el.className=(i===sel?'sel ':'')+(mine&&sel>=0&&ms.some(m=>m[0]===sel&&m[1]===i)?'to':'');
    el.setAttribute('aria-label',`Hàng ${(i/5|0)+1}, cột ${i%5+1}: `+(st.b[i]===1?'dê':st.b[i]===2?'hổ':'trống'))})}
  paint();box.append(board);
 },
 text(st,me,lab){return st.winner>=0?`${lab(st.winner)} thắng: `+(st.winner===1?(st.dead>=5?'hổ đã bắt đủ năm con dê.':'dê hết nước đi.'):'bốn con hổ đã bị vây kín.'):
  `Lượt của ${lab(st.turn)}: `+(st.turn===0?(st.inHand>0?'đặt một con dê vào điểm trống.':'chọn một con dê rồi chọn điểm trống kề bên.'):'chọn một con hổ rồi đi sang điểm kề hoặc nhảy qua một con dê.')},
 info:(st,lab)=>h('p',{class:'note'},`${lab(0)}: bên dê (màu vàng) · ${lab(1)}: bên hổ (màu xanh) · dê chưa đặt: ${st.inHand} · dê bị bắt: ${st.dead}/5`)};

/* ---------- Gọi màu ---------- */
const G_CN=['Vàng','Lam','Lục','Tím'],G_CC=['#ffb703','#4f9dff','#2fc795','#a17bf7'];
const gTile=c=>h('span',{class:'chip',style:'--pc:'+G_CC[c],'aria-label':G_CN[c]},G_CN[c][0]),gDeal=cnt=>cnt.map(k=>Array.from({length:k},()=>rnd(4)).sort());
const gNext=(cnt,i)=>{const n=cnt.length;do{i=(i+1)%n}while(!cnt[i]);return i};
AD['goi-mau']={type:'turn',min:2,max:6,init:n=>{const cnt=Array(n).fill(5);return{cnt,hands:gDeal(cnt),claim:null,turn:0,last:null,shown:null,winner:-1}},
 view(box,st,me,commit,lab){
  if(me<0)return;
  const total=st.cnt.reduce((a,b)=>a+b,0),mine=st.winner<0&&me===st.turn,msg=h('p',{class:'note'});
  box.append(h('div',{class:'tiles'},h('span',{class:'note'},'Quân của bạn:'),...st.hands[me].map(gTile)));
  if(!mine)return;
  const inp=h('input',{class:'num',id:'gm2-so',type:'number',min:1,max:total,value:st.claim?st.claim.n:1,'aria-label':'Số quân'});
  const higher=(n,c)=>!st.claim||n>st.claim.n||(n===st.claim.n&&c>st.claim.c);
  box.append(h('div',{class:'row'},inp,...G_CN.map((nm,c)=>h('button',{class:'chip',type:'button',style:'--pc:'+G_CC[c]+';width:auto;padding:0 12px','aria-label':'Tuyên bố màu '+nm.toLowerCase(),onclick:()=>{
      const v=Number(inp.value);if(v>=1&&v<=total&&v%1===0&&higher(v,c))commit(Object.assign({},st,{claim:{n:v,c,by:me},turn:gNext(st.cnt,me)}));else msg.textContent='Tuyên bố phải cao hơn: tăng số quân, hoặc giữ số và chọn màu cao hơn (vàng < lam < lục < tím).'}},nm))),
    h('div',{class:'actions'},btn('Nói dối!',()=>{
      const actual=st.hands.flat().filter(x=>x===st.claim.c).length,truth=actual>=st.claim.n,loser=truth?me:st.claim.by,cnt=st.cnt.slice();cnt[loser]--;
      const alive=cnt.filter(Boolean).length;
      commit({cnt,hands:gDeal(cnt),claim:null,turn:cnt[loser]?loser:gNext(cnt,loser),shown:st.hands,winner:alive===1?cnt.findIndex(Boolean):-1,
        last:{who:me,n:st.claim.n,c:st.claim.c,actual,truth,loser}});
    },true,!st.claim)),msg);
 },
 text(st,me,lab){const L=st.last;return(L?`${lab(L.who)} hô nói dối với lời "ít nhất ${L.n} quân ${G_CN[L.c].toLowerCase()}". Cả bàn có ${L.actual} quân, lời tuyên bố ${L.truth?'đúng':'sai'}: ${lab(L.loser)} mất một quân. `:'')+(st.winner>=0?`${lab(st.winner)} là người cuối cùng còn quân và thắng.`:(st.claim?`${lab(st.claim.by)} tuyên bố cả bàn có ít nhất ${st.claim.n} quân ${G_CN[st.claim.c].toLowerCase()}. `:'')+`Lượt của ${lab(st.turn)}: tuyên bố cao hơn hoặc hô nói dối.`)},
 info:(st,lab,me)=>h('div',{class:'tbl-wrap'},table(['Người chơi','Số quân','Quân ở vòng trước'],st.cnt.map((c,i)=>[lab(i),c,st.shown&&st.shown[i]?h('span',{class:'tiles'},st.shown[i].map(gTile)):'–']),me))};

/* ---------- Bỏ một ---------- */
AD['bo-mot']={type:'sim',min:2,max:7,init:n=>({r:1,total:6,sub:'lay',scores:Array(n).fill(0),cards:Array.from({length:n},()=>[1,2,3,4,5,6,7,8]),rest:Array(n).fill(0),pairs:null,last:null}),
 ask(box,st,me,submit){
  if(st.sub==='pick'){box.append(h('p',{class:'note'},'Mọi người đã lật hai lá (xem cột Vừa chọn). Bạn đánh lá nào?'),h('div',{class:'actions'},btn(`Đánh lá trái (${st.pairs[me][0]})`,()=>submit(0),true),btn(`Đánh lá phải (${st.pairs[me][1]})`,()=>submit(1),true)));return}
  let pick=[];const row=h('div',{class:'hand'}),acts=h('div',{class:'actions'});
  const paint=()=>{row.replaceChildren(...st.cards[me].map(c=>h('button',{class:'pcard'+(c===st.rest[me]?' rest':''),type:'button',disabled:c===st.rest[me],'aria-pressed':String(pick.includes(c)),'aria-label':'Lá '+c,onclick:()=>{const k=pick.indexOf(c);if(k>=0)pick.splice(k,1);else if(pick.length<2)pick.push(c);paint()}},c)));
    acts.replaceChildren(btn('Úp hai lá',()=>submit(pick.slice()),true,pick.length<2))};
  paint();box.append(h('p',{class:'note'},'Chọn hai lá để lật cho cả bàn xem; lá chọn trước nằm bên trái. Lá mờ đang nghỉ một vòng.'),row,acts);
 },
 resolve(st,mv){
  const n=mv.length;
  if(st.sub==='lay'){const pairs=mv.map((v,i)=>{const av=st.cards[i].filter(c=>c!==st.rest[i]);return Array.isArray(v)&&v.length===2&&v[0]!==v[1]&&av.includes(v[0])&&av.includes(v[1])?v:av.slice(0,2)});
    return Object.assign({},st,{sub:'pick',pairs,last:{p:pairs.map(p=>p.join(' | ')),text:'Mọi người đã lật hai lá, giờ chọn đánh lá nào.'}})}
  const played=st.pairs.map((p,i)=>p[mv[i]===1?1:0]),cnt={};played.forEach(v=>{cnt[v]=(cnt[v]||0)+1});
  const u=played.filter(v=>cnt[v]===1),low=u.length?Math.min(...u):0,w=low?played.indexOf(low):-1,sc=st.scores.slice();if(w>=0)sc[w]+=low+1;
  return{r:st.r+1,total:st.total,sub:'lay',scores:sc,cards:st.cards.map((c,i)=>c.filter(x=>x!==played[i])),rest:st.pairs.map((p,i)=>p[mv[i]===1?0:1]),pairs:null,
    last:{p:played,text:w<0?'Lá nào cũng trùng, không ai thắng vòng.':`Lá ${low} thắng vòng: +${low} điểm và 1 thẻ (tính chung là ${low+1}).`},done:st.r>=st.total};
 }};

AD['bo-mot'].bot=(st,i)=>st.sub==='pick'?rnd(2):shuffle(st.cards[i].filter(c=>c!==st.rest[i])).slice(0,2);

/* ---------- Nặng 13 ---------- */
const N_PL=['đỏ','lục','lam'];
const nFresh=n=>({rocks:Array.from({length:n},()=>[0,1,2,3,4,5,6]),chips:Array.from({length:n},()=>[2,2,2,1])});
AD['nang-13']={type:'sim',low:true,min:3,max:8,init:n=>Object.assign({r:1,total:14,scores:Array(n).fill(0),plat:[{w:0,n:0},{w:0,n:0},{w:0,n:0}],first:0,last:null},nFresh(n)),
 ask(box,st,me,submit){
  let rock=null;const row=h('div',{class:'row',role:'group','aria-label':'Đá của bạn'}),acts=h('div',{class:'actions'}),ch=st.chips[me];
  const paint=()=>{row.replaceChildren(...st.rocks[me].map(v=>h('button',{class:'pick',type:'button','aria-pressed':String(rock===v),onclick:()=>{rock=v;paint()}},v)));
    const bs=[0,1,2].map(k=>btn(`Thẻ ${N_PL[k]} (còn ${ch[k]})`,()=>submit({r:rock,chip:k,p:k}),true,rock==null||!ch[k]));
    if(ch[3])[0,1,2].forEach(k=>bs.push(btn('Cầu vồng → '+N_PL[k],()=>submit({r:rock,chip:3,p:k}),false,rock==null)));acts.replaceChildren(...bs)};
  paint();box.append(h('p',{class:'note'},`Nền đỏ nặng ${st.plat[0].w}, lục ${st.plat[1].w}, lam ${st.plat[2].w}. Chọn một viên đá rồi chọn thẻ; nền nào chạm 13 là sập và người đặt lãnh phạt.`),row,acts);
 },
 resolve(st,mv){
  const n=mv.length,ns=cp(st),seat=i=>(i-st.first+n)%n;
  const ent=mv.map((v,i)=>{let r=v&&ns.rocks[i].includes(v.r)?v.r:ns.rocks[i][0],chip=v&&ns.chips[i][v.chip]>0?v.chip:ns.chips[i].findIndex(c=>c>0),p=chip<3?chip:(v&&[0,1,2].includes(v.p)?v.p:0);
    ns.rocks[i]=ns.rocks[i].filter(x=>x!==r);ns.chips[i][chip]--;return{i,r,chip,p}});
  ent.sort((a,b)=>(b.chip===3)-(a.chip===3)||(a.chip===3?0:b.r-a.r)||seat(a.i)-seat(b.i));
  const out=[];let lastPen=-1;
  for(const e of ent){const pf=ns.plat[e.p];if(pf.w+e.r>=13){ns.scores[e.i]+=pf.n;lastPen=e.i;out.push(`nền ${N_PL[e.p]} sập (+${pf.n} điểm phạt)`);pf.w=0;pf.n=0}else{pf.w+=e.r;pf.n++}}
  if(lastPen>=0)ns.first=lastPen;
  const put=[];ent.forEach(e=>{put[e.i]=`đá ${e.r} → ${N_PL[e.p]}`+(e.chip===3?' (cầu vồng)':'')});
  ns.last={p:put,text:(out.length?'Vòng vừa rồi: '+out.join(', ')+'. ':'Vòng vừa rồi không nền nào sập. ')+`Nền đỏ ${ns.plat[0].w}, lục ${ns.plat[1].w}, lam ${ns.plat[2].w}.`};
  ns.done=st.r>=st.total;ns.r=st.r+1;if(st.r===7)Object.assign(ns,nFresh(n));return ns;
 }};

AD['nang-13'].bot=(st,i)=>{const ch=st.chips[i].map((c,k)=>c>0?k:-1).filter(k=>k>=0),chip=ch[rnd(ch.length)];return{r:st.rocks[i][rnd(st.rocks[i].length)],chip,p:chip<3?chip:rnd(3)}};

/* ---------- Đua quái vật (trò mới, chơi được với bot hoặc qua mạng) ---------- */
const MON=['Ma cà rồng','Cương thi','Hồ ly','Xác ướp','Thây ma'],MC=['#ff6f61','#2fc795','#ffb703','#a17bf7','#4f9dff'],STEP=[1,2,4],FIN=12;
const coin=(m,on,pressed)=>h(on?'button':'span',{class:'chip',type:on?'button':null,style:'--pc:'+MC[m]+';width:auto;padding:0 10px','aria-pressed':on?String(!!pressed):null,'aria-label':MON[m],onclick:on||null},MON[m]);
function hrDraw(st){const bag=st.bag.slice(),hand=[];for(let k=0;k<3;k++)hand.push(bag.splice(rnd(bag.length),1)[0]);return Object.assign({},st,{bag,hand})}
function hrPlace(st,perm){
  const zones=st.zones.map(z=>z.slice());st.hand.forEach((c,k)=>zones[perm[k]].push(c));
  let ns=Object.assign({},st,{zones,hand:null,placed:st.placed+1});
  if(ns.placed<st.n){ns.turn=(st.turn+1)%st.n;return hrDraw(ns)}
  const pos=st.pos.slice(),moved=[];let fin=-1;
  for(let z=0;z<3&&fin<0;z++){const cnt=[0,0,0,0,0];zones[z].forEach(c=>{cnt[c]++});
    for(const L of[...new Set(cnt.filter(x=>x>0))].sort((a,b)=>b-a)){const ms=cnt.map((x,m)=>x===L?m:-1).filter(m=>m>=0);if(ms.length===1){pos[ms[0]]+=STEP[z];moved.push(`${MON[ms[0]]} tiến ${STEP[z]} ô`);if(pos[ms[0]]>=FIN)fin=ms[0];break}}}
  ns=Object.assign(ns,{pos,bag:zones.flat(),zones:[[],[],[]],placed:0,last:moved.length?moved.join(', ')+'.':'Không quái vật nào tiến được.'});
  if(fin<0){ns.start=(st.start+1)%st.n;ns.turn=ns.start;return hrDraw(ns)}
  const others=[0,1,2,3,4].filter(m=>m!==fin).sort((a,b)=>pos[b]-pos[a]),second=others.filter(m=>pos[m]===pos[others[0]]),pts=[0,0,0,0,0];pts[fin]=3;
  if(second.length>1)second.forEach(m=>{pts[m]=1});else{pts[second[0]]=2;const rest=others.slice(1);rest.filter(m=>pos[m]===pos[rest[0]]).forEach(m=>{pts[m]=1})}
  Object.assign(ns,{scores:st.scores.map((s,i)=>s+pts[st.backs[i][0]]+pts[st.backs[i][1]]),shown:st.backs,race:st.race+1,last:ns.last+` ${MON[fin]} về đích chặng ${st.race}; về nhì: ${second.map(m=>MON[m]).join(', ')}.`});
  if(ns.race>3)return Object.assign(ns,{done:true});
  return Object.assign(ns,{sim:true,backs:null,pos:[0,0,0,0,0],start:(st.start+1)%st.n,turn:0});
}
AD['dua-quai-vat']={type:'mix',min:3,max:8,init:n=>({n,race:1,sim:true,pos:[0,0,0,0,0],bag:[],zones:[[],[],[]],turn:0,start:0,placed:0,hand:null,backs:null,scores:Array(n).fill(0),last:'',shown:null,done:false}),
 ask(box,st,me,submit){
  let pick=[];const row=h('div',{class:'row'}),acts=h('div',{class:'actions'});
  const paint=()=>{row.replaceChildren(...MON.map((_,m)=>coin(m,()=>{const k=pick.indexOf(m);if(k>=0)pick.splice(k,1);else if(pick.length<2)pick.push(m);paint()},pick.includes(m))));acts.replaceChildren(btn('Chốt hai quái vật này',()=>submit(pick.slice()),true,pick.length<2))};
  paint();box.append(h('p',{class:'note'},'Bí mật chọn hai quái vật bạn đặt cược. Ba đồng xu còn lại của bạn sẽ vào túi chung.'),row,acts);
 },
 resolve(st,mv){
  const backs=mv.map(v=>Array.isArray(v)&&v.length===2&&v[0]!==v[1]&&v.every(x=>[0,1,2,3,4].includes(x))?v:[0,1]);
  return hrDraw(Object.assign({},st,{sim:false,backs,bag:backs.flatMap(b=>[0,1,2,3,4].filter(m=>!b.includes(m))),zones:[[],[],[]],placed:0,turn:st.start}));
 },
 view(box,st,me,commit){
  if(st.done||me!==st.turn||!st.hand)return;
  const perm=[],row=h('div',{class:'row'}),tip=h('p',{class:'note'});
  const paint=()=>{tip.textContent=`Bạn rút được ba đồng xu. Chọn đồng xu cho ô +${STEP[perm.length]}.`;
    row.replaceChildren(...st.hand.map((m,k)=>perm.includes(k)?h('span',{class:'note'},`${MON[m]} → +${STEP[perm.indexOf(k)]}`):coin(m,()=>{perm.push(k);if(perm.length===2)perm.push([0,1,2].find(x=>!perm.includes(x)));if(perm.length===3){const z=[0,0,0];perm.forEach((k2,zi)=>{z[k2]=zi});commit(hrPlace(st,z))}else paint()})))};
  paint();box.append(tip,row);
 },
 text(st,me,lab){const top=Math.max(...st.scores);return st.done?`${st.last} Hết ba chặng. Thắng: ${st.scores.map((s,i)=>s===top?lab(i):'').filter(Boolean).join(', ')}.`:
  st.sim?`${st.last?st.last+' ':''}Chặng ${st.race}/3: mỗi người bí mật chọn hai quái vật để đặt cược.`:`Chặng ${st.race}/3. ${st.last} Lượt đặt xu của ${lab(st.turn)}.`},
 info(st,lab,me){
  const lanes=h('div',{class:'track'},MON.map((nm,m)=>h('div',{class:'lane',style:'--pc:'+MC[m]},h('span',null,nm),h('i',null,h('b',{style:`width:${Math.min(100,st.pos[m]/FIN*100)}%`})),h('span',null,st.pos[m]))));
  const zones=h('p',{class:'note'},st.zones.map((z,k)=>`Ô +${STEP[k]}: ${z.map(c=>MON[c]).join(', ')||'trống'}`).join(' · '));
  const mine=me>=0&&st.backs&&st.backs[me]?h('p',{class:'note'},`Bạn đang cược cho: ${st.backs[me].map(m=>MON[m]).join(' và ')}.`):null;
  return h('div',{class:'game'},lanes,zones,mine,h('div',{class:'tbl-wrap'},table(['Người chơi','Cược ở chặng trước','Điểm'],st.scores.map((s,i)=>[lab(i),st.shown&&st.shown[i]?st.shown[i].map(m=>MON[m]).join(', '):'–',s]),me)));
 },
 bot:()=>shuffle([0,1,2,3,4]).slice(0,2),
 botPlay(st,i){const b=st.backs[i],idx=[0,1,2].sort((x,y)=>(b.includes(st.hand[y])?1:0)-(b.includes(st.hand[x])?1:0)),z=[0,0,0];idx.forEach((k,r)=>{z[k]=2-r});return hrPlace(st,z)},
 won:(st,i)=>st.scores[i]===Math.max(...st.scores)};

/* Chạy một trò dạng "mix" ngay trên máy với bot, dùng chung luật với bản qua mạng */
function soloRun(root,ctx,id,bots){
  const ad=AD[id],NAMES=['Bạn','Mochi','Bánh Bao','Trà Sữa','Kẹo Dẻo','Su Kem','Bắp Rang','Chè Đậu'].slice(0,bots+1),lab=i=>NAMES[i];
  let st,timer;const status=h('p',{class:'status','aria-live':'polite'}),ask=h('div',{class:'game'}),info=h('div',{class:'game'}),acts=h('div',{class:'actions'});
  root.append(status,ask,info,acts);
  function step(){
    clearTimeout(timer);status.textContent=ad.text(st,0,lab);info.replaceChildren(ad.info(st,lab,0));ask.replaceChildren();
    acts.replaceChildren(...(st.done?[btn('Chơi lại',start,true)]:[]));
    if(st.done){if(ad.type==='turn')ad.view(ask,st,0,()=>{},lab);if(ad.won(st,0)){ctx.record();sfx.good()}return}
    if(ad.type==='sim'||st.sim)ad.ask(ask,st,0,v=>{st=ad.resolve(st,[v].concat(Array.from({length:bots},(_,k)=>ad.bot(st,k+1))));sfx.tap();step()});
    else if(st.turn===0)ad.view(ask,st,0,ns=>{st=ns;sfx.tap();step()},lab);
    else{ad.view(ask,st,0,()=>{},lab);timer=setTimeout(()=>{st=ad.botPlay(st,st.turn);step()},700)}
  }
  function start(){st=ad.init(bots+1,true);step()}
  start();return()=>clearTimeout(timer);
}
window.dqSoloRun=soloRun;
GAMES.push({id:'dua-quai-vat',name:'Đua quái vật',cat:'mind',players:'1 người và 3 bot, hoặc 3–8 người qua mạng',desc:'Lén cược cho hai bé quái vật, rồi dùng xu đẩy tụi nó về đích.',rules:'Năm quái vật đua trên đường dài 12 ô, đua ba chặng. Trước mỗi chặng, mỗi người bí mật giữ lại hai đồng xu của hai quái vật mình cược; ba đồng còn lại vào túi chung. Mỗi vòng, từng người rút ngẫu nhiên ba đồng xu từ túi và đặt vào ba ô +1, +2, +4. Khi mọi người đặt xong, lần lượt xét ô +1, +2, +4: quái vật có nhiều xu nhất trong ô sẽ tiến số ô tương ứng; nếu đồng hạng thì không con nào trong số đó tiến, và con đứng kế sau được tiến. Chặng kết thúc ngay khi có quái vật về đích. Người cược cho con về nhất được 3 điểm, nhì 2, ba 1; nếu nhiều con cùng về nhì thì mỗi con cho 1 điểm và không có hạng ba.',rec:{type:'count',label:v=>`thắng ${v} ván`},mount:(r,c)=>soloRun(r,c,'dua-quai-vat',3),icon:['......#','....##.','..###..','.####.o','..###..','....##.','......#']});
})();
