"use client";
import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const STATUSES = ["PENDING","CONFIRMED","CHECKED_IN","COMPLETED","CANCELLED","REJECTED","NO_SHOW"];
const fmt = (s?:string)=> (s||"").replaceAll("_"," ");
const badge = (s:string)=>{ const m:any={PENDING:"bg-amber-50 text-amber-700",CONFIRMED:"bg-blue-50 text-blue-700",CHECKED_IN:"bg-indigo-50 text-indigo-700",COMPLETED:"bg-green-50 text-green-700",CANCELLED:"bg-red-50 text-red-700",REJECTED:"bg-red-50 text-red-700",NO_SHOW:"bg-zinc-100 text-zinc-700"}; return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ${m[s]||"bg-black/5 text-brand-black/80"}`}>{fmt(s)}</span>; };
const empty = { customerName:"", phone:"", email:"", partySize:2, date:"", time:"", notes:"", internalNotes:"" };

function startOfWeek(d:Date){ const x=new Date(d); const day=x.getDay(); const diff=(day===0?-6:1-day); x.setDate(x.getDate()+diff); x.setHours(0,0,0,0); return x; }
function ymd(d:Date){ return d.toISOString().slice(0,10); }

export default function AdminReservationsPage() {
  const { push } = useToast();
  const [items,setItems]=useState<any[]>([]);
  const [stats,setStats]=useState<any>(null);
  const [loading,setLoading]=useState(true);
  const [page,setPage]=useState(1); const [total,setTotal]=useState(0);
  const [status,setStatus]=useState(""); const [search,setSearch]=useState(""); const [date,setDate]=useState(""); const [partyMin,setPartyMin]=useState(""); const [partyMax,setPartyMax]=useState(""); const [sort,setSort]=useState("date_asc");
  const [view,setView]=useState<"list"|"calendar">("list");
  const [calMode,setCalMode]=useState<"day"|"week"|"month">("week");
  const [calDate,setCalDate]=useState(new Date());
  const [form,setForm]=useState<any>(empty); const [saving,setSaving]=useState(false);
  const [selected,setSelected]=useState<any>(null); const [detail,setDetail]=useState<any>(null); const [busy,setBusy]=useState<string|null>(null);
  const [reason,setReason]=useState("");

  async function load(p=page){
    setLoading(true);
    try{
      const qs=new URLSearchParams({page:String(p),limit:"20",sort});
      if(status) qs.set("status",status); if(search.trim()) qs.set("search",search.trim()); if(date) qs.set("date",date); if(partyMin) qs.set("partySizeMin",partyMin); if(partyMax) qs.set("partySizeMax",partyMax);
      const d=await apiFetch<any>(`/admin/reservations?${qs.toString()}`);
      setItems(d.reservations||[]); setStats(d.stats||null); setTotal(d.total||0); setPage(d.page||p);
    }catch(e:any){ push(e?.message||"Failed to load reservations","error"); }
    finally{ setLoading(false); }
  }
  async function loadDetail(id:string){ try{ const d=await apiFetch<any>(`/admin/reservations/${id}`); setDetail(d.reservation);}catch(e:any){ push(e?.message||"Failed to load reservation","error"); } }

  useEffect(()=>{ void load(1); },[status,sort]); // eslint-disable-line
  useEffect(()=>{ if(selected?.id) void loadDetail(selected.id); },[selected?.id]); // eslint-disable-line

  async function create(e:React.FormEvent){ e.preventDefault(); setSaving(true); try{
    await apiFetch("/admin/reservations",{method:"POST",body:JSON.stringify({...form, partySize:Number(form.partySize)||1, email:form.email||null, notes:form.notes||null, internalNotes:form.internalNotes||null})});
    push("Reservation created","success"); setForm(empty); await load(1);
  }catch(e:any){ push(e?.message||"Create failed","error"); } finally{ setSaving(false); } }

  async function patch(id:string, body:any, okMsg="Reservation updated"){ setBusy(id); try{ await apiFetch(`/admin/reservations/${id}`,{method:"PATCH",body:JSON.stringify(body)}); push(okMsg,"success"); await load(page); if(selected?.id===id) await loadDetail(id); }catch(e:any){ push(e?.message||"Update failed","error"); } finally{ setBusy(null); } }

  function doStatus(id:string, next:string){
    const needsReason = next==="CANCELLED" || next==="REJECTED";
    const r = needsReason ? (reason || window.prompt("Reason required:") || "") : reason;
    if(needsReason && !String(r).trim()){ push("Reason is required","error"); return; }
    if(!window.confirm(`Change reservation to ${fmt(next)}?`)) return;
    void patch(id, { status: next, reason: String(r).trim() || undefined }, "Status updated");
    setReason("");
  }

  const totalPages = Math.max(1, Math.ceil(total/20));
  const calItems = useMemo(()=>{
    // for calendar, use loaded items; simple approach
    return items;
  },[items]);

  function daysForCalendar(){
    if(calMode==="day") return [new Date(calDate)];
    if(calMode==="week"){ const s=startOfWeek(calDate); return Array.from({length:7},(_,i)=>{const d=new Date(s); d.setDate(s.getDate()+i); return d;}); }
    const first=new Date(calDate.getFullYear(),calDate.getMonth(),1); const start=startOfWeek(first); return Array.from({length:35},(_,i)=>{const d=new Date(start); d.setDate(start.getDate()+i); return d;});
  }
  const days=daysForCalendar();

  return (
    <div className="p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p><h1 className="mt-2 font-display text-4xl text-brand-black">Reservations</h1><p className="mt-2 text-sm text-brand-black/75">Manage bookings, availability, status, and guest history.</p></div>
        <div className="flex gap-2"><Button variant={view==="list"?"primary":"outline"} size="sm" onClick={()=>setView("list")}>List</Button><Button variant={view==="calendar"?"primary":"outline"} size="sm" onClick={()=>setView("calendar")}>Calendar</Button></div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[ ["Today",stats?.today],["Upcoming",stats?.upcoming],["Pending",stats?.pending],["Confirmed",stats?.confirmed],["Checked in",stats?.checkedIn],["Completed",stats?.completed],["Cancelled/Rejected",stats?.cancelled],["No-shows",stats?.noShow] ].map(([k,v]:any)=>(<div key={k} className="rounded-2xl border border-black/10 bg-white p-4"><p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/80">{k}</p><p className="mt-2 font-display text-3xl">{v ?? "—"}</p></div>))}
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, phone, reference..." className="rounded-xl border border-black/10 px-4 py-2.5 text-sm" />
        <select value={status} onChange={e=>setStatus(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All statuses</option>{STATUSES.map(s=><option key={s} value={s}>{fmt(s)}</option>)}</select>
        <input type="date" value={date} onChange={e=>setDate(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm" />
        <select value={sort} onChange={e=>setSort(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="date_asc">Date (soonest)</option><option value="date_desc">Date (latest)</option><option value="newest">Created (newest)</option><option value="oldest">Created (oldest)</option></select>
        <input type="number" min="1" value={partyMin} onChange={e=>setPartyMin(e.target.value)} placeholder="Min party" className="rounded-xl border border-black/10 px-3 py-2.5 text-sm" />
        <input type="number" min="1" value={partyMax} onChange={e=>setPartyMax(e.target.value)} placeholder="Max party" className="rounded-xl border border-black/10 px-3 py-2.5 text-sm" />
        <div className="flex gap-2"><Button onClick={()=>void load(1)}>Apply</Button><Button variant="outline" onClick={()=>{setSearch("");setStatus("");setDate("");setPartyMin("");setPartyMax("");setSort("date_asc"); setTimeout(()=>void load(1),0);}}>Clear</Button></div>
      </div>

      {view==="calendar" && (
        <div className="mt-6 rounded-2xl border border-black/10 bg-white p-4">
          <div className="flex flex-wrap items-center gap-2 justify-between"><div className="flex gap-2"><Button size="sm" variant="outline" onClick={()=>{const d=new Date(calDate); d.setDate(d.getDate()-(calMode==="day"?1:calMode==="week"?7:30)); setCalDate(d);}}>Prev</Button><Button size="sm" variant="outline" onClick={()=>setCalDate(new Date())}>Today</Button><Button size="sm" variant="outline" onClick={()=>{const d=new Date(calDate); d.setDate(d.getDate()+(calMode==="day"?1:calMode==="week"?7:30)); setCalDate(d);}}>Next</Button></div><div className="text-sm font-semibold">{calDate.toLocaleDateString(undefined,{month:"long",year:"numeric",day: calMode==="day"? "numeric":undefined})}</div><div className="flex gap-2">{(["day","week","month"] as const).map(m=><Button key={m} size="sm" variant={calMode===m?"primary":"outline"} onClick={()=>setCalMode(m)}>{m}</Button>)}</div></div>
          <div className={`mt-4 grid gap-3 ${calMode==="month"?"grid-cols-7":"grid-cols-1 md:grid-cols-7"}`}>
            {days.map((d)=>{ const key=ymd(d); const dayItems=calItems.filter(r=>r.date===key); return (
              <div key={key} className="min-h-[120px] rounded-xl border border-black/10 p-2">
                <div className="text-xs font-semibold text-brand-black/80">{d.toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"})}</div>
                <div className="mt-2 space-y-1">{dayItems.slice(0,5).map((r:any)=>(<button key={r.id} onClick={()=>{setSelected(r);}} className="w-full text-left rounded-md bg-black/[0.03] px-2 py-1 text-[11px] hover:bg-black/[0.06]"><div className="font-medium truncate">{r.time} {r.customerName}</div><div className="text-brand-black/70">{fmt(r.status)} · {r.partySize}</div></button>))}{dayItems.length>5 && <div className="text-[11px] text-brand-black/70">+{dayItems.length-5} more</div>}</div>
              </div>
            );})}
          </div>
          <p className="mt-3 text-xs text-brand-black/70">Calendar shows reservations from the currently loaded result set. Use filters/search to refine.</p>
        </div>
      )}

      <div className="mt-8 grid gap-6 xl:grid-cols-[420px_1fr]">
        <form onSubmit={create} className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <h2 className="font-semibold">Create reservation</h2>
          <Input label="Customer name" value={form.customerName} onChange={e=>setForm({...form,customerName:e.target.value})} required />
          <Input label="Phone" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} required />
          <Input label="Email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} />
          <Input label="Party size" type="number" min={1} value={form.partySize} onChange={e=>setForm({...form,partySize:e.target.value})} required />
          <Input label="Date" type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} required />
          <Input label="Time" type="time" value={form.time} onChange={e=>setForm({...form,time:e.target.value})} required />
          <label className="block text-sm">Notes<textarea className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm" rows={2} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} /></label>
          <label className="block text-sm">Internal notes<textarea className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm" rows={2} value={form.internalNotes} onChange={e=>setForm({...form,internalNotes:e.target.value})} /></label>
          <Button type="submit" disabled={saving}>{saving?"Creating...":"Create reservation"}</Button>
        </form>

        <div className="rounded-2xl border border-black/10 bg-white overflow-x-auto">
          {loading ? <p className="p-5 text-sm text-brand-black/75">Loading...</p> : items.length===0 ? <p className="p-5 text-sm text-brand-black/75">No reservations found.</p> : (
            <table className="w-full text-sm min-w-[980px]"><thead><tr className="text-left text-brand-black/80 border-b border-black/10"><th className="p-4">Ref</th><th className="p-4">Customer</th><th className="p-4">Date/Time</th><th className="p-4">Party</th><th className="p-4">Status</th><th className="p-4">Actions</th></tr></thead>
              <tbody>{items.map(r=>(<tr key={r.id} className="border-b border-black/5 hover:bg-black/[0.02]"><td className="p-4 cursor-pointer font-medium" onClick={()=>setSelected(r)}>{r.reference||r.id}</td><td className="p-4"><div>{r.customerName}</div><div className="text-xs text-brand-black/80">{r.phone}</div></td><td className="p-4">{r.date} {r.time}</td><td className="p-4">{r.partySize}</td><td className="p-4">{badge(r.status)}</td><td className="p-4"><div className="flex flex-wrap gap-2">{r.status==="PENDING" && <button onClick={()=>doStatus(r.id,"CONFIRMED")} className="rounded-md border border-black/10 px-2 py-1 text-xs">Confirm</button>}{(r.status==="PENDING"||r.status==="CONFIRMED") && <button onClick={()=>doStatus(r.id,"CANCELLED")} className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-700">Cancel</button>}{r.status==="CONFIRMED" && <button onClick={()=>doStatus(r.id,"CHECKED_IN")} className="rounded-md border border-black/10 px-2 py-1 text-xs">Check in</button>}</div></td></tr>))}</tbody>
            </table>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 text-sm"><Button variant="outline" size="sm" disabled={page<=1} onClick={()=>void load(page-1)}>Prev</Button><span>Page {page} / {totalPages}</span><Button variant="outline" size="sm" disabled={page>=totalPages} onClick={()=>void load(page+1)}>Next</Button></div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30"><div className="h-full w-full max-w-3xl overflow-y-auto bg-[#FBFBFA] border-l border-black/10 shadow-2xl">
          <div className="sticky top-0 flex items-center justify-between border-b border-black/10 bg-white px-5 py-4"><div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/80">Reservation detail</p><h2 className="font-display text-2xl">{detail?.reference || selected.reference || selected.id}</h2></div><button className="rounded-lg border border-black/10 px-3 py-2 text-sm" onClick={()=>{setSelected(null);setDetail(null);}}>Close</button></div>
          {!detail ? <p className="p-5 text-sm text-brand-black/75">Loading...</p> : (
            <div className="space-y-5 p-5">
              <section className="rounded-2xl border border-black/10 bg-white p-5 text-sm grid gap-3 sm:grid-cols-2">
                <div><span className="text-brand-black/80">Status</span><div className="mt-1">{badge(detail.status)}</div></div>
                <div><span className="text-brand-black/80">Created</span><div>{new Date(detail.createdAt).toLocaleString()}</div></div>
                <label className="block text-sm">Customer name<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.customerName||""} onChange={e=>setDetail({...detail,customerName:e.target.value})} /></label>
                <label className="block text-sm">Phone<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.phone||""} onChange={e=>setDetail({...detail,phone:e.target.value})} /></label>
                <label className="block text-sm">Email<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.email||""} onChange={e=>setDetail({...detail,email:e.target.value})} /></label>
                <label className="block text-sm">Party size<input type="number" min={1} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.partySize||1} onChange={e=>setDetail({...detail,partySize:Number(e.target.value)})} /></label>
                <label className="block text-sm">Date<input type="date" className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.date||""} onChange={e=>setDetail({...detail,date:e.target.value})} /></label>
                <label className="block text-sm">Time<input type="time" className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.time||""} onChange={e=>setDetail({...detail,time:e.target.value})} /></label>
                <label className="block text-sm sm:col-span-2">Special requests<textarea className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" rows={2} value={detail.notes||""} onChange={e=>setDetail({...detail,notes:e.target.value})} /></label>
                <label className="block text-sm sm:col-span-2">Internal notes (private)<textarea className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" rows={2} value={detail.internalNotes||""} onChange={e=>setDetail({...detail,internalNotes:e.target.value})} /></label>
                <div className="sm:col-span-2 flex flex-wrap gap-2"><Button size="sm" onClick={()=>void patch(detail.id,{customerName:detail.customerName,phone:detail.phone,email:detail.email||null,partySize:Number(detail.partySize),date:detail.date,time:detail.time,notes:detail.notes||null,internalNotes:detail.internalNotes||null},"Reservation saved")}>Save changes</Button></div>
              </section>

              <section className="rounded-2xl border border-black/10 bg-white p-5">
                <h3 className="font-semibold">Status actions</h3>
                <p className="mt-1 text-xs text-brand-black/80">Cancellation/rejection require a reason.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {detail.status==="PENDING" && <Button size="sm" variant="outline" onClick={()=>doStatus(detail.id,"CONFIRMED")}>Confirm</Button>}
                  {detail.status==="PENDING" && <Button size="sm" variant="outline" onClick={()=>doStatus(detail.id,"REJECTED")}>Reject</Button>}
                  {(detail.status==="PENDING"||detail.status==="CONFIRMED") && <Button size="sm" variant="outline" onClick={()=>doStatus(detail.id,"CANCELLED")}>Cancel</Button>}
                  {detail.status==="CONFIRMED" && <Button size="sm" variant="outline" onClick={()=>doStatus(detail.id,"CHECKED_IN")}>Check in</Button>}
                  {detail.status==="CHECKED_IN" && <Button size="sm" variant="outline" onClick={()=>doStatus(detail.id,"COMPLETED")}>Complete</Button>}
                  {(detail.status==="CONFIRMED"||detail.status==="CHECKED_IN") && <Button size="sm" variant="outline" onClick={()=>doStatus(detail.id,"NO_SHOW")}>No-show</Button>}
                </div>
                <label className="block text-sm mt-3">Reason (for cancel/reject)<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={reason} onChange={e=>setReason(e.target.value)} /></label>
              </section>

              <section className="rounded-2xl border border-black/10 bg-white p-5">
                <h3 className="font-semibold">History</h3>
                <div className="mt-3 space-y-3 text-sm">{(detail.statusHistory||[]).length===0 ? <p className="text-brand-black/75">No history recorded.</p> : detail.statusHistory.map((h:any,i:number)=>(<div key={i} className="flex gap-3"><div className="mt-1 h-2.5 w-2.5 rounded-full bg-accent shrink-0" /><div><div className="font-medium">{fmt(h.action)} · {fmt(h.status)}</div><div className="text-xs text-brand-black/80">{new Date(h.createdAt).toLocaleString()}{h.actorRole?` · ${h.actorRole}`:""}{h.note?` · ${h.note}`:""}</div></div></div>))}</div>
              </section>
            </div>
          )}
        </div></div>
      )}
    </div>
  );
}
