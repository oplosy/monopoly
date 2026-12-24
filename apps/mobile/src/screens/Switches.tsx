import { useAudio, useAudioSettings } from '@deal-city/table-ui/audio';
import { setMotion, useMotionSetting } from '@deal-city/table-ui/motion';
import { TEXT } from '../words';

/** Sound and animations; in the table's menu and in Settings. */
export function Switches() {
  const audio = useAudio();
  const { volume, muted } = useAudioSettings();
  const moving = useMotionSetting() === 'on';
  return (
    <div className="pair">
      <Switch label={TEXT.sound} on={!muted && volume > 0} onToggle={() => audio?.toggleMute()} />
      <Switch label={TEXT.animations} on={moving} onToggle={() => setMotion(moving ? 'off' : 'on')} />
    </div>
  );
}

function Switch({ label, on, onToggle }: { label: string; on: boolean; onToggle(): void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="choice switch" onClick={onToggle}>
      {label}
      <i aria-hidden="true" />
    </button>
  );
}
