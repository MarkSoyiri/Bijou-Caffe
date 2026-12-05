"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock, Mail, MapPin, Phone, ArrowUpRight } from "lucide-react";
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

type ContactForm = { fullName: string; email: string; subject: string; message: string };
const initialForm: ContactForm = { fullName: "", email: "", subject: "", message: "" };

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
  const phones = phone ? phone.split(/\s*(?:\/|,|\bor\b)\s*/i).map((p) => p.trim()).filter(Boolean) : [];

  const [form, setForm] = useState<ContactForm>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof ContactForm, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");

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
    if (form.fullName.trim().length < 2) next.fullName = "Name is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "A valid email address is required.";
    if (form.subject.trim().length < 2) next.subject = "Subject is required.";
    if (form.message.trim().length < 10) next.message = "Message must be at least 10 characters.";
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
          phone: null,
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
    <div className="bg-[#FAFAF8] text-brand-black">
      {/* Hero */}
      <section className="border-b border-black/8">
        <div className="container-bijou py-16 sm:py-20 lg:py-24">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-brand-black/80">Contact</p>
          <h1 className="mt-5 font-display text-[clamp(2.6rem,7vw,5.2rem)] leading-[0.92] tracking-[0.01em] text-brand-black">
            Let&apos;s Talk.
          </h1>
          <p className="mt-5 max-w-xl text-[15px] leading-7 text-brand-black/80 sm:text-base">
            Have a question, planning a visit or need assistance with an order? We&apos;d love to hear from you.
          </p>
        </div>
      </section>

      {/* Contact info + form */}
      <section className="container-bijou py-14 sm:py-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16 xl:gap-24">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">Get in touch</p>
            <div className="mt-8 space-y-8">
              <div>
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/80">
                  <Phone size={13} className="text-accent" /> Phone
                </p>
                {phones.length > 0 ? (
                  <div className="mt-2 space-y-1">
                    {phones.map((p) => (
                      <a key={p} href={`tel:${p.replace(/\s+/g, "")}`} className="block text-[15px] text-brand-black hover:text-accent transition">
                        {p}
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-[15px] text-brand-black/75">Available on request.</p>
                )}
              </div>

              <div>
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/80">
                  <Mail size={13} className="text-accent" /> Email
                </p>
                {email ? (
                  <a href={`mailto:${email}`} className="mt-2 block text-[15px] text-brand-black hover:text-accent transition break-all">
                    {email}
                  </a>
                ) : (
                  <p className="mt-2 text-[15px] text-brand-black/75">Available on request.</p>
                )}
              </div>

              <div>
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/80">
                  <MapPin size={13} className="text-accent" /> Address
                </p>
                {address ? (
                  <div className="mt-2">
                    <p className="text-[15px] leading-7 text-brand-black">{address}</p>
                    <a href={directionsHref} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm text-accent hover:text-brand-black transition">
                      Get directions <ArrowUpRight size={14} />
                    </a>
                  </div>
                ) : (
                  <p className="mt-2 text-[15px] text-brand-black/75">Address will be published once verified.</p>
                )}
              </div>

              <div>
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-black/80">
                  <Clock size={13} className="text-accent" /> Opening hours
                </p>
                {isLoading ? (
                  <p className="mt-2 text-[15px] text-brand-black/75">Loading...</p>
                ) : openingHours.length > 0 ? (
                  <div className="mt-3 space-y-2 text-[14px] text-brand-black/85">
                    {compressOpeningHours(openingHours).map((h, i) => (
                      <div key={`${h.label}-${i}`} className="flex items-baseline justify-between gap-6 border-b border-black/6 pb-2 last:border-0 last:pb-0">
                        <span className="text-brand-black">{h.label}</span>
                        <span className="text-brand-black/80">{h.closed ? "Closed" : `${formatTime(h.open)} – ${formatTime(h.close)}`}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-[15px] text-brand-black/75">Opening hours will be published once verified.</p>
                )}
              </div>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">Send a message</p>
            <form onSubmit={onSubmit} className="mt-8 space-y-6" noValidate>
              <div className="grid gap-6 sm:grid-cols-2">
                <Input label="Name" name="fullName" value={form.fullName} onChange={(e) => set("fullName", e.target.value)} error={errors.fullName} autoComplete="name" required maxLength={120} />
                <Input label="Email" name="email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} error={errors.email} autoComplete="email" required maxLength={200} />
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
                  className={`w-full rounded-xl border bg-transparent px-4 py-3 text-sm text-brand-black outline-none transition placeholder:text-brand-black/35 focus:border-accent/60 focus:ring-2 focus:ring-accent/10 ${errors.message ? "border-red-300" : "border-black/12"}`}
                  placeholder="Tell us how we can help"
                />
                {errors.message && <p className="text-xs font-medium text-red-600">{errors.message}</p>}
              </div>

              <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:gap-5">
                <Button type="submit" disabled={submitting} className="sm:min-w-[170px]">
                  {submitting ? "Sending..." : "Send message"}
                </Button>
                {submitMessage && (
                  <p className={`text-sm ${submitted ? "text-brand-black/80" : "text-red-600"}`} role="status" aria-live="polite">
                    {submitMessage}
                  </p>
                )}
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Location */}
      {address && (
        <section className="border-t border-black/8">
          <div className="container-bijou py-14 sm:py-16 lg:py-20">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">Location</p>
                <h2 className="mt-3 font-display text-3xl tracking-[0.01em] text-brand-black sm:text-4xl">Visit Bijou</h2>
              </div>
              <a href={directionsHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-brand-black/80 hover:text-accent transition">
                Get directions <ArrowUpRight size={14} />
              </a>
            </div>
            <div className="mt-8 overflow-hidden border border-black/10 bg-[#F5F3EF]">
              <iframe
                title="BIJOU Caffe location map"
                src={mapSrc}
                className="h-[320px] w-full sm:h-[380px]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
