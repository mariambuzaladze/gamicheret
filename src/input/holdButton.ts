/**
 * The one button of the game, for touch, mouse and keyboard. Space and Enter work from
 * anywhere on the page. `end` gets the held time, and `cancelled` if the browser took
 * the finger away from us.
 */
export function holdButton(
  button: HTMLButtonElement,
  on: { start(): void; end(heldSeconds: number, cancelled: boolean): void },
) {
  let held: { since: number; source: string | number } | null = null;
  const seconds = () => (held ? (performance.now() - held.since) / 1000 : 0);

  // Only the finger or key that started the hold can end it.
  function begin(source: string | number) {
    if (held || button.disabled || button.hidden) return;
    held = { since: performance.now(), source };
    on.start();
  }
  function finish(cancelled: boolean) {
    if (!held) return;
    const time = seconds();
    held = null;
    on.end(time, cancelled);
  }

  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    // Keeps the release coming to us even if the finger slides off the button.
    button.setPointerCapture(event.pointerId);
    begin(event.pointerId);
  });
  button.addEventListener('pointerup', (event) => held?.source === event.pointerId && finish(false));
  button.addEventListener('pointercancel', (event) => held?.source === event.pointerId && finish(true));
  // A long press would otherwise open the phone's context menu.
  button.addEventListener('contextmenu', (event) => event.preventDefault());

  const isKey = (event: KeyboardEvent) => event.code === 'Space' || event.code === 'Enter';
  window.addEventListener('keydown', (event) => {
    const other = document.activeElement instanceof HTMLButtonElement && document.activeElement !== button;
    if (!isKey(event) || other || button.hidden) return;
    event.preventDefault();
    if (!event.repeat) begin(event.code);
  });
  window.addEventListener('keyup', (event) => held?.source === event.code && finish(false));

  // If the player leaves the page we never see the release.
  window.addEventListener('blur', () => finish(true));
  document.addEventListener('visibilitychange', () => finish(true));

  return { seconds, isHeld: () => held !== null };
}
