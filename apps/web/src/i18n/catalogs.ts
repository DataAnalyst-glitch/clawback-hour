// The two shipped catalogs (en, te). Hindi is Tier 2 (D8). The Telugu text is an AI draft, native review pending (T-162).
import en from '../../locales/en.json';
import te from '../../locales/te.json';
import type { Catalog, Catalogs } from './translate';

const EN: Catalog = en;
const TE: Catalog = te;

export const CATALOGS: Catalogs = { en: EN, te: TE };
