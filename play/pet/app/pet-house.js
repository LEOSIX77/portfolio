/* Shared cottage contract extracted from the accepted cat v6 portal.
   Coordinates are relative to cottage-v4.webp; avatar art stays species-specific. */
(function(root){
 const shape=Object.freeze({left:.284,top:.43,width:.326,interiorHeight:.436,passageHeight:.57,center:.447,feet:.858});
 function geometry(r){const w=r.width??r.w,h=r.height??r.h;return {x:r.x+w*shape.left,y:r.y+h*shape.top,width:w*shape.width,height:h*shape.interiorHeight,passageHeight:h*shape.passageHeight,centerX:r.x+w*shape.center,feetY:r.y+h*shape.feet}}
 function appendOpening(ctx,r,{offsetX=0,offsetY=0,scale=1,passage=false}={}){const d=geometry(r),w=d.width*scale;ctx.roundRect((d.x-offsetX)*scale,(d.y-offsetY)*scale,w,(passage?d.passageHeight:d.height)*scale,[w/2,w/2,0,0])}
 function clipPortal(ctx,r,view){ctx.beginPath();ctx.rect(0,0,view.w,view.h);ctx.rect(r.x,r.y,r.width??r.w,r.height??r.h);appendOpening(ctx,r,{passage:true});ctx.clip('evenodd')}
 function clipInterior(ctx,r){ctx.beginPath();appendOpening(ctx,r);ctx.clip()}
 root.PetHouse=Object.freeze({shape,geometry,appendOpening,clipPortal,clipInterior});
})(typeof window==='undefined'?globalThis:window);
