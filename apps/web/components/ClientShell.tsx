'use client';
import { useEffect, useState } from 'react';
import { api, saveToken } from '@/lib/api';
export default function ClientShell({ children }: { children: React.ReactNode }) {
  const [household, setHousehold] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    async function init() {
      try {
        let h = await api('/households');
        if (!h.length) h = [await api('/households', { method: 'POST', body: JSON.stringify({ name: 'My Household' }) })];
        if (alive) { setHousehold(h[0]); localStorage.setItem('grocery_household', h[0].id); }
      } catch {
        // Seed account convenience for local portfolio demo.
        try {
          const r = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/auth/login`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'demo@grocery.local', password: 'GroceryDemo123!' })
          });
          if (r.ok) { const data = await r.json(); saveToken(data.token); const h = await api('/households'); if (alive) { setHousehold(h[0]); localStorage.setItem('grocery_household', h[0].id); } }
          else setError('Please start the API and sign in with the demo account.');
        } catch { setError('Cannot connect to API. Start the Docker services or local API.'); }
      }
    }
    init(); return () => { alive = false; };
  }, []);
  return <>{error && <div className="mb-4 rounded-xl bg-amber-100 p-3 text-sm">{error}</div>}
    {household && <div className="mb-4 text-xs text-gray-500">Household: {household.name}</div>}
    {ReactChildren(children, household?.id)}
  </>;
}
function ReactChildren(children: React.ReactNode, householdId?: string) {
  return <div data-household-id={householdId || ''}>{children}</div>;
}
