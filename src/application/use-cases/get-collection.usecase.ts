import type { EndingStamp, MatchOwnerKey } from '@/domain/entities/match.entity';
import type { LoadoutPerk, LootCard } from '@/domain/entities/scenario.entity';
import type { IProgressRepository } from '@/domain/ports/progress.repository.port';
import type { IPaymentRepository } from '@/domain/ports/payment.repository.port';
import type { IScenarioRepository } from '@/domain/ports/scenario.repository.port';
import type { Locale } from '@/domain/value-objects/locale.vo';

export interface CollectionView {
  cards: { scenarioId: string; scenarioTitle: string; stamp: EndingStamp; loot: LootCard; perk?: LoadoutPerk; stampTitle?: string }[];
  stamps: EndingStamp[];
  hasPro: boolean;
}

export class GetCollectionUseCase {
  constructor(
    private readonly progress: IProgressRepository,
    private readonly scenarios: IScenarioRepository,
    private readonly payments: IPaymentRepository,
  ) {}

  async execute(locale: Locale, ownerKey?: MatchOwnerKey): Promise<CollectionView> {
    if (!ownerKey) return { cards: [], stamps: [], hasPro: false };
    const [unlocked, stamps, hasPro] = await Promise.all([
      this.progress.listLoot(ownerKey), this.progress.listStamps(ownerKey), this.payments.hasAccess(ownerKey),
    ]);
    const cards = await Promise.all(unlocked.map(async ({ scenarioId, bestStampCode }) => {
      const scenario = await this.scenarios.getById(scenarioId, locale);
      return scenario && { scenarioId, scenarioTitle: scenario.title, stamp: bestStampCode, loot: scenario.loot,
        ...(scenario.perk && { perk: scenario.perk }),
        ...(scenario.stampTitles && { stampTitle: scenario.stampTitles[bestStampCode] }) };
    }));
    return { cards: cards.filter((card) => card !== null), stamps, hasPro };
  }
}
