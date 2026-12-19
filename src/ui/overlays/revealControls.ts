// The open reveal tray registers its controls here so the keyboard (Space) and the store can drive it.
export interface RevealControls {
  /** Space: skip the scan, reveal everything, or collect, whichever comes next. */
  advance(): void;
}
let current: RevealControls | null = null;
export const setRevealControls = (c: RevealControls | null): void => {
  current = c;
};
export const revealControls = (): RevealControls | null => current;

/** Keep focal particles and rays coloured. Desaturate other sibling branches, never an ancestor that would also desaturate the focal card. */
export function isolateRevealCard(card: HTMLElement): () => void {
  const muted: Element[] = [];
  let branch: Element = card;
  while (branch.parentElement) {
    for (const sibling of branch.parentElement.children) {
      if (sibling === branch || sibling.matches('[data-layer="top"], .spotlight-rays')) continue;
      sibling.classList.add('reveal-muted');
      muted.push(sibling);
    }
    branch = branch.parentElement;
    if (branch.classList.contains('stage')) break;
  }
  return () => muted.forEach((el) => el.classList.remove('reveal-muted'));
}

/** Web Animations needs the resolved easing, rather than a CSS var() expression. */
export const revealEase = (el: Element, token: string): string =>
  getComputedStyle(el).getPropertyValue(token).trim();
