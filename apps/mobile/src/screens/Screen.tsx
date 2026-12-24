import type { ReactNode } from 'react';
import { useBack } from '../back';
import { TEXT } from '../words';
import './screens.css';

/** A full page away from the table, with the way back at the top. */
export function Screen({ title, onBack, children }: { title: string; onBack(): void; children: ReactNode }) {
  useBack(onBack);
  return (
    <main className="screen">
      <header>
        <button type="button" className="choice quiet" onClick={onBack}>
          {TEXT.back}
        </button>
        <h1>{title}</h1>
      </header>
      <div className="screen-body">{children}</div>
    </main>
  );
}
