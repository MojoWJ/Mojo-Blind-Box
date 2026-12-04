import {SERIES,uniformIndex,readCollection,asset,collectionStats} from './logic.mjs';
const $=id=>document.getElementById(id),game=$('game');
let phase='welcome',seriesIndex=0,chosenBox=0,tear=0,epoch=0,drag=null,autoFrame=0,audioOn=false,audioContext;
let storage;try{storage=window.localStorage;}catch{storage={getItem:()=>null,setItem:()=>{}};}
let collected=readCollection(storage);
const sections=['welcome','selection','opening','result'];
const key=(s,i)=>`${s}-${i}`;
function say(text){$('live').textContent=text;}
function setPhase(next){phase=next;game.dataset.phase=next;sections.forEach(id=>$(id).hidden=({welcome:'welcome',select:'selection',opening:'opening',result:'result'}[next]!==id));}
function cancel(){epoch++;cancelAnimationFrame(autoFrame);drag=null;}
function tone(freq=600,duration=.12){if(!audioOn)return;try{audioContext??=new(window.AudioContext||window.webkitAudioContext)();audioContext.resume();const osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.055,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+duration);osc.connect(gain).connect(audioContext.destination);osc.start();osc.stop(audioContext.currentTime+duration);}catch{}}
function countUpdate(){const total=SERIES.reduce((sum,s,si)=>sum+s.items.filter((_,i)=>Number(collected[key(si,i)])>0).length,0);$('count').textContent=total;}
function home(){cancel();$('album').close();$('celebration').close();$('world').style.transform='';setPhase('welcome');$('home').blur();say('老师，请问您想买哪一款盲盒？请选择1.0系列或2.0系列。');}
// Give the image and its clickable overlay one explicit, shared rectangle.
// This avoids percentage image heights collapsing in mobile WebKit flex layouts.
function fitCase(){
 const image=$('case-image'),frame=$('case-frame'),selection=$('selection');
 const ratio=image.naturalWidth&&image.naturalHeight?image.naturalWidth/image.naturalHeight:1;
 const heading=selection.querySelector('.select-heading'),footer=selection.querySelector('.select-footer');
 const width=selection.clientWidth||window.innerWidth||390;
 const height=selection.clientHeight||window.innerHeight||700;
 const headingHeight=heading?.getBoundingClientRect().height||120;
 const footerHeight=footer?.getBoundingClientRect().height||55;
 const availableHeight=Math.max(100,height-headingHeight-footerHeight-134);
 const fittedWidth=Math.max(1,Math.min(620,width-40,availableHeight*ratio));
 frame.style.width=fittedWidth+'px';frame.style.height=(fittedWidth/ratio)+'px';
 frame.style.setProperty('--case-ratio',ratio);
}
window.addEventListener?.('resize',fitCase);
window.visualViewport?.addEventListener('resize',fitCase);
if(typeof ResizeObserver!=='undefined'){
 const caseObserver=new ResizeObserver(()=>{if(phase==='select'||phase==='zooming')fitCase();});
 caseObserver.observe($('selection'));
}
function selectSeries(index,zoom=true){
 cancel();seriesIndex=index;const s=SERIES[index],token=epoch;game.style.setProperty('--accent',s.color);game.dataset.series=String(index);
 $('series-caption').textContent=`${s.title} · ${s.items.length} 款`;
 $('probability').textContent=`每款概率 1/${s.items.length} · 独立随机`;
 for(const n of [s.lid,s.front]){const preview=new Image();preview.src=asset(n);}
 const image=$('case-image');image.onload=fitCase;image.src=asset(s.case);image.alt=`${s.title}端盒，${s.items.length}个可选盲盒`;
 fitCase();
 const spots=$('hotspots');spots.replaceChildren();
 for(let row=0;row<2;row++)for(let col=0;col<s.cols;col++){
  const n=row*s.cols+col,button=document.createElement('button');button.className='pick';button.textContent=n+1;button.setAttribute('aria-label',`选择${s.title}第${row+1}排第${col+1}盒`);
  // Coordinates follow the prepared transparent case image, including its header.
  const x=index===0?[19,50,81][col]:[16,39,61,84][col];
  const y=index===0?[46,58][row]:[45,57][row];
  button.style.left=x+'%';button.style.top=y+'%';button.style.animationDelay=(n*.13)+'s';button.onclick=()=>pick(n);spots.append(button);
 }
 $('world').style.transform=`scale(2.35) translate(${index===0?12:-12}%,-27%)`;
 if(zoom){setPhase('zooming');fitCase();tone(440);setTimeout(()=>{if(epoch!==token)return;setPhase('select');say(`已来到${s.title}，请选择一个闪光圆圈。`);spots.querySelector('button')?.focus({preventScroll:true});},1050);}else{setPhase('select');fitCase();spots.querySelector('button')?.focus({preventScroll:true});}
}
function pick(n){
 if(phase!=='select')return;cancel();chosenBox=n;tear=0;const s=SERIES[seriesIndex];
 $('chosen-caption').textContent=`${s.title} · 第 ${n+1} 盒`;
 $('open-box').style.setProperty('--lid',`url("${asset(s.lid)}")`);$('open-box').style.setProperty('--front',`url("${asset(s.front)}")`);
 $('open-box').classList.remove('is-open');$('tear-title').textContent='亲手撕开这份惊喜';$('tear-help').textContent='按住封条，向右拖动撕开';$('auto-tear').disabled=false;$('auto-tear').hidden=false;
 setPhase('opening');setProgress(0);tone(720);$('tear-handle').focus({preventScroll:true});say('已选好盲盒。按住封条向右拖动，也可以用右方向键撕开。');
}
function setProgress(value){
 if(phase!=='opening')return;tear=Math.max(0,Math.min(1,value));$('open-box').style.setProperty('--tear',tear);$('progress').style.width=`${tear*100}%`;$('progress-label').textContent=`${Math.round(tear*100)}%`;$('tear-handle').setAttribute('aria-valuenow',Math.round(tear*100));
 if(tear>=1)finishTear();
}
function finishTear(){
 if(phase!=='opening')return;phase='revealing';drag=null;cancelAnimationFrame(autoFrame);const token=epoch;
 $('auto-tear').disabled=true;$('auto-tear').hidden=true;$('tear-title').textContent='惊喜马上揭晓…';$('tear-help').textContent='盒盖打开了！';$('open-box').classList.add('is-open');
 tone(760,.15);setTimeout(()=>tone(980,.25),130);
 const prizeIndex=uniformIndex(SERIES[seriesIndex].items.length);
 setTimeout(()=>{if(epoch!==token)return;reveal(prizeIndex);},950);
}
function reveal(i){
 const completedSeries=seriesIndex,statsBefore=collectionStats(collected,completedSeries);
 const wasComplete=statsBefore.unique===statsBefore.total;
 const s=SERIES[seriesIndex],[name,file]=s.items[i],id=key(seriesIndex,i),previous=Number(collected[id])||0;collected[id]=previous+1;try{storage.setItem('mojo-collection-v1',JSON.stringify(collected));}catch{}
 const image=$('prize');image.src=asset(file);image.alt=name;$('prize-name').textContent=name;$('new-badge').textContent=previous?'又见面啦 · 已拥有 '+collected[id]+' 个':'NEW · 新朋友加入收藏';$('prize-subtitle').textContent=`${s.title} · ${s.kind} · 每款概率 1/${s.items.length}`;
 countUpdate();makeConfetti();setPhase('result');$('again').focus({preventScroll:true});say(`拆到了${name}！${previous?'这是重复款。':'新款已加入收藏。'}`);
 if(!wasComplete&&collectionStats(collected,completedSeries).unique===statsBefore.total){const token=epoch;setTimeout(()=>{if(epoch===token&&phase==='result')showCelebration(completedSeries);},1200);}
}
function makeConfetti(){const box=$('confetti');box.replaceChildren();for(let i=0;i<32;i++){const el=document.createElement('i');el.className='confetti-piece';el.style.setProperty('--x',((i*37)%100)+'%');el.style.setProperty('--c',['#ffe289','#65b9ed','#adc967','#f49b86','#fff1cb'][i%5]);el.style.setProperty('--dur',(3+i%4)+'s');el.style.setProperty('--delay',(-i*.13)+'s');box.append(el);}}
function automaticTear(){if(phase!=='opening')return;cancelAnimationFrame(autoFrame);drag=null;const start=performance.now(),initial=tear,token=epoch;$('auto-tear').disabled=true;const animate=now=>{if(phase!=='opening'||epoch!==token)return;setProgress(initial+(1-initial)*Math.min(1,(now-start)/1250));if(phase==='opening')autoFrame=requestAnimationFrame(animate);};autoFrame=requestAnimationFrame(animate);}
const handle=$('tear-handle');
handle.addEventListener('pointerdown',e=>{if(phase!=='opening'||e.button>0)return;e.preventDefault();cancelAnimationFrame(autoFrame);$('auto-tear').disabled=false;drag={id:e.pointerId,start:e.clientX,initial:tear};handle.setPointerCapture(e.pointerId);tone(320,.05);});
handle.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||phase!=='opening')return;const width=handle.parentElement.getBoundingClientRect().width*.83;setProgress(drag.initial+Math.max(0,e.clientX-drag.start)/width);});
handle.addEventListener('pointerup',()=>{drag=null;});handle.addEventListener('pointercancel',()=>{drag=null;});handle.addEventListener('lostpointercapture',()=>{drag=null;});
handle.addEventListener('keydown',e=>{if(phase!=='opening')return;if(['ArrowRight','ArrowUp','Enter',' '].includes(e.key)){e.preventDefault();setProgress(tear+.12);}if(e.key==='End'){e.preventDefault();setProgress(1);}});
function album(){
 $('clear-confirmation').hidden=true;$('clear-status').textContent='';
 const grid=$('album-grid');grid.replaceChildren();
 let totalUnique=0;
 SERIES.forEach((s,si)=>{
  const stats=collectionStats(collected,si);totalUnique+=stats.unique;
  const heading=document.createElement('h3');heading.className='album-section';
  const title=document.createElement('span');title.textContent=s.title;
  const summary=document.createElement('span');summary.className='series-collected';summary.textContent=`已收集 ${stats.unique}/${stats.total} 款`;
  heading.append(title,summary);grid.append(heading);
  const items=document.createElement('div');items.className='album-items';
  s.items.forEach(([name,file],i)=>{
   const n=Number(collected[key(si,i)])||0;
   const card=document.createElement('div');card.className='album-item'+(n?'':' locked');
   const image=document.createElement('img');image.src=asset(file);image.alt=n?name:'未收集的挂件';image.loading='lazy';image.decoding='async';
   const label=document.createElement('strong');label.textContent=name;
   const count=document.createElement('span');count.textContent=n?`已拥有 ${n} 个`:'等待相遇';
   card.append(image,label,count);items.append(card);
  });
  grid.append(items);
  const opened=document.createElement('p');opened.className='series-opened';opened.textContent=`已拆开${si+1}.0系列 ${stats.opened} 个盲盒`;
  grid.append(opened);
  if(stats.unique===stats.total){const replay=document.createElement('button');replay.className='celebrate-replay';replay.textContent=si===0?'重看六个水果的集齐庆祝':'重看八个蛋糕的集齐庆祝';replay.onclick=()=>{$('album').close();showCelebration(si);};grid.append(replay);}
 });
 $('album-progress').textContent=`两个系列共已收集 ${totalUnique}/14 款`;
 $('album').showModal();
}
document.querySelectorAll('[data-series]').forEach(b=>b.onclick=()=>selectSeries(Number(b.dataset.series)));
$('home').onclick=home;$('back-series').onclick=home;$('change').onclick=home;$('again').onclick=()=>selectSeries(seriesIndex,false);$('auto-tear').onclick=automaticTear;$('collection').onclick=album;$('close-album').onclick=()=>$('album').close();$('album').addEventListener('click',e=>{if(e.target===$('album')){const r=$('album').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('album').close();}});
$('sound').onclick=()=>{audioOn=!audioOn;$('sound').textContent='音效 '+(audioOn?'开':'关');$('sound').setAttribute('aria-pressed',audioOn);$('sound').setAttribute('aria-label',audioOn?'关闭音效':'开启音效');if(audioOn)tone();};
countUpdate();
const celebrations=[
 {names:['cherries','carrot','banana','watermelon','peach','apple'],labels:['樱桃姐妹','卜卜仔','香蕉哥','西瓜哥','蜜桃桃','红苹果'],prefix:'celebrate_',cheer:'集齐啦！',subtitle:'六位水果朋友，终于相聚啦！'},
 {names:['orange','berry','banana','pomelo','peach','strawberry','green_apple','cherries'],labels:SERIES[1].items.map(item=>item[0]),prefix:'celebrate_cake_',cheer:'HAPPY 卜‘S DAY！',subtitle:'八位蛋糕朋友，一起庆祝全员到齐！'}
];
function showCelebration(si=0){

 $('surprise-video-button').hidden=si!==1;
 const config=celebrations[si],party=$('fruit-party');party.replaceChildren();party.className='fruit-party'+(si===1?' cake-party':'');
 $('celebration').setAttribute('data-celebration-series',si);
 $('celebrate-eyebrow').textContent=`${si+1}.0 SERIES · 全员到齐`;
 $('celebrate-title').textContent=config.cheer;$('celebrate-subtitle').textContent=config.subtitle;
 $('celebrate-voice').textContent='听大家说：'+config.cheer;
 $('celebrate-voice').hidden=true;$('celebrate-subtitle').hidden=false;
 $('celebrate-title').hidden=true;$('shared-fruit-cheer').hidden=false;
 $('shared-fruit-cheer').textContent=config.cheer;
 $('celebration').setAttribute('aria-labelledby','celebrate-eyebrow');
 config.names.forEach((name,i)=>{const item=document.createElement('div');item.className='party-fruit';item.style.setProperty('--delay',`${i*.065}s`);const image=document.createElement('img');image.src=asset(config.prefix+name);image.alt=config.labels[i];image.decoding='async';item.append(image);party.append(item);});
 $('celebration').showModal();say(`${si+1}.0系列全部集齐！`+config.cheer);
}
$('close-celebration').onclick=()=>{$('celebration').close();};
// Load only the selected series after the player chooses; prize images load on reveal.

$('game-notice').onclick=()=>$('notice-dialog').showModal();
$('close-notice').onclick=()=>{$('notice-dialog').close();$('game-notice').focus({preventScroll:true});};

$('clear-collection').onclick=()=>{$('clear-confirmation').hidden=false;$('clear-status').textContent='';$('cancel-clear').focus({preventScroll:true});};
$('cancel-clear').onclick=()=>{$('clear-confirmation').hidden=true;$('clear-collection').focus({preventScroll:true});};
$('confirm-clear').onclick=()=>{
 try{storage.setItem('mojo-collection-v1','{}');}catch{$('clear-status').textContent='暂时无法保存，请稍后重试。';return;}
 collected={};countUpdate();home();album();
 $('clear-status').textContent='收藏和拆盒记录已清空。';say('两个系列的收藏和拆盒记录已清空。');$('clear-collection').focus({preventScroll:true});
};

document.addEventListener?.('keydown',e=>{if(e.key==='Tab')game.classList.add('keyboard-navigation');});
document.addEventListener?.('pointerdown',()=>game.classList.remove('keyboard-navigation'));

function stopSurpriseVideo(){
 const video=$('surprise-video');video.pause();video.removeAttribute('src');video.load();
}
function returnFromSurprise(){
 const video=$('surprise-video');
 if(video.webkitDisplayingFullscreen)video.webkitExitFullscreen?.();
 stopSurpriseVideo();$('surprise-video-dialog').close();$('surprise-video-button').focus({preventScroll:true});
}
async function playSurpriseVideo(){
 $('surprise-video-status').textContent='';$('retry-surprise-video').hidden=true;
 try{await $('surprise-video').play();}catch{$('surprise-video-status').textContent='请点击播放按钮继续；若无法播放，请检查网络后重试。';$('retry-surprise-video').hidden=false;}
}
$('surprise-video-button').onclick=()=>{
 const video=$('surprise-video');video.src='assets/ashin-hbd.mp4';video.currentTime=0;video.muted=false;
 $('surprise-video-dialog').showModal();playSurpriseVideo();
};
$('surprise-video').addEventListener('ended',returnFromSurprise);
$('surprise-video').addEventListener('error',()=>{$('surprise-video-status').textContent='视频暂时无法加载，请检查网络或返回后重试。';});
$('close-surprise-video').onclick=returnFromSurprise;
$('retry-surprise-video').onclick=playSurpriseVideo;
$('surprise-video-dialog').addEventListener('close',stopSurpriseVideo);
