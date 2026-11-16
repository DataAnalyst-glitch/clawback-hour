// hero-path R1.7, R2.3, R2.4, R3.1: which screen shows. A preview country always shows the preview; an opened case
// in a full-flow country shows the ritual, or the case card, packet or seal once the case is bound; otherwise the
// route decides. A case route with no opened case falls back to the Gate.
export type Route = 'gate' | 'check' | 'ritual-start' | 'card' | 'packet' | 'seal';
export type Screen = 'preview' | 'ritual' | Route;

function isCaseRoute(route: Route): boolean {
  return route === 'card' || route === 'packet' || route === 'seal';
}

export function chooseScreen(input: {
  readonly fullFlow: boolean;
  readonly opened: boolean;
  readonly bound?: boolean;
  readonly route: Route;
}): Screen {
  if (!input.fullFlow) return 'preview';
  if (input.opened) {
    return input.bound === true && isCaseRoute(input.route) ? input.route : 'ritual';
  }
  return isCaseRoute(input.route) ? 'gate' : input.route;
}
