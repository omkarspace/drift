import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

interface RecentAlert {
  id: string;
  severity: string;
  message: string;
  modelId: string;
  timestamp: string;
}

interface UseDataResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  refetch: () => void;
}

export function useRecentAlerts(): UseDataResult<RecentAlert[]> {
  const [data, setData] = useState<RecentAlert[] | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await api.getRecentAlerts();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch recent alerts'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { data, error, isLoading, refetch: fetchData };
}
