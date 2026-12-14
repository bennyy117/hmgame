/* Trò logic đợt hai. Dùng h, rnd, shuffle, sfx, askNumber, GAMES từ index.html. */
(function(){
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');

/* Khung chung cho các trò hỏi đáp bằng số */
function quiz(root,ctx,rounds,make){
  let i=0,score=0,cur;
  const status=h('p',{class:'status','aria-live':'polite'}),stage=h('div',{class:'stage'}),acts=h('div',{class:'actions'});
  root.append(status,stage,acts);
  function next(){
    if(i>=rounds){cur=null;status.textContent=`Xong: đúng ${score}/${rounds} câu.`;ctx.record(score);stage.replaceChildren();
      acts.replaceChildren(h('button',{class:'btn primary',type:'button',onclick:()=>{i=0;score=0;next()}},'Chơi lại'));return}
    cur=make();i++;status.textContent=`Câu ${i}/${rounds}: ${cur.prompt}`;stage.replaceChildren(cur.node);
    acts.replaceChildren(askNumber('quiz-answer','Câu trả lời',v=>{
      const ok=v===cur.answer;if(ok){score++;sfx.good()}else sfx.bad();
      status.textContent=ok?`Đúng, đáp án là ${cur.answer}.`:`Chưa đúng. Đáp án là ${cur.answer}, bạn trả lời ${v}.`;
      acts.replaceChildren(h('button',{class:'btn primary',type:'button',onclick:next},i>=rounds?'Xem kết quả':'Câu tiếp'));
    },{min:0}));
  }
  ctx.answer=()=>cur?`Đáp án câu ${i}: ${cur.answer}`:null;
  next();
}
window.dqQuiz=quiz;

function tamHop(root,ctx){
  const COL=['#ff6f61','#ffb703','#4f9dff'],TOTAL=5,NAMES=[['tròn','tam giác','vuông'],['đỏ','vàng','xanh'],['đặc','rỗng','chấm']];
  let uid=0,board,tiles,all,found,sel,t0,penalty,done,msg,iv;
  const status=h('p',{class:'status','aria-live':'polite'}),grid=h('div',{class:'th-grid'}),list=h('p',{class:'note'}),acts=h('div',{class:'actions'});
  root.append(status,grid,list,acts);
  function art(t){
    const c=COL[t.c],id='thp'+(uid++),fill=t.f===0?c:t.f===1?'none':`url(#${id})`;
    const shape=t.s===0?'<circle cx="24" cy="24" r="16"':t.s===1?'<polygon points="24,7 42,39 6,39"':'<rect x="9" y="9" width="30" height="30" rx="2"';
    return `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.3" fill="${c}"/></pattern></defs>${shape} fill="${fill}" stroke="${c}" stroke-width="2.5"/></svg>`;
  }
  const valid=(a,b,c)=>['s','c','f'].every(k=>(a[k]+b[k]+c[k])%3===0);
  const elapsed=()=>(Date.now()-t0)/1000+penalty;
  function deal(){
    board++;tiles=shuffle(Array.from({length:27},(_,i)=>({s:i%3,c:(i/3|0)%3,f:i/9|0}))).slice(0,9);all=[];
    for(let i=0;i<9;i++)for(let j=i+1;j<9;j++)for(let k=j+1;k<9;k++)if(valid(tiles[i],tiles[j],tiles[k]))all.push(`${i+1}-${j+1}-${k+1}`);
    found=[];sel=[];draw();
  }
  function tick(){status.textContent=done?msg:`Bàn ${board}/${TOTAL} · ${clock(elapsed())}`+(msg?' · '+msg:'')}
  function draw(){
    grid.replaceChildren(...tiles.map((t,i)=>{const b=h('button',{class:'th-tile',type:'button','aria-pressed':String(sel.includes(i)),disabled:done,'aria-label':`Ô ${i+1}: ${NAMES[0][t.s]} ${NAMES[1][t.c]} ${NAMES[2][t.f]}`,onclick:()=>pick(i)});b.innerHTML=art(t)+`<i>${i+1}</i>`;return b}));
    list.textContent=found.length?'Đã tìm: '+found.join(', '):'Chưa tìm được bộ ba nào ở bàn này.';
    acts.replaceChildren(done?h('button',{class:'btn primary',type:'button',onclick:start},'Chơi lại'):h('button',{class:'btn',type:'button',onclick:none},'Hết bộ ba rồi'));
    tick();
  }
  function pick(i){
    const k=sel.indexOf(i);if(k>=0)sel.splice(k,1);else sel.push(i);
    if(sel.length===3){
      const key=sel.slice().sort((a,b)=>a-b).map(x=>x+1).join('-');sel=[];
      if(!all.includes(key)){penalty+=5;msg='Không phải bộ ba, +5 giây';sfx.bad()}
      else if(found.includes(key)){penalty+=5;msg='Bộ này tìm rồi, +5 giây';sfx.bad()}
      else{found.push(key);msg='Đúng!';sfx.good()}
    }else sfx.tap();
    draw();
  }
  function none(){
    if(found.length<all.length){penalty+=5;msg='Vẫn còn bộ ba, +5 giây';sfx.bad();draw();return}
    sfx.good();msg='';
    if(board>=TOTAL){done=true;const t=Math.round(elapsed());clearInterval(iv);msg=`Xong ${TOTAL} bàn trong ${clock(t)}, đã tính giây phạt.`;ctx.record(t);draw()}else deal();
  }
  function start(){clearInterval(iv);board=0;penalty=0;done=false;msg='';t0=Date.now();iv=setInterval(tick,500);deal()}
  ctx.answer=()=>{if(done)return null;const r=all.filter(k=>!found.includes(k));return r.length?'Các bộ ba còn lại ở bàn này (số nhỏ ghi trong mỗi ô): '+r.join(', '):'Bàn này không còn bộ ba nào. Bấm "Hết bộ ba rồi".'};
  start();
  return()=>clearInterval(iv);
}

function demKhoi(root,ctx){
  quiz(root,ctx,5,()=>{
    const n=4,hg=[];let total=0;
    for(let x=0;x<n;x++){hg.push([]);for(let y=0;y<n;y++){
      const cap=Math.min(x?hg[x-1][y]:4,y?hg[x][y-1]:4),v=x+y===0?3+rnd(2):Math.max(0,cap-(Math.random()<.55?0:1+rnd(2)));
      hg[x].push(v);total+=v}}
    const a=26,cx=120,cy=114,P=(x,y,z)=>`${(x-y)*a+cx},${(x+y)*a/2-z*a+cy}`,cubes=[];
    for(let x=0;x<n;x++)for(let y=0;y<n;y++)for(let z=0;z<hg[x][y];z++)cubes.push([x,y,z]);
    cubes.sort((p,q)=>(p[0]+p[1])-(q[0]+q[1])||p[2]-q[2]);
    let s='';
    for(const[x,y,z]of cubes)s+=`<polygon fill="#2f7f5d" points="${P(x,y+1,z+1)} ${P(x+1,y+1,z+1)} ${P(x+1,y+1,z)} ${P(x,y+1,z)}"/><polygon fill="#4fb588" points="${P(x+1,y,z+1)} ${P(x+1,y+1,z+1)} ${P(x+1,y+1,z)} ${P(x+1,y,z)}"/><polygon fill="#a5f2cf" points="${P(x,y,z+1)} ${P(x+1,y,z+1)} ${P(x+1,y+1,z+1)} ${P(x,y+1,z+1)}"/>`;
    const node=h('div');
    node.innerHTML=`<svg class="iso" viewBox="0 0 240 232" role="img" aria-label="Chồng khối lập phương" stroke="#0b0e17" stroke-width="1.2" stroke-linejoin="round">${s}</svg>`;
    return{node,answer:total,prompt:'có bao nhiêu khối, kể cả khối bị che?'};
  });
}

function demChuNhat(root,ctx){
  quiz(root,ctx,5,()=>{
    const R=3,C=4;let g,counts,target;
    do{
      g=Array.from({length:R*C},()=>1+rnd(4));counts={};
      for(let r0=0;r0<R;r0++)for(let c0=0;c0<C;c0++)for(let r1=r0;r1<R;r1++)for(let c1=c0;c1<C;c1++){
        let s=0;for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)s+=g[r*C+c];counts[s]=(counts[s]||0)+1}
      const ok=Object.keys(counts).map(Number).filter(k=>k>=4&&counts[k]>=3&&counts[k]<=8);
      target=ok.length?ok[rnd(ok.length)]:0;
    }while(!target);
    return{node:h('div',{class:'rg',style:'--n:4'},g.map(v=>h('span',null,v))),answer:counts[target],prompt:`có bao nhiêu hình chữ nhật có tổng bằng ${target}?`};
  });
}

function canDo(root,ctx){
  const PC=['#ff6f61','#ffb703','#2fc795','#4f9dff','#a17bf7'],L='ABCDE';
  let mass,known,pans,side,log,tries,over,msg;
  const status=h('p',{class:'status','aria-live':'polite'}),seg=h('div',{class:'seg',role:'group','aria-label':'Thêm vào đĩa nào'}),pansEl=h('div',{class:'pans'}),pal=h('div',{class:'chips',role:'group','aria-label':'Thêm quặng'}),acts=h('div',{class:'actions'}),logEl=h('ol',{class:'log'}),guess=h('form',{class:'guess'});
  root.append(status,seg,pansEl,pal,acts,logEl,h('p',{class:'note'},'Khi đã chắc, điền khối lượng từng loại rồi chốt:'),guess);
  const chip=(i,on,label)=>h('button',{class:'chip',type:'button',style:'--pc:'+PC[i],'aria-label':label,disabled:over,onclick:on},L[i]);
  function fresh(){
    mass=shuffle([1,2,3,4,5,6,7,8,9,10,11,12]).slice(0,5);known=rnd(5);pans=[[],[]];side=0;log=[];tries=2;over=false;msg='';
    guess.replaceChildren(...mass.map((m,i)=>h('label',null,h('span',{class:'chip',style:'--pc:'+PC[i]},L[i]),h('input',{class:'num',id:'cd-'+i,type:'number',min:1,max:12,inputmode:'numeric',value:i===known?m:null,disabled:i===known,'aria-label':'Khối lượng '+L[i]}))),h('button',{class:'btn primary',type:'submit'},'Chốt đáp án'));
    draw();
  }
  guess.addEventListener('submit',e=>{
    e.preventDefault();if(over)return;
    const vals=mass.map((_,i)=>Number(guess.querySelector('#cd-'+i).value));
    if(vals.every((v,i)=>v===mass[i])){over=true;msg=`Chính xác sau ${log.length} lần cân.`;ctx.record(log.length);sfx.good()}
    else{tries--;sfx.bad();if(tries<=0){over=true;msg='Hết lượt chốt. Đáp án: '+mass.map((m,i)=>L[i]+' = '+m).join(', ')+'.'}else msg=`Chưa đúng. Còn ${tries} lần chốt.`}
    draw();
  });
  function weigh(){
    const w=p=>p.reduce((a,i)=>a+mass[i],0),a=w(pans[0]),b=w(pans[1]),nm=p=>p.map(i=>L[i]).sort().join(' ');
    log.push(`${nm(pans[0])}  ${a>b?'nặng hơn':a<b?'nhẹ hơn':'nặng bằng'}  ${nm(pans[1])}`);pans=[[],[]];msg='';sfx.tap();draw();
  }
  function draw(){
    seg.replaceChildren(...['đĩa trái','đĩa phải'].map((t,s)=>h('button',{type:'button','aria-pressed':String(side===s),onclick:()=>{side=s;draw()}},'Thêm vào '+t)));
    pansEl.replaceChildren(...pans.map((p,s)=>h('div',{class:'pan'},h('b',null,s?'Đĩa phải':'Đĩa trái'),h('div',{class:'chips'},p.map((i,k)=>chip(i,()=>{p.splice(k,1);draw()},'Bỏ '+L[i]+' khỏi đĩa'))))));
    pal.replaceChildren(...mass.map((_,i)=>chip(i,()=>{if(pans[side].length<6){pans[side].push(i);sfx.tap();draw()}},'Thêm '+L[i])));
    acts.replaceChildren(h('button',{class:'btn primary',type:'button',disabled:over||!pans[0].length||!pans[1].length,onclick:weigh},'Cân'),h('button',{class:'btn',type:'button',onclick:fresh},'Bộ mới'));
    logEl.replaceChildren(...log.map(t=>h('li',null,t)));
    status.textContent=msg||`Biết trước: ${L[known]} nặng ${mass[known]}. Bấm một loại quặng để đặt lên đĩa đang chọn.`;
  }
  ctx.answer=()=>'Khối lượng từng loại: '+mass.map((m,i)=>L[i]+' = '+m).join(', ');
  fresh();
}

function maPhuong(root,ctx){
  const BASES=[[16,3,2,13,5,10,11,8,9,6,7,12,4,15,14,1],[1,15,14,4,12,6,7,9,8,10,11,5,13,3,2,16],[7,12,1,14,2,13,8,11,16,3,10,5,9,6,15,4]];
  const LINES=[[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15],[0,4,8,12],[1,5,9,13],[2,6,10,14],[3,7,11,15],[0,5,10,15],[3,6,9,12]];
  let g,fixed,sel,won,sol;
  const status=h('p',{class:'status','aria-live':'polite'}),grid=h('div',{class:'ms'}),nums=h('div',{class:'nums',role:'group','aria-label':'Số còn lại'}),acts=h('div',{class:'actions'});
  root.append(status,grid,nums,acts);
  const sum=l=>l.reduce((a,i)=>a+g[i],0);
  function sumEl(l,prefix){const s=sum(l),full=l.every(i=>g[i]);return h('span',{class:'sum'+(full?(s===34?' ok':' over'):s>34?' over':'')},(prefix||'')+s)}
  function fresh(){
    let s=BASES[rnd(3)].slice();
    for(let k=rnd(4);k>0;k--){const o=s;s=o.map((_,i)=>o[(3-i%4)*4+(i/4|0)])}
    if(rnd(2)){const o=s;s=o.map((_,i)=>o[(i/4|0)*4+3-i%4])}
    if(rnd(2))s=s.map(v=>17-v);
    fixed=Array(16).fill(false);shuffle(Array.from({length:16},(_,i)=>i)).slice(0,8).forEach(i=>{fixed[i]=true});
    sol=s;g=s.map((v,i)=>fixed[i]?v:0);sel=g.indexOf(0);won=false;draw();
  }
  function place(v){
    if(sel<0||fixed[sel])return;g[sel]=v;sfx.tap();
    if(g.every(Boolean)&&LINES.every(l=>sum(l)===34)){won=true;ctx.record();sfx.good()}
    else{const nx=g.findIndex((x,i)=>!x&&i>sel),first=g.indexOf(0);sel=nx>=0?nx:first>=0?first:sel}
    draw();
  }
  function draw(){
    const kids=[];
    for(let r=0;r<4;r++){
      for(let c=0;c<4;c++){const i=r*4+c;kids.push(h('button',{class:'cell'+(fixed[i]?' fixed':''),type:'button',disabled:fixed[i]||won,'aria-pressed':String(sel===i&&!won),'aria-label':`Hàng ${r+1}, cột ${c+1}: ${g[i]||'trống'}`,onclick:()=>{sel=i;draw()}},g[i]||''))}
      kids.push(sumEl(LINES[r]));
    }
    for(let c=0;c<4;c++)kids.push(sumEl(LINES[4+c]));
    kids.push(h('span',{class:'sum'},sumEl(LINES[8],'╲'),h('br'),sumEl(LINES[9],'╱')));
    grid.replaceChildren(...kids);
    const used=new Set(g);
    nums.replaceChildren(...Array.from({length:16},(_,k)=>k+1).filter(v=>!used.has(v)).map(v=>h('button',{type:'button',disabled:won,onclick:()=>place(v)},v)));
    acts.replaceChildren(h('button',{class:'btn',type:'button',disabled:won||sel<0||!g[sel]||fixed[sel],onclick:()=>{g[sel]=0;draw()}},'Xóa ô'),h('button',{class:'btn'+(won?' primary':''),type:'button',onclick:fresh},'Bàn mới'));
    status.textContent=won?'Hoàn thành: mọi hàng, cột và đường chéo đều bằng 34.':'Chọn một ô rồi chọn số. Số bên lề là tổng hiện tại; mọi tổng phải bằng 34.';
  }
  ctx.answer=()=>['Bàn đã điền đủ; ô vàng là những số bạn cần điền:',dqGrid(4,sol.map((v,i)=>({t:v,on:!fixed[i]})))];
  fresh();
}

function thapPhepTinh(root,ctx){
  const L='ABCDEFGHIJ',ROUNDS=3;
  let cells,targets,round,target,sols,found,sel,score,done,msg;
  const status=h('p',{class:'status','aria-live':'polite'}),pyr=h('div',{class:'pyr'}),info=h('p',{class:'note'}),acts=h('div',{class:'actions'});
  root.append(status,pyr,info,acts);
  const ap=(x,c)=>c.o==='+'?x+c.n:c.o==='−'?x-c.n:c.o==='×'?x*c.n:x/c.n,md=o=>o==='×'||o==='÷';
  function ev(a,b,c){if(md(c.o)&&!md(b.o)){const t=ap(b.n,c);return b.o==='+'?a.n+t:a.n-t}return ap(ap(a.n,b),c)}
  function solutions(t){const r=[];for(let i=0;i<10;i++)for(let j=0;j<10;j++)for(let k=0;k<10;k++)if(i!==j&&j!==k&&i!==k&&Math.abs(ev(cells[i],cells[j],cells[k])-t)<1e-9)r.push(L[i]+L[j]+L[k]);return r}
  function fresh(){
    do{
      cells=shuffle(['+','+','+','−','−','−','×','×','×','÷']).map(o=>({o,n:o==='÷'?2+rnd(2):1+rnd(9)}));
      targets=shuffle(Array.from({length:30},(_,i)=>i+1).filter(t=>{const n=solutions(t).length;return n>=2&&n<=5})).slice(0,ROUNDS);
    }while(targets.length<ROUNDS);
    round=0;score=0;done=false;msg='';next();
  }
  function next(){
    if(round>=ROUNDS){done=true;msg=`Xong ${ROUNDS} mục tiêu: ${score} điểm.`;ctx.record(score);draw();return}
    target=targets[round++];sols=solutions(target);found=[];sel=[];draw();
  }
  function pick(i){
    if(sel.includes(i)){sel=sel.filter(x=>x!==i);draw();return}
    sel.push(i);if(sel.length<3){sfx.tap();draw();return}
    const key=sel.map(x=>L[x]).join('');sel=[];
    if(!sols.includes(key)){score--;msg=`${key} không ra ${target}: −1`;sfx.bad()}
    else if(found.includes(key)){score--;msg=`${key} đã tìm rồi: −1`;sfx.bad()}
    else{score++;found.push(key);msg=`${key} đúng: +1`;sfx.good();if(found.length===sols.length){msg+=', đã tìm hết';next();return}}
    draw();
  }
  function draw(){
    const rows=[];let k=0;
    for(let r=1;r<=4;r++)rows.push(h('div',null,Array.from({length:r},()=>{const i=k++,c=cells[i];return h('button',{type:'button','aria-pressed':String(sel.includes(i)),disabled:done,'aria-label':`${L[i]}: ${c.o}${c.n}`,onclick:()=>pick(i)},h('small',null,L[i]),h('b',null,c.o+c.n))})));
    pyr.replaceChildren(...rows);
    status.textContent=done?msg:`Mục tiêu ${round}/${ROUNDS}: ra ${target} · ${score} điểm`+(msg?' · '+msg:'');
    info.textContent=done?'':`Đang chọn: ${sel.map(x=>L[x]).join(' → ')||'chưa có'} · còn ${sols.length-found.length} lời giải`+(found.length?' · đã tìm: '+found.join(', '):'');
    acts.replaceChildren(done?h('button',{class:'btn primary',type:'button',onclick:fresh},'Chơi lại'):h('button',{class:'btn',type:'button',onclick:()=>{msg='';next()}},'Bỏ qua mục tiêu này'));
  }
  ctx.answer=()=>{if(done)return null;const r=sols.filter(k=>!found.includes(k));return r.length?`Các lời giải còn lại để ra ${target} (bấm ba ô theo đúng thứ tự chữ): `+r.join(', '):null};
  fresh();
}

GAMES.push(
 {id:'tam-hop',name:'Tam hợp',cat:'logic',players:'1 người',desc:'Chín ô hình. Tìm hết mọi bộ ba hợp lệ rồi báo đủ.',rules:'Mỗi ô có hình, màu và kiểu tô. Ba ô tạo thành bộ ba khi từng đặc điểm hoặc giống nhau ở cả ba ô, hoặc khác nhau ở cả ba ô. Bấm ba ô để gọi bộ ba; khi tin là đã hết thì bấm Hết bộ ba rồi. Mỗi lỗi cộng 5 giây. Chơi 5 bàn tính giờ.',rec:{type:'min',label:v=>clock(v)},mount:tamHop,icon:['###....','###....','...ooo.','...ooo.','.......','.#.#.#.','.......']},
 {id:'dem-khoi',name:'Đếm khối',cat:'logic',players:'1 người',desc:'Một chồng khối xếp trong góc. Đếm luôn cả mấy khối bị che.',rules:'Các khối xếp dồn về góc trong cùng và không lơ lửng: dưới mỗi khối luôn có khối khác hoặc mặt sàn, sau mỗi chồng luôn là chồng cao bằng hoặc hơn. Đếm tổng số khối trong 5 câu.',rec:{type:'max',label:v=>`${v}/5 câu`},mount:demKhoi,icon:['.....##','.....##','...####','...####','.######','.######','.......']},
 {id:'dem-chu-nhat',name:'Đếm chữ nhật',cat:'logic',players:'1 người',desc:'Trên lưới có bao nhiêu hình chữ nhật cộng lại đúng bằng số đề ra?',rules:'Một hình chữ nhật là một khối ô liền nhau theo hàng và cột; một ô đơn cũng tính. Đếm xem có bao nhiêu hình mà tổng các số bên trong bằng mục tiêu. Có 5 câu.',rec:{type:'max',label:v=>`${v}/5 câu`},mount:demChuNhat,icon:['#######','#.....#','#.oo..#','#.oo..#','#.....#','#######','.......']},
 {id:'can-khoang',name:'Cân khoáng',cat:'logic',players:'1 người',desc:'Năm loại quặng và một cái cân chỉ nói bên nào nặng hơn.',rules:'Mỗi loại quặng nặng một số nguyên từ 1 đến 12, không loại nào trùng nhau, và bạn biết trước một loại. Đặt quặng lên hai đĩa (mỗi loại dùng được nhiều viên, tối đa 6 viên mỗi đĩa); cân chỉ cho biết bên nào nặng hơn. Suy ra cả năm khối lượng với càng ít lần cân càng tốt. Bạn có 2 lần chốt đáp án.',rec:{type:'min',label:v=>`${v} lần cân`},mount:canDo,icon:['...#...','#######','#..#..#','o..#..o','ooo#ooo','...#...','.#####.']},
 {id:'ma-phuong',name:'Ma phương',cat:'logic',players:'1 người',desc:'Điền số 1 đến 16 sao cho hàng, cột, đường chéo nào cũng bằng 34.',rules:'Bàn 4 × 4 đã có sẵn tám số. Điền các số còn lại, mỗi số dùng một lần, sao cho bốn hàng, bốn cột và hai đường chéo đều có tổng 34.',rec:{type:'count',label:v=>`giải ${v} bàn`},mount:maPhuong,icon:['#o#o#o#','o#o#o#o','#o#o#o#','o#o#o#o','#o#o#o#','o#o#o#o','#o#o#o#']},
 {id:'thap-phep-tinh',name:'Tháp phép tính',cat:'logic',players:'1 người',desc:'Mười ô, mỗi ô một phép tính. Chọn ba ô để ra đúng số đề ra.',rules:'Chọn ba ô theo thứ tự để ghép thành một phép tính. Dấu của ô đầu tiên bị bỏ qua; nhân chia làm trước cộng trừ. Mỗi lời giải mới được +1, sai hoặc lặp lại bị −1. Thứ tự khác nhau tính là lời giải khác nhau. Có ba mục tiêu.',rec:{type:'max',label:v=>`${v} điểm`},mount:thapPhepTinh,icon:['...#...','.......','..#.#..','.......','.#.#.#.','.......','#.#.#.#']}
);
})();
