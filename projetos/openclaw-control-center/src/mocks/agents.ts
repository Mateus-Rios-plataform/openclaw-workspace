import type { Agent, AgentMessage, AgentState, HubSpokeEdge } from '../types';

interface TaskOption {
  text: string;
  slug: string;
}

interface AgentDefinition {
  id: string;
  name: string;
  model: string;
  provider: string;
  fallback: string;
  skills: string[];
  color: string;
  // Tarefas fictícias que combinam com o papel do agente.
  workingTasks: TaskOption[];
  onlineTask: string;
  idleTask: string;
  allowedStates: AgentState[];
  initial: { state: AgentState; task?: TaskOption };
}

const CC = 'openclaw-control-center';
const CLAUDE = 'control-center-claude';
const SITE = 'site-teste';

const agentDefinitions: AgentDefinition[] = [
  {
    id: 'orchestrator', name: 'Orchestrator', model: 'Gemini 3.5 Flash-Lite', provider: 'Google',
    fallback: 'Gemini 3.8 Flash (1º fallback)',
    skills: ['subagent-dispatcher', 'human-gate-approver', 'intent-classifier'], color: '#3b82f6',
    workingTasks: [
      { text: 'Delegando correções de UI ao coder', slug: CC },
      { text: 'Compondo o relatório para o WhatsApp', slug: CC },
    ],
    onlineTask: 'Aguardando #aprovar-ui no WhatsApp', idleTask: 'Sem tarefa na fila',
    allowedStates: ['online', 'working'],
    initial: { state: 'online', task: { text: 'Aguardando #aprovar-ui no WhatsApp', slug: CC } },
  },
  {
    id: 'architect', name: 'Architect', model: 'Nemotron 3 Ultra', provider: 'OpenRouter (:free)',
    fallback: 'Cohere → Google → Ollama',
    skills: ['spec-generator', 'adr-writer', 'tradeoff-explainer', 'dependency-graph-planner'], color: '#8b5cf6',
    workingTasks: [
      { text: 'Registrando ADR sobre o fluxo dos portões HITL', slug: CC },
      { text: 'Revisando a 01-SPEC.md', slug: SITE },
    ],
    onlineTask: 'Disponível para delegação', idleTask: 'Sem tarefa na fila',
    allowedStates: ['online', 'idle', 'working'],
    initial: { state: 'idle' },
  },
  {
    id: 'coder', name: 'Coder', model: 'Claude Sonnet 5.5 (Claude Code CLI)', provider: 'Claude Code CLI · assinatura Pro',
    fallback: 'Sem fallback',
    skills: ['taste-skill', 'apple-design', 'backend-claude-code', 'tdd-green-implementer', 'mcp-ui-component-fetcher', 'figma-spec-to-code', 'refactoring-clean-code', 'ui-fix-applier'], color: '#10b981',
    workingTasks: [
      { text: 'Corrigindo a fidelidade dos dados simulados do front-end', slug: CC },
      { text: 'Aplicando taste-skill e apple-design nas telas', slug: CC },
      { text: 'Configuração inicial do projeto (código ainda não escrito)', slug: CLAUDE },
      { text: 'Estruturando o front-end', slug: SITE },
    ],
    onlineTask: 'Disponível para delegação', idleTask: 'Sem tarefa na fila',
    allowedStates: ['online', 'working'],
    initial: { state: 'working', task: { text: 'Corrigindo a fidelidade dos dados simulados do front-end', slug: CC } },
  },
  {
    id: 'cli-runner', name: 'CLI Runner', model: 'Particle-1', provider: 'OpenRouter (:free)',
    fallback: 'Sem fallback definido',
    skills: ['headless-screenshot-capture', 'preview-deployer', 'test-suite-runner', 'sandbox-build-verifier'], color: '#f59e0b',
    workingTasks: [
      { text: 'Rodando npm run build', slug: CC },
      { text: 'Capturando prints desktop/mobile em .tmp/', slug: CC },
      { text: 'Subindo o servidor local de preview', slug: CC },
    ],
    onlineTask: 'Disponível para delegação', idleTask: 'Sem tarefa na fila',
    allowedStates: ['online', 'idle', 'working'],
    initial: { state: 'idle' },
  },
  {
    id: 'ui-vision', name: 'UI Vision', model: 'Gemini 3.5 Flash-Lite', provider: 'Google',
    fallback: 'Gemma 4 (OpenRouter :free) como reserva',
    skills: ['visual-diff-auditor', 'wcag-contrast-checker', 'responsive-layout-inspector', 'ui-bug-reporter'], color: '#ec4899',
    workingTasks: [
      { text: 'Auditando os prints e gerando 03-UI-Review.md', slug: CC },
      { text: 'Checando contraste WCAG nas 5 telas', slug: CC },
    ],
    onlineTask: 'Disponível para delegação', idleTask: 'Sem tarefa na fila',
    allowedStates: ['online', 'idle', 'working'],
    initial: { state: 'idle' },
  },
  {
    id: 'tdd-tester', name: 'TDD Tester', model: 'Command A Reasoning', provider: 'Cohere',
    fallback: 'Sem fallback definido',
    skills: ['tdd-red-generator', 'edge-case-fuzzer', 'contract-test-writer', 'mock-fixture-builder'], color: '#6366f1',
    workingTasks: [
      { text: 'Escrevendo testes (fase Red) a partir da 01-SPEC.md aprovada', slug: CC },
      { text: 'Gerando casos de borda para a API planejada', slug: CC },
    ],
    onlineTask: 'Disponível para delegação', idleTask: 'Sem tarefa na fila',
    allowedStates: ['online', 'idle', 'working'],
    initial: { state: 'idle' },
  },
  {
    id: 'vault-local', name: 'Vault Local', model: 'qwen-32k', provider: 'Ollama (local)',
    fallback: 'Somente modelos locais (Zero-Trust)',
    skills: ['vault-rag-search', 'secret-env-injector', 'private-context-summarizer', 'neural-index-updater'], color: '#14b8a6',
    workingTasks: [
      { text: 'Consultando o RAG (LanceDB + BM25) do vault', slug: CC },
      { text: 'Reindexando o _INDEX_NEURAL.md', slug: CC },
      { text: 'Sanitizando contexto privado para os agentes de nuvem', slug: CC },
    ],
    onlineTask: 'Guardando o cofre e o índice RAG', idleTask: 'Sem tarefa na fila',
    allowedStates: ['online', 'working'],
    initial: { state: 'online', task: { text: 'Guardando o cofre e o índice RAG', slug: CC } },
  },
  {
    id: 'researcher', name: 'Researcher', model: 'Command A Reasoning', provider: 'Cohere',
    fallback: 'Sem fallback definido',
    skills: ['official-docs-scraper', 'case-study-miner', 'grounded-rag-synthesizer', 'book-manual-distiller'], color: '#f97316',
    workingTasks: [
      { text: 'Coletando documentação oficial do Vite e do Tailwind', slug: CC },
      { text: 'Resumindo estudos de caso do vault', slug: CC },
    ],
    onlineTask: 'Disponível para delegação', idleTask: 'Sem tarefa na fila',
    allowedStates: ['online', 'idle', 'working'],
    initial: { state: 'idle' },
  },
  {
    id: 'docs-writer', name: 'Docs Writer', model: 'Gemini 3.5 Flash-Lite', provider: 'Google',
    fallback: 'Sem fallback definido',
    skills: ['readme-architect', 'changelog-consolidator', 'lesson-to-obsidian-saver', 'post-project-case-extractor'], color: '#84cc16',
    workingTasks: [
      { text: 'Atualizando o README.md', slug: CC },
      { text: 'Consolidando o 04-Changelog.md', slug: CC },
    ],
    onlineTask: 'Disponível para delegação', idleTask: 'Sem tarefa na fila',
    allowedStates: ['online', 'idle', 'working'],
    initial: { state: 'idle' },
  },
];

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function taskFor(def: AgentDefinition, state: AgentState): { currentTask: string; projectSlug?: string } {
  if (state === 'working') {
    const t = pick(def.workingTasks);
    return { currentTask: t.text, projectSlug: t.slug };
  }
  if (state === 'online') return { currentTask: def.onlineTask, projectSlug: def.id === 'orchestrator' || def.id === 'vault-local' ? CC : undefined };
  return { currentTask: def.idleTask };
}

const definitionById = Object.fromEntries(agentDefinitions.map(d => [d.id, d]));

export const mockAgents: Agent[] = agentDefinitions.map((def, i) => {
  const now = Date.now();
  const { state, task } = def.initial;
  return {
    id: def.id,
    name: def.name,
    model: def.model,
    provider: def.provider,
    fallback: def.fallback,
    skills: def.skills,
    state,
    stateSince: new Date(now - (20 + i * 7) * 60000).toISOString(),
    currentTask: task ? task.text : taskFor(def, state).currentTask,
    projectSlug: task ? task.slug : undefined,
    lastResponse: new Date(now - (1 + i * 2) * 60000).toISOString(),
    sessionId: `sess-${def.id}`,
  };
});

type Script = [AgentMessage['role'], string, { name: string; args: Record<string, unknown>; output: string }?];

const scripts: Record<string, Script[]> = {
  orchestrator: [
    ['user', 'Corrija a fidelidade dos dados simulados do openclaw-control-center.'],
    ['assistant', 'Delegando ao coder. Back-end segue bloqueado até o #aprovar-ui no WhatsApp.'],
    ['tool', 'Verificando o portão visual', { name: 'exec', args: { command: 'scripts/gate.sh check openclaw-control-center ui' }, output: 'UI não aprovada' }],
  ],
  architect: [
    ['user', 'Registre a decisão sobre o fluxo dos portões HITL.'],
    ['assistant', 'ADR redigido no formato MADR; aguardando revisão.'],
  ],
  coder: [
    ['user', 'Corrija os modelos, limites e fases exibidos no front-end.'],
    ['assistant', 'Atualizando os mocks para refletir o roteamento real de modelos por provedor.'],
    ['tool', 'Editando mocks de agentes', { name: 'edit', args: { path: 'projetos/openclaw-control-center/src/mocks/agents.ts' }, output: 'arquivo atualizado' }],
    ['assistant', 'Próximo passo: rodar scripts/verify_frontend.sh openclaw-control-center.'],
  ],
  'cli-runner': [
    ['user', 'Rode o build e capture os prints.'],
    ['tool', 'Executando build', { name: 'exec', args: { command: 'npm run build' }, output: 'build concluído' }],
    ['assistant', 'Prints salvos em .tmp/. Nenhum túnel foi iniciado.'],
  ],
  'ui-vision': [
    ['user', 'Audite os prints de desktop e mobile.'],
    ['assistant', 'Relatório 03-UI-Review.md gerado com avisos de contraste e layout.'],
  ],
  'tdd-tester': [
    ['user', 'Escreva os testes da fase Red a partir da SPEC aprovada.'],
    ['assistant', 'Testes escritos; todos falham, como esperado antes do back-end.'],
  ],
  'vault-local': [
    ['user', 'Consulte o RAG por padrões de painéis de controle.'],
    ['tool', 'Consultando LanceDB', { name: 'exec', args: { command: 'rag-search "control center"' }, output: '3 notas relevantes' }],
    ['assistant', 'Resumo sanitizado enviado ao orchestrator (sem segredos).'],
  ],
  researcher: [
    ['user', 'Colete a documentação oficial do Recharts.'],
    ['assistant', 'Resumo com citações salvo na caixa de entrada do vault.'],
  ],
  'docs-writer': [
    ['user', 'Atualize o README do projeto.'],
    ['assistant', 'README atualizado com instalação, arquitetura e uso.'],
  ],
};

function buildMessages(def: AgentDefinition): AgentMessage[] {
  const now = Date.now();
  const list = scripts[def.id] ?? [];
  const messages: AgentMessage[] = [
    {
      id: `msg-${def.id}-sys`,
      role: 'system',
      content: `[Sistema] Sessão de ${def.name}. Modelo: ${def.model} (${def.provider}). Skills autorizadas: ${def.skills.join(', ')}.`,
      timestamp: new Date(now - (list.length + 1) * 90000).toISOString(),
    },
  ];
  list.forEach(([role, content, tool], i) => {
    messages.push({
      id: `msg-${def.id}-${i}`,
      role,
      content,
      timestamp: new Date(now - (list.length - i) * 90000).toISOString(),
      toolCalls: tool ? [{ id: `tc-${def.id}-${i}`, name: tool.name, args: tool.args }] : undefined,
      toolOutput: tool?.output,
    });
  });
  return messages;
}

export const mockAgentMessages: Record<string, AgentMessage[]> = {};
agentDefinitions.forEach(def => {
  mockAgentMessages[def.id] = buildMessages(def);
});

export const mockHubSpokeEdges: HubSpokeEdge[] = [
  { from: 'orchestrator', to: 'architect', timestamp: new Date(Date.now() - 3600000).toISOString(), type: 'delegation' },
  { from: 'architect', to: 'orchestrator', timestamp: new Date(Date.now() - 3500000).toISOString(), type: 'response' },
  { from: 'orchestrator', to: 'coder', timestamp: new Date(Date.now() - 1800000).toISOString(), type: 'delegation', active: true },
  { from: 'orchestrator', to: 'cli-runner', timestamp: new Date(Date.now() - 1700000).toISOString(), type: 'delegation' },
  { from: 'coder', to: 'orchestrator', timestamp: new Date(Date.now() - 1600000).toISOString(), type: 'response' },
  { from: 'orchestrator', to: 'ui-vision', timestamp: new Date(Date.now() - 900000).toISOString(), type: 'delegation' },
  { from: 'ui-vision', to: 'orchestrator', timestamp: new Date(Date.now() - 800000).toISOString(), type: 'response' },
  { from: 'orchestrator', to: 'tdd-tester', timestamp: new Date(Date.now() - 600000).toISOString(), type: 'delegation' },
  { from: 'tdd-tester', to: 'orchestrator', timestamp: new Date(Date.now() - 500000).toISOString(), type: 'response' },
  { from: 'orchestrator', to: 'vault-local', timestamp: new Date(Date.now() - 300000).toISOString(), type: 'delegation' },
  { from: 'vault-local', to: 'orchestrator', timestamp: new Date(Date.now() - 250000).toISOString(), type: 'response' },
  { from: 'orchestrator', to: 'researcher', timestamp: new Date(Date.now() - 180000).toISOString(), type: 'delegation' },
  { from: 'researcher', to: 'orchestrator', timestamp: new Date(Date.now() - 150000).toISOString(), type: 'response' },
  { from: 'orchestrator', to: 'docs-writer', timestamp: new Date(Date.now() - 60000).toISOString(), type: 'delegation' },
];

// Só troca entre estados plausíveis para o papel do agente (nunca offline/erro) e sempre
// reescolhe uma tarefa coerente com o novo estado. Modelos e provedores nunca mudam.
export function mutateAgents(agents: Agent[]): Agent[] {
  return agents.map(a => {
    const def = definitionById[a.id];
    if (!def || Math.random() >= 0.06) {
      return Math.random() < 0.15 && a.state === 'working' ? { ...a, lastResponse: new Date().toISOString() } : a;
    }
    const nextState = pick(def.allowedStates);
    if (nextState === a.state && a.state !== 'working') return a;
    const { currentTask, projectSlug } = taskFor(def, nextState);
    return {
      ...a,
      state: nextState,
      stateSince: nextState !== a.state ? new Date().toISOString() : a.stateSince,
      currentTask,
      projectSlug,
      lastResponse: new Date().toISOString(),
    };
  });
}

// Uma delegação só aparece ativa enquanto o agente de destino está trabalhando.
export function mutateEdges(edges: HubSpokeEdge[], agents: Agent[]): HubSpokeEdge[] {
  return edges.map(e => ({
    ...e,
    active: e.type === 'delegation' && agents.find(a => a.id === e.to)?.state === 'working',
  }));
}
