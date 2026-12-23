(function(root){
 const fresh=()=>({species:'dog',xp:0,day:'',counts:{},visits:0});
 function restore(raw){const s=fresh();if(raw&&typeof raw==='object'){s.species=raw.species==='cat'?'cat':'dog';s.xp=Number.isFinite(raw.xp)?Math.max(0,Math.min(45,raw.xp)):0;s.day=typeof raw.day==='string'?raw.day:'';s.counts=Object.fromEntries(['food','play','care','pet'].map(k=>[k,Math.max(0,Math.min(3,Number(raw.counts?.[k])||0))]));}return s}
 function reward(s,kind,day){if(!['food','play','care','pet'].includes(kind))return false;if(s.day!==day){s.day=day;s.counts={}}const n=s.counts[kind]||0;if(n>=3)return false;s.counts[kind]=n+1;s.xp=Math.min(45,s.xp+(kind==='pet'?1:3));return true}
 function level(xp){return xp>=45?2:xp>=15?1:0}
 const api={fresh,restore,reward,level};if(typeof module!=='undefined')module.exports=api;else root.PetModel=api;
})(globalThis);
