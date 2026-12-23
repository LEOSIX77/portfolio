// A damped, articulated rope hangs from the tip of the wand. The handle is not a pivot orbit.
let ropeNodes=null,wandInteraction=null,wandRestUntil=0;
const initFeatherBeforeRope=initFeather;
initFeather=function(){initFeatherBeforeRope();const a=wandAnchor();ropeNodes=Array.from({length:9},(_,i)=>({x:a.x,y:a.y+i*14,px:a.x,py:a.y+i*14}))};
const resetBeforeWand=resetExtras;
resetExtras=function(){wandInteraction=null;resetBeforeWand()};
function heldFeatherPoint(){
 const j=wandInteraction;if(!j)return null;
 if(j.kind==='kick')return{x:x+petSize()*(flip?.78:.22),y:y+petSize()*.78-16+Math.sin((performance.now()-j.start)/95)*3};
 if(j.caught)return{x:x+petSize()*(flip?.73:.27),y:y+petSize()*.44};
 return null;
}
wandPhysics=function(dt){
 if(rope.width!==innerWidth||rope.height!==innerHeight){rope.width=innerWidth;rope.height=innerHeight}ropeCtx.clearRect(0,0,innerWidth,innerHeight);
 feather.hidden=wand.hidden;if(wand.hidden){ropeNodes=null;return}if(!featherBody)initFeather();
 wandSpin+=(-wandAngle*24-wandSpin*9)*dt;wandAngle=clamp(wandAngle+wandSpin*dt,-45,45);positionWand();
 const a=wandAnchor(),count=8,length=112,segment=length/count;
 if(!ropeNodes)ropeNodes=Array.from({length:count+1},(_,i)=>({x:a.x,y:a.y+i*segment,px:a.x,py:a.y+i*segment}));
 const h=Math.min(.025,Math.max(.001,dt)),steps=Math.max(1,Math.ceil(dt/h)),step=dt/steps,old={x:featherBody.x,y:featherBody.y};
 let grabbed=heldFeatherPoint();
 if(grabbed&&Math.hypot(grabbed.x-a.x,grabbed.y-a.y)>length+25){if(wandInteraction.kind==='kick'){wandInteraction=null;mode='playing';play('ballReady');wandRestUntil=performance.now()+1300}else wandInteraction.caught=false;grabbed=null}
 for(let sub=0;sub<steps;sub++){
  for(let i=1;i<=count;i++){const n=ropeNodes[i],vx=(n.x-n.px)*Math.exp(-3.8*step),vy=(n.y-n.py)*Math.exp(-3.8*step);n.px=n.x;n.py=n.y;n.x+=clamp(vx,-16,16);n.y+=clamp(vy,-16,16)+950*step*step}
  for(let k=0;k<32;k++){
   ropeNodes[0].x=a.x;ropeNodes[0].y=a.y;
   if(grabbed)Object.assign(ropeNodes[count],grabbed);
   for(let i=0;i<count;i++){const p=ropeNodes[i],q=ropeNodes[i+1],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||1,error=(d-segment)/d,weight=i===0?1:.5;if(i>0){p.x+=dx*error*.5;p.y+=dy*error*.5}if(!(grabbed&&i===count-1)){q.x-=dx*error*weight;q.y-=dy*error*weight}}
   for(let i=1;i<=count;i++){ropeNodes[i].x=clamp(ropeNodes[i].x,5,innerWidth-5);ropeNodes[i].y=Math.min(ropeNodes[i].y,innerHeight-62)}
  }
 }
 const tip=ropeNodes[count],td=Math.hypot(tip.x-a.x,tip.y-a.y);if(td>length){tip.x=a.x+(tip.x-a.x)/td*length;tip.y=a.y+(tip.y-a.y)/td*length}Object.assign(featherBody,{x:tip.x,y:tip.y,vx:(tip.x-old.x)/Math.max(dt,.001),vy:(tip.y-old.y)/Math.max(dt,.001)});
 ropeCtx.strokeStyle='#726d62';ropeCtx.lineWidth=2;ropeCtx.lineCap='round';ropeCtx.lineJoin='round';ropeCtx.beginPath();ropeCtx.moveTo(a.x,a.y);
 for(let i=1;i<count;i++){const p=ropeNodes[i],q=ropeNodes[i+1];ropeCtx.quadraticCurveTo(p.x,p.y,(p.x+q.x)/2,(p.y+q.y)/2)}ropeCtx.lineTo(tip.x,tip.y);ropeCtx.stroke();
 const prev=ropeNodes[count-1],angle=clamp(-Math.atan2(tip.x-prev.x,tip.y-prev.y)*180/Math.PI,-80,80);feather.style.left=(tip.x-18)+'px';feather.style.top=tip.y+'px';feather.style.transform='rotate('+angle+'deg)';lastAnchor=a;
};
function beginWandJump(now){
 moveJob=null;mode='wandJump';flip=featherBody.x>x+petSize()/2;
 const sx=x,sy=y,target=clamp(featherBody.x-petSize()*(flip?.73:.27),0,innerWidth-petSize()),height=clamp(y+petSize()*.44-featherBody.y,65,210);
 wandInteraction={kind:'jump',start:now,sx,sy,tx:clamp(target,sx-125,sx+125),height,caught:false,phase:'prepare'};play('ballCatch');
}
function wandInteractionTick(now){
 const j=wandInteraction;if(!j)return;
 if(j.kind==='kick'){if(now-j.start>1350){wandInteraction=null;mode='playing';play('ballReady');wandRestUntil=now+1200}return}
 const elapsed=now-j.start;
 if(elapsed<230)return;
 if(j.phase==='prepare'){j.phase='air';play('jump')}
 const p=clamp((elapsed-230)/950,0,1),arc=4*p*(1-p);
 place(j.sx+(j.tx-j.sx)*p,j.sy-j.height*arc);
 if(!j.caught&&p>.22&&p<.65){const paw={x:x+petSize()*(flip?.73:.27),y:y+petSize()*.44};if(Math.hypot(featherBody.x-paw.x,featherBody.y-paw.y)<50){j.caught=true;rewardMood(1)}}
 if(p===1){wandInteraction=null;mode='landing';play('land');wandRestUntil=now+800;const id=epoch;setTimeout(()=>{if(epoch===id&&mode==='landing'){mode='playing';play('ballReady')}},270)}
}
toyTick=function(dt,now){
 wandPhysics(dt);
 if(wandInteraction){wandInteractionTick(now);return}
 if(!toyEnabled||!out||drag||!menu.hidden||['portal','surprise','dizzy','feeding','careWalk','satisfied','held','roofSlide','rolling','toiletWalk','toileting','airborne','landing','sleeping','transition'].includes(mode))return;
 if(ballContact){contactTick(now);return}
 const wandActive=!wand.hidden&&featherBody&&(wandDrag||now<wandActiveUntil);
 if(wandActive&&!petBody&&now>wandRestUntil){
  chasing=false;if(now<wandStrikeUntil)return;
  const d=followToy(featherBody.x,dt,210),feet=y+petSize()*234/256,height=feet-featherBody.y;
  if(d<100&&height>100&&height<310&&now>nextBat){beginWandJump(now);nextBat=now+1900;return}
  if(d<32&&height<=100&&now>nextBat){
   moveJob=null;mode='playing';flip=featherBody.x>x+petSize()/2;
   if(Math.random()<.45&&Math.hypot(wandAnchor().x-(x+petSize()*(flip?.78:.22)),wandAnchor().y-(y+petSize()*.78-16))<130){wandInteraction={kind:'kick',start:now};mode='wandKick';play('ballKick')}else{play('ballTap');const n=ropeNodes?.at(-1);if(n){n.px=n.x-(flip?7:-7);n.py=n.y+5}}
   wandStrikeUntil=now+650;nextBat=now+1200;rewardMood(.6)
  }
  return;
 }
 if(chasing&&!ballDrag&&ballBody&&['resting','walking','playing','transition'].includes(mode)){
  const d=followToy(ballBody.x+27,dt,245);
  if(d<30&&now>nextBat&&Math.abs(ballBody.y+27-(y+petSize()*.84))<52){moveJob=null;const n=Math.random();startBallContact(n<.34?'tap':n<.56?'catch':n<.76?'scoop':'kick')}
  if(now>chaseUntil){chasing=false;moveJob=null;play('ballReady');mode='resting';nextBehavior=now+4000}
 }
 if(!wandActive&&mode==='playing'&&!chasing&&!ballContact&&now>wandRestUntil){settle()}
 if((chasing||wandDrag)&&toyIntensity>18&&now-lastDizzy>30000)dizzyReaction();
};

const wandDownWithWake=wand.onpointerdown;wand.onpointerdown=e=>{if(e.button!==0)return;const sleeping=['sideHold','loafHold'].includes(anim),id=epoch;wandDownWithWake(e);if(sleeping)wakeUp(id).then(ok=>{if(ok&&!wand.hidden){mode='playing';play('ballReady')}})};
const storeBeforeWand=storeItem;storeItem=function(key){if(key==='wand'&&wandInteraction){cancel();if(y<ground()-10){mode='airborne';petBody={vx:0,vy:0};play('held')}else settle()}storeBeforeWand(key)};
