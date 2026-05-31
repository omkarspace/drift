import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

interface ReflectionScore {
  score: number;
  status: string;
  message: string;
}

interface UseDataResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  refetch: () => void;
}

export function useReflectionScore(modelId?: string): UseDataResult<ReflectionScore> {
  const [data, setData] = useState<ReflectionScore | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await api.getReflectionScore(modelId);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch reflection score'));
    } finally {
      setIsLoading(false);
    }
  }, [modelId]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { data, error, isLoading, refetch: fetchData };
}
