/* Đợt ba: trò đố và trí nhớ. Dùng h, rnd, shuffle, sfx, dqQuiz, GAMES từ index.html và games-logic.js. */
(function(){
const btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);

function denGiaoThong(root,ctx){
  const KEYS=['1','2','3','4','5','6','7','8','9','0','+','−','×','÷','='],NAME={g:'đúng chỗ',y:'có nhưng sai chỗ',r:'không có'};
  let secret,rows,cur,done,msg;
  const status=h('p',{class:'status','aria-live':'polite'}),grid=h('div',{class:'eq'}),keys=h('div',{class:'keys'}),acts=h('div',{class:'actions'});
  root.append(status,grid,keys,acts);
  function gen(){
    const r=(a,b)=>a+rnd(b-a+1);
    for(;;){
      const f=rnd(7);let s;
      if(f===0){const a=r(10,99),b=r(10,99);s=`${a}+${b}=${a+b}`}
      else if(f===1){const b=r(10,99),c=r(10,99);s=`${b+c}−${b}=${c}`}
      else if(f===2){const a=r(10,31),b=r(10,31);s=`${a}×${b}=${a*b}`}
      else if(f===3){const b=r(10,49),c=r(10,49);s=`${b*c}÷${b}=${c}`}
      else if(f===4){const a=r(100,989),b=r(1,9);s=`${a}+${b}=${a+b}`}
      else if(f===5){const a=r(12,30),b=r(2,4),c=r(1,9);s=`${a}×${b}+${c}=${a*b+c}`}
      else{const a=r(10,60),b=r(2,6),c=r(2,6);s=`${a}+${b}×${c}=${a+b*c}`}
      if(s.length===9)return s;
    }
  }
  function marks(g){
    const res=Array(9).fill('r'),pool={};
    for(let i=0;i<9;i++){if(g[i]===secret[i])res[i]='g';else pool[secret[i]]=(pool[secret[i]]||0)+1}
    for(let i=0;i<9;i++)if(res[i]!=='g'&&pool[g[i]]){res[i]='y';pool[g[i]]--}
    return res;
  }
  function fresh(){secret=gen();rows=[];cur='';done=false;msg='';draw()}
  function type(k){if(done)return;if(k==='⌫')cur=cur.slice(0,-1);else if(cur.length<9)cur+=k;draw()}
  function submit(){
    if(done||cur.length<9)return;
    const m=marks(cur);rows.push({g:cur,m});
    if(cur===secret){done=true;msg=`Giải được sau ${rows.length} lần đoán.`;ctx.record(rows.length);sfx.good()}else sfx.tap();
    cur='';draw();
  }
  function draw(){
    const best={},rank={r:1,y:2,g:3};
    rows.forEach(rw=>[...rw.g].forEach((ch,i)=>{if(!best[ch]||rank[rw.m[i]]>rank[best[ch]])best[ch]=rw.m[i]}));
    const line=(chars,m)=>h('div',null,Array.from({length:9},(_,i)=>h('span',{class:m?m[i]:'','aria-label':chars[i]?chars[i]+(m?': '+NAME[m[i]]:''):'trống'},chars[i]||'')));
    grid.replaceChildren(...rows.slice(-8).map(rw=>line(rw.g,rw.m)),...(done?[]:[line(cur)]));
    keys.replaceChildren(...KEYS.map(k=>h('button',{type:'button',class:best[k]||'',disabled:done,onclick:()=>type(k)},k)),h('button',{type:'button',disabled:done,'aria-label':'Xóa ký tự',onclick:()=>type('⌫')},'⌫'));
    acts.replaceChildren(btn('Đoán',submit,true,done||cur.length<9),btn('Chịu thua',()=>{done=true;msg='Phương trình là '+secret+'.';draw()},false,done),btn('Bài mới',fresh,done));
    status.textContent=msg||`Lần đoán ${rows.length+1}: nhập đủ 9 ô rồi bấm Đoán. Xanh là đúng chỗ, vàng là sai chỗ, đỏ là không có.`;
  }
  const onKey=e=>{
    if(e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey)return;
    const k={'*':'×','x':'×','/':'÷','-':'−'}[e.key]||e.key;
    if(KEYS.includes(k)){type(k);e.preventDefault()}else if(e.key==='Backspace'){type('⌫');e.preventDefault()}else if(e.key==='Enter'&&cur.length===9){submit();e.preventDefault()}
  };
  document.addEventListener('keydown',onKey);
  ctx.answer=()=>'Phương trình cần tìm: '+secret;
  fresh();
  return()=>document.removeEventListener('keydown',onKey);
}

function hangRao(root,ctx){
  const N=5,S=52,P=18,W=N*S+2*P,D4=[[1,0],[-1,0],[0,1],[0,-1]];
  let clue,shown,on,won,sol;
  const status=h('p',{class:'status','aria-live':'polite'}),board=h('div'),acts=h('div',{class:'actions'});
  root.append(status,board,acts);
  const cell=(R,r,c)=>r>=0&&c>=0&&r<N&&c<N&&R[r*N+c];
  function okRegion(R){
    for(let r=1;r<N;r++)for(let c=1;c<N;c++){const a=cell(R,r-1,c-1),b=cell(R,r-1,c),d=cell(R,r,c-1),e=cell(R,r,c);if((a&&e&&!b&&!d)||(b&&d&&!a&&!e))return false}
    const M=N+2,seen=Array(M*M).fill(false),st=[0];seen[0]=true;let out=1;
    while(st.length){const k=st.pop(),x=k%M,y=k/M|0;for(const[dx,dy]of D4){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=M||ny>=M)continue;const j=ny*M+nx;if(seen[j]||cell(R,ny-1,nx-1))continue;seen[j]=true;out++;st.push(j)}}
    return out===M*M-R.filter(Boolean).length;
  }
  function fresh(){
    let R,size;
    do{
      R=Array(N*N).fill(false);R[rnd(N*N)]=true;size=1;const target=10+rnd(6);
      for(let t=0;t<500&&size<target;t++){
        const i=rnd(N*N);if(R[i])continue;const x=i%N,y=i/N|0;
        if(!D4.some(([dx,dy])=>cell(R,y+dy,x+dx)))continue;
        R[i]=true;if(okRegion(R))size++;else R[i]=false;
      }
    }while(size<9);
    clue=[];for(let r=0;r<N;r++)for(let c=0;c<N;c++){const m=cell(R,r,c);clue.push([cell(R,r-1,c),cell(R,r+1,c),cell(R,r,c-1),cell(R,r,c+1)].filter(v=>v!==m).length)}
    sol=R;shown=clue.map(()=>Math.random()<.62);on=new Set();won=false;draw();
  }
  const cnt=(r,c)=>[`h,${r},${c}`,`h,${r+1},${c}`,`v,${r},${c}`,`v,${r},${c+1}`].filter(k=>on.has(k)).length;
  function solved(){
    if(!on.size)return false;
    for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(shown[r*N+c]&&cnt(r,c)!==clue[r*N+c])return false;
    const adj={};
    for(const k of on){const[t,r,c]=k.split(','),a=r+','+c,b=t==='h'?r+','+(+c+1):(+r+1)+','+c;(adj[a]=adj[a]||[]).push(b);(adj[b]=adj[b]||[]).push(a)}
    const vs=Object.keys(adj);if(vs.some(v=>adj[v].length!==2))return false;
    const seen=new Set([vs[0]]),st=[vs[0]];while(st.length)for(const n of adj[st.pop()])if(!seen.has(n)){seen.add(n);st.push(n)}
    return seen.size===vs.length;
  }
  function toggle(k){if(won)return;if(on.has(k))on.delete(k);else on.add(k);if(solved()){won=true;ctx.record();sfx.good()}else sfx.tap();draw(k)}
  function draw(focusKey){
    let hit='',lit='',rest='';
    const edge=(k,x1,y1,x2,y2,label)=>{hit+=`<line class="hit" data-e="${k}" tabindex="0" role="button" aria-pressed="${on.has(k)}" aria-label="${label}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;if(on.has(k))lit+=`<line class="on" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`};
    for(let r=0;r<=N;r++)for(let c=0;c<N;c++)edge(`h,${r},${c}`,P+c*S,P+r*S,P+(c+1)*S,P+r*S,`Cạnh ngang, hàng ${r+1}, cột ${c+1}`);
    for(let r=0;r<N;r++)for(let c=0;c<=N;c++)edge(`v,${r},${c}`,P+c*S,P+r*S,P+c*S,P+(r+1)*S,`Cạnh dọc, hàng ${r+1}, cột ${c+1}`);
    for(let r=0;r<=N;r++)for(let c=0;c<=N;c++)rest+=`<circle cx="${P+c*S}" cy="${P+r*S}" r="3" fill="#7a6894"/>`;
    for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(shown[r*N+c]){const k=cnt(r,c),v=clue[r*N+c];rest+=`<text class="${k===v?'ok':k>v?'bad':''}" x="${P+c*S+S/2}" y="${P+r*S+S/2}">${v}</text>`}
    board.innerHTML=`<svg class="sl" viewBox="0 0 ${W} ${W}" role="group" aria-label="Lưới hàng rào">${hit}${lit}${rest}</svg>`;
    if(focusKey){const el=board.querySelector(`[data-e="${focusKey}"]`);if(el)el.focus()}
    status.textContent=won?'Hàng rào đã khép kín và khớp mọi con số.':'Bấm vào khoảng giữa hai chấm để vẽ hoặc xóa một đoạn rào.';
    acts.replaceChildren(btn('Xóa hết',()=>{on.clear();draw()},false,won||!on.size),btn('Bàn mới',fresh,won));
  }
  board.addEventListener('click',e=>{if(e.target.dataset&&e.target.dataset.e)toggle(e.target.dataset.e)});
  board.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset&&e.target.dataset.e){e.preventDefault();toggle(e.target.dataset.e)}});
  ctx.answer=()=>{
    const s=30,p=8,w=N*s+2*p;let d='',dots='';
    for(let r=0;r<N;r++)for(let c=0;c<N;c++){if(!sol[r*N+c])continue;const x=p+c*s,y=p+r*s;
      if(!cell(sol,r-1,c))d+=`M${x} ${y}h${s}`;if(!cell(sol,r+1,c))d+=`M${x} ${y+s}h${s}`;if(!cell(sol,r,c-1))d+=`M${x} ${y}v${s}`;if(!cell(sol,r,c+1))d+=`M${x+s} ${y}v${s}`}
    for(let r=0;r<=N;r++)for(let c=0;c<=N;c++)dots+=`<circle cx="${p+c*s}" cy="${p+r*s}" r="2" fill="#7a6894"/>`;
    const n=h('div');n.innerHTML=`<svg viewBox="0 0 ${w} ${w}" width="${w}" role="img" aria-label="Hàng rào đáp án"><path d="${d}" fill="none" stroke="#ff8a3d" stroke-width="4" stroke-linecap="round"/>${dots}</svg>`;
    return['Một hàng rào khép kín khớp mọi con số:',n];
  };
  fresh();
}

function lopDiem(root,ctx){
  const D=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'],TOTAL=5;
  const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  let idx,ans,firstTry,right,t0,penalty,done,msg,iv;
  const status=h('p',{class:'status','aria-live':'polite'}),stage=h('div',{class:'layers'}),acts=h('div',{class:'actions'});
  root.append(status,stage,acts);
  const elapsed=()=>(Date.now()-t0)/1000+penalty;
  function tick(){status.textContent=done?msg:`Bài ${idx}/${TOTAL} · ${clock(elapsed())}`+(msg?' · '+msg:'')+'. Chồng các lớp xanh rồi tắt các chấm bị lớp hồng che: số có hai chữ số nào hiện ra?'}
  function deal(){
    idx++;firstTry=true;ans=10+rnd(90);const T=Array(35).fill(false),n=idx+1;
    [Math.floor(ans/10),ans%10].forEach((d,k)=>{for(let r=0;r<5;r++)for(let c=0;c<3;c++)if(D[d][r*3+c]==='1')T[r*7+c+k*4]=true});
    const U=T.map(v=>v||Math.random()<.4),spread=mask=>{const cs=Array.from({length:n},()=>Array(35).fill(false));mask.forEach((v,i)=>{if(v){cs[rnd(n)][i]=true;if(Math.random()<.3)cs[rnd(n)][i]=true}});return cs};
    const blue=spread(U),pink=spread(U.map((v,i)=>v&&!T[i]));
    pink.forEach(c=>U.forEach((v,i)=>{if(!v&&Math.random()<.22)c[i]=true}));
    const card=(lay,isPink,k)=>h('div',{class:'layer'},h('div',{class:'wide',style:'--pc:'+(isPink?'#ef5fae':'#4f9dff'),role:'img','aria-label':`Lớp ${isPink?'hồng':'xanh'} ${k+1}: `+lay.map(v=>v?'1':'0').join('').replace(/(.{7})/g,'$1 ')},lay.map(v=>h('i',{class:v?'on':''}))),(isPink?'hồng ':'xanh ')+(k+1));
    stage.replaceChildren(...blue.map((l,k)=>card(l,false,k)),...pink.map((l,k)=>card(l,true,k)));
    acts.replaceChildren(askNumber('ld-so','Số có hai chữ số',v=>{
      if(v===ans){if(firstTry)right++;sfx.good();msg='';if(idx>=TOTAL){done=true;clearInterval(iv);msg=`Xong ${TOTAL} bài trong ${clock(Math.round(elapsed()))}, đúng ngay lần đầu ${right}/${TOTAL} bài.`;ctx.record(right);stage.replaceChildren();acts.replaceChildren(h('button',{class:'btn primary',type:'button',onclick:start},'Chơi lại'));tick()}else deal()}
      else{firstTry=false;penalty+=5;msg='Chưa đúng, +5 giây';sfx.bad();tick()}
    },{min:10,max:99}));
    tick();
  }
  function start(){clearInterval(iv);idx=0;right=0;penalty=0;done=false;msg='';t0=Date.now();iv=setInterval(tick,500);deal()}
  ctx.answer=()=>done?null:`Số cần tìm ở bài ${idx}: ${ans}`;
  start();
  return()=>clearInterval(iv);
}

function manhKyUc(root,ctx){
  const SH=['hình tròn','hình vuông','hình tam giác','ngôi sao','hình thoi'],CN=['đỏ','vàng','lục','lam','tím'],CC=['#ff6f61','#ffb703','#2fc795','#4f9dff','#a17bf7'];
  const POS=['trên trái','trên giữa','trên phải','giữa trái','chính giữa','giữa phải','dưới trái','dưới giữa','dưới phải'],STUDY=20,QN=10;
  const SVG=['<circle cx="20" cy="20" r="16"/>','<rect x="5" y="5" width="30" height="30" rx="2"/>','<polygon points="20,4 37,35 3,35"/>','<polygon points="20,3 24.7,14.5 37.1,15.4 27.6,23.5 30.6,35.6 20,29 9.4,35.6 12.4,23.5 2.9,15.4 15.3,14.5"/>','<polygon points="20,3 36,20 20,37 4,20"/>'];
  let cells,phase,left,iv,qi,q,asked,msg;
  const status=h('p',{class:'status','aria-live':'polite'}),scene=h('div',{class:'scene'}),opts=h('div',{class:'opts'}),acts=h('div',{class:'actions'});
  root.append(status,scene,opts,acts);
  function start(){
    clearInterval(iv);cells=Array(9).fill(null);shuffle([0,1,2,3,4,5,6,7,8]).slice(0,7).forEach(i=>{cells[i]={s:rnd(5),c:rnd(5)}});
    phase='study';left=STUDY;qi=0;asked=new Set();msg='';iv=setInterval(()=>{left--;if(left<=0)begin();else draw()},1000);draw();
  }
  function begin(){clearInterval(iv);phase='ask';nextQ()}
  function makeQ(){
    const filled=[],empty=[];cells.forEach((c,i)=>(c?filled:empty).push(i));
    const nums=n=>[n,...shuffle([0,1,2,3,4,5].filter(x=>x!==n)).slice(0,3)].sort((a,b)=>a-b).map(String);
    const words=(list,k)=>shuffle([k,...shuffle([0,1,2,3,4].filter(x=>x!==k)).slice(0,3)]).map(x=>list[x]);
    const t=rnd(5),i=filled[rnd(filled.length)],k=rnd(5);
    if(t===0)return{key:'s'+i,text:`Ô ${POS[i]} có hình gì?`,opts:words(SH,cells[i].s),ans:SH[cells[i].s]};
    if(t===1)return{key:'c'+i,text:`Hình ở ô ${POS[i]} màu gì?`,opts:words(CN,cells[i].c),ans:CN[cells[i].c]};
    if(t===2){const n=filled.filter(j=>cells[j].c===k).length;return{key:'nc'+k,text:`Có bao nhiêu hình màu ${CN[k]}?`,opts:nums(n),ans:String(n)}}
    if(t===3){const n=filled.filter(j=>cells[j].s===k).length;return{key:'ns'+k,text:`Có bao nhiêu ${SH[k]}?`,opts:nums(n),ans:String(n)}}
    const e=empty[rnd(empty.length)];return{key:'e',text:'Ô nào trong các ô này để trống?',opts:shuffle([e,...shuffle(filled.slice()).slice(0,3)]).map(j=>POS[j]),ans:POS[e]};
  }
  function nextQ(){let g=0;do{q=makeQ()}while(asked.has(q.key)&&g++<60);asked.add(q.key);draw()}
  function answer(o){
    if(o===q.ans){qi++;ctx.record(qi);sfx.good();if(qi>=QN){phase='end';msg='Trả lời đúng cả 10 câu.';draw()}else nextQ()}
    else{phase='end';msg=`Sai ở câu ${qi+1}: đáp án là ${q.ans}. Bạn trả lời đúng ${qi}/10 câu.`;sfx.bad();draw()}
  }
  function draw(){
    scene.hidden=phase==='ask';
    scene.replaceChildren(...cells.map((c,i)=>{const sp=h('span',{role:'img','aria-label':`Ô ${POS[i]}: `+(c?`${SH[c.s]} màu ${CN[c.c]}`:'trống')});if(c)sp.innerHTML=`<svg viewBox="0 0 40 40" aria-hidden="true" fill="${CC[c.c]}">${SVG[c.s]}</svg>`;return sp}));
    opts.replaceChildren(...(phase==='ask'?q.opts.map(o=>btn(o,()=>answer(o))):[]));
    status.textContent=phase==='study'?`Ghi nhớ bức tranh · còn ${left} giây`:phase==='ask'?`Câu ${qi+1}/${QN}: ${q.text}`:msg;
    acts.replaceChildren(...(phase==='study'?[btn('Tôi nhớ rồi',begin)]:phase==='end'?[btn('Chơi lại',start,true)]:[]));
  }
  ctx.answer=()=>phase==='ask'?`Đáp án câu ${qi+1}: ${q.ans}`:phase==='study'?'Bức tranh đang hiện sẵn. Sang phần hỏi, đáp án từng câu sẽ hiện ở đây.':null;
  start();
  return()=>clearInterval(iv);
}

const FLAGS=[['Pháp','v','#0055a4,#fff,#ef4135'],['Ý','v','#009246,#fff,#ce2b37'],['Bỉ','v','#000,#fdda24,#ef3340'],['Ireland','v','#169b62,#fff,#ff883e'],['Romania','v','#002b7f,#fcd116,#ce1126'],['Chad','v','#002664,#fecb00,#c60c30'],['Mali','v','#14b53a,#fcd116,#ce1126'],['Guinea','v','#ce1126,#fcd116,#009460'],['Nigeria','v','#008751,#fff,#008751'],['Bờ Biển Ngà','v','#f77f00,#fff,#009e60'],['Peru','v','#d91023,#fff,#d91023'],
 ['Đức','h','#000,#dd0000,#ffce00'],['Hà Lan','h','#ae1c28,#fff,#21468b'],['Nga','h','#fff,#0039a6,#d52b1e'],['Hungary','h','#ce2939,#fff,#477050'],['Bulgaria','h','#fff,#00966e,#d62612'],['Estonia','h','#0072ce,#000,#fff'],['Litva','h','#fdb913,#006a44,#c1272d'],['Áo','h','#ed2939,#fff,#ed2939'],['Yemen','h','#ce1126,#fff,#000'],['Armenia','h','#d90012,#0033a0,#f2a800'],['Sierra Leone','h','#1eb53a,#fff,#0072c6'],['Gabon','h','#009e60,#fcd116,#3a75c4'],['Bolivia','h','#d52b1e,#f9e300,#007934'],['Luxembourg','h','#ed2939,#fff,#00a1de'],['Ba Lan','h','#fff,#dc143c'],['Indonesia','h','#ff0000,#fff'],['Ukraine','h','#0057b7,#ffd700'],
 ['Nhật Bản','c','#fff,#bc002d,15'],['Bangladesh','c','#006a4e,#f42a41,13.5'],['Palau','c','#4aadd6,#ffde00,13.5'],['Việt Nam','s','#da251d,#ffff00'],['Somalia','s','#4189dd,#fff']];
const STAR=Array.from({length:10},(_,k)=>{const a=(-90+k*36)*Math.PI/180,r=k%2?2.2:5.8;return(15+r*Math.cos(a)).toFixed(2)+','+(10+r*Math.sin(a)).toFixed(2)}).join(' ');
function flagSVG(f,cls){
  const t=f[1],c=f[2].split(',');let s='';
  if(t==='v')c.forEach((col,i)=>{s+=`<rect x="${i*30/c.length}" width="${30/c.length}" height="20" fill="${col}"/>`});
  else if(t==='h')c.forEach((col,i)=>{s+=`<rect y="${i*20/c.length}" width="30" height="${20/c.length}" fill="${col}"/>`});
  else if(t==='c')s=`<rect width="30" height="20" fill="${c[0]}"/><circle cx="${c[2]}" cy="10" r="6" fill="${c[1]}"/>`;
  else s=`<rect width="30" height="20" fill="${c[0]}"/><polygon points="${STAR}" fill="${c[1]}"/>`;
  return `<svg${cls?` class="${cls}"`:''} viewBox="0 0 30 20" aria-hidden="true">${s}<rect width="30" height="20" fill="none" stroke="#0b0e17" stroke-opacity=".35" stroke-width=".6"/></svg>`;
}
function coCacNuoc(root,ctx){
  const ROUNDS=3;
  let round,score,shown,answers,grid,marks,phase,tick,iv,msg;
  const status=h('p',{class:'status','aria-live':'polite'}),one=h('div'),flags=h('div',{class:'flags'}),acts=h('div',{class:'actions'});
  root.append(status,one,flags,acts);
  function start(){round=0;score=0;next()}
  function next(){
    clearInterval(iv);if(round>=ROUNDS){phase='end';ctx.record(score);draw();return}
    round++;const pool=shuffle(FLAGS.map((_,i)=>i));shown=pool.slice(0,10);answers=shuffle(shown.slice()).slice(0,5);grid=shuffle([...answers,...pool.slice(10,30)]);
    marks=[];phase='show';tick=0;iv=setInterval(()=>{tick++;if(tick>=30)pick();else draw()},1000);draw();
  }
  function pick(){clearInterval(iv);phase='pick';draw()}
  function check(){phase='check';const hits=marks.filter(i=>answers.includes(i)).length;score+=hits;msg=`Đúng ${hits}/5 lá. Năm lá đã chiếu: ${answers.map(i=>FLAGS[i][0]).join(', ')}.`;if(hits===5)sfx.good();else sfx.tap();draw()}
  function draw(){
    one.hidden=phase!=='show';one.innerHTML=phase==='show'?flagSVG(FLAGS[shown[tick%10]],'flag-one'):'';
    flags.replaceChildren(...(phase==='pick'||phase==='check'?grid.map(i=>{const b=h('button',{type:'button',disabled:phase!=='pick','aria-pressed':String(phase==='pick'&&marks.includes(i)),class:phase==='check'?(answers.includes(i)?(marks.includes(i)?'hit':'miss'):marks.includes(i)?'bad':''):'','aria-label':'Cờ '+FLAGS[i][0],
      onclick:()=>{const k=marks.indexOf(i);if(k>=0)marks.splice(k,1);else if(marks.length<5)marks.push(i);sfx.tap();draw()}});b.innerHTML=flagSVG(FLAGS[i]);return b}):[]));
    status.textContent=phase==='show'?`Vòng ${round}/${ROUNDS}: mười lá cờ, mỗi lá một giây · lượt chiếu ${Math.floor(tick/10)+1}/3`:phase==='pick'?`Trong 25 lá này có 5 lá vừa chiếu. Đánh dấu thêm ${5-marks.length} lá.`:phase==='check'?msg+' Viền nét đứt là lá bạn bỏ sót.':`Xong: nhận đúng ${score}/15 lá cờ.`;
    acts.replaceChildren(phase==='show'?btn('Tôi nhớ rồi',pick):phase==='pick'?btn('Kiểm tra',check,true,marks.length<5):phase==='check'?btn(round>=ROUNDS?'Xem kết quả':'Vòng tiếp',next,true):btn('Chơi lại',start,true));
  }
  ctx.answer=()=>{if(phase==='end'||!answers)return null;const n=h('div',{class:'ans-flags'});n.innerHTML=answers.map(i=>`<span>${flagSVG(FLAGS[i])}<small>${FLAGS[i][0]}</small></span>`).join('');return[`Vòng ${round}: năm lá cờ cần đánh dấu là`,n]};
  start();
  return()=>clearInterval(iv);
}

GAMES.push(
 {id:'den-giao-thong',name:'Phương trình đèn giao thông',cat:'logic',players:'1 người',desc:'Dò ra phép tính chín ô nhờ gợi ý xanh, vàng, đỏ.',rules:'Máy giấu một phương trình đúng dài chín ô, gồm chữ số, một dấu bằng và các dấu cộng, trừ, nhân, chia. Mỗi lần đoán bạn nhập chín ô bất kỳ, không cần là phương trình đúng. Ô xanh là đúng ký tự, đúng vị trí; ô vàng là ký tự có trong phương trình nhưng nằm chỗ khác; ô đỏ là không có, hoặc bạn đã dùng thừa ký tự đó. Càng ít lần đoán càng tốt.',rec:{type:'min',label:v=>`${v} lần đoán`},mount:denGiaoThong,icon:['..###..','..###..','.......','..ooo..','..ooo..','.......','..ooo..']},
 {id:'hang-rao',name:'Hàng rào',cat:'logic',players:'1 người',desc:'Vẽ một vòng rào khép kín. Mỗi con số cho biết ô đó có mấy cạnh là rào.',rules:'Nối các chấm thành đúng một vòng khép kín, không cắt nhau và không rẽ nhánh. Con số trong ô cho biết bao nhiêu trong bốn cạnh của ô thuộc vòng rào; ô không có số thì tùy ý.',rec:{type:'count',label:v=>`giải ${v} bàn`},mount:hangRao,icon:['#####..','#...#..','#.o.###','#.....#','###.o.#','..#...#','..#####']},
 {id:'lop-diem',name:'Lớp điểm',cat:'logic',players:'1 người',desc:'Lớp xanh bật chấm, lớp hồng tắt chấm. Cuối cùng hiện ra số mấy?',rules:'Mỗi lớp là một bảng 7 × 5 chấm. Chồng tất cả các lớp xanh lên nhau: chấm nào có trong ít nhất một lớp xanh thì sáng. Sau đó tắt mọi chấm bị một lớp hồng che. Các chấm còn sáng tạo thành một số có hai chữ số. Có 5 bài tính giờ, từ hai lớp mỗi màu đến sáu lớp mỗi màu; sai một lần cộng 5 giây.',rec:{type:'max',label:v=>`đúng ngay ${v}/5 bài`},mount:lopDiem,icon:['.###...','.#.#...','.###.oo','.#.#.o.','.###.oo','.....o.','.....oo']},
 {id:'manh-ky-uc',name:'Mảnh ký ức',cat:'memory',players:'1 người',desc:'Nhớ một bức tranh, rồi trả lời đúng liền mười câu.',rules:'Bạn có 20 giây để nhớ chín ô của bức tranh: hình gì, màu gì, nằm ở đâu, ô nào trống. Sau đó là mười câu hỏi về vị trí, màu sắc và số lượng. Chỉ một câu sai là dừng; đúng cả mười câu mới thắng.',rec:{type:'max',label:v=>`${v}/10 câu`},mount:manhKyUc,icon:['##.oo.#','##.oo.#','.......','oo.##.o','oo.##.o','.......','#.oo.##']},
 {id:'co-cac-nuoc',name:'Cờ các nước',cat:'memory',players:'1 người',desc:'Mười lá cờ lướt qua, mỗi lá một giây. Nhận lại năm lá giữa 25 lá.',rules:'Mười lá cờ hiện lần lượt, mỗi lá một giây, và cả chuỗi được chiếu ba lượt. Ngay sau đó là 25 lá cờ, trong đó có năm lá vừa chiếu; hãy đánh dấu đúng năm lá ấy. Cẩn thận với những lá gần giống nhau. Chơi ba vòng.',rec:{type:'max',label:v=>`${v}/15 lá`},mount:coCacNuoc,icon:['#######','#######','ooooooo','ooooooo','#######','#######','.......']}
);
})();
