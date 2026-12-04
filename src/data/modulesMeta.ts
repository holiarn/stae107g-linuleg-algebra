import type { ModuleId } from '../hooks/useProgress';

/** Sidebar / overview grouping in STÆ107G curriculum order. */
export type ModuleGroupId = 'curriculum' | 'finalPrep';

export interface ModuleGroup {
  id: ModuleGroupId;
  label: string;
}

export const MODULE_GROUPS: ModuleGroup[] = [
  { id: 'curriculum', label: 'Kennsluefni (Kaflar 1–6)' },
  { id: 'finalPrep', label: 'Lokaprófsþjálfun' },
];

export interface ModuleMeta {
  id: ModuleId;
  number: number;
  title: string;
  /** Textbook chapter reference, e.g. "Kafli 1" */
  chapter: string;
  subtitle: string;
  group: ModuleGroupId;
  capstone?: boolean;
  challengeIds: string[];
  quizTotal: number;
}

/** All modules, strictly in curriculum order (1 → 6). */
export const MODULES_META: ModuleMeta[] = [
  {
    id: 'mod1',
    number: 1,
    title: 'Línuleg jöfnuhneppi, spann & óhæði',
    chapter: 'Kafli 1',
    subtitle: 'Jöfnuhneppi, línulegar samantektir og vídd spanns í 3D',
    group: 'curriculum',
    challengeIds: ['m1_c1', 'm1_c2', 'm1_c3'],
    quizTotal: 4,
  },
  {
    id: 'mod2',
    number: 2,
    title: 'Fylkjaaðgerðir, varpanir & ákveður',
    chapter: 'Kaflar 1.8–3',
    subtitle: 'Línulegar varpanir, samsetning, Col A, Nul A og rúmmál',
    group: 'curriculum',
    challengeIds: ['m2_c1', 'm2_c2', 'm2_c3'],
    quizTotal: 4,
  },
  {
    id: 'mod3',
    number: 3,
    title: 'Vigurrúm, grunnar & B-hnit',
    chapter: 'Kafli 4',
    subtitle: 'Hlutrúmaprófari og skekkt hnitakerfi',
    group: 'curriculum',
    challengeIds: ['m3_c1', 'm3_c2', 'm3_c3'],
    quizTotal: 4,
  },
  {
    id: 'mod4',
    number: 4,
    title: 'Eigingildi, eiginvigrar & hornalínugering',
    chapter: 'Kafli 5 & 7.1',
    subtitle: 'Eiginvigrar, A = PDP⁻¹ & Rófsetningin',
    group: 'curriculum',
    challengeIds: ['m4_c1', 'm4_c2', 'm4_c3'],
    quizTotal: 4,
  },
  {
    id: 'mod5',
    number: 5,
    title: 'Innfeldi, ofanvarp, Gram-Schmidt & minnstu fervik',
    chapter: 'Kafli 6',
    subtitle: '3D ofanvarp, Gram-Schmidt & bestu línur',
    group: 'curriculum',
    challengeIds: ['m5_c1', 'm5_c2', 'm5_c3'],
    quizTotal: 4,
  },
  {
    id: 'mod6',
    number: 6,
    title: 'Lokaprófsmynstur & sannreyning',
    chapter: 'Allt námsefnið',
    subtitle: 'Langa setningin, Gauss/LU/Cramer, villuleit & prófbanki',
    group: 'finalPrep',
    capstone: true,
    challengeIds: [],
    quizTotal: 20,
  },
];

export function getModuleMeta(id: ModuleId): ModuleMeta | undefined {
  return MODULES_META.find((m) => m.id === id);
}

/** The module that follows `id` in curriculum order (undefined for the last). */
export function getNextModule(id: ModuleId): ModuleMeta | undefined {
  const idx = MODULES_META.findIndex((m) => m.id === id);
  return idx >= 0 ? MODULES_META[idx + 1] : undefined;
}
