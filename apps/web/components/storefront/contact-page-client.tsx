"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { Clock, Mail, MapPin, Phone, Send, ArrowUpRight, MessageCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

type PublicSettings = {
  settings: {
    cafeInfo?: { name?: string | null; description?: string | null };
    contact?: { email?: string | null; phone?: string | null; address?: string | null; whatsapp?: string | null };
    openingHours?: Array<{ day: string; open: string; close: string; closed: boolean }>;
  };
};

type ContactForm = { fullName: string; email: string; phone: string; subject: string; message: string };
const initialForm: ContactForm = { fullName: "", email: "", phone: "", subject: "", message: "" };

function formatHours(hours?: PublicSettings["settings"]["openingHours"]) {
  if (!hours || hours.length === 0) return [];
  return hours;
}

function formatTime(value: string) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec((value || "").trim());
  if (!m) return value;
  const h = Number(m[1]);
  const min = m[2];
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${min}${suffix}`;
}

function compressOpeningHours(hours: Array<{ day: string; open: string; close: string; closed: boolean }>) {
  const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const short: Record<string, string> = { Monday: "Mon", Tuesday: "Tue", Wednesday: "Wed", Thursday: "Thu", Friday: "Fri", Saturday: "Sat", Sunday: "Sun" };
  const normalized = hours.map((h) => ({ ...h, day: (h.day || "").trim() }));
  const allKnown = normalized.length > 0 && normalized.every((h) => dayOrder.includes(h.day));
  const items = allKnown ? [...normalized].sort((a, b) => dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day)) : normalized;
  const groups: Array<{ days: string[]; open: string; close: string; closed: boolean }> = [];
  for (const h of items) {
    const prev = groups[groups.length - 1];
    const same = prev && prev.open === h.open && prev.close === h.close && prev.closed === h.closed;
    const consecutive = same && (!allKnown || dayOrder.indexOf(h.day) === dayOrder.indexOf(prev.days[prev.days.length - 1]) + 1);
    if (consecutive) prev.days.push(h.day);
    else groups.push({ days: [h.day], open: h.open, close: h.close, closed: h.closed });
  }
  return groups.map((g) => {
    const first = g.days[0];
    const last = g.days[g.days.length - 1];
    const label = g.days.length === 1 ? (short[first] || first) : `${short[first] || first} - ${short[last] || last}`;
    if (g.days.length === 7) return { label: "Mon - Sun", open: g.open, close: g.close, closed: g.closed };
    return { label, open: g.open, close: g.close, closed: g.closed };
  });
}

export function ContactPageClient() {
  const { push } = useToast();
  const { data, isLoading } = useQuery({
    queryKey: ["public-settings"],
    queryFn: () => apiFetch<PublicSettings>("/settings/public"),
    staleTime: 60_000,
  });
  const settings = data?.settings;
  const contact = settings?.contact;
  const openingHours = formatHours(settings?.openingHours);
  const address = contact?.address?.trim() || "";
  const email = contact?.email?.trim() || "";
  const phone = contact?.phone?.trim() || "";
  const whatsapp = contact?.whatsapp?.trim() || "";
  const phones = phone ? phone.split(/\s*(?:\/|,|\bor\b)\s*/i).map((p) => p.trim()).filter(Boolean) : [];

  const [form, setForm] = useState<ContactForm>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof ContactForm, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [showForm, setShowForm] = useState(false);

  const mapLink = "https://maps.app.goo.gl/E2VeWS9o6UtzveKx6";
  const mapSrc = useMemo(() => {
    if (!address) return "";
    return `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
  }, [address]);
  const directionsHref = useMemo(() => {
    if (!address) return "";
    return mapLink;
  }, [address, mapLink]);

  function set<K extends keyof ContactForm>(key: K, value: string) {
    setForm((p) => ({ ...p, [key]: value }));
    if (errors[key]) setErrors((p) => ({ ...p, [key]: undefined }));
  }

  function validate() {
    const next: Partial<Record<keyof ContactForm, string>> = {};
    if (form.fullName.trim().length < 2) next.fullName = "Full name is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "A valid email address is required.";
    if (form.subject.trim().length < 2) next.subject = "Subject is required.";
    if (form.message.trim().length < 10) next.message = "Message must be at least 10 characters.";
    if (form.phone.trim().length > 40) next.phone = "Phone number is too long.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitted(false);
    setSubmitMessage("");
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ submitted: boolean; message: string; delivery?: string }>("/contact", {
        method: "POST",
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          subject: form.subject.trim(),
          message: form.message.trim(),
        }),
      });
      setSubmitted(true);
      setSubmitMessage(res.message || "Your message has been received.");
      setForm(initialForm);
      push("Message received", "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unable to send your message right now. Please try again.";
      setSubmitMessage(msg);
      push(msg, "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-[#FCFCFA] text-brand-black">
      {/* Hero */}
      <section className="relative overflow-hidden bg-brand-black text-white">
        <div className="absolute inset-0">
          <Image
            src="https://res.cloudinary.com/cubiglnr/image/upload/v1796437978/bijou-caffe/site-media/gamenight.jpg"
            alt="Warm restaurant interior at BIJOU Caffe"
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-black/90 via-brand-black/70 to-brand-black/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-black/50 via-transparent to-brand-black/10" />
        </div>
        <div className="container-bijou relative py-20 sm:py-28 lg:py-36">
          <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-accent">Contact</p>
          <h1 className="mt-6 max-w-4xl font-display text-[clamp(3rem,8vw,6.8rem)] leading-[0.88] tracking-[0.01em] text-white">
            We&apos;d Love to
            <br />
            <span className="font-accent italic text-white/92">Hear From You.</span>
          </h1>
          <p className="mt-7 max-w-2xl text-[15px] leading-7 text-white/74 sm:text-lg sm:leading-8">
            Whether you&apos;re planning a visit, placing an order or simply have a question, we&apos;re always happy to hear from you.
          </p>
        </div>
      </section>

      {/* Content */}
      <section className="container-bijou py-14 sm:py-18 lg:py-24">
        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-10 xl:gap-12">
          {/* Contact info */}
          <div className="space-y-6">
            <div className="rounded-[2rem] border border-black/[0.07] bg-white p-6 sm:p-8 lg:p-9 shadow-[0_10px_40px_rgba(0,0,0,0.04)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">Contact information</p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl text-brand-black tracking-[0.01em]">Reach the BIJOU team</h2>
              <p className="mt-3 max-w-md text-sm leading-7 text-brand-black/65">
                Use the details below or send us a message. We&apos;ll respond with care and clarity.
              </p>

              <div className="mt-9 space-y-6">
                <div className="flex gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent ring-1 ring-accent/10"><Phone size={18} /></div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/55">Phone</p>
                    {phones.length > 0 ? (
                      <div className="mt-1.5 space-y-1">
                        {phones.map((p) => <a key={p} href={`tel:${p.replace(/\s+/g, "")}`} className="block text-[15px] text-brand-black hover:text-accent transition">{p}</a>)}
                      </div>
                    ) : <p className="mt-1.5 text-sm text-brand-black/60">Available on request.</p>}
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent ring-1 ring-accent/10"><Mail size={18} /></div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/55">Email</p>
                    {email ? <a href={`mailto:${email}`} className="mt-1.5 block text-[15px] text-brand-black hover:text-accent transition break-all">{email}</a> : <p className="mt-1.5 text-sm text-brand-black/60">Available on request.</p>}
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent ring-1 ring-accent/10"><MapPin size={18} /></div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/55">Address</p>
                    {address ? (
                      <>
                        <p className="mt-1.5 text-[15px] leading-7 text-brand-black">{address}</p>
                        <a href={directionsHref} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-brand-black transition">Get directions <ArrowUpRight size={14} /></a>
                      </>
                    ) : <p className="mt-1.5 text-sm text-brand-black/60">Address will be published once verified.</p>}
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent ring-1 ring-accent/10"><Clock size={18} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/55">Opening hours</p>
                    {isLoading ? <p className="mt-1.5 text-sm text-brand-black/60">Loading...</p> : openingHours.length > 0 ? (
                      <div className="mt-3 space-y-2 text-sm text-brand-black/75">
                        {compressOpeningHours(openingHours).map((h, i) => (
                          <div key={`${h.label}-${i}`} className="flex justify-between gap-4 border-b border-black/[0.06] pb-2 last:border-0 last:pb-0">
                            <span className="font-medium text-brand-black">{h.label}</span>
                            <span>{h.closed ? "Closed" : `${formatTime(h.open)} to ${formatTime(h.close)}`}</span>
                          </div>
                        ))}
                      </div>
                    ) : <p className="mt-1.5 text-sm text-brand-black/60">Opening hours will be published once verified.</p>}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick contact */}
            <div className="rounded-[2rem] border border-white/10 bg-brand-black p-6 sm:p-8 text-white shadow-[0_10px_40px_rgba(0,0,0,0.12)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">Quick contact</p>
              <h3 className="mt-3 font-display text-2xl sm:text-3xl tracking-[0.01em]">Prefer a direct line?</h3>
              <p className="mt-3 text-sm leading-7 text-white/68">Reach us through the available channels below.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                {phones.length > 0 && <a href={`tel:${phones[0].replace(/\s+/g, "")}`} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-brand-black transition hover:bg-accent hover:text-white"><Phone size={16} /> Call us</a>}
                {email && <a href={`mailto:${email}`} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:border-accent hover:text-accent"><Mail size={16} /> Email us</a>}
                {whatsapp && <a href={`https://wa.me/${whatsapp.replace(/[^\d]/g, "")}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:border-accent hover:text-accent"><MessageCircle size={16} /> WhatsApp us</a>}
                {!phone && !email && !whatsapp && <p className="text-sm text-white/65">Direct contact details will appear here once configured.</p>}
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="rounded-[2rem] border border-black/[0.07] bg-white p-6 sm:p-8 lg:p-9 shadow-[0_10px_40px_rgba(0,0,0,0.04)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">Send a message</p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl text-brand-black tracking-[0.01em]">Let&apos;s start a conversation</h2>
            <p className="mt-3 max-w-md text-sm leading-7 text-brand-black/65">Share your question, feedback, or request. We read every message carefully.</p>

            <div className="mt-8">
              <div className={`transition-all duration-300 ${showForm ? "opacity-0 -translate-y-1 pointer-events-none h-0 overflow-hidden" : "opacity-100"}`}>
                <Button type="button" onClick={() => setShowForm(true)} className="sm:min-w-[180px]">
                  <span className="inline-flex items-center gap-2">Send message <Send size={15} /></span>
                </Button>
              </div>
              <div className={`grid transition-all duration-500 ease-out ${showForm ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                <div className="overflow-hidden">
                  <form onSubmit={onSubmit} className="space-y-5 pt-1" noValidate>
                      <Input label="Full name" name="fullName" value={form.fullName} onChange={(e) => set("fullName", e.target.value)} error={errors.fullName} autoComplete="name" required maxLength={120} />
                      <div className="grid gap-5 sm:grid-cols-2">
                        <Input label="Email address" name="email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} error={errors.email} autoComplete="email" required maxLength={200} />
                        <Input label="Phone number (optional)" name="phone" type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} error={errors.phone} autoComplete="tel" maxLength={40} />
                      </div>
                      <Input label="Subject" name="subject" value={form.subject} onChange={(e) => set("subject", e.target.value)} error={errors.subject} required maxLength={160} />
                      <div className="space-y-2">
                        <label htmlFor="contact-message" className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Message</label>
                        <textarea
                          id="contact-message"
                          name="message"
                          rows={7}
                          maxLength={4000}
                          required
                          value={form.message}
                          onChange={(e) => set("message", e.target.value)}
                          className={`w-full rounded-2xl border bg-white px-4 py-3.5 text-base sm:text-sm text-brand-black outline-none transition placeholder:text-muted/60 focus:border-accent/50 focus:ring-4 focus:ring-accent/10 ${errors.message ? "border-red-300" : "border-brand-black/10"}`}
                          placeholder="Tell us how we can help..."
                        />
                        {errors.message && <p className="text-xs font-medium text-red-600">{errors.message}</p>}
                      </div>

                      <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center">
                        <Button type="submit" disabled={submitting} className="sm:min-w-[180px]">
                          {submitting ? "Sending..." : (<span className="inline-flex items-center gap-2">Send message <Send size={15} /></span>)}
                        </Button>
                        <p className="text-xs leading-5 text-brand-black/55">We&apos;ll review your message and respond as soon as possible.</p>
                      </div>

                      {submitMessage && (
                        <div className={`rounded-2xl border px-4 py-3 text-sm ${submitted ? "border-accent/20 bg-accent/5 text-brand-black" : "border-red-200 bg-red-50 text-red-700"}`} role="status" aria-live="polite">
                          {submitMessage}
                        </div>
                      )}
                    </form>
                  </div>
                </div>
            </div>
          </div>
        </div>
      </section>

      {/* Location */}
      <section className="border-t border-black/[0.06] bg-white py-14 sm:py-18 lg:py-20">
        <div className="container-bijou">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-stretch">
            <div className="rounded-[2rem] bg-[#F6F3EE] p-7 sm:p-9 flex flex-col justify-center border border-black/[0.04]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">Visit us</p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl text-brand-black tracking-[0.01em]">Find BIJOU Caffe</h2>
              <p className="mt-4 max-w-md text-sm leading-7 text-brand-black/68">
                {address ? address : "Our address will be published here once it has been verified in our business settings."}
              </p>
              {address && (
                <a href={directionsHref} target="_blank" rel="noreferrer" className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-brand-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-accent">
                  Get directions <ArrowUpRight size={15} />
                </a>
              )}
            </div>
            <div className="min-h-[340px] overflow-hidden rounded-[2rem] border border-black/[0.08] bg-[#F6F3EE] shadow-[0_10px_40px_rgba(0,0,0,0.04)]">
              {mapSrc ? (
                <iframe
                  title="BIJOU Caffe location map"
                  src={mapSrc}
                  className="h-full min-h-[340px] w-full"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="flex h-full min-h-[340px] items-center justify-center p-8 text-center">
                  <div>
                    <MapPin size={28} className="mx-auto text-accent" />
                    <p className="mt-4 font-display text-2xl text-brand-black">Map coming soon</p>
                    <p className="mt-2 text-sm text-brand-black/65">A map will appear here once a verified restaurant address is configured.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
