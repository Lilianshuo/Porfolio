/* v7: folded sections opened by links, and old home anchors (#sp-calm … #pm) that still land. */
(function(){
"use strict";
var doc=document.documentElement;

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

/* A v3 (2026-12-17): the project orbit that lived here was replaced by the vinyl shelf (vinyl.js); its listeners and layout code are gone. */
})();
