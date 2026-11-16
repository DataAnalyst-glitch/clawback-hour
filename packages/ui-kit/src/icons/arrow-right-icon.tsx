// inclusive-ui R2.8: a right arrow. Beside the main next action.
import { IconBase, type IconProps } from '../icon-base';

export function ArrowRightIcon({ size }: IconProps) {
  return (
    <IconBase {...(size === undefined ? {} : { size })}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </IconBase>
  );
}
