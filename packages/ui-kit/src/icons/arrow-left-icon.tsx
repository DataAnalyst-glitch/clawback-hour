// inclusive-ui R2.8: a left arrow. Beside Back.
import { IconBase, type IconProps } from '../icon-base';

export function ArrowLeftIcon({ size }: IconProps) {
  return (
    <IconBase {...(size === undefined ? {} : { size })}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </IconBase>
  );
}
