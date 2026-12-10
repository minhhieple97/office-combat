import type { z } from 'zod';
import type { ScenarioSummary } from '../../domain/entities/scenario.entity';
import type { ICacheService } from '../../domain/ports/cache.service.port';
import type { IScenarioRepository } from '../../domain/ports/scenario.repository.port';
import type { listScenariosSchema } from '../dtos/scenario.dto';

export class ListScenariosUseCase {
  constructor(private readonly scenarios: IScenarioRepository, private readonly cache: ICacheService) {}

  async execute({ locale, category }: z.infer<typeof listScenariosSchema>): Promise<ScenarioSummary[]> {
    const cacheKey = `scenarios:v2:${locale}:${category}`;
    const cached = await this.cache.get<ScenarioSummary[]>(cacheKey).catch(() => null);
    if (cached !== null) return cached;

    const scenarios = await this.scenarios.list(locale, category);
    await this.cache.put(cacheKey, scenarios, 300).catch(() => undefined);
    return scenarios;
  }
}
