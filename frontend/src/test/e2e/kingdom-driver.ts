/**
 * Browser-test controls for the Bee Kingdom. A normal build never imports this file.
 * The test lands the player at the hive after the decisions, then uses the game's own
 * clear event, summary screen and score save.
 */
if (new URLSearchParams(location.search).has('test-kingdom')) {
  const { KingdomGame } = await import('../../pages/stage/bee-kingdom/kingdom-game.ts');
  // Save the original method so the wrapper can call it with the game's instance.
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const startWorld = KingdomGame.prototype.startWorld;
  let reachHive: (() => void) | undefined;
  KingdomGame.prototype.startWorld = function (world) {
    startWorld.call(this, world);
    reachHive = () => {
      for (const creature of this.creatures) creature.state = 'gone';
      Object.assign(this.player, { x: this.goal + 4, vx: 0 });
      this.step();
    };
  };
  window.addEventListener('beesafe:test-reach-hive', () => {
    if (!reachHive) throw new Error('Start the world before reaching the hive');
    reachHive();
  });
  document.documentElement.dataset.kingdomDriver = 'ready';
}
