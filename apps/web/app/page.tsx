'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import ClientShell from '@/components/ClientShell';
import { api } from '@/lib/api';
export default function Home() {
  const [stats, setStats] = useState({ items: 0, lots: 0, alerts: 0, unchecked: 0 });
  const [hid, setHid] = useState('');
  useEffect(() => { const id = localStorage.getItem('grocery_household') || ''; setHid(id); if (!id) return;
    Promise.all([api(`/inventory/items?householdId=${id}`), api(`/inventory/overview?householdId=${id}`), api(`/suggestions/${id}`), api(`/lists/household/${id}`)])
      .then(([items,lots,alerts,lists]) => setStats({ items: items.length, lots: lots.length, alerts: alerts.length, unchecked: (lists[0]?.entries || []).filter((e:any)=>!e.checked).length })).catch(()=>{});
  }, [hid]);
  return <ClientShell><div className="mb-6"><p className="text-sm font-semibold text-emerald-700">YOUR HOUSEHOLD, IN SYNC</p><h1 className="text-3xl font-bold mt-1">Good food starts with a smarter pantry.</h1><p className="text-gray-600 mt-2">Track what you have, plan what you need, and waste less.</p></div>
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">{[['Catalog items',stats.items],['Inventory lots',stats.lots],['Smart alerts',stats.alerts],['To buy',stats.unchecked]].map(([label,value])=><div key={String(label)} className="bg-white rounded-2xl p-5 border border-gray-200"><p className="text-sm text-gray-500">{label}</p><p className="text-3xl font-bold mt-2">{value}</p></div>)}</div>
    <div className="grid md:grid-cols-3 gap-4 mt-6">{[['🛒','Grocery list','Build a shared shopping list.','/list'],['🥫','Pantry inventory','Check quantities and expiry dates.','/pantry'],['🍲','Recipes','Turn ingredients into a shopping list.','/recipes']].map(([icon,title,desc,href])=><Link href={href} key={title} className="bg-white border rounded-2xl p-5 hover:border-emerald-500"><div className="text-3xl">{icon}</div><h2 className="font-bold mt-3">{title}</h2><p className="text-sm text-gray-600 mt-1">{desc}</p></Link>)}</div>
  </ClientShell>;
}
