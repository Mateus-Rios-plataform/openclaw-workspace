import { formatDistanceToNow, format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function formatRelativeTime(dateString: string): string {
  try {
    const date = parseISO(dateString);
    return formatDistanceToNow(date, { addSuffix: true, locale: ptBR });
  } catch {
    return 'desconhecido';
  }
}

export function formatAbsoluteTime(dateString: string): string {
  try {
    const date = parseISO(dateString);
    return format(date, 'dd/MM/yyyy HH:mm:ss', { locale: ptBR });
  } catch {
    return 'data inválida';
  }
}

export function formatClockTime(dateString: string): string {
  try {
    return format(parseISO(dateString), 'HH:mm:ss', { locale: ptBR });
  } catch {
    return '--:--:--';
  }
}

export function formatUptime(seconds: number): string {
  if (seconds <= 0) return '—';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  
  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0 || parts.length === 0) parts.push(`${minutes}min`);
  
  return parts.join(' ');
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000) return (tokens / 1_000_000).toFixed(1) + 'M';
  if (tokens >= 1_000) return (tokens / 1_000).toFixed(1) + 'K';
  return tokens.toString();
}

export function formatPercentage(value: number, max: number): number {
  if (max === 0 || max === Infinity) return 0;
  return Math.min(100, Math.round((value / max) * 100));
}

const statusLabels: Record<string, string> = {
  online: 'Online',
  working: 'Trabalhando',
  idle: 'Parado',
  offline: 'Offline',
  error: 'Erro',
  degraded: 'Degradado',
  unknown: 'Desconhecido',
};

export function getStatusLabel(status: string): string {
  return statusLabels[status] ?? statusLabels.unknown;
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    online: 'text-success-600 dark:text-success-500',
    degraded: 'text-warning-600 dark:text-warning-500',
    offline: 'text-danger-600 dark:text-danger-500',
    unknown: 'text-slate-500 dark:text-slate-400',
    working: 'text-primary-600 dark:text-primary-500',
    idle: 'text-slate-500 dark:text-slate-400',
    error: 'text-danger-600 dark:text-danger-500',
  };
  return colors[status] || colors.unknown;
}

export function getStatusBadge(status: string): string {
  const badges: Record<string, string> = {
    online: 'bg-success-100 text-success-800 dark:bg-success-900/30 dark:text-success-300',
    degraded: 'bg-warning-100 text-warning-800 dark:bg-warning-900/30 dark:text-warning-300',
    offline: 'bg-danger-100 text-danger-800 dark:bg-danger-900/30 dark:text-danger-300',
    unknown: 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-300',
    working: 'bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300',
    idle: 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-300',
    error: 'bg-danger-100 text-danger-800 dark:bg-danger-900/30 dark:text-danger-300',
  };
  return badges[status] || badges.unknown;
}

export function getLogLevelColor(level: string): string {
  const colors: Record<string, string> = {
    debug: 'text-slate-500 dark:text-slate-400',
    info: 'text-primary-600 dark:text-primary-500',
    warn: 'text-warning-600 dark:text-warning-500',
    error: 'text-danger-600 dark:text-danger-500',
  };
  return colors[level] || colors.info;
}

export function getLogLevelBadge(level: string): string {
  const badges: Record<string, string> = {
    debug: 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-300',
    info: 'bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300',
    warn: 'bg-warning-100 text-warning-800 dark:bg-warning-900/30 dark:text-warning-300',
    error: 'bg-danger-100 text-danger-800 dark:bg-danger-900/30 dark:text-danger-300',
  };
  return badges[level] || badges.info;
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 1) + '…';
}