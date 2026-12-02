import type { Project } from '../types';

export const mockProjects: Project[] = [
  {
    slug: 'openclaw-control-center',
    name: 'OpenClaw Control Center',
    phase: 'gate_ui',
    specStatus: 'aprovado',
    uiApproved: false,
    note: 'Front-end pronto para revisão; aguardando #aprovar-ui no WhatsApp. Back-end bloqueado.',
    updatedAt: new Date(Date.now() - 600000).toISOString(),
    previewImages: {
      desktop: '/preview-desktop.png',
      mobile: '/preview-mobile.png',
    },
    previewUrl: 'http://127.0.0.1:5173',
  },
  {
    slug: 'control-center-claude',
    name: 'Control Center Claude',
    phase: 'frontend',
    specStatus: 'aprovado',
    uiApproved: false,
    note: 'Plano aprovado. Código ainda não escrito: só a configuração inicial.',
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    slug: 'site-teste',
    name: 'Site Teste',
    phase: 'frontend',
    specStatus: 'aprovado',
    uiApproved: false,
    note: 'Plano aprovado; front-end em construção. UI ainda não aprovada.',
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
];

export const phaseOrder: Project['phase'][] = ['plano', 'frontend', 'gate_ui', 'backend', 'tdd_green', 'delivery'];

export const phaseLabels: Record<Project['phase'], { label: string; color: string; icon: string }> = {
  plano: { label: 'Plano', color: 'bg-blue-500', icon: 'file-text' },
  frontend: { label: 'Front-end', color: 'bg-purple-500', icon: 'layout' },
  gate_ui: { label: 'Portão Visual', color: 'bg-amber-500', icon: 'eye' },
  backend: { label: 'Back-end', color: 'bg-green-500', icon: 'server' },
  tdd_green: { label: 'TDD Green', color: 'bg-emerald-500', icon: 'check-circle-2' },
  delivery: { label: 'Entrega', color: 'bg-indigo-500', icon: 'package' },
};

export const specStatusLabels: Record<Project['specStatus'], { label: string; color: string }> = {
  pending_approval: { label: 'Aguardando Aprovação', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' },
  aprovado: { label: 'Plano aprovado', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' },
  rejeitado: { label: 'Rejeitado', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' },
};

// Fase, status do plano e aprovação de UI nunca mudam aqui; só o carimbo de atividade do projeto em andamento.
export function mutateProjects(projects: Project[]): Project[] {
  return projects.map(p =>
    p.slug === 'openclaw-control-center' && Math.random() < 0.05
      ? { ...p, updatedAt: new Date().toISOString() }
      : p
  );
}
