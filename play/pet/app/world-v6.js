// Short play bouts with clear owner-triggered resumes, and the cottage as a sloped collider.
let roofSlide=null,ballPlayEffort=0,ballResting=false,ballBoutLimit=rand(24,38),ballLastX=0;
const resetBeforeWorld=resetExtras;resetExtras=function(){roofSlide=null;resetBeforeWorld()};
const contactBeforeWorld=startBallContact;startBallContact=function(kind){contactBeforeWorld(kind);if(ballContact){ballContact.farThrow=Math.random()<.70;ballContact.highThrow=Math.random()<.45}};
const contactTickBeforeWorld=contactTick;contactTick=function(now){const c=ballContact,was=c?.released;contactTickBeforeWorld(now);if(c&&c.released&&!was&&ballBody){const center=ballBody.x+27,dir=center>innerWidth*.68?-1:center<innerWidth*.32?1:c.dir;if(c.kind==='scoop'||c.farThrow){ballBody.vx=dir*rand(330,520);ballBody.vy=-(c.highThrow||c.kind==='scoop'?rand(420,550):rand(180,280))}nextBat=now+rand(650,950)}};
async function pauseBallPlay(){if(ballResting)return;ballResting=true;chasing=false;moveJob=null;endBallContact();const id=cancel();mode='transition';play('sleep');await wait(1600);if(id===epoch){settle('loafHold');nextBehavior=Infinity}}
async function resumeBallPlay(){if(!out||!ballBody)return;ballResting=false;ballPlayEffort=0;ballBoutLimit=rand(24,38);const id=cancel();if(!await wakeUp(id))return;chasing=true;chaseUntil=performance.now()+90000;mode='playing';play('ballReady');nextBehavior=Infinity;ballLastX=x}
const spawnBeforeWorld=spawnBall;spawnBall=function(){ballResting=false;ballPlayEffort=0;ballBoutLimit=rand(24,38);spawnBeforeWorld();chaseUntil=performance.now()+90000;ballLastX=x};
const releaseBallBeforeWorld=ball.onpointerup;ball.onpointerup=e=>{const resume=ballResting;releaseBallBeforeWorld(e);if((resume||['sideHold','loafHold'].includes(anim))&&!ball.hidden&&ballBody)resumeBallPlay();else if(ballBody){ballPlayEffort=0;chaseUntil=performance.now()+90000}};
const storeBeforeWorld=storeItem;storeItem=function(key){storeBeforeWorld(key);if(key==='ball'){const rested=ballResting;ballResting=false;ballPlayEffort=0;if(rested&&out){nextBehavior=performance.now()+rand(15000,25000)}}};
const chooseBeforeWorld=chooseBehavior;chooseBehavior=function(){if(ballResting){nextBehavior=Infinity;return}chooseBeforeWorld()};
const actionBeforeWorld=action;action=async function(name,automatic=false){
 if(name==='bellyLounge'){if(!automatic)humanInteraction();if(!ready||mode==='portal'||mode==='transition')return;if(!out)await jumpLogo();const id=cancel();if(!await wakeUp(id))return;if(y<ground()-15){settle();return}mode='transition';nextBehavior=Infinity;play('side');await wait(1650);if(epoch!==id)return;play('bellyDown');const sx=x,sy=y,dx=x>innerWidth/2?-28:28;await tween(1000,id,k=>place(clamp(sx+dx*(k*k*(3-2*k)),0,innerWidth-petSize()),sy));if(epoch!==id)return;mode='resting';play('bellyHold');nextBlink=Infinity;nextBehavior=performance.now()+rand(25000,65000);updateObserver();return}
 if(name!=='roll'){return actionBeforeWorld(name,automatic)}
 if(!automatic)humanInteraction();if(!ready||mode==='portal')return;if(!out)await jumpLogo();
 const id=cancel();if(!await wakeUp(id))return;mode='rolling';nextBehavior=Infinity;
 // Ease down first, then let the grounded roll carry the body across the surface.
 const floor=ground();if(y<floor-15){mode='airborne';petBody={vx:0,vy:0};play('held');return}
 play('side');await wait(1650);if(id!==epoch)return;
 const r=logo.getBoundingClientRect(),spaceLeft=x,spaceRight=Math.max(0,r.x-25-petSize()-x);let dir=spaceLeft>spaceRight?-1:1;
 play('roll');const sx=x,distance=Math.min(135,dir<0?spaceLeft:spaceRight),start=performance.now();let last=0;
 await new Promise(resolve=>{function step(t){if(id!==epoch){resolve();return}const p=clamp((t-start)/1450,0,1),half=p<.5?p*2:(1-p)*2,progress=half*half*(3-2*half),dx=dir*distance*progress;place(sx+dx,floor);last=dx;if(p<1)requestAnimationFrame(step);else resolve()}requestAnimationFrame(step)});
 if(id!==epoch)return;play('wakeSide');await wait(1750);if(id===epoch)settle();
};
function roofAt(cx){const r=logo.getBoundingClientRect(),apexX=r.x+r.width*.445,apexY=r.y+r.height*.025,left=r.x+r.width*.02,right=r.x+r.width*.98,eaveY=r.y+r.height*.475;if(cx<left||cx>right)return null;const side=cx<apexX?-1:1,edge=side<0?left:right,slope=(eaveY-apexY)/Math.abs(edge-apexX);return {y:apexY+Math.abs(cx-apexX)*slope,slope,side,left,right,apexX,apexY}}
function slideOnRoof(dt){const r=roofSlide;if(!r)return;const roof=roofAt(r.cx);if(!roof){roofSlide=null;pet.style.transform='';mode='airborne';petBody={vx:r.side*r.speed,vy:80};play('held');return}r.speed=Math.min(210,r.speed+dt*350*roof.slope);r.cx+=r.side*r.speed*dt;const next=roofAt(r.cx);const maxCenter=innerWidth-petSize()/2;if(r.cx>maxCenter||r.cx<petSize()/2){roofSlide=null;pet.style.transform='';pet.style.transformOrigin='';mode='airborne';petBody={vx:r.side*35,vy:90};play('held');return}if(!next){roofSlide=null;pet.style.transform='';mode='airborne';petBody={vx:r.side*r.speed,vy:70};play('held');return}place(r.cx-petSize()/2,next.y-petSize()*234/256);pet.style.transformOrigin='50% 91.4%';pet.style.transform='rotate('+(r.side*Math.atan(next.slope)*180/Math.PI*.38)+'deg)';flip=r.side>0;}
const extraBeforeWorld=extraTick;extraTick=function(dt,now){
 if(petBody&&petBody.vy>=0&&!drag&&mode==='airborne'){
  const cx=x+petSize()/2,roof=roofAt(cx),feet=y+petSize()*234/256;
  if(roof&&feet<=roof.y+16&&feet+Math.max(3,petBody.vy*dt+950*dt*dt)>=roof.y){const side=Math.abs(cx-roof.apexX)<12?(petBody.vx<0?-1:1):roof.side;roofSlide={cx,side,speed:Math.max(18,Math.abs(petBody.vx)*.4)};petBody=null;mode='roofSlide';moveJob=null;pet.style.zIndex='19';play('ballReady');}
 }
 if(roofSlide)slideOnRoof(dt);
 extraBeforeWorld(dt,now);
 if(chasing&&ballBody&&!ballDrag&&!drag&&!mealJob){const distance=Math.abs(x-ballLastX);ballPlayEffort+=dt*.22+distance/85;if(ballContact)ballPlayEffort+=dt*.8;ballLastX=x;if(ballPlayEffort>ballBoutLimit&&!ballContact&&mode!=='airborne')pauseBallPlay()}else ballLastX=x;
 if(ballResting&&chasing)chasing=false;
};

const loungePreview=document.createElement('button');loungePreview.textContent='躺著發呆';loungePreview.dataset.demo='bellyLounge';loungePreview.onclick=()=>action('bellyLounge');$('#demos').append(loungePreview);
