import { useEffect, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
): void {
  useEffect(() => {
    if (!active) return;
    const root = containerRef.current;
    if (!root) return;

    const focusables = () =>
      Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => !el.hasAttribute('disabled') && el.tabIndex !== -1,
      );

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        root.dispatchEvent(new CustomEvent('dialog-escape', { bubbles: true }));
      }
    };

    root.addEventListener('keydown', onKey);
    root.addEventListener('keydown', onEscape);
    const firstFocus = focusables()[0];
    firstFocus?.focus();

    return () => {
      root.removeEventListener('keydown', onKey);
      root.removeEventListener('keydown', onEscape);
    };
  }, [active, containerRef]);
}