// judge-board R5.2 to R5.5 (task 5.1): the eight Coven agents of docs/COVEN.md and the seven repo paths of
// "How Kiro built this". Pictures are the drawings in docs/brand/coven, imported as URLs.
import countArchitect from '../../../../docs/brand/coven/count-architect.svg?url';
import crystalBall from '../../../../docs/brand/coven/crystal-ball.svg?url';
import ghostScribe from '../../../../docs/brand/coven/ghost-scribe.svg?url';
import grimJudge from '../../../../docs/brand/coven/grim-judge.svg?url';
import nightJanitor from '../../../../docs/brand/coven/night-janitor.svg?url';
import nightWatch from '../../../../docs/brand/coven/night-watch.svg?url';
import pumpkinSmith from '../../../../docs/brand/coven/pumpkin-smith.svg?url';
import webWeaver from '../../../../docs/brand/coven/web-weaver.svg?url';

export interface CovenAgent {
  readonly id: string;
  readonly name: string;
  readonly roleKey: string;
  readonly picture: string;
}

function agent(id: string, picture: string): CovenAgent {
  return {
    id,
    name: `${id.charAt(0).toUpperCase()}${id.slice(1)}`,
    roleKey: `judge.coven.role.${id}`,
    picture,
  };
}

export const COVEN: readonly CovenAgent[] = [
  agent('pumpkin-smith', pumpkinSmith),
  agent('web-weaver', webWeaver),
  agent('night-watch', nightWatch),
  agent('count-architect', countArchitect),
  agent('grim-judge', grimJudge),
  agent('crystal-ball', crystalBall),
  agent('night-janitor', nightJanitor),
  agent('ghost-scribe', ghostScribe),
];

export interface KiroFact {
  readonly path: string;
  readonly labelKey: string;
}

export const KIRO_FACTS: readonly KiroFact[] = [
  { path: '.kiro/specs/', labelKey: 'judge.coven.how.specs' },
  { path: '.kiro/steering/', labelKey: 'judge.coven.how.steering' },
  { path: '.kiro/hooks/', labelKey: 'judge.coven.how.hooks' },
  { path: '.kiro/agents/', labelKey: 'judge.coven.how.agents' },
  { path: 'mcp/pack-validator', labelKey: 'judge.coven.how.mcp' },
  { path: '.kiro/settings/mcp.json', labelKey: 'judge.coven.how.mcpConfig' },
  { path: '.kiro/workflows/clawback-feature-pipeline.md', labelKey: 'judge.coven.how.workflow' },
];
