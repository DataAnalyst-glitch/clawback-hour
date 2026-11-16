// inclusive-ui R2.1, R2.7, R2.8, R2.9, R1.7 (task 3.4): the Read aloud button. Presentational: it never touches speech.
// While reading, the label changes to the stop label. When the phone cannot read aloud, nothing is drawn.
import { Button } from './button';
import { SpeakerIcon } from './icons/speaker-icon';
import { StopIcon } from './icons/stop-icon';

export function ReadAloudButton({
  state,
  labels,
  onRead,
  onStop,
}: {
  readonly state: 'idle' | 'reading' | 'no-voice' | 'unsupported';
  readonly labels: { readonly read: string; readonly stop: string };
  readonly onRead: () => void;
  readonly onStop: () => void;
}) {
  if (state === 'unsupported') return null;
  if (state === 'reading') {
    return (
      <Button variant="secondary" onClick={onStop} icon={<StopIcon size={20} />}>
        {labels.stop}
      </Button>
    );
  }
  return (
    <Button variant="secondary" onClick={onRead} icon={<SpeakerIcon size={20} />}>
      {labels.read}
    </Button>
  );
}
