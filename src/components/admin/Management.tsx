"use client";
import { FormEvent, useEffect, useState } from "react";
import {
  ArrowUpLeft,
  Bell,
  CircleAlert,
  Eye,
  EyeOff,
  FileImage,
  LockKeyhole,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { BUSINESS_PHONE, BUSINESS_WHATSAPP, roleLabels } from "@/lib/constants";
import {
  api,
  Dialog,
  Empty,
  Field,
  formatDate,
  Loading,
  PanelHeader,
  type Notify,
  type Row,
  useEndpoint,
} from "./ui";
function GalleryForm({
  onClose,
  onSaved,
  notify,
}: {
  onClose: () => void;
  onSaved: () => void;
  notify: Notify;
}) {
  const [saving, setSaving] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const form = new FormData(e.currentTarget);
      form.set(
        "consentConfirmed",
        form.get("consentConfirmed") ? "true" : "false",
      );
      await api("/api/admin/gallery", "POST", form);
      notify("أُضيفت الحالة كمسودة غير منشورة.");
      onSaved();
      onClose();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر رفع الحالة.", "error");
    } finally {
      setSaving(false);
    }
  }
  return (
    <Dialog title="إضافة حالة موثّقة" onClose={onClose}>
      <p className="modal-intro">
        لا ترفع إلا صورًا حقيقية بموافقة موثّقة على النشر. تُحفظ الحالة كمسودة حتى
        تنشرها يدويًا.
      </p>
      <form className="admin-form-grid" onSubmit={save}>
        <Field label="عنوان الحالة" full>
          <input name="title" required minLength={2} maxLength={120} />
        </Field>
        <Field label="وصف مختصر دون معلومات تعريفية" full>
          <textarea name="caption" rows={3} maxLength={1000} />
        </Field>
        <Field label="صورة قبل">
          <input
            name="before"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
          />
        </Field>
        <Field label="صورة بعد">
          <input
            name="after"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
          />
        </Field>
        <Field label="مرجع الموافقة الموثّقة" full>
          <input
            name="consentReference"
            required
            minLength={3}
            maxLength={200}
            placeholder="مرجع السجل المحفوظ لدى المركز"
          />
        </Field>
        <label className="admin-check full">
          <input type="checkbox" name="consentConfirmed" required /> أؤكد أن
          الموافقة الصريحة على استخدام الصور ونشرها موثّقة وقابلة للمراجعة.
        </label>
        <p className="admin-footnote full">
          JPG أو PNG أو WebP، بحد 8 ميغابايت لكل صورة. تُزال البيانات الوصفية عند
          الرفع.
        </p>
        <div className="full form-actions">
          <button className="admin-button primary" disabled={saving}>
            {saving ? "جارٍ الرفع..." : "حفظ كمسودة"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
export function GalleryManagement({ notify }: { notify: Notify }) {
  const { data, loading, reload } = useEndpoint("/api/admin/gallery", notify);
  const [open, setOpen] = useState(false);
  async function toggle(item: Row) {
    try {
      await api("/api/admin/gallery", "PATCH", {
        id: item.id,
        published: !item.published,
      });
      notify(item.published ? "تم إخفاء الحالة." : "تم نشر الحالة.");
      reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر التحديث.", "error");
    }
  }
  async function remove(item: Row) {
    if (!window.confirm("حذف الحالة والصورتين نهائيًا؟")) return;
    try {
      await api("/api/admin/gallery", "DELETE", { id: item.id });
      notify("تم حذف الحالة والصور.");
      reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر الحذف.", "error");
      reload();
    }
  }
  if (loading || !data) return <Loading />;
  return (
    <>
      <div className="admin-toolbar">
        <div className="secure-label">
          <ShieldCheck size={17} /> النشر بموافقة موثّقة فقط
        </div>
        <button className="admin-button primary" onClick={() => setOpen(true)}>
          <Plus size={16} /> إضافة حالة
        </button>
      </div>
      <section className="admin-panel">
        <PanelHeader
          title="معرض النتائج"
          description="يمكنك إخفاء أي حالة منشورة أو حذف صورها في أي وقت"
        />
        {data.items.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>الحالة</th>
                  <th>مرجع الموافقة</th>
                  <th>تاريخ الإضافة</th>
                  <th>النشر</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item: Row) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.title}</strong>
                      <small>{item.caption}</small>
                    </td>
                    <td>{item.consent_reference}</td>
                    <td>{formatDate(item.created_at)}</td>
                    <td>
                      <span
                        className={`status-pill ${item.published ? "published" : ""}`}
                      >
                        {item.published ? "منشورة" : "مسودة"}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          className="admin-text-link"
                          onClick={() => toggle(item)}
                        >
                          {item.published ? (
                            <EyeOff size={15} />
                          ) : (
                            <Eye size={15} />
                          )}{" "}
                          {item.published ? "إخفاء" : "نشر"}
                        </button>
                        <button
                          className="admin-text-link danger-text"
                          onClick={() => remove(item)}
                        >
                          <Trash2 size={15} /> حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="لا توجد حالات منشورة أو مسودات"
            description="أضف حالة حقيقية بعد التحقق من الموافقة على نشر صورها."
          />
        )}
      </section>
      {open && (
        <GalleryForm
          onClose={() => setOpen(false)}
          onSaved={reload}
          notify={notify}
        />
      )}
    </>
  );
}
function TestimonialForm({
  onClose,
  onSaved,
  notify,
}: {
  onClose: () => void;
  onSaved: () => void;
  notify: Notify;
}) {
  const [form, setForm] = useState({
    quote: "",
    attribution: "مراجع",
    consentReference: "",
    consentConfirmed: false,
  });
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await api("/api/admin/testimonials", "POST", form);
      notify("أُضيفت الشهادة كمسودة.");
      onSaved();
      onClose();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر الحفظ.", "error");
    }
  }
  return (
    <Dialog title="إضافة شهادة موثّقة" onClose={onClose}>
      <form className="admin-form-grid" onSubmit={save}>
        <Field label="نص الشهادة" full>
          <textarea
            required
            minLength={5}
            maxLength={1500}
            rows={4}
            value={form.quote}
            onChange={(e) => setForm({ ...form, quote: e.target.value })}
          />
        </Field>
        <Field label="الاسم الظاهر أو وصف مجهول" full>
          <input
            required
            maxLength={80}
            value={form.attribution}
            onChange={(e) => setForm({ ...form, attribution: e.target.value })}
          />
        </Field>
        <Field label="مرجع الموافقة الموثّقة" full>
          <input
            required
            minLength={3}
            maxLength={200}
            value={form.consentReference}
            onChange={(e) =>
              setForm({ ...form, consentReference: e.target.value })
            }
          />
        </Field>
        <label className="admin-check full">
          <input
            type="checkbox"
            required
            checked={form.consentConfirmed}
            onChange={(e) =>
              setForm({ ...form, consentConfirmed: e.target.checked })
            }
          />{" "}
          أؤكد وجود موافقة موثّقة على نشر هذه الشهادة.
        </label>
        <div className="full form-actions">
          <button className="admin-button primary">حفظ كمسودة</button>
        </div>
      </form>
    </Dialog>
  );
}
export function TestimonialsManagement({ notify }: { notify: Notify }) {
  const { data, loading, reload } = useEndpoint(
    "/api/admin/testimonials",
    notify,
  );
  const [open, setOpen] = useState(false);
  async function toggle(item: Row) {
    try {
      await api("/api/admin/testimonials", "PATCH", {
        id: item.id,
        published: !item.published,
      });
      notify(item.published ? "تم إخفاء الشهادة." : "تم نشر الشهادة.");
      reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر التحديث.", "error");
    }
  }
  async function remove(item: Row) {
    if (!window.confirm("حذف هذه الشهادة نهائيًا؟")) return;
    try {
      await api("/api/admin/testimonials", "DELETE", { id: item.id });
      notify("تم حذف الشهادة.");
      reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر الحذف.", "error");
    }
  }
  if (loading || !data) return <Loading />;
  return (
    <>
      <div className="admin-toolbar">
        <div className="secure-label">
          <ShieldCheck size={17} /> شهادات حقيقية بموافقة صريحة فقط
        </div>
        <button className="admin-button primary" onClick={() => setOpen(true)}>
          <Plus size={16} /> إضافة شهادة
        </button>
      </div>
      <section className="admin-panel">
        <PanelHeader
          title="آراء المراجعين"
          description="لا تُعرض الشهادات على الموقع إلا بعد نشرها"
        />
        {data.testimonials.length ? (
          <div className="testimonial-admin-list">
            {data.testimonials.map((t: Row) => (
              <div key={t.id}>
                <div>
                  <strong>“{t.quote}”</strong>
                  <p>
                    {t.attribution} · مرجع الموافقة: {t.consent_reference}
                  </p>
                </div>
                <span className="status-pill">
                  {t.published ? "منشورة" : "مسودة"}
                </span>
                <button className="admin-text-link" onClick={() => toggle(t)}>
                  {t.published ? "إخفاء" : "نشر"}
                </button>
                <button
                  className="admin-text-link danger-text"
                  onClick={() => remove(t)}
                >
                  حذف
                </button>
              </div>
            ))}
          </div>
        ) : (
          <Empty
            title="لا توجد شهادات بعد"
            description="لن تُعرض تقييمات غير موثّقة أو مُختلقة."
          />
        )}
      </section>
      {open && (
        <TestimonialForm
          onClose={() => setOpen(false)}
          onSaved={reload}
          notify={notify}
        />
      )}
    </>
  );
}
const defaults: Record<string, string> = {
  hero_title_ar: "استعد ثقتك بإطلالة جديدة.",
  hero_description_ar:
    "المركز الوطني الإماراتي لزراعة الشعر — نرافقك في رحلة استعادة مظهرك بثقة واهتمام.",
  about_title_ar: "اهتمام بالتفاصيل، وثقة في كل خطوة.",
  about_description_ar:
    "في المركز الوطني الإماراتي لزراعة الشعر، تبدأ الرحلة بالاستماع إليك. نرحب بأسئلتك وتطلعاتك، وندعوك للتواصل معنا لتتعرف على الخطوة المناسبة لك بكل وضوح.",
  hero_title_en: "A new look. A more confident you.",
  hero_description_en:
    "National Emirati Hair Transplant Center — by your side on the journey to looking and feeling more like yourself.",
  about_title_en: "A little care. A meaningful difference.",
  about_description_en:
    "At the National Emirati Hair Transplant Center, your questions and aspirations are the beginning of the conversation.",
};
const defaultFaqs: Record<string, string[][]> = {
  ar: [
    [
      "كيف أطلب استشارة؟",
      "املأ نموذج طلب الاستشارة أو تواصل معنا عبر الهاتف أو واتساب، وسيتم التواصل معك بشأن طلبك.",
    ],
    [
      "هل يعني إرسال الطلب تأكيد الموعد؟",
      "لا. التاريخ والوقت المفضلان هما طلب مبدئي فقط، ويؤكد المركز الموعد بعد مراجعة التوفر والتواصل معك.",
    ],
    [
      "هل تتشابه النتائج بين جميع الأشخاص؟",
      "تختلف التجارب والنتائج من شخص لآخر. يمكنك مناقشة توقعاتك وأسئلتك مع المختص أثناء الاستشارة.",
    ],
    [
      "هل تتوفر استشارة عن بُعد؟",
      "يمكنك الاستفسار عن إتاحة الاستشارة عن بُعد عند التواصل مع المركز؛ يخضع ذلك لتأكيد المركز.",
    ],
  ],
  en: [
    [
      "How can I request a consultation?",
      "Complete the consultation request form or reach us by phone or WhatsApp. The center will get in touch about your request.",
    ],
    [
      "Is my appointment confirmed when I submit?",
      "No. Your preferred date and time are a request only. The center will contact you and confirm availability.",
    ],
    [
      "Are results the same for everyone?",
      "Experiences and results vary from person to person. Discuss your expectations and questions with the professional during your consultation.",
    ],
    [
      "Are online consultations available?",
      "Please ask the center about availability when you get in touch.",
    ],
  ],
};
Object.assign(defaults, {
  service_description_ar:
    "تعرّف على زراعة الشعر، وابدأ بخطوة أولى نحو فهم الخيارات التي تناسب تساؤلاتك.",
  service_description_en:
    "Explore hair transplantation and begin with a conversation about what matters to you.",
  team_description_ar:
    "ستُضاف أسماء الفريق الطبي ومؤهلاته بعد التحقق منها واعتمادها من المركز.",
  team_description_en:
    "Team identities and qualifications will be added after they have been verified and approved by the center.",
});
for (const [lang, entries] of Object.entries(defaultFaqs)) {
  entries.forEach(([question, answer], i) => {
    defaults[`faq_question_${i + 1}_${lang}`] = question;
    defaults[`faq_answer_${i + 1}_${lang}`] = answer;
  });
}
export function WebsiteContent({ notify }: { notify: Notify }) {
  const { data, loading, reload } = useEndpoint("/api/admin/content", notify);
  const [content, setContent] = useState<Record<string, string>>(defaults);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (data) setContent({ ...defaults, ...data.content });
  }, [data]);
  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api("/api/admin/content", "PATCH", { content });
      notify("تم تحديث محتوى الموقع.");
      reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر الحفظ.", "error");
    } finally {
      setSaving(false);
    }
  }
  if (loading || !data) return <Loading />;
  const fields = [
    ["hero_title_ar", "عنوان الواجهة الرئيسية — عربي"],
    ["hero_description_ar", "الوصف الرئيسي — عربي"],
    ["about_title_ar", "عنوان عن المركز — عربي"],
    ["about_description_ar", "وصف عن المركز — عربي"],
    ["hero_title_en", "عنوان الواجهة الرئيسية — إنجليزي"],
    ["hero_description_en", "الوصف الرئيسي — إنجليزي"],
    ["about_title_en", "عنوان عن المركز — إنجليزي"],
    ["about_description_en", "وصف عن المركز — إنجليزي"],
    ["service_description_ar", "وصف خدمة زراعة الشعر — عربي"],
    ["service_description_en", "وصف الخدمة — إنجليزي"],
    ["team_description_ar", "معلومات الفريق الطبي المعتمدة — عربي"],
    ["team_description_en", "معلومات الفريق — إنجليزي"],
    ...["ar", "en"].flatMap((lang) =>
      [1, 2, 3, 4].flatMap((i) => [
        [
          `faq_question_${i}_${lang}`,
          `السؤال ${i} — ${lang === "ar" ? "عربي" : "إنجليزي"}`,
        ],
        [
          `faq_answer_${i}_${lang}`,
          `إجابة السؤال ${i} — ${lang === "ar" ? "عربي" : "إنجليزي"}`,
        ],
      ]),
    ),
  ];
  return (
    <section className="admin-panel content-panel">
      <PanelHeader
        title="محتوى الموقع"
        description="عدّل النصوص الرئيسية، ومعلومات الفريق، والأسئلة الشائعة دون كتابة كود. تُعرض كنص عادي."
      />
      <form onSubmit={save} className="admin-form-grid">
        {fields.map(([key, label]) => (
          <Field key={key} label={label} full>
            {key.includes("description") || key.includes("answer") ? (
              <textarea
                rows={3}
                maxLength={2000}
                value={content[key] || ""}
                dir={key.endsWith("_en") ? "ltr" : "rtl"}
                onChange={(e) =>
                  setContent({ ...content, [key]: e.target.value })
                }
              />
            ) : (
              <input
                maxLength={2000}
                value={content[key] || ""}
                dir={key.endsWith("_en") ? "ltr" : "rtl"}
                onChange={(e) =>
                  setContent({ ...content, [key]: e.target.value })
                }
              />
            )}
          </Field>
        ))}
        <div className="full form-actions">
          <button className="admin-button primary" disabled={saving}>
            <Save size={16} /> حفظ المحتوى
          </button>
          <a className="admin-button outline" href="/" target="_blank">
            معاينة الموقع <ArrowUpLeft size={15} />
          </a>
        </div>
      </form>
    </section>
  );
}
function EmployeeForm({
  onClose,
  onSaved,
  notify,
}: {
  onClose: () => void;
  onSaved: () => void;
  notify: Notify;
}) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "receptionist",
  });
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await api("/api/admin/employees", "POST", form);
      notify("تم إنشاء حساب الموظف.");
      onSaved();
      onClose();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "تعذر إنشاء الحساب.",
        "error",
      );
    }
  }
  return (
    <Dialog title="إضافة موظف" onClose={onClose}>
      <p className="modal-intro">
        الصلاحيات الطبية متاحة لدور الكادر الطبي فقط، بما في ذلك مقابل مدير
        النظام.
      </p>
      <form className="admin-form-grid" onSubmit={save}>
        <Field label="اسم الموظف" full>
          <input
            required
            minLength={2}
            maxLength={100}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </Field>
        <Field label="البريد الإلكتروني" full>
          <input
            required
            type="email"
            dir="ltr"
            maxLength={200}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        <Field label="كلمة المرور الأولية (12 محرفًا على الأقل)" full>
          <input
            required
            type="password"
            minLength={12}
            maxLength={200}
            autoComplete="new-password"
            dir="ltr"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </Field>
        <Field label="الدور" full>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            {Object.entries(roleLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <div className="full form-actions">
          <button className="admin-button primary">إنشاء الحساب</button>
        </div>
      </form>
    </Dialog>
  );
}
export function Employees({ notify }: { notify: Notify }) {
  const { data, loading, reload } = useEndpoint("/api/admin/employees", notify);
  const [open, setOpen] = useState(false);
  async function toggle(item: Row) {
    try {
      await api("/api/admin/employees", "PATCH", {
        id: item.id,
        active: !item.active,
      });
      notify(item.active ? "تم تعطيل الحساب وجلساته." : "تم تفعيل الحساب.");
      reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر التحديث.", "error");
    }
  }
  if (loading || !data) return <Loading />;
  return (
    <>
      <div className="admin-toolbar">
        <div className="secure-label">
          <LockKeyhole size={17} /> إدارة الحسابات لمدير النظام فقط
        </div>
        <button className="admin-button primary" onClick={() => setOpen(true)}>
          <Plus size={16} /> إضافة موظف
        </button>
      </div>
      <section className="admin-panel">
        <PanelHeader
          title="حسابات الموظفين"
          description="يؤدي تعطيل الحساب إلى إنهاء جلساته فورًا"
        />
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>الاسم</th>
                <th>البريد الإلكتروني</th>
                <th>الدور</th>
                <th>الحالة</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.employees.map((e: Row) => (
                <tr key={e.id}>
                  <td>
                    <strong>{e.name}</strong>
                  </td>
                  <td dir="ltr">{e.email}</td>
                  <td>{roleLabels[e.role]}</td>
                  <td>
                    <span className="status-pill">
                      {e.active ? "نشط" : "معطل"}
                    </span>
                  </td>
                  <td>
                    <button
                      className="admin-text-link"
                      onClick={() => toggle(e)}
                    >
                      {e.active ? "تعطيل" : "تفعيل"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {open && (
        <EmployeeForm
          onClose={() => setOpen(false)}
          onSaved={reload}
          notify={notify}
        />
      )}
    </>
  );
}
function ContactsSettings({
  settings,
  notify,
  onSaved,
}: {
  settings: Row;
  notify: Notify;
  onSaved: () => void;
}) {
  const [phone, setPhone] = useState(settings.business_phone || BUSINESS_PHONE);
  const [whatsapp, setWhatsapp] = useState(
    settings.business_whatsapp || `+${BUSINESS_WHATSAPP}`,
  );
  const [confirmed, setConfirmed] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await api("/api/admin/settings", "PATCH", {
        businessPhone: phone,
        businessWhatsapp: whatsapp,
        confirmed,
      });
      notify("تم تحديث أرقام الاتصال على الموقع.");
      setConfirmed(false);
      onSaved();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "تعذر تحديث الأرقام.",
        "error",
      );
    }
  }
  return (
    <section className="admin-panel settings-contact">
      <PanelHeader
        title="أرقام التواصل المعتمدة"
        description="تُستخدم على الموقع وفي رابط واتساب. أدخل رقمًا دوليًا يبدأ بعلامة + دون مسافات."
      />
      <form onSubmit={save} className="admin-form-grid">
        <Field label="رقم الهاتف الدولي">
          <input
            required
            dir="ltr"
            type="tel"
            pattern="[+][1-9][0-9]{7,14}"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </Field>
        <Field label="رقم واتساب الدولي">
          <input
            required
            dir="ltr"
            type="tel"
            pattern="[+][1-9][0-9]{7,14}"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
          />
        </Field>
        <label className="admin-check full">
          <input
            type="checkbox"
            required
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          />{" "}
          أؤكد أن المركز تحقّق من هذين الرقمين ومن إتاحة واتساب على الرقم المحدد.
        </label>
        <div className="full form-actions">
          <button className="admin-button outline">حفظ الأرقام</button>
        </div>
      </form>
    </section>
  );
}
export function AdminSettings({ notify }: { notify: Notify }) {
  const { data, loading, reload } = useEndpoint("/api/admin/settings", notify);
  const [days, setDays] = useState(365);
  useEffect(() => {
    if (data?.settings?.retention_review_days)
      setDays(Number(data.settings.retention_review_days));
  }, [data]);
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await api("/api/admin/settings", "PATCH", { retentionReviewDays: days });
      notify("تم حفظ إعداد المراجعة.");
      reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر الحفظ.", "error");
    }
  }
  if (loading || !data) return <Loading />;
  return (
    <div className="settings-grid">
      <section className="admin-panel">
        <PanelHeader
          title="التنبيهات الخارجية"
          description="إشعارات الطلبات الجديدة للموظفين المخولين"
        />
        <div className="settings-line">
          <span className="settings-icon">
            <Bell size={19} />
          </span>
          <div>
            <strong>
              {data.notificationConfigured
                ? "قناة التنبيه مُهيّأة"
                : "قناة التنبيه غير مهيّأة"}
            </strong>
            <p>
              {data.notificationConfigured
                ? "يُرسل رقم الطلب فقط دون بيانات شخصية. راجع حالة الإرسال أدناه."
                : "تظهر الطلبات في اللوحة؛ يلزم إعداد قناة تنبيه على الخادم للإشعارات الخارجية."}
            </p>
          </div>
          <span className="status-pill">
            {data.notificationConfigured ? "مهيأة" : "غير مفعّلة"}
          </span>
        </div>
        <div className="notification-counts">
          {data.notifications.map((n: Row) => (
            <span key={n.status}>
              {(
                {
                  sent: "تم الإرسال",
                  failed: "فشل الإرسال",
                  pending: "قيد الانتظار",
                  not_configured: "غير مهيأ",
                } as Row
              )[n.status] || n.status}
              : <strong>{n.count}</strong>
            </span>
          ))}
        </div>
      </section>
      <section className="admin-panel">
        <PanelHeader
          title="مراجعة الاحتفاظ بالبيانات"
          description="إعداد تنظيمي استرشادي لا يحذف أي بيانات تلقائيًا"
        />
        <form onSubmit={save} className="retention-form">
          <Field label="فترة المراجعة بالأيام">
            <input
              type="number"
              min={30}
              max={3650}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            />
          </Field>
          <button className="admin-button outline">حفظ</button>
        </form>
        <p className="admin-footnote">
          يجب على المركز اعتماد فترات الاحتفاظ قانونيًا. يمكن لمدير النظام حذف
          ملف فردي من قسم المراجعين بعد التحقق من الالتزامات القانونية.
        </p>
      </section>
      <ContactsSettings
        settings={data.settings}
        notify={notify}
        onSaved={reload}
      />
      <section className="admin-panel settings-audit">
        <PanelHeader
          title="سجل النشاط"
          description="آخر 50 إجراءً إداريًا ووصولًا إلى السجلات الطبية"
        />
        {data.logs.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>الموظف</th>
                  <th>الإجراء</th>
                  <th>القسم</th>
                  <th>التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {data.logs.map((log: Row, i: number) => (
                  <tr key={i}>
                    <td>{log.actor || "النظام"}</td>
                    <td dir="ltr">{log.action}</td>
                    <td dir="ltr">{log.target_type}</td>
                    <td>{formatDate(log.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty />
        )}
      </section>
    </div>
  );
}
