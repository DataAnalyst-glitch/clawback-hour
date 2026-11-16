// inclusive-ui R2.8, R5.5: a crescent. Decorative, shell header only.
import { IconBase, type IconProps } from '../icon-base';

export function MoonIcon({ size }: IconProps) {
  return (
    <IconBase {...(size === undefined ? {} : { size })}>
      <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />
    </IconBase>
  );
}
