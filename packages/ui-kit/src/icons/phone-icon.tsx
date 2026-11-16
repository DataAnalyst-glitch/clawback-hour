// inclusive-ui R2.8: a handset outline. Beside the helpline call.
import { IconBase, type IconProps } from '../icon-base';

export function PhoneIcon({ size }: IconProps) {
  return (
    <IconBase {...(size === undefined ? {} : { size })}>
      <path d="M6 3h3l2 5-2 1.5a10 10 0 0 0 5.5 5.5L16 13l5 2v3a3 3 0 0 1-3 3C10 21 3 14 3 6a3 3 0 0 1 3-3z" />
    </IconBase>
  );
}
