// inclusive-ui R2.8: a tick. Beside Yes, Check, the chosen state and done.
import { IconBase, type IconProps } from '../icon-base';

export function CheckIcon({ size }: IconProps) {
  return (
    <IconBase {...(size === undefined ? {} : { size })}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </IconBase>
  );
}
