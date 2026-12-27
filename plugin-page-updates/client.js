window.__ModuleLoader__.load({
  id: '@local/plugin-page-updates',
  factory() {
    const successTTL = 15 * 60_000;
    const failureTTL = 2 * 60_000;

    function eligible(pkg) {
      // The Host already excludes non-registry installs. Require the matching
      // profile dependency spec too; never forward a spec, source, or path.
      return pkg.update === 'registry' && pkg.installed === true && pkg.official === false
        && pkg.availability === 'profile' && typeof pkg.version === 'string'
        && typeof pkg.name === 'string' && /^(?:@[\w.-]+\/)?[\w.-]+$/.test(pkg.name)
        && !pkg.name.startsWith('@local/') && typeof pkg.source === 'string'
        && pkg.source.startsWith(pkg.name + '@')
        && /^[\w.*^~<>=| +\-]+$/.test(pkg.source.slice(pkg.name.length + 1));
    }

    function due(check, version, now) {
      if (!check) return true;
      if (check.phase !== 'done') return false;
      const listed = check.list.status === 'listed';
      if (listed && check.list.installed !== version) return true;
      const age = now - check.checkedAt;
      return age < 0 || age >= (listed ? successTTL : failureTTL);
    }

    function* observe(ctx) {
      // rc.4's main/plugins registration returns the existing navigation
      // instance from create(). Never replace the entry or mutate its store.
      const entry = ctx.slots.entries('main').find(e => e.options.key === 'plugins');
      if (entry?.locale !== 'pluginManager' || !entry.children?.['plugins.tab']) return;
      const nav = entry.store?.create?.();
      const face = entry.inject?.();
      const manager = face?.hooks?.pluginManager;
      const panel = ctx.layout.panelInfo;
      if (typeof face?.checkVersions !== 'function' || [nav, manager, panel].some(s =>
        typeof s?.subscribe !== 'function' || typeof s?.getSnapshot !== 'function')) return;

      let disposed = false;
      let queued = false;
      const attempted = new Map();
      function tick() {
        queued = false;
        if (disposed) return;
        const { tab, view } = nav.getSnapshot();
        if (panel.getSnapshot().activePanelId !== 'plugins' || tab !== 'installed' || view.kind !== 'list') {
          attempted.clear();
          return;
        }
        const state = manager.getSnapshot();
        if (state.status !== 'ready' || state.refreshProgress || state.refreshStatus === 'refreshing'
          || state.update?.phase === 'running' || state.busy.length || state.install.open
          || Object.values(state.versions).some(check => check.phase === 'checking')) return;
        const now = Date.now();
        for (const pkg of state.packages) {
          if (!eligible(pkg) || attempted.get(pkg.name) === pkg.version) continue;
          if (!due(state.versions[pkg.name], pkg.version, now)) continue;
          attempted.set(pkg.name, pkg.version);
          // The native action publishes checking -> done. That notification
          // drives the next item, so there is no poll or parallel batch.
          face.checkVersions(pkg.name);
          break;
        }
      }
      function schedule() {
        if (queued || disposed) return;
        queued = true;
        queueMicrotask(tick); // coalesce openBundle's selectPanel + setTab + setView
      }
      yield panel.subscribe(schedule);
      yield nav.subscribe(schedule);
      yield manager.subscribe(schedule);
      yield () => { disposed = true; };
      schedule();
    }

    return {
      inject: ['slots', 'layout', 'remoteAccess'],
      apply(ctx) {
        ctx.remoteAccess.whenAccess('pluginManager/listVersions', () =>
          ctx.slots.inject('plugins.tab', () => observe(ctx)));
      },
    };
  },
});
