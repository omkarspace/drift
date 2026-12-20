"use client";

import { useState, useEffect } from "react";
import { Action } from "@/features/actions/types";
const mockActions: Action[] = [];

interface WeeklyStats {
  totalModels: number;
  activeModels: number;
  remediations: number;
  lossPrevented: number;
  systemFidelity: number;
  fidelityChange: number;
  alertsTriggered: number;
  avgDrift: number;
}

interface DashboardData {
  actions: Action[];
  weeklyStats: WeeklyStats | null;
  isLoading: boolean;
  error: string | null;
  dataSource: 'mock' | 'api';
}

// Mock weekly stats
const mockWeeklyStats: WeeklyStats = {
  totalModels: 42,
  activeModels: 38,
  remediations: 3,
  lossPrevented: 40000,
  systemFidelity: 98,
  fidelityChange: 2,
  alertsTriggered: 12,
  avgDrift: 4.2
};

export function useDashboardData(useMockData: boolean = true) {
  const [data, setData] = useState<DashboardData>({
    actions: [],
    weeklyStats: null,
    isLoading: true,
    error: null,
    dataSource: 'mock'
  });

  useEffect(() => {
    const fetchData = async () => {
      setData(prev => ({ ...prev, isLoading: true, error: null }));

      if (useMockData) {
        // Use mock data (instant for UI development)
        await new Promise(resolve => setTimeout(resolve, 300)); // Simulate network
        
        setData({
          actions: mockActions,
          weeklyStats: mockWeeklyStats,
          isLoading: false,
          error: null,
          dataSource: 'mock'
        });
        return;
      }

      // Use real API (for production)
      try {
        const [actionsRes, statsRes] = await Promise.all([
          fetch('/api/actions/queue').then(res => {
            if (!res.ok) throw new Error('Failed to fetch actions');
            return res.json();
          }),
          fetch('/api/analytics/weekly-recap').then(res => {
            if (!res.ok) throw new Error('Failed to fetch weekly stats');
            return res.json();
          })
        ]);

        setData({
          actions: actionsRes.actions || [],
          weeklyStats: statsRes,
          isLoading: false,
          error: null,
          dataSource: 'api'
        });
      } catch (err) {
        setData(prev => ({
          ...prev,
          isLoading: false,
          error: err instanceof Error ? err.message : 'Failed to fetch data',
          dataSource: 'api'
        }));
      }
    };

    fetchData();
  }, [useMockData]);

  return data;
}

// Hook for individual action execution
export function useActionExecutor() {
  const [isExecuting, setIsExecuting] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  const executeAction = async (actionId: string, options?: { dryRun?: boolean; deployImmediate?: boolean }) => {
    setIsExecuting(true);
    setResult(null);

    try {
      // In production, this would be a real API call
      // POST /api/actions/{id}/execute
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate execution

      setResult({
        success: true,
        message: options?.dryRun 
          ? 'Dry run completed successfully. Ready for production deployment.'
          : 'Action executed successfully.'
      });
    } catch (err) {
      setResult({
        success: false,
        message: err instanceof Error ? err.message : 'Action failed'
      });
    } finally {
      setIsExecuting(false);
    }

    return result;
  };

  return { executeAction, isExecuting, result };
}

// Hook for real-time updates
export function useRealTimeUpdates(enabled: boolean = false) {
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  useEffect(() => {
    if (!enabled) return;

    // In production, this would be a WebSocket connection
    // For now, simulate with polling
    const interval = setInterval(() => {
      setLastUpdate(new Date());
    }, 30000); // Update every 30 seconds

    setIsConnected(true);

    return () => {
      clearInterval(interval);
      setIsConnected(false);
    };
  }, [enabled]);

  return { isConnected, lastUpdate };
}