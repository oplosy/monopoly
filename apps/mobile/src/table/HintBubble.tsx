import type { HintId } from '../hints';
import { TEXT } from '../words';

/** One short hint. It never has to be answered: playing on puts it away too. */
export function HintBubble({ id, onSeen, onSkip }: { id: HintId; onSeen(): void; onSkip(): void }) {
  return (
    <div className="hint" role="note">
      <p>{TEXT.hints[id]}</p>
      <div>
        <button type="button" className="option" onClick={onSeen}>
          {TEXT.hints.gotIt}
        </button>
        <button type="button" className="option skip" onClick={onSkip}>
          {TEXT.hints.skip}
        </button>
      </div>
    </div>
  );
}
