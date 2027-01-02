window.__ModuleLoader__.load({id:'@local/compact-workbench',factory(require){
  const R=require('react'),h=R.createElement,portal=require('react-dom').createPortal,P=require('@deepseek-ai/dsh-client-ui-primitives');
  const key='compact-workbench.v1',defaults={pins:[],pin:true,keyboardExtra:0,timeline:'auto',goal:'compact',jump:'center',drag:true,x:50,lift:0,size:34,opacity:100,delay:3,taskOrder:'done-last',branchNotice:true,groupByVendor:true,showCodexContext:false,voiceRelease:'confirm'};
  const num=(n,min,max)=>Math.max(min,Math.min(max,n));
  function read(){try{const d=JSON.parse(localStorage.getItem(key));for(const k of ['goal','timeline'])if(d?.[k]==='icon')d[k]='compact';return {...defaults,...d,pins:Array.isArray(d?.pins)?d.pins.filter(x=>typeof x==='string'):[]}}catch{return defaults}}
  const keyboardInset=d=>num(Number(d.iosGapPx??d.keyboardExtra)||0,0,48);
  let prefs=read(),volatile=false;
  const listeners=new Set(),snapshot=()=>prefs,sub=cb=>{listeners.add(cb);return ()=>listeners.delete(cb)},usePrefs=()=>R.useSyncExternalStore(sub,snapshot,snapshot);
  function change(patch){prefs={...prefs,...patch};try{localStorage.setItem(key,JSON.stringify(prefs));volatile=false}catch{volatile=true}listeners.forEach(fn=>fn())}
  const icon=(name,d)=>P[name]?h(P[name],{size:14}):h('svg',{viewBox:'0 0 16 16',width:14,height:14,fill:'none',stroke:'currentColor',strokeWidth:1.5,'aria-hidden':true},h('path',{d}));
  const tip=(label,button)=>h(P.Tooltip,{label,side:'top',portal:true,delayMs:320},button);
  let branchNote=null;const branchListeners=new Set(),branchSub=cb=>{branchListeners.add(cb);return()=>branchListeners.delete(cb)};
  function setBranchNote(next){branchNote=next;branchListeners.forEach(fn=>fn())}
  function BranchNote(){
    const note=R.useSyncExternalStore(branchSub,()=>branchNote,()=>branchNote);
    const d=usePrefs();
    if(!note)return null;
    if(note.kind==='creating'&&!d.branchNotice)return null;
    const text=note.kind==='creating'?'正在创建分支…':'分支创建结果尚未确认，请核对会话列表；不会自动重试。';
    const lead=note.kind==='creating'
      ?h('svg',{key:'icon',className:'cw-branch-spin','aria-hidden':true,width:16,height:16,viewBox:'0 0 16 16',fill:'none',stroke:'currentColor',strokeWidth:1.8},h('circle',{cx:8,cy:8,r:6.6,opacity:.18}),h('circle',{cx:8,cy:8,r:6.6,strokeLinecap:'round',strokeDasharray:'14 28'}))
      :h('span',{key:'icon',className:'cw-branch-warn','aria-hidden':true},icon('IconWarningOutlineRegular','M8 1.6 14.4 13H1.6L8 1.6M8 6v3.4M8 11.1v.4'));
    return portal(h('div',{className:'cw-branch-note',role:'status','aria-live':'polite'},lead,
      h('span',{key:'text',className:'cw-branch-text'},text),
      note.kind==='uncertain'&&h('button',{key:'ok',type:'button',className:'cw-branch-dismiss',onClick:()=>note.onDismiss?.()},'知道了')),document.body);
  }
  function Settings(){
    const d=usePrefs();
    const readFrame=()=>{try{return localStorage.getItem('cw.colorFrame.v1')==='on'}catch{return false}};
    const [frame,setFrame]=R.useState(readFrame),[frameError,setFrameError]=R.useState(false);
    R.useEffect(()=>{const sync=()=>setFrame(readFrame());window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync)},[]);
    function chooseFrame(v){try{localStorage.setItem('cw.colorFrame.v1',v?'on':'off');setFrame(v);setFrameError(false);window.dispatchEvent(new Event('cw:colorFrame'))}catch{setFrameError(true)}}
    const choice=(k,label,opts)=>h('div',{className:'cw-row'},h('span',null,label),h('div',{className:'cw-choices'},...opts.map(([v,text])=>h('button',{key:String(v),type:'button','aria-pressed':d[k]===v,onClick:()=>change({[k]:v})},text))));
    const slider=(k,label,min,max,unit)=>{const value=k==='iosGapPx'?keyboardInset(d):d[k];return h('label',{className:'cw-row'},label,h('span',null,h('input',{type:'range',min,max,value,onChange:e=>change({[k]:+e.target.value})}),' ',value+unit))};
    const bar=[['compact','精简'],['native','原样'],['hide','隐藏']];
    const group=(name,hint,...rows)=>h('section',{'aria-label':name},h('h4',null,name),h('p',null,hint),h('div',{className:'cw-group'},...rows));
    return h('div',{className:'cw-page'},h('h3',null,'界面增强'),h('p',null,volatile?'浏览器未能保存，设置仅在本页生效。':'更改立即生效，仅保存在当前浏览器。'),
      group('工作区','手机上点工作区右侧「…」置顶或取消置顶。只有已置顶的项目显示图钉。',
        choice('pin','显示工作区图钉',[[true,'开启'],[false,'关闭']]),
        h('label',{className:'cw-row'},'会话和工作区色框',h('input',{type:'checkbox',role:'switch','data-cw-color-toggle':'',checked:frame,onChange:e=>chooseFrame(e.currentTarget.checked)})),
        frameError&&h('p',{role:'alert'},'未能保存色框设置')),
      group('长按说话','先确认：转写后留在主输入框，可编辑，点发送才提交。上滑取消，右上滑始终保留文字。',
        choice('voiceRelease','松手后',[['direct','直接发送'],['confirm','先确认']]),
        h('p',null,'仅使用 DSH 语音输入中选定的识别服务，松手后转写。')),
      group('模型菜单','根据模型名称识别厂商。关闭后按原服务商分组，不改变当前模型或请求渠道。',
        choice('groupByVendor','自动识别厂商并分组',[[true,'开启'],[false,'关闭']])),
      group('底栏统计','仅控制 Codex 插件的「上下文」数字，不影响右侧原生圆环、速度和用量。',
        choice('showCodexContext','显示 Codex 上下文占用',[[true,'开启'],[false,'关闭']])),
      group('目标与时间线','精简时合并在输入框上沿。隐藏只影响显示，不会暂停任务。任务列表排序只影响显示顺序。',
        choice('goal','目标',bar),choice('timeline','时间线',[['auto','完成后隐藏'],...bar]),
        d.timeline==='auto'&&slider('delay','时间线完成后延迟隐藏',0,15,' 秒'),
        choice('taskOrder','任务列表顺序',[['original','原顺序'],['done-last','未完成优先'],['newest','最新在前']])),
      window.navigator.standalone===true&&group('手机键盘','竖屏输入及编辑时生效。若键盘挡住统计栏，请调低补偿。',slider('iosGapPx','底部空白补偿',0,48,' px')),
      group('会话分支','「创建与切换提示」只控制“正在创建分支…”提示；关闭后仍会防重复点击，超时后仍提示核对结果。',
        choice('branchNotice','创建与切换提示',[[true,'开启'],[false,'关闭']])),
      group('回到底部按钮','向上翻阅聊天时，点击输入框上方的圆形向下箭头，即可返回最新消息。',
        choice('jump','按钮位置',[['left','左侧'],['center','居中'],['right','右侧'],['free','自定义'],['hide','隐藏']]),
        d.jump!=='hide'&&h(R.Fragment,null,
          choice('drag','允许拖动按钮',[[true,'开启'],[false,'关闭']]),d.jump==='free'&&slider('x','按钮横向位置',0,100,'%'),
          slider('lift','相对默认位置上移',0,160,' px'),slider('size','按钮直径',28,52,' px'),slider('opacity','按钮不透明度',40,100,'%'))),
      h('button',{className:'cw-reset',type:'button',onClick:()=>{chooseFrame(false);change({...defaults,pins:d.pins})}},'恢复默认显示设置（保留已置顶的工作区）'));
  }
function installReconnectNotice(){
  if(document.querySelector('[data-cw-conn]'))return;            // 幂等
  const el=document.createElement('button');
  el.type='button';
  el.className='cw-conn';
  el.setAttribute('data-cw-conn','');
  el.innerHTML='<span class="cw-conn-icon" aria-hidden="true"><svg viewBox="0 0 16 16" width="14" height="14"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-opacity="0.35" stroke-width="2"></circle><path d="M8 2a6 6 0 0 1 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg></span><span class="cw-conn-text"></span>';
  const text=el.querySelector('.cw-conn-text');
  let src=null,watch=null,raf=0;
  const last={};
  /* 真实指示器：button[data-phase] 在 primitives 里只有 ConnectionIndicator 使用 */
  const source=()=>document.querySelector('[data-sidebar-drawer] button:is([data-phase="connecting"],[data-phase="disconnected"])[class*="_indicator"]');
  const sync=()=>{
    raf=0;
    const node=source();
    if(node!==src){
      src=node;
      if(watch){watch.disconnect();watch=null}
      if(src){
        watch=new MutationObserver(schedule);
        watch.observe(src,{attributes:true,attributeFilter:['data-phase','aria-label'],childList:true,subtree:true,characterData:true});
      }
    }
    const phase=src?.getAttribute('data-phase')||'';             // '' 或 'connecting' / 'disconnected'
    const label=src?.textContent?.trim()||'';                    // 含“重新连接中…”三个点，随语言本地化
    const aria=src?.getAttribute('aria-label')||label || '重新连接中…';
    if(last.phase!==phase){last.phase=phase;if(phase)el.setAttribute('data-phase',phase);else el.removeAttribute('data-phase')}
    if(last.label!==label){last.label=label;text.textContent=label}
    if(last.aria!==aria){last.aria=aria;el.setAttribute('aria-label',aria)}
  };
  const schedule=()=>{if(raf)return;raf=requestAnimationFrame(sync)};
  const onClick=e=>{
    e.preventDefault();
    /* 复用底部真实指示器的 onClick → connection.reconnect()；不是自写的重连逻辑 */
    const node=source();
    if(node)node.click();
  };
  el.addEventListener('click',onClick);
  document.body.append(el);
  const bodyWatch=new MutationObserver(list=>{
    if(list.some(m=>m.target===el||el.contains(m.target)))return;  // 忽略自身文本更新
    schedule();
  });
  bodyWatch.observe(document.body,{childList:true,subtree:true});
  sync();
  return ()=>{
    el.removeEventListener('click',onClick);el.remove();
    bodyWatch.disconnect();watch?.disconnect();
    if(raf)cancelAnimationFrame(raf);
  };
}
  function Pins(){
    const d=usePrefs(),[rows,setRows]=R.useState([]);
    const [target,setTarget]=R.useState(null);
    R.useLayoutEffect(()=>{
      if(!d.pin)return;
      let stop;
      function arm(e){
        const trigger=e.target.closest?.('button[data-context-menu-trigger]');
        const row=trigger?.closest('[data-row-key^="workspace:"]');
        if(!row||!row.querySelector('[data-cw-pin]')||!matchMedia('(hover:none),(pointer:coarse)').matches)return;
        stop?.();setTarget(null);
        const known=new Set(document.querySelectorAll('[role=menu]'));
        const id=row.dataset.rowKey;
        const observer=new MutationObserver(check);
        let menu;
        function check(){
          if(menu){if(!menu.isConnected){stop();setTarget(null)}return}
          const next=[...document.querySelectorAll('[role=menu]')].find(n=>!known.has(n)&&n.querySelector('button[role=menuitem]'));
          if(!next||!row.isConnected||!trigger.isConnected||!row.matches('[class*="_menuOpen"]'))return;
          const viewport=next.querySelector(':scope > [role=presentation]:has(button[role=menuitem])')||next;
          menu=next;clearTimeout(timer);setTarget({id,menu,viewport});
        }
        observer.observe(document.body,{childList:true,subtree:true});
        const timer=setTimeout(()=>observer.disconnect(),500);
        stop=()=>{observer.disconnect();clearTimeout(timer)};
      }
      document.addEventListener('click',arm,true);
      return ()=>{document.removeEventListener('click',arm,true);stop?.()};
    },[d.pin]);
    function togglePin(id){const rest=prefs.pins.filter(x=>x!==id);change({pins:rest.length===prefs.pins.length?[id,...rest]:rest})}
    R.useLayoutEffect(()=>{
      if(!d.pin){setRows([]);return}
      const owned=new Set();let timer;
      function scan(){
        const next=[],current=new Set();
        for(const row of document.querySelectorAll('[data-row-key^="workspace:"]')){
          const container=row.closest('[class*="_groupSection"]'),actions=row.querySelector('[class*="_rowActions"]');
          const id=row.dataset.rowKey, list=container?.parentElement;
          if(!container||!actions||!list||!row.querySelector('[class*="_folder"]')||!id||!actions.querySelector('button:not([data-cw-pin])'))continue;
          const rank=d.pins.indexOf(id);current.add(container);current.add(list);owned.add(container);owned.add(list);
          list.setAttribute('data-cw-list','');container.setAttribute('data-cw-group',rank<0?'normal':'pinned');
          container.style.setProperty('--cw-order',rank<0?'0':String(rank-d.pins.length));
          next.push({id,actions,rank,cls:actions.querySelector('button[class*="_iconButton"]:not([data-cw-pin])')?.className});
        }
        for(const el of owned)if(!current.has(el)){clear(el);owned.delete(el)}
        setRows(prev=>prev.length===next.length&&next.every((r,i)=>r.actions===prev[i].actions&&r.rank===prev[i].rank&&r.id===prev[i].id)?prev:next);
      }
      function clear(el){el.removeAttribute('data-cw-list');el.removeAttribute('data-cw-group');el.style.removeProperty('--cw-order')}
      const watch=new MutationObserver(batch=>{if(!timer&&batch.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches('[data-row-key^="workspace:"],[class*="_rowActions"]')||n.querySelector('[data-row-key^="workspace:"]')))))timer=setTimeout(()=>{timer=0;scan()},50)});
      scan();watch.observe(document.body,{childList:true,subtree:true});return ()=>{watch.disconnect();clearTimeout(timer);owned.forEach(clear)};
    },[d.pin,d.pins]);
    const nodes=rows.map(({id,actions,rank,cls},i)=>{const on=rank>=0,label=on?'取消置顶工作区':'置顶工作区';return portal(tip(label,h('button',{className:cls,type:'button','data-cw-pin':'','aria-pressed':on,'aria-label':label,onPointerDown:e=>e.stopPropagation(),onKeyDown:e=>e.stopPropagation(),onClick:e=>{e.preventDefault();e.stopPropagation();togglePin(id)}},icon(on?'IconPinFillRegular':'IconPinOutlineRegular','M4 2h8l-1 2v4l2 2H3l2-2V4zM8 10v5'))),actions,id+':'+i)});
    if(target?.menu.isConnected&&d.pin){
      const on=d.pins.includes(target.id);
      const onSelect=()=>{target.menu.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));setTarget(null);togglePin(target.id)};
      nodes.push(portal(h(P.MenuItemButton,{icon:icon(on?'IconPinFillRegular':'IconPinOutlineRegular','M4 2h8l-1 2v4l2 2H3l2-2V4zM8 10v5'),onSelect},on?'取消置顶工作区':'置顶工作区'),target.viewport,'cw-workspace-menu'));
    }
    return nodes;
  }
  function summarize(tree){
    if(!Array.isArray(tree?.tasks))return null;
    const tasks=tree.tasks.filter(t=>t.status!=='retired'),parents=new Set(tasks.map(t=>t.parent));
    const leaves=tasks.filter(t=>!parents.has(t.id));
    const left=leaves.filter(t=>t.status!=='done');
    return {id:tree.id,title:tree.title,total:leaves.length,done:leaves.length-left.length,blocked:left.filter(t=>t.status==='blocked').length,left};
  }
  function attachHold(card,readState,actions,sendVoice=()=>actions.submit()){
    const mic=()=>card.querySelector('[class*="_activity"] [class*="_triggerAnchor"] button:not([aria-haspopup])');
    const voice=()=>card.querySelector('[data-voice-activity]');
    let gesture=null,toast,toastTimer,handled;
    const emptyFeedback=new Set(['未识别到语音','No speech recognized','音声が認識されませんでした','No se reconoce ningún discurso','Aucun discours reconnu','Keine Sprache erkannt','Речь не распознается','Nenhuma fala reconhecida']);
    function dismissEmpty(v){
      const status=v.querySelector('[role=status]'),message=status?.textContent.trim();
      if(!emptyFeedback.has(message)||handled===v||status.title!==message||v.querySelectorAll('button').length!==2)return false;
      const dismiss=v.querySelector('button');if(!dismiss||dismiss.disabled)return false;
      handled=v;reset();dismiss.click();
      clearTimeout(toastTimer);toast?.remove();toast=document.createElement('div');toast.className='cw-queue-note cw-voice-toast';toast.setAttribute('role','status');toast.textContent=message;document.body.append(toast);
      toastTimer=setTimeout(()=>toast?.remove(),1800);return true;
    }
    const clean=s=>s?.phase==='plain'&&!s.attachmentIds.length&&!s.occurrences.length;
    function reset(cancel=false){
      const g=gesture;if(!g)return;gesture=null;
      card.removeAttribute('data-cw-pressing');
      clearTimeout(g.arm);clearTimeout(g.limit);clearInterval(g.tick);g.hud?.remove();
      if(cancel&&g.started)voice()?.querySelector('button')?.click();
    }
    const abort=()=>reset(true);
    function refresh(){
      const g=gesture,s=readState(),v=voice(),phase=v?.dataset.voiceActivity;
      card.toggleAttribute('data-cw-hold',!!mic()&&!mic().disabled&&!!s&&clean(s)&&!s.draft);
      if(phase!=='feedback')handled=null;
      else if(card.isConnected&&!document.hidden&&card.getClientRects().length&&dismissEmpty(v))return;
      if(!g?.started)return;
      if(!clean(s)||!card.isConnected||document.hidden||!card.getClientRects().length)return abort();
      if(phase==='feedback')return reset();
      if(phase==='recording'&&!g.recorded)g.recorded=performance.now();
      if(phase==='transcribing'){
        if(!g.released)return abort();
        g.transcribing=true;
      }
      if(!g.released&&(s.draft||s.draftRev!==g.rev))return abort();
      if(g.transcribing&&!v&&g.released){
        // React may unmount the voice row before the editor's new snapshot is published.
        g.idleAt??=performance.now();
        if(g.confirm||g.mode!=='send'||s.draftRev>g.rev+1||performance.now()-g.idleAt>1500)return reset();
        if(s.draftRev!==g.rev+1||!s.draft.trim()||!mic()||mic().disabled||actions.captureInsertion().draftRev!==s.draftRev)return;
        reset();if(!/^\s*\//.test(s.draft))sendVoice(s);return;
      }
      const seconds=g.recorded?Math.floor((performance.now()-g.recorded)/1000):0;
      const label=g.released?(g.confirm||g.mode==='edit'?'转写后保留在输入框':'正在转写…'):g.mode==='cancel'?'松开取消发送':g.confirm||g.mode==='edit'?'松开编辑文字':'松开发送';
      if(g.tip.textContent!==label)g.tip.textContent=label;
      const text=g.released?'正在转写…':g.recorded?`正在听　${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`:'正在开启麦克风…';
      if(g.clock.textContent!==text)g.clock.textContent=text;
      g.hud.dataset.mode=g.mode;
      const bars=v?.querySelectorAll('svg[role=img] line');
      if(bars?.length)g.bars.forEach((bar,i)=>{const src=bars[Math.max(0,bars.length-32+i)];bar.style.height=num(Math.abs(Number(src.getAttribute('y2'))-Number(src.getAttribute('y1')))*1.45,5,36)+'px'});
    }
    function down(e){
      if(gesture){if(e.touches.length!==1)abort();return}
      if(e.touches.length!==1||!matchMedia('(max-width:767px) and (pointer:coarse)').matches||!e.target.closest?.('[data-input-scroll],[data-composer-input]'))return;
      const s=readState(),btn=mic();if(!btn||btn.disabled||voice()||!clean(s)||s.draft||document.getSelection()?.toString())return;
      const input=card.querySelector('[data-composer-input]');
      if(!input||input.contains(document.activeElement)||!e.cancelable||e.target.closest('button,a,[role=button]'))return;
      // Keep the editable surface out of the iOS long-press recognizer. A short
      // tap focuses it synchronously on touchend, within the user activation.
      e.preventDefault();card.setAttribute('data-cw-pressing','');
      const p=e.touches[0],g=gesture={input,id:p.identifier,x:p.clientX,y:p.clientY,rev:s.draftRev,mode:'send',confirm:prefs.voiceRelease==='confirm',width:window.innerWidth};
      g.arm=setTimeout(()=>{
        if(g!==gesture)return;
        const now=readState();
        if(!clean(now)||now.draft||voice()||!card.isConnected||!input.isConnected||input.contains(document.activeElement)||mic()!==btn||btn.disabled||now.draftRev!==g.rev||document.hidden)return abort();
        g.started=true;g.hud=document.createElement('div');g.hud.className='cw-voice-hud';
        g.hud.innerHTML='<div class="cw-voice-clock"></div><div class="cw-voice-tip" role="status"></div><div class="cw-voice-options"><span>取消</span><span>编辑</span></div><div class="cw-voice-wave" aria-hidden="true">'+'<i></i>'.repeat(32)+'</div>';
        g.clock=g.hud.firstElementChild;g.tip=g.clock.nextElementSibling;g.bars=g.hud.querySelectorAll('i');document.body.append(g.hud);
        g.tick=setInterval(refresh,80);g.limit=setTimeout(abort,120000);btn.click();refresh();
      },550);
    }
    function choose(g,p){
      if(!p)return 'cancel';
      const rise=g.y-p.clientY;
      if(rise<(g.mode==='send'?55:35))return 'send';
      // Straight up always cancels, including when the press starts near the right edge.
      return p.clientX>g.width*.55 && p.clientX-g.x>Math.min(22,(g.width-g.x)*.45)?'edit':'cancel';
    }
    function move(e){
      const g=gesture;if(!g||g.released)return;
      if(e.touches.length!==1)return abort();
      const p=e.touches[0];if(p.identifier!==g.id)return abort();
      if(!g.started){if(Math.hypot(g.x-p.clientX,g.y-p.clientY)>10)abort();return}
      if(e.cancelable)e.preventDefault();const mode=choose(g,p);if(mode!==g.mode){g.mode=mode;refresh()}
    }
    function up(e){
      const g=gesture;if(!g||g.released)return;
      const p=e.changedTouches?.[0];if(!p||p.identifier!==g.id||e.touches?.length)return abort();
      if(!g.started){
        reset();if(Math.hypot(g.x-p.clientX,g.y-p.clientY)<=10&&g.input.isConnected&&!document.hidden)g.input.focus({preventScroll:true});
        return;
      }
      if(e.cancelable)e.preventDefault();
      const v=voice(),stop=v?.querySelectorAll('button')[1];
      g.mode=choose(g,e.changedTouches?.[0]);
      if(g.mode==='cancel'||!g.recorded||performance.now()-g.recorded<300||v?.dataset.voiceActivity!=='recording'||!stop)return abort();
      g.released=true;stop.click();if(gesture===g)refresh();
    }
    function menu(e){if(gesture&&!gesture.released&&e.target.closest?.('[data-input-scroll],[data-composer-input]'))e.preventDefault()}
    const events=[[card,'touchstart',down],[document,'touchmove',move],[document,'touchend',up],[document,'touchcancel',abort],[card,'contextmenu',menu],[card,'selectstart',menu],[card,'beforeinput',abort],[window,'blur',abort],[document,'visibilitychange',abort]];
    for(const [el,name,fn] of events)el.addEventListener(name,fn,{capture:true,passive:false});
    const observer=new MutationObserver(refresh);observer.observe(card,{childList:true,subtree:true,attributes:true,attributeFilter:['data-voice-activity','aria-haspopup','disabled']});refresh();
    return ()=>{observer.disconnect();abort();clearTimeout(toastTimer);toast?.remove();card.removeAttribute('data-cw-hold');for(const [el,name,fn] of events)el.removeEventListener(name,fn,true)};
  }
  let queueSessions;
  function mountQueueReturn(host,sessionId,actions,read){
    let alive=true,busy=false;
    const replacements=new Map();
    const rowSelector='[data-queue-dock] li:not([data-submission-echo])';
    const empty=s=>s?.phase==='plain'&&!s.draft&&!s.attachmentIds.length&&!s.occurrences.length;
    const hint=text=>{const node=document.createElement('div');node.setAttribute('role','status');node.className='cw-queue-note';node.textContent=text;document.body.append(node);setTimeout(()=>node.remove(),4500)};
    async function restore(row){
      if(busy||!alive)return;
      if(!empty(read())||host.querySelector('[data-voice-activity]'))return hint('输入框已有内容或正在使用，请先处理草稿');
      const session=queueSessions?.binding(sessionId)?.session,scope=queueSessions?.scope(sessionId),conv=scope?.get('conversation');
      if(!session||!conv)return hint('当前会话未就绪，已保留队列');
      const rows=()=>[...host.querySelectorAll(rowSelector)];
      const queue=()=>session.projections.faceOf('inbox').getSnapshot()?.['next-turn']||[];
      const index=rows().indexOf(row),item=queue()[index];
      const same=()=>alive&&row.isConnected&&row.getClientRects().length&&queueSessions.binding(sessionId)?.session===session&&rows().length===queue().length&&rows()[index]===row&&queue()[index]?.id===item?.id&&JSON.stringify(queue()[index]?.content)===signature;
      const signature=JSON.stringify(item?.content);
      if(!item||!same()||item.content.some(b=>!['text','image'].includes(b.type)))return hint('暂不能安全移回，请保留原队列');
      const text=item.content.filter(b=>b.type==='text').map(b=>b.text).join('');
      const images=item.content.filter(b=>b.type==='image').map(b=>b.attachment);
      if(!images.length&&!text.trim())return;
      const rev=read().draftRev;
      let drafts=[],adopted=false,removing=false;
      busy=true;row.setAttribute('aria-busy','true');
      try{
        const files=await Promise.all(images.map(async ref=>{
          const r=await session.readAttachment(ref);
          if(!r.ok||r.value.attachment.attachmentId!==ref.attachmentId||r.value.data.byteLength!==ref.bytes)throw Error();
          return new File([r.value.data],ref.name||'image.'+ref.mediaType.split('/')[1],{type:ref.mediaType});
        }));
        const valid=()=>same()&&empty(read())&&read().draftRev===rev&&!host.querySelector('[data-voice-activity]');
        if(!valid())throw Error();
        if(files.length){
          if(!conv.createDrafts||!conv.releaseDraftAttachments||!conv.fileUploads?.getSnapshot)throw Error();
          drafts=conv.createDrafts(sessionId,files,true);
          const end=performance.now()+20000;
          while(true){
            const uploads=conv.fileUploads.getSnapshot(),states=drafts.map(a=>uploads[a.id]?.status);
            if(!valid()||states.includes('error')||performance.now()>end)throw Error();
            if(states.every(s=>s==='ready'))break;
            await new Promise(resolve=>setTimeout(resolve,70));
          }
          if(drafts.length!==images.length||!actions.addAttachments(drafts.map(a=>a.id)))throw Error();
          adopted=true;
        }
        if(text)actions.setDraft(text);
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const s=read();
        if(!same()||s.phase!=='plain'||s.draft!==text||s.attachmentIds.length!==images.length||drafts.some((a,i)=>s.attachmentIds[i]!==a.id))throw Error();
        actions.persistDraft();removing=true;
        const result=await session.updateQueue(item.id,{kind:'remove'});
        if(!result.ok||!result.value.accepted)throw Error();
        if(alive&&images.length)hint('图片已移回输入框，发送前请勿刷新页面');
        if(alive)host.querySelector('[data-composer-input]')?.focus({preventScroll:true});
      }catch{
        if(alive)hint(removing?'草稿已恢复，未确认出队，请先核对，避免重复发送':'未移出队列，请核对草稿、图片和排队状态');
      }finally{
        busy=false;row.removeAttribute('aria-busy');if(!adopted&&drafts.length)conv.releaseDraftAttachments(drafts);
      }
    }
    function scan(){
      for(const [el,copy] of replacements)if(!host.contains(el)||!el.closest('li')?.querySelector('[class*="_preview"]')){el.removeAttribute('data-cw-edit-original');copy.remove();replacements.delete(el)}
      for(const row of host.querySelectorAll(rowSelector)){
        if(!row.querySelector('[class*="_preview"]'))continue;
        const group=row.querySelector('[class*="_actions"]'),btn=group?.querySelector('button:not([data-cw-restore])');
        if(!btn||replacements.has(btn)||group.querySelectorAll('button').length<2||row.querySelector('[class*="_file"]'))continue;
        const copy=btn.cloneNode(true);copy.removeAttribute('disabled');copy.removeAttribute('id');copy.removeAttribute('title');copy.setAttribute('aria-label','移回输入框编辑');copy.setAttribute('data-cw-restore','');
        copy.onclick=e=>{e.preventDefault();e.stopPropagation();if(group.querySelector('button:not([data-cw-restore]):not([data-cw-edit-original]):enabled'))void restore(row)};
        btn.setAttribute('data-cw-edit-original','');replacements.set(btn,copy);group.insertBefore(copy,btn);
      }
    }
    const observer=new MutationObserver(scan);observer.observe(host,{childList:true,subtree:true});scan();
    return ()=>{alive=false;observer.disconnect();for(const [el,copy] of replacements){el.removeAttribute('data-cw-edit-original');copy.remove()}};
  }
  function Dock({sessionId,useProjection=()=>null,useInput=()=>null,useSession=()=>false,useAccess=()=>false,inputActions}){
    const gate=R.useRef({});gate.current={running:useSession(s=>s.running),allowed:useAccess('session/prompt')};
    const projection=useProjection('timeline');
    const tree=R.useMemo(()=>summarize(projection?.trees?.find(t=>t.id===projection.activeTreeId)),[projection]);
    const d=usePrefs(),mark=R.useRef(null),[view,setView]=R.useState({}),[expanded,expand]=R.useState(false),[grace,setGrace]=R.useState(null);
    const previous=R.useRef(null);
    const [seat,setSeat]=R.useState(null);
    const currentInput=R.useRef(null);currentInput.current=useInput(s=>s);
    R.useLayoutEffect(()=>{
      const host=mark.current?.closest('[data-composer-seat]');
      if(host&&inputActions?.setDraft&&matchMedia('(max-width:767px) and (pointer:coarse)').matches)return mountQueueReturn(host,sessionId,inputActions,()=>currentInput.current);
    },[sessionId,inputActions,seat]);
    R.useLayoutEffect(()=>{
      const card=mark.current?.closest('[data-composer-seat]')?.querySelector('[data-composer-card]');
      if(card&&inputActions?.submit&&inputActions.captureInsertion&&matchMedia('(max-width:767px) and (pointer:coarse)').matches)return attachHold(card,()=>currentInput.current,inputActions,s=>{
        if(!gate.current.allowed||inputActions.captureInsertion().draftRev!==s.draftRev)return;
        if(!gate.current.running)return inputActions.submit();
        const scope=queueSessions?.scope(sessionId),input=scope?.get('conversation')?.input?.for(scope);
        const live=input?.state?.getSnapshot();
        if(live?.draftRev===s.draftRev&&live.draft===s.draft&&live.phase==='plain'&&!live.attachmentIds.length&&!live.occurrences.length)input.submit('steer','click');
      });
    },[sessionId,inputActions,seat]);
    R.useLayoutEffect(()=>{
      const host=mark.current?.closest('[data-composer-seat]');if(!host)return;
      const card=host.querySelector('[data-composer-card]');if(!card)return;
      const strip=document.createElement('div');strip.className='cw-strip';card.parentNode.prepend(strip);setSeat(strip);
      const measure=()=>{strip.style.width=Math.max(1,card.offsetWidth-28)+'px'};
      const resize=new ResizeObserver(measure);resize.observe(card);measure();
      const sync=()=>{
        const g=host.querySelector('[data-goal-bar]'),t=host.querySelector('.timeline-dock-bar');
        const next={g,t,objective:g?.querySelector('[class*="_objective"]')?.textContent,label:g?.querySelector('[class*="_label"]')?.textContent||'目标',editing:!!g?.querySelector('textarea,input,[role=alert]'),draft:!!t?.querySelector('.timeline-dock-remove'),status:t?.dataset.status,percent:t?.querySelector('.timeline-dock-percent')?.textContent,title:t?.querySelector('.timeline-dock-title')?.textContent};
        setView(prev=>Object.keys(next).every(k=>prev[k]===next[k])?prev:next);
      };
      const obs=new MutationObserver(sync);obs.observe(host,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-status','aria-valuenow']});sync();return ()=>{obs.disconnect();resize.disconnect();strip.remove()};
    },[]);
    const identity=tree?.id&&tree.title===view.title?JSON.stringify([sessionId,tree.id]):null;
    R.useLayoutEffect(()=>{
      const last=previous.current;
      previous.current={identity,status:view.status};
      if(last?.identity!==identity)expand(false);
      const justFinished=identity&&last?.identity===identity&&['active','pending','paused','blocked'].includes(last.status)&&view.status==='done';
      if(!justFinished||d.timeline!=='auto'||!d.delay){setGrace(null);return}
      setGrace(identity);
      const timer=setTimeout(()=>setGrace(null),d.delay*1000);
      return ()=>clearTimeout(timer);
    },[identity,view.status,d.timeline,d.delay]);
    const showG=view.g&&!['native','hide'].includes(d.goal),showT=view.t&&!['native','hide'].includes(d.timeline)&&!(d.timeline==='auto'&&view.status==='done'&&(!identity||grace!==identity))&&!view.draft;
    const labels={active:'进行中',pending:'待开始',blocked:'受阻',paused:'暂停'};
    const statusCounts=tree?Object.entries(labels).map(([key,label])=>[key,label,tree.left.filter(x=>x.status===key).length]).filter(x=>x[2]):[];
    R.useLayoutEffect(()=>{
      const g=view.g,t=view.t?.closest('.timeline-dock');if(!seat)return;
      if(g&&!view.editing&&d.goal!=='native'&&(!expanded||!showG))g.setAttribute('data-cw-fold','');
      if(t&&!view.draft&&d.timeline!=='native'&&(!expanded||!showT))t.setAttribute('data-cw-fold','');
      return ()=>{g?.removeAttribute('data-cw-fold');t?.removeAttribute('data-cw-fold')};
    },[view,expanded,d,seat,showG,showT]);
    const collapseTarget=showT?view.t:showG&&!view.editing?view.g?.firstElementChild:null;
    const collapse=expanded&&collapseTarget?portal(tip('收起任务卡',h('button',{type:'button',className:'cw-collapse','aria-label':'收起任务卡',onClick:e=>{e.stopPropagation();expand(false)}},icon('IconChevronDownOutlineRegular','M3 6l5 5 5-5'))),collapseTarget):null;
    const heading=(view.label||'目标').replace(/进行中的目标/,'进行中').replace(/已暂停的目标/,'已暂停').replace(/受阻的目标/,'受阻');
    const count=tree?.total&&tree.title===view.title?`${tree.done}/${tree.total}`:'';
    const bar=h('button',{type:'button',className:'cw-tab','aria-expanded':false,'aria-label':'展开任务卡','data-both':!!(showG&&showT),onClick:()=>expand(true)},
      showG&&h('span',{className:'cw-part cw-goal'},
        icon('IconGoalOutlineRegular','M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1M8 5a3 3 0 1 1 0 6A3 3 0 0 1 8 5'),
        d.goal!=='icon'&&h(R.Fragment,null,h('b',null,'目标'),h('span',{className:'cw-phase'},heading),h('span',{className:'cw-title'},view.objective))),
      showT&&h('span',{className:'cw-part cw-tasks'},
        icon('IconListOutlineRegular','M2 3h2m2 0h8M2 8h2m2 0h8M2 13h2m2 0h8'),
        d.timeline!=='icon'&&h(R.Fragment,null,h('b',null,'任务'),count&&h('span',{className:'cw-count'},count),h('span',{className:'cw-title'},view.title),
        statusCounts.map(([key,label,n])=>h('span',{key,className:'cw-state','data-state':key},label+' '+n)),
        h('span',{className:'cw-line'},h('span',{style:{width:num(parseFloat(view.percent)||0,0,100)+'%'}})),
        h('span',{className:'cw-percent'},view.percent?.replace(/\.00%$/,'%')))),
      h('span',{className:'cw-expand-icon','aria-hidden':true},icon('IconChevronUpOutlineRegular','M3 10l5-5 5 5')));
    return h(R.Fragment,null,h('span',{hidden:true,ref:mark}),seat&&!expanded&&(showG||showT)?portal(bar,seat):null,collapse);
  }
  // Re-check a suspended tab without resetting the model catalog. A healthy
  // follow stream, history reader or active editor must never be interrupted.
  function installResume(scope){
    const sessions=scope.sessions,history=new WeakMap();
    let pending=false,disposed=false,timer=0,last=-Infinity,epoch=0;
    const current=()=>document.querySelector('[data-conversation-variant="main"][data-conversation-session]')||document.querySelector('[data-conversation-session]');
    const tail=node=>{
      const scroller=node?.closest('[data-conversation-scroll]')||node?.querySelector('[data-conversation-scroll]')||document.querySelector('[data-conversation-scroll]');
      return scroller&&scroller.scrollHeight-scroller.clientHeight-scroller.scrollTop<48&&!document.querySelector('[data-dsh-easyrewrite="user-editing"]');
    };
    const seq=b=>{const entries=b.eventSource?.getSnapshot()?.entries;
      return entries?.findLast?.(x=>x.type==='event')?.event?.seq};
    async function resume(event){
      if(disposed||document.hidden||navigator.onLine===false||pending||event.type==='pageshow'&&!event.persisted||performance.now()-last<1800)return;
      last=performance.now();pending=true;
      const n=++epoch,node=current(),id=node?.dataset.conversationSession;
      const valid=()=>!disposed&&!document.hidden&&n===epoch&&current()===node&&node?.dataset.conversationSession===id;
      try{
        const list=sessions.list?.getSnapshot();
        if(list?.phase==='ready')await sessions.refresh?.();
        if(!id||!valid()||!tail(node))return;
        const b=sessions.binding?.(id),snap=b?.session?.getSnapshot?.();
        if(snap?.openState!=='open'||snap.subagent)return;
        const local=seq(b),remote=scope.get('remote'),old=history.get(b);
        if(!Number.isSafeInteger(local)||!remote?.session?.events||old&&(old.seq>=local||performance.now()-old.at<15000))return;
        const rev=b.eventSource.getSnapshot().revision;
        const res=await remote.session.events({address:{kind:'session',sessionId:id},maxMessages:1});
        if(!valid()||!res?.ok||!Number.isSafeInteger(res.value?.cursor)||res.value.cursor<=local)return;
        clearTimeout(timer);
        timer=setTimeout(()=>{
          if(!valid()||!tail(node)||sessions.binding(id)!==b||seq(b)!==local||b.eventSource.getSnapshot().revision!==rev||b.session.getSnapshot().openState!=='open')return;
          history.set(b,{seq:local,at:performance.now()});
          void Promise.resolve().then(()=>valid()&&sessions.manager?.get?.(id)?.resync?.()).catch(()=>{});
        },1500);
      }catch{/* Native follow remains in charge when a probe fails. */}finally{pending=false}
    }
    function change(e){if(document.hidden){epoch++;clearTimeout(timer)}else void resume(e)}
    document.addEventListener('visibilitychange',change);window.addEventListener('pageshow',change);window.addEventListener('online',change);
    return ()=>{disposed=true;clearTimeout(timer);document.removeEventListener('visibilitychange',change);window.removeEventListener('pageshow',change);window.removeEventListener('online',change)};
  }
  // Session navigation is a reading action. A drawer may restore its previous
  // focus before React commits the new session; the terminal can focus later.
  function installSwitchFocus(current){
    const mobile=()=>document.documentElement.dataset.rdshDeviceMode==='mobile'||
      matchMedia('(pointer:coarse) and (max-width:767px)').matches||
      /iPhone|iPod|iPad|Android/i.test(navigator.userAgent);
    const editor='[data-conversation-variant="main"] [data-composer-input]',
      terminal='textarea.xterm-helper-textarea', fields=editor+','+terminal;
    let previous=current.getSnapshot().key,until=0,composing=null;
    function dismiss(el){
      if(el!==composing&&el===document.activeElement&&el?.matches?.(fields))el.blur();
    }
    function arm(){
      if(!mobile())return;
      until=performance.now()+1200;
      dismiss(document.activeElement);
    }
    function switched(){
      const next=current.getSnapshot().key;
      if(!next||next===previous)return;
      const changing=!!previous;previous=next;
      if(changing)arm();
    }
    function intent(e){
      if(e.type==='compositionend'){if(e.target===composing)composing=null;return}
      if(e.type==='compositionstart'){composing=e.target;until=0;return}
      if(e.type==='keydown'){until=0;return}
      const el=e.target;
      if(el.closest?.('[data-composer-card],[data-cw-restore],.xterm,[data-composer-input]')){until=0;return}
      if(e.type!=='click'||!previous)return;
      const row=el.closest?.('[data-row-key^="session:"]');
      if(row&&row.dataset.rowKey!=='session:'+previous&&!el.closest('button,[role="menuitem"],input,[data-session-menu]'))arm();
      else if(el.closest?.('nav[class*="_crumbs"] button[class*="_crumb"]'))arm();
    }
    function focus(e){if(performance.now()<until&&mobile())dismiss(e.target)}
    const events=['pointerdown','touchstart','mousedown','click','keydown','compositionstart','compositionend'];
    const off=current.subscribe(switched);
    for(const type of events)window.addEventListener(type,intent,true);
    window.addEventListener('focus',focus,true);
    return ()=>{off();for(const type of events)window.removeEventListener(type,intent,true);window.removeEventListener('focus',focus,true);composing=null;until=0};
  }
  // rc.4 registers one shared settings shell for the sidebar and keyboard.
  // Use its open action, not the translated account-menu item or a toggle.
  function installMobileSettings(ctx){
    const row=el=>el?.closest?.('nav button[data-rdsh-settings-row],nav button.rdsh-mux-settings-row');
    const mobile=()=>document.documentElement.dataset.rdshDeviceMode==='mobile';
    let tap=null,timer=0;
    function open(button){
      if(!button?.isConnected||button.disabled||button.closest('[inert]')||!mobile())return false;
      try{
        const shell=ctx.slots.entries('sidebar.settings').find(entry=>entry.children?.['settings.launcher']);
        const store=shell?.store?.create?.();
        if(typeof store?.actions?.open!=='function')return false;
        if(!document.querySelector('[data-shortcut-modal="settings"]'))store.actions.open();
        return true;
      }catch{return false} // Leave the original handler available for other shells.
    }
    function cancel(){tap=null;clearTimeout(timer);timer=0}
    function click(e){
      const button=row(e.target);if(!button)return;
      cancel();
      if(!e.defaultPrevented&&open(button)){e.preventDefault();e.stopImmediatePropagation()}
    }
    // Overscroll guards can cancel the synthesized click even on a tiny move.
    function start(e){
      cancel();const button=row(e.target);
      if(!button||!mobile()||e.touches.length!==1)return;
      const p=e.touches[0];tap={button,id:p.identifier,x:p.clientX,y:p.clientY,time:performance.now()};
    }
    function moved(p){return !p||p.identifier!==tap.id||Math.hypot(p.clientX-tap.x,p.clientY-tap.y)>8}
    function move(e){if(tap&&(e.touches.length!==1||moved(e.touches[0])))cancel()}
    function end(e){
      if(!tap)return;
      const p=e.changedTouches[0],{button,time}=tap;
      const ok=!e.touches.length&&!moved(p)&&performance.now()-time<500;
      cancel();if(!ok||row(document.elementFromPoint(p.clientX,p.clientY))!==button)return;
      timer=setTimeout(()=>{timer=0;if(!document.hidden&&row(document.elementFromPoint(p.clientX,p.clientY))===button)open(button)},180);
    }
    const events={click,touchstart:start,touchmove:move,touchend:end,touchcancel:cancel};
    for(const [type,fn] of Object.entries(events))window.addEventListener(type,fn,{capture:true,passive:type!=='click'});
    return ()=>{cancel();for(const [type,fn] of Object.entries(events))window.removeEventListener(type,fn,true)};
  }
  function installInteractionGuards(){
    const edit='[data-dsh-easyrewrite="user-editing"]',root=document.documentElement,vv=window.visualViewport;
    let field,frame=0,hold=0,stopBtn,timer;
    const labels=new Set(['停止生成','Stop generating','生成を停止','Detener generación','Arrêter la génération','Generierung stoppen','Остановить генерацию','Parar geração']);
    function clear(){clearTimeout(timer);stopBtn?.removeAttribute('data-cw-stop-feedback');stopBtn=null;stopObserver.disconnect()}
    const stopObserver=new MutationObserver(()=>{if(!stopBtn?.isConnected||!labels.has(stopBtn.ariaLabel||stopBtn.getAttribute('aria-label')))clear()});
    function clicked(e){
      const b=e.target.closest?.('[data-composer-card] button');
      if(!b||b.disabled||!labels.has(b.getAttribute('aria-label'))||b.matches('[aria-busy=true],[data-sending]'))return;
      clear();stopBtn=b;b.setAttribute('data-cw-stop-feedback','pending');
      stopObserver.observe(b,{attributes:true,attributeFilter:['aria-label']});
      if(b.parentNode)stopObserver.observe(b.parentNode,{childList:true});timer=setTimeout(clear,4000);
    }
    function release(){
      observer.disconnect();cancelAnimationFrame(frame);frame=0;field=null;
      root.removeAttribute('data-cw-edit');root.style.removeProperty('--cw-edit-height');root.style.removeProperty('--cw-edit-room');
    }
    const observer=new MutationObserver(()=>{if(field&&!field.isConnected)release();else schedule()});
    function schedule(){
      if(!field||frame)return;
      frame=requestAnimationFrame(()=>{
        frame=0;const box=field?.closest(edit),sc=box?.closest('[data-conversation-scroll],[class*="scrollBody"]');
        if(!box||!sc||!field.isConnected)return release();
        if(document.activeElement!==field||vv?.scale>1.01||performance.now()<hold)return;
        const rect=sc.getBoundingClientRect(),top=Math.max(rect.top,vv?.offsetTop||0)+8;
        const end=Math.min(rect.bottom,(vv?.offsetTop||0)+(vv?.height||innerHeight))-8;
        if(end-top<80)return;
        const room=Math.max(64,Math.round(end-top-100))+'px';
        if(root.style.getPropertyValue('--cw-edit-room')!==room)root.style.setProperty('--cw-edit-room',room);
        let r=box.getBoundingClientRect();if(r.height>end-top)r=field.getBoundingClientRect();
        const delta=r.top<top?r.top-top:Math.max(0,r.bottom-end);
        if(Math.abs(delta)>1)sc.scrollTop+=delta;
      });
    }
    function focus(e){
      if(!e.target.matches?.(edit+' textarea')||root.dataset.rdshDeviceMode!=='mobile')return;
      release();field=e.target;hold=0;root.style.setProperty('--cw-edit-height',window.innerHeight+'px');root.setAttribute('data-cw-edit','');
      observer.observe(document.body,{subtree:true,childList:true});observer.observe(root,{attributes:true,attributeFilter:['data-rdsh-keyboard','style']});schedule();
    }
    const protect=()=>{if(field)hold=performance.now()+520};
    const listeners=[[document,'click',clicked],[document,'focusin',focus],[document,'input',schedule],[document,'touchmove',protect],[document,'wheel',protect],[vv,'resize',schedule],[vv,'scroll',schedule]];
    for(const [node,type,fn] of listeners)node?.addEventListener(type,fn,{passive:true,capture:true});
    return ()=>{for(const [node,type,fn] of listeners)node?.removeEventListener(type,fn,true);clear();release()};
  }
  const jump='[class*="_toBottomSlot"]';
  const BRANCH_TIMEOUT=15000;
  const BRANCH_LABELS=new Set(['在新对话中分支','Branch into a new conversation','新しい会話に分岐','Pasar a una nueva conversación','Lancez-vous dans une nouvelle conversation','Verzweigen Sie in ein neues Gespräch','Перейти к новому разговору','Ramifique para uma nova conversa']);
  let branchSeq=0;
  /* ===== 模型菜单厂商组头：仅 [data-model-menu] 内显示增强；不改真实 ID、节点身份、点击与搜索，不扫描全页、不触碰路由/选择 ===== */
  function cwbVendorOf(id){const t=(id||'').trim();if(!t)return '';const V=[[/^(claude|opus|sonnet|haiku)/i,'Anthropic'],[/^(gpt|o[1345]\b|codex|chatgpt|astra)/i,'OpenAI'],[/^(gemini|helium)/i,'Google'],[/^(glm|zai\b|zhipu|cogview|cogvideo)/i,'智谱 AI'],[/^(kimi|moonshot)/i,'Moonshot AI'],[/^(minimax|abab)/i,'MiniMax'],[/^(qwen|qwq|qvq)/i,'Qwen · 阿里云'],[/^grok/i,'xAI'],[/^(doubao|seed-)/i,'字节 · 豆包'],[/^hunyuan/i,'腾讯 · 混元'],[/^(ernie|wenxin)/i,'百度 · 文心'],[/^deepseek/i,'DeepSeek']];for(const [re,name] of V)if(re.test(t))return name;return ''}
  // Keep each provider id intact for selection and billing. Sort the view model,
  // not DOM nodes, so search/arrow keys retain the same order as the menu.
  function cwbDirectory(source){
    let prior,view,lastGroups,groups;
    const routes=new Map(),aliases=new Map();
    const project=selection=>{
      if(!selection)return selection;
      const provider=aliases.get(JSON.stringify([selection.provider,selection.model]));
      return provider?{...selection,provider}:selection;
    };
    return {routes,subscribe:fn=>source.subscribe(fn),getSnapshot(){
      const s=source.getSnapshot();if(!Array.isArray(s?.groups))return s;
      if(prior===s)return view;
      if(lastGroups!==s.groups){
        const byBrand=new Map();aliases.clear();routes.clear();
        for(const group of s.groups){
          const parts=new Map();
          for(const m of group.models||[]){
            const brand=group.id==='deepseek-account'?'':cwbVendorOf(m.id)||cwbVendorOf(m.name)||cwbVendorOf(group.id);
            if(!parts.has(brand))parts.set(brand,[]);
            parts.get(brand).push(m);
          }
          for(const [brand,models] of parts){
            const k=brand||group.id;
            if(!byBrand.has(k))byBrand.set(k,[]);
            const id=parts.size===1?group.id:'cw-view:'+JSON.stringify([group.id,brand]);
            if(id!==group.id){
              routes.set(id,group.id);
              for(const model of models)aliases.set(JSON.stringify([group.id,model.id]),id);
            }
            byBrand.get(k).push({...group,id,models,name:brand||group.name});
          }
        }
        groups=[...byBrand.values()].flat();lastGroups=s.groups;
      }
      prior=s;view={...s,groups,current:project(s.current),pending:project(s.pending)};return view;
    }};
  }
  function cwbBrandSlot(ctx){
    const key='conversation.input.model';let current,undo;
    function sync(){
      const entry=ctx.slots.entries(key).find(e=>e.locale==='model');
      if(entry===current)return;
      undo?.();current=entry;
      if(!entry||!Object.getOwnPropertyDescriptor(entry,'component')?.writable)return;
      const Original=entry.component;
      function Branded(props){
        const directory=R.useMemo(()=>props.directory?cwbDirectory(props.directory):props.directory,[props.directory]);
        const {groupByVendor}=usePrefs();
        if(!groupByVendor||!directory)return h(Original,props);
        const select=selection=>{
          const route=directory.routes.get(selection.provider);
          if(!route)return selection.provider.startsWith('cw-view:')?Promise.resolve():props.select(selection);
          return props.select({...selection,provider:route});
        };
        const renderSlot=(name,owner,...rest)=>{
          const id=directory.routes.get(owner?.provider?.id);
          return props.renderSlot(name,id?{...owner,provider:{...owner.provider,id}}:owner,...rest);
        };
        return h(Original,{...props,directory,select,renderSlot});
      }
      entry.component=Branded;
      undo=()=>{if(entry.component===Branded)entry.component=Original};
    }
    const off=ctx.slots.subscribe(key,sync);sync();return ()=>{off();undo?.()};
  }
  function cwbBrandsPaint(){
    for(const row of document.querySelectorAll('[data-provider-id^="cw-view:"][data-model-id]')){
      try{const [id]=JSON.parse(row.dataset.providerId.slice(8));if(typeof id==='string')row.dataset.providerId=id}catch{}
    }
    const box=document.querySelector('[data-model-menu] [role="menu"][id$="-models"]');
    if(!box)return;
    let prev='';
    for(const section of box.querySelectorAll(':scope > [data-menu-group]')){
      const head=section.querySelector(':scope > [data-menu-group-heading]');
      if(!head)continue;
      const rows=Array.from(section.querySelectorAll('[role="menuitemradio"] [data-model-id][data-provider-id]'));
      const brands=rows.map(el=>el.dataset.providerId==='deepseek-account'?'':cwbVendorOf(el.dataset.modelId)||cwbVendorOf(el.textContent)||cwbVendorOf(el.dataset.providerId));
      const vendor=brands[0]||'';
      const original=head.dataset.cwbBrandOrig??head.textContent;
      const used=new Set();
      for(let i=1;i<rows.length;i++){
        if(brands[i]===brands[i-1])continue;
        const button=rows[i].closest('[role="menuitemradio"]');
        let sub=button.previousElementSibling;
        if(!sub?.hasAttribute('data-cwb-subhead')){
          sub=document.createElement('div');sub.dataset.cwbSubhead='';sub.className=head.className;
          sub.setAttribute('role','presentation');button.before(sub);
        }
        const label=brands[i]||original;
        if(sub.textContent!==label)sub.textContent=label;
        used.add(sub);
      }
      for(const old of section.querySelectorAll('[data-cwb-subhead]'))if(!used.has(old))old.remove();
      if(head.dataset.cwbBrandOrig===undefined && vendor){
        head.dataset.cwbBrandOrig=head.textContent;head.dataset.cwbBrandShown=head.style.display;
      }
      if(head.dataset.cwbBrandOrig!==undefined){
        const name=vendor||head.dataset.cwbBrandOrig;
        if(head.textContent!==name)head.textContent=name;
        head.style.display=vendor && vendor===prev?'none':head.dataset.cwbBrandShown;
      }
      prev=brands.at(-1)||'';
    }
  }
  function cwbBrandsCleanup(){
    document.querySelectorAll('[data-model-menu] [data-cwb-subhead]').forEach(el=>el.remove());
    for(const el of document.querySelectorAll('[data-cwb-brand-orig]')){
      el.textContent=el.dataset.cwbBrandOrig;el.style.display=el.dataset.cwbBrandShown||'';
      delete el.dataset.cwbBrandOrig;delete el.dataset.cwbBrand;delete el.dataset.cwbBrandHidden;delete el.dataset.cwbBrandShown;
    }
  }
  function cwbBrandsInstall(){
    let stop;
    function sync(){
      if(prefs.groupByVendor && !stop)stop=watchBrandHeadings();
      else if(!prefs.groupByVendor && stop){stop();stop=null}
    }
    sync();const off=sub(sync);
    return ()=>{off();stop?.()};
  }
  function watchBrandHeadings(){
    if(typeof window.__cwbBrandsCleanup==='function')window.__cwbBrandsCleanup();
    let top=null,scoped=null,raf=0;
    const schedule=()=>{if(!raf){raf=1;queueMicrotask(()=>{raf=0;if(top)cwbBrandsPaint()})}};
    const ensureScoped=()=>{const menu=document.querySelector('[data-model-menu]');
      if(!menu){if(scoped){scoped.disconnect();scoped=null}return}
      if(scoped&&scoped.__menu===menu)return;
      if(scoped)scoped.disconnect();
      scoped=new MutationObserver(schedule);scoped.__menu=menu;scoped.observe(menu,{childList:true,subtree:true});
    };
    top=new MutationObserver(muts=>{
      let hit=false,menuGone=false;
      for(const m of muts){
        for(const n of m.addedNodes){if(n.nodeType===1&&(n.matches('[data-model-menu]')||(n.querySelector&&n.querySelector('[data-model-menu]')))){hit=true;break}}
        if(!hit&&m.removedNodes.length&&scoped&&scoped.__menu){for(const n of m.removedNodes){if(n.nodeType===1&&(n===scoped.__menu||n.contains(scoped.__menu))){menuGone=true;break}}}
      }
      if(hit){ensureScoped();schedule()}else if(menuGone){scoped.disconnect();scoped=null}
    });
    top.observe(document.body,{childList:true,subtree:true});
    ensureScoped();schedule();
    const cleanup=()=>{cwbBrandsCleanup();try{top&&top.disconnect()}catch(e){}try{scoped&&scoped.disconnect()}catch(e){}raf=0;top=null;scoped=null;if(window.__cwbBrandsCleanup===cleanup)window.__cwbBrandsCleanup=null};
    window.__cwbBrandsCleanup=cleanup;

    return cleanup;
  }
  function installBranch(ctx){
    const sessions=ctx.get?ctx.get('sessions'):ctx.sessions,list=sessions&&sessions.list;
    if(!list)return ()=>{};
    function mainId(){const all=list.getSnapshot().byId||{};for(const id of Object.keys(all))if(((all[id].retainedBy||{}).mainView||0)>0)return id;return undefined}
    let pending=null,disposed=false;
    function stop(){
      if(pending){clearTimeout(pending.timer);pending=null}
      setBranchNote(null);
    }
    function settle(){
      if(disposed||!pending)return;
      if(mainId()!==pending.sourceId)stop();
    }
    const unsubscribe=list.subscribe(settle);
    function onClick(e){
      const button=e.target&&e.target.closest?e.target.closest('button'):null;
      if(!button)return;
      const label=button.getAttribute('aria-label');
      if(!label||!BRANCH_LABELS.has(label)||!button.closest('[data-turn-tail]'))return;
      if(pending){e.preventDefault();e.stopImmediatePropagation();return}
      if(button.getAttribute('aria-disabled')==='true'||button.hasAttribute('data-unavailable'))return;
      const attempt={sourceId:mainId(),timer:0};
      pending=attempt;
      setBranchNote({kind:'creating',seq:++branchSeq});
      attempt.timer=setTimeout(()=>{
        if(disposed||pending!==attempt)return;
        const seq=++branchSeq;
        setBranchNote({kind:'uncertain',seq,onDismiss:()=>{
          if(disposed)return;
          if(pending===attempt){clearTimeout(attempt.timer);pending=null}
          if(branchNote&&branchNote.kind==='uncertain'&&branchNote.seq===seq)setBranchNote(null);
        }});
      },BRANCH_TIMEOUT);
    }
    window.addEventListener('click',onClick,true);
    return ()=>{disposed=true;unsubscribe();window.removeEventListener('click',onClick,true);if(pending){clearTimeout(pending.timer);pending=null}setBranchNote(null)};
  }
  function installMessageClocks(){
    const selector='div[data-clock] span:is([class*="_timeStart"],[class*="_timeEnd"]),[data-dsh-easyrewrite="user"] span.dbe-time';
    const mobile=matchMedia('(max-width:767px)');
    function stamp(el){
      const m=el.textContent.trim().match(/^(?:(\d{4})[年/-]\s*)?(\d{1,2})[月/-]\s*(\d{1,2})日?\s+(\d{1,2}:\d\d)$/);
      if(!m){el.removeAttribute('data-cw-clock');el.removeAttribute('data-cw-short');return}
      const value=(m[1]?m[1]+'/':'')+m[2].padStart(2,'0')+'/'+m[3].padStart(2,'0')+' '+m[4];
      if(el.dataset.cwClock!==value)el.dataset.cwClock=value;
      const short=m[1]?value.slice(2):value;
      if(el.dataset.cwShort!==short)el.dataset.cwShort=short;
    }
    const observer=new MutationObserver(records=>{
      for(const r of records){
        const el=r.target.nodeType===3?r.target.parentElement:r.target;
        if(el?.matches?.(selector))stamp(el);
        for(const n of r.addedNodes)if(n.nodeType===1){if(n.matches(selector))stamp(n);else if(n.childElementCount)n.querySelectorAll(selector).forEach(stamp)}
      }
    });
    function clear(){observer.disconnect();document.querySelectorAll('[data-cw-clock]').forEach(el=>{el.removeAttribute('data-cw-clock');el.removeAttribute('data-cw-short')})}
    function sync(){if(!mobile.matches)return clear();document.querySelectorAll(selector).forEach(stamp);observer.observe(document.body,{subtree:true,childList:true,characterData:true})}
    sync();mobile.addEventListener('change',sync);return ()=>{mobile.removeEventListener('change',sync);clear()};
  }
  function install(){
    const stopClocks=installMessageClocks();
    const style=document.createElement('style');document.head.append(style);
    function paint(){const d=prefs,x=d.jump==='left'?0:d.jump==='right'?100:d.jump==='free'?num(+d.x,0,100):50;
      const taskTree='.dsh-timeline .timeline-task-tree :is(ul.timeline-tasks,ul.timeline-tasks ul)';
      const order=d.taskOrder==='original'?'':taskTree+`{display:flex!important;flex-direction:${d.taskOrder==='newest'?'column-reverse':'column'};reading-flow:flex-visual}`+taskTree+'>li{flex:none}'+(d.taskOrder==='done-last'?taskTree+'>li:has(>.timeline-task[data-status=done]){order:1}':'');
      style.textContent=`${order}${d.timeline==='auto'?'[data-composer-seat] .timeline-dock:has(.timeline-dock-bar[data-status=done]):not(:has(.cw-collapse,.timeline-dock-remove)){display:none!important}':''}
      ${d.showCodexContext?'':'[data-composer-stat="tavlo-codex-context"],[data-codex-stat-panel="context"]{display:none!important}'}
      [data-cw-fold]{display:none!important}[data-cw-list]{display:flex!important;flex-direction:column}[data-cw-list]>[data-cw-group]{order:var(--cw-order);flex:none}
      [data-cw-pin]{display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border:0;background:none;color:var(--dsw-alias-label-secondary);width:24px;height:24px;flex:none;padding:0}
      [data-cw-pin][aria-pressed=true]{color:var(--dsw-alias-label-caption)}[data-cw-pin][aria-pressed=true]:is(:hover,:focus-visible){color:var(--dsw-alias-label-primary)}[data-cw-group=pinned] [class*=_projectRow]:not(:hover) [class*=_rowActions]:has([data-cw-pin]){opacity:1;visibility:visible;pointer-events:auto}
      [data-cw-group=pinned] [class*=_projectRow]:not(:hover):not(:focus-within) [class*=_rowActions]>:not([data-cw-pin]):not(:has([data-cw-pin])){visibility:hidden}
      [data-cw-group=pinned] [class*=_projectRow] [class*=_rowActions]:has([data-cw-pin]){display:flex!important}
      @media(pointer:coarse){[data-cw-group] [class*=_projectRow] [class*=_rowActions]:has([data-cw-pin]){display:flex!important;visibility:visible;opacity:1}}
      @media (hover:none),(pointer:coarse){
        [data-row-key^="workspace:"] [class*="_rowActions"] button[data-cw-pin][aria-pressed="false"]{display:none!important}
        [data-row-key^="workspace:"] [class*="_rowActions"]>:not(button):has([data-cw-pin][aria-pressed="false"]){display:none!important}
        [data-row-key^="session:"] [class*="_rowResting"]:has([class*="_pinIndicator"]){order:10;min-width:24px;justify-content:center;margin-inline-end:2px}
        [data-row-key^="session:"] [class*="_rowResting"] [class*="_pinIndicator"]{width:24px;justify-content:center;position:relative;inset-inline-start:4px}
        html[data-rdsh-device-mode=mobile][data-rdsh-keyboard] :is([data-rdsh-composer-dock],[data-composer-dock]){bottom:0!important;margin-bottom:0!important;padding-bottom:0!important}
        html[data-rdsh-device-mode=mobile][data-rdsh-keyboard][data-rdsh-has-dock] [data-rdsh-composer-root]{margin-bottom:0!important;padding-bottom:27px!important}
        html[data-rdsh-device-mode=mobile]:is([data-rdsh-keyboard],[data-rdsh-native-gap])[data-rdsh-device-mode] [data-rdsh-frame]{padding-bottom:0!important}
        html[data-rdsh-device-mode=mobile][data-rdsh-keyboard]:has([data-composer-input]:focus,[data-dsh-easyrewrite="user-editing"],[data-composer-card]:focus-within){--cw-band:calc(var(--rdsh-vv-height,100dvh) + ${window.navigator.standalone===true?keyboardInset(d):0}px);height:var(--cw-band)!important;min-height:var(--cw-band)!important;overscroll-behavior:none}
        html[data-rdsh-device-mode=mobile][data-rdsh-keyboard]:has([data-composer-input]:focus,[data-dsh-easyrewrite="user-editing"],[data-composer-card]:focus-within) body{height:var(--cw-band)!important;min-height:var(--cw-band)!important;grid-template-rows:var(--cw-band)!important}
        html[data-rdsh-device-mode=mobile][data-rdsh-keyboard] [data-composer-seat] [data-rdsh-composer-root]:has(>[data-composer-dock]:not([data-rdsh-composer-dock])){padding-bottom:0!important}
        html[data-rdsh-pwa-motion] body,html[data-rdsh-pwa-motion] :is(a,img,button,[role=button],[role=tab]){-webkit-touch-callout:none!important}
        html[data-rdsh-pwa-motion] :is(input,textarea,[contenteditable=true],[contenteditable=plaintext-only],[role=textbox]){-webkit-touch-callout:default!important}
        header[data-window-drag] button[data-session-panel-toggle]{display:inline-flex!important;justify-content:center!important;align-items:center!important;padding:0!important;gap:0!important;width:auto!important;min-width:32px!important;transition:none!important}
        header[data-window-drag] [data-session-panel-toggle]>[data-collapsed]{display:none!important}
        header[data-window-drag] [data-session-panel-toggle]>[class*="_collapse"]:not([data-collapsed]){display:inline-flex!important;justify-content:center;align-items:center;flex:none;transition:none!important}
        header[data-window-drag] [data-session-panel-toggle]>[class*="_collapse"]:not([data-collapsed])>span{justify-content:center;padding-inline:7px!important;transition:none!important;opacity:1!important}
        header[data-window-drag] [data-session-panel-toggle] [class*="_count"]{width:auto!important;transition:none!important;font-variant-numeric:tabular-nums}
        [data-row-key^="workspace:"] [data-cw-pin][aria-pressed="true"], [data-row-key^="session:"] [class*="_rowResting"] [class*="_pinIndicator"][role="img"]{display:inline-flex!important;visibility:visible!important;opacity:1!important;color:var(--dsw-alias-label-caption)!important;flex:none}
        [data-chat-flow] [data-chat-running]:not([data-holding]):has(~ [data-pending-steering]){order:1;margin-top:10px!important}
        [data-chat-flow] [data-chat-running]:not([data-holding]) + [data-pending-steering]{margin-top:12px!important}
        [data-row-key^="session:"] [class*="_rowResting"]:has([class*="_pinIndicator"]){display:inline-flex!important;align-items:center}
        [data-row-key^="session:"] [class*="_rowQuickActions"] [class*="_pinnedAction"]{display:none!important}
        [class*="_groupSection"]:has([data-row-key^="workspace:"][aria-expanded="true"]):not(:has([data-row-key^="session:"],[data-row-key^="overflow:"],[class*="_groupSection"]))::after{content:'暂无可显示的对话';display:block;padding:5px 10px 8px 32px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;pointer-events:none}
      }
      .cw-strip:empty{display:none}.cw-strip{container-type:inline-size;order:-2;align-self:center;max-width:100%;margin:0 auto -12px;flex:none}
      .cw-tab>.cw-expand-icon{display:grid;place-items:center;flex:0 0 18px!important;min-width:18px;height:20px;margin-inline-start:auto}
      .cw-tab>.cw-expand-icon svg{width:16px!important;height:16px!important;flex:none!important}
      .cw-tab>.cw-part{overflow:hidden}.cw-tab[data-both=false]>.cw-part{flex:1 1 0%;min-width:0}
      .cw-tab .cw-phase{overflow:hidden;text-overflow:ellipsis;max-width:44%}
      .cw-tab{display:flex;box-sizing:border-box;gap:7px;align-items:center;cursor:pointer;padding:4px 15px 16px;width:100%;min-width:0;border-radius:16px 16px 0 0;background:var(--dsw-specific-menu);backdrop-filter:var(--dsw-menu-backdrop-filter);color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l1);font:inherit;font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}
      .cw-collapse{position:relative;z-index:2;flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;cursor:pointer;background:transparent;border:none;border-radius:7px;color:var(--dsw-alias-label-secondary)}.cw-collapse:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .cw-part{display:flex;align-items:center;min-width:0;gap:6px;flex:1;white-space:nowrap}.cw-part>*{flex:none}.cw-part b{font-weight:550}.cw-part .cw-title{flex:1;overflow:hidden;text-overflow:ellipsis;min-width:0;text-align:left;color:var(--dsw-alias-label-secondary)}
      .cw-goal+.cw-tasks{border-inline-start:1px solid var(--dsw-alias-border-l2);padding-inline-start:12px;margin-inline-start:4px}.cw-phase{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-interactive-bg-hover);border-radius:5px;padding-inline:5px}.cw-count{font-variant-numeric:tabular-nums}.cw-line{width:clamp(38px,10cqw,96px);height:4px;background:var(--dsw-alias-border-l2);border-radius:3px;overflow:hidden}.cw-line>span{display:block;height:100%;background:var(--dsw-alias-state-success-primary,#24b96f)}
      @container (max-width:620px){.cw-tab[data-both=true] .cw-title,.cw-line{display:none}.cw-part{gap:4px}.cw-goal+.cw-tasks{padding-inline-start:7px;margin:0}.cw-tab{padding-inline:9px;gap:5px}.cw-goal{flex:0 1 auto}.cw-percent{margin-left:auto}}
      @container (max-width:365px){.cw-tab[data-both=true] .cw-part>svg,.cw-tab[data-both=true] .cw-line{display:none}.cw-tab[data-both=true] .cw-phase{max-width:60px;text-overflow:ellipsis;overflow:hidden}.cw-part{font-size:11px}}
      .cw-strip [data-state=blocked]{color:var(--dsw-alias-state-warning-primary,#db8730)}.cw-strip [data-state=active]{color:var(--dsw-alias-state-business-primary,#739eff)}.cw-strip [data-state=paused]{color:var(--dsw-alias-label-secondary);font-weight:600}
      @container(max-width:840px){.cw-state:not([data-state=blocked]){display:none}}
      .cw-name{flex:1;text-align:left;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.cw-tab strong{color:var(--dsw-alias-state-warning-primary,#db8730)}.cw-tab:hover{color:var(--dsw-alias-label-primary)}
      .cw-page button{display:inline-flex;align-items:center;justify-content:center;gap:4px;cursor:pointer;color:var(--dsw-alias-label-tertiary);font:inherit;line-height:20px;background:transparent;border:none;border-radius:7px}
      .cw-page button:hover,.cw-page button[aria-pressed=true]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
      .cw-page{max-width:700px;font-size:14px}.cw-page p{font-size:12px;color:var(--dsw-alias-label-secondary)}.cw-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:12px 0;border-bottom:1px solid var(--dsw-alias-border-l2)}.cw-page button{padding:5px 10px;color:var(--dsw-alias-label-secondary);font-size:13px}.cw-choices{display:flex;flex-wrap:wrap;gap:2px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;padding:2px}.cw-page input{vertical-align:middle}
      .cw-page section{margin-top:22px}.cw-page h4{font-size:15px;font-weight:600;margin:0;color:var(--dsw-alias-label-primary)}.cw-page p{margin:5px 0 10px;line-height:1.55}.cw-group{background:var(--dsw-alias-settings-card-fill);border:1px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2));border-radius:14px;padding-inline:14px}.cw-group .cw-row:last-child{border:0}.cw-group .cw-row{padding:10px 0}.cw-group .cw-choices{max-width:100%;box-sizing:border-box;flex-wrap:wrap}.cw-group input{max-width:36vw}.cw-page .cw-reset{margin-top:14px;border:1px solid var(--dsw-alias-border-l2)}
      .cw-branch-note{position:fixed;top:40px;left:50%;z-index:1100;pointer-events:none;display:flex;align-items:center;gap:10px;width:max-content;max-width:min(640px,calc(100vw - 48px));padding:12px 16px;border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-toast-bg);color:var(--dsw-alias-toast-label);font-size:14px;line-height:22px;box-shadow:var(--dsw-shadow-lv3);transform:translateX(-50%);animation:cw-branch-in 160ms ease-out}
      .cw-branch-note>*{flex:none}.cw-branch-text{min-width:0;flex:1 1 auto}.cw-branch-warn{display:inline-flex;color:var(--dsw-alias-state-warn-label)}
      .cw-branch-spin{display:block;width:16px;height:16px;transform-origin:center;animation:cw-branch-spin 900ms linear infinite}
      html[data-rdsh-device-mode="mobile"] .rdsh-mux-settings-row [class*="_panelGlyph"]>svg{transform:scale(1.16);transform-origin:center;stroke-width:.8}
      html[data-rdsh-device-mode="mobile"] [data-rdsh-settings-row] svg[viewBox="0 0 16 16"]>circle[cy="8"]+path[d^="M6.9 1.9"]{transform:translateY(.62px)}
      html[data-rdsh-device-mode=mobile] [data-sidebar-workspace-header] button.dsh-sd-multi-toggle svg{stroke-width:1.15!important;transform:scale(.91);transform-origin:center}
      html[data-rdsh-device-mode="mobile"] body>[role="alert"]:has([data-rdsh-notice-icon]){padding:4px 10px 4px 14px!important;max-width:calc(100vw - 24px)!important}
      html[data-rdsh-device-mode="mobile"] body>[role="alert"]:has([data-rdsh-notice-icon])>span:last-child{gap:10px;overflow-wrap:anywhere;line-height:1.45}
      html[data-rdsh-device-mode="mobile"] body>[role="alert"]:has([data-rdsh-notice-icon]) button{border:0!important;box-shadow:none!important;min-width:44px;min-height:44px;white-space:nowrap;padding:0 6px!important;background:transparent!important;font-weight:500}
      html[data-rdsh-device-mode="mobile"] [data-rdsh-session] [class*="_rowActions"],html[data-rdsh-device-mode="mobile"] [data-cw-group] [class*="_projectRow"] [class*="_rowActions"]{display:flex!important;opacity:1!important;visibility:visible!important;pointer-events:none!important}
      html[data-rdsh-device-mode="mobile"] :is([data-rdsh-session],[data-row-key^="workspace:"]) [class*="_rowActions"] button:not([data-rdsh-row-minor]){visibility:visible!important;opacity:1!important;pointer-events:auto!important}
      html[data-rdsh-device-mode="mobile"] [data-cw-group=pinned] [class*=_projectRow] [class*=_rowActions]>*{visibility:visible!important}
      html[data-rdsh-device-mode=mobile] [role=treeitem][data-row-key^="session:"] [class*="_rowResting"] [class*="_time"][class*="_timestamp"]{display:inline!important;margin-inline-end:6px!important}
      html[data-rdsh-device-mode=mobile] [role=treeitem][data-row-key^="session:"] [class*="_rowActions"]{display:inline-flex!important}
      html[data-rdsh-device-mode=mobile] [role=treeitem][data-row-key^="session:"] [class*="_rowActions"] button[data-context-menu-trigger]{display:inline-flex!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important}
      html[data-rdsh-device-mode=mobile] [role=treeitem][data-row-key^="session:"] [class*="_rowResting"]:has([class*="_pinIndicator"]){margin-inline-start:6px!important}
      html[data-rdsh-device-mode=mobile][data-rdsh-keyboard][data-cw-edit]:has([data-dsh-easyrewrite="user-editing"]) {--cw-band:var(--cw-edit-height)!important;height:var(--cw-edit-height)!important;min-height:var(--cw-edit-height)!important}
      html[data-rdsh-device-mode=mobile][data-rdsh-keyboard][data-cw-edit]:has([data-dsh-easyrewrite="user-editing"]) body{position:static!important;top:auto!important;height:var(--cw-edit-height)!important;min-height:var(--cw-edit-height)!important;grid-template-rows:var(--cw-edit-height)!important}
      html[data-cw-edit][data-rdsh-keyboard] [data-dsh-easyrewrite="user-editing"] textarea{max-height:var(--cw-edit-room,55dvh)!important;overflow-y:auto!important}
      button[data-cw-stop-feedback]{outline:2px solid currentColor;outline-offset:2px}
      @media(prefers-reduced-motion:no-preference){html:not([data-rdsh-motion=off]) button[data-cw-stop-feedback]{animation:cw-stop-ring .8s ease-out infinite alternate}}
      @keyframes cw-stop-ring{to{outline-offset:5px;outline-color:transparent}}
      .cw-branch-dismiss{display:inline;padding:0;border:0;background:none;color:var(--dsw-alias-toast-action);font:inherit;cursor:pointer;pointer-events:auto;margin-inline:3px;white-space:nowrap}
      @media(hover:hover){.cw-branch-dismiss:hover{opacity:.8}}
      @keyframes cw-branch-in{from{opacity:0;transform:translate(-50%,-6px)}to{opacity:1;transform:translate(-50%,0)}}
      @keyframes cw-branch-spin{to{transform:rotate(360deg)}}
      @media(prefers-reduced-motion:reduce){.cw-branch-note{animation:none}.cw-branch-spin{animation:none}}
      @container (width < 600px){
        [data-plugin-bar]:is([data-compact],:not([data-compact])) [data-plugin-toolbar]{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;justify-content:end;column-gap:12px;row-gap:8px;flex:1 0 100%;white-space:normal}
        [data-plugin-bar]:is([data-compact],:not([data-compact])) [data-plugin-toolbar]>[role=status]{grid-column:1;grid-row:1;min-width:0;white-space:normal;text-align:left}
        [data-plugin-bar]:is([data-compact],:not([data-compact])) [data-plugin-toolbar]>button{grid-column:2;grid-row:1;justify-self:end}
        [data-plugin-bar]:is([data-compact],:not([data-compact])) [data-plugin-toolbar]>[role=group]{grid-column:3;grid-row:1;justify-self:end}
      }
      @container (width < 300px){
        [data-plugin-bar]:is([data-compact],:not([data-compact])) [data-plugin-toolbar]>[role=status]{grid-column:1 / -1;grid-row:2}
      }
      .timeline-tool-update .timeline-tool-summary{font-size:var(--dsh-content-font-size-secondary,13px)}
      @media (max-width:480px){
        [role=dialog] [class*="_footerBar"]:has(> [class*="_showHiddenToggle"]){row-gap:0}
        [role=dialog] [class*="_footerBar"]:has(> [class*="_showHiddenToggle"])>[class*="_footerGap"]{flex:0 0 100%;height:8px}
        [role=dialog] [class*="_footerBar"]:has(> [class*="_showHiddenToggle"])>[class*="_footerAction"]{flex:0 0 72px}
        [role=dialog] [class*="_footerBar"]:has(> [class*="_showHiddenToggle"])>[class*="_footerAction"]:not(:last-child){margin-left:auto}
      }
      ${jump}{display:${d.jump==='hide'?'none':'flex'}!important;padding-inline:0!important;justify-content:flex-start!important}
      ${jump}>button{position:relative!important;left:clamp(10px,calc(${x}% - ${d.size*x/100}px),calc(100% - ${d.size+10}px));top:-${+d.lift}px;width:${+d.size}px!important;height:${+d.size}px!important;margin-top:-${+d.size}px!important;opacity:${d.opacity/100};touch-action:${d.drag?'none':'auto'}}
      /* 手机页面标题与原生抽屉入口：只修实测目标，不动无关页面的原 padding */
      html[data-rdsh-device-mode="mobile"] header[data-window-drag][data-rdsh-header]:has([data-conversation-header-leading]) { padding-left: 48px !important; }
      html[data-rdsh-device-mode="mobile"] header[data-window-drag][data-rdsh-header]:has([class*="_pageHeading"] h1) { padding-left: 0 !important; }
      html[data-rdsh-device-mode="mobile"] header[data-window-drag][data-rdsh-header]:has([class*="_pageHeading"] h1) [data-rdsh-route-heading] > h1 { margin-left: 0 !important; }
      html[data-rdsh-device-mode="mobile"] header[data-window-drag]:has([data-conversation-header-leading]) [class*="_tabs"]:has(> [data-conversation-tabs]) { padding-left: 0 !important; }
      @media(min-height:501px){html[data-rdsh-device-mode="mobile"]:not([data-rdsh-keyboard]) header[data-window-drag][data-rdsh-header] [class*="_viewTabs"][data-conversation-tabs] { margin-left: -32px !important; }}
      html[data-rdsh-device-mode="mobile"] [data-testid="task-manager-page"]:not([data-rdsh-route-detail="back"]) { padding-top: 0 !important; }
      html[data-rdsh-device-mode="mobile"] [data-testid="task-manager-page"] [data-rdsh-route-heading] > h1 { margin-left: 0 !important; }
      html[data-rdsh-device-mode="mobile"] .dsh-sd-heading [data-rdsh-route-heading] > h1 { margin-left: 0 !important; }
      /* 键盘态（软键盘把竖屏压成短视口时 C 的 landscape 紧凑头会触发）：保留一行页签，但为原生按钮留位、不套双行负 margin */
      html[data-rdsh-device-mode=mobile][data-rdsh-keyboard] body header[data-window-drag]:has([data-conversation-tabs]){height:auto!important;min-height:42px!important;flex-shrink:0!important;isolation:isolate;background:var(--dsw-alias-bg-base,#fff)!important}
      html[data-rdsh-device-mode=mobile][data-rdsh-keyboard] body[data-ds-dark-theme] header[data-window-drag]:has([data-conversation-tabs]){background:#151517!important}
      @media (orientation:landscape) and (max-height:500px),(max-width:767px) and (max-height:500px){
        html[data-rdsh-device-mode=mobile] body header[data-window-drag]:has([data-conversation-tabs]){box-sizing:border-box!important;height:42px!important;min-height:42px!important;flex:0 0 42px!important;position:relative!important;isolation:isolate;z-index:0!important;background:var(--dsw-alias-bg-base,#fff)!important;padding:0!important}
        html[data-rdsh-device-mode=mobile] body[data-ds-dark-theme] header[data-window-drag]:has([data-conversation-tabs]){background:#151517!important}
        html[data-rdsh-device-mode=mobile] body header[data-window-drag]:has([data-conversation-tabs]) [class*="_titleRow"]{display:none!important}
        html[data-rdsh-device-mode=mobile] body header[data-window-drag]:has([data-conversation-tabs]) [class*="_tabs"]:has([data-conversation-tabs]){padding-left:0!important}
        html[data-rdsh-device-mode=mobile] body header[data-window-drag][data-rdsh-header]:has([data-conversation-header-leading]):has([data-conversation-tabs]){padding-left:52px!important;height:42px!important}
        html[data-rdsh-device-mode=mobile] body header[data-window-drag][data-rdsh-header]:has([data-conversation-tabs]) [data-conversation-tabs]{margin-left:0!important}
      }
      @media(max-width:767px) and (pointer:coarse){
        [data-sidebar-drawer] [class*="_sidebarCol"]{width:min(84vw,360px)!important;max-width:calc(100vw - 44px)!important}
        [data-sidebar-drawer] [class*="_sidebarCol"] [data-shortcut-modal="sidebar"]{width:100%!important;max-width:100%!important;box-sizing:border-box}
        [data-sidebar-drawer] [data-sidebar-scrollport]{overflow-y:auto!important;overscroll-behavior-y:contain;touch-action:pan-y pinch-zoom}
        [data-sidebar-drawer] [class*="_root"]:has(> [data-sidebar-workspace-header]){--workspace-toolbar-height:46px;max-height:none!important;flex:none!important}
        [data-sidebar-drawer] [data-sidebar-scrollport] [data-sidebar-list-area]{overflow:visible!important;flex:none!important;padding-bottom:max(24px,env(safe-area-inset-bottom,0px))}
        [data-sidebar-workspace-header] [class*="_headerActions"]:not([class*="_headerActionsHidden"]){max-width:none!important;gap:3px!important}
        [data-sidebar-workspace-header] [class*="_searchSlot"]:not([class*="_searchSlotExpanded"]){max-width:38px!important;flex:0 0 38px!important}
        html[data-rdsh-device-mode=mobile] [data-sidebar-drawer] [data-sidebar-workspace-header]{min-height:46px!important;height:auto!important;flex-shrink:0}
        html[data-rdsh-device-mode=mobile] [data-sidebar-drawer] [data-sidebar-workspace-header] button:not(.dsh-sd-multi-bar button){min-width:38px!important;min-height:42px!important;padding-inline:4px!important}
        html[data-rdsh-device-mode=mobile] [data-sidebar-drawer] [data-sidebar-workspace-header] button svg{width:20px!important;height:20px!important;flex:none}
        html[data-rdsh-device-mode=mobile] [data-sidebar-workspace-header] .dsh-sd-multi-bar{font-size:15px!important;gap:4px}
        html[data-rdsh-device-mode=mobile] [data-sidebar-workspace-header] .dsh-sd-multi-bar button{min-width:46px!important;min-height:44px!important;font-size:15px!important;padding-inline:6px!important}
        html[data-rdsh-device-mode=mobile] [data-sidebar-drawer] input.dsh-sd-checkbox{height:20px!important;width:20px!important;flex:none}
        html[data-rdsh-device-mode=mobile] [data-sidebar-drawer] [class*="_groupSection"]::after{font-size:15px!important;line-height:22px!important}
        html[data-rdsh-device-mode=mobile] [data-dockkit-strip-tabs]{mask-image:none!important;-webkit-mask-image:none!important}
        html[data-rdsh-device-mode=mobile] [data-dockkit-tab]{flex:0 1 auto!important;width:max-content!important;min-width:min(122px,34vw)!important;max-width:min(54vw,210px)!important;box-sizing:border-box}
        html[data-rdsh-device-mode=mobile] [data-dockkit-tab] [class*="_tabTitle"]>[data-sidebar-right-tab]{display:block;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
        html[data-rdsh-device-mode=mobile] [data-dockkit-tab] [data-sidebar-right-tab] svg{vertical-align:middle;display:inline-block;margin-inline-end:5px;position:relative;top:-1.75px}
        [data-sidebar-right-guide] [data-sidebar-right-guide-entry] > :is([class*="_shortcut"],[class*="_keys"]){display:none!important}
        [data-sidebar-right-guide-entry=terminal]{position:relative;padding-inline-end:62px!important}
        [data-sidebar-right-guide-entry=terminal] :is([class*="_text"],[class*="_titleRow"]){position:static!important;overflow:visible!important;transform:none!important}
        [data-sidebar-right-guide-entry=terminal] [class*="_menu"]:has(>button[aria-haspopup=menu]){display:flex!important;position:absolute!important;inset:50% 8px auto auto!important;transform:translateY(-50%);width:44px!important;height:44px!important;pointer-events:auto!important;z-index:2}
        [data-sidebar-right-guide-entry=terminal] button[aria-haspopup=menu]{display:flex!important;align-items:center;justify-content:center;width:44px!important;height:44px!important;padding:0!important;pointer-events:auto!important;touch-action:manipulation;background:var(--dsw-alias-interactive-bg-hover)!important;border-radius:12px!important}
        [data-sidebar-right-guide-entry=terminal] button[aria-haspopup=menu] svg{width:20px!important;height:20px!important}
        html[data-rdsh-device-mode=mobile] [data-dockkit-tab]:has([data-dockkit-tab-close]){padding-right:36px!important}
        html[data-rdsh-device-mode=mobile] [data-dockkit-tab] [class*="_tabTitle"]{mask-image:none!important;-webkit-mask-image:none!important;min-width:0;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
        html[data-rdsh-device-mode=mobile] [data-dockkit-tab-close]{top:50%!important;transform:translateY(-50%)!important;right:2px!important;width:28px!important;height:30px!important}
        html[data-rdsh-device-mode=mobile] [data-session-panel=overlay]{width:min(360px,calc(100% - 28px))!important;overscroll-behavior:contain;touch-action:pan-y pinch-zoom}
        html[data-rdsh-device-mode=mobile] [data-session-panel] [data-activity-row]{min-height:48px!important;padding:0 6px!important;gap:8px}
        html[data-rdsh-device-mode=mobile] [data-session-panel] :is([data-activity-fold],[data-activity-row] > [class*="_rowBody"]){min-height:46px!important;font-size:15px!important}
        html[data-rdsh-device-mode=mobile] [data-session-panel] [data-activity-text]{font-size:15px!important;line-height:21px!important}
        html[data-rdsh-device-mode=mobile] [data-session-panel] [data-activity-time]{font-size:13px!important}
        html[data-rdsh-device-mode=mobile] [data-session-panel] :is([data-activity-status-slot],[data-activity-action]) svg{width:17px!important;height:17px!important}
        html[data-rdsh-device-mode=mobile] [data-session-panel] [data-activity-actions] button{min-width:40px;min-height:44px}
        html[data-rdsh-device-mode=mobile] [data-session-panel=overlay] [data-session-panel-activities="subagents"] :is([data-activity-row],[data-activity-row] > [class*="_rowBody"],[data-activity-actions] button,[data-activity-fold]){min-height:36px!important;padding-block:0!important;box-sizing:border-box}
        html[data-rdsh-device-mode=mobile] :is([data-sidebar-right-toggle],[data-dockkit-tab-close],[data-dockkit-add-tab])::before{content:'';display:block;flex:none;width:19px!important;height:19px!important;background:currentColor;-webkit-mask:var(--rdsh-close-mask) center/contain no-repeat;mask:var(--rdsh-close-mask) center/contain no-repeat;pointer-events:none}
        html[data-rdsh-device-mode=mobile] [data-dockkit-add-tab]::before{transform:rotate(45deg)}
        html[data-rdsh-device-mode=mobile] :is([data-dockkit-tab-close],[data-dockkit-add-tab]) svg{display:none!important}
        html[data-rdsh-device-mode=mobile] [data-sidebar-right-panel] [data-dockkit-add-tab]{min-width:38px!important;min-height:38px!important;margin-inline-start:10px!important}
        html[data-rdsh-device-mode=mobile] :is([data-goal-bar] button[class*="_iconBtn"],.timeline-dock-action,.cw-collapse) svg{width:21px!important;height:21px!important}
        html[data-rdsh-device-mode=mobile] .timeline-dock button.timeline-dock-action{min-width:40px!important;min-height:40px!important}
        html[data-rdsh-device-mode=mobile] :is(.timeline-menu,.timeline-popover,[role=menu]) :is([role^=menuitem],button:not([aria-haspopup])){min-height:44px!important;font-size:15px!important}
        html[data-rdsh-device-mode=mobile] :is([data-sidebar-workspace-header],[data-row-key^="workspace:"],[data-row-key^="session:"],[data-conversation-tabs],[data-dockkit-strip],[role=menuitem],[data-goal-bar] button){-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation}
        html[data-rdsh-device-mode=mobile] :is([data-sidebar-workspace-header],[data-row-key]) :is(input,textarea,[contenteditable=true]){-webkit-touch-callout:default;-webkit-user-select:text;user-select:text}
      }
      @media(max-width:767px) and (pointer:coarse){
        [data-cw-hold] [class*="_activity"]:has([class*="_triggerAnchor"] button:not([aria-haspopup])){display:none!important}
        [data-cw-hold] [data-input-scroll]:not(:focus-within){-webkit-touch-callout:none;touch-action:none}
        [data-cw-pressing] :is([data-input-scroll],[data-composer-input],[data-composer-input] *){-webkit-touch-callout:none!important;-webkit-user-select:none!important;user-select:none!important}
        html[data-rdsh-device-mode=mobile] :is(.cw-strip,.timeline-dock,[data-goal-bar],[data-composer-dock],[data-sidebar-workspace-header],[data-conversation-tabs],.cw-voice-hud,[data-composer-placeholder],button,[role=tab],[role=menuitem]) :not(input,textarea,[contenteditable],[contenteditable] *),html[data-rdsh-device-mode=mobile] :is(.cw-strip,.cw-tab,.timeline-dock,[data-goal-bar],[data-composer-dock],.cw-voice-hud,[data-composer-placeholder],button,[role=tab],[role=menuitem]){-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important}
        [data-cw-hold] [data-composer-placeholder]{font-size:0!important;white-space:nowrap;overflow:hidden}
        [data-cw-hold] [data-composer-placeholder]>*{display:none!important}
        [data-cw-hold] [data-composer-placeholder]::before{content:'发消息或按住说话…';font:400 16px/1.5 system-ui}
        .cw-voice-hud{position:fixed;z-index:1200;inset:0;overflow:hidden;touch-action:none;user-select:none;background:var(--dsw-alias-bg-base,Canvas);color:var(--dsw-alias-label-primary,CanvasText);font:500 16px/1.45 system-ui;text-align:center;--wave:#12baa4;--well:color-mix(in srgb,currentColor 6%,transparent)}
        .cw-voice-clock{position:absolute;top:34%;left:16px;right:16px;font-size:15px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
        .cw-voice-tip{position:absolute;bottom:32%;width:100%;font-size:15px;color:var(--dsw-alias-label-secondary)}
        .cw-voice-options{position:absolute;bottom:18.4%;left:-8%;width:116%;display:flex;gap:5%;font-weight:500;font-size:16px}
        .cw-voice-options span{flex:1;padding:clamp(10px,2.35dvh,24px) 0;border-radius:55% 36px 36px 0 / 60% 36px 36px 0;background:linear-gradient(90deg,transparent,var(--well));transform:rotate(-9deg);transition:transform .14s ease-out}
        .cw-voice-options span:last-child{background:linear-gradient(-90deg,transparent,var(--well));border-radius:36px 55% 0 36px / 36px 60% 0 36px}
        .cw-voice-options span+span{transform:rotate(9deg)}
        .cw-voice-wave{position:absolute;inset:82% -25% -15%;border-radius:50% 50% 0 0 / 36% 36% 0 0;border-top:2px solid var(--wave);background:linear-gradient(color-mix(in srgb,var(--wave) 70%,#05241e),color-mix(in srgb,var(--wave) 34%,#06201d));display:flex;justify-content:center;align-items:center;padding-bottom:16dvh;gap:clamp(3px,1.08vw,5px)}
        .cw-voice-wave i{width:3px;height:5px;border-radius:2px;background:white;transition:height 70ms linear}
        .cw-voice-hud[data-mode=cancel]{--wave:#df605c}
        .cw-voice-hud[data-mode=cancel] .cw-voice-options span:first-child{background:#ffe3de;color:#b42c25;transform:rotate(-9deg) scale(1.05)}
        .cw-voice-hud[data-mode=edit] .cw-voice-options span:last-child{background:#c5f3ed;color:#00665c;transform:rotate(9deg) scale(1.05)}
        .cw-voice-hud[data-mode=edit]{--wave:#66cfc0}
      }
      [data-cw-edit-original]{display:none!important}
      .cw-queue-note{position:fixed;z-index:1400;bottom:32%;left:50%;transform:translateX(-50%);width:max-content;max-width:85vw;padding:10px 14px;border-radius:14px;background:#282a32;color:white;font-size:14px;pointer-events:none}
      [data-queue-dock] li[aria-busy=true] [data-cw-restore]{opacity:.5;pointer-events:none}
      /* Mobile navigation only; do not zoom the whole app or the message content. */
      @media(max-width:767px) and (pointer:coarse){
        html[data-rdsh-device-mode=mobile] :is([data-shortcut-modal="sidebar"],[class*="_sidebarCol"],[data-rdsh-sidebar]) :is([class*="_panelRow"],[class*="_projectRow"],[class*="_sessionRow"],[class*="_panelEntry"],[class*="_sessionOverflowButton"]){min-height:42px!important;box-sizing:border-box}
        html[data-rdsh-device-mode=mobile] :is([data-shortcut-modal="sidebar"],[class*="_sidebarCol"],[data-rdsh-sidebar]) :is([class*="_panelTitle"],[class*="_projectText"],[class*="_projectText"] [class*="_title"],[data-rdsh-session-title],[class*="_sessionRow"] [class*="_title"],[class*="_sessionOverflowButton"],[class*="_sectionTitle"],[class*="_newSession"]){font-size:16px!important;line-height:1.35!important}
        html[data-rdsh-device-mode=mobile] :is([data-shortcut-modal="sidebar"],[class*="_sidebarCol"],[data-rdsh-sidebar]) :is([class*="_panelGlyph"],[class*="_folder"]) svg{width:19px!important;height:19px!important}
        html[data-rdsh-device-mode=mobile] :is([data-shortcut-modal="sidebar"],[class*="_sidebarCol"],[data-rdsh-sidebar]) [class*="_rowActions"] button:not([data-rdsh-row-minor]){width:32px!important;height:38px!important;flex:none;justify-content:center;padding:0!important}
        html[data-rdsh-device-mode=mobile] :is([data-shortcut-modal="sidebar"],[class*="_sidebarCol"],[data-rdsh-sidebar]) :is([class*="_rowActions"] button,[class*="_pinIndicator"],[class*="_panelUnpin"],[class*="_searchButton"],[class*="_iconButton"]) svg{width:18px!important;height:18px!important}
        html[data-rdsh-device-mode=mobile] [data-sidebar-drawer] :is([data-row-key^="workspace:"],[data-row-key^="session:"]){min-height:42px!important;height:auto!important;font-size:15px!important;box-sizing:border-box}
        html[data-rdsh-device-mode=mobile] [data-sidebar-drawer] :is([data-row-key^="workspace:"],[data-row-key^="session:"]) :is([class*="_title"],[class*="_projectText"],[data-rdsh-session-title]){font-size:15px!important;line-height:21px!important}
        html[data-rdsh-device-mode=mobile] [data-sidebar-drawer] [data-shortcut-modal=sidebar] :is([class*="_panelTitle"],[class*="_newSession"],[class*="_sessionOverflowButton"]){font-size:15px!important;line-height:21px!important}
        html[data-rdsh-device-mode=mobile] [data-row-key^="session:"] [class*="_rowResting"] [class*="_pinIndicator"]{width:32px}
        html[data-rdsh-device-mode=mobile] :is([data-conversation-tabs],[data-dockkit-tab],[data-rdsh-header-title],[data-rdsh-model-button] [class*="triggerLabel"]){font-size:15px!important}
        html[data-rdsh-device-mode=mobile] [data-conversation-tabs] :is(button,[role=tab]){font-size:15px!important}
        html[data-rdsh-device-mode=mobile] [data-rdsh-header-title]{font-size:16px!important;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        html[data-rdsh-device-mode=mobile] :is([data-sidebar-opener],[data-session-panel-toggle],[data-rdsh-header] button,[data-dockkit-strip] button,[data-rdsh-add]) svg{width:18px!important;height:18px!important}
        html[data-rdsh-device-mode=mobile] button[data-session-panel-toggle]{min-width:36px!important;min-height:34px!important;font-size:14px!important}
        /* Keep the 34px hit target, but align the conversation row to the drawer's 25px centre. */
        html[data-rdsh-device-mode=mobile]:not([data-rdsh-keyboard]) header[data-window-drag] [class*="_titleRow"]:has(nav[class*="_crumbs"]){align-self:start;align-items:center;min-height:30px}
        html[data-rdsh-device-mode=mobile]:not([data-rdsh-keyboard]) header[data-window-drag] [class*="_titleRow"] button[data-session-panel-toggle]{margin-block:-2px!important}
        html[data-rdsh-device-mode=mobile] header[data-window-drag] nav[class*="_crumbs"] :is([class*="_crumbSeg"],[class*="_switcherTrigger"]){align-items:center!important}
        html[data-rdsh-device-mode=mobile] header[data-window-drag] nav[class*="_crumbs"] :is(button[class*="_crumb"],[class*="_crumbSep"],[class*="_switcherTitle"],[class*="_switcherTrigger"],[class*="_crumbCurrent"]){font-family:inherit!important;line-height:20px!important}
        html[data-rdsh-device-mode=mobile] button[data-session-panel-toggle] [class*="_count"]{font-size:14px!important}
        html[data-rdsh-device-mode=mobile] button[data-session-panel-toggle] > [class*="_glow"]{inset:4px 3px!important;border-radius:7px!important}
        html[data-rdsh-device-mode=mobile] [data-dockkit-tab]{min-height:34px!important}
        html[data-rdsh-device-mode=mobile] .dsh-timeline .timeline-panel-header strong{font-size:18px}
        html[data-rdsh-device-mode=mobile] .dsh-timeline :is(.timeline-tabs>button,.timeline-task-title>span){font-size:16px}
        html[data-rdsh-device-mode=mobile] .dsh-timeline :is(.timeline-panel-header small,.timeline-task-title>small,.timeline-tab-count){font-size:14px}
        html[data-rdsh-device-mode=mobile] .cw-tab{font-size:14px;line-height:21px;padding-top:6px}
        html[data-rdsh-device-mode=mobile] .cw-part{font-size:clamp(12px,3.5vw,14px)}
        html[data-rdsh-device-mode=mobile] .cw-collapse{height:30px;width:30px}
        html[data-rdsh-device-mode=mobile] [data-composer-card] :is(textarea,[contenteditable=true]){font-size:16px!important}
        html[data-rdsh-device-mode=mobile] [data-composer-card] button:not([data-rdsh-model-button])>svg{width:18px;height:18px}
        html[data-rdsh-device-mode=mobile] [data-rdsh-composer-dock] .dqs-dock-wrap button{font-size:clamp(12px,3.1vw,13px)!important}
      }
      /* 额度统计弹窗窄屏：范围/时间各一行，自定义日期行同排且字号与时间选项一致；仅作用于额度筛选栏 */
      @media (max-width:480px){
        .dqs-an-filters.dqs-an-filters{display:grid;grid-template-columns:max-content minmax(0,1fr);align-items:center;gap:6px}
        .dqs-an-filters.dqs-an-filters>:nth-child(1){grid-column:1;grid-row:1}
        .dqs-an-filters.dqs-an-filters>:nth-child(2){grid-column:2;grid-row:1;min-width:0}
        .dqs-an-filters.dqs-an-filters>:nth-child(3){grid-column:1;grid-row:2}
        .dqs-an-filters.dqs-an-filters>:nth-child(4){grid-column:2;grid-row:2;min-width:0}
        .dqs-an-filters.dqs-an-filters .dqs-seg-btn{padding:3px 6px}
        .dqs-an-filters.dqs-an-filters>.dqs-dates{grid-column:1 / -1;grid-row:3}
        :is(.dqs-an-filters,.dqs-cycle-box) .dqs-dates.dqs-dates{display:flex!important;margin:0;flex-wrap:wrap;gap:6px 8px;min-width:0;font-size:11.5px;color:var(--dsw-alias-label-secondary)}
        :is(.dqs-an-filters,.dqs-cycle-box) .dqs-dates.dqs-dates label{flex:0 1 auto;min-width:0}
        :is(.dqs-an-filters,.dqs-cycle-box) .dqs-dates.dqs-dates input[type=date]{font-size:11.5px!important;line-height:1.4!important;height:24px!important;min-height:24px!important;padding:0 4px!important;box-sizing:border-box;max-width:132px;width:auto;flex:none;background:transparent!important;color:inherit!important;border:1px solid var(--dsw-alias-border-l2)!important;border-radius:6px!important}
        :is(.dqs-an-filters,.dqs-cycle-box) .dqs-dates.dqs-dates input[type=date]::-webkit-date-and-time-value{font-size:inherit!important;line-height:inherit;min-height:1.4em;text-align:left}
      }
@media (max-width: 767px) {
  [data-conversation-content]:has([data-dsh-easyrewrite="user-editing"])
    [data-composer-seat] [data-chain-overlay-fallback="conversation.composer"]:not(:has([data-approval-key], [data-question-key], button svg rect[width="10"][height="10"])) {
    display: none !important;
  }
}



html[data-rdsh-device-mode="mobile"] [data-question-key] [data-option-row][class*="_optionSelected"],
html[data-rdsh-device-mode="mobile"] [data-question-key] [data-option-row]:has(> button[role="radio"][aria-checked="true"]),
html[data-rdsh-device-mode="mobile"] [data-question-key] [data-option-row]:has(> button[role="checkbox"][aria-checked="true"]) {
  background: #0b57d0 !important;
  border: 1px solid #0b57d0 !important;
  color: #fff !important;
  box-shadow: inset 0 0 0 1px #0b57d0 !important;
}


html[data-rdsh-device-mode="mobile"] [data-question-key] [data-option-row]:has(> button[aria-checked="true"]) :is([class*="_optionLabel"],[class*="_optionCopy"],[class*="_optionLine"],[class*="_number"],[class*="_option"]),
html[data-rdsh-device-mode="mobile"] [data-question-key] [data-option-row][class*="_optionSelected"] :is([class*="_optionLabel"],[class*="_optionCopy"],[class*="_optionLine"],[class*="_number"],[class*="_option"]) {
  color: #fff !important;
}

html[data-rdsh-device-mode="mobile"] [data-question-key] [data-option-row]:has(> button[aria-checked="true"]) [class*="_number"] {
  background: rgba(255, 255, 255, .22) !important;
  color: #fff !important;
}
html[data-rdsh-device-mode="mobile"] [data-question-key] [data-option-row]:has(> button[aria-checked="true"]) [class*="_description"] {
  color: rgba(255, 255, 255, .92) !important;
}
html[data-rdsh-device-mode="mobile"] [data-question-key] [data-option-row]:has(> button[aria-checked="true"]) [class*="_badge"] {
  background: #fff !important;
  color: #0b57d0 !important;
}


html[data-rdsh-device-mode="mobile"] [data-question-key] [data-option-row] > button[role="radio"][aria-checked="true"]::after {
  content: "✓";
  flex: none;
  align-self: center;
  margin-left: auto;
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #fff;
  color: #0b57d0;
  font-size: 15px;
  font-weight: 700;
  line-height: 1;
}


html[data-rdsh-device-mode="mobile"] [data-question-key] [data-option-row]:has(> button[role="checkbox"][aria-checked="true"]) [class*="_checkboxChecked"] {
  background: #fff !important;
  border-radius: 6px !important;
  color: #0b57d0 !important;
}
html[data-rdsh-device-mode="mobile"] [data-question-key] [data-option-row]:has(> button[role="checkbox"][aria-checked="true"]) [class*="_checkboxChecked"]::before {
  background: #fff !important;
  border-color: #fff !important;
}


html[data-rdsh-device-mode="mobile"] [data-question-key] [class*="_footerActions"] button {
  min-height: 44px !important;
  min-width: 44px !important;
  height: auto !important;
  padding: 10px 16px !important;
  font-size: 15px !important;
  line-height: 22px !important;
  box-sizing: border-box !important;
}




html[data-rdsh-device-mode="mobile"] :is([role="menu"],[data-menu-popup]) :is(button[role="menuitem"],button[role="menuitemradio"],button[role="option"]),
html[data-rdsh-device-mode="mobile"] [role="listbox"] [role="option"] {
  min-height: 44px !important;
  height: auto !important;
  padding: 10px 12px !important;
  font-size: 15px !important;
  line-height: 22px !important;
  white-space: normal !important;
  overflow-wrap: anywhere !important;
  box-sizing: border-box !important;
}


html[data-rdsh-device-mode="mobile"] :is([role="menu"],[data-menu-popup]) :is(button[role="menuitem"],button[role="menuitemradio"],button[role="option"]) :is([class*="_itemLabel"],[class*="_label"],[class*="_cell"],[class*="_title"],[class*="_name"],[class*="_text"],[class*="_value"]) {
  white-space: normal !important;
  overflow: visible !important;
  text-overflow: clip !important;
  overflow-wrap: anywhere !important;
  min-width: 0 !important;
}



html[data-rdsh-device-mode="mobile"] [data-sidebar-right-panel] [data-dockkit-strip] {
  height: auto !important;
  min-height: 44px !important;
  align-items: center !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  box-sizing: border-box !important;
}
html[data-rdsh-device-mode="mobile"] [data-sidebar-right-panel] [data-dockkit-strip-chrome] {
  height: 44px !important;
  min-height: 44px !important;
  align-items: center !important;
}


html[data-rdsh-device-mode="mobile"] [data-sidebar-right-panel] [data-dockkit-strip-tabs] + [data-dockkit-add-tab] {
  margin-left: 8px !important;
  flex: none !important;
}


html[data-rdsh-device-mode="mobile"] [data-sidebar-right-toggle] {
  position: relative !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  flex: none !important;
  width: 44px !important;
  height: 44px !important;
  min-width: 44px !important;
  min-height: 44px !important;
  padding: 0 !important;
  box-sizing: border-box !important;
}
.cw-conn{display:none}
html[data-rdsh-device-mode="mobile"]:has([data-sidebar-drawer][data-sidebar-collapsed]) .cw-conn[data-phase]{
  display:inline-flex;align-items:center;gap:6px;position:fixed;left:50%;transform:translateX(-50%);
  top:calc(env(safe-area-inset-top,0px) + 6px);z-index:900;box-sizing:border-box;max-width:calc(100vw - 24px);
  min-height:36px;padding:0 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;
  background:var(--dsw-specific-menu,var(--dsw-alias-toast-bg,#fff));color:var(--dsw-alias-label-primary);
  box-shadow:var(--dsw-shadow-lv2,var(--dsw-shadow-lv3));font:inherit;font-size:13px;line-height:18px;font-weight:500;
  white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent
}
html[data-rdsh-device-mode="mobile"]:has([data-sidebar-drawer][data-sidebar-collapsed]) .cw-conn[data-phase="disconnected"]{
  color:var(--dsw-alias-state-warning-primary,#db8730)
}
.cw-conn-icon{display:inline-flex;flex:none;align-items:center}
.cw-conn[data-phase="connecting"] .cw-conn-icon svg{animation:cw-branch-spin 900ms linear infinite}
.cw-conn-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (prefers-reduced-motion:reduce){
  .cw-conn[data-phase="connecting"] .cw-conn-icon svg{animation:none}
}


html[data-rdsh-device-mode="mobile"] [data-goal-bar] > [class*="_bar"]{
  height:auto!important;min-height:44px!important;padding:4px!important;padding-left:12px!important;box-sizing:border-box!important
}
html[data-rdsh-device-mode="mobile"] [data-goal-bar] [class*="_actions"]{gap:2px!important}
html[data-rdsh-device-mode="mobile"] [data-goal-bar] button[class*="_iconBtn"]{
  width:40px!important;height:40px!important;min-width:40px!important;padding:0!important;flex:none
}


html[data-rdsh-device-mode="mobile"] .timeline-dock .timeline-dock-bar{
  height:auto!important;min-height:44px!important;padding:4px!important;padding-left:12px!important;box-sizing:border-box!important
}
html[data-rdsh-device-mode="mobile"] .timeline-dock :is(.timeline-dock-toggle,.timeline-dock-remove){
  width:40px!important;height:40px!important;min-width:40px!important;flex:none
}
html[data-rdsh-device-mode="mobile"] .timeline-task-tree .timeline-disclosure{
  width:40px!important;height:40px!important;min-width:40px!important;flex:none
}
html[data-rdsh-device-mode="mobile"] .cw-collapse{width:40px!important;height:40px!important;min-width:40px!important;flex:none}
html[data-rdsh-device-mode="mobile"] .cw-tab{min-height:44px!important}



html[data-rdsh-device-mode="mobile"] [data-composer-card] [class*="_modes"] button[class*="_trigger"]{
  height:40px!important;min-height:40px!important;min-width:44px!important;padding:0 8px!important;box-sizing:border-box!important;flex:none
}
html[data-rdsh-device-mode="mobile"] [data-composer-card] [class*="_modes"] button[class*="_trigger"] [class*="_triggerIcon"] svg{
  width:20px!important;height:20px!important
}


html[data-rdsh-device-mode="mobile"] [data-composer-card] [class*="_trailing"] button[class*="_primary"][data-sending],
html[data-rdsh-device-mode="mobile"] [data-composer-card] [class*="_trailing"] button[class*="_primary"][data-sending]:is(:hover,:active,:focus-visible){
  background:transparent!important;background-color:transparent!important;box-shadow:none!important;border:0!important;
  color:var(--dsw-alias-label-secondary,#666)!important;opacity:1!important
}
    @media(max-width:767px){
      html body :is(div[data-clock],[data-dsh-easyrewrite=user] div:has(>span.dbe-time)){
        --cw-action:clamp(24px,calc(12vw - 20px),36px);--cw-meta:13px;
        flex-wrap:nowrap!important;align-items:center!important;gap:0!important;min-width:0;max-width:100%;white-space:nowrap!important;
        overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;
      }
      html body :is(div[data-clock],[data-dsh-easyrewrite=user] div:has(>span.dbe-time))::-webkit-scrollbar{display:none}
      html body :is(div[data-clock],[data-dsh-easyrewrite=user] div:has(>span.dbe-time)) :is(button:not([data-dsh-turn-rate]),.dbe-pager-btn):not([data-dsh-easyrewrite$="capsule"] button):not([role=dialog] button){
        display:inline-flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;
        min-width:var(--cw-action)!important;width:var(--cw-action)!important;flex:0 0 var(--cw-action)!important;height:40px!important;padding:0!important;margin:0!important;
      }
      html body :is(div[data-clock],[data-dsh-easyrewrite=user] div:has(>span.dbe-time)) button:not([data-dsh-turn-rate]) svg:not([data-dsh-easyrewrite$="capsule"] svg){width:16px!important;height:16px!important;flex:none!important}
      html body div[data-clock] :is([class*="_endInfo"],[data-dsh-easyrewrite=version-pager]){flex:none!important;align-items:center!important;gap:0!important;margin:0!important;padding:0!important}
      html body div[data-clock] [class*="_endInfo"]{gap:8px!important;margin-inline-start:4px!important}
      html body div[data-clock] .dqs-rate-seat button[data-dsh-turn-rate]{margin:0!important;padding:0!important;min-width:0!important;width:auto!important;height:40px!important}
      html body :is(div[data-clock],[data-dsh-easyrewrite=user] div:has(>span.dbe-time)) :is(.dbe-time,[class*="_timeStart"],[class*="_timeEnd"],.dqs-phone-cost,.dqs-phone-cost *,[data-dsh-easyrewrite=version-pager]>span:not([data-dsh-easyrewrite])){
        font:400 var(--cw-meta)/20px system-ui,sans-serif!important;color:var(--dsw-alias-label-tertiary)!important;letter-spacing:0!important;font-variant-numeric:tabular-nums!important;white-space:nowrap!important;margin:0!important;padding:0!important;
      }
      html body :is(div[data-clock],[data-dsh-easyrewrite=user] div:has(>span.dbe-time)) span[data-cw-clock][data-cw-clock]{display:inline-flex!important;align-items:center;font-size:0!important;flex:none!important}
      span[data-cw-clock]::after{content:attr(data-cw-clock);font-size:var(--cw-meta)!important;line-height:20px}
    }
    @media(max-width:389px){span[data-cw-clock][data-cw-short]::after{content:attr(data-cw-short)}}
    @media(max-width:359px){
      html body :is(div[data-clock],[data-dsh-easyrewrite=user] div:has(>span.dbe-time)){--cw-meta:11px;--cw-action:24px}
      html body div[data-clock] [class*="_endInfo"]{gap:5px!important;margin-inline-start:0!important}
    }
    @media (pointer:coarse),(hover:none){
      [data-chat-flow] :is([data-clock=start],[data-clock=end]),[data-chat-flow] :is([data-clock=start],[data-clock=end]) :not(input,textarea,[contenteditable]){-webkit-touch-callout:none!important;-webkit-user-select:none!important;user-select:none!important}
      [data-chat-flow] [data-clock=end] .dqs-rate-seat button[data-dsh-turn-rate], [data-chat-flow] [data-clock=end] .dqs-rate-seat{background:transparent!important;box-shadow:none!important;text-shadow:none!important;-webkit-tap-highlight-color:transparent;color:var(--dsw-alias-label-tertiary)!important}
      [data-chat-flow] [data-clock=end] button[data-dsh-turn-rate]:active{opacity:.64}
    }`;
    }
    let drag=null,block=null;
    function start(e){const btn=e.target.closest?.(jump+'>button');if(!prefs.drag||!btn||!e.isPrimary||e.button!==0)return;drag={btn,x:e.clientX,y:e.clientY,lift:prefs.lift,box:btn.parentElement.getBoundingClientRect(),id:e.pointerId};}
    function move(e){if(!drag||drag.id!==e.pointerId)return;const {x,y,box,btn,lift}=drag;if(!drag.moved&&Math.hypot(e.clientX-x,e.clientY-y)<6)return;drag.moved=true;btn.setPointerCapture?.(e.pointerId);drag.next={jump:'free',x:Math.round(num((e.clientX-box.left-prefs.size/2)/Math.max(1,box.width-prefs.size)*100,0,100)),lift:Math.round(num(lift+y-e.clientY,0,160))};btn.style.transform=`translate(${e.clientX-x}px,${e.clientY-y}px)`;}
    function end(e){if(!drag||drag.id!==e.pointerId)return;const {btn,next}=drag;drag=null;if(next){btn.style.removeProperty('transform');if(e.type==='pointerup'){block=btn;setTimeout(()=>block=null,350);change(next)}}}
    let raf=0,replaying=false;
    function interrupt(){cancelAnimationFrame(raf);raf=0}
    function onActionRow(e){
      const el=e.target?.nodeType===3?e.target.parentElement:e.target;
      return el?.closest?.('[data-chat-flow] :is([data-clock=start],[data-clock=end])')&&!el.closest('input,textarea,[contenteditable],[role=textbox]')&&matchMedia('(pointer:coarse),(hover:none)').matches;
    }
    function selectstart(e){
      if(onActionRow(e)){e.preventDefault();return}
      if(!document.documentElement.matches('[data-rdsh-device-mode=mobile]')||e.target.closest?.('input,textarea,[contenteditable=true],[contenteditable=plaintext-only]'))return;
      if(e.target.closest?.('.cw-strip,.timeline-dock,[data-goal-bar],[data-composer-dock],.cw-voice-hud,[data-composer-placeholder],button,[role=tab],[role=menuitem]'))e.preventDefault();
    }
    function contextmenu(e){
      if(onActionRow(e)){e.preventDefault();return}
      if(!document.documentElement.hasAttribute('data-rdsh-pwa-motion')||e.target.closest?.('input,textarea,select,[contenteditable=true],[contenteditable=plaintext-only],[role=textbox]'))return;
      const selection=window.getSelection();if(selection&&!selection.isCollapsed&&selection.containsNode(e.target,true))return;
      e.preventDefault();
    }
    function suppress(e){
      if(block&&block.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();block=null;return}
      if(replaying||document.documentElement.dataset.rdshPwaMotion!=='standard')return;
      const btn=e.target.closest?.(jump+'>button');if(!btn)return;
      const flow=btn.closest(jump)?.parentElement?.querySelector('[data-chat-flow]');
      const inner=flow?.parentElement,list=inner&&inner.scrollHeight>inner.clientHeight+1&&/auto|scroll/.test(getComputedStyle(inner).overflowY)?inner:flow?.closest('[data-conversation-scroll]')||inner;
      if(!list||list.scrollHeight-list.clientHeight-list.scrollTop<8)return;
      e.preventDefault();e.stopImmediatePropagation();interrupt();
      const from=list.scrollTop,duration=num(300+Math.sqrt(list.scrollHeight-list.clientHeight-from)*3.6,320,620);
      let begin;
      function frame(now){
        if(!list.isConnected||!list.clientHeight||document.hidden){interrupt();return}
        begin??=now;
        const t=num((now-begin)/duration,0,1),bottom=list.scrollHeight-list.clientHeight;
        if(t<1&&bottom-list.scrollTop>3){
          list.scrollTop=from+(bottom-from)*t*t*(3-2*t);raf=requestAnimationFrame(frame);return;
        }
        raf=0;list.scrollTop=bottom;
        if(btn.isConnected){replaying=true;try{btn.click()}finally{replaying=false}}
      }
      raf=requestAnimationFrame(frame);
    }
    function sync(e){if(e.key===key||e.key===null){prefs=read();listeners.forEach(f=>f())}}
    // The Codex dock's own tooltip is limited to truncated labels.
    let hinted;
    function clearHint(){if(hinted&&hinted.el.title===hinted.label)hinted.el.removeAttribute('title');hinted=null}
    function showHint(e){
      if(e.pointerType!=='mouse')return;
      const el=e.target.closest?.('button[data-codex-stat]');
      if(el===hinted?.el)return;
      clearHint();
      if(!el||el.hasAttribute('title')||el.scrollWidth>el.clientWidth+1||el.getAttribute('aria-expanded')==='true')return;
      const label=el.getAttribute('aria-label');if(label){el.title=label;hinted={el,label}}
    }
    const events={pointerover:showHint,pointerdown:e=>{clearHint();interrupt();start(e)},wheel:interrupt,touchstart:interrupt,keydown:interrupt,selectstart,contextmenu,pointermove:move,pointerup:end,pointercancel:end,click:suppress,storage:sync};for(const [k,v]of Object.entries(events))window.addEventListener(k,v,true);paint();const off=sub(paint);
    return ()=>{stopClocks();clearHint();interrupt();off();style.remove();for(const [k,v]of Object.entries(events))window.removeEventListener(k,v,true)};
  }
  return {inject:['slots'],apply(ctx){
    ctx.effect(()=>installMobileSettings(ctx));
    ctx.inject(['uiSession'],scope=>scope.effect(()=>installSwitchFocus(scope.uiSession.adapter.current)));
    ctx.inject(['sessions'],(scope)=>{scope.effect(()=>{queueSessions=scope.sessions;return ()=>{if(queueSessions===scope.sessions)queueSessions=null}});scope.effect(()=>installBranch(scope));scope.inject(['remote','remote.session'],api=>api.effect(()=>installResume(api)))});ctx.effect(install);ctx.effect(installInteractionGuards);ctx.effect(installReconnectNotice);ctx.effect(cwbBrandsInstall);ctx.effect(()=>cwbBrandSlot(ctx));for(const [name,id,component] of [['shell.overlay','compact-pins',Pins],['shell.overlay','compact-branch-note',BranchNote],['conversation.composer.dock','compact-task-controls',Dock],['settings.section','compact-workbench',Settings],['settings.section.icon','compact-workbench',()=>icon('IconSettingsOutlineRegular','M2 4h12M2 8h12M2 12h12')]])ctx.slots.inject(name,()=>ctx.slots.register({name,id,order:name==='settings.section'?690:10,label:'界面增强'},component));}};
}});
