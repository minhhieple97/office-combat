import { z } from 'zod';
import { scenarioCategories } from '../../domain/entities/scenario.entity';
import { locales } from '../../domain/value-objects/locale.vo';

export const listScenariosSchema = z.object({
  locale: z.enum(locales).default('vi'),
  category: z.enum(['all', ...scenarioCategories]).default('all'),
});
