'use strict';
const paths={
 match:'M7 5h2a4 4 0 0 1 4 4v6a4 4 0 0 0 4 4 M7 19h1a3 3 0 0 0 3-3m4-8a3 3 0 0 1 3-3M7 5a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0M22 5a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0M7 19a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0M22 19a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0',
 cards:'M6 6 3 7q-1 .4-.7 2L5 20q.4 1.6 2 1.2l3-.8M11 2h8q2 0 2 2v13q0 2-2 2h-8q-2 0-2-2V4q0-2 2-2M13 8h4m-4 4h4',
 quiz:'M8 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M9 2h6a1 1 0 0 1 1 1v3H8V3a1 1 0 0 1 1-1M8 13l3 3 5-6',
 errors:'M4 18a3 3 0 0 1 3-3h13V3H7a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h13m-2-6v6M9.5 7l4 4m-4 0 4-4',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9.1 9a3 3 0 1 1 5 2.2c-1.2.9-2.1 1.3-2.1 2.6M12 17h.01',
 levels:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 hint:'M9 18h6m-5 3h4M8 15c0-2-3-3-3-6a7 7 0 0 1 14 0c0 3-3 4-3 6z',
 reset:'M3 4v6h6m-5-1a9 9 0 1 1 .4 7',
 shuffle:'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c1.5 0 2.5-1.2 4-3.2m4-6C15.5 6.9 16.5 6 18 6h3m-3-3 3 3-3 3',
 close:'M6 6l12 12M6 18 18 6', check:'M4 12l5 5L20 6', down:'M6 9l6 6 6-6',
 star:'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1z',
 eye:'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 hide:'M2 2l20 20M9 5.5q7-2 13 6.5l-3 3.5M5.5 7.5 2 12q5 8 13 6m-6-8a3 3 0 0 0 4 4',
 book:'M12 6Q7 2 2 5v15q5-3 10 1 5-4 10-1V5q-5-3-10 1v15',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5M12 7.5v.1',
};
const icon=(name,n=19)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]}"/></svg>`;
const $=id=>document.getElementById(id), main=$('main'), dialog=$('dialog'), all=selector=>Array.from(document.querySelectorAll(selector));
const routes={match:'连连看',cards:'遮字翻卡',quiz:'看卦猜名',errors:'错题本'};
let page='',toastTimer,unavailable=false;
const storageKey='shigua.64.study.v1';
const valid=id=>order.includes(id);
const validList=a=>Array.isArray(a)?[...new Set(a.filter(valid))]:[];
function mix(arr){
 const b=arr.slice();
 for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}
 return b;
}
function notify(text){
 const t=$('toast');t.textContent=text;t.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,1900);
}
let saved={};
try {saved=JSON.parse(localStorage.getItem(storageKey))||{}}catch(e){unavailable=true}
const seen=new Set(validList(saved.seen)), errors=new Set(validList(saved.errors));
const passed=new Set((Array.isArray(saved.passed)?saved.passed:[]).filter(n=>Number.isInteger(n)&&lessons[n]));
let level=Number.isInteger(saved.level)&&lessons[saved.level]?saved.level:0;
let gameHints = saved.gameHints!==false;
let pending=null,board=null,gameTimer=0,locked=false,challenge=null,normalQuiz=null;
function save(){
 if(challenge&&!challenge.review)normalQuiz=challenge;
 try{localStorage.setItem(storageKey,JSON.stringify({seen:[...seen],errors:[...errors],passed:[...passed],level,gameHints,board,challenge:normalQuiz}))}
 catch(e){if(!unavailable)notify('当前浏览器仅保留本次练习');unavailable=true}
}
function nav(){
 $('nav').innerHTML=Object.entries(routes).map(([k,name])=>`<a href="#${k}" ${page===k?'aria-current="page"':''}>${icon(k)}<span>${name}</span>${k==='errors'?'<b id="badge" hidden></b>':''}</a>`).join('');
 $('help').innerHTML=icon('help',22);
 tally();
}
function tally(){
 const tag=$('badge');tag.hidden=!errors.size;tag.textContent=errors.size;
 $('progress').innerHTML=`<span class="ring" style="--pct:${seen.size/64*100}%"></span><span>已练 <b>${seen.size}</b><span class="dim"> / 64</span></span>`;
 $('progress').setAttribute('aria-label','已练习 '+seen.size+' 卦，查看进度');
}
function drawing(code,cls=''){
 const lines=code.length===2?bits[gua[code].u]+bits[gua[code].l]:bits[Number(code)-1];
 let shapes='';
 Array.from(lines).forEach((v,i)=>{
  const y=i*12+(i>=3?3:0);
  shapes+=v==='1'?`<path d="M0 ${y}h76v7H0z"/>`:`<path d="M0 ${y}h31v7H0zM45 ${y}h31v7H45z"/>`;
 });
 const alt=Array.from(lines,c=>c==='1'?'阳':'阴').join('、');
 return `<svg class="hex ${cls}" aria-label="自上而下，${alt}" role="img" viewBox="0 0 76 ${lines.length===6?70:31}" fill="currentColor">${shapes}</svg>`;
}
function heading(t,sub){
 return `<div class="heading"><h1>${t}</h1><p>${sub}</p></div>`;
}
function btn(action,text,ic='',cls='soft',params=''){
 return `<button class="${cls}" data-do="${action}" ${params}>${ic?icon(ic,17):''}${text}</button>`;
}
const toggler=(id,name,on)=>`<label class="toggle"><input id="${id}" aria-label="${name}" type="checkbox" ${on?'checked':''}><i></i><span>${name}</span></label>`;
function star(id,cls=''){
 const on=errors.has(id),title=on?'移出错题本':'加入错题本';
 return `<button class="star ${cls}" aria-pressed="${on}" title="${title}" aria-label="${title}" data-do="star" data-id="${id}">${icon('star',17)}</button>`;
}
function setStar(id) {
 const remove=errors.has(id);
 if(remove)errors.delete(id);else errors.add(id);
 all('[data-do="star"][data-id="'+id+'"]').forEach(b=>{
  b.setAttribute('aria-pressed',String(!remove));
  b.title=remove?'加入错题本':'移出错题本';b.setAttribute('aria-label',b.title);
 });
 save();tally();
 if(page==='errors'&&!challenge?.review){
  deck.list=deck.list.filter(n=>errors.has(n));deck.open.delete(id);
  if(!deck.list.length)createCards(true);
  renderCards();
 }
 if(!dialog.open)notify(remove?'已移出错题本':'已加入错题本');
}
function modal(title,content){
 dialog.innerHTML=`<div class="modal-title"><h2 id="dialogTitle">${title}</h2>${btn('close','','close','bare','aria-label="关闭"')}</div>${content}`;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
dialog.addEventListener('click',e=>{
 if(e.target!==dialog)return;
 const r=dialog.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
function learnHelp(){
 modal('练习说明',`<div class="help-copy">
 <p><b>连连看</b>　点左边的卦象，再点右边的名字。点已配好的任意一张，能再看一遍联想口诀。</p>
 <p><b>遮字翻卡</b>　按下卦分行、上卦分列。点一张翻看答案，再点一次盖上。也能只练一行或打乱全部。</p>
 <p><b>看卦猜名</b>　先默念答案再选。选错的卦自动加入错题本，也可以点星号手动收藏。</p>
 <h3>怎么读一卦</h3><p>把六爻分成上下两组。先读上卦的象，再读下卦的象。例如上坎下离，读作水火既济。口诀是记忆联想。</p>
 <div class="trig-list">${[...trig].map((t,i)=>`<div>${drawing(String(i+1))}<b>${t}${digits[i]} · ${elem[i]}</b><small>${['乾三连','兑上缺','离中虚','震仰盂','巽下断','坎中满','艮覆碗','坤六断'][i]}</small></div>`).join('')}</div>
 <p class="note">卦图和卦名按《周易》整理，数字采用先天八卦数。本站不收集练习记录，进度只保存在本机浏览器。</p></div>`);
}
function progress(){
 modal('学习进度',`<p class="modal-intro">已练 ${seen.size} / 64 卦　·　已过 ${passed.size} / 16 关　·　错题 ${errors.size} 卦</p>
 <div class="mini-grid">${order.map(id=>`<span class="${seen.has(id)?'done':''}">${gua[id].name}</span>`).join('')}</div>
 <p class="note">绿色代表练过。单张翻卡、成功配对或完成答题都会计入进度。${unavailable?'浏览器未允许保存，本次练习后记录将丢失。':'进度保存在当前浏览器，换设备不会同步。'}</p>
 <div class="actions">${btn('study','去翻卡','cards','primary')}${btn('go-errors','看错题','errors')}</div>`);
}
function levels(){
 modal('选择关卡',`<p class="modal-intro">每关 4 对，已过 ${passed.size} / 16 关</p><div class="stage-grid">${lessons.map((l,i)=>`<button data-do="stage" data-n="${i}" class="${level===i?'active':''}"><small>第 ${i+1} 关</small><b>${l.title}</b>${passed.has(i)?icon('check',16):''}</button>`).join('')}</div>`);
}
const pairName=i=>`${trig[i]}<span>·</span>${elem[i]}`;
const upDown=g=>`<span class="parts"><span><small>上</small>${pairName(g.u)}</span><span><small>下</small>${pairName(g.l)}</span></span>`;
function details(id){
 const g=gua[id],alt=gua[g.rev];
 modal('联想速记',`<div class="detail">${drawing(id)}<h3>${g.full} <em>${g.py}</em></h3><p>上${trig[g.u]}为${elem[g.u]}　下${trig[g.l]}为${elem[g.l]}</p><p class="mnemo">${g.hint}</p>
 ${g.u!==g.l?`<p>交换上下卦　<b>${alt.full}</b>　${alt.py}</p>`:''}
 <div class="actions">${star(id,'big-star')}${btn('close','记下了','check','primary')}</div></div>`);
}

// 连线练习
const isPermutation=(list,set)=>validList(list).length===set.length&&list.length===set.length&&list.every(i=>set.includes(i));
const preset=lessons[level].items;
if(saved.board&&isPermutation(saved.board.left,preset)&&isPermutation(saved.board.right,preset)){
 board={left:saved.board.left,right:saved.board.right,done:validList(saved.board.done).filter(i=>preset.includes(i))};
}
function newBoard(first=false){
 const codes=lessons[level].items;
 let left=first?codes.slice():mix(codes),right=first?[codes[2],codes[0],codes[3],codes[1]]:mix(codes);
 if(!first&&right.filter((v,i)=>left[i]===v).length>1)right=[left[2],left[0],left[3],left[1]];
 board={left,right,done:[]};
 pending=null;save();
}
function tile(side,id){
 const g=gua[id],done=board.done.includes(id),left=side==='left';
 const label=done?'复习'+g.full:left?(gameHints?'上'+trig[g.u]+'下'+trig[g.l]:'卦画 '+[...(bits[g.u]+bits[g.l])].map(v=>v==='1'?'阳':'阴').join('')):g.name+' '+g.py;
 return `<button data-do="pick" id="${side}-${id}" data-side="${side}" data-id="${id}" aria-label="${label}" aria-pressed="false" class="tile ${side} ${done?'matched':''}">
 <span class="peg"></span><span class="mark">${icon('check',17)}</span>
 ${left?`${drawing(id)}${upDown(g)}`:`<span class="name">${g.name}</span><em>${g.py}</em>`}
 </button>`;
}
function renderGame(first=false){
 if(!board)newBoard(first);
 main.className='match-mode';
 main.innerHTML=heading('卦名连连看','点选左侧卦象和右侧卦名，把它们连成一对')+`
 <div class="game-tools">
 <button class="stage-button" data-do="levels">${icon('levels',17)}<span>第 ${level+1} 关<span class="long"> · ${lessons[level].title}</span></span>${icon('down',16)}</button>
 <div class="score" id="score"></div>
 <div class="tools">${btn('hint','提示','hint','bare tool')}${btn('restart','重来','reset','bare tool')}</div>
 </div>
 <div id="game" class="board ${gameHints?'':'nohint'}">
 <svg id="links" aria-hidden="true"></svg>
 <div class="stack">${board.left.map(id=>tile('left',id)).join('')}</div>
 <div class="stack">${board.right.map(id=>tile('right',id)).join('')}</div>
 </div>
 <div class="under"><div class="readout" role="status" id="feedback"></div>
 ${toggler('gameHints','上下卦提示',gameHints)}</div>
 <div id="win"></div>`;
 score();
 feedback(board.done.at(-1));
 drawLinks();win();
}
function score(){
 $('score').innerHTML=`<span class="dots" aria-hidden="true">${[0,1,2,3].map(i=>'<i class="'+(board.done.length>i?'on':'')+'"></i>').join('')}</span>已配对 <b>${board.done.length}</b><span>/ 4</span>`;
}
function feedback(id,wrong=false,hint=false){
 const g=gua[id],box=$('feedback');
 if(!box)return;
 if(!g){
  box.innerHTML=icon('book',18)+'<span>先读上卦，再读下卦</span>';return;
 }
 box.innerHTML=`${icon(hint?'hint':wrong?'info':'check',19)}<div>${hint?'<b>想一想</b>':wrong?'<b class="miss">再试一次</b>':`<b>${g.full}</b> ${g.py}`}<span class="hint-text">${g.hint}</span></div>`;
}
function drawLinks(wrong){
 if(page!=='match'||!$('links'))return;
 const svg=$('links'),r=svg.getBoundingClientRect();
 const path=(l,h,fail=false)=>{
  const a=$('left-'+l).querySelector('.peg').getBoundingClientRect(),b=$('right-'+h).querySelector('.peg').getBoundingClientRect();
  const x=a.x+a.width/2-r.x,y=a.y+a.height/2-r.y,X=b.x+b.width/2-r.x,Y=b.y+b.height/2-r.y,d=(X-x)*.53;
  const p=`M${x},${y}C${x+d},${y} ${X-d},${Y} ${X},${Y}`;
  return `<path class="lining" d="${p}"/><path d="${p}" class="${fail?'dash':'join'}"/>`;
 };
 svg.innerHTML=board.done.map(id=>path(id,id)).join('')+(wrong?path(...wrong,true):'');
}
new ResizeObserver(()=>drawLinks()).observe(main);
function clearPick(){
 pending=null;
 all('.tile.picked,.tile.fail').forEach(n=>{n.classList.remove('picked','fail');n.setAttribute('aria-pressed','false')});
}
function stopRound(){
 clearTimeout(gameTimer);locked=false;pending=null;
}
function pick(b){
 if(locked)return;
 const {side,id}=b.dataset;
 if(board.done.includes(id)){details(id);return}
 if(!pending||side===pending.side){
  const repeat=pending?.id===id;clearPick();
  if(!repeat){pending={side,id};b.classList.add('picked');b.setAttribute('aria-pressed','true')}
  return;
 }
 const l=side==='left'?id:pending.id,r=side==='right'?id:pending.id;
 clearPick();
 if(l===r){
  board.done.push(l);seen.add(l);
  for(const s of ['left','right']){
   const node=$(s+'-'+l);
   node.classList.add('matched');node.setAttribute('aria-label','复习'+gua[l].full);
  }
  if(board.done.length===4)passed.add(level);
  drawLinks();score();feedback(l);save();tally();win();
 }else{
  locked=true;
  $('left-'+l).classList.add('fail');$('right-'+r).classList.add('fail');
  errors.add(l);seen.add(l);save();tally();feedback(l,true);drawLinks([l,r]);
  gameTimer=setTimeout(()=>{locked=false;clearPick();drawLinks()},670);
 }
}
function win(){
 if(board.done.length<4)return;
 $('win').innerHTML=`<div class="victory"><b>${icon('check',19)} 第 ${level+1} 关完成</b><div class="actions">${btn('restart','再练一遍','reset')}${level===15?btn('study','去翻卡','cards','primary'):btn('next','下一关','','primary')}</div></div>`;
 if($('win').getBoundingClientRect().bottom>window.innerHeight)$('win').scrollIntoView({block:'nearest'});
}
function showHint(){
 if(locked)return;
 if(board.done.length===4){details(board.done.at(-1));return}
 const id=pending?.id||board.left.find(v=>!board.done.includes(v));
 if(!pending)pick($('left-'+id));
 feedback(id,false,true);
 const target=$(pending.side==='left'?'right-'+id:'left-'+id);
 target.classList.remove('nudge');void target.offsetWidth;target.classList.add('nudge');
 setTimeout(()=>target.classList.remove('nudge'),1700);
}
function stage(n){
 stopRound();level=n;newBoard();renderGame();window.scrollTo(0,0);
}
function freshBoard(){
 stopRound();
 const old=board.right.join();
 newBoard();
 if(board.right.join()===old)board.right.push(board.right.shift());
 save();renderGame();window.scrollTo(0,0);
}


// 64 张翻卡可单独操作。盖住时，DOM 与读屏标签中都不放答案。
let deck;
function createCards(review=false){
 deck={review,compact:!review&&location.hash==='#all',recent:null,list:review?[...errors].reverse():order.slice(),open:new Set(),hint:false,scope:0,shuffled:false};
}
function card(id){
 const g=gua[id],show=deck.open.has(id);
 if(deck.compact)return `<div class="flipper ${show?'open':''}" id="f-${id}"><button class="face" data-do="flip" data-id="${id}" aria-pressed="${show}">
 ${drawing(id)}${show?`<span class="short">${g.name}</span>`:'<span class="sr">点按揭晓</span>'}</button></div>`;
 const prompt=deck.hint?`<small class="key">上${elem[g.u]} · 下${elem[g.l]}</small>`:'';
 return `<div class="flipper ${show?'open':''}" id="f-${id}">
 <button data-do="flip" data-id="${id}" aria-pressed="${show}" class="face">
 ${drawing(id)}
 ${show?`<span class="full">${g.full}</span><em>${g.py}</em>`:`${prompt}<span class="sr">点按揭晓</span>`}
 </button>
 ${star(id)}
 ${show?btn('detail','','hint','little-hint',`data-id="${id}" aria-label="查看联想口诀" title="查看联想口诀"`):''}
 </div>`;
}
function deckBar(){
 const review=deck.review;
 if(deck.compact)return `<div class="deck-top">
 <div class="line"><a class="layout-link" href="#cards">${icon('cards',17)}大卡模式</a><b>六十四卦</b><span class="counter" id="cardCount"></span></div>
 <div class="deck-actions">${btn('hideall','全部盖住','hide','primary')}${btn('revealall','全部翻开','eye')}${btn('mix','打乱顺序','shuffle')}${btn('restore','恢复顺序','reset','soft restore')}</div></div>`;
 return `<div class="deck-top"><div class="line">
 <div class="tools">
 ${review?btn('errorquiz','错题测验','quiz','primary'):`<div class="select"><select id="filter" aria-label="选择下卦"><option value="0">全部 64 卦</option>${[...trig].map((v,i)=>`<option value="${i+1}" ${deck.scope===i+1?'selected':''}>${v}下 · ${elem[i]}在下</option>`).join('')}</select>${icon('down',16)}</div>`}
 <span class="counter" id="cardCount"></span></div>
 ${toggler('showParts','上下卦提示',deck.hint)}
 </div>
 <div class="deck-actions">
 ${btn('hideall','全部盖住','hide','primary')}${btn('revealall','全部翻开','eye')}
 ${btn('mix','打乱顺序','shuffle')}${btn('restore','恢复顺序','reset','soft restore')}
 </div></div>`;
}
function renderCards(){
 const review=deck.review;
 main.className=deck.compact?'deck-mode compact':'deck-mode';
 if(deck.compact){
  main.innerHTML=`<h1 class="sr">六十四卦同屏</h1>${deckBar()}<div class="cardgrid">${deck.list.map(card).join('')}</div><div id="compact-info" aria-live="polite"></div>`;
  countOpen();return;
 }
 const title=review?'错题本':'遮字翻卡';
 if(!deck.list.length){
  main.innerHTML=heading(title,'连错、答错或点星号标记的卦，都会收在这里')+
  `<div class="empty">${icon('book',46)}<h2>还没有错题</h2><p>遇到记不住的卦，点卡片右上角的星号。</p><div class="actions">${btn('study','去翻卡','cards','primary')}${btn('go-quiz','去测验','quiz')}</div></div>`;
  return;
 }
 main.innerHTML=heading(title,review?'点卡片复习，记牢后点亮着的星号移出错题本':`点一张翻开，再点一次盖住　<a href="#all" class="layout-link">${icon('levels',16)}64 卦同屏</a>`)+deckBar()+
 `<div class="cardgrid">${deck.list.map(card).join('')}</div>
 <p class="card-note">点星号收藏到错题本，翻开后点灯泡看联想口诀。</p>`;
 countOpen();
}
function countOpen(){
 $('cardCount').textContent='已翻 '+deck.open.size+' / '+deck.list.length;
 if(deck.compact){
  const g=gua[deck.recent];
  $('compact-info').innerHTML=g?`${drawing(g.id)}<div><b>${g.full}</b> <em>${g.py}</em><p>${g.hint}</p></div>${star(g.id,'big-star')}`:
    `${icon('book',18)}<span>先想卦名，再点卦画。再点一次就能盖住。</span>`;
 }
}
function flip(id){
 if(deck.open.has(id))deck.open.delete(id);
 else{deck.open.add(id);seen.add(id);save();tally()}
 deck.recent=deck.open.has(id)?id:null;
 const el=$('f-'+id),refocus=el.contains(document.activeElement);
 el.outerHTML=card(id);
 const fresh=$('f-'+id);
 fresh.classList.add('turn');
 if(refocus)fresh.querySelector('.face').focus({preventScroll:true});
 countOpen();
}
function reDeck(action){
 deck.recent=null;
 if(action==='hideall'||action==='revealall'){
  deck.open=new Set(action==='revealall'?deck.list:[]);
 }else{
  const pool=deck.review?[...errors].reverse():order.filter(id=>deck.scope===0||Number(id[1])===deck.scope);
  deck.shuffled=action==='mix';
  deck.list=deck.shuffled?mix(pool):pool;
  deck.open.clear();
 }
 renderCards();
 if(action==='mix'||action==='restore'||action==='filter')window.scrollTo(0,0);
}

// 看卦猜名
function startQuiz(count=8,review=false,specific){
 const ids=specific||mix(review?[...errors]:order).slice(0,count);
 if(!ids.length){challenge=null;return}
 challenge={list:ids,i:0,missed:[],chosen:null,options:[],hints:true,review};
 generateOptions();save();
}
function generateOptions(){
 const q=challenge,id=q.list[q.i];if(!id)return;
 const opts=new Set([id,gua[id].rev]);
 for(const n of mix(lessons.find(l=>l.items.includes(id)).items)){opts.add(n);if(opts.size===4)break}
 q.options=mix([...opts]);q.chosen=null;
}
function resumeQuiz(t){
 if(!t||t.review||!Array.isArray(t.list)||!t.list.length||validList(t.list).length!==t.list.length||!Number.isInteger(t.i)||t.i<0||t.i>t.list.length||!Array.isArray(t.missed)||validList(t.missed).length!==t.missed.length||!t.missed.every(id=>t.list.includes(id)))return;
 if(t.i<t.list.length&&(validList(t.options).length!==4||t.options.length!==4||!t.options.includes(t.list[t.i])||!(t.chosen===null||t.chosen==='skip'||t.options.includes(t.chosen))))return;
 challenge=t;
}
resumeQuiz(saved.challenge);normalQuiz=challenge;
function renderQuiz(){
 const q=challenge;
 if(!q)return;
 main.className='quiz-mode';
 const count=q.list.length,end=q.i===count,size=q.i+Number(!!q.chosen&&!end);
 const controls=q.review?btn('back-errors','回错题本','errors','soft'):`<div class="select"><select id="quizsize" aria-label="题量"><option value="8" ${count===8?'selected':''}>8 卦快练</option><option value="64" ${count===64?'selected':''}>64 卦全测</option>${count!==8&&count!==64?`<option disabled selected>重练 ${count} 卦</option>`:''}</select>${icon('down',16)}</div>`;
 main.innerHTML=heading(q.review?'错题测验':'看卦猜名','先在心里念出卦名，再选答案')+
 `<div class="quiz-box"><div class="line">${controls}<span class="counter">${end?'已完成':'第 '+(q.i+1)+' / '+count+' 题'}</span>${toggler('quizHints','上下卦提示',q.hints)}</div><div class="meter"><i style="width:${size/count*100}%"></i></div><div id="qbody"></div></div>`;
 if(end){
  $('qbody').innerHTML=`<div class="result"><h2>答对 ${count-q.missed.length} / ${count} 卦</h2>
  <p>${q.missed.length?'再熟悉一下这几卦':'本轮全对！'}</p>
  <div class="actions misses">${q.missed.map(id=>btn('detail',gua[id].full,'hint','soft',`data-id="${id}"`)).join('')}</div>
  <div class="actions">${q.missed.length?btn('missed','只练本轮错题','errors','primary'):''}${btn('again','再来一轮','reset',q.missed.length?'soft':'primary')}</div></div>`;
  return;
 }
 const id=q.list[q.i],g=gua[id],done=!!q.chosen,win=q.chosen===id;
 const choices=q.options.map((n,i)=>{
  const right=done&&n===id,miss=done&&n===q.chosen&&!right;
  return `<button class="choice ${right?'correct':miss?'incorrect':''}" data-do="choose" data-id="${n}" ${done?'disabled':''}><small>${'ABCD'[i]}</small><span>${gua[n].name}</span>${right?icon('check'):miss?icon('close'):''}</button>`;
 }).join('');
 $('qbody').innerHTML=`<div class="quiz-hex">${drawing(id)}${q.hints||done?upDown(g):''}${star(id,'big-star')}</div>
 <div class="options">${choices}</div>
 ${done?`<div role="status" class="qfeedback"><b class="${win?'':'miss'}">${win?'答对了':'已收进错题本'}</b>　${g.full} <em>${g.py}</em><p>${g.hint}</p></div>
 <div class="actions">${btn('advance',q.i===count-1?'查看成绩':'下一题','','primary')}</div>`:`<div class="actions">${btn('skip','暂时想不起来','','bare tool')}</div>`}`;
}
function answer(n){
 const q=challenge;
 if(!q||q.chosen||q.i>=q.list.length)return;
 q.chosen=n;
 const id=q.list[q.i];seen.add(id);
 if(n!==id){q.missed.push(id);errors.add(id)}
 tally();save();renderQuiz();
}
function advance(){
 const q=challenge;
 if(!q?.chosen)return;
 q.i++;q.chosen=null;generateOptions();save();renderQuiz();
}
function go(target){
 if(dialog.open)dialog.close();
 if(location.hash==='#'+target)route();else location.hash=target;
}
function route(){
 if(dialog.open)dialog.close();
 const target=location.hash.slice(1);
 page=target==='all'?'cards':Object.hasOwn(routes,target)?target:'match';
 stopRound();
 document.title=routes[page]+' · 识卦';
 nav();
 if(challenge?.review)challenge=normalQuiz;
 if(page==='match')renderGame(!saved.board);
 else if(page==='quiz'){if(!challenge)challenge=normalQuiz;if(!challenge)startQuiz();renderQuiz()}
 else{createCards(page==='errors');renderCards()}
 window.scrollTo(0,0);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b||b.disabled)return;
 const {do:a,id,n}=b.dataset;
 switch(a){
  case 'progress':progress();break;
  case 'help':learnHelp();break;
  case 'close':dialog.close();break;
  case 'stage':dialog.close();stage(Number(n));break;
  case 'levels':levels();break;
  case 'pick':pick(b);break;
  case 'hint':showHint();break;
  case 'restart':freshBoard();break;
  case 'next':stage((level+1)%16);break;
  case 'star':setStar(id);break;
  case 'flip':flip(id);break;
  case 'detail':details(id);break;
  case 'study':go('cards');break;
  case 'go-errors':go('errors');break;
  case 'go-quiz':go('quiz');break;
  case 'mix':case 'restore':case 'hideall':case 'revealall':reDeck(a);break;
  case 'errorquiz':startQuiz(64,true);renderQuiz();window.scrollTo(0,0);break;
  case 'back-errors':challenge=normalQuiz;save();go('errors');break;
  case 'choose':answer(id);break;
  case 'skip':answer('skip');break;
  case 'advance':advance();break;
  case 'missed':startQuiz(0,challenge.review,mix(challenge.missed));renderQuiz();break;
  case 'again':startQuiz(challenge.review?64:(challenge.list.length===64?64:8),challenge.review);if(challenge)renderQuiz();else go('errors');break;
 }
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='gameHints'){gameHints=t.checked;save();$('game').classList.toggle('nohint',!gameHints);all('.tile.left:not(.matched)').forEach(b=>{const g=gua[b.dataset.id];b.setAttribute('aria-label',gameHints?'上'+trig[g.u]+'下'+trig[g.l]:b.querySelector('.hex').getAttribute('aria-label'))})}
 if(t.id==='filter'){deck.scope=Number(t.value);reDeck('filter')}
 if(t.id==='showParts'){deck.hint=t.checked;renderCards()}
 if(t.id==='quizsize'){startQuiz(Number(t.value));renderQuiz()}
 if(t.id==='quizHints'){challenge.hints=t.checked;save();renderQuiz()}
});
window.addEventListener('hashchange',route);
window.addEventListener('keydown',e=>{
 if(dialog.open||e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.target.matches('input,select'))return;
 if(e.key==='Escape'&&page==='match')clearPick();
 if(page!=='quiz'&&!(page==='errors'&&challenge?.review))return;
 if(!challenge||challenge.i===challenge.list.length)return;
 if(/^[a-d1-4]$/i.test(e.key))answer(challenge.options['abcd'.includes(e.key.toLowerCase())?'abcd'.indexOf(e.key.toLowerCase()):Number(e.key)-1]);
 if(e.key==='Enter'&&challenge.chosen&&!e.target.matches('button'))advance();
});
route();
if(unavailable)notify('此浏览器只能临时记录练习进度');
if('serviceWorker' in navigator && location.protocol==='https:')navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});

