// ui-final-polish R1.4: a house outline. Beside Home in the top bar.
import { IconBase, type IconProps } from '../icon-base';

export function HomeIcon({ size }: IconProps) {
  return (
    <IconBase {...(size === undefined ? {} : { size })}>
      <path d="M4 11l8-7 8 7M6 10v9h12v-9M10 19v-5h4v5" />
    </IconBase>
  );
}
