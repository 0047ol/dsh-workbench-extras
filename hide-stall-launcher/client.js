window.__ModuleLoader__.load({
  id: '@local/hide-stall-launcher',
  factory() {
    function HiddenStallLauncher() { return null; }
    return {inject: ['slots'], apply(ctx) {
      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay', id: 'experimental-inspector.launcher', priority: -100,
      }, HiddenStallLauncher));
    }};
  },
});
