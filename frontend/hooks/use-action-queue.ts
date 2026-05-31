import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

interface ActionQueueItem {
  id: string;
  priority: string;
  message: string;
  modelId: string;
  action: string;
}

interface UseDataResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  refetch: () => void;
}

export function useActionQueue(): UseDataResult<ActionQueueItem[]> {
  const [data, setData] = useState<ActionQueueItem[] | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await api.getActionQueue();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch action queue'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { data, error, isLoading, refetch: fetchData };
}
