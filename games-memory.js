/* Trò trí nhớ đợt hai. Dùng h, rnd, shuffle, sfx, GAMES từ index.html. */
(function(){
const btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);

function timChoKhac(root,ctx){
  const ITEMS=Array.from('🍎🍋🍇🍓🥕🌽🍞🧀🥚🍪🍩🍰🍫🍬🍵🥛🍯🥜🍉🍌🍍🥥🍒🍑🥝🍅🥦🍄🧁🍿🥨🥐🍔🍕🌮🍙'),ROUNDS=3,STUDY=20;
  let round,score,phase,before,after,changed,marks,left,iv,msg;
  const status=h('p',{class:'status','aria-live':'polite'}),shelf=h('div',{class:'shelf'}),acts=h('div',{class:'actions'});
  root.append(status,shelf,acts);
  function start(){round=0;score=0;next()}
  function next(){
    clearInterval(iv);
    if(round>=ROUNDS){phase='end';ctx.record(score);draw();return}
    round++;const pool=shuffle(ITEMS.slice());before=pool.slice(0,20);after=before.slice();
    changed=shuffle(Array.from({length:20},(_,i)=>i)).slice(0,5);changed.forEach((i,k)=>{after[i]=pool[20+k]});
    marks=[];phase='study';left=STUDY;iv=setInterval(()=>{left--;if(left<=0)find();else draw()},1000);draw();
  }
  function find(){clearInterval(iv);phase='find';draw()}
  function check(){phase='check';const hits=marks.filter(i=>changed.includes(i)).length;score+=hits;msg=`Tìm đúng ${hits}/5 chỗ.`;if(hits===5)sfx.good();else sfx.tap();draw()}
  function draw(){
    const items=phase==='study'?before:after;
    shelf.replaceChildren(...(phase==='end'?[]:items.map((it,i)=>h('button',{type:'button',disabled:phase!=='find','aria-pressed':String(phase==='find'&&marks.includes(i)),
      class:phase==='check'?(changed.includes(i)?(marks.includes(i)?'hit':'miss'):marks.includes(i)?'bad':''):'','aria-label':'Ô '+(i+1),
      onclick:()=>{const k=marks.indexOf(i);if(k>=0)marks.splice(k,1);else if(marks.length<5)marks.push(i);sfx.tap();draw()}},it))));
    status.textContent=phase==='study'?`Vòng ${round}/${ROUNDS}: ghi nhớ kệ hàng · còn ${left} giây`:phase==='find'?`Năm món đã bị đổi. Đánh dấu thêm ${5-marks.length} ô.`:phase==='check'?msg+' Ô viền nét đứt là chỗ bạn bỏ sót.':`Xong: tìm đúng ${score}/15 chỗ.`;
    acts.replaceChildren(phase==='study'?btn('Tôi nhớ rồi',find):phase==='find'?btn('Kiểm tra',check,true,marks.length<5):phase==='check'?btn(round>=ROUNDS?'Xem kết quả':'Vòng tiếp',next,true):btn('Chơi lại',start,true));
  }
  ctx.answer=()=>phase==='end'||!changed?null:[`Vòng ${round}: năm món bị đổi nằm ở các ô tô vàng (số là số thứ tự của ô trên kệ, đếm từ trái sang phải, từ trên xuống dưới).`,dqGrid(5,before.map((_,i)=>({t:i+1,on:changed.includes(i)})))];
  start();
  return()=>clearInterval(iv);
}

function lucGiac(root,ctx){
  const C=[];for(let r=-2;r<=2;r++)for(let q=-2;q<=2;q++)if(Math.abs(q+r)<=2)C.push([q,r]);
  const at=(q,r)=>C.findIndex(c=>c[0]===q&&c[1]===r),LINES=[];
  C.forEach(([q,r],i)=>[[1,0],[0,1],[1,-1]].forEach(([dq,dr])=>{const a=at(q+dq,r+dr),b=at(q+2*dq,r+2*dr);if(a>=0&&b>=0)LINES.push([i,a,b].sort((x,y)=>x-y))}));
  const BOARDS=3,SHOW=12,total=l=>l.reduce((a,i)=>a+nums[i],0);
  let board,score,nums,target,sols,found,sel,phase,left,iv,msg;
  const status=h('p',{class:'status','aria-live':'polite'}),hexes=h('div',{class:'hexes'}),acts=h('div',{class:'actions'});
  root.append(status,hexes,acts);
  function start(){board=0;score=0;next()}
  function next(){
    clearInterval(iv);
    if(board>=BOARDS){phase='end';ctx.record(score);draw();return}
    board++;let cand;
    do{nums=C.map(()=>1+rnd(9));const cnt={};LINES.forEach(l=>{const s=total(l);cnt[s]=(cnt[s]||0)+1});cand=Object.keys(cnt).map(Number).filter(k=>cnt[k]>=3&&cnt[k]<=5)}while(!cand.length);
    target=cand[rnd(cand.length)];sols=LINES.filter(l=>total(l)===target).map(l=>l.join('-'));found=[];sel=[];msg='';
    phase='show';left=SHOW;iv=setInterval(()=>{left--;if(left<=0)hide();else draw()},1000);draw();
  }
  function hide(){clearInterval(iv);phase='play';draw()}
  function pick(i){
    const k=sel.indexOf(i);if(k>=0)sel.splice(k,1);else sel.push(i);
    if(sel.length===3){
      const key=sel.slice().sort((a,b)=>a-b).join('-');sel=[];
      if(sols.includes(key)&&!found.includes(key)){found.push(key);score++;msg='Đúng: +1';sfx.good()}
      else{score--;msg=found.includes(key)?'Bộ này tìm rồi: −1':'Sai: −1';sfx.bad()}
    }else sfx.tap();
    draw();
  }
  function draw(){
    const show=phase==='show'||phase==='reveal',missed=new Set();
    if(phase==='reveal')sols.filter(s=>!found.includes(s)).forEach(s=>s.split('-').forEach(x=>missed.add(+x)));
    hexes.hidden=phase==='end';
    hexes.replaceChildren(...(phase==='end'?[]:C.map(([q,r],i)=>h('button',{class:'hex'+(missed.has(i)?' hit':''),type:'button',style:`left:${145+58*(q+r/2)}px;top:${127+48*r}px`,disabled:phase!=='play','aria-pressed':String(sel.includes(i)),'aria-label':'Ô '+(i+1)+(show?': '+nums[i]:''),onclick:()=>pick(i)},show?nums[i]:''))));
    status.textContent=phase==='show'?`Bàn ${board}/${BOARDS}: ghi nhớ 19 số · còn ${left} giây`:phase==='play'?`Tìm ba ô liền nhau thẳng hàng có tổng ${target} · ${score} điểm`+(msg?' · '+msg:''):phase==='reveal'?`Bàn này có ${sols.length} đáp án, bạn tìm được ${found.length}.`+(found.length<sols.length?' Ô sáng màu thuộc đáp án bị sót.':''):`Xong ba bàn: ${score} điểm.`;
    acts.replaceChildren(phase==='show'?btn('Tôi nhớ rồi',hide):phase==='play'?btn('Xong bàn này',()=>{phase='reveal';draw()}):phase==='reveal'?btn(board>=BOARDS?'Xem kết quả':'Bàn tiếp',next,true):btn('Chơi lại',start,true));
  }
  ctx.answer=()=>{
    if(phase==='end'||!nums)return null;const rest=sols.filter(s=>!found.includes(s)),miss=new Set();rest.forEach(s=>s.split('-').forEach(x=>miss.add(+x)));
    return[rest.length?`Bàn ${board}: còn ${rest.length} bộ ba có tổng ${target}, gồm các số `+rest.map(s=>s.split('-').map(x=>nums[+x]).join(' + ')).join('; ')+'. Chúng nằm ở các ô vàng:':`Bàn ${board}: bạn đã tìm hết các bộ ba có tổng ${target}.`,
      h('div',{class:'ans-hex'},C.map(([q,r],i)=>h('span',{class:miss.has(i)?'on':'',style:`left:${115+38*(q+r/2)}px;top:${90+33*r}px`},nums[i])))];
  };
  start();
  return()=>clearInterval(iv);
}

function guongMat(root,ctx){
  const SK=['#ffb703','#ff6f61','#2fc795','#4f9dff','#a17bf7'],ROUNDS=5,LEN=12,MS=1800;
  let round,score,strikes,seq,pos,pressed,phase='idle',timer,msg='';
  const status=h('p',{class:'status','aria-live':'polite'}),face=h('div',{class:'face'});
  const seen=h('button',{class:'btn primary',type:'button',onclick:press},'Đã gặp mặt này!'),go=h('button',{class:'btn primary',type:'button',onclick:start},'Bắt đầu');
  root.append(status,face,h('div',{class:'actions'},seen,go));
  function art(k){
    const [s,e,m,t]=k.split('').map(Number),d='#0b0e17';
    const eyes=e===0?'<circle cx="46" cy="60" r="5"/><circle cx="74" cy="60" r="5"/>':e===1?'<rect x="38" y="57" width="16" height="5" rx="2"/><rect x="66" y="57" width="16" height="5" rx="2"/>':`<g fill="none" stroke="${d}" stroke-width="4"><circle cx="46" cy="60" r="8"/><circle cx="74" cy="60" r="8"/></g>`;
    const mouth=m===0?`<path d="M44 82Q60 98 76 82" fill="none" stroke="${d}" stroke-width="5" stroke-linecap="round"/>`:m===1?`<path d="M46 87H74" stroke="${d}" stroke-width="5" stroke-linecap="round"/>`:'<circle cx="60" cy="87" r="7"/>';
    const ears=t===2?`<circle cx="27" cy="36" r="12" fill="${SK[s]}"/><circle cx="93" cy="36" r="12" fill="${SK[s]}"/>`:'';
    const hat=t===1?'<path d="M32 38L60 6L88 38Z" fill="#1e2a4a"/>':t===3?'<rect x="20" y="28" width="80" height="12" rx="6" fill="#1e2a4a"/>':'';
    return `<svg viewBox="0 0 120 120" width="136" height="136" aria-hidden="true">${ears}<circle cx="60" cy="68" r="40" fill="${SK[s]}"/>${hat}<g fill="${d}">${eyes}${mouth}</g></svg>`;
  }
  function makeSeq(){
    const used=new Set(),rep=new Set(),out=[];let need=3;
    for(let i=0;i<LEN;i++){
      if(i>=2&&need>0&&(LEN-i<=need||Math.random()<.3)){
        const c=out.slice(0,i-1).map(x=>x.k).filter(k=>!rep.has(k));
        if(c.length){const k=c[rnd(c.length)];rep.add(k);need--;out.push({k,repeat:true});continue}
      }
      let k;do{k=''+rnd(5)+rnd(3)+rnd(3)+rnd(4)}while(used.has(k));used.add(k);out.push({k,repeat:false});
    }
    return out;
  }
  function start(){round=0;score=0;strikes=3;msg='';nextRound()}
  function finish(){clearTimeout(timer);phase='end';ctx.record(score);face.innerHTML='';draw()}
  function nextRound(){
    clearTimeout(timer);if(round>=ROUNDS){finish();return}
    round++;seq=makeSeq();pos=-1;phase='gap';face.innerHTML='';draw();timer=setTimeout(step,1300);
  }
  function step(){
    if(pos>=0&&seq[pos].repeat&&!pressed)msg='Vừa bỏ lỡ một mặt lặp lại.';
    pos++;if(pos>=LEN){nextRound();return}
    pressed=false;phase='play';face.innerHTML=art(seq[pos].k);draw();timer=setTimeout(step,MS);
  }
  function press(){
    if(phase!=='play'||pressed)return;pressed=true;
    if(seq[pos].repeat){score++;msg='Đúng, mặt này đã gặp.';sfx.good()}
    else{strikes--;msg='Mặt này chưa gặp.';sfx.bad();if(strikes<=0){finish();return}}
    draw();
  }
  function draw(){
    status.textContent=phase==='idle'?'Mỗi vòng có 12 khuôn mặt, trong đó 3 mặt lặp lại. Bạn được bấm sai 3 lần.':phase==='gap'?`Vòng ${round}/${ROUNDS} sắp bắt đầu…`:phase==='play'?`Vòng ${round}/${ROUNDS} · mặt ${pos+1}/${LEN} · bắt được ${score} · còn ${strikes} lần sai`+(msg?' · '+msg:''):`Xong: bắt được ${score}/15 mặt lặp lại.`+(strikes<=0?' Bạn đã hết lượt bấm sai.':'');
    seen.hidden=phase==='idle'||phase==='end';seen.disabled=phase!=='play';
    go.hidden=!seen.hidden;go.textContent=phase==='end'?'Chơi lại':'Bắt đầu';
  }
  ctx.answer=()=>phase==='play'?(seq[pos].repeat?(pressed?'Mặt này đã gặp rồi, và bạn đã bấm.':'Mặt này ĐÃ gặp rồi: bấm "Đã gặp mặt này!"'):'Mặt này chưa gặp: đừng bấm.'):phase==='gap'?'Vòng mới sắp bắt đầu, đáp án từng mặt sẽ hiện ở đây.':null;
  draw();
  return()=>clearTimeout(timer);
}

function baiNho(root,ctx){
  const SU=['♠','♥','♦','♣'],RK=n=>n===14?'A':n===13?'K':n===12?'Q':n===11?'J':String(n),SHOW=10;
  let cards,phase,sel,left,iv,msg;
  const status=h('p',{class:'status','aria-live':'polite'}),grid=h('div',{class:'cards16'}),acts=h('div',{class:'actions'});
  root.append(status,grid,acts);
  function rank(cs){
    const r=cs.map(c=>c.r).sort((a,b)=>a-b),flush=cs.every(c=>c.s===cs[0].s),cnt={};r.forEach(x=>{cnt[x]=(cnt[x]||0)+1});
    const g=Object.values(cnt).sort((a,b)=>b-a),straight=g.length===5&&(r[4]-r[0]===4||r.join()==='2,3,4,5,14');
    return straight&&flush?8:g[0]===4?7:g[0]===3&&g[1]===2?6:flush?5:straight?4:g[0]===3?3:g[0]===2&&g[1]===2?2:g[0]===2?1:0;
  }
  function best(){let b=0;const ix=[0,0,0,0,0];(function go(s,k){if(k===5){b=Math.max(b,rank(ix.map(i=>cards[i])));return}for(let i=s;i<=16-(5-k);i++){ix[k]=i;go(i+1,k+1)}})(0,0);return b}
  function deal(){
    clearInterval(iv);const deck=[];for(let s=0;s<4;s++)for(let r=2;r<=14;r++)deck.push({r,s});
    cards=shuffle(deck).slice(0,16);sel=[];msg='';phase='show';left=SHOW;iv=setInterval(()=>{left--;if(left<=0)hide();else draw()},1000);draw();
  }
  function hide(){clearInterval(iv);phase='pick';draw()}
  function flip(){phase='end';const mine=rank(sel.map(i=>cards[i])),top=best();ctx.record(mine);msg=`Bạn có: ${BAI[mine]}. Tay mạnh nhất có thể ghép trên bàn này: ${BAI[top]}.`;if(mine>=top)sfx.good();else sfx.tap();draw()}
  function draw(){
    const down=phase==='pick';
    grid.replaceChildren(...cards.map((c,i)=>h('button',{class:'pcard'+(down?' down':c.s===1||c.s===2?' red':''),type:'button',disabled:phase!=='pick','aria-pressed':String(sel.includes(i)),'aria-label':down?'Lá úp '+(i+1):RK(c.r)+SU[c.s],
      onclick:()=>{const k=sel.indexOf(i);if(k>=0)sel.splice(k,1);else if(sel.length<5)sel.push(i);sfx.tap();draw()}},down?'':RK(c.r)+SU[c.s])));
    status.textContent=phase==='show'?`Ghi nhớ 16 lá · còn ${left} giây`:phase==='pick'?`Chọn 5 lá theo trí nhớ để ghép tay bài mạnh nhất · đã chọn ${sel.length}/5`:msg;
    acts.replaceChildren(phase==='show'?btn('Tôi nhớ rồi',hide):phase==='pick'?btn('Lật bài',flip,true,sel.length<5):btn('Ván mới',deal,true));
  }
  const top=dqMemo(()=>cards.map(c=>c.r+'.'+c.s).join(),()=>{let b=-1,bi=null;const ix=[0,0,0,0,0];(function go(s,k){if(k===5){const v=rank(ix.map(i=>cards[i]));if(v>b){b=v;bi=ix.slice()}return}for(let i=s;i<=16-(5-k);i++){ix[k]=i;go(i+1,k+1)}})(0,0);return{b,bi}});
  ctx.answer=()=>{if(phase==='end')return null;const t=top();return[`16 lá trên bàn, theo đúng vị trí. Tay mạnh nhất ghép được là ${BAI[t.b]}: chọn 5 lá tô vàng.`,dqGrid(4,cards.map((c,i)=>({t:RK(c.r)+SU[c.s],on:t.bi.includes(i)})))]};
  deal();
  return()=>clearInterval(iv);
}
const BAI=['Mậu thầu','Một đôi','Hai đôi','Sám cô','Sảnh','Thùng','Cù lũ','Tứ quý','Thùng phá sảnh'];

GAMES.push(
 {id:'tim-cho-khac',name:'Tìm chỗ khác',cat:'memory',players:'1 người',desc:'Nhìn kỹ kệ hàng, rồi tìm năm món đã bị tráo.',rules:'Bạn có 20 giây để nhớ 20 món trên kệ. Sau đó năm món bị thay bằng món khác; đánh dấu đúng năm ô đó theo trí nhớ. Chơi ba vòng.',rec:{type:'max',label:v=>`${v}/15 chỗ`},mount:timChoKhac,icon:['.###...','#...#..','#...#..','#...#..','.###...','....#..','.....#.']},
 {id:'luc-giac',name:'Lục giác',cat:'memory',players:'1 người',desc:'Nhớ 19 con số, rồi tìm ba ô thẳng hàng có tổng đề ra.',rules:'19 ô lục giác hiện số trong 12 giây rồi ẩn đi. Hãy chọn ba ô liền nhau trên một đường thẳng có tổng bằng mục tiêu. Đúng được +1; sai hoặc gọi lại bộ đã tìm bị −1. Bộ đã tìm không được đánh dấu, bạn phải tự nhớ. Chơi ba bàn.',rec:{type:'max',label:v=>`${v} điểm`},mount:lucGiac,icon:['..###..','.#ooo#.','#ooooo#','#ooooo#','#ooooo#','.#ooo#.','..###..']},
 {id:'guong-mat-quen',name:'Gương mặt quen',cat:'memory',players:'1 người',desc:'Các khuôn mặt lướt qua vèo vèo. Gặp lại mặt quen thì bấm liền.',rules:'Mỗi khuôn mặt hiện gần 2 giây. Bấm nút ngay khi thấy một mặt đã xuất hiện trước đó trong cùng vòng. Mỗi vòng 12 mặt, có 3 mặt lặp lại; chơi 5 vòng và chỉ được bấm sai 3 lần.',rec:{type:'max',label:v=>`${v}/15 mặt`},mount:guongMat,icon:['.#####.','#.....#','#.#.#.#','#.....#','#.###.#','#.....#','.#####.']},
 {id:'bai-nho',name:'Bài nhớ',cat:'memory',players:'1 người',desc:'Nhớ 16 lá bài, rồi ghép tay bài mạnh nhất khi bài đã úp.',rules:'16 lá bài ngửa trong 10 giây rồi úp lại. Chọn 5 lá theo trí nhớ để ghép tay bài xì tố mạnh nhất có thể: từ mậu thầu, đôi, hai đôi, sám cô, sảnh, thùng, cù lũ, tứ quý đến thùng phá sảnh.',rec:{type:'max',label:v=>BAI[v]},mount:baiNho,icon:['.#####.','.#o..#.','.#...#.','.#.#.#.','.#...#.','.#..o#.','.#####.']}
);
})();
