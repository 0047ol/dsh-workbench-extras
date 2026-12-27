window.__ModuleLoader__.load({
  id:'@local/sidebar-pin-memory',
  factory(){
    const key='dsh.local.panelPins.v1';
    function decode(raw){
      try {
        const value=JSON.parse(raw);
        if(Array.isArray(value))return new Set(value.filter(v=>typeof v==='string' && v.length && v.length<=256 && v!=='plugins'));
      }catch{}
      return null;
    }
    return {inject:['slots'],apply(ctx){
      ctx.effect(()=>{
        let active,off,restoring=false;
        function save(){
          if(restoring || !active)return;
          try {localStorage.setItem(key,JSON.stringify(active.hooks.entryPins.getSnapshot()))}catch{}
        }
        function restore(ids){
          if(!active || !ids)return;
          restoring=true;
          try {
            const prev=new Set(active.hooks.entryPins.getSnapshot());
            for(const id of prev)if(!ids.has(id))active.setPinned(id,true);
            for(const id of ids)if(!prev.has(id))active.setPinned(id,false);
          }finally{restoring=false}
        }
        function attach(){
          const entry=ctx.slots.entriesOfSlot('sidebar').find(e=>e.locale==='sidebar' && typeof e.inject==='function');
          const next=entry?.inject();
          if(active?.hooks.entryPins===next?.hooks?.entryPins)return;
          off?.();off=undefined;active=undefined;
          if(!next?.hooks?.entryPins?.subscribe || typeof next.setPinned!=='function')return;
          active=next;
          let stored;
          try{stored=decode(localStorage.getItem(key))}catch{}
          if(stored)restore(stored);else if(next.hooks.entryPins.getSnapshot().length)save();
          off=next.hooks.entryPins.subscribe(save);
        }
        const sync=e=>{if(e.key===key && e.storageArea===localStorage)restore(decode(e.newValue))};
        const unsub=ctx.slots.subscribe('sidebar',attach);
        window.addEventListener('storage',sync);attach();
        return ()=>{unsub();off?.();window.removeEventListener('storage',sync)};
      });
    }};
  }
});
