import { useMemo, useState } from 'react';
import { useRealtime } from './useRealtime';
import { allMocks, mutateAllMocks } from '../mocks';
import type { LogEntry, LogLevel } from '../types';

export function useLogs() {
  const mocks = useRealtime(allMocks, mutateAllMocks, 2000);
  return useMemo(() => mocks.logs, [mocks.logs]);
}

export interface LogFilterState {
  services: string[];
  levels: LogLevel[];
  timeRange: '5m' | '1h' | '24h' | 'custom';
  search: string;
  regex: boolean;
}

export function useLogFilters() {
  const [filters, setFilters] = useState<LogFilterState>({
    services: [],
    levels: [],
    timeRange: '1h',
    search: '',
    regex: false,
  });
  
  return [filters, setFilters] as const;
}

export function useFilteredLogs(logs: LogEntry[], filters: LogFilterState) {
  return useMemo(() => {
    return logs.filter(log => {
      if (filters.services.length > 0 && !filters.services.includes(log.service)) return false;
      if (filters.levels.length > 0 && !filters.levels.includes(log.level)) return false;
      if (filters.search) {
        const searchTerm = filters.search.toLowerCase();
        const haystack = (filters.regex ? log.message : log.message.toLowerCase());
        if (filters.regex) {
          try {
            if (!new RegExp(filters.search).test(log.message)) return false;
          } catch {
            return false;
          }
        } else if (!haystack.includes(searchTerm)) {
          return false;
        }
      }
      return true;
    });
  }, [logs, filters]);
}