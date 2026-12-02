import type { LogEntry } from '../types';

const logTemplates: Omit<LogEntry, 'id' | 'timestamp'>[] = [
  { level: 'info', service: 'orchestrator', message: 'Plano aprovado para openclaw-control-center (status: aprovado)' },
  { level: 'info', service: 'orchestrator', message: 'Plano aprovado para control-center-claude e site-teste; ambos na fase Front-end' },
  { level: 'info', service: 'orchestrator', message: 'Despachando coder para corrigir a fidelidade dos dados simulados' },
  { level: 'warn', service: 'orchestrator', message: 'Back-end bloqueado: #aprovar-ui openclaw-control-center ainda não recebido' },
  { level: 'info', service: 'orchestrator', message: 'Resumo do front-end enviado ao WhatsApp (+55 11 ••••-0000)' },
  { level: 'info', service: 'architect', message: 'Lendo 01-SPEC.md aprovada de openclaw-control-center' },
  { level: 'debug', service: 'architect', message: 'Consultando RAG para vault/02-Projetos-Ativos/' },
  { level: 'info', service: 'coder', message: 'Aplicando taste-skill + apple-design: SF Pro, frosted glass, dark/light' },
  { level: 'info', service: 'coder', message: 'Atualizando mocks: modelos por agente, limites por requisição e fases dos projetos' },
  { level: 'info', service: 'coder', message: 'control-center-claude: apenas a configuração inicial; código ainda não escrito' },
  { level: 'debug', service: 'coder', message: 'Configurando hooks de tempo real (useRealtime com setInterval 3s)' },
  { level: 'info', service: 'coder', message: 'Claude Code CLI ativo (assinatura Pro), sem fallback' },
  { level: 'error', service: 'coder', message: 'Erro de TypeScript em AgentDetailPanel.tsx (corrigido na sequência)' },
  { level: 'info', service: 'cli-runner', message: 'Rodando npm run build em projetos/openclaw-control-center' },
  { level: 'info', service: 'cli-runner', message: 'Build concluído sem erros' },
  { level: 'info', service: 'cli-runner', message: 'Subindo servidor local em http://127.0.0.1:5173' },
  { level: 'info', service: 'cli-runner', message: 'Capturando prints desktop (1280x800) e mobile (390x844) via Playwright' },
  { level: 'info', service: 'cli-runner', message: 'Prints salvos em projetos/openclaw-control-center/.tmp/' },
  { level: 'info', service: 'cli-runner', message: 'Nenhum túnel Cloudflare ativo (parado)' },
  { level: 'info', service: 'ui-vision', message: 'Iniciando auditoria visual com Gemini 3.5 Flash-Lite' },
  { level: 'debug', service: 'ui-vision', message: 'Analisando layout, contraste WCAG AA e responsividade' },
  { level: 'info', service: 'ui-vision', message: 'Relatório 03-UI-Review.md gerado' },
  { level: 'warn', service: 'ui-vision', message: 'Aviso: gráfico Recharts sem descrição acessível (aria-hidden)' },
  { level: 'info', service: 'tdd-tester', message: 'Escrevendo testes (fase Red) a partir da 01-SPEC.md aprovada' },
  { level: 'debug', service: 'tdd-tester', message: 'Gerando casos de borda para a API planejada' },
  { level: 'info', service: 'researcher', message: 'Coletando documentação oficial do Vite e do Tailwind' },
  { level: 'info', service: 'docs-writer', message: 'Atualizando README.md de openclaw-control-center' },
  { level: 'info', service: 'vault-local', message: 'Consultando RAG híbrido (LanceDB + BM25)' },
  { level: 'debug', service: 'vault-local', message: 'Embeddings com nomic-embed-text' },
  { level: 'info', service: 'ollama', message: 'Modelo qwen-32k carregado na VRAM (6.2 GB / 8 GB)' },
  { level: 'debug', service: 'ollama', message: 'num_ctx=32768, keep_alive=5m' },
  { level: 'info', service: 'ollama', message: 'Modelos instalados: qwen-32k, qwen2.5:7b, qwen2.5-coder:7b, qwen-local, nomic-embed-text' },
  { level: 'info', service: 'whatsapp', message: 'Plugin WhatsApp do OpenClaw (Baileys) conectado a +55 11 ••••-0000' },
  { level: 'info', service: 'gateway', message: 'WebSocket ativo em ws://127.0.0.1:18789' },
  { level: 'debug', service: 'gateway', message: 'Heartbeat recebido das sessões ativas' },
  { level: 'info', service: 'vault-watcher', message: 'Arquivo alterado: vault/02-Projetos-Ativos/openclaw-control-center/01-SPEC.md' },
  { level: 'debug', service: 'vault-watcher', message: 'Reindexando grafo neural' },
  { level: 'info', service: 'sentinela', message: 'Verificação concluída: 5 serviços online, túnel Cloudflare parado' },
  { level: 'debug', service: 'sentinela', message: 'Próxima verificação em 30s' },
];

const secretPatterns = [
  'sk-or-v1-abcdefghijklmnopqrstuvwxyz123456',
  'Bearer exemplo-token-ficticio-0123456789',
  'OPENAI_API_KEY=sk-proj-abcdefghijklmnopqrstuvwxyz1234567890',
  'WHATSAPP_TOKEN=EAAGZ...truncated...',
  'DATABASE_URL=postgresql://user:secretpassword@localhost:5432/db',
];

function sanitizeMessage(message: string): string {
  let sanitized = message;
  secretPatterns.forEach(pattern => {
    const regex = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    sanitized = sanitized.replace(regex, '***MASKED***');
  });
  // Generic patterns
  sanitized = sanitized.replace(/sk-[A-Za-z0-9]{32,}/g, '***MASKED***');
  sanitized = sanitized.replace(/Bearer\s+[A-Za-z0-9\-_=.]+/g, 'Bearer ***MASKED***');
  sanitized = sanitized.replace(/password[=:]\s*\S+/gi, 'password=***MASKED***');
  sanitized = sanitized.replace(/token[=:]\s*\S+/gi, 'token=***MASKED***');
  sanitized = sanitized.replace(/api[_-]?key[=:]\s*\S+/gi, 'api_key=***MASKED***');
  return sanitized;
}

export function generateMockLogs(count: number): LogEntry[] {
  const logs: LogEntry[] = [];
  const now = Date.now();
  
  for (let i = 0; i < count; i++) {
    const template = logTemplates[Math.floor(Math.random() * logTemplates.length)];
    const timestamp = new Date(now - Math.random() * 3600000 * 24).toISOString();
    const raw = Math.random() < 0.1 ? logTemplates[Math.floor(Math.random() * logTemplates.length)].message + ' | ' + secretPatterns[Math.floor(Math.random() * secretPatterns.length)] : undefined;
    
    logs.push({
      id: `log-${i}-${Math.random().toString(36).slice(2, 9)}`,
      timestamp,
      level: template.level,
      service: template.service,
      message: sanitizeMessage(template.message),
      raw: raw ? sanitizeMessage(raw) : undefined,
    });
  }
  
  return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export const mockLogs = generateMockLogs(200);

export function addRandomLog(logs: LogEntry[]): LogEntry[] {
  if (Math.random() < 0.4) {
    const template = logTemplates[Math.floor(Math.random() * logTemplates.length)];
    const newLog: LogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      timestamp: new Date().toISOString(),
      level: template.level,
      service: template.service,
      message: sanitizeMessage(template.message),
    };
    return [newLog, ...logs].slice(0, 500);
  }
  return logs;
}

export { sanitizeMessage };