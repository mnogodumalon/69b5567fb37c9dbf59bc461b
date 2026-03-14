import { useState, useEffect, useMemo, useCallback } from 'react';
import type { KewkErfassung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [kewkErfassung, setKewkErfassung] = useState<KewkErfassung[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kewkErfassungData] = await Promise.all([
        LivingAppsService.getKewkErfassung(),
      ]);
      setKewkErfassung(kewkErfassungData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  return { kewkErfassung, setKewkErfassung, loading, error, fetchAll };
}