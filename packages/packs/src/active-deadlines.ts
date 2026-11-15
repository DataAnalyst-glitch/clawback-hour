import type { Pack, PackDeadline } from './pack-types';
import { isRealDate } from './validate-source';

/**
 * Deadlines whose `effectiveFrom` is on or before `incidentDate` (YYYY-MM-DD).
 * An incident date that is not a real date gives an empty list. A deadline whose own
 * `effectiveFrom` is not a real date is left out (unknown is not "always on").
 */
export function activeDeadlines(pack: Pack, incidentDate: string): readonly PackDeadline[] {
  if (!isRealDate(incidentDate)) return [];
  return pack.deadlines.filter((d) => {
    if (d.effectiveFrom === undefined) return true;
    return isRealDate(d.effectiveFrom) && incidentDate >= d.effectiveFrom;
  });
}
