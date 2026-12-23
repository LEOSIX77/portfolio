'use strict';
const canvas=document.querySelector('#scene'),ctx=canvas.getContext('2d'),shelf=document.querySelector('#supplies'),menu=document.querySelector('#menu'),status=document.querySelector('#status');
if(window.desktop)document.body.classList.add('desktop');
const clamp=(v,a,b)=>Math.max(a,Math.min(Math.max(a,b),v)),rand=(a,b)=>a+Math.random()*(b-a),key='petdemo-golden-dog-v1';
const images={},frames={},defs={bowl:{label:'空碗',src:'white-bowl-empty.webp',w:70,h:50},water:{label:'水壺',src:'water-jug-v6.webp',w:82,h:88},milk:{label:'羊奶粉',src:'milk-product-v6.webp',w:72,h:110},ball:{label:'球',src:'ball.webp',w:42,h:42},pad:{label:'尿墊',src:'puppy-pad-v6.webp',w:180,h:105},tongs:{label:'清潔夾',src:'poop-tongs-v6.webp',w:72,h:105}};
let data={items:{},water:0,powder:0,wet:0,waste:[],mood:70,need:0,cycle:0,resumeMeal:false},ready=false,t=0,last=0,drag=null,hoverHouse=false,hoverUntil=0,heartUntil=0,stroke=[],lastPet=0,paused=false,particles=[],pourClock=0,saveClock=0,playEffort=0,toiletWait=0,heldWaste=null;
try{const saved=JSON.parse(localStorage.getItem(key));if(saved){data.resumeMeal=!!saved.resumeMeal;for(const k of ['water','powder','wet','mood','need','cycle'])if(Number.isFinite(saved[k]))data[k]=saved[k];data.water=clamp(data.water,0,25);data.powder=clamp(data.powder,0,10);data.wet=clamp(data.wet,0,1);data.mood=clamp(data.mood,0,100);data.need=clamp(data.need,0,1);data.waste=Array.isArray(saved.waste)?saved.waste.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)).slice(-8):[];for(const k of Object.keys(defs)){const p=saved.items?.[k];if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))data.items[k]={x:p.x,y:p.y,angle:0}}}}catch{}
const dog={x:0,y:0,w:270,h:216,face:1,state:'home',age:0,clip:'sleep',distance:0,until:20,target:null,after:null,vx:0,vy:0,carry:false,fetchOrigin:0,old:null,fade:1};
let ball={vx:0,vy:0},house={x:0,y:0,w:290,h:270},size={w:innerWidth,h:innerHeight};
const clips={sit:{prefix:'daily',ids:[0,1,2,3,2,1],fps:2},stand:{prefix:'daily',ids:[12],fps:1},walk:{prefix:'lowwalk',ids:Array.from({length:8},(_,i)=>i),stride:96,sourceWidth:320},run:{prefix:'gait',ids:[8,9,10,11,12,13,14,15],stride:170,sourceWidth:270},lie:{prefix:'daily',ids:[12,13,14,15],fps:2.5,once:true},wake:{prefix:'daily',ids:[15,14,13,12],fps:2.5,once:true},sleep:{prefix:'care',ids:[0,1,2,3,2,1],fps:.8},sniff:{prefix:'care',ids:[4],fps:1},eat:{prefix:'care',ids:[5,6,5,6],fps:3},pickup:{prefix:'care',ids:[8,9,10,11],fps:3,once:true},toilet:{prefix:'care',ids:[12,13,14,14,14,15],fps:1.2,once:true},happy:{prefix:'daily',ids:[1,3,1,0],fps:2},held:{prefix:'daily',ids:[12],fps:1}};
Object.assign(clips,{doorOut:{prefix:'door',ids:[0,1,2,3],fps:4,once:true},doorTurnOut:{prefix:'door',ids:[4,5,6,7],fps:5,once:true},doorTurnIn:{prefix:'door',ids:[8,9,10,11],fps:5,once:true},doorIn:{prefix:'door',ids:[12,13,14,15],fps:4,once:true},
 stretch:{prefix:'expressions',ids:[0,1,2,2,1,0],fps:2.5,once:true},
 tilt:{prefix:'expressions',ids:[4,5,6,6,5,4],fps:2,once:true},
 shake:{prefix:'expressions',ids:[8,9,10,9,10,11],fps:6,once:true},
 wag:{prefix:'expressions',ids:[12,13,14,15,12],fps:3},
 sideDown:{prefix:'rest',ids:[0,1,2,3],fps:2,once:true},
 sideRest:{prefix:'rest',ids:[4,5,6,7,6,5],fps:.7},
 sideUp:{prefix:'rest',ids:[8,9,10,11],fps:2,once:true},
 invite:{prefix:'rest',ids:[12,13,14,14,13,12],fps:3,once:true},
 jumpCatch:{prefix:'catch',ids:[0,1,2,3],fps:10,once:true},
 catchFall:{prefix:'catch',ids:[4,5],fps:5,once:true},
 missFall:{prefix:'catch',ids:[8,9],fps:5,once:true},
 catchLand:{prefix:'catch',ids:[6,7],fps:6,once:true},
 missLand:{prefix:'catch',ids:[10,11],fps:6,once:true},
 giveBall:{prefix:'catch',ids:[12,13,14,15],fps:3,once:true}
});
let lastDailyAction='',nextDailyActionAt=0;
function action(name,after=idle){wakeThen(()=>{setState(name,name,name==='wag'?4:clips[name].ids.length/clips[name].fps);dog.after=after})}
function sideRest(){wakeThen(()=>{setState('lie','lie',1.6);dog.restSide=true})}
function finishReturn(){setState('return','walk');dog.target={x:clamp(dog.fetchOrigin-dog.w*.5,0,size.w-dog.w)}}
function persist(){try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
function floor(){return size.h-10-dog.h*238/256}function door(){const p=PetHouse.geometry(house);return{x:p.centerX,y:p.feetY}}
function setState(state,clip,duration=0){if(dog.clip!==clip){dog.old=currentImage();dog.oldGrip=gripPoint();dog.fade=0}dog.state=state;dog.clip=clip;dog.age=0;dog.until=duration;dog.target=null}
function idle(){setState('idle','stand',rand(12,28));dog.vx=dog.vy=0}
function reward(n=5){data.mood=clamp(data.mood+n,0,100);heartUntil=t+2;persist()}
function currentImage(){const c=clips[dog.clip];let phase=c.stride?(c.sourceWidth?PetGait.phase(dog.distance,dog.w,c.sourceWidth,c.stride,c.ids.length):dog.distance/c.stride*c.ids.length):dog.age*(c.fps||1);let i=c.once?Math.min(c.ids.length-1,Math.floor(phase)):Math.floor(phase)%c.ids.length;return frames[c.prefix+'-'+c.ids[i]]}
function wakeThen(fn){if(['sideRest','sideDown'].includes(dog.clip)){setState('wake','sideUp',2);dog.after=fn}else if(['sleep','lie'].includes(dog.clip)){dog.restSide=false;setState('wake','wake',1.6);dog.after=fn}else fn()}
function travel(x,y,after,speed=85){wakeThen(()=>{setState('travel',speed>140?'run':'walk');dog.target={x:clamp(x,0,size.w-dog.w),y:clamp(y,0,floor()),after,speed};dog.face=dog.target.x>=dog.x?1:-1})}
function stop(){const falling=dog.state==='jumpCatch'||dog.state==='air';dog.target=null;dog.after=null;dog.carry=false;dog.restSide=false;dog.pendingFetch=false;playEffort=0;idle();if(falling)setState('air','held')}
const houseStates=['wakeInside','exit','exitTurn','exitWalk','enterTurn','enter','homeLie'];
function portalBusy(){return dog.homeJourney||houseStates.includes(dog.state)}
function outsideHouseX(){return clamp(house.x-dog.w-24,0,size.w-dog.w)}
function goHome(){
 if(portalBusy()||['air','held','jumpCatch','fetchLand'].includes(dog.state))return;
 dog.carry=false;dog.after=null;
 if(dog.state==='home'){const p=door();dog.x=p.x-dog.w*.5;dog.y=p.y-dog.h*238/256;dog.face=1;dog.homeJourney=true;setState('wakeInside','wake',1.6);return}
 dog.homeJourney=true;dog.pendingFetch=false;
 const p=door();travel(p.x-dog.w*.5,floor(),()=>{dog.face=1;setState('enterTurn','doorTurnIn',.8)});
}

function take(k,x,y){const d=defs[k];if(!data.items[k])data.items[k]={x:clamp(x??house.x-d.w-20,0,size.w-d.w),y:clamp(y??size.h-d.h-12,0,size.h-d.h),angle:0};renderShelf();persist()}
function store(k){if((k==='ball'&&['fetch','pickup','return','jumpCatch','fetchLand','giveBall','waitThrow'].includes(dog.state))||(k==='bowl'&&['meal','travel'].includes(dog.state))||(k==='pad'&&['toilet','travel'].includes(dog.state)))stop();delete data.items[k];renderShelf();persist()}
function renderShelf(){shelf.replaceChildren();for(const [k,d]of Object.entries(defs)){const b=document.createElement('button');b.title=d.label+'：拖出使用，拖回小屋收納';b.innerHTML='<img src="props/'+d.src+'" alt=""><br>'+d.label;b.className=data.items[k]?'empty':'';b.setAttribute('aria-label',data.items[k]?d.label+'已放在桌面':'拿取'+d.label);b.onpointerdown=e=>{if(e.button||data.items[k])return;e.preventDefault();take(k,e.clientX-d.w/2,e.clientY-d.h/2);beginDrag(k,e);shelf.hidden=true};shelf.append(b)}}
function layout(){size={w:innerWidth,h:innerHeight};const dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(size.w*dpr);canvas.height=Math.round(size.h*dpr);canvas.style.width=size.w+'px';canvas.style.height=size.h+'px';ctx.setTransform(dpr,0,0,dpr,0,0);house.w=Math.min(420,size.w*.48);house.h=house.w*270/290;house.x=size.w-house.w-12;house.y=size.h-house.h;dog.w=Math.min(270,house.w*.72);dog.h=dog.w*.8;dog.x=clamp(dog.x,0,size.w-dog.w);dog.y=clamp(dog.y,0,floor());for(const [k,p]of Object.entries(data.items)){p.x=clamp(p.x,0,size.w-defs[k].w);p.y=clamp(p.y,0,size.h-defs[k].h)}shelf.style.left=clamp(house.x+house.w/2-153,4,size.w-306)+'px';shelf.style.top=Math.max(4,house.y-170)+'px';persist()}
function within(x,y,r){return x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h}
function hit(x,y){for(const [k,p]of Object.entries(data.items).reverse()){const d=defs[k];if(within(x,y,{...p,w:d.w,h:d.h}))return k}if(!['home','wakeInside','homeLie'].includes(dog.state)&&within(x,y,{x:dog.x+dog.w*.08,y:dog.y+dog.h*.12,w:dog.w*.84,h:dog.h*.81}))return 'dog';if(within(x,y,house))return 'house';return null}
function beginDrag(k,e){const p=k==='dog'?dog:data.items[k];if(!p)return;if(k==='dog'&&portalBusy())return;if(k==='dog'){dog.carry=false;dog.target=null;dog.after=null;setState('held','held')}if(k==='ball'){dog.carry=false;if(['fetch','return','pickup','fetchLand','giveBall','waitThrow'].includes(dog.state))idle();ball.vx=ball.vy=0}if(k==='bowl'&&dog.state==='meal')idle();drag={k,id:e.pointerId,owner:canvas,dx:e.clientX-p.x,dy:e.clientY-p.y,startX:e.clientX,lastX:e.clientX,lastY:e.clientY,lastT:t,vx:0,vy:0,angle:0,moved:false};canvas.setPointerCapture(e.pointerId);menu.hidden=true}
function release(e,cancelled=false){if(!drag)return;const d=drag;drag=null;if(d.owner.hasPointerCapture(d.id))d.owner.releasePointerCapture(d.id);if(d.k==='dog'){dog.vx=cancelled?0:clamp(d.vx,-750,750);dog.vy=cancelled?0:clamp(d.vy,-650,650);setState('air','held');if(!d.moved&&!cancelled)reward(1)}else if(!cancelled&&within(e.clientX,e.clientY,house)&&d.moved){store(d.k)}else if(d.k==='ball'){ball.vx=cancelled?0:clamp(d.vx,-800,800);ball.vy=cancelled?0:clamp(d.vy,-850,600);dog.fetchOrigin=clamp(d.startX,60,size.w-60);if(!cancelled)startFetch()}persist()}
canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;const k=hit(e.clientX,e.clientY);if(k==='house'){goHome();return}if(k)beginDrag(k,e);else menu.hidden=true});
document.addEventListener('pointermove',e=>{if(drag){const p=drag.k==='dog'?dog:data.items[drag.k];if(!p)return;const elapsed=Math.max(.012,t-drag.lastT);drag.vx=drag.vx*.35+(e.clientX-drag.lastX)/elapsed*.65;drag.vy=drag.vy*.35+(e.clientY-drag.lastY)/elapsed*.65;drag.moved||=Math.hypot(e.clientX-drag.lastX,e.clientY-drag.lastY)>3;drag.lastX=e.clientX;drag.lastY=e.clientY;drag.lastT=t;const w=drag.k==='dog'?dog.w:defs[drag.k].w,h=drag.k==='dog'?dog.h:defs[drag.k].h;p.x=clamp(e.clientX-drag.dx,0,size.w-w);p.y=clamp(e.clientY-drag.dy,0,size.h-h);drag.angle+=(clamp(drag.vx/40,-20,20)-drag.angle)*.25;return}hoverHouse=within(e.clientX,e.clientY,house);if(hoverHouse)hoverUntil=t+1;shelf.hidden=!(hoverHouse||shelf.matches(':hover')||t<hoverUntil);if(hit(e.clientX,e.clientY)==='dog'&&dog.state!=='home'){stroke.push({x:e.clientX,t});stroke=stroke.filter(p=>t-p.t<.8);let distance=0,reversals=0,prior=0;for(let i=1;i<stroke.length;i++){const dx=stroke[i].x-stroke[i-1].x;distance+=Math.abs(dx);if(Math.abs(dx)>2){if(prior&&Math.sign(dx)!==prior)reversals++;prior=Math.sign(dx)}}if(distance>80&&reversals>=2&&t-lastPet>4){lastPet=t;reward();if(['idle','sit'].includes(dog.state))action('wag')}}else stroke=[]});
document.addEventListener('pointerup',e=>release(e));document.addEventListener('pointercancel',e=>release(e,true));canvas.ondblclick=e=>{if(hit(e.clientX,e.clientY)!=='dog')return;menu.hidden=false;menu.style.left=clamp(e.clientX-110,8,size.w-230)+'px';menu.style.top=clamp(e.clientY-90,8,size.h-150)+'px'};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(drag)release({clientX:0,clientY:0},true);menu.hidden=true;shelf.hidden=true}else if(e.key==='Enter'&&document.activeElement===canvas)goHome()});
function startFetch(){if(portalBusy()){dog.pendingFetch=true;return}if(!data.items.ball||dog.state==='home')return;if(dog.state==='jumpCatch'){dog.carry=false;return}playEffort=0;wakeThen(()=>setState('fetch','run'))}
function command(c){menu.hidden=true;if(portalBusy())return;if(c==='home')return goHome();if(['stretch','tilt','shake','wag','invite','sideRest'].includes(c)){if(dog.state==='home'){goHome();return}if(['held','air','jumpCatch','fetchLand','toilet','meal'].includes(dog.state))return;dog.carry=false;if(c==='sideRest')sideRest();else action(c);return}if(c==='close')return;if(['water','milk'].includes(c)){take('bowl');take(c,house.x-160,size.h-200);return}if(c==='padChange'){if(data.items.pad){data.wet=0;reward(3)}return}if(c==='toilet'){take('pad');data.need=1;if(dog.state==='home')goHome();return}if(c==='fetch'){take('ball',Math.max(10,house.x-240),size.h-60);dog.fetchOrigin=Math.max(50,house.x-100);if(dog.state==='home'){dog.pendingFetch=true;goHome()}else startFetch();return}if(dog.state==='home'){goHome();return}if(c==='sleep')wakeThen(()=>setState('lie','lie',1.6));if(c==='walk')travel(dog.x+(dog.x>size.w/2?-1:1)*150,floor(),idle)}
document.querySelectorAll('[data-command]').forEach(b=>b.onclick=()=>command(b.dataset.command));
// Ball-center anchors in the original 320 x 256 sprite canvas, below the jaw.
// These follow each pose; the nose/face center is not a grip point.
const gripAnchors={
 lowwalk:Array.from({length:8},()=>[284,137]),
 gait:[[306,139],[302,141],[296,145],[301,141],[301,140],[303,142],[301,139],[299,140]],
 care:{8:[300,112],9:[303,199],10:[300,109],11:[300,88]},
 catch:[[294,119],[292,114],[306,101],[302,67],[300,114],[302,153],[308,157],[295,131], [302,126],[301,156],[310,177],[302,133],[298,125],[296,198],[310,220],[294,117]]
};
function gripPoint(){
 const c=clips[dog.clip],phase=c.stride?(c.sourceWidth?PetGait.phase(dog.distance,dog.w,c.sourceWidth,c.stride,c.ids.length):dog.distance/c.stride*c.ids.length):dog.age*(c.fps||1),f=Math.floor(phase),i=c.once?Math.min(c.ids.length-1,f):f%c.ids.length,j=c.once?Math.min(c.ids.length-1,i+1):(i+1)%c.ids.length;
 const blend=c.ids.length<2||['walk','run','jumpCatch','catchFall','missFall','catchLand','missLand'].includes(dog.clip)?0:(dog.clip==='sleep'?phase-f:Math.max(0,(phase-f-.7)/.3));
 const a=gripAnchors[c.prefix]?.[c.ids[i]]||[300,133],b=gripAnchors[c.prefix]?.[c.ids[j]]||a;
 return {x:a[0]+(b[0]-a[0])*blend-8,y:a[1]+(b[1]-a[1])*blend-10};
}
function mouth(){let p=gripPoint();if(dog.oldGrip&&dog.fade<1)p={x:dog.oldGrip.x+(p.x-dog.oldGrip.x)*dog.fade,y:dog.oldGrip.y+(p.y-dog.oldGrip.y)*dog.fade};return{x:dog.x+dog.w*(dog.face>0?p.x/320:1-p.x/320),y:dog.y+dog.h*p.y/256}}

function step(dt){if(!ready||paused)return;t+=dt;dog.age+=dt;dog.fade=Math.min(1,dog.fade+dt*6);saveClock+=dt;if(saveClock>4){saveClock=0;persist()}data.need=clamp(data.need+dt/480,0,1);
 if(dog.state==='wake'&&dog.age>=dog.until){const after=dog.after;dog.after=null;idle();after?.()}
 if(dog.state==='travel'&&dog.target){const j=dog.target,dx=j.x-dog.x,dy=j.y-dog.y,d=Math.hypot(dx,dy),n=Math.min(d,j.speed*dt);if(Math.abs(dx)>1)dog.face=dx>0?1:-1;if(d>1){dog.x+=dx/d*n;dog.y+=dy/d*n;dog.distance+=n}else{dog.x=j.x;dog.y=j.y;dog.target=null;j.after()}}

 if(dog.state==='wakeInside'&&dog.age>=dog.until){dog.face=1;setState('exit','doorOut',1.1)}
 if(dog.state==='exit'){const p=door(),inside=p.y-dog.h*238/256,k=clamp(dog.age/dog.until,0,1);dog.x=p.x-dog.w*.5;dog.y=inside+(floor()-inside)*k;if(k>=1){dog.face=-1;setState('exitTurn','doorTurnOut',.8)}}
 if(dog.state==='exitTurn'&&dog.age>=dog.until)setState('exitWalk','walk');
 if(dog.state==='exitWalk'){const dx=outsideHouseX()-dog.x,n=Math.min(Math.abs(dx),85*dt);dog.face=dx>=0?1:-1;dog.x+=Math.sign(dx)*n;dog.y=floor();dog.distance+=n;if(Math.abs(dx)<1){dog.homeJourney=false;action('stretch',()=>{if(dog.pendingFetch){dog.pendingFetch=false;startFetch()}else idle()})}}
 if(dog.state==='enterTurn'&&dog.age>=dog.until)setState('enter','doorIn',1.2);
 if(dog.state==='enter'){const p=door(),inside=p.y-dog.h*238/256,k=clamp(dog.age/dog.until,0,1);dog.x=p.x-dog.w*.5;dog.y=floor()+(inside-floor())*k;if(k>=1)setState('homeLie','lie',1.6)}
 if(dog.state==='homeLie'&&dog.age>=dog.until){dog.homeJourney=false;setState('home','sleep')}
 if(dog.state==='air'){dog.vy+=1100*dt;dog.x+=dog.vx*dt;dog.y+=dog.vy*dt;if(dog.x<0||dog.x>size.w-dog.w){dog.x=clamp(dog.x,0,size.w-dog.w);dog.vx*=-.3}if(Math.abs(dog.vx)>25)dog.face=dog.vx>0?1:-1;if(dog.y>=floor()){dog.y=floor();setState('land','stand',.7);dog.vx=dog.vy=0}}
 if(dog.state==='land'&&dog.age>=dog.until)idle();
 if(dog.state==='lie'&&dog.age>=dog.until){if(dog.restSide){dog.restSide=false;setState('sideDown','sideDown',2)}else setState('sleep','sleep',rand(35,70))}
 if(dog.state==='sideDown'&&dog.age>=dog.until)setState('sideRest','sideRest',rand(25,50));
 if(['sleep','sideRest'].includes(dog.state)&&dog.age>dog.until)wakeThen(()=>action('stretch'));
 if(['stretch','tilt','shake','wag','invite'].includes(dog.state)&&dog.age>=dog.until){const after=dog.after;dog.after=null;idle();after?.()}
 if(['sniff','happy','sit'].includes(dog.state)&&dog.age>dog.until)idle();
 if(dog.state==='idle'&&dog.age>dog.until){const r=Math.random();if(r<.30)setState('lie','lie',1.6);else if(r<.50)sideRest();else if(r<.70)travel(dog.x+rand(-180,180),floor(),idle);else if(r<.93&&t>=nextDailyActionAt){const choices=['stretch','tilt','shake','wag',...(data.items.ball?['invite']:[])].filter(x=>x!==lastDailyAction);lastDailyAction=choices[Math.floor(Math.random()*choices.length)];nextDailyActionAt=t+20;action(lastDailyAction)}else setState('sit','sit',rand(8,16))}
 const bp=data.items.ball;if(bp&&drag?.k!=='ball'&&!dog.carry){ball.vy+=850*dt;bp.x+=ball.vx*dt;bp.y+=ball.vy*dt;if(bp.y>size.h-48){bp.y=size.h-48;ball.vy=Math.abs(ball.vy)>40?-Math.abs(ball.vy)*.48:0;ball.vx*=Math.exp(-2.5*dt)}if(bp.x<0||bp.x>size.w-42){bp.x=clamp(bp.x,0,size.w-42);ball.vx*=-.65}}

 if(dog.state==='fetch'&&bp&&!drag){
 const bx=bp.x+21,by=bp.y+21;
 dog.face=bx>dog.x+dog.w/2?1:-1;
 const target=clamp(bx-dog.w*(dog.face>0?.86:.14),0,size.w-dog.w),diff=target-dog.x,n=Math.min(Math.abs(diff),220*dt);
 dog.x+=Math.sign(diff)*n;dog.y+=(floor()-dog.y)*Math.min(1,dt*8);dog.distance+=n;playEffort+=dt;
 const m=mouth(),futureX=bx+ball.vx*.18,futureY=by+ball.vy*.18+425*.18*.18;
 if(t>(dog.nextJump||0)&&Math.abs(futureX-m.x)<120&&futureY>floor()-105&&futureY<floor()+dog.h*.32&&Math.abs(ball.vx)<780){
 setState('jumpCatch','jumpCatch');dog.vy=-500;dog.vx=clamp((futureX-m.x)/.35,-210,210);dog.nextJump=t+1.6;
 }else if(Math.abs(diff)<15&&bp.y>size.h-105&&Math.abs(ball.vx)<150){ball.vx=ball.vy=0;setState('pickup','pickup',1.3)}
 else if(playEffort>25)setState('lie','lie',1.6);
 }
 if(dog.state==='jumpCatch'){
 dog.vy+=1100*dt;dog.x=clamp(dog.x+dog.vx*dt,0,size.w-dog.w);dog.y+=dog.vy*dt;
 const m=mouth();if(bp&&drag?.k!=='ball'&&!dog.carry&&Math.hypot(bp.x+21-m.x,bp.y+21-m.y)<38){dog.carry=true;ball.vx=ball.vy=0;dog.lastCatch='air'}
 if(dog.vy>0&&dog.clip==='jumpCatch'){dog.old=currentImage();dog.oldGrip=gripPoint();dog.fade=0;dog.clip=dog.carry?'catchFall':'missFall';dog.age=0}
 if(dog.carry&&dog.clip==='missFall'){dog.old=currentImage();dog.oldGrip=gripPoint();dog.fade=0;dog.clip='catchFall';dog.age=0}
 if(dog.y>=floor()){dog.y=floor();dog.vx=dog.vy=0;setState('fetchLand',dog.carry?'catchLand':'missLand',.35)}
 }
 if(dog.state==='fetchLand'&&dog.age>=dog.until){if(dog.carry&&bp)finishReturn();else if(bp)setState('fetch','run');else idle()}
 if(dog.state==='pickup'&&dog.age>.65){dog.carry=true;dog.lastCatch='ground'}
 if(dog.state==='pickup'&&dog.age>dog.until)finishReturn();
 if(dog.state==='return'&&bp){const dx=dog.target.x-dog.x,n=Math.min(Math.abs(dx),100*dt);if(Math.abs(dx)>1)dog.face=dx>0?1:-1;dog.x+=Math.sign(dx)*n;dog.distance+=n;if(Math.abs(dx)<2)setState('giveBall','giveBall',1.34)}
 if(dog.state==='giveBall'&&bp){if(dog.age>=.70&&dog.carry){const m=mouth();dog.carry=false;bp.x=clamp(m.x-21,0,size.w-42);bp.y=m.y-21;ball.vx=0;ball.vy=0;reward()}if(dog.age>=dog.until)setState('waitThrow','stand',rand(10,18))}
 if(dog.state==='waitThrow'&&dog.age>dog.until)idle();
 if(dog.carry&&bp){const m=mouth();bp.x=m.x-21;bp.y=m.y-21}
 const bowl=data.items.bowl;const free=['idle','sit','sniff','happy','waitThrow'].includes(dog.state)&&!drag&&menu.hidden;
 if(free&&bowl&&(data.water>=18||(data.resumeMeal&&data.water>.1))){const face=bowl.x>dog.w*.8?1:-1;travel(bowl.x+35-dog.w*(face>0?.90:.10),bowl.y+17-dog.h*.90,()=>{dog.face=face;setState('meal','eat',6);data.resumeMeal=true;dog.mealStart={water:data.water,powder:data.powder}})}
 if(dog.state==='meal'){if(!bowl)idle();else{const left=Math.max(0,1-dog.age/6);data.water=dog.mealStart.water*left;data.powder=dog.mealStart.powder*left;if(left===0){data.resumeMeal=false;reward(10);setState('happy','happy',2.5)}}}
 if(data.need>=1&&dog.state!=='home'){if(!data.items.pad||data.wet>=.99){toiletWait+=dt;data.mood=Math.max(20,data.mood-dt*.025)}else if(free&&!(bowl&&data.water>=18)){const p=data.items.pad;travel(p.x+90-dog.w*.5,p.y+70-dog.h*238/256,()=>setState('toilet','toilet',5))}}
 if(dog.state==='toilet'&&dog.age>dog.until){const p=data.items.pad;if(p){if(data.cycle%2)data.waste.push({x:p.x+65,y:p.y+58});else data.wet=clamp(data.wet+.34,0,1);data.cycle++;data.need=0;toiletWait=0;persist()}travel(dog.x-100,floor(),idle)}
 pouring(dt);if(heldWaste){heldWaste.age+=dt;if(heldWaste.age>1.8){heldWaste=null;reward(7)}}
 if(drag?.k==='tongs'&&!heldWaste){const p=data.items.tongs;const i=data.waste.findIndex(w=>Math.hypot(w.x-p.x-24,w.y-p.y-75)<32);if(i>=0){heldWaste={age:0};data.waste.splice(i,1);persist()}}
 if(data.waste.length)data.mood=Math.max(20,data.mood-dt*.012);if(!hoverHouse&&!shelf.matches(':hover')&&t>hoverUntil)shelf.hidden=true;
}
function pouring(dt){const b=data.items.bowl;for(const k of ['water','milk']){const p=data.items[k];if(!p)continue;const d=defs[k],near=drag?.k===k&&b&&dog.state!=='meal'&&Math.abs(p.x+d.w/2-b.x-35)<75&&p.y+d.h/2<b.y;const target=near?-105:0;p.angle+=(target-(p.angle||0))*Math.min(1,dt*10);if(near&&Math.abs(p.angle)>85){pourClock+=dt;if(pourClock>.045){pourClock=0;particles.push({x:b.x+35+rand(-4,4),y:p.y+d.h*.68,vy:40,kind:k,age:0})}}}for(const p of particles){const old=p.y;p.vy+=850*dt;p.y+=p.vy*dt;p.age+=dt;if(b&&old<b.y+17&&p.y>=b.y+17&&p.x>b.x+8&&p.x<b.x+62){if(p.kind==='water')data.water=Math.min(25,data.water+1);else data.powder=Math.min(10,data.powder+.7);p.age=9}}particles=particles.filter(p=>p.age<1.8)}
function img(name,x,y,w,h){if(images[name])ctx.drawImage(images[name],x,y,w,h)}
// Blend premultiplied sprite pixels additively offscreen, then composite once.
// Two source-over layers at 50% only produce 75% coverage and visibly pulse.
const poseCanvas=document.createElement('canvas');poseCanvas.width=320;poseCanvas.height=256;const poseCtx=poseCanvas.getContext('2d');
function paintPose(){const im=currentImage();if(!im)return null;const c=clips[dog.clip],phase=c.stride?(c.sourceWidth?PetGait.phase(dog.distance,dog.w,c.sourceWidth,c.stride,c.ids.length):dog.distance/c.stride*c.ids.length):dog.age*(c.fps||1),fi=Math.floor(phase),next=c.once?Math.min(c.ids.length-1,fi+1):(fi+1)%c.ids.length,blend=(c.ids.length<2||dog.clip==='walk')?0:(dog.clip==='sleep'?phase-fi:Math.max(0,(phase-fi-.7)/.3));poseCtx.clearRect(0,0,320,256);poseCtx.globalCompositeOperation='lighter';const fade=dog.old?dog.fade:1;for(const [image,weight]of [[dog.old,1-fade],[im,fade*(1-blend)],[frames[c.prefix+'-'+c.ids[next]],fade*blend]]){if(image&&weight>0){poseCtx.globalAlpha=weight;poseCtx.drawImage(image,0,0,320,256)}}poseCtx.globalAlpha=1;poseCtx.globalCompositeOperation='source-over';return poseCanvas}
function drawDog(){const im=paintPose();if(!im)return;ctx.save();let x=dog.x,y=dog.y,w=dog.w,h=dog.h;if(['home','wakeInside','homeLie'].includes(dog.state)){const p=door();x=p.x-w*.5;y=p.y-h*238/256;PetHouse.clipInterior(ctx,house)}
 if(['exit','enter'].includes(dog.state))PetHouse.clipPortal(ctx,house,size);
 ctx.translate(x+w/2,y+h/2);if(drag?.k==='dog')ctx.rotate(drag.angle*Math.PI/180);ctx.scale(dog.face,1);ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore()}

function render(){ctx.clearRect(0,0,size.w,size.h);img('cottage',house.x,house.y,house.w,house.h);for(const [k,p]of Object.entries(data.items)){if(k==='ball'&&dog.carry)continue;const d=defs[k];ctx.save();ctx.translate(p.x+d.w/2,p.y+d.h/2);ctx.rotate((p.angle||0)*Math.PI/180);img(k,-d.w/2,-d.h/2,d.w,d.h);ctx.restore();if(k==='pad'&&data.wet){ctx.fillStyle='rgba(210,183,69,'+(data.wet*.5)+')';ctx.beginPath();ctx.ellipse(p.x+90,p.y+57,55,25,0,0,Math.PI*2);ctx.fill()}if(k==='bowl'&&(data.water||data.powder)){ctx.fillStyle=data.powder?'#f2e5c8':'#97cddd';ctx.beginPath();ctx.ellipse(p.x+35,p.y+16+(1-data.water/25)*5,25,7*clamp(data.water/18,.2,1),0,0,Math.PI*2);ctx.fill()}}
 for(const w of data.waste)img('poop',w.x,w.y,26,18);drawDog();if(dog.carry&&data.items.ball)img('ball',data.items.ball.x,data.items.ball.y,42,42);for(const p of particles){ctx.fillStyle=p.kind==='water'?'#79bdd5':'#e7d6b1';ctx.beginPath();ctx.ellipse(p.x,p.y,2,3,0,0,Math.PI*2);ctx.fill()}if(heldWaste&&data.items.tongs){ctx.save();ctx.globalAlpha=Math.min(1,(1.8-heldWaste.age)*3);img('poop',data.items.tongs.x+18,data.items.tongs.y+65,25,18);ctx.restore()}
 ctx.font='24px sans-serif';ctx.textAlign='center';if(t<heartUntil){ctx.fillStyle='#e8898c';ctx.fillText('♥',dog.x+dog.w*.5,dog.y+30)}if(data.need>=1&&dog.state!=='toilet'&&dog.state!=='home'){ctx.fillStyle=toiletWait>30?'#d48d56':'#658b9d';ctx.fillText(data.wet>=.99?'↻':'▱',dog.x+dog.w*.5,dog.y+12);if(toiletWait>15)ctx.fillText('!',dog.x+dog.w*.5+23,dog.y+12)}
 status.textContent=({stretch:'伸個懶腰',tilt:'歪頭看看你',shake:'甩甩毛',wag:'開心搖尾巴',invite:'想邀你玩',sideDown:'慢慢側躺',sideRest:'側躺發呆',jumpCatch:'跳起接球',fetchLand:'落地站穩',giveBall:'把球放下給你',waitThrow:'等你再丟一次',wakeInside:'在小屋裡起身',exitTurn:'走出門口轉身',exitWalk:'走離門口',enterTurn:'轉身進門',homeLie:'在屋內趴下',home:'在小屋裡休息',idle:'安靜陪伴',sit:'坐著看看你',travel:'走向目標',sleep:'趴著休息',lie:'慢慢趴下',wake:'起身',fetch:'追逐球',pickup:'低頭叼球',return:'把球帶回來',meal:'喝水 / 喝羊奶',toilet:'使用尿墊',sniff:'嗅聞看看',happy:'開心搖尾',air:'落地中',land:'站穩腳步',held:'被抱起',exit:'走出小屋',enter:'回小屋'})[dog.state]||dog.state;
 if(window.desktop){const rr=[house,...Object.entries(data.items).map(([k,p])=>({...p,w:defs[k].w,h:defs[k].h})),...(dog.state==='home'?[]:[{x:dog.x,y:dog.y,w:dog.w,h:dog.h}])].map(p=>({x:p.x,y:p.y,width:p.w,height:p.h}));for(const el of [shelf,menu])if(!el.hidden){const r=el.getBoundingClientRect();rr.push({x:r.x,y:r.y,width:r.width,height:r.height})}if(drag)rr.push({x:0,y:0,width:size.w,height:size.h});window.desktop.regions(rr)}
}
// 畫面更新上限每秒 30 次（同貓 v6.js，docs/PERFORMANCE-ASSET-SPEC.md）；dt 上限放寬到 .05，任何螢幕更新率都不會走慢
const FRAME_MS=1000/30;
function loop(now){requestAnimationFrame(loop);if(!ready)return;if(now-last<FRAME_MS-1)return;const dt=Math.min(.05,(now-last)/1000||.016);last=now;if(!paused){step(dt);render()}}
window.addEventListener('resize',layout);window.addEventListener('pagehide',persist);document.addEventListener('visibilitychange',()=>{paused=document.hidden;last=performance.now();if(paused){if(drag)release({clientX:0,clientY:0},true);persist()}});
async function loadImage(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error(src));im.src=src})}
async function load(){await Promise.all([...['daily','care','gait','expressions','rest','catch','door'].flatMap(prefix=>Array.from({length:16},(_,i)=>loadImage('dog-v1/'+prefix+'-'+String(i).padStart(2,'0')+'.webp').then(im=>frames[prefix+'-'+i]=im))),...Array.from({length:8},(_,i)=>loadImage('dog-low-walk-v1/'+String(i).padStart(2,'0')+'.webp').then(im=>frames['lowwalk-'+i]=im)),...Object.entries(defs).map(([k,d])=>loadImage('props/'+d.src).then(im=>images[k]=im)),loadImage('props/cottage-v4.webp').then(im=>images.cottage=im),loadImage('props/poop-v6.webp').then(im=>images.poop=im)]);layout();renderShelf();dog.x=Math.max(0,house.x-dog.w);dog.y=floor();ready=true;last=performance.now();requestAnimationFrame(loop)}
window.DogDemo={dog,data,defs,command,take,store,step,render,layout,goHome,startFetch,get ready(){return ready},get time(){return t},setPaused:v=>paused=v,debugIdle:()=>{dog.x=Math.max(0,house.x-dog.w);dog.y=floor();idle()},get ball(){return ball},get house(){return house},get frames(){return frames},persist};
load().catch(e=>{status.textContent='素材尚未載入完成，請重新整理';console.error(e)});
