// Global In-Memory Cache Store for Hospital Dashboard queries
export const dashboardCache = new Map<string, { data: any; timestamp: number }>();

export function invalidateDashboardCache(hospitalId?: string) {
  if (hospitalId) {
    dashboardCache.delete(hospitalId);
  } else {
    dashboardCache.clear();
  }
}

