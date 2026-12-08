// Auto-generated. Per-entity form-enhancements config for "Ferien und Feiertage".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["bezeichnung", {"row": ["beginn", "ende"]}],
  defaults: {
    'beginn': { kind: 'today' },
    'ende': { kind: 'todayOffset', days: 1 },
  },
  computed: {
    '_ferien_dauer_tage': { kind: 'dateDiff', from: 'beginn', to: 'ende', unit: 'days' },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
