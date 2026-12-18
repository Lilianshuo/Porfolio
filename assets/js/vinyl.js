/* A v3 (2026-12-17): the home vinyl shelf.
   - Sleeves are real links to the cases (they work without this file). With it: hover, focus or a first tap opens a sleeve into its
     16:9 cover, a record slides out behind it, three real images fan up, the page takes the project's colours, and the name,
     question and reading link show below. Leaving (pointer and focus both gone, 80 ms grace) puts it all back to midnight.
   - Which projects stand on the shelf and in which order follows the current view (SITE.featured), recomputed on every view switch.
   - Clicking the open sleeve (or its reading link) locks the project, shrinks the cover, then grows it to fill the screen in the
     project colour and goes to the case; the case page picks up the same cover on its first frame (see the inline script there).
   Plain navigation instead: modifier keys / middle click, reduced motion, no Web Animations.
   v3.1 (QA fixes): text colours are chosen frame by frame for the background actually on screen (never a mid-grey on mid-grey);
   the record is clipped to the cover's right edge and put away first; the 16:9 cover is never cropped by a narrowing box;
   mouse works on narrow windows too (input decides, not width); Esc only holds the sleeve it closed; DOM order follows the view;
   a click readies the project (theme, cover, layout) before it locks; phones keep the sleeve row still and open the preview below it. */
(function(){
"use strict";
var doc=document.documentElement, root=document.getElementById("vy");
if(!root) return;
var SITE=window.SITE||{}, PR=SITE.projects||{}, FEAT=SITE.featured||{}, I=window.I18N;
var reduce=matchMedia("(prefers-reduced-motion: reduce)"), fine=matchMedia("(hover:hover) and (pointer:fine)");
var stage=root.querySelector(".vy-stage"), fansBox=root.querySelector(".vy-fans"), cnt=root.querySelector(".vy-cnt");
var items=[].slice.call(root.querySelectorAll(".vy-it")), panels=[].slice.call(root.querySelectorAll(".vy-p"));
var list=[], active=null, G=null, locked=false, inside=false, leaveT=0, lastPtr="mouse", kbd=false, escId=null;

function byId(id){for(var i=0;i<items.length;i++)if(items[i].getAttribute("data-id")===id)return items[i];return null;}
function fanOf(id){return fansBox.querySelector('.vy-fan[data-id="'+id+'"]');}
function shown(el){return getComputedStyle(el).display!=="none";}
function px(n){return (Math.round(n*100)/100)+"px";}
doc.classList.add("vy-js");

/* the projects this view shows, in SITE.featured order; a shown sleeve missing from the list still gets a place (never stacked) */
function order(){
  var t=doc.getAttribute("data-track");t=(t==="pm"||t==="games")?t:"all";
  var vis=items.filter(shown),out=[];
  (FEAT[t]||[]).forEach(function(id){var el=byId(id);if(el&&vis.indexOf(el)>-1&&out.indexOf(id)<0)out.push(id);});
  vis.forEach(function(el){var id=el.getAttribute("data-id");if(out.indexOf(id)<0){out.push(id);if(window.console)console.warn("[vinyl] '"+id+"' is shown but not in SITE.featured."+t);}});
  return out;
}

/* ---------- geometry: reference frame 715 px wide (A v3 video), scaled; phones get their own layout ---------- */
function fit(w,h,bw,bh){var r=w/h;return r>bw/bh?[bw,bw/r]:[bh*r,bh];}
function hoverOf(id){var v=PR[id]&&PR[id].vinyl;return v&&v.hover||[];}
function geo(){
  var W=stage.clientWidth,n=list.length,a=active?list.indexOf(active):-1,g={items:{},fan:null,n:n};
  if(!n||!W)return g;
  if(innerWidth<=760)return geoM(W,n,a,g);
  var Wd=Math.min(W,800),s=Math.max(.58,Math.min(1.12,Wd/715)),off=(W-Wd)/2;
  var gap=17*s,H=170*s,cw=300*s,ch=cw*9/16,D=160*s,A=cw+D*.51,lift=16*s,top=Math.round(214*s);
  g.mode="d";g.top=top;g.H=H;g.st=top+H+(doc.lang==="en"?126:88);g.band=[top-lift-8,top+H+(doc.lang==="en"?112:78)];g.plank=[off-12*s,Wd+24*s];
  var wi=(Wd-gap*(n-1))/n,wn=a<0?wi:(Wd-A-gap*(n-1))/(n-1),x=off;
  list.forEach(function(id,i){
    var on=i===a,w=a<0?wi:(on?A:wn),o={x:x,w:w,H:H,top:top};
    o.cw=on?cw:w;o.ch=on?ch:H;o.cx=0;o.cy=on?-lift:0;
    o.D=D;o.cwa=cw;o.cha=ch;
    o.nmx=0;o.nmw=o.cw;g.items[id]=o;x+=w+gap;
  });
  if(a>-1){
    var it=g.items[active],cc=it.x+cw/2,half=229*s+96*s,fx=Math.max(off+half,Math.min(off+Wd-half,cc));
    var box=[[185*s,126*s],[219*s,143*s],[185*s,126*s]],dxs=[-229*s,0,229*s],bot=[-34*s,-46*s,-34*s],rot=[-8,0,8];
    g.fan={x:fx,y:top,imgs:hoverOf(active).map(function(h,k){
      var j=h.position==="left"?0:h.position==="right"?2:1,sz=fit(h.w,h.h,box[j][0],box[j][1]);
      return {w:sz[0],h:sz[1],tx:dxs[j],ty:bot[j]-sz[1]/2,r:rot[j],sx:cc-fx,sy:H-lift-ch/2,din:j*70,dout:(2-j)*60};
    })};
  }
  return g;
}
function geoM(W,n,a,g){
  var gap=10,w=(W-gap*(n-1))/n,H=Math.min(w*1.02,96),cw=Math.min(W*.82,360),ch=cw*9/16,D=ch*.9;
  var rowTop=0,names=14+12+(doc.lang==='en'?84:56),   /* English names wrap to two lines on phones */
      paneTop=rowTop+H+names,fanH=Math.round(ch*.5)+14,cardTop=paneTop+fanH,cardX=(W-(cw+D*.42))/2;
  g.mode="m";g.top=rowTop;g.H=H;g.st=a>-1?cardTop+ch+18:paneTop-6;g.band=[rowTop-8,rowTop+H+names-10];g.plank=[-6,W+12];
  list.forEach(function(id,i){
    var on=i===a,x=i*(w+gap),o={x:x,w:w,H:H,top:rowTop};
    o.cw=on?cw:w;o.ch=on?ch:H;o.cx=on?cardX-x:0;o.cy=on?(cardTop+ch)-(rowTop+H):0;
    o.D=D;o.cwa=cw;o.cha=ch;o.nmx=0;o.nmw=w;g.items[id]=o;
  });
  if(a>-1){
    var cc=cardX+cw/2,fx=W/2,bw=W*.29,bh=fanH-16,dxs=[-W*.32,0,W*.32],rot=[-4,0,4];
    g.fan={x:fx,y:cardTop,imgs:hoverOf(active).map(function(h){
      var j=h.position==="left"?0:h.position==="right"?2:1,sz=fit(h.w,h.h,bw,bh);
      return {w:sz[0],h:sz[1],tx:dxs[j],ty:-8-sz[1]/2,r:rot[j],sx:cc-fx,sy:ch/2,din:j*70,dout:(2-j)*60};
    })};
  }
  return g;
}
function apply(instant){
  G=geo();
  if(instant){root.classList.add("vy-instant");}
  root.setAttribute("data-mode",G.mode||"d");
  stage.style.setProperty("--st-h",px(G.st||0));stage.style.setProperty("--cov-t",px(G.top||0));stage.style.setProperty("--H",px(G.H||0));
  if(G.plank){stage.style.setProperty("--pl-x",px(G.plank[0]));stage.style.setProperty("--pl-w",px(G.plank[1]));}
    items.forEach(function(it){
    var o=G.items[it.getAttribute("data-id")];if(!o)return;
    var S=it.style;S.setProperty("--x",px(o.x));S.setProperty("--w",px(o.w));S.setProperty("--H",px(o.H));S.setProperty("--cov-t",px(o.top));
    S.setProperty("--cw",px(o.cw));S.setProperty("--ch",px(o.ch));S.setProperty("--cx",px(o.cx));S.setProperty("--cy",px(o.cy));
    S.setProperty("--D",px(o.D));S.setProperty("--cwa",px(o.cwa));S.setProperty("--cha",px(o.cha));
    S.setProperty("--nmx",px(o.nmx));S.setProperty("--nmw",px(o.nmw));S.zIndex=it.getAttribute("data-id")===active?"3":"";
  });
  if(G.fan){
    var f=fanOf(active);
    if(f){f.style.left=px(G.fan.x);f.style.top=px(G.fan.y);
      [].forEach.call(f.querySelectorAll("img"),function(im,k){var o=G.fan.imgs[k];if(!o)return;var S=im.style;
        S.setProperty("--w",px(o.w));S.setProperty("--h",px(o.h));S.setProperty("--tx",px(o.tx));S.setProperty("--ty",px(o.ty));S.setProperty("--r",o.r+"deg");
        S.setProperty("--sx",px(o.sx));S.setProperty("--sy",px(o.sy));S.setProperty("--din",o.din+"ms");S.setProperty("--dout",o.dout+"ms");});}
  }
  if(cnt)cnt.textContent=list.length?("0"+list.length).slice(-2):"";
  if(instant){void root.offsetWidth;requestAnimationFrame(function(){requestAnimationFrame(function(){root.classList.remove("vy-instant");});});}
}

/* ---------- page theme ----------
   The background moves smoothly (500 ms) from wherever it is now to the project colour or back to midnight.
   Text, buttons and links never fade through the same grey as the background: on every frame the page uses whichever
   complete colour set (the one being left, the one arriving) reads at 4.5:1 or more on the background actually on screen;
   in the short stretch where neither does, pure white or pure black (whichever is stronger, always at least 4.58:1). */
function hex(c){c=c.replace("#","");return [0,2,4].map(function(i){return parseInt(c.substr(i,2),16);});}
function toHex(a){return "#"+a.map(function(v){return ("0"+Math.round(Math.max(0,Math.min(255,v))).toString(16)).slice(-2);}).join("");}
function mix(a,b,t){var x=hex(a),y=hex(b);return toHex(x.map(function(v,i){return v*t+y[i]*(1-t);}));}
function lum(c){c=typeof c==="string"?hex(c):c;return c.reduce(function(s,v,i){v/=255;v=v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);return s+[.2126,.7152,.0722][i]*v;},0);}
function cr(a,b){var x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
var IDLE={bg:"#0B1020",line:"#25314D",card:"#151D32",glow:1,fg:{ink:"#F3F6FF",aux:"#B8C4DA",acc:"#A9D4FF",cta:"#A9D4FF",ctaInk:"#0B1020"}};
var WHITE={ink:"#FFFFFF",aux:"#FFFFFF",acc:"#FFFFFF",cta:"#FFFFFF",ctaInk:"#0B1020"},BLACK={ink:"#000000",aux:"#000000",acc:"#000000",cta:"#000000",ctaInk:"#FFFFFF"};
function setOf(id){
  var v=id&&PR[id]&&PR[id].vinyl;if(!v)return IDLE;
  var bg=v.background,hd=v.heading;
  return {bg:bg,line:mix(hd,bg,.22),card:mix("#ffffff",bg,.55),glow:0,fg:{ink:hd,aux:mix(hd,bg,.92),acc:hd,cta:hd,ctaInk:"#FFFFFF"}};
}
var TH={bg:hex(IDLE.bg),line:hex(IDLE.line),card:hex(IDLE.card),glow:1,fg:IDLE.fg,to:IDLE,raf:0};
function reads(fg,bg){return cr(fg.ink,bg)>=4.6&&cr(fg.aux,bg)>=4.6&&cr(fg.acc,bg)>=4.6;}   /* 4.6: a margin over 4.5 for colour rounding */
function paint(){
  var S=doc.style,bg=toHex(TH.bg),fg=TH.fg;
  S.setProperty("--vy-bg",bg);S.setProperty("--vy-line",toHex(TH.line));S.setProperty("--vy-card",toHex(TH.card));S.setProperty("--vy-glow",TH.glow.toFixed(3));
  S.setProperty("--vy-ink",fg.ink);S.setProperty("--vy-aux",fg.aux);S.setProperty("--vy-acc",fg.acc);S.setProperty("--vy-cta",fg.cta);S.setProperty("--vy-cta-ink",fg.ctaInk);
}
function ease(p){return p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;}
function themeTo(set,now){
  cancelAnimationFrame(TH.raf);
  var from={bg:TH.bg.slice(),line:TH.line.slice(),card:TH.card.slice(),glow:TH.glow,fg:TH.fg},to={bg:hex(set.bg),line:hex(set.line),card:hex(set.card),glow:set.glow,fg:set.fg};
  var t0=performance.now(),dur=(now||reduce.matches)?0:500*(window.VINYL&&VINYL.slow||1);TH.to=set;
  function lerp(a,b,p){return a.map(function(v,i){return v+(b[i]-v)*p;});}
  function step(){
    var p=dur?Math.min(1,(performance.now()-t0)/dur):1,e=ease(p);
    TH.bg=lerp(from.bg,to.bg,e);TH.line=lerp(from.line,to.line,e);TH.card=lerp(from.card,to.card,e);TH.glow=from.glow+(to.glow-from.glow)*e;
    /* the arriving set as soon as it reads, else the one being left, else white or black */
    TH.fg=reads(to.fg,TH.bg)?to.fg:reads(from.fg,TH.bg)?from.fg:(cr("#FFFFFF",TH.bg)>=cr("#000000",TH.bg)?WHITE:BLACK);
    if(p>=1)TH.fg=to.fg;
    paint();
    if(p<1)TH.raf=requestAnimationFrame(step);
  }
  step();
}
function theme(id,now){
  var v=PR[id]&&PR[id].vinyl;if(!v){untheme(now);return;}
  doc.style.setProperty("--vy-pbg",v.background);doc.setAttribute("data-vy-on",id);themeTo(setOf(id),now);
}
function untheme(now){doc.style.removeProperty("--vy-pbg");doc.removeAttribute("data-vy-on");themeTo(IDLE,now);}

/* ---------- open / close ---------- */
var pre={};
function load(id){
  var it=byId(id),c=it&&it.querySelector(".vy-cd");if(c&&!c.getAttribute("src"))c.src=c.getAttribute("data-src");
  var f=fanOf(id);if(f)[].forEach.call(f.querySelectorAll("img[data-src]"),function(im){if(!im.getAttribute("src"))im.src=im.getAttribute("data-src");});
}
function prefetch(id){
  var it=byId(id),a=it&&it.querySelector(".vy-sl");if(!a||pre[a.href])return;pre[a.href]=1;
  var l=document.createElement("link");l.rel="prefetch";l.href=a.href;document.head.appendChild(l);
}
/* phones: after a tap, bring the preview into view below the row (never scrolling the row under the sticky header) */
function reveal(){
  requestAnimationFrame(function(){
    var r=stage.getBoundingClientRect(),bottom=r.top+G.st,hdr=document.querySelector("header.top"),hb=hdr?hdr.getBoundingClientRect().bottom:0;
    var need=bottom-innerHeight+12,room=r.top-hb-8;if(need>4&&room>0)window.scrollBy({top:Math.min(need,room),behavior:reduce.matches?"auto":"smooth"});
  });
}
function activate(id){
  if(locked||!id||list.indexOf(id)<0)return;
  clearTimeout(leaveT);
  if(id===active)return;
  active=id;load(id);
  items.forEach(function(it){it.classList.toggle("is-on",it.getAttribute("data-id")===id);});
  apply(false);
  [].forEach.call(fansBox.children,function(f){f.classList.toggle("is-on",f.getAttribute("data-id")===id);});
  panels.forEach(function(p){p.classList.toggle("is-on",p.getAttribute("data-id")===id);});
  root.setAttribute("data-on",id);theme(id);prefetch(id);if(G.mode==="m"&&lastPtr!=="mouse"&&!kbd)reveal();
}
function idle(instant){
  clearTimeout(leaveT);
  if(active===null&&!instant)return;
  active=null;
  items.forEach(function(it){it.classList.remove("is-on");});
  [].forEach.call(fansBox.children,function(f){f.classList.remove("is-on");});
  panels.forEach(function(p){p.classList.remove("is-on");});
  root.removeAttribute("data-on");apply(!!instant);untheme();
}
function leaveSoon(){
  clearTimeout(leaveT);
  leaveT=setTimeout(function(){if(!inside&&!root.contains(document.activeElement))idle();},80);
}

/* ---------- pointer: which sleeve is under the pointer is read from the target layout, so sleeves moving aside never flicker ---------- */
function hit(x){for(var id in G.items){var o=G.items[id];if(x>=o.x&&x<=o.x+o.w)return id;}return null;}
root.addEventListener("pointermove",function(e){
  if(e.pointerType!=="mouse"||locked||!G||!G.band)return;   /* a mouse previews on every width; touch uses taps */
  inside=true;clearTimeout(leaveT);
  var r=stage.getBoundingClientRect(),y=e.clientY-r.top;
  if(y<G.band[0]||y>G.band[1])return;
  var id=hit(e.clientX-r.left);if(id){escId=null;activate(id);}
});
root.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse"){inside=true;list.forEach(load);}});
root.addEventListener("pointerleave",function(e){if(e.pointerType!=="mouse"||locked)return;inside=false;leaveSoon();});
document.addEventListener("pointerdown",function(e){lastPtr=e.pointerType||"mouse";kbd=false;},true);
document.addEventListener("keydown",function(e){if(e.key==="Tab"||e.key==="Enter"||e.key.indexOf("Arrow")===0)kbd=true;},true);

/* ---------- keyboard: Tab focuses (and opens) a sleeve, Enter goes in, Esc closes, arrows move between sleeves ---------- */
root.addEventListener("focusin",function(e){
  var it=e.target.closest&&e.target.closest(".vy-it");
  if(it&&kbd){var fid=it.getAttribute("data-id");if(fid!==escId){escId=null;activate(fid);}}   /* Esc holds only the sleeve it closed; pointer focus is handled by hover / the first tap */
  clearTimeout(leaveT);
});
root.addEventListener("focusout",function(){setTimeout(function(){if(!root.contains(document.activeElement)){escId=null;if(!inside)leaveSoon();}},0);});
root.addEventListener("keydown",function(e){
  if(locked)return;
  if(e.key==="Escape"&&active){e.preventDefault();escId=active;idle();return;}
  var it=e.target.closest&&e.target.closest(".vy-it");if(!it)return;
  var i=list.indexOf(it.getAttribute("data-id")),n=null;
  if(e.key==="ArrowRight"||e.key==="ArrowDown")n=list[(i+1)%list.length];else if(e.key==="ArrowLeft"||e.key==="ArrowUp")n=list[(i-1+list.length)%list.length];
  if(n){e.preventDefault();escId=null;var a=byId(n).querySelector(".vy-sl");a.focus();activate(n);}
});

/* ---------- click / tap ---------- */
function plain(e){return e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey;}
root.addEventListener("click",function(e){
  var a=e.target.closest&&e.target.closest("a.vy-sl,a.h7-go");if(plain(e))return;
  /* a mouse click on the shelf goes to the sleeve the pointer is over in the layout being shown, the same one hover opened,
     even while sleeves are still sliding aside under it (the element under the pointer can be the neighbour, or a gap) */
  var hid=null;
  if(e.detail!==0&&lastPtr==="mouse"&&G&&G.band&&stage.contains(e.target)){
    var r=stage.getBoundingClientRect(),y=e.clientY-r.top;if(y>=G.band[0]&&y<=G.band[1])hid=hit(e.clientX-r.left);
  }
  if(!a&&!hid)return;
  if(locked){e.preventDefault();return;}
  var it=hid?byId(hid):a.closest(".vy-it"),p=hid?null:a.closest(".vy-p"),id=hid||(it||p).getAttribute("data-id"),href=hid?it.querySelector(".vy-sl").href:a.href;
  /* touch: the first tap only opens the sleeve; the same sleeve again, or its link, goes in */
  if(it&&e.detail!==0&&lastPtr!=="mouse"&&active!==id){e.preventDefault();escId=null;activate(id);return;}
  e.preventDefault();go(id,href);
});
document.addEventListener("click",function(e){if(active&&!locked&&lastPtr!=="mouse"&&!root.contains(e.target))idle();});

/* ---------- into the case: press (0–170 ms), then fly to fill the screen (to 790 ms), then the case page fades in ---------- */
var veil=null,fly=null,goT=0,failT=0;
function go(id,href){
  if(locked)return;
  var it=byId(id),cv=it&&it.querySelector(".vy-cv");
  if(reduce.matches||!cv||!Element.prototype.animate){location.href=href;return;}
  if(active!==id){                      /* not open yet (Esc then Enter, a direct click, a switch mid-way): ready it at once */
    root.classList.add("vy-instant");activate(id);theme(id,true);void stage.offsetWidth;
    requestAnimationFrame(function(){requestAnimationFrame(function(){root.classList.remove("vy-instant");});});
  }
  locked=true;
  try{sessionStorage.setItem("vy-enter",JSON.stringify({id:id,path:new URL(href,location.href).pathname,t:Date.now()}));}catch(x){}
  var card=it.querySelector(".vy-cd");if(!card.getAttribute("src"))card.src=card.getAttribute("data-src");
  var r=cv.getBoundingClientRect(),vw=innerWidth,vh=innerHeight,fw=Math.min(vw,vh*16/9),fh=fw*9/16;
  veil=document.createElement("div");veil.className="vy-veil";
  fly=document.createElement("div");fly.className="vy-fly";fly.style.width=px(fw);fly.style.height=px(fh);fly.style.margin=px(-fh/2)+" 0 0 "+px(-fw/2);
  var im=document.createElement("img");im.alt="";im.src=card.currentSrc||card.src;fly.appendChild(im);
  document.body.appendChild(veil);document.body.appendChild(fly);
  var s0=r.width/fw,tx=r.left+r.width/2-vw/2,ty=r.top+r.height/2-vh/2;
  function T(x,y,s){return "translate("+px(x)+","+px(y)+") scale("+s+")";}
  cv.style.visibility="hidden";it.classList.add("vy-goit");doc.classList.add("vy-go");
  [].forEach.call(fansBox.children,function(f){f.classList.remove("is-on");});
  var rad=5/s0;
  fly.animate([
    {transform:T(tx,ty,s0),borderRadius:px(rad),boxShadow:"0 26px 40px -22px rgba(0,0,0,.55)",easing:"cubic-bezier(.3,0,.3,1)"},
    {transform:T(tx,ty,s0*.895),borderRadius:px(rad),boxShadow:"0 18px 30px -20px rgba(0,0,0,.5)",offset:170/790,easing:"cubic-bezier(.6,0,.18,1)"},
    {transform:T(0,0,1),borderRadius:"0px",boxShadow:"0 0 0 0 rgba(0,0,0,0)"}],{duration:790,fill:"forwards"});
  veil.animate([{opacity:0},{opacity:0,offset:.2},{opacity:1,offset:.72},{opacity:1}],{duration:790,fill:"forwards"});
  goT=setTimeout(function(){location.href=href;},760);
  failT=setTimeout(function(){if(document.visibilityState==="visible")cleanup();},9000);   /* the page never left: give it back */
}
function cleanup(){
  clearTimeout(goT);clearTimeout(failT);
  if(veil){veil.remove();veil=null;}if(fly){fly.remove();fly=null;}
  doc.classList.remove("vy-go");
  items.forEach(function(it){it.classList.remove("vy-goit");var cv=it.querySelector(".vy-cv");if(cv)cv.style.visibility="";});
  locked=false;
}
/* Back / Forward from the case: the page comes back from the cache with the transition still on screen */
addEventListener("pageshow",function(e){
  if(!e.persisted&&!locked)return;
  var was=active;cleanup();inside=false;idle(true);
  if(was&&kbd){var it=byId(was),a=it&&it.querySelector(".vy-sl");if(a&&shown(it))a.focus({preventScroll:true});}
});
document.addEventListener("visibilitychange",function(){doc.classList.toggle("vy-hidden",document.hidden);});

/* ---------- views, size ---------- */
function reset(){
  var l=order();
  if(l.join()===list.join()&&G){apply(true);return;}
  list=l;escId=null;
  var sh=root.querySelector(".vy-shelf");      /* Tab, arrows and screen readers follow the order on screen */
  l.forEach(function(id){sh.appendChild(byId(id));});items.filter(function(it){return l.indexOf(it.getAttribute("data-id"))<0;}).forEach(function(it){sh.appendChild(it);});
  idle(true);
}
reset();
doc.addEventListener("statechange",function(){requestAnimationFrame(reset);});
if(window.ResizeObserver){var w0=stage.clientWidth;new ResizeObserver(function(){if(stage.clientWidth!==w0){w0=stage.clientWidth;apply(true);}}).observe(stage);}
else addEventListener("resize",function(){apply(true);});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){apply(true);});
/* covers are decoded early (small files), previews only when wanted */
function warm(){items.forEach(function(it){var c=it.querySelector(".vy-cd");if(c&&!c.getAttribute("src")){c.src=c.getAttribute("data-src");if(c.decode)c.decode().catch(function(){});}});}
if(document.readyState==="complete")setTimeout(warm,150);else addEventListener("load",function(){setTimeout(warm,150);});
window.VINYL={activate:activate,idle:idle,get active(){return active;},get list(){return list.slice();},get geo(){return G;},go:go,slow:1};
})();
