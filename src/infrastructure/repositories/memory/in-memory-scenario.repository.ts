import { scenarioSummary, type Scenario, type ScenarioCategory, type ScenarioSummary } from '../../../domain/entities/scenario.entity';
import type { IScenarioRepository } from '../../../domain/ports/scenario.repository.port';
import type { Locale } from '../../../domain/value-objects/locale.vo';

export class InMemoryScenarioRepository implements IScenarioRepository {
  constructor(private readonly scenarios: readonly Scenario[] = []) {}

  async getById(id: string, locale: Locale): Promise<Scenario | null> {
    return this.scenarios.find((scenario) => scenario.locale === locale && scenario.id === id) ?? null;
  }

  async list(locale: Locale, category: ScenarioCategory | 'all'): Promise<ScenarioSummary[]> {
    return this.scenarios
      .filter((scenario) => scenario.locale === locale && (category === 'all' || scenario.category === category))
      .map(scenarioSummary);
  }
}
