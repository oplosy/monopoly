import { useEffect, useRef, type ReactNode } from 'react';
import { useBack } from '../../back';

/** Taps this soon after a sheet appears were meant for what was there before it. */
const SETTLE_MS = 300;

interface Props {
  label: string;
  /** Closes the sheet. Without it the sheet stays until it is answered. */
  onClose?(): void;
  className?: string;
  children: ReactNode;
}

/** A panel over the table, large enough to read and tap. */
export function Sheet({ label, onClose, className = '', children }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);
  useEffect(() => {
    openedAt.current = Date.now();
    panel.current?.focus();
  }, []);
  useBack(() => onClose?.(), onClose !== undefined);
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div
      className="sheet-backdrop"
      onClickCapture={(e) => {
        if (Date.now() - openedAt.current < SETTLE_MS) e.stopPropagation();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div ref={panel} className={`sheet ${className}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        {children}
      </div>
    </div>
  );
}
