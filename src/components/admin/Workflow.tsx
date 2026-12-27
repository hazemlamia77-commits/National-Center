"use client";
import { FormEvent, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileHeart,
  Plus,
  ShieldCheck,
} from "lucide-react";
import {
  appointmentStatuses,
  appointmentTypes,
  labelOf,
} from "@/lib/constants";
import {
  api,
  Dialog,
  Empty,
  Field,
  formatDate,
  Loading,
  PanelHeader,
  today,
  type Notify,
  type Row,
  useEndpoint,
} from "./ui";
function localDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function parsed(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function addDays(s: string, n: number) {
  const d = parsed(s);
  d.setDate(d.getDate() + n);
  return localDate(d);
}
function AppointmentForm({
  data,
  item,
  onClose,
  onSaved,
  notify,
}: {
  data: Row;
  item?: Row;
  onClose: () => void;
  onSaved: () => void;
  notify: Notify;
}) {
  const [form, setForm] = useState({
    patientId: item?.patient_id || "",
    providerId: item?.provider_id || "",
    date: item?.appointment_date || today(),
    time: item?.appointment_time || "09:00",
    type: item?.type || "initial",
    notes: item?.notes || "",
  });
  const [saving, setSaving] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (item) {
        const changed =
          form.date !== item.appointment_date ||
          form.time !== item.appointment_time ||
          form.providerId !== item.provider_id;
        await api("/api/admin/appointments", "PATCH", {
          id: item.id,
          providerId: form.providerId,
          date: form.date,
          time: form.time,
          notes: form.notes,
          ...(changed ? { status: "rescheduled" } : {}),
        });
      } else {
        const patient = data.patients.find((p: Row) => p.id === form.patientId);
        await api("/api/admin/appointments", "POST", {
          ...form,
          leadId: patient?.lead_id || null,
        });
      }
      notify(
        item ? "تم تحديث الموعد." : "تمت إضافة الموعد بحالة قيد الانتظار.",
      );
      onSaved();
      onClose();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر حفظ الموعد.", "error");
    } finally {
      setSaving(false);
    }
  }
  return (
    <Dialog
      title={item ? "تعديل / إعادة جدولة موعد" : "إضافة موعد"}
      onClose={onClose}
    >
      <p className="modal-intro">
        الموعد لا يصبح مؤكدًا إلا بعد تغيير حالته إلى «مؤكد». كل فترة 30 دقيقة
        لموظف واحد.
      </p>
      <form className="admin-form-grid" onSubmit={save}>
        <Field label="المراجع" full>
          <select
            required
            value={form.patientId}
            disabled={!!item}
            onChange={(e) => setForm({ ...form, patientId: e.target.value })}
          >
            <option value="">اختر المراجع</option>
            {data.patients.map((p: Row) => (
              <option key={p.id} value={p.id}>
                {p.full_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="الموظف المسؤول" full>
          <select
            required
            value={form.providerId}
            onChange={(e) => setForm({ ...form, providerId: e.target.value })}
          >
            <option value="">اختر الموظف</option>
            {data.staff.map((p: Row) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="التاريخ">
          <input
            required
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </Field>
        <Field label="الوقت">
          <input
            required
            type="time"
            step="1800"
            value={form.time}
            onChange={(e) => setForm({ ...form, time: e.target.value })}
          />
        </Field>
        {!item && (
          <Field label="نوع الموعد" full>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              {appointmentTypes.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="ملاحظة إدارية" full>
          <textarea
            rows={3}
            maxLength={2000}
            placeholder="لا تضع معلومات طبية هنا."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </Field>
        <div className="full form-actions">
          <button className="admin-button primary" disabled={saving}>
            حفظ الموعد
          </button>
        </div>
      </form>
    </Dialog>
  );
}
export function Appointments({ notify }: { notify: Notify }) {
  const { data, loading, reload } = useEndpoint(
    "/api/admin/appointments",
    notify,
  );
  const [selected, setSelected] = useState(today());
  const [view, setView] = useState<"day" | "week" | "month">("month");
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Row | undefined>();
  const date = parsed(selected);
  const startMonth = new Date(date.getFullYear(), date.getMonth(), 1);
  const startWeek = addDays(selected, -date.getDay());
  const cells =
    view === "month"
      ? Array.from({ length: 42 }, (_, i) => {
          const d = new Date(startMonth);
          d.setDate(1 - startMonth.getDay() + i);
          return localDate(d);
        })
      : view === "week"
        ? Array.from({ length: 7 }, (_, i) => addDays(startWeek, i))
        : [selected];
  const title = new Intl.DateTimeFormat("ar", {
    month: "long",
    year: "numeric",
  }).format(date);
  function shift(n: number) {
    if (view === "month") {
      const d = new Date(date.getFullYear(), date.getMonth() + n, 1);
      setSelected(localDate(d));
    } else setSelected(addDays(selected, n * (view === "week" ? 7 : 1)));
  }
  async function patch(id: string, key: string, value: string) {
    try {
      await api("/api/admin/appointments", "PATCH", { id, [key]: value });
      notify("تم تحديث الموعد.");
      reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر التحديث.", "error");
    }
  }
  if (loading || !data) return <Loading />;
  const visible = data.appointments.filter((a: Row) =>
    view === "day"
      ? a.appointment_date === selected
      : view === "week"
        ? a.appointment_date >= startWeek &&
          a.appointment_date <= addDays(startWeek, 6)
        : a.appointment_date.slice(0, 7) === selected.slice(0, 7),
  );
  return (
    <>
      <div className="admin-toolbar">
        <div className="view-toggle">
          <button
            className={view === "day" ? "active" : ""}
            onClick={() => setView("day")}
          >
            يومي
          </button>
          <button
            className={view === "week" ? "active" : ""}
            onClick={() => setView("week")}
          >
            أسبوعي
          </button>
          <button
            className={view === "month" ? "active" : ""}
            onClick={() => setView("month")}
          >
            شهري
          </button>
        </div>
        <button
          className="admin-button primary"
          onClick={() => {
            setEdit(undefined);
            setOpen(true);
          }}
        >
          <Plus size={16} /> إضافة موعد
        </button>
      </div>
      <div className="calendar-layout">
        <section className="admin-panel calendar-panel">
          <div className="calendar-heading">
            <strong>{view === "day" ? formatDate(selected) : title}</strong>
            <div>
              <button
                className="icon-button"
                onClick={() => shift(-1)}
                aria-label="السابق"
              >
                <ChevronRight size={17} />
              </button>
              <button
                className="icon-button"
                onClick={() => setSelected(today())}
              >
                اليوم
              </button>
              <button
                className="icon-button"
                onClick={() => shift(1)}
                aria-label="التالي"
              >
                <ChevronLeft size={17} />
              </button>
            </div>
          </div>
          {view !== "day" && (
            <div className="calendar-weekdays">
              {[
                "الأحد",
                "الاثنين",
                "الثلاثاء",
                "الأربعاء",
                "الخميس",
                "الجمعة",
                "السبت",
              ].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
          )}
          <div className={`calendar-grid ${view === "day" ? "single" : ""}`}>
            {cells.map((day) => {
              const count = data.appointments.filter(
                (a: Row) => a.appointment_date === day,
              ).length;
              return (
                <button
                  key={day}
                  className={`${day === selected ? "selected" : ""} ${day.slice(0, 7) !== selected.slice(0, 7) ? "muted" : ""}`}
                  onClick={() => {
                    setSelected(day);
                    if (view === "month") setView("day");
                  }}
                >
                  <span>{parsed(day).getDate()}</span>
                  {count > 0 && <small>{count} موعد</small>}
                </button>
              );
            })}
          </div>
          <p className="admin-footnote">
            يمنع النظام حجز الفترة نفسها للموظف نفسه. المواعيد المعروضة بفترات
            مدتها 30 دقيقة.
          </p>
        </section>
        <section className="admin-panel calendar-list">
          <PanelHeader
            title={
              view === "day"
                ? "مواعيد اليوم"
                : view === "week"
                  ? "مواعيد الأسبوع"
                  : "مواعيد الشهر"
            }
            description={`${visible.length} موعد`}
          />
          {visible.length ? (
            <div className="appointment-list">
              {visible.map((a: Row) => (
                <div className="appointment-item" key={a.id}>
                  <div className="appointment-time">
                    <strong dir="ltr">{a.appointment_time}</strong>
                    <small>{formatDate(a.appointment_date)}</small>
                  </div>
                  <div className="appointment-person">
                    <strong>{a.full_name}</strong>
                    <small>
                      {labelOf(appointmentTypes, a.type)} · {a.provider}
                    </small>
                    <div className="appointment-actions">
                      <button
                        onClick={() => {
                          setEdit(a);
                          setOpen(true);
                        }}
                      >
                        تعديل الموعد
                      </button>
                      <button
                        onClick={() =>
                          patch(
                            a.id,
                            "reminderStatus",
                            a.reminder_status === "sent" ? "not_sent" : "sent",
                          )
                        }
                      >
                        {a.reminder_status === "sent"
                          ? "التذكير مسجّل ✓"
                          : "تسجيل إرسال التذكير"}
                      </button>
                    </div>
                  </div>
                  <select
                    aria-label={`حالة موعد ${a.full_name}`}
                    value={a.status}
                    onChange={(e) => patch(a.id, "status", e.target.value)}
                  >
                    {appointmentStatuses.map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="لا توجد مواعيد في هذه الفترة"
              description="أضف موعدًا عند الاتفاق مع المراجع."
            />
          )}
        </section>
      </div>
      {open && (
        <AppointmentForm
          data={data}
          item={edit}
          onClose={() => setOpen(false)}
          onSaved={reload}
          notify={notify}
        />
      )}
    </>
  );
}
function FollowupForm({
  data,
  onClose,
  onSaved,
  notify,
}: {
  data: Row;
  onClose: () => void;
  onSaved: () => void;
  notify: Notify;
}) {
  const [form, setForm] = useState({
    patientId: "",
    assigneeId: "",
    date: today(),
    time: "09:00",
    notes: "",
  });
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      const patient = data.patients.find((p: Row) => p.id === form.patientId);
      await api("/api/admin/followups", "POST", {
        ...form,
        assigneeId: form.assigneeId || null,
        leadId: patient?.lead_id || null,
      });
      notify("تمت إضافة المتابعة.");
      onSaved();
      onClose();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "تعذر حفظ المتابعة.",
        "error",
      );
    }
  }
  return (
    <Dialog title="إضافة متابعة" onClose={onClose}>
      <form className="admin-form-grid" onSubmit={save}>
        <Field label="المراجع" full>
          <select
            required
            value={form.patientId}
            onChange={(e) => setForm({ ...form, patientId: e.target.value })}
          >
            <option value="">اختر المراجع</option>
            {data.patients.map((p: Row) => (
              <option key={p.id} value={p.id}>
                {p.full_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="المسؤول" full>
          <select
            value={form.assigneeId}
            onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
          >
            <option value="">غير مسند</option>
            {data.staff.map((p: Row) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="التاريخ">
          <input
            type="date"
            required
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </Field>
        <Field label="الوقت">
          <input
            type="time"
            step="1800"
            required
            value={form.time}
            onChange={(e) => setForm({ ...form, time: e.target.value })}
          />
        </Field>
        <Field label="ملاحظات المتابعة" full>
          <textarea
            maxLength={2000}
            rows={3}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="ملاحظات إدارية، دون معلومات طبية."
          />
        </Field>
        <div className="full form-actions">
          <button className="admin-button primary">حفظ المتابعة</button>
        </div>
      </form>
    </Dialog>
  );
}
export function Followups({ notify }: { notify: Notify }) {
  const { data, loading, reload } = useEndpoint("/api/admin/followups", notify);
  const [open, setOpen] = useState(false);
  async function update(id: string, status: string) {
    try {
      await api("/api/admin/followups", "PATCH", { id, status });
      notify("تم تحديث المتابعة.");
      reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر التحديث.", "error");
    }
  }
  if (loading || !data) return <Loading />;
  const pending = data.followups.filter(
    (f: Row) => f.status === "pending",
  ).length;
  const overdue = data.followups.filter(
    (f: Row) => f.status === "pending" && f.due_date < today(),
  ).length;
  return (
    <>
      <div className="admin-toolbar">
        <div className="toolbar-stats">
          <span>
            المتابعات المعلّقة <strong>{pending}</strong>
          </span>
          <span>
            المتأخرة <strong>{overdue}</strong>
          </span>
        </div>
        <button className="admin-button primary" onClick={() => setOpen(true)}>
          <Plus size={16} /> إضافة متابعة
        </button>
      </div>
      <section className="admin-panel">
        <PanelHeader
          title="المتابعات والمهام"
          description="سجل المكالمات والمهام التي تحتاج إلى متابعة"
        />
        {data.followups.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>المراجع</th>
                  <th>الموعد</th>
                  <th>المسؤول</th>
                  <th>الملاحظات</th>
                  <th>الحالة</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.followups.map((f: Row) => (
                  <tr key={f.id}>
                    <td>
                      <strong>{f.full_name}</strong>
                    </td>
                    <td>
                      {formatDate(f.due_date)} · {f.due_time}
                      {f.status === "pending" && f.due_date < today() && (
                        <small className="overdue">متأخرة</small>
                      )}
                    </td>
                    <td>{f.assignee || "غير مسند"}</td>
                    <td>{f.notes || "—"}</td>
                    <td>
                      <select
                        className="table-status-select"
                        aria-label={`حالة متابعة ${f.full_name}`}
                        value={f.status}
                        onChange={(e) => update(f.id, e.target.value)}
                      >
                        <option value="pending">معلّقة</option>
                        <option value="completed">مكتملة</option>
                        <option value="cancelled">ملغاة</option>
                      </select>
                    </td>
                    <td>
                      {f.status === "pending" && (
                        <button
                          className="admin-text-link"
                          onClick={() => update(f.id, "completed")}
                        >
                          <Check size={14} /> تم الإنجاز
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="لا توجد متابعات بعد"
            description="أضف مهمة متابعة لمراجع لتظهر هنا."
          />
        )}
      </section>
      {open && (
        <FollowupForm
          data={data}
          onClose={() => setOpen(false)}
          onSaved={reload}
          notify={notify}
        />
      )}
    </>
  );
}
function ConsultationForm({
  patients,
  onClose,
  onSaved,
  notify,
}: {
  patients: Row[];
  onClose: () => void;
  onSaved: () => void;
  notify: Notify;
}) {
  const [form, setForm] = useState({
    patientId: "",
    date: today(),
    assessment: "",
    physicianNotes: "",
    nextSteps: "",
    followupRecommendations: "",
  });
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await api("/api/admin/consultations", "POST", form);
      notify("تم حفظ السجل الطبي.");
      onSaved();
      onClose();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر حفظ السجل.", "error");
    }
  }
  return (
    <Dialog title="إضافة سجل استشارة طبية" onClose={onClose} wide>
      <div className="admin-note privacy-note">
        <ShieldCheck size={17} />
        <p>للكادر الطبي فقط. السجل لا يقدم تشخيصًا أو توصيات تلقائية.</p>
      </div>
      <form className="admin-form-grid" onSubmit={save}>
        <Field label="المراجع">
          <select
            required
            value={form.patientId}
            onChange={(e) => setForm({ ...form, patientId: e.target.value })}
          >
            <option value="">اختر المراجع</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="تاريخ الاستشارة">
          <input
            required
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </Field>
        {(
          [
            ["assessment", "التقييم السريري"],
            ["physicianNotes", "ملاحظات الطبيب"],
            ["nextSteps", "الخطوات التالية الموصى بها"],
            ["followupRecommendations", "توصيات المتابعة"],
          ] as const
        ).map(([key, label]) => (
          <Field key={key} label={label} full>
            <textarea
              rows={3}
              maxLength={8000}
              value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            />
          </Field>
        ))}
        <div className="full form-actions">
          <button className="admin-button primary">حفظ السجل</button>
        </div>
      </form>
    </Dialog>
  );
}
export function Consultations({ notify }: { notify: Notify }) {
  const { data, loading, reload } = useEndpoint(
    "/api/admin/consultations",
    notify,
  );
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Row | null>(null);
  if (loading || !data) return <Loading />;
  return (
    <>
      <div className="admin-toolbar">
        <div className="secure-label">
          <ShieldCheck size={17} /> وصول حصري للكادر الطبي المخول
        </div>
        <button className="admin-button primary" onClick={() => setOpen(true)}>
          <Plus size={16} /> إضافة سجل طبي
        </button>
      </div>
      <section className="admin-panel">
        <PanelHeader
          title="سجلات الاستشارات"
          description="يُسجّل الوصول إلى هذا القسم في سجل النشاط"
        />
        {data.records.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>المراجع</th>
                  <th>تاريخ الاستشارة</th>
                  <th>الممارس</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.records.map((r: Row) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.full_name}</strong>
                    </td>
                    <td>{formatDate(r.consultation_date)}</td>
                    <td>{r.practitioner}</td>
                    <td>
                      <button
                        className="admin-text-link"
                        onClick={() => setSelected(r)}
                      >
                        عرض السجل
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="لا توجد سجلات طبية"
            description="يمكن للكادر الطبي إضافة سجل بعد إجراء الاستشارة."
          />
        )}
      </section>
      {open && (
        <ConsultationForm
          patients={data.patients}
          onClose={() => setOpen(false)}
          onSaved={reload}
          notify={notify}
        />
      )}{" "}
      {selected && (
        <Dialog title="سجل استشارة طبية" onClose={() => setSelected(null)}>
          <div className="clinical-record">
            <h3>{selected.full_name}</h3>
            <p>
              {formatDate(selected.consultation_date)} · {selected.practitioner}
            </p>
            {[
              ["التقييم السريري", selected.assessment],
              ["ملاحظات الطبيب", selected.physician_notes],
              ["الخطوات التالية", selected.next_steps],
              ["توصيات المتابعة", selected.followup_recommendations],
            ].map(([label, value]) => (
              <section key={label}>
                <strong>{label}</strong>
                <p>{value || "—"}</p>
              </section>
            ))}
          </div>
        </Dialog>
      )}
    </>
  );
}
