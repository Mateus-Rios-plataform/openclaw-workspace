import type { TokenUsage, OllamaInfo, FallbackEvent, TimeSeriesPoint, Provider, ProviderLimit } from '../types';

// Limites oficiais por REQUISIÇÃO (não por tokens). Os mutadores nunca alteram esta tabela.
// Google, Cohere e Claude (assinatura Pro) não têm limite informado: nada de barra nem percentual.
export const providerLimits: Record<Provider, ProviderLimit> = {
  openrouter: {
    label: 'OpenRouter (:free)',
    dailyRequests: 50,
    perMinute: 20,
    note: 'Modelos :free sem créditos: 50 requisições/dia e 20/min (1000/dia após comprar US$ 10 em créditos).',
  },
  google: { label: 'Google', note: 'Limite não informado — ver painel do provedor.' },
  cohere: { label: 'Cohere', note: 'Limite não informado — ver painel do provedor.' },
  anthropic: { label: 'Claude (Pro)', note: 'Usa o limite da assinatura Pro via Claude Code CLI — ver painel do provedor.' },
  ollama: { label: 'Ollama (Local)', note: 'Execução local: sem limites de provedor.' },
};

export const providerOrder: Provider[] = ['openrouter', 'google', 'cohere', 'anthropic', 'ollama'];

const agentModels: { agentId: string; model: string; provider: Provider; input: number; output: number; requests: number; rpm: number }[] = [
  { agentId: 'orchestrator', model: 'Gemini 3.5 Flash-Lite', provider: 'google', input: 182_400, output: 41_200, requests: 63, rpm: 1 },
  { agentId: 'docs-writer', model: 'Gemini 3.5 Flash-Lite', provider: 'google', input: 38_600, output: 21_900, requests: 9, rpm: 0 },
  { agentId: 'ui-vision', model: 'Gemini 3.5 Flash-Lite', provider: 'google', input: 96_300, output: 12_700, requests: 14, rpm: 0 },
  { agentId: 'researcher', model: 'Command A Reasoning', provider: 'cohere', input: 154_000, output: 63_500, requests: 17, rpm: 1 },
  { agentId: 'tdd-tester', model: 'Command A Reasoning', provider: 'cohere', input: 47_300, output: 29_800, requests: 11, rpm: 0 },
  { agentId: 'architect', model: 'Nemotron 3 Ultra :free', provider: 'openrouter', input: 212_000, output: 58_000, requests: 14, rpm: 1 },
  { agentId: 'cli-runner', model: 'Particle-1 :free', provider: 'openrouter', input: 133_500, output: 27_400, requests: 17, rpm: 2 },
  { agentId: 'coder', model: 'Claude Sonnet 5.5 (Claude Code CLI)', provider: 'anthropic', input: 420_000, output: 118_000, requests: 38, rpm: 2 },
  { agentId: 'vault-local', model: 'qwen-32k', provider: 'ollama', input: 64_000, output: 18_000, requests: 22, rpm: 0 },
];

export const mockTokenUsage: TokenUsage[] = agentModels.map(({ agentId, model, provider, input, output, requests, rpm }) => ({
  agentId,
  model,
  provider,
  inputTokens: input,
  outputTokens: output,
  totalTokens: input + output,
  requestsToday: requests,
  rpm,
}));

export const mockOllamaInfo: OllamaInfo = {
  model: 'qwen-32k',
  gpu: 'RTX 5070',
  vramUsedMb: 6200,
  vramTotalMb: 8192,
  numCtx: 32768,
  keepAlive: '5m',
  installedModels: ['qwen-32k', 'qwen2.5:7b', 'qwen2.5-coder:7b', 'qwen-local', 'nomic-embed-text'],
};

const minutesAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();

export const mockFallbackEvents: FallbackEvent[] = [
  { id: 'fb-1', timestamp: minutesAgo(95), agentId: 'architect', fromProvider: 'OpenRouter (:free)', toProvider: 'Cohere', reason: 'Limite de requisições (429) no OpenRouter :free' },
  { id: 'fb-2', timestamp: minutesAgo(60 * 7), agentId: 'ui-vision', fromProvider: 'Google', toProvider: 'OpenRouter (Gemma 4 :free)', reason: 'Limite de requisições (429) no Google' },
  { id: 'fb-3', timestamp: minutesAgo(60 * 26), agentId: 'architect', fromProvider: 'OpenRouter (:free)', toProvider: 'Google', reason: 'Limite diário de 50 requisições atingido' },
  { id: 'fb-4', timestamp: minutesAgo(60 * 52), agentId: 'orchestrator', fromProvider: 'Gemini 3.5 Flash-Lite', toProvider: 'Gemini 3.8 Flash', reason: 'Erro 5xx no modelo primário' },
];

function generateTimeSeries(hours: number, baseValue: number, variance: number): TimeSeriesPoint[] {
  const points: TimeSeriesPoint[] = [];
  // Alinha à hora cheia: séries geradas em chamadas diferentes compartilham os mesmos timestamps.
  const now = Math.floor(Date.now() / 3600000) * 3600000;
  for (let i = hours; i >= 0; i--) {
    const timestamp = new Date(now - i * 3600000).toISOString();
    const value = Math.max(0, baseValue + (Math.random() - 0.5) * variance);
    points.push({ timestamp, value: Math.round(value) });
  }
  return points;
}

const totalPerDay = agentModels.reduce((sum, m) => sum + m.input + m.output, 0);

export const mockHourlyTokens = generateTimeSeries(24, totalPerDay / 24, totalPerDay / 24);
export const mockDailyTokens = generateTimeSeries(30 * 24, totalPerDay, totalPerDay).filter((_, i) => i % 24 === 0);

export const mockAgentHourlyData: Record<string, TimeSeriesPoint[]> = {};
agentModels.forEach(({ agentId, input, output }) => {
  const perHour = (input + output) / 24;
  mockAgentHourlyData[agentId] = generateTimeSeries(24, perHour, perHour);
});

// Tokens e requisições só crescem (cada requisição acrescenta tokens). O total de requisições
// da conta OpenRouter nunca passa do limite diário e o RPM nunca passa do limite por minuto.
export function mutateTokenUsage(usage: TokenUsage[]): TokenUsage[] {
  const orLimit = providerLimits.openrouter;
  let orTotal = usage.filter(u => u.provider === 'openrouter').reduce((s, u) => s + u.requestsToday, 0);
  let orRpm = usage.filter(u => u.provider === 'openrouter').reduce((s, u) => s + u.rpm, 0);

  return usage.map(u => {
    if (u.provider === 'ollama') return u;
    if (Math.random() >= 0.08) return { ...u, rpm: Math.max(0, u.rpm - (Math.random() < 0.3 ? 1 : 0)) };
    if (u.provider === 'openrouter' && (orTotal >= (orLimit.dailyRequests ?? Infinity) || orRpm >= (orLimit.perMinute ?? Infinity))) return u;
    if (u.provider === 'openrouter') {
      orTotal += 1;
      orRpm += 1;
    }
    const deltaIn = 1500 + Math.floor(Math.random() * 6000);
    const deltaOut = 300 + Math.floor(Math.random() * 1800);
    return {
      ...u,
      inputTokens: u.inputTokens + deltaIn,
      outputTokens: u.outputTokens + deltaOut,
      totalTokens: u.totalTokens + deltaIn + deltaOut,
      requestsToday: u.requestsToday + 1,
      rpm: Math.min(u.rpm + 1, 6),
    };
  });
}

// Fallback novo só quando a conta OpenRouter realmente bate no limite diário de requisições.
export function addFallbackEvent(events: FallbackEvent[], usage: TokenUsage[]): FallbackEvent[] {
  const limit = providerLimits.openrouter.dailyRequests ?? Infinity;
  const total = usage.filter(u => u.provider === 'openrouter').reduce((s, u) => s + u.requestsToday, 0);
  const alreadyLogged = events.some(e => e.id === 'fb-limite-hoje');
  if (total >= limit && !alreadyLogged) {
    return [
      {
        id: 'fb-limite-hoje',
        timestamp: new Date().toISOString(),
        agentId: 'architect',
        fromProvider: 'OpenRouter (:free)',
        toProvider: 'Cohere',
        reason: `Limite diário de ${limit} requisições atingido`,
      },
      ...events,
    ];
  }
  return events;
}
