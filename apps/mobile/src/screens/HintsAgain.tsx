import { TEXT } from '../words';

export interface HintsAgainProps {
  /** At least one hint was shown already. */
  anySeen: boolean;
  onReset(): void;
}

export function HintsAgain({ anySeen, onReset }: HintsAgainProps) {
  return (
    <button type="button" className="choice hints-again" disabled={!anySeen} onClick={onReset}>
      {TEXT.screens.hintsAgain}
    </button>
  );
}
