/**
 * dsh-mobile-boot — early Chinese boot surface + one-shot restore curtain.
 *
 * Host half for `compact-workbench/index.js` (DSH 0.3.0-rc.4).
 * It adds, on the first HTML served by the SPA fallback:
 *
 *   1. an inline-styled Chinese boot card that paints before the module bundle
 *      runs (the stock index is an empty <div id="root">, so iOS shows a white
 *      page until the bundle has been fetched, parsed and executed);
 *   2. a scoped MutationObserver that replaces the stock boot UI's English
 *      stage text with Chinese, including the re-render on plugin failure
 *      (the failure details stay untouched);
 *   3. a one-shot restore curtain: only when localStorage holds a saved main
 *      session selection (`dsh.sessions.current`) AND the app is showing the
 *      transient empty hero before the workspace/session restore resolves,
 *      and then only until the restored session appears, the user touches the
 *      page, or a timeout expires;
 *   4. two exact-route, same-origin, protected PNG startup images for the
 *      iPhone 428x926 @3x home-screen launch (1284x2778), with no service
 *      worker and no site-wide caching.
 *
 * Nothing here intercepts a global API, calls history/location, fetches data,
 * stores anything, or waits for the app to boot. The curtain covers only the
 * main conversation region, is pointer-events:none, and dismisses on user
 * input. After startup/restore resolves, the observer, every listener, the
 * timers, the splash/curtain nodes and the injected style are all removed.
 */

import { readFileSync } from 'node:fs'

const INDEX_MARKER = '<!--dsh-boot-zh-->'
const ROUTE_PREFIX = '/dsh-boot'
const ASSET_BASE = new URL('./boot-assets/', import.meta.url)

/** Exact same-origin assets; no directory or variable path is ever exposed. */
const ASSETS = new Map([
  [`${ROUTE_PREFIX}/splash-428x926-3x-light.png`, 'splash-428x926-3x-light.png'],
  [`${ROUTE_PREFIX}/splash-428x926-3x-dark.png`, 'splash-428x926-3x-dark.png'],
])

const APPLE_CAPABLE = /name\s*=\s*["']apple-mobile-web-app-capable["']/i

const STARTUP_LIGHT = '<link rel="apple-touch-startup-image" href="./dsh-boot/splash-428x926-3x-light.png" media="screen and (device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" />'

const STARTUP_DARK = '<link rel="apple-touch-startup-image" href="./dsh-boot/splash-428x926-3x-dark.png" media="screen and (device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait) and (prefers-color-scheme: dark)" />'

const STYLE = `<style id="dsh-boot-style">
#dsh-boot-splash,#dsh-boot-restore{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;-webkit-font-smoothing:antialiased;color:#0f1115;background:var(--dsw-alias-bg-base,var(--dsh-boot-bg,#fff))}
#dsh-boot-splash[hidden],#dsh-boot-restore[hidden]{display:none!important}
#dsh-boot-splash .dsh-boot-card,#dsh-boot-restore .dsh-boot-card{display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center}
.dsh-boot-wordmark{font-size:16px;line-height:24px;font-weight:600;letter-spacing:.08em}
.dsh-boot-spinner{position:relative;box-sizing:border-box;width:20px;height:20px;border-radius:50%;border:2px solid rgba(0,0,0,.10);border-top-color:#0f1115;animation:dsh-boot-spin .8s linear infinite}
.dsh-boot-hint{font-size:12px;line-height:18px;color:#81858c}
body[data-ds-dark-theme] #dsh-boot-splash,body[data-ds-dark-theme] #dsh-boot-restore{color:#f9fafb}
body[data-ds-dark-theme] .dsh-boot-spinner{border-color:rgba(255,255,255,.12);border-top-color:#f9fafb}
body[data-ds-dark-theme] .dsh-boot-hint{color:#adb2b8}
@media (prefers-color-scheme:dark){html:not([data-ds-theme-source]) #dsh-boot-splash,html:not([data-ds-theme-source]) #dsh-boot-restore{color:#f9fafb;background:#151517}html:not([data-ds-theme-source]) .dsh-boot-spinner{border-color:rgba(255,255,255,.12);border-top-color:#f9fafb}html:not([data-ds-theme-source]) .dsh-boot-hint{color:#adb2b8}}
#dsh-boot-restore{pointer-events:none}
@keyframes dsh-boot-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.dsh-boot-spinner{animation:none}}
body:has(#root > *) #dsh-boot-splash{display:none}
</style>`

const BODY_MARKUP = '<div id="dsh-boot-splash" role="status" aria-live="polite"><div class="dsh-boot-card"><div class="dsh-boot-wordmark">HARNESS</div><div class="dsh-boot-spinner" aria-hidden="true"></div><div class="dsh-boot-hint">正在启动…</div></div></div>'
  + '<div id="dsh-boot-restore" role="status" aria-live="polite" hidden><div class="dsh-boot-card"><div class="dsh-boot-wordmark">HARNESS</div><div class="dsh-boot-spinner" aria-hidden="true"></div><div class="dsh-boot-hint">正在恢复上次会话…</div></div></div>'

const TAIL_SCRIPT = `<script id="dsh-boot-script">
(function(){
  var root=document.getElementById("root");
  if(!root)return;
  var LABELS={"Loading plugins\\u2026":"正在加载插件\\u2026","Loading plugins...":"正在加载插件\\u2026","Failed to load plugins":"插件加载失败"};
  var splash=document.getElementById("dsh-boot-splash");
  var curtain=document.getElementById("dsh-boot-restore");
  var RESTORE_TIMEOUT_MS=8000;
  var WATCH_TIMEOUT_MS=5000;
  var state=hasRestoreBasis()?"watching":"done";
  var timer=0;
  var watchTimer=0;
  var observer=null;
  var finished=false;
  var listen={capture:true,passive:true};
  function hasRestoreBasis(){
    try{
      var raw=window.localStorage.getItem("dsh.sessions.current");
      if(!raw)return false;
      var saved=JSON.parse(raw);
      if(!saved||typeof saved!=="object")return false;
      return (typeof saved.sessionId==="string"&&saved.sessionId!=="")
        ||(typeof saved.subagentAddress==="string"&&saved.subagentAddress!=="");
    }catch(error){return false;}
  }
  function localize(){
    var boot=root.querySelector("[data-dsh-boot]");
    if(!boot)return;
    var walker=document.createTreeWalker(boot,window.NodeFilter.SHOW_TEXT,null);
    var node;
    while((node=walker.nextNode())){
      var next=LABELS[node.nodeValue];
      if(next!==undefined&&node.nodeValue!==next)node.nodeValue=next;
    }
  }
  function hasBoot(){return root.querySelector("[data-dsh-boot]")!==null;}
  function transientHero(){
    var hero=root.querySelector('[data-phase="hero"]');
    if(!hero)return null;
    var content=hero.querySelector("[data-conversation-session]");
    if(content&&content.getAttribute("data-conversation-session"))return null;
    return hero;
  }
  function settled(){
    var mains=root.querySelectorAll('[data-conversation-content][data-conversation-variant="main"]');
    for(var i=0;i<mains.length;i++){
      var main=mains[i];
      if(main.getAttribute("data-conversation-session"))return true;
      if(main.getAttribute("data-content-phase")==="active")return true;
    }
    return false;
  }
  function hideCurtain(){
    if(curtain)curtain.hidden=true;
    if(timer){clearTimeout(timer);timer=0;}
  }
  function positionCurtain(hero){
    if(!curtain||!hero)return;
    var rect=hero.getBoundingClientRect();
    if(rect.width>0&&rect.height>0){
      curtain.style.left=rect.left+"px";
      curtain.style.top=rect.top+"px";
      curtain.style.width=rect.width+"px";
      curtain.style.height=rect.height+"px";
      curtain.style.right="auto";
      curtain.style.bottom="auto";
    }else{
      curtain.style.left="";
      curtain.style.top="";
      curtain.style.width="";
      curtain.style.height="";
      curtain.style.right="";
      curtain.style.bottom="";
    }
  }
  function removeSplash(){
    if(splash&&splash.parentNode)splash.parentNode.removeChild(splash);
    splash=null;
  }
  function teardown(){
    if(finished)return;
    finished=true;
    if(observer){observer.disconnect();observer=null;}
    document.removeEventListener("pointerdown",onUserInput,listen);
    document.removeEventListener("touchstart",onUserInput,listen);
    document.removeEventListener("keydown",onUserInput,listen);
    document.removeEventListener("wheel",onUserInput,listen);
    window.removeEventListener("resize",onResize);
    if(timer){clearTimeout(timer);timer=0;}
    if(watchTimer){clearTimeout(watchTimer);watchTimer=0;}
    removeSplash();
    if(curtain&&curtain.parentNode)curtain.parentNode.removeChild(curtain);
    curtain=null;
    var style=document.getElementById("dsh-boot-style");
    if(style&&style.parentNode)style.parentNode.removeChild(style);
    root=null;
  }
  function canFinish(){
    return state==="done"&&!finished&&root!==null&&!hasBoot()&&root.childElementCount>0;
  }
  function finishIfDone(){if(canFinish())teardown();}
  function armWatchDeadline(){
    if(watchTimer||state!=="watching")return;
    watchTimer=setTimeout(function(){
      watchTimer=0;
      if(state!=="watching")return;
      hideCurtain();
      state="done";
      finishIfDone();
    },WATCH_TIMEOUT_MS);
  }
  function bootFailed(boot){
    return boot.textContent.indexOf("插件加载失败")!==-1;
  }
  function sweep(){
    if(finished||root===null)return;
    localize();
    var boot=root.querySelector("[data-dsh-boot]");
    if(boot){
      if(bootFailed(boot)){
        hideCurtain();
        state="done";
        removeSplash();
        teardown();
        return;
      }
      removeSplash();
      if(state==="active"){hideCurtain();state="done";}
      return;
    }
    if(root.childElementCount>0){
      removeSplash();
      if(state==="watching"){
        if(settled()){state="done";finishIfDone();return;}
        var hero=transientHero();
        if(hero){
          if(watchTimer){clearTimeout(watchTimer);watchTimer=0;}
          state="active";
          positionCurtain(hero);
          if(curtain)curtain.hidden=false;
          requestAnimationFrame(function(){
            if(finished||state!=="active")return;
            var next=transientHero();
            if(next)positionCurtain(next);
          });
          timer=setTimeout(function(){
            timer=0;
            hideCurtain();
            state="done";
            finishIfDone();
          },RESTORE_TIMEOUT_MS);
          return;
        }
        armWatchDeadline();
        return;
      }
      if(state==="active"){
        var current=transientHero();
        if(hasBoot()||!current){hideCurtain();state="done";finishIfDone();return;}
        if(settled()){hideCurtain();state="done";finishIfDone();return;}
        positionCurtain(current);
        return;
      }
      finishIfDone();
    }
  }
  function onUserInput(){
    if(state==="watching"||state==="active"){
      hideCurtain();
      state="done";
      finishIfDone();
    }
  }
  function onResize(){
    if(finished||state!=="active")return;
    var hero=transientHero();
    if(hero)positionCurtain(hero);
    else{hideCurtain();state="done";finishIfDone();}
  }
  document.addEventListener("pointerdown",onUserInput,listen);
  document.addEventListener("touchstart",onUserInput,listen);
  document.addEventListener("keydown",onUserInput,listen);
  document.addEventListener("wheel",onUserInput,listen);
  window.addEventListener("resize",onResize,{passive:true});
  observer=new MutationObserver(sweep);
  observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:["data-phase","data-content-phase","data-conversation-session"]});
  sweep();
})();
</script>`

function insertAfterCharset(html, fragment) {
  const charset = /<meta\s+charset\s*=\s*["']?utf-8["']?[^>]*>/i.exec(html)
  if (charset !== null) {
    const at = charset.index + charset[0].length
    return `${html.slice(0, at)}${fragment}${html.slice(at)}`
  }
  const head = /<head(?:\s[^>]*)?>/i.exec(html)
  if (head !== null) {
    const at = head.index + head[0].length
    return `${html.slice(0, at)}${fragment}${html.slice(at)}`
  }
  return `${fragment}${html}`
}

function insertAfterBodyOpen(html, fragment) {
  const body = /<body(?:\s[^>]*)?>/i.exec(html)
  if (body === null) return `${html}${fragment}`
  const at = body.index + body[0].length
  return `${html.slice(0, at)}${fragment}${html.slice(at)}`
}

function insertBeforeBodyClose(html, fragment) {
  const close = /<\/body>/i.exec(html)
  if (close === null) return `${html}${fragment}`
  return `${html.slice(0, close.index)}${fragment}${html.slice(close.index)}`
}

/**
 * Pure, synchronous, idempotent HTML transform for `webServer.tapIndex`.
 * Runs after the structured theme/module injection rows, so their scripts and
 * tags are kept byte-for-byte; this only inserts its own marked fragments.
 *
 * @param {string} html the rendered index document.
 * @returns {string} the same document with the boot surface added once.
 */
export function transformBootHtml(html) {
  if (typeof html !== 'string' || html === '' || html.includes(INDEX_MARKER)) return html
  const head = [
    INDEX_MARKER,
    APPLE_CAPABLE.test(html) ? '' : '<meta name="apple-mobile-web-app-capable" content="yes" />',
    STARTUP_LIGHT,
    STARTUP_DARK,
    STYLE,
  ].join('\n')
  let out = insertAfterCharset(html, `\n${head}\n`)
  out = insertAfterBodyOpen(out, BODY_MARKUP)
  out = insertBeforeBodyClose(out, `\n${TAIL_SCRIPT}\n`)
  return out
}

const assetCache = new Map()

function readAsset(fileUrl) {
  if (!assetCache.has(fileUrl)) assetCache.set(fileUrl, readFileSync(fileUrl))
  return assetCache.get(fileUrl)
}

function respondImage(req, res, fileUrl) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD' })
    res.end()
    return
  }
  let bytes
  try {
    bytes = readAsset(fileUrl)
  } catch {
    res.writeHead(404)
    res.end()
    return
  }
  res.writeHead(200, {
    'content-type': 'image/png',
    'content-length': bytes.length,
    'cache-control': 'public, max-age=86400',
    'x-content-type-options': 'nosniff',
  })
  res.end(req.method === 'HEAD' ? undefined : bytes)
}

/**
 * Mount the index tap and the two exact static-image routes.
 * The routes keep the webserver's default `required` authentication; only an
 * admitted same-origin browser receives the PNGs.
 * @param {object} ctx Cordis context.
 */
export function apply(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    const webServer = webCtx.webServer
    const disposers = []
    try {
      disposers.push(webServer.tapIndex(transformBootHtml))
      for (const [path, name] of ASSETS) {
        const fileUrl = new URL(name, ASSET_BASE)
        disposers.push(webServer.register({
          kind: 'exact',
          path,
          handler: (req, res) => respondImage(req, res, fileUrl),
        }))
      }
    } catch (error) {
      for (const dispose of disposers.splice(0).reverse()) {
        try { dispose() } catch {}
      }
      throw error
    }
    return () => {
      for (const dispose of disposers.splice(0).reverse()) {
        try { dispose() } catch {}
      }
    }
  })
}
