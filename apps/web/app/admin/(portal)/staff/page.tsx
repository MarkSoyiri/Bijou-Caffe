"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROLE_PERMISSIONS } from "@bijou/shared";

const DEPTS = ["Administration", "Kitchen", "Delivery", "Customer Support", "Management", "Other"] as const;
const ROLES = ["ADMIN", "MANAGER", "KITCHEN_STAFF", "RIDER"] as const;
const EMP_TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"] as const;
const EMP_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED"] as const;
const ACCOUNT_STATUSES = ["ACTIVE", "SUSPENDED", "DISABLED"] as const;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const empty = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  role: "MANAGER",
  accountStatus: "ACTIVE",
  employeeId: "",
  department: "Administration",
  jobTitle: "",
  employmentType: "FULL_TIME",
  employmentStatus: "ACTIVE",
  startDate: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  profilePhoto: "",
  internalNotes: "",
};

function Badge({ children, tone = "neutral" }: { children: any; tone?: "neutral" | "good" | "warn" | "bad" }) {
  const tones: Record<string, string> = {
    neutral: "bg-black/5 text-brand-black/80",
    good: "bg-emerald-50 text-emerald-800",
    warn: "bg-amber-50 text-amber-800",
    bad: "bg-red-50 text-red-700",
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${tones[tone]}`}>{children}</span>;
}

function statusTone(v?: string) {
  if (v === "ACTIVE" || v === "APPROVED") return "good" as const;
  if (v === "SUSPENDED" || v === "PENDING") return "warn" as const;
  if (v === "DISABLED" || v === "INACTIVE" || v === "REJECTED") return "bad" as const;
  return "neutral" as const;
}

function fmtDate(v?: string | null) {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString();
}
function fmtDateTime(v?: string | null) {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}

export default function AdminStaffPage() {
  const { push } = useToast();
  const [staff, setStaff] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [rolesInfo, setRolesInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [role, setRole] = useState("");
  const [accountStatus, setAccountStatus] = useState("");
  const [employmentStatus, setEmploymentStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [form, setForm] = useState<any>(empty);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [detail, setDetail] = useState<any>(null);
  const [activity, setActivity] = useState<any[]>([]);
  const [leave, setLeave] = useState<any[]>([]);
  const [allLeave, setAllLeave] = useState<any[]>([]);
  const [leaveForm, setLeaveForm] = useState({ userId: "", startDate: "", endDate: "", type: "ANNUAL", reason: "" });
  const [availability, setAvailability] = useState<any[]>([]);
  const [clockRecords, setClockRecords] = useState<any[]>([]);
  const [availabilityForm, setAvailabilityForm] = useState({ userId: "", type: "WEEKLY", dayOfWeek: "1", date: "", startTime: "09:00", endTime: "17:00", status: "AVAILABLE", notes: "" });
  const [detailTab, setDetailTab] = useState<"profile" | "leave" | "availability" | "activity">("profile");

  async function load(p = page) {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p), limit: "20", sort });
      if (search.trim()) qs.set("search", search.trim());
      if (department) qs.set("department", department);
      if (role) qs.set("role", role);
      if (accountStatus) qs.set("accountStatus", accountStatus);
      if (employmentStatus) qs.set("employmentStatus", employmentStatus);
      const [d, s, l, r] = await Promise.all([
        apiFetch<any>(`/admin/staff?${qs.toString()}`),
        apiFetch<any>("/admin/staff/stats").catch(() => null),
        apiFetch<any>("/admin/staff/leave-requests").catch(() => ({ leaveRequests: [] })),
        apiFetch<any>("/admin/staff/roles").catch(() => null),
      ]);
      setStaff(d.staff || []);
      setTotal(d.total || 0);
      setPage(d.page || p);
      setTotalPages(d.totalPages || Math.max(1, Math.ceil((d.total || 0) / 20)));
      if (s?.stats) setStats(s.stats);
      setAllLeave(l.leaveRequests || []);
      if (r) setRolesInfo(r);
    } catch (e: any) {
      push(e?.message || "Failed to load staff", "error");
    } finally {
      setLoading(false);
    }
  }

  async function loadDetail(id: string) {
    try {
      const [d, a, lr, av, cr] = await Promise.all([
        apiFetch<any>(`/admin/staff/${id}`),
        apiFetch<any>(`/admin/staff/${id}/activity`).catch(() => ({ activity: [] })),
        apiFetch<any>(`/admin/staff/${id}/leave-requests`).catch(() => ({ leaveRequests: [] })),
        apiFetch<any>(`/admin/staff/${id}/availability`).catch(() => ({ availability: [] })),
        apiFetch<any>(`/admin/staff/${id}/clock-records`).catch(() => ({ clockRecords: [] })),
      ]);
      setDetail(d.staff);
      setActivity(a.activity || []);
      setLeave(lr.leaveRequests || []);
      setAvailability(av.availability || []);
      setClockRecords(cr.clockRecords || []);
    } catch (e: any) {
      push(e?.message || "Failed to load employee", "error");
    }
  }

  useEffect(() => { void load(1); }, [department, role, accountStatus, employmentStatus, sort]); // eslint-disable-line
  useEffect(() => { if (selected?.id) void loadDetail(selected.id); }, [selected?.id]); // eslint-disable-line

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: any = {
        ...form,
        phone: form.phone || null,
        startDate: form.startDate || null,
        emergencyContactName: form.emergencyContactName || null,
        emergencyContactPhone: form.emergencyContactPhone || null,
        profilePhoto: form.profilePhoto || null,
        internalNotes: form.internalNotes || null,
        employeeId: form.employeeId || undefined,
      };
      if (!payload.password) delete payload.password;
      await apiFetch("/admin/staff", { method: "POST", body: JSON.stringify(payload) });
      push("Employee saved", "success");
      setForm(empty);
      await load(1);
    } catch (e: any) {
      push(e?.message || "Create failed", "error");
    } finally {
      setSaving(false);
    }
  }

  async function patch(id: string, body: any, msg = "Updated") {
    try {
      await apiFetch(`/admin/staff/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      push(msg, "success");
      await load(page);
      if (selected?.id === id) await loadDetail(id);
    } catch (e: any) {
      push(e?.message || "Update failed", "error");
    }
  }

  async function setStatus(id: string, next: string) {
    try {
      await apiFetch(`/admin/staff/${id}/status`, { method: "POST", body: JSON.stringify({ accountStatus: next }) });
      push(`Employee ${next.toLowerCase()}`, "success");
      await load(page);
      if (selected?.id === id) await loadDetail(id);
    } catch (e: any) {
      push(e?.message || "Status update failed", "error");
    }
  }

  async function submitLeave(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/admin/staff/leave-requests", { method: "POST", body: JSON.stringify(leaveForm) });
      push("Leave request submitted", "success");
      setLeaveForm({ userId: "", startDate: "", endDate: "", type: "ANNUAL", reason: "" });
      await load(page);
      if (selected?.id && leaveForm.userId === selected.id) await loadDetail(selected.id);
    } catch (e: any) {
      push(e?.message || "Leave request failed", "error");
    }
  }

  async function reviewLeave(id: string, status: string) {
    const reviewNote = status === "REJECTED" ? (window.prompt("Rejection reason (required)") || "") : "";
    if (status === "REJECTED" && !reviewNote.trim()) return;
    try {
      await apiFetch(`/admin/staff/leave-requests/${id}`, { method: "PATCH", body: JSON.stringify({ status, reviewNote: reviewNote || undefined }) });
      push("Leave reviewed", "success");
      await load(page);
      if (selected?.id) await loadDetail(selected.id);
    } catch (e: any) {
      push(e?.message || "Review failed", "error");
    }
  }

  async function submitAvailability(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/admin/staff/availability", {
        method: "POST",
        body: JSON.stringify({
          userId: availabilityForm.userId,
          type: availabilityForm.type,
          dayOfWeek: availabilityForm.type === "WEEKLY" ? Number(availabilityForm.dayOfWeek) : null,
          date: availabilityForm.type === "DATE" ? availabilityForm.date : null,
          startTime: availabilityForm.startTime,
          endTime: availabilityForm.endTime,
          status: availabilityForm.status,
          notes: availabilityForm.notes || null,
        }),
      });
      push("Availability saved", "success");
      setAvailabilityForm({ ...availabilityForm, notes: "", date: "" });
      if (selected?.id === availabilityForm.userId) await loadDetail(selected.id);
    } catch (e: any) {
      push(e?.message || "Availability failed", "error");
    }
  }

  async function deleteAvailability(id: string) {
    if (!window.confirm("Delete this availability record?")) return;
    try {
      await apiFetch(`/admin/staff/availability/${id}`, { method: "DELETE" });
      push("Availability removed", "success");
      if (selected?.id) await loadDetail(selected.id);
    } catch (e: any) {
      push(e?.message || "Delete failed", "error");
    }
  }

  async function clock(action: "clock-in" | "clock-out", id: string) {
    try {
      await apiFetch(`/admin/staff/${id}/${action}`, { method: "POST", body: JSON.stringify({}) });
      push(action === "clock-in" ? "Clocked in" : "Clocked out", "success");
      if (selected?.id === id) await loadDetail(id);
    } catch (e: any) {
      push(e?.message || "Clock action failed", "error");
    }
  }

  const pendingLeave = useMemo(() => allLeave.filter((l: any) => l.status === "PENDING"), [allLeave]);

  return (
    <div className="p-6 sm:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-black/80">Admin</p>
          <h1 className="mt-2 font-display text-4xl text-brand-black">Staff & Team Management</h1>
          <p className="mt-2 max-w-2xl text-sm text-brand-black/75">Manage employees, roles, availability, leave, and operational activity with backend-enforced permissions.</p>
        </div>
        <Button variant="outline" onClick={() => void load(page)}>Refresh</Button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          ["Total employees", stats?.totalEmployees],
          ["Active", stats?.activeEmployees],
          ["Inactive", stats?.inactiveEmployees],
          ["Pending leave", stats?.pendingLeaveRequests],
          ["Departments", stats?.byDepartment?.length],
        ].map(([k, v]: any) => (
          <div key={k} className="rounded-2xl border border-black/10 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/70">{k}</p>
            <p className="mt-2 font-display text-3xl">{v ?? "—"}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-black/10 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Recently added employees</h2>
              <p className="mt-1 text-xs text-brand-black/70">Latest staff records created in the system.</p>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            {(stats?.recentlyAdded || []).length === 0 ? <p className="text-sm text-brand-black/70">No recent employees.</p> : (stats.recentlyAdded || []).map((u: any) => (
              <div key={u.id} className="flex items-center justify-between gap-3 rounded-xl border border-black/8 px-3 py-2.5">
                <div>
                  <div className="text-sm font-medium">{u.fullName}</div>
                  <div className="text-xs text-brand-black/65">{u.role?.replace("_", " ")} · {fmtDateTime(u.createdAt)}</div>
                </div>
                <button className="text-xs text-accent" onClick={() => setSelected({ id: u.id, fullName: u.fullName })}>View</button>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-black/10 bg-white p-5">
          <h2 className="font-semibold">Recent staff activity</h2>
          <p className="mt-1 text-xs text-brand-black/70">Recent workforce-related audit events.</p>
          <div className="mt-4 space-y-3">
            {(stats?.recentActivity || []).length === 0 ? <p className="text-sm text-brand-black/70">No recent staff activity.</p> : (stats.recentActivity || []).map((a: any) => (
              <div key={a.id} className="flex gap-3 text-sm">
                <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                <div className="min-w-0">
                  <div className="font-medium truncate">{a.action.replace(/_/g, " ")}</div>
                  <div className="text-xs text-brand-black/65 truncate">{a.actorEmail || "System"} · {fmtDateTime(a.createdAt)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-black/10 bg-white p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="font-semibold">Staff directory</h2>
            <p className="mt-1 text-xs text-brand-black/70">Search, filter, and manage employee records.</p>
          </div>
          <div className="text-xs text-brand-black/65">{total} record{total === 1 ? "" : "s"}</div>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, phone, employee ID..." className="rounded-xl border border-black/10 px-4 py-2.5 text-sm xl:col-span-2" />
          <select value={department} onChange={(e) => setDepartment(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All departments</option>{DEPTS.map((d) => <option key={d} value={d}>{d}</option>)}</select>
          <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All roles</option>{ROLES.map((r) => <option key={r} value={r}>{r.replace("_", " ")}</option>)}</select>
          <select value={employmentStatus} onChange={(e) => setEmploymentStatus(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All employment statuses</option>{EMP_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
          <select value={accountStatus} onChange={(e) => setAccountStatus(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-sm"><option value="">All account statuses</option>{ACCOUNT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 items-center">
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2 text-sm"><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="name_asc">Name A-Z</option><option value="name_desc">Name Z-A</option><option value="role_asc">Role</option></select>
          <Button size="sm" onClick={() => void load(1)}>Apply</Button>
          <Button size="sm" variant="outline" onClick={() => { setSearch(""); setDepartment(""); setRole(""); setAccountStatus(""); setEmploymentStatus(""); setSort("newest"); setTimeout(() => void load(1), 0); }}>Clear</Button>
        </div>

        <div className="mt-5 overflow-x-auto rounded-xl border border-black/10">
          {loading ? <p className="p-5 text-sm text-brand-black/75">Loading staff...</p> : staff.length === 0 ? <p className="p-8 text-sm text-brand-black/70">No staff records found for the selected filters.</p> : (
            <table className="w-full min-w-[980px] text-sm">
              <thead>
                <tr className="border-b border-black/10 bg-black/[0.02] text-left text-brand-black/70">
                  <th className="p-4 font-medium">Employee</th>
                  <th className="p-4 font-medium">Department / Title</th>
                  <th className="p-4 font-medium">Role</th>
                  <th className="p-4 font-medium">Employment</th>
                  <th className="p-4 font-medium">Account</th>
                  <th className="p-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((s) => (
                  <tr key={s.id} className="border-b border-black/5 align-top hover:bg-black/[0.01]">
                    <td className="p-4">
                      <button className="text-left" onClick={() => { setSelected(s); setDetailTab("profile"); }}>
                        <div className="font-medium text-brand-black">{s.fullName}</div>
                        <div className="text-xs text-brand-black/70">{s.email}</div>
                        <div className="mt-1 text-xs text-brand-black/55">{s.employee?.employeeId || "No employee ID"}{s.phone ? ` · ${s.phone}` : ""}</div>
                      </button>
                    </td>
                    <td className="p-4"><div>{s.employee?.department || "—"}</div><div className="text-xs text-brand-black/65">{s.employee?.jobTitle || "—"}</div></td>
                    <td className="p-4"><Badge>{String(s.role).replace("_", " ")}</Badge></td>
                    <td className="p-4"><Badge tone={statusTone(s.employee?.employmentStatus)}>{s.employee?.employmentStatus || "—"}</Badge></td>
                    <td className="p-4"><Badge tone={statusTone(s.accountStatus)}>{s.accountStatus}</Badge></td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-2">
                        <button className="text-xs text-accent underline-offset-2 hover:underline" onClick={() => { setSelected(s); setDetailTab("profile"); }}>View</button>
                        {s.accountStatus !== "ACTIVE" && <button className="text-xs text-emerald-700 underline-offset-2 hover:underline" onClick={() => void setStatus(s.id, "ACTIVE")}>Activate</button>}
                        {s.accountStatus === "ACTIVE" && <button className="text-xs text-amber-700 underline-offset-2 hover:underline" onClick={() => void setStatus(s.id, "SUSPENDED")}>Suspend</button>}
                        {s.accountStatus !== "DISABLED" && <button className="text-xs text-red-700 underline-offset-2 hover:underline" onClick={() => void setStatus(s.id, "DISABLED")}>Deactivate</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => void load(page - 1)}>Prev</Button>
          <span className="text-brand-black/70">Page {page} / {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => void load(page + 1)}>Next</Button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[420px_1fr]">
        <form onSubmit={create} className="rounded-2xl border border-black/10 bg-white p-5 space-y-4">
          <div>
            <h2 className="font-semibold">Create / link employee</h2>
            <p className="mt-1 text-xs text-brand-black/70">Creates a staff account, or links an existing staff user record when applicable. Customer accounts are not converted here.</p>
          </div>
          <Input label="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Temporary password (required for new account)" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">Role<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</select></label>
            <label className="block text-sm">Department<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>{DEPTS.map((d) => <option key={d} value={d}>{d}</option>)}</select></label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Employee ID (optional)" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} />
            <Input label="Job title" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">Employment type<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })}>{EMP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
            <label className="block text-sm">Employment status<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={form.employmentStatus} onChange={(e) => setForm({ ...form, employmentStatus: e.target.value })}>{EMP_STATUSES.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
          </div>
          <Input label="Start date" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Emergency contact name" value={form.emergencyContactName} onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} />
            <Input label="Emergency contact phone" value={form.emergencyContactPhone} onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })} />
          </div>
          <Input label="Profile photo URL (optional)" value={form.profilePhoto} onChange={(e) => setForm({ ...form, profilePhoto: e.target.value })} />
          <label className="block text-sm">Internal notes<textarea className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" rows={3} value={form.internalNotes} onChange={(e) => setForm({ ...form, internalNotes: e.target.value })} /></label>
          <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save employee"}</Button>
        </form>

        <div className="space-y-6 min-w-0">
          <div className="rounded-2xl border border-black/10 bg-white p-5">
            <h2 className="font-semibold">Role management</h2>
            <p className="mt-1 text-xs text-brand-black/70">Review built-in roles and permissions. Role assignment is enforced by backend RBAC. Custom role creation is not enabled by the current static RBAC architecture.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(rolesInfo?.roles || Object.entries(ROLE_PERMISSIONS).map(([role, permissions]) => ({ role, permissions, builtIn: true, assignable: ROLES.includes(role as any) }))).map((r: any) => (
                <div key={r.role} className="rounded-xl border border-black/10 p-4 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-medium truncate">{String(r.role).replace("_", " ")}</div>
                    <span className="text-[10px] uppercase tracking-wide text-brand-black/55">{r.builtIn ? "Built-in" : "Custom"}</span>
                  </div>
                  <div className="mt-1 text-xs text-brand-black/65">{(r.permissions || []).length} permissions</div>
                  <details className="mt-3">
                    <summary className="cursor-pointer text-xs text-accent">Review permissions</summary>
                    <ul className="mt-2 space-y-1 text-xs text-brand-black/75 max-h-40 overflow-auto pr-1">
                      {(r.permissions || []).map((p: string) => <li key={p} className="truncate" title={p}>{p}</li>)}
                    </ul>
                  </details>
                </div>
              ))}
            </div>
            {rolesInfo?.note && <p className="mt-4 text-xs text-brand-black/60">{rolesInfo.note}</p>}
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">Leave requests</h2>
                <p className="mt-1 text-xs text-brand-black/70">Submit, review, and track staff leave.</p>
              </div>
              <Badge tone={pendingLeave.length ? "warn" : "neutral"}>{pendingLeave.length} pending</Badge>
            </div>
            <form onSubmit={submitLeave} className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm sm:col-span-2">Employee<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={leaveForm.userId} onChange={(e) => setLeaveForm({ ...leaveForm, userId: e.target.value })} required><option value="">Select employee</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}</select></label>
              <Input label="Start date" type="date" value={leaveForm.startDate} onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })} required />
              <Input label="End date" type="date" value={leaveForm.endDate} onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })} required />
              <Input label="Type" value={leaveForm.type} onChange={(e) => setLeaveForm({ ...leaveForm, type: e.target.value })} placeholder="ANNUAL / SICK / ..." />
              <Input label="Reason" value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} />
              <div className="sm:col-span-2"><Button type="submit" size="sm">Submit leave request</Button></div>
            </form>
            <div className="mt-4 space-y-2 max-h-[320px] overflow-auto pr-1">
              {allLeave.length === 0 ? <p className="text-sm text-brand-black/70">No leave requests.</p> : allLeave.slice(0, 12).map((l: any) => (
                <div key={l.id} className="rounded-xl border border-black/10 p-3 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium">{l.user?.fullName || l.userId}</div>
                      <div className="text-xs text-brand-black/70">{fmtDate(l.startDate)} - {fmtDate(l.endDate)} · {l.type} · <span className="font-medium">{l.status}</span></div>
                      {l.reason && <div className="mt-1 text-xs text-brand-black/65">Reason: {l.reason}</div>}
                      {l.reviewNote && <div className="mt-1 text-xs text-brand-black/65">Review note: {l.reviewNote}</div>}
                    </div>
                    {l.status === "PENDING" && (
                      <div className="flex gap-2 shrink-0">
                        <button className="text-xs text-emerald-700" onClick={() => void reviewLeave(l.id, "APPROVED")}>Approve</button>
                        <button className="text-xs text-red-700" onClick={() => void reviewLeave(l.id, "REJECTED")}>Reject</button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-5">
            <h2 className="font-semibold">Availability</h2>
            <p className="mt-1 text-xs text-brand-black/70">Set weekly or date-specific availability records.</p>
            <form onSubmit={submitAvailability} className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm sm:col-span-2">Employee<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={availabilityForm.userId} onChange={(e) => setAvailabilityForm({ ...availabilityForm, userId: e.target.value })} required><option value="">Select employee</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}</select></label>
              <label className="text-sm">Type<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={availabilityForm.type} onChange={(e) => setAvailabilityForm({ ...availabilityForm, type: e.target.value })}><option value="WEEKLY">WEEKLY</option><option value="DATE">DATE</option></select></label>
              {availabilityForm.type === "WEEKLY" ? (
                <label className="text-sm">Day of week<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={availabilityForm.dayOfWeek} onChange={(e) => setAvailabilityForm({ ...availabilityForm, dayOfWeek: e.target.value })}>{DAYS.map((d, i) => <option key={d} value={String(i)}>{d}</option>)}</select></label>
              ) : (
                <Input label="Date" type="date" value={availabilityForm.date} onChange={(e) => setAvailabilityForm({ ...availabilityForm, date: e.target.value })} required />
              )}
              <Input label="Start time" type="time" value={availabilityForm.startTime} onChange={(e) => setAvailabilityForm({ ...availabilityForm, startTime: e.target.value })} required />
              <Input label="End time" type="time" value={availabilityForm.endTime} onChange={(e) => setAvailabilityForm({ ...availabilityForm, endTime: e.target.value })} required />
              <label className="text-sm">Status<select className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2" value={availabilityForm.status} onChange={(e) => setAvailabilityForm({ ...availabilityForm, status: e.target.value })}><option value="AVAILABLE">AVAILABLE</option><option value="UNAVAILABLE">UNAVAILABLE</option></select></label>
              <Input label="Notes" value={availabilityForm.notes} onChange={(e) => setAvailabilityForm({ ...availabilityForm, notes: e.target.value })} />
              <div className="sm:col-span-2"><Button type="submit" size="sm">Save availability</Button></div>
            </form>
            <p className="mt-3 text-xs text-brand-black/60">Tip: open an employee profile to view and remove their availability records and clock history.</p>
          </div>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
          <div className="h-full w-full max-w-4xl overflow-y-auto border-l border-black/10 bg-[#FBFBFA] shadow-2xl">
            <div className="sticky top-0 z-10 border-b border-black/10 bg-white px-5 py-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-black/70">Employee profile</p>
                  <h2 className="mt-1 font-display text-2xl truncate">{detail?.fullName || selected.fullName}</h2>
                  <p className="mt-1 text-xs text-brand-black/65 truncate">{detail?.email || ""} {detail?.employee?.employeeId ? `· ${detail.employee.employeeId}` : ""}</p>
                </div>
                <button className="rounded-lg border border-black/10 px-3 py-2 text-sm hover:bg-black/[0.02]" onClick={() => { setSelected(null); setDetail(null); setActivity([]); setLeave([]); setAvailability([]); setClockRecords([]); }}>Close</button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {(["profile", "leave", "availability", "activity"] as const).map((tab) => (
                  <button key={tab} onClick={() => setDetailTab(tab)} className={`rounded-full px-3 py-1.5 text-xs font-medium border ${detailTab === tab ? "bg-brand-black text-white border-brand-black" : "border-black/10 text-brand-black/75 hover:bg-black/[0.02]"}`}>
                    {tab === "profile" ? "Profile" : tab === "leave" ? "Leave history" : tab === "availability" ? "Availability & clock" : "Activity"}
                  </button>
                ))}
              </div>
            </div>

            {!detail ? <p className="p-5 text-sm text-brand-black/75">Loading employee...</p> : (
              <div className="space-y-5 p-5">
                {detailTab === "profile" && (
                  <section className="rounded-2xl border border-black/10 bg-white p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="h-14 w-14 rounded-full bg-black/5 border border-black/10 overflow-hidden flex items-center justify-center shrink-0">
                          {detail.employee?.profilePhoto ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={detail.employee.profilePhoto} alt={detail.fullName} className="h-full w-full object-cover" />
                          ) : <span className="text-sm font-semibold text-brand-black/60">{String(detail.fullName || "?").slice(0, 1).toUpperCase()}</span>}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap gap-2 items-center">
                            <Badge tone={statusTone(detail.accountStatus)}>{detail.accountStatus}</Badge>
                            <Badge tone={statusTone(detail.employee?.employmentStatus)}>{detail.employee?.employmentStatus || "—"}</Badge>
                            <Badge>{String(detail.role).replace("_", " ")}</Badge>
                          </div>
                          <p className="mt-2 text-xs text-brand-black/65">Created {fmtDateTime(detail.createdAt)} · Employee ID: {detail.employee?.employeeId || "—"}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => void setStatus(detail.id, "ACTIVE")}>Activate</Button>
                        <Button size="sm" variant="outline" onClick={() => void setStatus(detail.id, "SUSPENDED")}>Suspend</Button>
                        <Button size="sm" variant="outline" onClick={() => void setStatus(detail.id, "DISABLED")}>Deactivate</Button>
                      </div>
                    </div>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2 text-sm">
                      <label className="block">Full name<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.fullName || ""} onChange={(e) => setDetail({ ...detail, fullName: e.target.value })} /></label>
                      <label className="block">Email<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 bg-black/[0.02]" value={detail.email || ""} disabled /></label>
                      <label className="block">Phone<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.phone || ""} onChange={(e) => setDetail({ ...detail, phone: e.target.value })} /></label>
                      <label className="block">Employee ID<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.employee?.employeeId || ""} onChange={(e) => setDetail({ ...detail, employee: { ...(detail.employee || {}), employeeId: e.target.value } })} /></label>
                      <label className="block">Role<select className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.role || ""} onChange={(e) => setDetail({ ...detail, role: e.target.value })}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</select></label>
                      <label className="block">Account status<select className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.accountStatus || ""} onChange={(e) => setDetail({ ...detail, accountStatus: e.target.value })}>{ACCOUNT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
                      <label className="block">Department<select className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.employee?.department || "Other"} onChange={(e) => setDetail({ ...detail, employee: { ...(detail.employee || {}), department: e.target.value } })}>{DEPTS.map((d) => <option key={d} value={d}>{d}</option>)}</select></label>
                      <label className="block">Job title<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.employee?.jobTitle || ""} onChange={(e) => setDetail({ ...detail, employee: { ...(detail.employee || {}), jobTitle: e.target.value } })} /></label>
                      <label className="block">Employment type<select className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.employee?.employmentType || "FULL_TIME"} onChange={(e) => setDetail({ ...detail, employee: { ...(detail.employee || {}), employmentType: e.target.value } })}>{EMP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
                      <label className="block">Employment status<select className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.employee?.employmentStatus || "ACTIVE"} onChange={(e) => setDetail({ ...detail, employee: { ...(detail.employee || {}), employmentStatus: e.target.value } })}>{EMP_STATUSES.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
                      <label className="block">Start date<input type="date" className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.employee?.startDate ? String(detail.employee.startDate).slice(0, 10) : ""} onChange={(e) => setDetail({ ...detail, employee: { ...(detail.employee || {}), startDate: e.target.value || null } })} /></label>
                      <label className="block">Profile photo URL<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.employee?.profilePhoto || ""} onChange={(e) => setDetail({ ...detail, employee: { ...(detail.employee || {}), profilePhoto: e.target.value } })} /></label>
                      <label className="block">Emergency contact name<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.employee?.emergencyContactName || ""} onChange={(e) => setDetail({ ...detail, employee: { ...(detail.employee || {}), emergencyContactName: e.target.value } })} /></label>
                      <label className="block">Emergency contact phone<input className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail.employee?.emergencyContactPhone || ""} onChange={(e) => setDetail({ ...detail, employee: { ...(detail.employee || {}), emergencyContactPhone: e.target.value } })} /></label>
                      <label className="block sm:col-span-2">Internal notes<textarea className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" rows={3} value={detail.employee?.internalNotes || ""} onChange={(e) => setDetail({ ...detail, employee: { ...(detail.employee || {}), internalNotes: e.target.value } })} /></label>
                      <label className="block sm:col-span-2">New password (optional)<input type="password" className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2" value={detail._newPassword || ""} onChange={(e) => setDetail({ ...detail, _newPassword: e.target.value })} placeholder="Leave blank to keep current password" /></label>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => void patch(detail.id, {
                        fullName: detail.fullName,
                        phone: detail.phone || null,
                        role: detail.role,
                        accountStatus: detail.accountStatus,
                        employeeId: detail.employee?.employeeId || undefined,
                        department: detail.employee?.department,
                        jobTitle: detail.employee?.jobTitle,
                        employmentType: detail.employee?.employmentType,
                        employmentStatus: detail.employee?.employmentStatus,
                        startDate: detail.employee?.startDate || null,
                        emergencyContactName: detail.employee?.emergencyContactName || null,
                        emergencyContactPhone: detail.employee?.emergencyContactPhone || null,
                        profilePhoto: detail.employee?.profilePhoto || null,
                        internalNotes: detail.employee?.internalNotes || null,
                        ...(detail._newPassword ? { password: detail._newPassword } : {}),
                      }, "Employee saved")}>Save changes</Button>
                      <p className="text-xs text-brand-black/60 self-center">Role/status changes are audited. You cannot demote/deactivate your own account.</p>
                    </div>
                  </section>
                )}

                {detailTab === "leave" && (
                  <section className="rounded-2xl border border-black/10 bg-white p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">Leave history</h3>
                        <p className="mt-1 text-xs text-brand-black/70">All leave requests for this employee.</p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => { setLeaveForm((f) => ({ ...f, userId: detail.id })); setDetailTab("leave"); document.querySelector("form")?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }}>Use in leave form</Button>
                    </div>
                    <div className="mt-4 space-y-2">
                      {leave.length === 0 ? <p className="text-sm text-brand-black/70">No leave requests for this employee.</p> : leave.map((l: any) => (
                        <div key={l.id} className="rounded-xl border border-black/10 p-3 text-sm">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="font-medium">{l.type} <span className="ml-2"><Badge tone={statusTone(l.status)}>{l.status}</Badge></span></div>
                              <div className="mt-1 text-xs text-brand-black/70">{fmtDate(l.startDate)} - {fmtDate(l.endDate)}</div>
                              {l.reason && <div className="mt-1 text-xs text-brand-black/65">Reason: {l.reason}</div>}
                              {l.reviewNote && <div className="mt-1 text-xs text-brand-black/65">Review note: {l.reviewNote}</div>}
                            </div>
                            {l.status === "PENDING" && <div className="flex gap-2 shrink-0"><button className="text-xs text-emerald-700" onClick={() => void reviewLeave(l.id, "APPROVED")}>Approve</button><button className="text-xs text-red-700" onClick={() => void reviewLeave(l.id, "REJECTED")}>Reject</button></div>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {detailTab === "availability" && (
                  <section className="space-y-5">
                    <div className="rounded-2xl border border-black/10 bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-semibold">Availability records</h3>
                          <p className="mt-1 text-xs text-brand-black/70">Weekly schedules and date-specific overrides.</p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => setAvailabilityForm((f) => ({ ...f, userId: detail.id }))}>Use in availability form</Button>
                      </div>
                      <div className="mt-4 space-y-2">
                        {availability.length === 0 ? <p className="text-sm text-brand-black/70">No availability records.</p> : availability.map((a: any) => (
                          <div key={a.id} className="flex items-start justify-between gap-3 rounded-xl border border-black/10 p-3 text-sm">
                            <div>
                              <div className="font-medium">{a.type === "WEEKLY" ? DAYS[a.dayOfWeek ?? 0] : fmtDate(a.date)} <span className="ml-2 text-brand-black/60">{a.startTime}–{a.endTime}</span></div>
                              <div className="mt-1 text-xs text-brand-black/65">{a.status}{a.notes ? ` · ${a.notes}` : ""}</div>
                            </div>
                            <button className="text-xs text-red-700" onClick={() => void deleteAvailability(a.id)}>Remove</button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-black/10 bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-semibold">Clock records</h3>
                          <p className="mt-1 text-xs text-brand-black/70">Simple clock-in / clock-out history.</p>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => void clock("clock-in", detail.id)}>Clock in</Button>
                          <Button size="sm" variant="outline" onClick={() => void clock("clock-out", detail.id)}>Clock out</Button>
                        </div>
                      </div>
                      <div className="mt-4 space-y-2">
                        {clockRecords.length === 0 ? <p className="text-sm text-brand-black/70">No clock records.</p> : clockRecords.map((c: any) => (
                          <div key={c.id} className="rounded-xl border border-black/10 p-3 text-sm">
                            <div className="font-medium">{fmtDateTime(c.clockInAt)} {c.clockOutAt ? `→ ${fmtDateTime(c.clockOutAt)}` : <span className="text-amber-700">· Active</span>}</div>
                            {c.notes && <div className="mt-1 text-xs text-brand-black/65">{c.notes}</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                )}

                {detailTab === "activity" && (
                  <section className="rounded-2xl border border-black/10 bg-white p-5">
                    <h3 className="font-semibold">Activity timeline</h3>
                    <p className="mt-1 text-xs text-brand-black/70">Audit-backed actions related to this employee account.</p>
                    <div className="mt-4 space-y-3 text-sm">
                      {activity.length === 0 ? <p className="text-brand-black/70">No activity recorded.</p> : activity.map((a: any) => (
                        <div key={a.id} className="flex gap-3">
                          <div className="mt-1.5 h-2.5 w-2.5 rounded-full bg-accent shrink-0" />
                          <div className="min-w-0">
                            <div className="font-medium">{String(a.action || "").replace(/_/g, " ")}</div>
                            <div className="text-xs text-brand-black/70">{fmtDateTime(a.createdAt)}{a.actorEmail ? ` · ${a.actorEmail}` : ""}{a.resourceType ? ` · ${a.resourceType}` : ""}</div>
                            {a.reason && <div className="text-xs text-brand-black/65 mt-0.5">Reason: {a.reason}</div>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
