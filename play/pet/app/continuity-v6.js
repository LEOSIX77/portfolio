// Hiding the companion pauses ongoing episodes; reopening must not fast-forward a meal or leap.
let inactiveSince=0,captureOwner=null;
document.addEventListener('gotpointercapture',e=>{captureOwner={el:e.target,id:e.pointerId}});document.addEventListener('lostpointercapture',()=>{captureOwner=null});
function saveLiveCare(){if(mealJob?.phase==='eat')care.resumeMeal=care.contents.food>.05||care.contents.water>.05;persistCare()}
window.addEventListener('pagehide',saveLiveCare);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){inactiveSince=performance.now();saveLiveCare();return}
 if(!inactiveSince)return;const gap=performance.now()-inactiveSince;inactiveSince=0;
 animStart+=gap;transitionAt+=gap;lastInteraction+=gap;nextNeed+=gap;needUntil+=gap;nextBat+=gap;wandActiveUntil+=gap;chaseUntil+=gap;wandRestUntil+=gap;
 if(mealJob?.started)mealJob.started+=gap;if(toiletJob?.start)toiletJob.start+=gap;if(wandInteraction?.start)wandInteraction.start+=gap;if(ballContact?.start)ballContact.start+=gap;
 if(strokeHeartUntil)strokeHeartUntil+=gap;care.lastMeal+=gap;
});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;const quietPose=anim;if(captureOwner?.el.hasPointerCapture(captureOwner.id))captureOwner.el.releasePointerCapture(captureOwner.id);
 if(propDrag){const d=propDrag;propDrag=null;if(d.source?.hasPointerCapture(d.id))d.source.releasePointerCapture(d.id)}
 drag=null;ballDrag=null;wandDrag=null;cancel();pet.style.transform='';pet.style.transformOrigin='';tray.hidden=true;logo.classList.remove('drop-ready');
 if(out){if(y<ground()-20){mode='airborne';petBody={vx:0,vy:0};play('held')}else resumeQuietPose(quietPose)}
 else{pet.hidden=true;mode='home'}
 persistCare();regions();
});
