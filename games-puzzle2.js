/* Đợt bốn: trò đố. Dùng h, rnd, shuffle, sfx, GAMES từ index.html. */
(function(){
const btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');

function thangCatKhuc(root,ctx){
  const N=5,TOTAL=5,L='ABCDE';
  let idx,order,rungs,letters,answer,t0,penalty,done,msg,iv;
  const status=h('p',{class:'status','aria-live':'polite'}),board=h('div'),inp=h('input',{class:'num',id:'tck-dap-an',type:'text',maxlength:5,autocomplete:'off',style:'width:140px;text-transform:uppercase','aria-label':'Năm chữ cái theo thứ tự từ 1 đến 5'});
  const form=h('form',{class:'ask-num',onsubmit:e=>{e.preventDefault();submit()}},inp,h('button',{class:'btn primary',type:'submit'},'Trả lời')),again=btn('Chơi lại',start,true);
  root.append(status,board,form,h('div',{class:'actions'},again));
  const elapsed=()=>(Date.now()-t0)/1000+penalty;
  function deal(){
    idx++;let prev=-1;
    rungs=shuffle([1,2,3,4,5,6,7,8,9,10]).slice(0,7+rnd(2)).sort((a,b)=>a-b).map(y=>{let g;do{g=rnd(N-1)}while(g===prev);prev=g;return{y,g}});
    letters=shuffle([...L]);do{order=shuffle([0,1,2,3,4])}while(order.every((v,i)=>v===i));
    answer=[0,1,2,3,4].map(s=>{let p=s;for(const r of rungs){if(r.g===p)p++;else if(r.g===p-1)p--}return letters[p]}).join('');
    inp.value='';draw();
  }
  function submit(){
    if(done)return;const v=inp.value.toUpperCase().replace(/[^A-E]/g,'');
    if(v.length<N){msg='Nhập đủ năm chữ cái, ví dụ CAEBD';tick();return}
    if(v===answer){sfx.good();msg='';if(idx>=TOTAL){done=true;const t=Math.round(elapsed());clearInterval(iv);msg=`Xong ${TOTAL} chiếc thang trong ${clock(t)}, đã tính giây phạt.`;ctx.record(t);draw()}else deal()}
    else{penalty+=5;msg='Chưa đúng, +5 giây';sfx.bad();tick()}
  }
  function tick(){status.textContent=done?msg:`Thang ${idx}/${TOTAL} · ${clock(elapsed())}`+(msg?' · '+msg:'')+'. Số 1, 2, 3, 4, 5 lần lượt rơi xuống chữ nào?'}
  function draw(){
    let s='';
    order.forEach((i,k)=>{const x=45+k*72;
      s+=`<line x1="${x}" y1="34" x2="${x}" y2="204" stroke="#1e2a4a" stroke-width="3" stroke-linecap="round"/><text x="${x}" y="20">${i+1}</text><text x="${x}" y="226">${letters[i]}</text>`;
      rungs.forEach(r=>{const y=40+r.y*15;if(r.g===i)s+=`<line x1="${x}" y1="${y}" x2="${x+26}" y2="${y}" stroke="#ffb703" stroke-width="3" stroke-linecap="round"/>`;if(r.g===i-1)s+=`<line x1="${x-26}" y1="${y}" x2="${x}" y2="${y}" stroke="#ffb703" stroke-width="3" stroke-linecap="round"/>`})});
    board.innerHTML=done?'':`<svg class="lad" viewBox="0 0 380 240" role="img" aria-label="Năm khúc thang đã bị xáo trộn" font-family="inherit" font-weight="700" font-size="18" fill="#1e2a4a" text-anchor="middle">${s}</svg>`;
    form.hidden=done;again.hidden=!done;tick();
  }
  function start(){clearInterval(iv);idx=0;penalty=0;done=false;msg='';t0=Date.now();iv=setInterval(tick,500);deal()}
  ctx.answer=()=>done?null:`Đáp án thang ${idx}: ${answer}`;
  start();
  return()=>clearInterval(iv);
}

function toOng(root,ctx){
  const S=30,X0=170,Y0=150,NBR=[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]],C=[];
  for(let r=-2;r<=2;r++)for(let q=-2;q<=2;q++)if(Math.abs(q+r)<=2)C.push([q,r]);
  const ci=(q,r)=>C.findIndex(c=>c[0]===q&&c[1]===r),EDGES={},cellE=C.map(()=>[]),CEN=[];
  C.forEach(([q,r],i)=>{
    const cx=X0+S*Math.sqrt(3)*(q+r/2),cy=Y0+S*1.5*r,pts=[];CEN.push([cx,cy]);
    for(let k=0;k<6;k++){const a=(30+60*k)*Math.PI/180;pts.push([Math.round(cx+S*Math.cos(a)),Math.round(cy+S*Math.sin(a))])}
    for(let k=0;k<6;k++){const a=pts[k],b=pts[(k+1)%6],ka=a.join(','),kb=b.join(','),key=ka<kb?ka+'|'+kb:kb+'|'+ka;(EDGES[key]=EDGES[key]||{a,b,cells:[]}).cells.push(i);cellE[i].push(key)}
  });
  const KEYS=Object.keys(EDGES);
  let clue,shown,on,won,solE;
  const status=h('p',{class:'status','aria-live':'polite'}),board=h('div'),acts=h('div',{class:'actions'});
  root.append(status,board,acts);
  function okR(R){
    const seen=C.map(()=>false),st=[];
    C.forEach(([q,r],i)=>{if(!R[i]&&Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))===2){seen[i]=true;st.push(i)}});
    while(st.length){const[q,r]=C[st.pop()];for(const[dq,dr]of NBR){const j=ci(q+dq,r+dr);if(j>=0&&!R[j]&&!seen[j]){seen[j]=true;st.push(j)}}}
    return C.every((_,i)=>R[i]||seen[i]);
  }
  function fresh(){
    let R,size;
    do{
      R=C.map(()=>false);R[rnd(19)]=true;size=1;const target=6+rnd(5);
      for(let t=0;t<300&&size<target;t++){
        const i=rnd(19);if(R[i])continue;const[q,r]=C[i];
        if(!NBR.some(([dq,dr])=>{const j=ci(q+dq,r+dr);return j>=0&&R[j]}))continue;
        R[i]=true;if(okR(R))size++;else R[i]=false;
      }
    }while(size<6);
    const sol=new Set(KEYS.filter(k=>EDGES[k].cells.filter(i=>R[i]).length===1));
    solE=sol;clue=C.map((_,i)=>cellE[i].filter(k=>sol.has(k)).length);shown=clue.map(()=>Math.random()<.65);on=new Set();won=false;
    toOng.last={R,toggle};draw();
  }
  const cnt=i=>cellE[i].filter(k=>on.has(k)).length;
  function solved(){
    if(!on.size)return false;
    for(let i=0;i<19;i++)if(shown[i]&&cnt(i)!==clue[i])return false;
    const adj={};for(const k of on){const[a,b]=k.split('|');(adj[a]=adj[a]||[]).push(b);(adj[b]=adj[b]||[]).push(a)}
    const vs=Object.keys(adj);if(vs.some(v=>adj[v].length!==2))return false;
    const seen=new Set([vs[0]]),st=[vs[0]];while(st.length)for(const n of adj[st.pop()])if(!seen.has(n)){seen.add(n);st.push(n)}
    return seen.size===vs.length;
  }
  function toggle(k){if(won)return;if(on.has(k))on.delete(k);else on.add(k);if(solved()){won=true;ctx.record();sfx.good()}else sfx.tap();draw(k)}
  function draw(focusKey){
    let base='',hit='',lit='',rest='';const dots=new Set();
    KEYS.forEach((k,n)=>{const e=EDGES[k],xy=`x1="${e.a[0]}" y1="${e.a[1]}" x2="${e.b[0]}" y2="${e.b[1]}"`;
      base+=`<line ${xy} stroke="#272f47" stroke-width="1"/>`;
      hit+=`<line class="hit" data-e="${k}" tabindex="0" role="button" aria-pressed="${on.has(k)}" aria-label="Cạnh ${n+1}" ${xy}/>`;
      if(on.has(k))lit+=`<line class="on" ${xy}/>`;dots.add(e.a.join(','));dots.add(e.b.join(','))});
    dots.forEach(d=>{const[x,y]=d.split(',');rest+=`<circle cx="${x}" cy="${y}" r="2.5" fill="#7a6894"/>`});
    C.forEach((_,i)=>{if(shown[i]){const k=cnt(i),v=clue[i];rest+=`<text class="${k===v?'ok':k>v?'bad':''}" x="${CEN[i][0]}" y="${CEN[i][1]}">${v}</text>`}});
    board.innerHTML=`<svg class="sl hc" viewBox="0 0 340 300" role="group" aria-label="Lưới tổ ong">${base}${hit}${lit}${rest}</svg>`;
    if(focusKey){const el=board.querySelector(`[data-e="${focusKey}"]`);if(el)el.focus()}
    status.textContent=won?'Vòng mật đã khép kín và khớp mọi con số.':'Bấm vào một cạnh lục giác để vẽ hoặc xóa một đoạn.';
    acts.replaceChildren(btn('Xóa hết',()=>{on.clear();draw()},false,won||!on.size),btn('Bàn mới',fresh,won));
  }
  board.addEventListener('click',e=>{if(e.target.dataset&&e.target.dataset.e)toggle(e.target.dataset.e)});
  board.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset&&e.target.dataset.e){e.preventDefault();toggle(e.target.dataset.e)}});
  ctx.answer=()=>{
    let s='';KEYS.forEach(k=>{const e=EDGES[k],hit=solE.has(k);s+=`<line x1="${e.a[0]}" y1="${e.a[1]}" x2="${e.b[0]}" y2="${e.b[1]}" stroke="${hit?'#ff8a3d':'#c3d2ea'}" stroke-width="${hit?5:1.5}" stroke-linecap="round"/>`});
    const n=h('div');n.innerHTML=`<svg viewBox="20 0 300 300" width="240" role="img" aria-label="Vòng mật đáp án">${s}</svg>`;
    return['Một vòng khép kín khớp mọi con số (nét cam):',n];
  };
  toOng.edges=EDGES;
  fresh();
}

function polyGame(root,ctx,sym){
  const B=8,SETS=3,COLS=['#ff6f61','#ffb703','#2fc795','#4f9dff','#a17bf7','#ef5fae'],D4=[[1,0],[-1,0],[0,1],[0,-1]];
  let setNo,pieces,sil,sel,t0,done,msg,iv,solP;
  const status=h('p',{class:'status','aria-live':'polite'}),board=h('div',{class:'poly'}),tray=h('div',{class:'tray'}),acts=h('div',{class:'actions'});
  root.append(status,board,tray,acts);
  const P=s=>s.split(',').map(Number);
  const norm=cs=>{const mr=Math.min(...cs.map(c=>c[0])),mc=Math.min(...cs.map(c=>c[1]));return cs.map(([r,c])=>[r-mr,c-mc]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])};
  const key=cs=>norm(cs).map(c=>c.join(',')).join(';');
  const rot=cs=>norm(cs.map(([r,c])=>[c,-r]));
  function connected(cs){const set=new Set(cs.map(c=>c.join(','))),seen=new Set([cs[0].join(',')]),st=[cs[0]];
    while(st.length){const[r,c]=st.pop();for(const[dr,dc]of D4){const k=(r+dr)+','+(c+dc);if(set.has(k)&&!seen.has(k)){seen.add(k);st.push([r+dr,c+dc])}}}
    return seen.size===set.size}
  const symmetric=cs=>{const k=key(cs);return[c=>[c[0],-c[1]],c=>[-c[0],c[1]],c=>[c[1],c[0]],c=>[-c[1],-c[0]]].some(f=>key(cs.map(f))===k)};
  function makeShape(){
    for(;;){
      const diag=sym&&rnd(3)===0,half=new Set([diag?'2,2':rnd(5)+',2']),target=sym?5+rnd(3):12+rnd(3);
      for(let t=0;t<300&&half.size<target;t++){
        const b=P([...half][rnd(half.size)]),d=D4[rnd(4)],r=b[0]+d[0],c=b[1]+d[1];
        if(r<0||r>5||c<0||c>(sym&&!diag?2:5)||(diag&&c>r))continue;half.add(r+','+c);
      }
      let cells=[...half].map(P);
      if(sym)cells=[...new Set([...cells,...cells.map(([r,c])=>diag?[c,r]:[r,5-c])].map(c=>c.join(',')))].map(P);
      if(cells.length>=10&&cells.length<=16&&connected(cells))return cells;
    }
  }
  function cut(cells){
    for(let a=0;a<60;a++){
      const left=new Set(cells.map(c=>c.join(','))),out=[];
      while(left.size){
        const start=[...left][rnd(left.size)],piece=[start],size=3+rnd(3);left.delete(start);
        for(let t=0;t<50&&piece.length<size;t++){const[r,c]=P(piece[rnd(piece.length)]),d=D4[rnd(4)],k=(r+d[0])+','+(c+d[1]);if(left.has(k)){left.delete(k);piece.push(k)}}
        out.push(piece.map(P));
      }
      if(out.length>=3&&out.length<=5&&out.every(p=>p.length>=3))return out;
    }
    return null;
  }
  function deal(){
    setNo++;let shape,parts;do{shape=makeShape();parts=cut(shape)}while(!parts);
    sil=sym?null:new Set(shape.map(([r,c])=>(r+1)+','+(c+1)));
    solP=shuffle(parts);pieces=solP.map((cs,k)=>{let c=norm(cs);for(let n=rnd(4);n>0;n--)c=rot(c);return{cells:c,pos:null,col:COLS[k]}});
    sel=-1;polyGame.last={parts,place,pieces};draw();
  }
  const abs=(p,pos)=>p.cells.map(([r,c])=>[pos[0]+r-p.cells[0][0],pos[1]+c-p.cells[0][1]]);
  function occ(){const m={};pieces.forEach((p,k)=>{if(p.pos)abs(p,p.pos).forEach(c=>{m[c.join(',')]=k})});return m}
  function place(k,r,c){
    const p=pieces[k],cs=abs(p,[r,c]),m=occ();
    if(cs.some(([rr,cc])=>rr<0||cc<0||rr>=B||cc>=B||m[rr+','+cc]!=null||(sil&&!sil.has(rr+','+cc)))){msg=sil?'Mảnh phải nằm gọn trong bóng và không đè lên mảnh khác.':'Mảnh bị tràn khỏi bàn hoặc đè lên mảnh khác.';sfx.bad();draw();return}
    p.pos=[r,c];sel=-1;msg='';sfx.tap();
    if(pieces.every(q=>q.pos)){
      const all=pieces.flatMap(q=>abs(q,q.pos));
      if(sil||(connected(all)&&symmetric(all))){
        sfx.good();if(setNo>=SETS){done=true;const t=Math.round((Date.now()-t0)/1000);clearInterval(iv);msg=`Xong ${SETS} bộ trong ${clock(t)}.`;ctx.record(t);draw()}else deal();return}
      msg='Đã đặt hết nhưng hình chưa liền khối hoặc chưa đối xứng.';
    }
    draw();
  }
  function tick(){status.textContent=done?msg:`Bộ ${setNo}/${SETS} · ${clock((Date.now()-t0)/1000)}`+(msg?' · '+msg:sel>=0?' · bấm một ô trên bàn để đặt mảnh đang chọn':' · chọn một mảnh')}
  function draw(){
    const m=occ(),kids=[];
    for(let r=0;r<B;r++)for(let c=0;c<B;c++){const k=m[r+','+c];
      kids.push(h('button',{type:'button',class:sil&&sil.has(r+','+c)?'sil':'','data-k':k,style:k!=null?'--pc:'+pieces[k].col:null,disabled:done,'aria-label':`Hàng ${r+1}, cột ${c+1}`+(k!=null?`, mảnh ${k+1}`:sil&&sil.has(r+','+c)?', thuộc bóng':''),
        onclick:()=>{if(k!=null){pieces[k].pos=null;sel=k;msg='';draw()}else if(sel>=0)place(sel,r,c)}}))}
    board.replaceChildren(...kids);
    tray.replaceChildren(...pieces.map((p,k)=>{
      if(p.pos)return null;const w=Math.max(...p.cells.map(c=>c[1]))+1,hh=Math.max(...p.cells.map(c=>c[0]))+1;
      const b=h('button',{type:'button','aria-pressed':String(sel===k),'aria-label':`Mảnh ${k+1}, ${p.cells.length} ô`,disabled:done,onclick:()=>{sel=sel===k?-1:k;msg='';draw()}});
      b.innerHTML=`<svg width="${w*16}" height="${hh*16}" viewBox="0 0 ${w*16} ${hh*16}" aria-hidden="true">${p.cells.map(([r,c])=>`<rect x="${c*16+1}" y="${r*16+1}" width="14" height="14" rx="3" fill="${p.col}"/>`).join('')}</svg>`;return b}).filter(Boolean));
    acts.replaceChildren(...(done?[btn('Chơi lại',start,true)]:[btn('Xoay mảnh',()=>{pieces[sel].cells=rot(pieces[sel].cells);draw()},true,sel<0),btn('Gỡ hết',()=>{pieces.forEach(p=>{p.pos=null});sel=-1;msg='';draw()},false,!pieces.some(p=>p.pos))]));
    tick();
  }
  function start(){clearInterval(iv);setNo=0;done=false;msg='';t0=Date.now();iv=setInterval(tick,500);deal()}
  ctx.answer=()=>{
    if(done)return null;const m={};solP.forEach((cs,k)=>cs.forEach(([r,c])=>{m[(r+1)+','+(c+1)]=k}));
    return[`Bộ ${setNo}: một cách xếp trên bàn 8 × 8. Mỗi màu là một mảnh, số trong ô là số thứ tự của mảnh; có mảnh phải xoay mới khớp.`,dqGrid(8,Array.from({length:64},(_,i)=>{const k=m[(i/8|0)+','+i%8];return k==null?{}:{bg:pieces[k].col,t:k+1}}))];
  };
  start();
  return()=>clearInterval(iv);
}

GAMES.push(
 {id:'thang-cat-khuc',name:'Thang cắt khúc',cat:'logic',players:'1 người',desc:'Cái thang bị cắt khúc rồi xáo tung lên. Mỗi số sẽ rơi xuống chữ nào?',rules:'Mỗi khúc là một cột dọc, có số ở đầu và chữ ở chân. Hãy ghép lại trong đầu theo thứ tự số, số 1 ngoài cùng bên trái; các thanh ngang màu vàng nối hai cột kề nhau. Từ mỗi số đi thẳng xuống, gặp thanh ngang thì sang cột bên cạnh rồi đi xuống tiếp. Nhập năm chữ cái mà số 1 đến 5 lần lượt rơi vào. Chơi 5 chiếc thang tính giờ; sai một lần cộng 5 giây.',rec:{type:'min',label:v=>clock(v)},mount:thangCatKhuc,icon:['#..#..#','####..#','#..#..#','#..####','#..#..#','####..#','#..#..#']},
 {id:'to-ong',name:'Tổ ong',cat:'logic',players:'1 người',desc:'Vẽ một vòng khép kín trên lưới tổ ong theo các con số.',rules:'Bấm vào cạnh của các ô lục giác để vẽ đường. Con số trong ô cho biết bao nhiêu trong sáu cạnh của ô thuộc về đường vẽ; ô không có số thì tùy ý. Tất cả các đoạn phải tạo thành đúng một vòng khép kín, không rẽ nhánh.',rec:{type:'count',label:v=>`giải ${v} bàn`},mount:toOng,icon:['..#.#..','.#.#.#.','#.#.#.#','.#.o.#.','#.#.#.#','.#.#.#.','..#.#..']},
 {id:'ghep-doi-xung',name:'Ghép đối xứng',cat:'logic',players:'1 người',desc:'Xếp hết các mảnh thành một hình liền khối và đối xứng.',rules:'Chọn một mảnh, xoay nếu cần, rồi bấm một ô trên bàn để đặt; ô bạn bấm là ô trên cùng bên trái của mảnh. Bấm vào mảnh đã đặt để nhấc lên. Được xoay nhưng không được lật mảnh. Hình cuối cùng phải dùng hết các mảnh, liền nhau theo cạnh và có một trục đối xứng (ngang, dọc hoặc chéo). Chơi ba bộ tính giờ.',rec:{type:'min',label:v=>clock(v)},mount:(r,c)=>polyGame(r,c,true),icon:['##...##','#.....#','#.....#','##.#.##','.#.#.#.','.#####.','...#...']},
 {id:'ghep-bong',name:'Ghép bóng',cat:'logic',players:'1 người',desc:'Lấp kín cái bóng bằng đúng bộ mảnh cho sẵn.',rules:'Vùng sáng màu trên bàn là cái bóng cần lấp. Chọn một mảnh, xoay nếu cần, rồi bấm một ô để đặt; ô bạn bấm là ô trên cùng bên trái của mảnh. Các mảnh phải nằm gọn trong bóng, không chồng lên nhau và phủ kín toàn bộ. Chơi ba cái bóng tính giờ.',rec:{type:'min',label:v=>clock(v)},mount:(r,c)=>polyGame(r,c,false),icon:['.###...','.#####.','###ooo.','#ooo##.','#o#####','.#####.','...##..']}
);
})();
