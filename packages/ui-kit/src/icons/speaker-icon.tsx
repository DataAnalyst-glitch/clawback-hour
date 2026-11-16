// inclusive-ui R2.8: a small box with two arcs. Beside Read aloud.
import { IconBase, type IconProps } from '../icon-base';

export function SpeakerIcon({ size }: IconProps) {
  return (
    <IconBase {...(size === undefined ? {} : { size })}>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M16 9a4 4 0 0 1 0 6" />
      <path d="M18.5 6.5a8 8 0 0 1 0 11" />
    </IconBase>
  );
}
