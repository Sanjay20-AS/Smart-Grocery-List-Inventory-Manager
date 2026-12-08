'use client';
import { useEffect, useState } from 'react';
import ClientShell from '@/components/ClientShell';
import { api } from '@/lib/api';
export default function ListPage() {
  const [hid,setHid]=useState(''); const [list,setList]=useState<any>(null); const [text,setText]=useState(''); const [qty,setQty]=useState('1'); const [error,setError]=useState('');
  async function load(id:string) { const lists=await api(`/lists/household/${id}`); setList(lists[0] || null); if (lists[0]) localStorage.setItem('grocery_last_list',JSON.stringify(lists[0])); }
  useEffect(()=>{const id=localStorage.getItem('grocery_household')||'';setHid(id);if(id)load(id).catch(e=>setError(e.message));},[]);
  async function add(e:React.FormEvent){e.preventDefault();if(!list||!text.trim())return;try{await api(`/lists/${list.id}/entries`,{method:'POST',body:JSON.stringify({customText:text.trim(),qty:Number(qty),source:'manual'})});setText('');await load(hid);}catch(e:any){setError(e.message);}}
  async function toggle(entry:any){await api(`/lists/entries/${entry.id}/check`,{method:'PATCH',body:JSON.stringify({checked:!entry.checked})});await load(hid);}
  const entries=list?.entries||[];
  const groups=entries.reduce((acc:any,e:any)=>{const aisle=e.item?.preferredAisle||'Other';(acc[aisle] ||= []).push(e);return acc;},{});
  return <ClientShell><div className="flex justify-between items-end gap-3"><div><p className="text-sm text-emerald-700 font-semibold">SHOPPING PLAN</p><h1 className="text-3xl font-bold">Grocery list</h1></div><span className="text-sm text-gray-500">{entries.filter((e:any)=>!e.checked).length} remaining</span></div>
    <form onSubmit={add} className="bg-white border rounded-2xl p-4 mt-5 flex flex-wrap gap-2"><input className="border rounded-xl px-3 py-2 flex-1 min-w-40" placeholder="Add an item (e.g. bananas)" value={text} onChange={e=>setText(e.target.value)}/><input className="border rounded-xl px-3 py-2 w-20" type="number" min="0.1" step="0.1" value={qty} onChange={e=>setQty(e.target.value)}/><button className="bg-emerald-800 text-white rounded-xl px-5 py-2">Add item</button></form>
    {error&&<p className="text-red-600 text-sm mt-3">{error}</p>}
    <div className="mt-5 space-y-4">{Object.entries(groups).map(([aisle,items]:any)=><section key={aisle} className="bg-white border rounded-2xl p-4"><h2 className="font-bold mb-3">{aisle}</h2><div className="space-y-2">{items.map((e:any)=><label key={e.id} className="flex gap-3 items-center border-b last:border-0 pb-2"><input type="checkbox" checked={e.checked} onChange={()=>toggle(e)} className="h-4 w-4 accent-emerald-700"/><span className={e.checked?'line-through text-gray-400':'font-medium'}>{e.item?.name||e.customText}</span><span className="ml-auto text-xs text-gray-500">{e.qty??''} {e.unit||''} · {e.source||'manual'}</span></label>)}</div></section>)}</div>
    {!entries.length&&<p className="text-center text-gray-500 py-12">Your list is empty. Add your first grocery item above.</p>}
  </ClientShell>;
}
