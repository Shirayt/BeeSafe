import { useInsertionEffect } from 'react';

/**
 * Puts the page's stylesheets in <head> while the page is shown, and takes them out when it goes, as each HTML
 * page of the old site had only its own. Their CSS is written per page and clashes between pages, so they cannot
 * all be loaded at once (docs/fullstack-plan.md, phase 6).
 *
 * `sheets` must be the same array on every render (a constant in the page's module): a new array puts them in
 * again. useInsertionEffect runs before the page is painted, so it never shows without its styles.
 */
export function usePageStyles(sheets: readonly string[]): void {
  useInsertionEffect(() => {
    const elements = sheets.map((css) => {
      const element = document.createElement('style');
      element.dataset.pageStyle = '';
      element.textContent = css;
      return element;
    });
    document.head.append(...elements);
    return () => {
      for (const element of elements) element.remove();
    };
  }, [sheets]);
}
