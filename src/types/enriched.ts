import type { Probestunden, Probestundenzeiten } from './app';

export type EnrichedProbestundenzeiten = Probestundenzeiten & {
  lehrkraftName: string;
};

export type EnrichedProbestunden = Probestunden & {
  lehrkraftName: string;
};
