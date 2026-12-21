// Before every test file of the app: Testing Library's matchers (toBeInTheDocument…), the fake API (MSW), what
// jsdom lacks, and a clean page, storage and player ID after each test.
import type {} from '@testing-library/jest-dom/vitest';
import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup, configure } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { afterAll, afterEach, beforeAll, expect } from 'vitest';
import { server } from './server.ts';

/* Not by importing jest-dom/vitest: on Windows, in a terminal whose folder starts with c: and not C:, that import gets a
   second copy of Vitest, and the matchers are missing from the tests' own expect */
expect.extend(matchers);

/* A page loads its code and its data before it shows (lazy routes); on a busy machine that takes more than the
   default second of findBy… and waitFor, and the first test of a page's file also waits for its code to be built */
configure({ asyncUtilTimeout: 10_000 });

/* jsdom does no layout, so it has no ResizeObserver; one that never reports a change is what it would see */
class NoResizeObserver implements ResizeObserver {
  observe(): void {
    /* nothing ever resizes */
  }
  unobserve(): void {
    /* nothing to stop */
  }
  disconnect(): void {
    /* nothing to stop */
  }
}
globalThis.ResizeObserver = NoResizeObserver;
/* Nor scrolling: the page is never scrolled, so these have nothing to do */
Element.prototype.scrollIntoView = function scrollIntoView() {
  /* no layout, nothing to scroll */
};
window.scrollTo = function scrollTo() {
  /* no layout, nothing to scroll */
};
Element.prototype.scrollTo = function scrollTo() {
  /* no layout, nothing to scroll */
};

/* Nor pointer capture: no real pointer moves, so there is nothing to hold */
Element.prototype.setPointerCapture = function setPointerCapture() {
  /* no pointer to hold */
};

/* Nor animations from script (Element.animate): no frames are painted, so one that ends at once is what it would see */
Element.prototype.animate = function animate() {
  const animation = new EventTarget() as Animation;
  queueMicrotask(() => animation.dispatchEvent(new Event('finish')));
  return animation;
};

/* Motion (stage 1) would take the animate() above for a real one, and also needs the Animation class, which jsdom does
   not have: with manual timing it animates from script instead, and with its animations skipped each one ends at once,
   as the one above */
MotionGlobalConfig.useManualTiming = true;
MotionGlobalConfig.skipAnimations = true;

/* Nor a canvas to draw on (its getContext() only says so): as a browser without one, it gives none, and the
   pages draw nothing. What they draw is tested in Playwright */
HTMLCanvasElement.prototype.getContext = function getContext() {
  return null;
};

/* Nor a modal <dialog>: open and close it, and say it closed, as a browser does. What only a browser does (the
   page behind it made inert, Escape) is tested in Playwright */
HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
  if (!this.open) return;
  this.open = false;
  this.dispatchEvent(new Event('close'));
};

/* A request with no handler is a mistake in the test, not a request to the internet */
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
  localStorage.clear();
  document.head.querySelectorAll('[data-page-style]').forEach((element) => {
    element.remove();
  });
});
afterAll(() => {
  server.close();
});
