import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';

/**
 * CloudCLI live: the box of the visible viewport, so a fixed overlay can sit
 * above the iOS keyboard. `fixed inset-0` keeps the full layout height there,
 * and the dialog's input and buttons end up behind the keyboard.
 */
export function useVisualViewportBox(active: boolean): CSSProperties | undefined {
  const [box, setBox] = useState<CSSProperties | undefined>(undefined);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!active || !viewport) {
      setBox(undefined);
      return undefined;
    }
    const update = () => {
      setBox({ top: viewport.offsetTop, height: viewport.height, bottom: 'auto' });
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, [active]);

  return box;
}
