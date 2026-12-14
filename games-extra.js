/* Đợt sáu: Két ngày và Mã bí mật. Dùng h, rnd, shuffle, sfx, matMa, GAMES từ index.html. */
(function(){
const btn=(label,on,primary,disabled)=>h('button',{class:'btn'+(primary?' primary':''),type:'button',disabled,onclick:on},label);
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');

/* Két ngày: cùng một mật mã cho mọi người trong cùng một ngày */
function dailyCode(){const d=new Date();let x=(d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate())*2654435761>>>0;const out=[];
  for(let i=0;i<4;i++){x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;out.push(x%6)}return out}

function maBiMat(root,ctx){
  const SU=['♠','♥','♦','♣'],SN=['bích','cơ','rô','chuồn'],CO=[['đỏ','#ff6f61'],['lam','#4f9dff'],['vàng','#ffb703']],VOW='AEIOU',ROUNDS=3;
  let cards,rules,sel,idx,t0,penalty,done,msg,iv;
  const status=h('p',{class:'status','aria-live':'polite'}),list=h('ol',{class:'log',style:'color:var(--text);font-size:15.5px'}),grid=h('div',{class:'sc'}),acts=h('div',{class:'actions'});
  root.append(status,list,grid,acts);
  const elapsed=()=>(Date.now()-t0)/1000+penalty,num=(x,f)=>x.filter(f).length;
  function make(){
    for(;;){
      const letters=shuffle('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));cards=letters.map((L,i)=>({n:i+1,L,su:rnd(4),co:rnd(3)}));
      const t=shuffle(cards.slice()).slice(0,4),weak=[];
      CO.forEach((c,k)=>{const v=num(t,x=>x.co===k);weak.push({t:`Có đúng ${v} lá màu ${c[0]}`,f:x=>num(x,y=>y.co===k)===v})});
      SU.forEach((s,k)=>{const v=num(t,x=>x.su===k);weak.push({t:`Có đúng ${v} lá chất ${SN[k]} ${s}`,f:x=>num(x,y=>y.su===k)===v})});
      const vw=num(t,x=>VOW.includes(x.L)),ev=num(t,x=>x.n%2===0),ns=t.map(x=>x.n),span=Math.max(...ns)-Math.min(...ns),sum=ns.reduce((a,b)=>a+b,0);
      weak.push({t:`Có đúng ${vw} lá mang nguyên âm (A, E, I, O, U)`,f:x=>num(x,y=>VOW.includes(y.L))===vw},{t:`Có đúng ${ev} lá mang số chẵn`,f:x=>num(x,y=>y.n%2===0)===ev});
      const pick=shuffle(weak);rules=pick.slice(0,3).concat([{t:`Số lớn nhất hơn số nhỏ nhất đúng ${span}`,f:x=>{const a=x.map(y=>y.n);return Math.max(...a)-Math.min(...a)===span}},{t:`Tổng bốn số bằng ${sum}`,f:x=>x.reduce((a,y)=>a+y.n,0)===sum}]);
      const count=()=>{let k=0;for(let a=0;a<26;a++)for(let b=a+1;b<26;b++)for(let c=b+1;c<26;c++)for(let d=c+1;d<26;d++){const x=[cards[a],cards[b],cards[c],cards[d]];if(rules.every(r=>r.f(x))&&++k>1)return k}return k};
      if(count()===1)return;rules.push(pick[3]);if(count()===1)return;
    }
  }
  function deal(){idx++;make();sel=[];draw()}
  function tick(){status.textContent=done?msg:`Bộ ${idx}/${ROUNDS} · ${clock(elapsed())}`+(msg?' · '+msg:'')+'. Chọn bốn lá thỏa mãn mọi điều kiện.'}
  function check(){
    const x=sel.map(i=>cards[i]);
    if(rules.every(r=>r.f(x))){sfx.good();msg='';if(idx>=ROUNDS){done=true;const t=Math.round(elapsed());clearInterval(iv);msg=`Giải xong ${ROUNDS} bộ trong ${clock(t)}, đã tính giây phạt.`;ctx.record(t);draw()}else deal()}
    else{penalty+=10;msg=`Sai ${num(rules,r=>!r.f(x))} điều kiện, +10 giây`;sfx.bad();tick()}
  }
  function draw(){
    list.replaceChildren(...(done?[]:rules.map(r=>h('li',null,r.t))));
    grid.replaceChildren(...(done?[]:cards.map((c,i)=>h('button',{type:'button','aria-pressed':String(sel.includes(i)),style:'--pc:'+CO[c.co][1],'aria-label':`Số ${c.n}, chữ ${c.L}, chất ${SN[c.su]}, màu ${CO[c.co][0]}`,
      onclick:()=>{const k=sel.indexOf(i);if(k>=0)sel.splice(k,1);else if(sel.length<4)sel.push(i);sfx.tap();draw()}},h('b',null,c.n),h('small',null,c.L),h('i',null,SU[c.su])))));
    acts.replaceChildren(...(done?[btn('Chơi lại',start,true)]:[btn('Kiểm tra bốn lá này',check,true,sel.length<4),btn('Bỏ chọn',()=>{sel=[];draw()},false,!sel.length)]));
    tick();
  }
  function start(){clearInterval(iv);idx=0;penalty=0;done=false;msg='';t0=Date.now();iv=setInterval(tick,500);deal()}
  const solve=dqMemo(()=>idx+'|'+cards.map(c=>c.L).join(''),()=>{for(let a=0;a<26;a++)for(let b=a+1;b<26;b++)for(let c=b+1;c<26;c++)for(let d=c+1;d<26;d++){const x=[cards[a],cards[b],cards[c],cards[d]];if(rules.every(r=>r.f(x)))return x}return null});
  ctx.answer=()=>{if(done)return null;const x=solve();return x?`Bộ ${idx}: bốn lá cần chọn là các lá số `+x.map(c=>`${c.n} (chữ ${c.L})`).join(', ')+'.':null};
  start();
  return()=>clearInterval(iv);
}

GAMES.push(
 {id:'ket-ngay',name:'Két ngày',cat:'logic',players:'1 người',desc:'Mỗi ngày một mật mã, ai mở cũng gặp đúng đề đó.',rules:'Luật như trò Mật mã: tìm bốn ô màu trong tối đa tám lần đoán, sau mỗi lần biết bao nhiêu ô đúng chỗ và bao nhiêu ô đúng màu nhưng sai chỗ. Điểm khác là mật mã được tính từ ngày hôm nay nên ai mở trang trong cùng một ngày cũng gặp đúng mật mã đó; sang ngày mới là mật mã mới.',rec:{type:'min',label:v=>`${v} lần đoán`},mount:(r,c)=>matMa(r,c,dailyCode),icon:['.#####.','.#...#.','.#.#.#.','.#...#.','.#####.','.#...#.','.#...#.']},
 {id:'ma-bi-mat',name:'Mã bí mật',cat:'logic',players:'1 người',desc:'26 lá bài, năm sáu điều kiện, chỉ đúng một bộ bốn lá qua được hết.',rules:'Trên bàn có 26 lá, mỗi lá mang một số từ 1 đến 26, một chữ cái, một chất và một màu. Hãy tìm bộ bốn lá duy nhất thỏa mãn mọi điều kiện được nêu. Chơi ba bộ tính giờ; mỗi lần kiểm tra sai cộng 10 giây. Các điều kiện ở đây do bản này tự sinh.',rec:{type:'min',label:v=>clock(v)},mount:maBiMat,icon:['#.#.#.#','.......','#.o.#.#','.......','#.#.o.#','.......','#.#.#.o']}
);
})();
