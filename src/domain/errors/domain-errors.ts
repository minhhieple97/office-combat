export class DomainError extends Error {
  constructor(readonly code: string, message: string, readonly status: number) {
    super(message);
    this.name = 'DomainError';
  }
}

export class ScenarioNotFoundError extends DomainError {
  constructor() {
    super('SCENARIO_NOT_FOUND', 'Scenario not found.', 404);
  }
}

export class MatchNotFoundError extends DomainError {
  constructor() {
    super('MATCH_NOT_FOUND', 'Match not found.', 404);
  }
}

export class InvalidTurnError extends DomainError {
  constructor() {
    super('INVALID_TURN', 'The requested card or turn is no longer available.', 409);
  }
}

export class RateLimitError extends DomainError {
  constructor(readonly retryAfterSeconds: number) {
    super('RATE_LIMITED', 'Too many requests.', 429);
  }
}

export class FeatureNotEnabledError extends DomainError {
  constructor() {
    super('FEATURE_NOT_ENABLED', 'This feature is currently disabled.', 503);
  }
}
