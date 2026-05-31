import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

interface ModelHealth {
  id: string;
  name: string;
  score: number;
  status: string;
  lastChecked: string;
}

interface UseDataResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  refetch: () => void;
}

export function useModelHealth(): UseDataResult<ModelHealth[]> {
  const [data, setData] = useState<ModelHealth[] | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await api.getModelHealth();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch model health'));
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
