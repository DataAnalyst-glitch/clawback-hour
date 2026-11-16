// inclusive-ui R2.8: a circle with one meridian. Beside Report online.
import { IconBase, type IconProps } from '../icon-base';

export function GlobeIcon({ size }: IconProps) {
  return (
    <IconBase {...(size === undefined ? {} : { size })}>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
    </IconBase>
  );
}
