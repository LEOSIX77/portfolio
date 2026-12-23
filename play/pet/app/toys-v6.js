// Contact animations own the ball until the paw releases it; every toy pose is lateral.
Object.assign(clips,{
 ballReady:{dir:'ball-v6',frames:[0],fps:1,right:true},
 ballTap:{dir:'ball-v6',frames:[0,1,2,3],fps:7,right:true},
 ballCatch:{dir:'ball-v6',frames:[4,5,6,6,7],fps:6,right:true},
 ballScoop:{dir:'ball-v6',frames:[8,9,10,11],fps:6,right:true},
 ballKick:{dir:'kick-v6',frames:[0,1,2,3,4,3,2,3,4,3,2,1,5],fps:7,right:true},
 bellyDown:{dir:'stable-daily',frames:[6,7,8,9],fps:4},
 bellyHold:{dir:'stable-daily',frames:[9],fps:1},
 bellyUp:{dir:'stable-daily',frames:[9,8,7,6],fps:4},
 backSit:{dir:'life-v6',frames:[0],fps:1},
 standLook:{dir:'life-v6',frames:[4,5,6,6,6,5,7],fps:3},
 archHop:{dir:'arch-v6',frames:[0,1,2,3,4,5,6,0],fps:8,right:true},
 lateralRest:{dir:'arch-v6',frames:[0],fps:1,right:true}
});
clips.eat={dir:'eat-v6',frames:[0,1,2,3],fps:4,loop:true,right:true};
clips.sideHold={dir:'side-breath-v6',frames:[0,1,2,3],fps:.7,loop:true};
clips.loafHold={dir:'loaf-breath-v6',frames:[0,1,2,3],fps:.7,loop:true};
const sleepMeshes=new Map;
function breathDisplacement(px,py,side,amount){
 const cx=side?143:130,cy=side?177:181,rx=side?80:83,ry=side?52:61;
 const q=((px-cx)/rx)**2+((py-cy)/ry)**2;
 const torso=Math.pow(Math.max(0,1-q),2);
 // Fully protect the face and ears, with a broad, smooth falloff at the shoulder.
 const hx=side?47:98,hy=side?199:196,hrx=side?43:62,hry=side?39:55;
 const headQ=((px-hx)/hrx)**2+((py-hy)/hry)**2;
 const protect=clamp((headQ-1)/.7,0,1),feet=clamp((226-py)/24,0,1);
 const w=torso*protect*feet;
 return {x:px+(px-cx)*.015*w*amount,y:py-1.8*w*amount};
}
function drawMeshTriangle(c,img,src,dst){
 const [a,b,d]=src,[p,q,r]=dst,den=(b.x-a.x)*(d.y-a.y)-(d.x-a.x)*(b.y-a.y);
 const aa=((q.x-p.x)*(d.y-a.y)-(r.x-p.x)*(b.y-a.y))/den,cc=((r.x-p.x)*(b.x-a.x)-(q.x-p.x)*(d.x-a.x))/den;
 const bb=((q.y-p.y)*(d.y-a.y)-(r.y-p.y)*(b.y-a.y))/den,dd=((r.y-p.y)*(b.x-a.x)-(q.y-p.y)*(d.x-a.x))/den;
 c.save();c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.lineTo(r.x,r.y);c.closePath();c.clip();c.transform(aa,bb,cc,dd,p.x-aa*a.x-cc*a.y,p.y-bb*a.x-dd*a.y);c.drawImage(img,0,0,256,256);c.restore();
}
function drawSleepRig(c,now,pose=anim,started=animStart){
 const side=pose==='sideHold',img=assets[side?'sleep-v4/11':'loaf-v5/5'];
 if(!img)return;
 const elapsed=Math.max(0,now-started)/1000,phase=elapsed/(side?5.8:5.2),amount=(1-Math.cos(phase*Math.PI*2))*.5;
 // Fixed base guarantees no transparent seams; only a sub-pixel rib-cage mesh moves.
 c.drawImage(img,0,0,256,256);if(amount<.00001)return;
 const mesh=side?'side':'loaf';let points=sleepMeshes.get(mesh);
 if(!points){points=[];for(let yy=112;yy<240;yy+=8)for(let xx=8;xx<248;xx+=8){const a={x:xx,y:yy},b={x:xx+8,y:yy},d={x:xx,y:yy+8},e={x:xx+8,y:yy+8};if([a,b,d,e].some(p=>Math.hypot(breathDisplacement(p.x,p.y,side,1).x-p.x,breathDisplacement(p.x,p.y,side,1).y-p.y)>.005)){points.push([a,b,d],[b,e,d])}}sleepMeshes.set(mesh,points)}
 for(const tri of points)drawMeshTriangle(c,img,tri,tri.map(p=>breathDisplacement(p.x,p.y,side,amount)));
}

const backBodyImage=new Image,backTailImage=new Image;
backBodyImage.src='props/back-body-v6.webp';backTailImage.src='props/back-tail-v6.webp';
function drawBackRig(c,now){
 // Identical body pixels on every frame. A textured tail bends along a continuous curve.
 c.drawImage(backBodyImage,0,0,256,256);
 if(!backTailImage.complete||!backTailImage.naturalWidth)return;
 const phase=(now-animStart)/1000,sweep=Math.sin(phase*1.1);
 // A broad curved tail retains its rounded cross-section, including at the tip.
 // The middle sweep stays curled, instead of collapsing to a short vertical spike.
 const points=[];for(let i=0;i<=48;i++){const t=i/48,u=1-t;points.push({x:u*u*u*128+3*u*u*t*93+3*u*t*t*(129+sweep*78)+t*t*t*(148+sweep*65),y:u*u*u*214+3*u*u*t*231+3*u*t*t*252+t*t*t*233})}
 for(let i=0;i<48;i++){const p=points[i],q=points[i+1],length=Math.hypot(q.x-p.x,q.y-p.y),width=25;c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x)-Math.PI/2);c.drawImage(backTailImage,0,backTailImage.height*i/48,backTailImage.width,backTailImage.height/48+1,-width/2,0,width,length+1.3);c.restore()}
}
const v6Assets=Promise.all([...new Set(Object.values(clips).filter(c=>c.dir.endsWith('v6')).flatMap(c=>c.frames.map(f=>c.dir+'/'+f)))].map(k=>new Promise((resolve,reject)=>{const im=new Image;im.onload=()=>{assets[k]=im;resolve()};im.onerror=()=>reject(Error(k));im.src=k.split('/')[0]+'/'+k.split('/')[1].padStart(2,'0')+'.webp'})));
let toyEnabled=false;v6Assets.then(()=>toyEnabled=true);
let featherBody=null,wandAngle=0,wandSpin=0,lastAnchor=null,wandStrikeUntil=0;
const rope=$('#rope'),ropeCtx=rope.getContext('2d'),feather=$('#feather');
function endBallContact(){ballContact=null;ball.style.zIndex='50'}
const resetToys=resetExtras;resetExtras=function(){endBallContact();resetToys()};
function startBallContact(kind){
 if(!ballBody||ballDrag||!out)return;
 moveJob=null;mode='playing';nextBehavior=Infinity;
 const name={tap:'ballTap',catch:'ballCatch',scoop:'ballScoop',kick:'ballKick'}[kind];
 ballContact={kind,start:performance.now(),dir:flip?1:-1,released:false,duration:kind==='kick'?1950:kind==='catch'?900:kind==='scoop'?720:620};
 ballBody.vx=ballBody.vy=0;play(name);ball.style.zIndex='50';
}
function contactTick(now){
 const c=ballContact;if(!c||!ballBody)return;const t=now-c.start;
 const kick=c.kind==='kick',hold=kick?t<1530:c.kind==='catch'?t<600:t<(c.kind==='scoop'?390:260);
 if(hold){
   // Belly grip follows the side-lying pose; hind feet pulse against the captured ball.
   const u=kick&&t>160?.78:.81,offset=kick&&t>260?Math.sin((t-260)/100)*6:0;
   ballBody.x=x+petSize()*(c.dir===1?u:1-u)-27+c.dir*offset;
   ballBody.y=y+petSize()*(kick&&t>160?.78:.84)-27;
   ballBody.angle+=kick?Math.sin(t/90)*3:0;placeBall();
 }else if(!c.released){
   c.released=true;const towardEdge=ballBody.x<65?-1:ballBody.x>innerWidth-120?1:0;
   const dir=towardEdge?-towardEdge:c.dir;
   ballBody.vx=dir*(kick?rand(240,340):c.kind==='scoop'?rand(130,230):rand(170,270));
   ballBody.vy=c.kind==='scoop'?-rand(340,430):kick?-rand(110,190):-rand(65,130);
   ballBody.settled=false;rewardMood(1);
 }
 if(c.released){physics(ballBody,Math.min(.035,(now-(c.last??now))/1000),54,.58,1.8);ballBody.angle+=ballBody.vx*.025;placeBall()}c.last=now;
 if(t>c.duration){endBallContact();mode='playing';play('ballReady');nextBat=now+rand(250,550)}
}
spawnBall=function(){if(!toyEnabled)return;chasing=true;chaseUntil=performance.now()+60000;mode='playing';play('ballReady');ball.hidden=false;ballBody={x:clamp(x+petSize()+20,0,innerWidth-54),y:Math.max(10,y+100),vx:x>innerWidth/2?-160:160,vy:-200,angle:0};nextBehavior=Infinity;placeBall();if(typeof markPlaced==='function')markPlaced('ball');regions()};
spawnWand=function(){chasing=false;moveJob=null;wand.hidden=false;wandPos={x:clamp(x+150,10,innerWidth-160),y:Math.max(20,y-100)};wandAngle=0;initFeather();positionWand();mode='playing';play('ballReady');nextBehavior=Infinity;if(typeof markPlaced==='function')markPlaced('wand');};
positionWand=function(){wand.style.left=wandPos.x+'px';wand.style.top=wandPos.y+'px';wand.style.transform='rotate('+wandAngle+'deg)'};
function wandAnchor(){const a=wandAngle*Math.PI/180;return{x:wandPos.x+128-118*Math.cos(a),y:wandPos.y+14-118*Math.sin(a)}}
function initFeather(){const a=wandAnchor();featherBody={x:a.x-12,y:a.y+108,vx:0,vy:0};lastAnchor=a;feather.hidden=false;}
wand.onpointerdown=e=>{if(e.button!==0)return;humanInteraction();chasing=false;endBallContact();wandDrag={x:e.clientX,y:e.clientY,sx:wandPos.x,sy:wandPos.y,lastX:e.clientX,lastY:e.clientY};wand.setPointerCapture(e.pointerId);if(!featherBody)initFeather();regions()};
wand.onpointermove=e=>{if(!wandDrag)return;const dx=e.clientX-wandDrag.lastX,dy=e.clientY-wandDrag.lastY;wandSpin+=clamp(dx*.8+dy*.3,-60,60);toyIntensity+=Math.hypot(dx,dy)/350;wandActiveUntil=performance.now()+3500;wandDrag.lastX=e.clientX;wandDrag.lastY=e.clientY;wandPos.x=clamp(wandDrag.sx+e.clientX-wandDrag.x,0,innerWidth-150);wandPos.y=clamp(wandDrag.sy+e.clientY-wandDrag.y,0,innerHeight-30);positionWand();};
wand.onpointerup=e=>{if(!wandDrag)return;wandDrag=null;wand.releasePointerCapture(e.pointerId);if(overHouse(e.clientX,e.clientY))storeItem('wand');else persistCare();regions()};wand.onpointercancel=()=>{wandDrag=null;regions()};
function wandPhysics(dt){
 if(rope.width!==innerWidth||rope.height!==innerHeight){rope.width=innerWidth;rope.height=innerHeight}ropeCtx.clearRect(0,0,innerWidth,innerHeight);
 feather.hidden=wand.hidden;if(wand.hidden)return;if(!featherBody)initFeather();
 wandSpin+=(-wandAngle*24-wandSpin*7)*dt;wandAngle=clamp(wandAngle+wandSpin*dt,-58,58);positionWand();
 const a=wandAnchor(),b=featherBody,ox=b.x,oy=b.y;
 // Semi-implicit gravity + unilateral rope constraint: string can sag, never push.
 b.vy+=620*dt;b.vx*=Math.exp(-1.2*dt);b.vy*=Math.exp(-.45*dt);b.x+=b.vx*dt;b.y+=b.vy*dt;
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),length=112;
 if(d>length){b.x=a.x+dx/d*length;b.y=a.y+dy/d*length;if(dt>0){b.vx=clamp((b.x-ox)/dt,-1400,1400);b.vy=clamp((b.y-oy)/dt,-1400,1400)}}
 b.x=clamp(b.x,8,innerWidth-8);if(b.y>innerHeight-60){b.y=innerHeight-60;b.vy=-Math.abs(b.vy)*.15;b.vx*=.96}
 const distance=Math.hypot(b.x-a.x,b.y-a.y),sag=Math.sqrt(Math.max(0,length*length-distance*distance))*.45;
 ropeCtx.strokeStyle='#726d62';ropeCtx.lineWidth=2;ropeCtx.beginPath();ropeCtx.moveTo(a.x,a.y);ropeCtx.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+sag,b.x,b.y);ropeCtx.stroke();
 feather.style.left=(b.x-18)+'px';feather.style.top=b.y+'px';feather.style.transform='rotate('+clamp(-b.vx*.07,-65,65)+'deg)';lastAnchor=a;
}
function toyTick(dt,now){
 wandPhysics(dt);if(!toyEnabled||!out||drag||!menu.hidden||['portal','surprise','dizzy','feeding','careWalk','satisfied','held','roofSlide','rolling','toiletWalk','toileting','airborne','landing'].includes(mode))return;
 if(ballContact){contactTick(now);return}
 if(chasing&&!ballDrag&&ballBody&&['resting','walking','playing','transition'].includes(mode)){
  const distance=followToy(ballBody.x+27,dt,245);
  if(distance<30&&now>nextBat&&Math.abs(ballBody.y+27-(y+petSize()*.84))<52){moveJob=null;const n=Math.random();startBallContact(n<.34?'tap':n<.56?'catch':n<.76?'scoop':'kick')}
  if(now>chaseUntil){chasing=false;moveJob=null;play('ballReady');mode='resting';nextBehavior=now+4000}
 }
 if(!wand.hidden&&featherBody&&(wandDrag||now<wandActiveUntil)&&!petBody){
  if(now<wandStrikeUntil)return;const d=followToy(featherBody.x,dt,210);
  if(d<32&&now>nextBat){moveJob=null;mode='playing';play('ballTap');featherBody.vx+=(flip?1:-1)*180;featherBody.vy-=110;wandStrikeUntil=now+650;nextBat=now+950;rewardMood(.6)}
 }
 if((chasing||wandDrag)&&toyIntensity>18&&now-lastDizzy>30000)dizzyReaction();
}
const ballDown=ball.onpointerdown;ball.onpointerdown=e=>{endBallContact();ballDown(e)};
const ballUp=ball.onpointerup;ball.onpointerup=e=>{ballUp(e);if(overHouse(e.clientX,e.clientY))storeItem('ball');else persistCare()};
