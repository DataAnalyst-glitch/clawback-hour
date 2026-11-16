// hero-path R1.7, R2.3, R2.4: which screen shows. A preview country always shows the preview; an opened case
// in a full-flow country always shows the ritual; otherwise the route decides.
export type Route = 'gate' | 'check' | 'ritual-start';
export type Screen = 'preview' | 'ritual' | Route;

export function chooseScreen(input: {
  readonly fullFlow: boolean;
  readonly opened: boolean;
  readonly route: Route;
}): Screen {
  if (!input.fullFlow) return 'preview';
  if (input.opened) return 'ritual';
  return input.route;
}
