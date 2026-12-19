import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** Keep the panel inside the scaled scene. A nested detail returns focus to the item that opened it. */
export function DialogLayer({
  name,
  children,
  onDismiss,
}: {
  name: string;
  children: ReactNode;
  onDismiss?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const layer = ref.current!;
    const trigger = document.activeElement;
    layer.focus({ preventScroll: true });
    function trap(event: KeyboardEvent) {
      if (event.key !== 'Tab' || Array.from(document.querySelectorAll('.dialog-layer')).at(-1) !== layer)
        return;
      const items = Array.from(
        layer.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],[tabindex="0"]'),
      ).filter((e) => e.tabIndex >= 0 && e.getClientRects().length);
      const current = items.indexOf(document.activeElement as HTMLElement);
      if (current === -1 || (event.shiftKey ? current === 0 : current === items.length - 1)) {
        event.preventDefault();
        (items[event.shiftKey ? items.length - 1 : 0] ?? layer).focus();
      }
    }
    document.addEventListener('keydown', trap);
    return () => {
      document.removeEventListener('keydown', trap);
      if (
        trigger instanceof HTMLElement &&
        trigger.isConnected &&
        (layer.contains(document.activeElement) || document.activeElement === document.body)
      )
        trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div
      ref={ref}
      className="dialog-layer"
      data-panel={name}
      role="dialog"
      aria-modal="true"
      aria-label={name}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && onDismiss) {
          e.preventDefault();
          e.stopPropagation();
          onDismiss();
        }
      }}
    >
      {children}
    </div>
  );
}
