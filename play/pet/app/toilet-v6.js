const litterTray=document.createElement('button'),litterScoop=document.createElement('button'),wasteLayer=document.createElement('div'),litterFront=document.createElement('img');
for(const [el,id,src,label] of [[litterTray,'litterTray','litter-tray-v6','貓砂盆'],[litterScoop,'litterScoop','litter-scoop-v6','清潔鏟']]){el.id=id;el.hidden=true;el.setAttribute('aria-label','拖曳'+label);el.title=label==='清潔鏟'?'將鏟面移到砂塊上稍作停留，即可清理':'拖曳放置；拖回小屋收納';el.innerHTML='<img draggable="false" src="props/'+src+'.webp" alt="'+label+'">';document.body.append(el)}
wasteLayer.id='wasteLayer';litterFront.id='litterFront';litterFront.src='props/litter-tray-v6.webp';litterFront.alt='';litterFront.hidden=true;document.body.append(wasteLayer,litterFront);
itemDefs.litter={el:litterTray,label:'貓砂盆',src:'props/litter-tray-v6.webp',w:230,h:132};itemDefs.scoop={el:litterScoop,label:'清潔鏟',src:'props/litter-scoop-v6.webp',w:76,h:110};
let hygiene={layoutVersion:2,need:0,waste:[],cycle:rand(420,660)},toiletJob=null;
try{const raw=JSON.parse(localStorage.getItem('petdemo-hygiene-v6'));if(raw){hygiene.need=clamp(Number(raw.need)||0,0,1);hygiene.cycleIndex=Math.max(0,Number(raw.cycleIndex)||0);hygiene.padWetness=clamp(Number(raw.padWetness)||0,0,1);hygiene.waste=(raw.waste||[]).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)).slice(0,8).map(p=>({...p,age:Math.max(0,Number(p.age)||0),clean:0,u:raw.layoutVersion===2&&Number.isFinite(p.u)?p.u:115+rand(-22,22),v:raw.layoutVersion===2&&Number.isFinite(p.v)?p.v:70+rand(-4,4)}))}const saved=JSON.parse(localStorage.getItem('petdemo-care-v6'));for(const k of ['litter','scoop']){const p=saved?.items?.[k];if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)){care.items[k]={x:clamp(p.x,0,innerWidth-itemDefs[k].w),y:clamp(p.y,0,innerHeight-itemDefs[k].h),angle:0};positionProp(k)}}}catch{}
function saveHygiene(){try{localStorage.setItem('petdemo-hygiene-v6',JSON.stringify(hygiene))}catch{}}
function visibleWaste(w){return !w.inTray||!!care.items.litter}
function litterGeometry(p){return {cx:p.x+115,sandY:p.y+(typeof sandHeight==='function'?sandHeight():70),feet:p.y+(typeof sandHeight==='function'?sandHeight():70),front:p.y+119}}
function litterWastePosition(w,p){w.u=clamp(Number(w.u)||115,58,172);w.v=clamp(Number(w.v)||70,58,79);w.x=p.x+w.u;w.y=p.y+w.v+(1-(hygiene.sand??1))*10}
const wasteNodes=new Map();
function paintWaste(){for(const [w,node]of wasteNodes)if(!hygiene.waste.includes(w)||!visibleWaste(w)){node.remove();wasteNodes.delete(w)}const p=care.items.litter;litterFront.hidden=!p;if(p){litterFront.style.left=p.x+'px';litterFront.style.top=p.y+'px'}for(const w of hygiene.waste){if(!visibleWaste(w))continue;if(w.inTray){litterWastePosition(w,p)}let img=wasteNodes.get(w);if(!img){img=document.createElement('img');wasteNodes.set(w,img);wasteLayer.append(img)}const desiredSrc=w.kind==='poop'?'props/poop-v6.webp':'props/litter-clump-v6.webp';if(img.getAttribute('src')!==desiredSrc)img.src=desiredSrc;img.alt=w.kind==='poop'?'等待清理的便便':'等待清理的尿塊';img.style.left=w.x+'px';img.style.top=w.y+'px';img.style.opacity=String(1-w.clean*.9);img.style.width=(w.kind==='poop'?26:w.inTray?21:25)+'px';img.style.height=(w.kind==='poop'?15:w.inTray?12:17)+'px';}litterTray.classList.toggle('dirty',hygiene.waste.some(w=>w.inTray))}
for(const k of ['litter','scoop'])itemDefs[k].el.onpointerdown=e=>beginPropDrag(k,e);
const persistBeforeToilet=persistCare;persistCare=function(){persistBeforeToilet();saveHygiene()};
const resetBeforeToilet=resetExtras;resetExtras=function(){toiletJob=null;resetBeforeToilet()};
const positionBeforeToilet=positionProp;positionProp=function(key){positionBeforeToilet(key);if(key==='litter'){paintWaste();if(toiletJob&&propDrag?.key==='litter'){cancel();settle()}}};
const storeBeforeToilet=storeItem;storeItem=function(key){if(key==='litter'&&toiletJob){cancel();settle()}storeBeforeToilet(key);paintWaste();saveHygiene()};
positionTray=function(){const r=logo.getBoundingClientRect(),width=tray.offsetWidth||480;tray.style.left=clamp(r.x+r.width/2-width/2,4,Math.max(4,innerWidth-width-4))+'px';tray.style.top=Math.max(4,r.y-(tray.offsetHeight||160)-8)+'px'};
function canUseToilet(){return canPrioritizeMeal()&&propDrag?.key!=='litter'&&!ballResting}
async function startToilet(){if(toiletJob||!out)return;const id=cancel();mode='toiletWalk';nextBehavior=Infinity;toiletJob={id,phase:'wake',kind:(hygiene.cycleIndex||0)%2===1?'poop':'urine'};if(!await wakeUp(id)||toiletJob?.id!==id)return;const p=care.items.litter,g=p?litterGeometry(p):null;
 Object.assign(toiletJob,{phase:'approach',x:p?clamp(p.x-petSize()*.72,0,innerWidth-petSize()):clamp(x-100,10,innerWidth-petSize()),y:p?clamp(g.front-petSize()*234/256,0,ground()):ground(),inTray:!!p,insideX:p?clamp(g.cx-petSize()/2,0,innerWidth-petSize()):0,insideY:p?clamp(g.feet-petSize()*234/256,0,ground()):0});mode='toiletWalk';play('walk')}
function startToiletUse(j,now){mode='toileting';play('backSit');j.phase='use';j.start=now;pet.style.zIndex='52'}
let litterOwnsDepth=false;
function toiletExitTarget(p){
 const size=petSize(),pad=size*.15+12,left=p.x-size-pad,right=p.x+itemDefs.litter.w+pad;
 const canLeft=left>=8,canRight=right<=innerWidth-size-8;
 const target=canLeft?left:canRight?right:(p.x>innerWidth-p.x-itemDefs.litter.w?8:innerWidth-size-8);
 return clamp(target,8,innerWidth-size);
}
function updateToiletDepth(){
 const p=care.items.litter;
 if(!p||!out||['portal','surprise','adventure','perched','roofSlide','feeding','careWalk','satisfied'].includes(mode)){if(litterOwnsDepth&&pet.style.zIndex==='54')pet.style.zIndex='12';litterOwnsDepth=false;return}
 if(toiletJob&&['enter','use','turn','cover'].includes(toiletJob.phase)){litterOwnsDepth=false;pet.style.zIndex='52';return}
 const size=petSize(),overlap=x+size*1.15>p.x&&x-size*.15<p.x+itemDefs.litter.w;
 const exiting=toiletJob?.phase==='exit',inFlight=['airborne','held','landing','wandJump'].includes(mode);
 const front=y+size*234/256>=litterGeometry(p).sandY;
 if(exiting||(overlap&&(front||(litterOwnsDepth&&inFlight)))){pet.style.zIndex='54';litterOwnsDepth=true}
 else if(litterOwnsDepth){if(pet.style.zIndex==='54')pet.style.zIndex='12';litterOwnsDepth=false}
}
function toiletHop(j,now,tx,ty,duration){const k=clamp((now-j.start)/duration,0,1);place(j.sx+(tx-j.sx)*k,j.sy+(ty-j.sy)*k-Math.sin(k*Math.PI)*24);return k===1}
function toiletWalk(j,dt){const dx=j.x-x,dy=j.y-y,d=Math.hypot(dx,dy),step=Math.min(d,95*dt);if(Math.abs(dx)>2)flip=dx>0;if(d>2){walkDistance+=step;place(x+dx/d*step,y+dy/d*step);return false}place(j.x,j.y);return true}
const careTickBeforeToilet=feedingStep;feedingStep=function(dt,now){
 careTickBeforeToilet(dt,now);hygiene.need=clamp(hygiene.need+dt/hygiene.cycle,0,1);
 if(hygiene.need>=1&&!toiletJob&&!mealJob&&!mealReady()&&canUseToilet())startToilet();
 const j=toiletJob;if(j&&j.id===epoch){
 if(j.phase==='approach'&&toiletWalk(j,dt)){
  if(j.inTray){j.phase='enter';j.start=now;j.sx=x;j.sy=y;flip=j.insideX>x;mode='toileting';pet.style.zIndex='52';play('jump')}else startToiletUse(j,now)
 }else if(j.phase==='enter'&&toiletHop(j,now,j.insideX,j.insideY,650)){startToiletUse(j,now)}
 else if(j.phase==='use'&&now-j.start>3600){
  const p=j.inTray?care.items.litter:null,u=115+rand(-24,24),v=70+rand(-4,4);
  if(typeof isDogAvatar==='function'&&isDogAvatar()&&j.kind==='urine'&&p){hygiene.padWetness=clamp((hygiene.padWetness||0)+.34,0,1);paintSand()}else hygiene.waste.push({x:p?p.x+u:x+petSize()*.53,y:p?p.y+v:y+petSize()*.88,age:0,clean:0,inTray:!!p,u,v,kind:j.kind});
  hygiene.waste=hygiene.waste.slice(-8);hygiene.cycleIndex=(hygiene.cycleIndex||0)+1;hygiene.need=0;hygiene.cycle=rand(420,660);paintWaste();saveHygiene();play('front');j.phase='turn';j.start=now
 }else if(j.phase==='turn'&&now-j.start>450){flip=true;play('ballTap');j.phase='cover';j.start=now}
 else if(j.phase==='cover'&&now-j.start>850){j.phase='exit';j.start=now;j.sx=x;j.sy=y;j.x=care.items.litter?toiletExitTarget(care.items.litter):clamp(x-170,8,innerWidth-petSize());j.y=ground();mode='toiletWalk';flip=j.x>x;pet.style.zIndex='54';litterOwnsDepth=true;play('jump')}
 else if(j.phase==='exit'&&toiletHop(j,now,j.x,j.y,700)){toiletJob=null;play('land');mode='landing';updateToiletDepth();const id=epoch;setTimeout(()=>{if(epoch===id&&mode==='landing')settle()},250);persistCare()}
 }
 sanitationStep(dt,now);
 if(hygiene.need>.82&&!toiletJob&&out&&mode==='resting'){needBubble.hidden=false;needBubble.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 10h18l-3 9H6z M7 6h1 M12 5h1 M16 7h1"/></svg>'}
};
const previewToilet=document.createElement('button');previewToilet.dataset.demo='toilet';previewToilet.textContent='如廁與清潔';previewToilet.onclick=async()=>{if(!out)await jumpLogo();humanInteraction();chasing=false;ballResting=false;care.contents={food:0,water:0,powder:0};takeItem('litter',clamp(x+180,10,innerWidth-240),innerHeight-144);takeItem('scoop',clamp(x-85,10,innerWidth-90),innerHeight-125);hygiene.need=1;const id=cancel();if(await wakeUp(id))settle()};$('#demos').append(previewToilet);
renderTray();paintWaste();
function finishScoopDrop(){if(propDrag?.key==='scoop')pickUpClump()}
document.addEventListener('pointerup',finishScoopDrop,true);
litterScoop.title='將鏟面拖到砂塊上放開，即可清理';
