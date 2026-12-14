/* Đợt bảy: Tháp phương trình và Tháp chữ. Dùng h, rnd, shuffle, sfx, GAMES từ index.html. */
(function(){
const btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');

function thapPhuongTrinh(root,ctx){
  const ROUNDS=5,COL={n:'#4f9dff','+':'#ff6f61','-':'#2fc795','*':'#ff9838'},SYM={'+':'+','-':'−','*':'×'},NAME={n:'số','+':'cộng','-':'trừ','*':'nhân'};
  let towers,start0,target,par,moves,extra,round,sel,flip,done,msg;
  const status=h('p',{class:'status','aria-live':'polite'}),board=h('div',{class:'teq'}),acts=h('div',{class:'actions'});
  root.append(status,board,acts);
  const lab=b=>b.t==='n'?String(b.v):SYM[b.t]+b.v;
  function val(tw){
    const n=tw.length;if(!n||tw[n-1].t!=='n')return null;for(let i=0;i<n-1;i++)if(tw[i].t==='n')return null;
    let total=0,sign=1,term=tw[n-1].v;
    for(let i=n-2;i>=0;i--){const b=tw[i];if(b.t==='*')term*=b.v;else{total+=sign*term;sign=b.t==='+'?1:-1;term=b.v}}
    return total+sign*term;
  }
  const key=ts=>ts.map(t=>t.map(b=>b.id).join(',')).join('|');
  function nexts(ts){
    const out=[];
    for(let a=0;a<4;a++)for(let k=1;k<=ts[a].length;k++)for(let f=0;f<(k>1?2:1);f++)for(let b=0;b<4;b++){
      if(a===b)continue;const grp=ts[a].slice(ts[a].length-k);if(f)grp.reverse();
      const n=ts.slice();n[a]=ts[a].slice(0,ts[a].length-k);n[b]=ts[b].concat(grp);out.push(n)}
    return out;
  }
  function plan(){
    const seen=new Set([key(towers)]),found={};let fr=[towers];
    const note=(ts,d)=>ts.forEach(t=>{if(t.length>=3){const v=val(t);if(v!=null&&v>=0&&v<=60){const k=v+'@'+t.length;if(!(k in found))found[k]=d}}});
    note(towers,0);
    for(let d=1;d<=3;d++){const nf=[];for(const s of fr)for(const n of nexts(s)){const k=key(n);if(seen.has(k))continue;seen.add(k);note(n,d);nf.push(n)}fr=nf}
    return found;
  }
  function newRound(){
    for(let tries=0;;tries++){
      const found=plan();let pool=[];
      for(const d of[3,2,1]){pool=Object.keys(found).filter(k=>found[k]===d);if(pool.length)break}
      if(pool.length){const k=pool[rnd(pool.length)].split('@');target={v:+k[0],h:+k[1]};par=found[k.join('@')];break}
      scatter();
    }
    start0=towers.map(t=>t.slice());moves=0;sel=null;flip=false;msg='';draw();
  }
  function scatter(){
    const blocks=[];let id=0;
    for(let k=0;k<3;k++)blocks.push({id:id++,t:'n',v:1+rnd(9)});
    for(const t of['+','+','-','-'])blocks.push({id:id++,t,v:1+rnd(9)});
    for(let k=0;k<2;k++)blocks.push({id:id++,t:'*',v:2+rnd(3)});
    towers=[[],[],[],[]];shuffle(blocks).forEach(b=>towers[rnd(4)].push(b));
  }
  function move(to){
    const from=sel.a,grp=towers[from].slice(sel.i);if(flip)grp.reverse();
    towers=towers.map((t,k)=>k===from?t.slice(0,sel.i):k===to?t.concat(grp):t);moves++;sel=null;flip=false;sfx.tap();
    if(towers.some(t=>t.length===target.h&&val(t)===target.v)){
      extra+=Math.max(0,moves-par);sfx.good();
      if(round>=ROUNDS){done=true;msg=`Xong ${ROUNDS} vòng, dùng nhiều hơn mức tối ưu tổng cộng ${extra} nước.`;ctx.record(extra);draw();return}
      round++;msg='Đạt mục tiêu.';newRound();return;
    }
    draw();
  }
  function draw(){
    board.replaceChildren(...towers.map((t,a)=>{
      const v=val(t),col=h('div',{class:'teq-col'});
      col.append(h('div',{class:'teq-stack'},t.map((b,i)=>h('button',{type:'button',class:sel&&sel.a===a&&i>=sel.i?'on':'',style:'--pc:'+COL[b.t],disabled:done,'aria-label':`Tháp ${a+1}, khối ${NAME[b.t]} ${b.v}, tầng ${i+1}`,onclick:()=>{sel=sel&&sel.a===a&&sel.i===i?null:{a,i};flip=false;draw()}},lab(b)))),
        h('span',{class:'note'},t.length?(v==null?'chưa thành phép tính':'= '+v):'trống'),
        btn('Đặt vào đây',()=>move(a),false,done||!sel||sel.a===a));
      return col}));
    status.textContent=done?msg:`Vòng ${round}/${ROUNDS}: dựng một tháp cao đúng ${target.h} khối có giá trị ${target.v}. Mức tối ưu là ${par} nước, bạn đã đi ${moves}.`+(msg?' '+msg:'')+(sel?` Đang cầm ${towers[sel.a].length-sel.i} khối trên cùng của tháp ${sel.a+1}${flip?', đã lật ngược':''}.`:' Bấm một khối để cầm nó cùng các khối phía trên.');
    acts.replaceChildren(...(done?[btn('Chơi lại',start,true)]:[btn(flip?'Bỏ lật':'Lật ngược nhóm đang cầm',()=>{flip=!flip;draw()},false,!sel||towers[sel.a].length-sel.i<2),btn('Xếp lại như đầu vòng',()=>{towers=start0.map(t=>t.slice());sel=null;flip=false;draw()},false,!moves)]));
  }
  function start(){round=1;extra=0;done=false;scatter();newRound()}
  /* tìm đường ngắn nhất (tối đa 3 nước) từ một thế xếp tới mục tiêu, kèm danh sách nước đi */
  function route(from){
    const goal=ts=>ts.some(t=>t.length===target.h&&val(t)===target.v);if(goal(from))return[];
    const seen=new Set([key(from)]);let fr=[{ts:from,mv:[]}];
    for(let d=1;d<=3;d++){const nf=[];
      for(const s of fr){const ts=s.ts;
        for(let a=0;a<4;a++)for(let k=1;k<=ts[a].length;k++)for(let f=0;f<(k>1?2:1);f++)for(let b=0;b<4;b++){
          if(a===b)continue;const grp=ts[a].slice(ts[a].length-k);if(f)grp.reverse();
          const n=ts.slice();n[a]=ts[a].slice(0,ts[a].length-k);n[b]=ts[b].concat(grp);const kk=key(n);if(seen.has(kk))continue;seen.add(kk);
          const mv=s.mv.concat([{a,b,k,f,top:ts[a][ts[a].length-k]}]);if(goal(n))return mv;nf.push({ts:n,mv})}}
      fr=nf}
    return null;
  }
  const solve=dqMemo(()=>round+'|'+key(towers)+'|'+target.v+'@'+target.h,()=>{let r=route(towers),reset=false;if(!r){r=route(start0);reset=true}return{r,reset}});
  ctx.answer=()=>{
    if(done)return null;const{r,reset}=solve();if(!r)return null;
    const say=m=>`Ở tháp ${m.a+1}, bấm khối ${lab(m.top)} để cầm ${m.k} khối trên cùng`+(m.f?', bấm "Lật ngược nhóm đang cầm"':'')+`, rồi bấm "Đặt vào đây" ở tháp ${m.b+1}.`;
    return[reset?'Từ thế xếp này cần hơn 3 nước. Bấm "Xếp lại như đầu vòng" rồi làm lần lượt:':`Làm lần lượt ${r.length} nước:`,h('ol',null,r.map(m=>h('li',null,say(m))))];
  };
  start();
}

function thapChu(root,ctx){
  const THEMES=[['Trái cây',['cam','xoài','mít','ổi','nho','táo','lê','dừa','chanh','bưởi','mận','đào','na','vải','nhãn','chuối','dâu','me','sung','quýt']],
   ['Con vật',['mèo','chó','gà','vịt','bò','trâu','lợn','dê','ngựa','hổ','voi','khỉ','rắn','cá','tôm','cua','ong','kiến','chim','thỏ']],
   ['Màu sắc',['đỏ','cam','vàng','lục','lam','tím','hồng','nâu','đen','trắng','xám','be','bạc','xanh','chàm']],
   ['Trong bếp',['nồi','chảo','dao','thớt','bát','đĩa','đũa','thìa','muôi','rổ','rá','ấm','chén','ly','lò','bếp','mâm','hũ','vung','kéo']]],ROUNDS=3;
  let order,theme,list,cubes,pick,found,round,t0,penalty,done,msg,iv;
  const status=h('p',{class:'status','aria-live':'polite'}),tower=h('div',{class:'wt'}),made=h('p',{class:'note'}),acts=h('div',{class:'actions'});
  root.append(status,tower,made,acts);
  const elapsed=()=>(Date.now()-t0)/1000+penalty;
  function deal(){
    const T=THEMES[order[round-1]];theme=T[0];list=T[1].map(w=>w.normalize('NFC'));
    cubes=shuffle(shuffle(list.slice()).slice(0,5).flatMap(w=>Array.from(w))).map(ch=>({ch,used:false}));pick=[];found=[];msg='';draw();
  }
  function tick(){status.textContent=done?msg:`Tháp ${round}/${ROUNDS} · chủ đề: ${theme} · ${clock(elapsed())}`+(msg?' · '+msg:'')+'. Bấm các khối theo thứ tự để ghép thành một từ thuộc chủ đề.'}
  function make(){
    const w=pick.map(i=>cubes[i].ch).join('');
    if(!list.includes(w)||found.includes(w)){penalty+=5;msg=found.includes(w)?`Từ "${w}" đã dùng rồi, +5 giây`:`"${w}" không nằm trong chủ đề, +5 giây`;pick=[];sfx.bad();draw();return}
    pick.forEach(i=>{cubes[i].used=true});found.push(w);pick=[];msg='';sfx.good();
    if(cubes.every(c=>c.used)){
      if(round>=ROUNDS){done=true;const t=Math.round(elapsed());clearInterval(iv);msg=`Dỡ xong ${ROUNDS} tháp trong ${clock(t)}, đã tính giây phạt.`;ctx.record(t);draw();return}
      round++;deal();return;
    }
    draw();
  }
  function draw(){
    tower.replaceChildren(...(done?[]:cubes.map((c,i)=>h('button',{type:'button',disabled:c.used,'aria-pressed':String(pick.includes(i)),'aria-label':'Khối chữ '+c.ch+(c.used?', đã dùng':''),
      onclick:()=>{const k=pick.indexOf(i);if(k>=0)pick.splice(k,1);else pick.push(i);sfx.tap();draw()}},c.ch.toUpperCase()))));
    made.textContent=done?'':'Đang ghép: '+(pick.map(i=>cubes[i].ch).join('')||'chưa có')+' · đã ghép: '+(found.join(', ')||'chưa có')+` · còn ${cubes.filter(c=>!c.used).length} khối`;
    acts.replaceChildren(...(done?[btn('Chơi lại',start,true)]:[btn('Ghép từ này',make,true,pick.length<2),btn('Bỏ chọn',()=>{pick=[];draw()},false,!pick.length),btn('Dựng lại tháp',()=>{cubes.forEach(c=>{c.used=false});found=[];pick=[];msg='';draw()},false,!found.length)]));
    tick();
  }
  function start(){clearInterval(iv);order=shuffle([0,1,2,3]);round=1;penalty=0;done=false;t0=Date.now();iv=setInterval(tick,500);deal()}
  /* tìm một nhóm từ trong chủ đề dùng vừa hết các khối còn lại */
  const solve=dqMemo(()=>round+'|'+cubes.map(c=>c.ch+(c.used?1:0)).join('')+'|'+found.join(),()=>{
    const need={};let left=0;cubes.forEach(c=>{if(!c.used){need[c.ch]=(need[c.ch]||0)+1;left++}});
    const words=list.filter(w=>!found.includes(w)),out=[];
    const go=s=>{if(!left)return true;
      for(let i=s;i<words.length;i++){const cs=Array.from(words[i]),cnt={};cs.forEach(ch=>{cnt[ch]=(cnt[ch]||0)+1});
        if(Object.keys(cnt).some(ch=>(need[ch]||0)<cnt[ch]))continue;
        cs.forEach(ch=>{need[ch]--});left-=cs.length;out.push(words[i]);if(go(i+1))return true;out.pop();left+=cs.length;cs.forEach(ch=>{need[ch]++})}
      return false};
    return go(0)?out.slice():null});
  ctx.answer=()=>{if(done)return null;const r=solve();return r?`Chủ đề ${theme}: các từ ghép vừa hết những khối còn lại là `+r.join(', ')+'.':'Với các khối còn lại thì không dỡ hết tháp được nữa. Bấm "Dựng lại tháp", đáp án sẽ hiện lại.'};
  start();
  return()=>clearInterval(iv);
}

GAMES.push(
 {id:'thap-phuong-trinh',name:'Tháp phương trình',cat:'logic',players:'1 người',desc:'Bê từng chồng khối qua lại giữa bốn tháp để dựng đúng phép tính đề ra.',rules:'Có bốn tháp khối: khối xanh lam là số, đỏ là cộng, lục là trừ, cam là nhân. Một tháp đọc từ trên xuống thành phép tính khi khối trên cùng là số và mọi khối bên dưới là phép toán; nhân làm trước cộng trừ. Mỗi vòng có một mục tiêu gồm giá trị và chiều cao tháp. Mỗi nước đi, bạn nhấc một nhóm khối trên cùng của một tháp, có thể lật ngược thứ tự cả nhóm, rồi đặt lên tháp khác. Các tháp giữ nguyên sang vòng sau. Chơi 5 vòng; kết quả là số nước bạn dùng nhiều hơn mức tối ưu. Bản một người này bỏ phần gọi số nước để tranh lượt của trò gốc.',rec:{type:'min',label:v=>`thừa ${v} nước`},mount:thapPhuongTrinh,icon:['...#...','..o#o..','..o#o..','.oo#oo.','.oo#oo.','ooo#ooo','#######']},
 {id:'thap-chu',name:'Tháp chữ',cat:'logic',players:'1 người',desc:'Dỡ tháp khối chữ thành các từ cùng chủ đề, không thừa khối nào.',rules:'Bạn nhận một tháp khối chữ và một chủ đề. Hãy ghép các khối thành những từ thuộc chủ đề đó sao cho mỗi khối được dùng đúng một lần. Mỗi tháp được dựng từ năm từ. Ghép sai từ bị cộng 5 giây; nếu bí, bạn có thể dựng lại tháp để ghép theo cách khác. Chơi ba tháp tính giờ. Danh sách từ của mỗi chủ đề do bản này tự soạn.',rec:{type:'min',label:v=>clock(v)},mount:thapChu,icon:['..###..','..#o#..','.#####.','.#o#o#.','#######','#o#o#o#','#######']}
);
})();
