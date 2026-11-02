/* v7 home: the project orbit (SOP v1.0 §5) and folded sections opened by links.
   No animation loop: nodes move only when a choice or the pointer changes their angle, and CSS eases the move.
   Without this file the orbit shows the three projects as static cards; with reduced motion nothing follows the pointer. */
(function(){
"use strict";
var doc=document.documentElement;
var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;

/* a link to a folded <details> (e.g. the Nudgeathon clips) opens it.
   v8.1: also a link to anything inside folded details or to a hidden explorer panel (old anchors such as #jx-3 still land) */
/* v8.1 release: home anchors from the v5.3 site (#sp-calm … #sp-ucl, #pm) land on the matching project in the new layout */
function legacy(id){
  if(!/^(sp-(calm|orchard|alibaba|gram|ucl)|pm)$/.test(id)||!document.getElementById("work"))return null;
  if(id==="pm"){var b=document.querySelector('.trk[data-track-btn="pm"]');if(b&&doc.getAttribute("data-track")!=="pm")b.click();return document.getElementById("work");}
  var f=document.getElementById("f-"+id.slice(3));if(f&&f.offsetParent)return f;
  var c=document.querySelector('.h7-oc[href*="'+({calm:"calm-by-default",orchard:"our-orchard",alibaba:"alibaba-age-signal",gram:"for-the-gram",ucl:"ucl-mmorpg-survey"})[id.slice(3)]+'"]');
  return (c&&c.offsetParent)?c:document.getElementById("work");
}
function openId(id){
  var el=id&&document.getElementById(id);
  if(!el){var t=id&&legacy(id);if(t)requestAnimationFrame(function(){t.scrollIntoView({block:"start"});});return;}
  var moved=false,d=el.tagName==="DETAILS"?el:el.parentElement&&el.parentElement.closest("details");
  while(d){if(!d.open){d.open=true;if(d!==el)moved=true;}d=d.parentElement&&d.parentElement.closest("details");}
  if(el.classList.contains("jx-panel")&&el.hidden){var t=document.getElementById(el.id+"-tab");if(t){t.click();moved=true;}}
  if(moved)requestAnimationFrame(function(){el.scrollIntoView({block:"start"});});
}
setTimeout(function(){openId(location.hash.slice(1));},0);
addEventListener("hashchange",function(){openId(location.hash.slice(1));});
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(a)openId(a.getAttribute("href").slice(1));});

var orbit=document.querySelector(".h7-orbit");
if(!orbit) return;
var nodes=[].slice.call(orbit.querySelectorAll(".h7-node"));
var panels=[].slice.call(orbit.querySelectorAll(".h7-panel"));
var ring=orbit.querySelector(".h7-ring");
var FEAT=(window.SITE&&window.SITE.featured)||{all:["calm","orchard","alibaba"]};
var MAXOFF=12;                       /* degrees the ring may follow the pointer */
var list=[],idx=0,rot=0,off=0,paused=false,curTrack=null;
var wide=matchMedia("(min-width:761px)");

function byId(arr,id){for(var i=0;i<arr.length;i++)if(arr[i].getAttribute("data-id")===id)return arr[i];return null;}
function track(){var t=doc.getAttribute("data-track")||"all";return FEAT[t]?t:"all";}
function layout(){
  var step=360/(list.length||1);
  list.forEach(function(id,i){var el=byId(nodes,id);if(el)el.style.setProperty("--a",(-90+i*step+rot+off).toFixed(2)+"deg");});
  orbit.style.setProperty("--orb-off",off.toFixed(2)+"deg");   /* v7-orbit-b0.1: lit arc follows the same ±12° */
}
function select(i,focus){
  var n=list.length;if(!n)return;
  i=((i%n)+n)%n;
  var target=-i*360/n,d=target-rot;d=((d%360)+540)%360-180;rot+=d;   /* shortest way round */
  idx=i;var id=list[i];
  nodes.forEach(function(el){var on=el.getAttribute("data-id")===id;el.setAttribute("aria-pressed",on?"true":"false");el.tabIndex=on?0:-1;});
  panels.forEach(function(p){p.classList.toggle("is-on",p.getAttribute("data-id")===id);});
  [].forEach.call(orbit.querySelectorAll("[data-orb-item]"),function(p){p.classList.toggle("is-on",p.getAttribute("data-id")===id);});   /* v7-orbit-b0.1 info strip */
  layout();
  if(focus){var el=byId(nodes,id);if(el){el.focus({preventScroll:true});keep(el);}}
}
/* v8.1: after a keyboard switch, keep the focused node fully in view with a margin (it moves along the ring, so check where it lands) */
function keep(el){
  var ms=0;String(getComputedStyle(el).transitionDuration).split(",").forEach(function(t){ms=Math.max(ms,parseFloat(t)*(/ms/.test(t)?1:1000)||0);});
  clearTimeout(keep.t);keep.t=setTimeout(function(){
    if(document.activeElement!==el)return;
    var r=el.getBoundingClientRect(),m=24,hdr=document.querySelector(".hdr"),top=(hdr?hdr.getBoundingClientRect().bottom:0)+m,dy=0;
    if(r.bottom>innerHeight-m)dy=r.bottom-(innerHeight-m);
    if(r.top-dy<top)dy=r.top-top;
    if(Math.abs(dy)>1)window.scrollBy({top:dy,behavior:reduce?"auto":"smooth"});
  },ms+30);
}
function reset(){
  var t=track();if(t===curTrack)return;curTrack=t;
  list=FEAT[t].filter(function(id){return byId(nodes,id);});
  rot=0;off=0;select(0);
}
orbit.setAttribute("data-init","");   /* first layout without transitions: nodes appear in place */
reset();
requestAnimationFrame(function(){requestAnimationFrame(function(){orbit.removeAttribute("data-init");});});
doc.addEventListener("statechange",function(){requestAnimationFrame(reset);});

/* choose: tap a node, the arrows, or the keyboard; choosing never navigates — the panel link does */
var suppress=false;
nodes.forEach(function(el){
  el.addEventListener("click",function(e){if(suppress){e.preventDefault();return;}var i=list.indexOf(el.getAttribute("data-id"));if(i>-1)select(i);});
  el.addEventListener("pointerenter",function(){paused=true;});
  el.addEventListener("pointerleave",function(){paused=false;});
});
var prev=orbit.querySelector(".h7-prev"),next=orbit.querySelector(".h7-next");
if(prev)prev.addEventListener("click",function(){select(idx-1);});
if(next)next.addEventListener("click",function(){select(idx+1);});
ring.addEventListener("keydown",function(e){
  var k=e.key,n=null;
  if(k==="ArrowRight"||k==="ArrowDown")n=idx+1;else if(k==="ArrowLeft"||k==="ArrowUp")n=idx-1;else if(k==="Home")n=0;else if(k==="End")n=list.length-1;
  if(n!==null){e.preventDefault();select(n,true);}
});
orbit.addEventListener("focusin",function(){paused=true;});
orbit.addEventListener("focusout",function(e){if(!orbit.contains(e.relatedTarget))paused=false;});

/* drag or swipe sideways to step one project; vertical swipes keep scrolling the page (touch-action: pan-y) */
var x0=null,y0=0,dragging=false;
orbit.addEventListener("pointerdown",function(e){if(e.button>0)return;x0=e.clientX;y0=e.clientY;dragging=false;});
orbit.addEventListener("pointermove",function(e){
  if(x0!==null&&!dragging&&Math.abs(e.clientX-x0)>36&&Math.abs(e.clientX-x0)>Math.abs(e.clientY-y0))dragging=true;
  /* limited follow: only inside the orbit, only on wide screens, paused over nodes or while focused */
  if(reduce||!wide.matches||paused||dragging||e.pointerType!=="mouse")return;
  var r=orbit.getBoundingClientRect();var f=Math.max(-1,Math.min(1,(e.clientX-(r.left+r.width/2))/(r.width/2)));
  var o=Math.round(f*MAXOFF*10)/10;if(o!==off){off=o;layout();}
});
function end(e){
  if(x0!==null&&dragging){var dx=e.clientX-x0;select(idx+(dx<0?1:-1));suppress=true;setTimeout(function(){suppress=false;},0);}
  x0=null;dragging=false;
}
orbit.addEventListener("pointerup",end);
orbit.addEventListener("pointercancel",function(){x0=null;dragging=false;});
orbit.addEventListener("pointerleave",function(){if(off!==0){off=0;layout();}});
orbit.addEventListener("click",function(e){if(suppress){e.preventDefault();e.stopPropagation();}},true);
})();
