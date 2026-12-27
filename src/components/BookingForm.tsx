"use client";
import { FormEvent, useState } from "react";
import {
  ArrowUpLeft,
  Check,
  CheckCircle2,
  LoaderCircle,
  LockKeyhole,
} from "lucide-react";

type Language = "ar" | "en";
export function BookingForm({ language }: { language: Language }) {
  const en = language === "en";
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    contact: "phone",
    city: "",
    country: "",
    date: "",
    time: "",
    type: "initial",
    message: "",
    consent: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const change = (key: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [key]: value }));
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "error");
      setReference(result.reference);
    } catch (err) {
      setError(
        en
          ? "We could not submit your request. Please check your details and try again."
          : err instanceof Error
            ? err.message
            : "تعذر إرسال الطلب. يرجى المحاولة مجدداً.",
      );
    } finally {
      setLoading(false);
    }
  }
  if (reference)
    return (
      <div className="booking-success" role="status">
        <div className="success-icon">
          <CheckCircle2 size={34} />
        </div>
        <span className="eyebrow">
          {en ? "REQUEST RECEIVED" : "تم استلام طلبك"}
        </span>
        <h3>{en ? "Thank you for reaching out." : "شكرًا لثقتك بنا."}</h3>
        <p>
          {en
            ? "The center will contact you to discuss and confirm availability. Your preferred time is not yet a confirmed appointment."
            : "سيتواصل معك المركز لمناقشة طلبك وتأكيد توفر الموعد. الوقت الذي اخترته ليس موعدًا مؤكدًا بعد."}
        </p>
        <div className="reference-box">
          <span>{en ? "YOUR REQUEST NUMBER" : "رقم طلبك"}</span>
          <strong dir="ltr">{reference}</strong>
        </div>
        <button
          className="text-link"
          onClick={() => {
            setReference("");
            setForm({
              fullName: "",
              phone: "",
              contact: "phone",
              city: "",
              country: "",
              date: "",
              time: "",
              type: "initial",
              message: "",
              consent: false,
            });
          }}
        >
          {en ? "Send another request" : "إرسال طلب آخر"}{" "}
          <ArrowUpLeft size={16} />
        </button>
      </div>
    );
  return (
    <form onSubmit={submit} className="booking-form">
      <div className="form-heading">
        <div>
          <span className="eyebrow">{en ? "LET’S BEGIN" : "لنبدأ معًا"}</span>
          <h3>{en ? "Request a consultation" : "اطلب استشارتك"}</h3>
          <p>
            {en
              ? "Leave your details and we’ll get in touch."
              : "اترك بياناتك وسنتواصل معك لترتيب الخطوة التالية."}
          </p>
        </div>
        <span className="form-heading-icon">
          <ArrowUpLeft size={22} />
        </span>
      </div>
      <div className="form-grid">
        <label>
          {en ? "Full name" : "الاسم الكامل"} <span>*</span>
          <input
            required
            minLength={3}
            maxLength={100}
            autoComplete="name"
            value={form.fullName}
            onChange={(e) => change("fullName", e.target.value)}
            placeholder={en ? "Enter your full name" : "أدخل اسمك الكامل"}
          />
        </label>
        <label>
          {en ? "Phone number" : "رقم الهاتف"} <span>*</span>
          <input
            required
            type="tel"
            minLength={8}
            maxLength={24}
            autoComplete="tel"
            value={form.phone}
            onChange={(e) => change("phone", e.target.value)}
            placeholder={en ? "Your contact number" : "رقم الهاتف للتواصل"}
          />
        </label>
        <label>
          {en ? "Preferred contact method" : "طريقة التواصل المفضلة"}{" "}
          <span>*</span>
          <select
            value={form.contact}
            onChange={(e) => change("contact", e.target.value)}
          >
            <option value="phone">{en ? "Phone call" : "اتصال هاتفي"}</option>
            <option value="whatsapp">{en ? "WhatsApp" : "واتساب"}</option>
          </select>
        </label>
        <label>
          {en ? "Inquiry type" : "نوع الاستفسار"} <span>*</span>
          <select
            value={form.type}
            onChange={(e) => change("type", e.target.value)}
          >
            <option value="initial">
              {en ? "Initial consultation" : "استشارة أولية"}
            </option>
            <option value="in_person">
              {en ? "In-person consultation" : "استشارة حضورية"}
            </option>
            <option value="online">
              {en
                ? "Online consultation (subject to availability)"
                : "استشارة عن بُعد (حسب التوفر)"}
            </option>
            <option value="follow_up">{en ? "Follow-up" : "متابعة"}</option>
          </select>
        </label>
        <label>
          {en ? "City" : "المدينة"} <span>*</span>
          <input
            required
            minLength={2}
            maxLength={80}
            autoComplete="address-level2"
            value={form.city}
            onChange={(e) => change("city", e.target.value)}
            placeholder={en ? "Your city" : "المدينة"}
          />
        </label>
        <label>
          {en ? "Country" : "الدولة"} <span>*</span>
          <input
            required
            minLength={2}
            maxLength={80}
            autoComplete="country-name"
            value={form.country}
            onChange={(e) => change("country", e.target.value)}
            placeholder={en ? "Your country" : "الدولة"}
          />
        </label>
        <label>
          {en ? "Preferred date" : "التاريخ المفضل"} <span>*</span>
          <input
            required
            type="date"
            min={new Date().toISOString().slice(0, 10)}
            value={form.date}
            onChange={(e) => change("date", e.target.value)}
          />
        </label>
        <label>
          {en ? "Preferred time" : "الوقت المفضل"} <span>*</span>
          <select
            required
            value={form.time}
            onChange={(e) => change("time", e.target.value)}
          >
            <option value="">{en ? "Select a time" : "اختر الوقت"}</option>
            {Array.from({ length: 24 }, (_, i) => {
              const h = String(8 + Math.floor(i / 2)).padStart(2, "0");
              const t = `${h}:${i % 2 ? "30" : "00"}`;
              return (
                <option key={t} value={t}>
                  {t}
                </option>
              );
            })}
          </select>
        </label>
        <label className="full-field">
          {en ? "Your message (optional)" : "رسالتك (اختياري)"}
          <textarea
            maxLength={1200}
            rows={3}
            value={form.message}
            onChange={(e) => change("message", e.target.value)}
            placeholder={
              en
                ? "How can we help? Please avoid sharing sensitive medical details."
                : "كيف يمكننا مساعدتك؟ يرجى عدم مشاركة تفاصيل طبية حساسة."
            }
          />
        </label>
      </div>
      <label className="consent-check">
        <input
          required
          type="checkbox"
          checked={form.consent}
          onChange={(e) => change("consent", e.target.checked)}
        />
        <span>
          {en ? (
            <>
              I agree to the use of my contact details to respond to my request,
              as described in the{" "}
              <a href="/privacy?lang=en" target="_blank">
                privacy notice
              </a>
              .
            </>
          ) : (
            <>
              أوافق على استخدام بيانات التواصل للرد على طلبي وفقًا{" "}
              <a href="/privacy" target="_blank">
                لإشعار الخصوصية
              </a>
              .
            </>
          )}
        </span>
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button
        className="button button-primary submit-button"
        type="submit"
        disabled={loading}
      >
        {loading ? (
          <LoaderCircle className="spin" size={19} />
        ) : (
          <>
            <span>
              {en ? "Send consultation request" : "إرسال طلب الاستشارة"}
            </span>
            <ArrowUpLeft size={19} />
          </>
        )}
      </button>
      <p className="form-note">
        <LockKeyhole size={14} />
        {en
          ? "Your request is not an appointment confirmation."
          : "إرسال الطلب لا يعني تأكيد الموعد."}
      </p>
    </form>
  );
}
