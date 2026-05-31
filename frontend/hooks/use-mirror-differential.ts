import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

interface MirrorDifferential {
  value: number;
  trend: number;
  status: string;
}

interface UseDataResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  refetch: () => void;
}

export function useMirrorDifferential(modelId?: string): UseDataResult<MirrorDifferential> {
  const [data, setData] = useState<MirrorDifferential | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await api.getMirrorDifferential(modelId);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch mirror differential'));
    } finally {
      setIsLoading(false);
    }
  }, [modelId]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { data, error, isLoading, refetch: fetchData };
}
