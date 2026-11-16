// inclusive-ui R2.8: a rounded square. Beside Stop reading.
import { IconBase, type IconProps } from '../icon-base';

export function StopIcon({ size }: IconProps) {
  return (
    <IconBase {...(size === undefined ? {} : { size })}>
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </IconBase>
  );
}
