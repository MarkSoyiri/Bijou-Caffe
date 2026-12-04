"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROLE_PERMISSIONS } from "@bijou/shared";

const DEPTS = ["Administration","Kitchen","Delivery","Customer Support","Management","Other"];
const ROLES = ["ADMIN","MANAGER","KITCHEN_STAFF","RIDER"];
const EMP_TYPES = ["FULL_TIME","PART_TIME","CONTRACT","INTERN"];
const EMP_STATUSES = ["ACTIVE","INACTIVE","SUSPENDED"];
const empty = { fullName:"", email:"", phone:"", password:"", role:"MANAGER", accountStatus:"ACTIVE", employeeId:"", department:"Administration", jobTitle:"", employmentType:"FULL_TIME", employmentStatus:"ACTIVE", startDate:"", emergencyContactName:"", emergencyContactPhone:"", profilePhoto:"", internalNotes:"" };

function Badge({children}:{children:any}){ return <span className="inline-flex rounded-full bg-black/5 px-2.5 py-1 text-[11px] font-semibold uppercase text-brand-black/80">{children}</span>; }

export default function AdminStaffPage() {
  const { push } = useToast();
  const [staff,setStaff]=useState<any[]>([]);
  const [stats,setStats]=useState<any>(null);
  const [loading,setLoading]=useState(true);
  const [page,setPage]=useState(1); const [total,setTotal]=useState(0);
  const [search,setSearch]=useState(""); const [department,setDepartment]=useState(""); const [role,setRole]=useState(""); const [accountStatus,setAccountStatus]=useState(""); const [sort,setSort]=useState("newest");
  const [form,setForm]=useState<any>(empty); const [saving,setSaving]=useState(false);
  const [selected,setSelected]=useState<any>(null); const [detail,setDetail]=useState<any>(null); const [activity,setActivity]=useState<any[]>([]);
  const [leave,setLeave]=useState<any[]>([]); const [leaveForm,setLeaveForm]=useState({userId:"",startDate:"",endDate:"",type:"GENERAL",reason:""});

  async function load(p=page){
    setLoading(true);
    try{
      const qs=new URLSearchParams({page:String(p),limit:"20",sort});
      if(search.trim()) qs.set("search",search.trim()); if(department) qs.set("department",department); if(role) qs.set("role",role); if(accountStatus) qs.set("accountStatus",accountStatus);
      const [d,s,l]=await Promise.all([apiFetch<any>(`/admin/staff?${qs.toString()}`), apiFetch<any>("/admin/staff/stats").catch(()=>null), apiFetch<any>("/admin/staff/leave-requests").catch(()=>({leaveRequests:[]}))]);
      setStaff(d.staff||[]); setTotal(d.total||0); setPage(d.page||p); if(s?.stats) setStats(s.stats); setLeave(l.leaveRequests||[]);
    }catch(e:any){ push(e?.message||"Failed to load staff","error"); }
    finally{ setLoading(false); }
  }
  async function loadDetail(id:string){ try{ const [d,a]=await Promise.all([apiFetch<any>(`/admin/staff/${id}`), apiFetch<any>(`/admin/staff/${id}/activity`).catch(()=>({activity:[]}))]); setDetail(d.staff); setActivity(a.activity||[]);}catch(e:any){ push(e?.message||"Failed to load employee","error"); } }
  useEffect(()=>{ void load(1); },[department,role,accountStatus,sort]); // eslint-disable-line
  useEffect(()=>{ if(selected?.id) void loadDetail(selected.id); },[selected?.id]); // eslint-disable-line

  async function create(e:React.FormEvent){ e.preventDefault(); setSaving(true); try{
    await apiFetch("/admin/staff",{method:"POST",body:JSON.stringify({...form, phone:form.phone||null, startDate:form.startDate||null, emergencyContactName:form.emergencyContactName||null, emergencyContactPhone:form.emergencyContactPhone||null, profilePhoto:form.profilePhoto||null, internalNotes:form.internalNotes||null})});
    push("Employee created","success"); setForm(empty); await load(1);
  }catch(e:any){ push(e?.message||"Create failed","error"); } finally{ setSaving(false); } }

  async function patch(id:string, body:any, msg="Updated"){ try{ await apiFetch(`/admin/staff/${id}`,{method:"PATCH",body:JSON.stringify(body)}); push(msg,"success"); await load(page); if(selected?.id===id) await loadDetail(id); }catch(e:any){ push(e?.message||"Update failed","error"); } }

  async function submitLeave(e:React.FormEvent){ e.preventDefault(); try{ await apiFetch("/admin/staff/leave-requests",{method:"POST",body:JSON.stringify(leaveForm)}); push("Leave request submitted","success"); setLeaveForm({userId:"",startDate:"",endDate:"",type:"GENERAL",reason:""}); await load(page);}catch(e:any){ push(e?.message||"Leave request failed","error"); } }
  async function reviewLeave(id:string, status:string){ const reviewNote = status==="REJECTED" ? (window.prompt("Rejection reason")||"") : ""; if(status==="REJECTED" && !reviewNote.trim()) return; try{ await apiFetch(`/admin/staff/leave-requests/${id}`,{method:"PATCH",body:JSON.stringify({status, reviewNote})}); push("Leave reviewed","success"); await load(page);}catch(e:any){ push(e?.message||"Review failed","error"); } }

  const totalPages = Math.max(1, Math.ceil(total/20));

  return (
    <div className="p-6 sm:p-8">
      <div><p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p><h1 className="mt-2 font-display text-4xl text-brand-black">Staff & Team Management</h1><p className="mt-2 text-sm text-brand-black/75">Manage employees, roles, availability, leave, and activity.</p></div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[ ["Total employees",stats?.totalEmployees],["Active",stats?.activeEmployees],["Inactive",stats?.inactiveEmployees],["Pending leave",stats?.pendingLeaveRequests],["Departments",stats?.byDepartment?.length] ].map(([k,v]:any)=>(<div key={k} className="rounded-2xl border border-black/10 bg-white p-4"><p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/80">{k}</p><p className="mt-2 font-display text-3xl">{v ?? "—"}</p></div>))}
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, email, phone..." className="rounded-xl border border-black/10 px-4 py-2.5 text-sm" />
        <select value={department} onChange={e=>setDepartment(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All departments</option>{DEPTS.map(d=><option key={d} value={d}>{d}</option>)}</select>
        <select value={role} onChange={e=>setRole(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All roles</option>{ROLES.map(r=><option key={r} value={r}>{r}</option>)}</select>
        <select value={accountStatus} onChange={e=>setAccountStatus(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All statuses</option><option value="ACTIVE">ACTIVE</option><option value="SUSPENDED">SUSPENDED</option><option value="DISABLED">DISABLED</option></select>
        <select value={sort} onChange={e=>setSort(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="name_asc">Name A-Z</option><option value="name_desc">Name Z-A</option></select>
      </div>
      <div className="mt-3 flex gap-2"><Button onClick={()=>void load(1)}>Apply</Button><Button variant="outline" onClick={()=>{setSearch("");setDepartment("");setRole("");setAccountStatus("");setSort("newest"); setTimeout(()=>void load(1),0);}}>Clear</Button></div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[420px_1fr]">
        <form onSubmit={create} className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <h2 className="font-semibold">Create employee</h2>
          <Input label="Full name" value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})} required />
          <Input label="Email" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required />
          <Input label="Phone" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} />
          <Input label="Temporary password" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required />
          <label className="block text-sm">Role<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>{ROLES.map(r=><option key={r} value={r}>{r}</option>)}</select></label>
          <label className="block text-sm">Department<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.department} onChange={e=>setForm({...form,department:e.target.value})}>{DEPTS.map(d=><option key={d} value={d}>{d}</option>)}</select></label>
          <Input label="Job title" value={form.jobTitle} onChange={e=>setForm({...form,jobTitle:e.target.value})} />
          <label className="block text-sm">Employment type<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.employmentType} onChange={e=>setForm({...form,employmentType:e.target.value})}>{EMP_TYPES.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
          <Input label="Start date" type="date" value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})} />
          <Input label="Emergency contact name" value={form.emergencyContactName} onChange={e=>setForm({...form,emergencyContactName:e.target.value})} />
          <Input label="Emergency contact phone" value={form.emergencyContactPhone} onChange={e=>setForm({...form,emergencyContactPhone:e.target.value})} />
          <Button type="submit" disabled={saving}>{saving?"Creating...":"Create employee"}</Button>
        </form>

        <div className="space-y-6 min-w-0">
          <div className="rounded-2xl border border-black/10 bg-white overflow-x-auto">
            {loading ? <p className="p-5 text-sm text-brand-black/75">Loading...</p> : staff.length===0 ? <p className="p-5 text-sm text-brand-black/75">No staff found.</p> : (
              <table className="w-full text-sm min-w-[900px]"><thead><tr className="text-left text-brand-black/80 border-b border-black/10"><th className="p-4">Employee</th><th className="p-4">Department</th><th className="p-4">Role</th><th className="p-4">Status</th><th className="p-4">Actions</th></tr></thead>
                <tbody>{staff.map(s=>(<tr key={s.id} className="border-b border-black/5"><td className="p-4 cursor-pointer" onClick={()=>setSelected(s)}><div className="font-medium">{s.fullName}</div><div className="text-xs text-brand-black/80">{s.email}</div><div className="text-xs text-brand-black/80">{s.employee?.employeeId || "—"}</div></td><td className="p-4">{s.employee?.department || "—"}<div className="text-xs text-brand-black/80">{s.employee?.jobTitle || ""}</div></td><td className="p-4"><Badge>{s.role}</Badge></td><td className="p-4"><Badge>{s.accountStatus}</Badge></td><td className="p-4"><div className="flex gap-2 flex-wrap"><button className="text-accent text-xs" onClick={()=>void patch(s.id,{accountStatus:s.accountStatus==="ACTIVE"?"SUSPENDED":"ACTIVE"})}>{s.accountStatus==="ACTIVE"?"Suspend":"Activate"}</button><button className="text-xs text-brand-black/75" onClick={()=>setSelected(s)}>View</button></div></td></tr>))}</tbody>
              </table>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm"><Button variant="outline" size="sm" disabled={page<=1} onClick={()=>void load(page-1)}>Prev</Button><span>Page {page} / {totalPages}</span><Button variant="outline" size="sm" disabled={page>=totalPages} onClick={()=>void load(page+1)}>Next</Button></div>

          <div className="rounded-2xl border border-black/10 bg-white p-5 overflow-hidden">
            <h2 className="font-semibold">Roles & permissions</h2>
            <p className="mt-1 text-xs text-brand-black/80">Current role-permission mapping (read-only). Custom role editing requires compatible RBAC extension.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 text-sm">{Object.entries(ROLE_PERMISSIONS).map(([role, perms]:any)=>(<div key={role} className="rounded-xl border border-black/10 p-3 min-w-0"><div className="font-medium truncate" title={role}>{role}</div><div className="mt-1 text-xs text-brand-black/80">{(perms as string[]).length} permissions</div></div>))}</div>
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-5">
            <h2 className="font-semibold">Leave requests</h2>
            <form onSubmit={submitLeave} className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm sm:col-span-2">Employee<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={leaveForm.userId} onChange={e=>setLeaveForm({...leaveForm,userId:e.target.value})} required><option value="">Select employee</option>{staff.map(s=><option key={s.id} value={s.id}>{s.fullName}</option>)}</select></label>
              <Input label="Start date" type="date" value={leaveForm.startDate} onChange={e=>setLeaveForm({...leaveForm,startDate:e.target.value})} required />
              <Input label="End date" type="date" value={leaveForm.endDate} onChange={e=>setLeaveForm({...leaveForm,endDate:e.target.value})} required />
              <Input label="Type" value={leaveForm.type} onChange={e=>setLeaveForm({...leaveForm,type:e.target.value})} />
              <Input label="Reason" value={leaveForm.reason} onChange={e=>setLeaveForm({...leaveForm,reason:e.target.value})} />
              <div className="sm:col-span-2"><Button type="submit" size="sm">Submit leave request</Button></div>
            </form>
            <div className="mt-4 space-y-2">{leave.length===0 ? <p className="text-sm text-brand-black/75">No leave requests.</p> : leave.slice(0,10).map((l:any)=>(<div key={l.id} className="rounded-xl border border-black/10 p-3 text-sm"><div className="flex justify-between gap-3"><div><div className="font-medium">{l.user?.fullName || l.userId}</div><div className="text-xs text-brand-black/80">{new Date(l.startDate).toLocaleDateString()} - {new Date(l.endDate).toLocaleDateString()} · {l.type} · {l.status}</div></div>{l.status==="PENDING" && <div className="flex gap-2"><button className="text-xs text-accent" onClick={()=>void reviewLeave(l.id,"APPROVED")}>Approve</button><button className="text-xs text-red-600" onClick={()=>void reviewLeave(l.id,"REJECTED")}>Reject</button></div>}</div></div>))}</div>
          </div>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30"><div className="h-full w-full max-w-3xl overflow-y-auto bg-[#FBFBFA] border-l border-black/10 shadow-2xl">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-black/10 bg-white px-5 py-4"><div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/80">Employee detail</p><h2 className="font-display text-2xl">{detail?.fullName || selected.fullName}</h2></div><button className="rounded-lg border border-black/10 px-3 py-2 text-sm" onClick={()=>{setSelected(null);setDetail(null);setActivity([]);}}>Close</button></div>
          {!detail ? <p className="p-5 text-sm text-brand-black/75">Loading...</p> : (
            <div className="space-y-5 p-5">
              <section className="rounded-2xl border border-black/10 bg-white p-5 text-sm grid gap-3 sm:grid-cols-2">
                <label className="block">Full name<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.fullName||""} onChange={e=>setDetail({...detail,fullName:e.target.value})} /></label>
                <label className="block">Phone<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.phone||""} onChange={e=>setDetail({...detail,phone:e.target.value})} /></label>
                <label className="block">Role<select className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.role||""} onChange={e=>setDetail({...detail,role:e.target.value})}>{ROLES.map(r=><option key={r} value={r}>{r}</option>)}</select></label>
                <label className="block">Account status<select className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.accountStatus||""} onChange={e=>setDetail({...detail,accountStatus:e.target.value})}><option value="ACTIVE">ACTIVE</option><option value="SUSPENDED">SUSPENDED</option><option value="DISABLED">DISABLED</option></select></label>
                <label className="block">Department<select className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.employee?.department||"Other"} onChange={e=>setDetail({...detail,employee:{...(detail.employee||{}),department:e.target.value}})}>{DEPTS.map(d=><option key={d} value={d}>{d}</option>)}</select></label>
                <label className="block">Job title<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.employee?.jobTitle||""} onChange={e=>setDetail({...detail,employee:{...(detail.employee||{}),jobTitle:e.target.value}})} /></label>
                <label className="block">Employment type<select className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.employee?.employmentType||"FULL_TIME"} onChange={e=>setDetail({...detail,employee:{...(detail.employee||{}),employmentType:e.target.value}})}>{EMP_TYPES.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
                <label className="block">Employment status<select className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.employee?.employmentStatus||"ACTIVE"} onChange={e=>setDetail({...detail,employee:{...(detail.employee||{}),employmentStatus:e.target.value}})}>{EMP_STATUSES.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
                <label className="block sm:col-span-2">Internal notes<textarea className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" rows={3} value={detail.employee?.internalNotes||""} onChange={e=>setDetail({...detail,employee:{...(detail.employee||{}),internalNotes:e.target.value}})} /></label>
                <div className="sm:col-span-2"><Button size="sm" onClick={()=>void patch(detail.id,{fullName:detail.fullName,phone:detail.phone,role:detail.role,accountStatus:detail.accountStatus,department:detail.employee?.department,jobTitle:detail.employee?.jobTitle,employmentType:detail.employee?.employmentType,employmentStatus:detail.employee?.employmentStatus,internalNotes:detail.employee?.internalNotes||null},"Employee saved")}>Save changes</Button></div>
              </section>

              <section className="rounded-2xl border border-black/10 bg-white p-5">
                <h3 className="font-semibold">Activity timeline</h3>
                <div className="mt-3 space-y-3 text-sm">{activity.length===0 ? <p className="text-brand-black/75">No activity recorded.</p> : activity.map((a:any)=>(<div key={a.id} className="flex gap-3"><div className="mt-1 h-2.5 w-2.5 rounded-full bg-accent shrink-0" /><div><div className="font-medium">{a.action}</div><div className="text-xs text-brand-black/80">{new Date(a.createdAt).toLocaleString()}{a.resourceType?` · ${a.resourceType}`:""}{a.reason?` · ${a.reason}`:""}</div></div></div>))}</div>
              </section>
            </div>
          )}
        </div></div>
      )}
    </div>
  );
}
