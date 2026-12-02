export type ServiceStatus = 'online' | 'degraded' | 'offline' | 'idle' | 'unknown';
export type AgentState = 'online' | 'working' | 'idle' | 'offline' | 'error';
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type ProjectPhase = 'plano' | 'frontend' | 'gate_ui' | 'backend' | 'tdd_green' | 'delivery';
export type SpecStatus = 'pending_approval' | 'aprovado' | 'rejeitado';
export type Provider = 'openrouter' | 'google' | 'cohere' | 'anthropic' | 'ollama';

export interface Service {
  id: string;
  name: string;
  icon: string;
  status: ServiceStatus;
  uptime: number;
  lastCheck: string;
  details?: Record<string, unknown>;
}

export interface EventEntry {
  id: string;
  type: string;
  timestamp: string;
  service: string;
  message: string;
  level: 'info' | 'warning' | 'success' | 'error';
}

export interface Agent {
  id: string;
  name: string;
  model: string;
  provider: string;
  state: AgentState;
  stateSince: string;
  currentTask?: string;
  projectSlug?: string;
  skills: string[];
  lastResponse: string;
  sessionId?: string;
  fallback: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool' | 'system';
  content: string;
  timestamp: string;
  toolCalls?: ToolCall[];
  toolOutput?: string;
}

export interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
  result?: string;
}

export interface HubSpokeEdge {
  from: string;
  to: string;
  timestamp: string;
  type: 'delegation' | 'response' | 'event';
  active?: boolean;
}

export interface TokenUsage {
  agentId: string;
  model: string;
  provider: Provider;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  requestsToday: number;
  rpm: number;
}

export interface ProviderLimit {
  label: string;
  // Limites por REQUISIÇÃO. Ausentes = não informados pelo provedor (ver painel do provedor).
  dailyRequests?: number;
  perMinute?: number;
  note: string;
}

export interface OllamaInfo {
  model: string;
  gpu: string;
  vramUsedMb: number;
  vramTotalMb: number;
  numCtx: number;
  keepAlive: string;
  installedModels: string[];
}

export interface FallbackEvent {
  id: string;
  timestamp: string;
  agentId: string;
  fromProvider: string;
  toProvider: string;
  reason: string;
}

export interface Project {
  slug: string;
  name: string;
  phase: ProjectPhase;
  specStatus: SpecStatus;
  uiApproved: boolean;
  note?: string;
  updatedAt: string;
  previewImages?: {
    desktop?: string;
    mobile?: string;
  };
  previewUrl?: string;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  service: string;
  message: string;
  raw?: string;
}

export interface TimeSeriesPoint {
  timestamp: string;
  value: number;
  agentId?: string;
  model?: string;
}