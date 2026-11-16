// inclusive-ui R2.8: two overlapping rounded squares. Beside Copy this message.
import { IconBase, type IconProps } from '../icon-base';

export function CopyIcon({ size }: IconProps) {
  return (
    <IconBase {...(size === undefined ? {} : { size })}>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </IconBase>
  );
}
