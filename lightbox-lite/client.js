window.__ModuleLoader__.load({id:'@local/lightbox-lite',factory(){
  const css=`
  [data-lite-view]{background:rgba(0,0,0,.95)!important;overscroll-behavior:contain;touch-action:auto;user-select:none;-webkit-user-select:none;overflow:hidden}
  [data-lite-view] > div:first-child{touch-action:none}
  [data-lite-view] [data-lite-thumbs],[data-lite-view] [data-lite-thumb]{touch-action:pan-x!important;overscroll-behavior-x:contain}
  [data-lite-view] > div:first-child{padding:48px 8px!important;overflow:hidden}
  [data-lite-view][data-lite-has-thumbs] > div:first-child{padding-bottom:calc(110px + env(safe-area-inset-bottom,0px))!important}
  [data-lite-view] > div:first-child > div[aria-hidden=true]{background:transparent!important;backdrop-filter:none!important}
  [data-lite-view] > div:first-child > img{max-width:100%!important;max-height:100%!important;touch-action:none;-webkit-user-drag:none;cursor:zoom-in;transform:var(--lite-pos,none)!important;border-radius:3px!important}
  [data-lite-view][data-zoomed] > div:first-child > img{cursor:grab}
  [data-lite-view] > div:first-child > button,[data-lite-view] .lite-nav{position:absolute;z-index:3;display:grid;place-items:center;box-sizing:border-box;width:44px!important;height:44px!important;padding:0;color:white!important;background:rgba(55,55,57,.76)!important;border:1px solid #fff3!important;border-radius:50%;cursor:pointer;touch-action:manipulation}
  [data-lite-view] > div:first-child > button{top:calc(6px + env(safe-area-inset-top,0px))!important;right:12px!important}
  [data-lite-view] .lite-nav{top:50%;transform:translateY(-50%)}[data-lite-prev]{left:max(14px,env(safe-area-inset-left))}[data-lite-next]{right:max(14px,env(safe-area-inset-right))}
  [data-lite-view] .lite-nav:disabled{opacity:.26;cursor:default}[data-lite-view] .lite-nav:hover:not(:disabled){background:#535356!important}
  [data-lite-count],[data-lite-zoom]{position:absolute;z-index:3;left:50%;color:white;background:rgba(20,20,22,.62);border-radius:18px;font:500 14px/1 system-ui;font-variant-numeric:tabular-nums;padding:0 12px;pointer-events:none;white-space:nowrap;display:flex;align-items:center;justify-content:center}
  [data-lite-count]{bottom:calc(74px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);height:28px}
  [data-lite-zoom]{top:50%;transform:translate(-50%,-50%);height:40px;min-width:52px;opacity:0;font-size:16px}
  [data-lite-has-thumbs] [data-lite-zoom]{top:calc(50% - 31px - env(safe-area-inset-bottom,0px)/2)}
  [data-lite-zoom][data-show]{opacity:1}
  [data-lite-peek]{position:fixed;z-index:2;pointer-events:none;object-fit:contain;border-radius:3px;transition:none!important;max-width:none!important;max-height:none!important;will-change:transform}
  [data-lite-thumb]:first-child{margin-inline-start:auto!important}[data-lite-thumb]:last-child{margin-inline-end:auto!important}
  [data-lite-hint]{position:absolute;bottom:calc(12px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);font:13px/28px system-ui;color:#fffd;background:#151515c9;border-radius:16px;padding-inline:12px;white-space:nowrap;pointer-events:none}
  [data-lite-view][data-lite-has-thumbs] [data-lite-hint]{bottom:calc(110px + env(safe-area-inset-bottom,0px))}
  [data-lite-thumbs]{position:absolute;z-index:4;left:0;right:0;bottom:0;display:flex;align-items:center;gap:8px;box-sizing:border-box;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x;padding:10px calc(12px + env(safe-area-inset-right,0px)) calc(10px + env(safe-area-inset-bottom,0px)) calc(12px + env(safe-area-inset-left,0px));background:linear-gradient(to top,rgba(0,0,0,.82),rgba(0,0,0,0))}
  [data-lite-thumbs]::-webkit-scrollbar{display:none}
  [data-lite-thumb]{flex:0 0 auto;width:68px!important;height:52px!important;padding:0!important;margin:0;border:2px solid transparent!important;border-radius:8px!important;background:#222!important;overflow:hidden;position:relative;cursor:pointer;touch-action:manipulation;box-sizing:border-box!important}
  [data-lite-thumb][aria-selected=true]{border-color:#fff!important;box-shadow:0 0 0 2px #000a}
  [data-lite-thumb] img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none;user-select:none;-webkit-user-drag:none}
  @media(pointer:coarse){[data-lite-view] .lite-nav{display:none!important}}
  @media(prefers-reduced-motion:no-preference){[data-lite-view]:not([data-moving]) > div:first-child > img{transition:transform .15s ease-out}}
  `;
  const tile='button[data-variant],button[class*="_imageButton"],button[class*="_thumbnail"][title]:not([class*="Failed"])';
  const clamp=(n,max)=>Math.max(-max,Math.min(n,max));
  function install(){
    const style=document.createElement('style');style.textContent=css;document.head.append(style);
    let opener,active,showHint=true;
    function remember(e){
      const button=e.target.closest?.(tile);
      if(button?.querySelector('img'))opener=button;
    }
    function update(){
      if(active&&!active.el.isConnected){active.dispose();active=null}
      for(const el of document.querySelectorAll('body > div[role=dialog][aria-modal=true]')){
        const img=el.querySelector(':scope > div > img');
        if(!img||!img.previousElementSibling?.matches('div[aria-hidden=true]')||!img.nextElementSibling?.matches('button[aria-label]'))continue;
        if(active?.el===el&&active.src===img.src)return;
        active?.dispose();active=enhance(el,img,opener,update,showHint);showHint=false;opener=null;return;
      }
    }
    const observer=new MutationObserver(update);observer.observe(document.body,{childList:true});
    document.addEventListener('click',remember,true);update();
    return ()=>{observer.disconnect();document.removeEventListener('click',remember,true);active?.dispose();style.remove()};
  }
  const handoffs=new WeakMap();
  function enhance(el,img,opener,update,showHint){
    const saved=handoffs.get(opener);if(saved)handoffs.delete(opener);
    const handoff=saved&&performance.now()-saved.at<1000?saved:null;
    const src=img.src,stage=img.parentElement,close=img.nextElementSibling;
    const root=opener?.querySelector('img')?.src===src?opener.closest('[data-composer-seat],[data-chat-flow],[data-conversation-scroll],[data-composer-card]'):null;
    const group=root?[...root.querySelectorAll(tile)].filter(b=>{
      const image=b.querySelector('img');return image?.naturalWidth&&b.getClientRects().length&&!b.disabled&&b.closest('[data-composer-seat],[data-chat-flow],[data-conversation-scroll],[data-composer-card]')===root;
    }):[];
    const index=group.indexOf(opener),multi=index>=0&&group.length>1;
    const stop=new AbortController(),on=(t,k,f,options={})=>t.addEventListener(k,f,{...options,signal:stop.signal});
    const nodes=[],points=new Map();let z=1,x=0,y=0,start,lastTap,mode='',timer;
    let peek=null;
    let raf=0,pendingDx=0,pendingDy=0,turning=false,settleTimer=0,settleToken=0;
    const point=e=>({x:e.clientX,y:e.clientY});
    const pair=()=>{const [a,b]=points.values();return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}};
    const reduceMotion=()=>{
      try{if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return true}catch(e){}
      const html=document.documentElement;
      return ['off','reduced'].includes(html.getAttribute('data-rdsh-motion'))||['off','reduced'].includes(html.getAttribute('data-rdsh-pwa-motion'));
    };
    el.setAttribute('data-lite-view','');
    const zh=/^zh/i.test(document.documentElement.lang||navigator.language);
    if(multi){const count=document.createElement('span');count.setAttribute('data-lite-count','');count.textContent=`${index+1} / ${group.length}`;el.append(count);nodes.push(count)}
    const badge=document.createElement('span');badge.setAttribute('data-lite-zoom','');el.append(badge);nodes.push(badge);
    let zoomHide,shownZoom=1;
    stop.signal.addEventListener('abort',()=>clearTimeout(zoomHide));
    if(showHint){
      const hint=document.createElement('span');hint.setAttribute('data-lite-hint','');
      hint.textContent=matchMedia('(pointer:coarse)').matches?(zh?'双指缩放 · 双击复位 · 下滑关闭':'Pinch · Double tap · Swipe down'):(zh?'滚轮缩放 · 双击复位 · Esc 关闭':'Scroll to zoom · Double-click · Esc');
      el.append(hint);nodes.push(hint);const hide=setTimeout(()=>hint.remove(),2800);stop.signal.addEventListener('abort',()=>clearTimeout(hide));
    }
    function goTo(i){
      if(!el.isConnected)return false;
      const target=group[i];
      if(!multi||!target?.isConnected||target.disabled||!target.matches(tile)||!target.getClientRects().length||!root?.contains(target))return false;
      // Reopen through the original control so alt, download and context menu follow the image.
      handoffs.set(target,{at:performance.now(),left:strip?.scrollLeft||0,d:Math.sign(i-index)});
      close.click();target.click();return true;
    }
    function turn(d){return goTo(index+d)}
    let strip=null,activeThumb=null;
    if(multi){
      strip=document.createElement('div');strip.setAttribute('data-lite-thumbs','');strip.setAttribute('role','tablist');
      strip.setAttribute('aria-label',zh?'图片列表':'Images');
      for(let i=0;i<group.length;i++){
        const b=document.createElement('button');b.type='button';b.setAttribute('data-lite-thumb','');b.setAttribute('role','tab');
        b.setAttribute('aria-selected',i===index?'true':'false');
        b.setAttribute('aria-label',zh?`第 ${i+1} 张`:`Image ${i+1}`);
        const im=group[i].querySelector('img');
        const ti=document.createElement('img');ti.loading='lazy';ti.decoding='async';ti.draggable=false;ti.alt='';
        const s=im?.currentSrc||im?.src||'';if(s)ti.src=s;
        b.append(ti);
        on(b,'click',e=>{e.preventDefault();e.stopPropagation();if(turning||i===index)return;goTo(i)});
        strip.append(b);if(i===index)activeThumb=b;
      }
      nodes.push(strip);el.append(strip);el.setAttribute('data-lite-has-thumbs','');
    }
    function followThumb(instant=false){
      if(!strip||!activeThumb||!activeThumb.isConnected)return;
      const left=activeThumb.getBoundingClientRect().left-strip.getBoundingClientRect().left+strip.scrollLeft-(strip.clientWidth-activeThumb.offsetWidth)/2;
      const target=Math.max(0,Math.min(strip.scrollWidth-strip.clientWidth,left));
      const behavior=(instant||reduceMotion())?'auto':'smooth';
      try{strip.scrollTo({left:target,behavior})}catch(e){strip.scrollLeft=target}
    }
    if(strip){
      if(handoff)strip.scrollLeft=handoff.left;
      const start=activeThumb.offsetLeft-strip.scrollLeft,end=start+activeThumb.offsetWidth;
      if(!handoff||start<0||end>strip.clientWidth)followThumb(!handoff);
      on(strip,'pointerdown',()=>strip.scrollTo({left:strip.scrollLeft,behavior:'instant'}),{passive:true});
    }
    if(multi)for(const d of [-1,1]){
      const b=document.createElement('button');b.type='button';b.className='lite-nav';b.disabled=!group[index+d];
      b.setAttribute(d<0?'data-lite-prev':'data-lite-next','');
      b.setAttribute('aria-label',/^zh/i.test(document.documentElement.lang||navigator.language)?(d<0?'上一张':'下一张'):(d<0?'Previous':'Next'));
      b.innerHTML=`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d<0?'M15 5l-7 7 7 7':'M9 5l7 7-7 7'}"/></svg>`;
      on(b,'click',()=>turn(d));el.append(b);nodes.push(b);
    }
    // ---- 双图跟手：当前图与相邻图同向移动（独立段）----
    function neighbor(d){
      const t=group[index+d];
      if(!multi||!t?.isConnected||t.disabled||!t.matches(tile)||!t.getClientRects().length||!root?.contains(t))return null;
      return t;
    }
    function dropPeek(){
      if(peek&&peek.el){peek.el.remove()}
      peek=null;
    }
    function createPeek(dir){
      const target=neighbor(dir);
      if(!target)return null;
      const timg=target.querySelector('img');
      if(!timg)return null;
      dropPeek();
      const sr=stage.getBoundingClientRect(),cs=getComputedStyle(stage);
      const pl=parseFloat(cs.paddingLeft)||0,pr=parseFloat(cs.paddingRight)||0,pt=parseFloat(cs.paddingTop)||0,pb=parseFloat(cs.paddingBottom)||0;
      const cw=Math.max(1,sr.width-pl-pr),ch=Math.max(1,sr.height-pt-pb);
      const nw=timg.naturalWidth||img.naturalWidth||cw,nh=timg.naturalHeight||img.naturalHeight||ch;
      const sc=Math.min(1,cw/nw,ch/nh),w=Math.max(1,nw*sc),h=Math.max(1,nh*sc);
      const left=sr.left+pl+(cw-w)/2,top=sr.top+pt+(ch-h)/2;
      const base=dir>0?sr.width:-sr.width;
      const p=document.createElement('img');
      p.setAttribute('data-lite-peek','');p.alt=timg.alt||'';p.decoding='async';p.draggable=false;p.src=timg.currentSrc||timg.src;
      p.style.cssText=`position:fixed!important;left:${left}px!important;top:${top}px!important;width:${w}px!important;height:${h}px!important;max-width:none!important;max-height:none!important;object-fit:contain;z-index:2!important;pointer-events:none;border-radius:3px;margin:0!important;padding:0!important;border:0!important;transform:translate3d(${base}px,0,0);transition:none!important;will-change:transform;user-select:none;-webkit-user-drag:none`;
      el.append(p);
      peek={el:p,dir,base,dist:Math.abs(base),w,h};
      return peek;
    }
    function restoreSettled(){
      if(raf){cancelAnimationFrame(raf);raf=0}
      try{img.getAnimations?.().forEach(a=>a.cancel())}catch(e){}
      dropPeek();turning=false;pendingDx=pendingDy=0;el.removeAttribute('data-moving');paintNow();
    }
    function settlePeek(d,dx,cancel){
      if(turning)return false;
      const p=peek;
      if(!p){return false}
      if(!cancel&&!neighbor(d))return false;
      turning=true;lastTap=null;
      if(raf){cancelAnimationFrame(raf);raf=0}
      pendingDx=pendingDy=0;
      if(settleTimer){clearTimeout(settleTimer);settleTimer=0}
      const token=++settleToken;
      const base=p.base,dist=p.dist;
      const endCur=cancel?0:(d>0?-dist:dist);
      const dur=cancel?140:180;
      img.style.setProperty('--lite-pos',`translate3d(${dx}px,0,0) scale(1)`);
      p.el.style.transform=`translate3d(${base+dx}px,0,0)`;
      el.setAttribute('data-moving','');
      const delta=endCur-dx;
      if(reduceMotion()||typeof img.animate!=='function'||typeof p.el.animate!=='function'){
        if(cancel){restoreSettled();return true}
        if(!neighbor(d)||!goTo(index+d)){restoreSettled();return true}
        dropPeek();return true;
      }
      let done=false;
      const fin=()=>{
        if(done)return;done=true;
        if(token!==settleToken)return;
        if(settleTimer){clearTimeout(settleTimer);settleTimer=0}
        if(!el.isConnected){dropPeek();return}
        if(cancel){restoreSettled();return}
        if(!neighbor(d)||!goTo(index+d)){restoreSettled();return}
        dropPeek();
      };
      try{
        const a=img.animate([{translate:'0px'},{translate:`${delta}px`}],{duration:dur,easing:'cubic-bezier(.22,.72,.24,1)',fill:'both'});
        p.el.animate([{translate:'0px'},{translate:`${delta}px`}],{duration:dur,easing:'cubic-bezier(.22,.72,.24,1)',fill:'both'});
        a.addEventListener('finish',fin,{once:true});
        settleTimer=setTimeout(fin,dur+90);
      }catch(e){fin()}
      return true;
    }
    function paintNow(dx=0,dy=0){
      x=clamp(x,Math.max(0,(img.offsetWidth*z-stage.clientWidth)/2));y=clamp(y,Math.max(0,(img.offsetHeight*z-stage.clientHeight)/2));
      img.style.setProperty('--lite-pos',`translate3d(${x+dx}px,${y+dy}px,0) scale(${z})`);
      if(peek&&mode==='fit')peek.el.style.transform=`translate3d(${peek.base+dx}px,0,0)`;
      el.toggleAttribute('data-zoomed',z>1);
      if(shownZoom!==z){
        shownZoom=z;badge.textContent=Math.round(z*100)+'%';badge.setAttribute('data-show','');
        clearTimeout(zoomHide);zoomHide=setTimeout(()=>badge.removeAttribute('data-show'),600);
      }
    }
    function schedulePaint(dx=0,dy=0){
      pendingDx=dx;pendingDy=dy;
      if(raf)return;
      raf=requestAnimationFrame(()=>{raf=0;paintNow(pendingDx,pendingDy)});
    }
    function flushPaint(){
      if(raf){cancelAnimationFrame(raf);raf=0}
      paintNow(pendingDx,pendingDy);pendingDx=pendingDy=0;
    }
    function zoom(next,p,base={x,y,z},origin=p){
      const r=stage.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
      z=Math.max(1,Math.min(8,next));x=p.x-cx-(origin.x-cx-base.x)*z/base.z;y=p.y-cy-(origin.y-cy-base.y)*z/base.z;schedulePaint();
    }
    const reset=()=>{settleToken++;if(settleTimer){clearTimeout(settleTimer);settleTimer=0}if(raf){cancelAnimationFrame(raf);raf=0}pendingDx=pendingDy=0;points.clear();mode='';lastTap=null;x=y=0;z=1;turning=false;try{img.getAnimations?.().forEach(a=>a.cancel())}catch(e){}dropPeek();el.removeAttribute('data-moving');paintNow()};
    on(window,'resize',reset);on(img,'load',reset);on(img,'dragstart',e=>e.preventDefault());
    on(window,'keydown',e=>{
      if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('[role=menu],[data-rdsh-crop-overlay]'))return;
      if(turning)return;
      if(['ArrowLeft','ArrowRight'].includes(e.key)&&multi){e.preventDefault();e.stopPropagation();turn(e.key==='ArrowLeft'?-1:1)}else if(e.key==='0')reset();
    },{capture:true});
    on(el,'wheel',e=>{
      if(e.target.closest?.('[data-lite-thumbs]'))return;
      e.preventDefault();e.stopPropagation();if(points.size)return;
      el.setAttribute('data-moving','');clearTimeout(timer);timer=setTimeout(()=>el.removeAttribute('data-moving'),160);
      zoom(z*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),250)*.0025),point(e));
    },{passive:false});
    for(const k of ['touchstart','touchmove','touchend','touchcancel'])on(el,k,e=>{if(!e.target.closest('button,[data-lite-thumbs]'))e.stopPropagation()},{capture:true,passive:true});
    on(el,'pointerdown',e=>{
      if(turning||e.button!==0||e.target.closest('button,[data-lite-count],[data-lite-thumbs]')||points.size>=2)return;
      if(points.size===1){
        const hadPeek=peek!==null;
        dropPeek();
        if(hadPeek||mode==='fit'){
          if(raf){cancelAnimationFrame(raf);raf=0}
          pendingDx=pendingDy=0;el.removeAttribute('data-moving');paintNow();
        }
      }
      e.preventDefault();clearTimeout(timer);el.setPointerCapture(e.pointerId);points.set(e.pointerId,point(e));el.setAttribute('data-moving','');
      mode=points.size===2?'pinch':z>1?'pan':'fit';
      start={x,y,z,p:points.size===2?pair():point(e),t:performance.now(),mask:e.target!==img};
      if(mode==='pinch')lastTap=null;
    });
    on(el,'pointermove',e=>{
      if(!points.has(e.pointerId))return;
      points.set(e.pointerId,point(e));const dx=e.clientX-start.p.x,dy=e.clientY-start.p.y;
      if(mode==='pinch'){const p=pair();zoom(start.z*p.d/start.p.d,p,start,start.p)}
      else if(mode==='pan'){x=start.x+dx;y=start.y+dy;schedulePaint()}
      else if(mode==='fit'){
        if(Math.abs(dx)>=Math.abs(dy)){
          const dir=dx<0?1:-1;
          if(neighbor(dir)){
            if(!peek||peek.dir!==dir)createPeek(dir);
            schedulePaint(clamp(dx,peek.dist),0);
          }else{dropPeek();schedulePaint(dx*.18,0)}
        }else{dropPeek();schedulePaint(0,dy)}
      }
    });
    function finish(e){
      if(!points.delete(e.pointerId))return;
      if(points.size){mode='remaining';return}
      if(mode==='fit'&&e.type==='pointerup'){
        const dx=e.clientX-start.p.x,dy=e.clientY-start.p.y;
        if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.3){
          const d=-Math.sign(dx);
          if(peek&&peek.dir===d){
            lastTap=null;
            if(settlePeek(d,clamp(dx,peek.dist),false))return;
          }
          if(neighbor(d)){
            lastTap=null;dropPeek();
            if(goTo(index+d))return;
          }
        }
        if(peek){
          lastTap=null;
          if(settlePeek(peek.dir,clamp(pendingDx,peek.dist),true))return;
        }
      }
      if(raf){cancelAnimationFrame(raf);raf=0}
      pendingDx=pendingDy=0;dropPeek();el.removeAttribute('data-moving');paintNow();
      if(mode==='remaining'||mode==='pinch'||e.type!=='pointerup')return;
      const dx=e.clientX-start.p.x,dy=e.clientY-start.p.y;
      if(Math.hypot(dx,dy)<8&&performance.now()-start.t<450){
        if(start.mask){close.click();return}
        if(lastTap&&performance.now()-lastTap.time<320&&Math.hypot(lastTap.x-e.clientX,lastTap.y-e.clientY)<30){lastTap=null;zoom(z>1?1:2.5,point(e))}
        else lastTap={...point(e),time:performance.now()};
      }else if(mode==='fit'){
        lastTap=null;
        if(dy>80&&dy>Math.abs(dx)*1.4)close.click();
      }
    }
    for(const k of ['pointerup','pointercancel','lostpointercapture'])on(el,k,finish);
    const watch=new MutationObserver(update);watch.observe(img,{attributes:true,attributeFilter:['src']});
    paintNow();return {el,src,dispose(){watch.disconnect();stop.abort();clearTimeout(timer);settleToken++;if(settleTimer){clearTimeout(settleTimer);settleTimer=0}turning=false;if(raf)cancelAnimationFrame(raf);try{img.getAnimations?.().forEach(a=>a.cancel())}catch(e){}dropPeek();nodes.forEach(n=>n.remove());img.style.removeProperty('--lite-pos');for(const a of ['data-lite-view','data-moving','data-zoomed','data-lite-has-thumbs'])el.removeAttribute(a)}};
  }
  return {apply(ctx){ctx.effect(install)}};
}});
