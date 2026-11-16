// inclusive-ui R2.8: three dots joined by two lines. Beside Share this message.
import { IconBase, type IconProps } from '../icon-base';

export function ShareIcon({ size }: IconProps) {
  return (
    <IconBase {...(size === undefined ? {} : { size })}>
      <circle cx="6" cy="12" r="2" />
      <circle cx="18" cy="6" r="2" />
      <circle cx="18" cy="18" r="2" />
      <path d="M8 11l8-4M8 13l8 4" />
    </IconBase>
  );
}
