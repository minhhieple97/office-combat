import type { Scenario, ScenarioCategory, ScenarioSummary } from '../entities/scenario.entity';
import type { Locale } from '../value-objects/locale.vo';

export interface IScenarioRepository {
  list(locale: Locale, category: ScenarioCategory | 'all'): Promise<ScenarioSummary[]>;
  getById(id: string, locale: Locale): Promise<Scenario | null>;
}
