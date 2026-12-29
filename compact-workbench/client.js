window.__ModuleLoader__.load({id:'@local/compact-workbench',factory(require){
  const R=require('react'),h=R.createElement,portal=require('react-dom').createPortal,P=require('@deepseek-ai/dsh-client-ui-primitives');
  const key='compact-workbench.v1',defaults={pins:[],pin:true,timeline:'auto',goal:'compact',jump:'center',drag:true,x:50,lift:0,size:34,opacity:100,delay:3,taskOrder:'done-last',branchNotice:true};
  const num=(n,min,max)=>Math.max(min,Math.min(max,n));
  function read(){try{const d=JSON.parse(localStorage.getItem(key));for(const k of ['goal','timeline'])if(d?.[k]==='icon')d[k]='compact';return {...defaults,...d,pins:Array.isArray(d?.pins)?d.pins.filter(x=>typeof x==='string'):[]}}catch{return defaults}}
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
      ?h('span',{key:'icon',className:'cw-branch-spin','aria-hidden':true})
      :h('span',{key:'icon',className:'cw-branch-warn','aria-hidden':true},icon('IconWarningOutlineRegular','M8 1.6 14.4 13H1.6L8 1.6M8 6v3.4M8 11.1v.4'));
    return portal(h('div',{className:'cw-branch-note',role:'status','aria-live':'polite'},lead,
      h('span',{key:'text',className:'cw-branch-text'},text),
      note.kind==='uncertain'&&h('button',{key:'ok',type:'button',className:'cw-branch-dismiss',onClick:()=>note.onDismiss?.()},'知道了')),document.body);
  }
  function Settings(){
    const d=usePrefs();
    const choice=(k,label,opts)=>h('div',{className:'cw-row'},h('span',null,label),h('div',{className:'cw-choices'},...opts.map(([v,text])=>h('button',{key:String(v),type:'button','aria-pressed':d[k]===v,onClick:()=>change({[k]:v})},text))));
    const slider=(k,label,min,max,unit)=>h('label',{className:'cw-row'},label,h('span',null,h('input',{type:'range',min,max,value:d[k],onChange:e=>change({[k]:+e.target.value})}),' ',d[k]+unit));
    const bar=[['compact','精简'],['native','原样'],['hide','隐藏']];
    const group=(name,hint,...rows)=>h('section',{'aria-label':name},h('h4',null,name),h('p',null,hint),h('div',{className:'cw-group'},...rows));
    return h('div',{className:'cw-page'},h('h3',null,'界面增强'),h('p',null,volatile?'浏览器未能保存，设置仅在本页生效。':'更改立即生效，仅保存在当前浏览器。'),
      group('工作区','图钉显示在侧栏工作区名称旁。最近置顶的排第一，取消后恢复原顺序。',
        choice('pin','显示工作区图钉',[[true,'开启'],[false,'关闭']])),
      group('目标与时间线','精简时合并在输入框上沿。隐藏只影响显示，不会暂停任务。任务列表排序只影响显示顺序。',
        choice('goal','目标',bar),choice('timeline','时间线',[['auto','完成后隐藏'],...bar]),
        d.timeline==='auto'&&slider('delay','时间线完成后延迟隐藏',0,15,' 秒'),
        choice('taskOrder','任务列表顺序',[['original','原顺序'],['done-last','未完成优先'],['newest','最新在前']])),
      group('会话分支','「创建与切换提示」只控制“正在创建分支…”提示；关闭后仍会防重复点击，超时后仍提示核对结果。',
        choice('branchNotice','创建与切换提示',[[true,'开启'],[false,'关闭']])),
      group('回到底部按钮','向上翻阅聊天时，点击输入框上方的圆形向下箭头，即可返回最新消息。',
        choice('jump','按钮位置',[['left','左侧'],['center','居中'],['right','右侧'],['free','自定义'],['hide','隐藏']]),
        d.jump!=='hide'&&h(R.Fragment,null,
          choice('drag','允许拖动按钮',[[true,'开启'],[false,'关闭']]),d.jump==='free'&&slider('x','按钮横向位置',0,100,'%'),
          slider('lift','相对默认位置上移',0,160,' px'),slider('size','按钮直径',28,52,' px'),slider('opacity','按钮不透明度',40,100,'%'))),
      h('button',{className:'cw-reset',type:'button',onClick:()=>change({...defaults,pins:d.pins})},'恢复默认显示设置（保留已置顶的工作区）'));
  }
  function Pins(){
    const d=usePrefs(),[rows,setRows]=R.useState([]);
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
    return rows.map(({id,actions,rank,cls},i)=>{const on=rank>=0,label=on?'取消置顶工作区':'置顶工作区';return portal(tip(label,h('button',{className:cls,type:'button','data-cw-pin':'','aria-pressed':on,'aria-label':label,onPointerDown:e=>e.stopPropagation(),onKeyDown:e=>e.stopPropagation(),onClick:e=>{e.preventDefault();e.stopPropagation();const rest=prefs.pins.filter(x=>x!==id);change({pins:on?rest:[id,...rest]})}},icon(on?'IconPinFillRegular':'IconPinOutlineRegular','M4 2h8l-1 2v4l2 2H3l2-2V4zM8 10v5'))),actions,id+':'+i)});
  }
  function summarize(tree){
    if(!Array.isArray(tree?.tasks))return null;
    const tasks=tree.tasks.filter(t=>t.status!=='retired'),parents=new Set(tasks.map(t=>t.parent));
    const leaves=tasks.filter(t=>!parents.has(t.id));
    const left=leaves.filter(t=>t.status!=='done');
    return {id:tree.id,title:tree.title,total:leaves.length,done:leaves.length-left.length,blocked:left.filter(t=>t.status==='blocked').length,left};
  }
  function Dock({sessionId,useProjection=()=>null}){
    const projection=useProjection('timeline');
    const tree=R.useMemo(()=>summarize(projection?.trees?.find(t=>t.id===projection.activeTreeId)),[projection]);
    const d=usePrefs(),mark=R.useRef(null),[view,setView]=R.useState({}),[expanded,expand]=R.useState(false),[grace,setGrace]=R.useState(null);
    const previous=R.useRef(null);
    const [seat,setSeat]=R.useState(null);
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
      icon('IconChevronUpOutlineRegular','M3 10l5-5 5 5'));
    return h(R.Fragment,null,h('span',{hidden:true,ref:mark}),seat&&!expanded&&(showG||showT)?portal(bar,seat):null,collapse);
  }
  const jump='[class*="_toBottomSlot"]';
  const BRANCH_TIMEOUT=15000;
  const BRANCH_LABELS=new Set(['在新对话中分支','Branch into a new conversation','新しい会話に分岐','Pasar a una nueva conversación','Lancez-vous dans une nouvelle conversation','Verzweigen Sie in ein neues Gespräch','Перейти к новому разговору','Ramifique para uma nova conversa']);
  let branchSeq=0;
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
  function install(){
    const style=document.createElement('style');document.head.append(style);
    function paint(){const d=prefs,x=d.jump==='left'?0:d.jump==='right'?100:d.jump==='free'?num(+d.x,0,100):50;
      const taskTree='.dsh-timeline .timeline-task-tree :is(ul.timeline-tasks,ul.timeline-tasks ul)';
      const order=d.taskOrder==='original'?'':taskTree+`{display:flex!important;flex-direction:${d.taskOrder==='newest'?'column-reverse':'column'};reading-flow:flex-visual}`+taskTree+'>li{flex:none}'+(d.taskOrder==='done-last'?taskTree+'>li:has(>.timeline-task[data-status=done]){order:1}':'');
      style.textContent=`${order}${d.timeline==='auto'?'[data-composer-seat] .timeline-dock:has(.timeline-dock-bar[data-status=done]):not(:has(.cw-collapse,.timeline-dock-remove)){display:none!important}':''}
      [data-cw-fold]{display:none!important}[data-cw-list]{display:flex!important;flex-direction:column}[data-cw-list]>[data-cw-group]{order:var(--cw-order);flex:none}
      [data-cw-pin]{display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border:0;background:none;color:var(--dsw-alias-label-secondary);width:24px;height:24px;flex:none;padding:0}
      [data-cw-pin][aria-pressed=true]{color:var(--dsw-alias-label-caption)}[data-cw-pin][aria-pressed=true]:is(:hover,:focus-visible){color:var(--dsw-alias-label-primary)}[data-cw-group=pinned] [class*=_projectRow]:not(:hover) [class*=_rowActions]:has([data-cw-pin]){opacity:1;visibility:visible;pointer-events:auto}
      [data-cw-group=pinned] [class*=_projectRow]:not(:hover):not(:focus-within) [class*=_rowActions]>:not([data-cw-pin]):not(:has([data-cw-pin])){visibility:hidden}
      [data-cw-group=pinned] [class*=_projectRow] [class*=_rowActions]:has([data-cw-pin]){display:flex!important}
      @media(pointer:coarse){[data-cw-group] [class*=_projectRow] [class*=_rowActions]:has([data-cw-pin]){display:flex!important;visibility:visible;opacity:1}}
      .cw-strip:empty{display:none}.cw-strip{container-type:inline-size;order:-2;align-self:center;max-width:100%;margin:0 auto -12px;flex:none}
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
      .cw-branch-spin{display:inline-block;width:16px;height:16px;box-sizing:border-box;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:cw-branch-spin 900ms linear infinite}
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
      html[data-rdsh-device-mode="mobile"]:not([data-rdsh-keyboard]) header[data-window-drag][data-rdsh-header] [class*="_viewTabs"][data-conversation-tabs] { margin-left: -32px !important; }
      html[data-rdsh-device-mode="mobile"] [data-testid="task-manager-page"]:not([data-rdsh-route-detail="back"]) { padding-top: 0 !important; }
      html[data-rdsh-device-mode="mobile"] [data-testid="task-manager-page"] [data-rdsh-route-heading] > h1 { margin-left: 0 !important; }
      html[data-rdsh-device-mode="mobile"] .dsh-sd-heading [data-rdsh-route-heading] > h1 { margin-left: 0 !important; }
      /* 键盘态（软键盘把竖屏压成短视口时 C 的 landscape 紧凑头会触发）：保留一行页签，但为原生按钮留位、不套双行负 margin */
      html[data-rdsh-keyboard] header[data-window-drag][data-rdsh-header]:has([data-conversation-header-leading]) { height: 40px !important; min-height: 40px !important; padding: 0 !important; background-color: var(--dsw-alias-bg-base) !important; z-index: 40 !important; }
      html[data-rdsh-keyboard] header[data-window-drag][data-rdsh-header]:has([data-conversation-header-leading]) [class*="_tabs"]:has(> [data-conversation-tabs]) { padding-left: 64px !important; background-color: var(--dsw-alias-bg-base) !important; }
      html[data-rdsh-keyboard] header[data-window-drag][data-rdsh-header]:has([data-conversation-header-leading]) [class*="_viewTabs"][data-conversation-tabs] { margin-left: 0 !important; }
      /* 额度统计弹窗窄屏：范围/时间各一行，自定义日期行同排且字号与时间选项一致；仅作用于额度筛选栏 */
      @media (max-width:480px){
        .dqs-an-filters.dqs-an-filters{display:grid;grid-template-columns:max-content minmax(0,1fr);align-items:center;gap:6px}
        .dqs-an-filters.dqs-an-filters>:nth-child(1){grid-column:1;grid-row:1}
        .dqs-an-filters.dqs-an-filters>:nth-child(2){grid-column:2;grid-row:1;min-width:0}
        .dqs-an-filters.dqs-an-filters>:nth-child(3){grid-column:1;grid-row:2}
        .dqs-an-filters.dqs-an-filters>:nth-child(4){grid-column:2;grid-row:2;min-width:0}
        .dqs-an-filters.dqs-an-filters .dqs-seg-btn{padding:3px 6px}
        .dqs-an-filters.dqs-an-filters>.dqs-dates{grid-column:1 / -1;grid-row:3;margin:0;flex-wrap:wrap;gap:6px 8px;min-width:0;font-size:11.5px}
        .dqs-an-filters.dqs-an-filters .dqs-dates input[type=date]{font-size:11.5px !important;line-height:1.4;height:24px;padding:0 4px;box-sizing:border-box;max-width:132px}
        .dqs-an-filters.dqs-an-filters .dqs-dates input[type=date]::-webkit-date-and-time-value{font-size:inherit !important;line-height:inherit;min-height:1.4em;text-align:left}
      }
@media (max-width: 767px) {
  [data-conversation-content]:has([data-dsh-easyrewrite="user-editing"])
    [data-composer-seat] [data-chain-overlay-fallback="conversation.composer"]:not(:has([data-approval-key], [data-question-key], button svg rect[width="10"][height="10"])) {
    display: none !important;
  }
}`;
    }
    let drag=null,block=null;
    function start(e){const btn=e.target.closest?.(jump+'>button');if(!prefs.drag||!btn||!e.isPrimary||e.button!==0)return;drag={btn,x:e.clientX,y:e.clientY,lift:prefs.lift,box:btn.parentElement.getBoundingClientRect(),id:e.pointerId};}
    function move(e){if(!drag||drag.id!==e.pointerId)return;const {x,y,box,btn,lift}=drag;if(!drag.moved&&Math.hypot(e.clientX-x,e.clientY-y)<6)return;drag.moved=true;btn.setPointerCapture?.(e.pointerId);drag.next={jump:'free',x:Math.round(num((e.clientX-box.left-prefs.size/2)/Math.max(1,box.width-prefs.size)*100,0,100)),lift:Math.round(num(lift+y-e.clientY,0,160))};btn.style.transform=`translate(${e.clientX-x}px,${e.clientY-y}px)`;}
    function end(e){if(!drag||drag.id!==e.pointerId)return;const {btn,next}=drag;drag=null;if(next){btn.style.removeProperty('transform');if(e.type==='pointerup'){block=btn;setTimeout(()=>block=null,350);change(next)}}}
    function suppress(e){if(block&&block.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();block=null}}
    function sync(e){if(e.key===key){prefs=read();listeners.forEach(f=>f())}}
    const events={pointerdown:start,pointermove:move,pointerup:end,pointercancel:end,click:suppress,storage:sync};for(const [k,v]of Object.entries(events))window.addEventListener(k,v,true);paint();const off=sub(paint);
    return ()=>{off();style.remove();for(const [k,v]of Object.entries(events))window.removeEventListener(k,v,true)};
  }
  return {inject:['slots'],apply(ctx){ctx.inject(['sessions'],(scope)=>{scope.effect(()=>installBranch(scope))});ctx.effect(install);for(const [name,id,component] of [['shell.overlay','compact-pins',Pins],['shell.overlay','compact-branch-note',BranchNote],['conversation.composer.dock','compact-task-controls',Dock],['settings.section','compact-workbench',Settings],['settings.section.icon','compact-workbench',()=>icon('IconSettingsOutlineRegular','M2 4h12M2 8h12M2 12h12')]])ctx.slots.inject(name,()=>ctx.slots.register({name,id,order:name==='settings.section'?690:10,label:'界面增强'},component));}};
}});
