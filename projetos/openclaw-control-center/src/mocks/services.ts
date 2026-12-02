import type { Service, EventEntry } from '../types';

const minutesAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();

export const mockServices: Service[] = [
  {
    id: 'ollama',
    name: 'Ollama (RTX 5070)',
    icon: 'cpu',
    status: 'online',
    uptime: 86400 * 3 + 3600 * 4,
    lastCheck: new Date().toISOString(),
    details: {
      'Modelo carregado': 'qwen-32k',
      'Modelos instalados': 'qwen-32k, qwen2.5:7b, qwen2.5-coder:7b, qwen-local, nomic-embed-text',
      'VRAM em uso': '6.2 GB / 8 GB',
    },
  },
  {
    id: 'gateway',
    name: 'OpenClaw Gateway',
    icon: 'server',
    status: 'online',
    uptime: 86400 * 2 + 3600 * 12,
    lastCheck: new Date().toISOString(),
    details: {
      Versão: '0.1.0',
      WebSocket: 'ws://127.0.0.1:18789',
      'Sessões ativas': 3,
    },
  },
  {
    id: 'whatsapp',
    name: 'Canal WhatsApp',
    icon: 'message-circle',
    status: 'online',
    uptime: 86400 * 5 + 3600 * 8,
    lastCheck: new Date().toISOString(),
    details: {
      Número: '+55 11 ••••-0000',
      Plugin: 'WhatsApp do OpenClaw (Baileys)',
      'Última mensagem': 'há 2 min',
    },
  },
  {
    id: 'vault-watcher',
    name: 'Vault Watcher',
    icon: 'file-text',
    status: 'online',
    uptime: 86400 * 2 + 3600 * 6,
    lastCheck: new Date().toISOString(),
    details: {
      'Pastas monitoradas': 'vault/02-Projetos-Ativos/, vault/03-Base-Conhecimento/',
      'Fila de indexação': 0,
    },
  },
  {
    id: 'sentinela',
    name: 'Sentinela',
    icon: 'shield',
    status: 'online',
    uptime: 86400 * 10 + 3600 * 2,
    lastCheck: new Date().toISOString(),
    details: {
      Script: 'scripts/sentinel.sh (sem LLM)',
      Verifica: 'Ollama, OpenClaw e WhatsApp',
      Intervalo: '30s',
    },
  },
  {
    id: 'cloudflare',
    name: 'Túnel Cloudflare',
    icon: 'cloud',
    status: 'idle',
    uptime: 0,
    lastCheck: new Date().toISOString(),
    details: {
      'Túneis ativos': 0,
      'Preview público': 'nenhum (túnel parado)',
      'Início automático': 'não',
    },
  },
];

// Linha do tempo fixa e coerente com o estado atual: UI ainda não aprovada, túnel parado.
export const mockEvents: EventEntry[] = [
  { id: 'evt-01', type: 'sentinela.check', timestamp: minutesAgo(1), service: 'Sentinela', message: 'Verificação concluída: 5 serviços online, túnel Cloudflare parado', level: 'info' },
  { id: 'evt-02', type: 'agent.spawn', timestamp: minutesAgo(8), service: 'Orchestrator', message: 'Coder acionado para corrigir a fidelidade dos dados simulados', level: 'info' },
  { id: 'evt-03', type: 'gate.pending.ui', timestamp: minutesAgo(35), service: 'Orchestrator', message: 'Aguardando #aprovar-ui openclaw-control-center no WhatsApp', level: 'warning' },
  { id: 'evt-04', type: 'review.ui', timestamp: minutesAgo(52), service: 'UI Vision', message: 'Relatório 03-UI-Review.md gerado para openclaw-control-center', level: 'info' },
  { id: 'evt-05', type: 'build.success', timestamp: minutesAgo(70), service: 'CLI Runner', message: 'Build do openclaw-control-center concluído', level: 'success' },
  { id: 'evt-06', type: 'vault.index', timestamp: minutesAgo(95), service: 'Vault Watcher', message: 'Reindexação neural concluída', level: 'info' },
  { id: 'evt-07', type: 'gate.approve.plan', timestamp: minutesAgo(60 * 6), service: 'Orchestrator', message: 'Plano aprovado: control-center-claude', level: 'success' },
  { id: 'evt-08', type: 'gate.approve.plan', timestamp: minutesAgo(60 * 20), service: 'Orchestrator', message: 'Plano aprovado: openclaw-control-center', level: 'success' },
  { id: 'evt-09', type: 'gate.approve.plan', timestamp: minutesAgo(60 * 48), service: 'Orchestrator', message: 'Plano aprovado: site-teste', level: 'success' },
  { id: 'evt-10', type: 'whatsapp.connected', timestamp: minutesAgo(60 * 30), service: 'WhatsApp', message: 'Plugin WhatsApp (Baileys) conectado', level: 'info' },
];

// Só eventos de rotina que são verdadeiros a qualquer momento (nada de túnel ativo nem UI aprovada).
const routineEvents: Omit<EventEntry, 'id' | 'timestamp'>[] = [
  { type: 'sentinela.check', service: 'Sentinela', message: 'Verificação concluída: 5 serviços online, túnel Cloudflare parado', level: 'info' },
  { type: 'vault.index', service: 'Vault Watcher', message: 'Reindexação neural concluída', level: 'info' },
  { type: 'ollama.keepalive', service: 'Ollama', message: 'Modelo qwen-32k mantido na VRAM (keep_alive 5m)', level: 'info' },
  { type: 'gateway.heartbeat', service: 'Gateway', message: 'Heartbeat recebido das sessões ativas', level: 'info' },
  { type: 'gate.pending.ui', service: 'Orchestrator', message: 'Aguardando #aprovar-ui openclaw-control-center no WhatsApp', level: 'warning' },
];

// Só uptime e carimbo de verificação mudam: status (ex.: túnel parado) permanece estável.
export function mutateServices(services: Service[]): Service[] {
  return services.map(s => ({
    ...s,
    uptime: s.status === 'online' ? s.uptime + 3 : s.uptime,
    lastCheck: new Date().toISOString(),
  }));
}

export function addRandomEvent(events: EventEntry[]): EventEntry[] {
  if (Math.random() < 0.15) {
    const template = routineEvents[Math.floor(Math.random() * routineEvents.length)];
    const newEvent: EventEntry = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      ...template,
      timestamp: new Date().toISOString(),
    };
    return [newEvent, ...events].slice(0, 50);
  }
  return events;
}
