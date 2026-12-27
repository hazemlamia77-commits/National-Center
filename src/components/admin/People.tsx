"use client";
import { FormEvent, useState } from "react";
import {
  ArrowUpLeft,
  GripVertical,
  LayoutGrid,
  List,
  MessageCircle,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import {
  appointmentStatuses,
  labelOf,
  leadStages,
  phoneForWhatsApp,
  priorityLabels,
} from "@/lib/constants";
import type { User } from "@/lib/security";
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

function LeadDetail({
  lead,
  staff,
  onClose,
  onSaved,
  notify,
}: {
  lead: Row;
  staff: Row[];
  onClose: () => void;
  onSaved: () => void;
  notify: Notify;
}) {
  const [form, setForm] = useState({
    stage: lead.stage,
    priority: lead.priority,
    assigneeId: lead.assignee_id || "",
    nextFollowup: lead.next_followup || "",
    internalNotes: lead.internal_notes || "",
  });
  const [activity, setActivity] = useState("");
  const [activityType, setActivityType] = useState("call");
  const [saving, setSaving] = useState(false);
  const history = useEndpoint(
    `/api/admin/patients?id=${lead.patient_id}`,
    notify,
  );
  const whatsapp = phoneForWhatsApp(lead.phone);
  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api("/api/admin/leads", "PATCH", {
        id: lead.id,
        ...form,
        assigneeId: form.assigneeId || null,
        nextFollowup: form.nextFollowup || null,
      });
      notify("تم حفظ بيانات الطلب.");
      onSaved();
      onClose();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر الحفظ.", "error");
    } finally {
      setSaving(false);
    }
  }
  async function addActivity(e: FormEvent) {
    e.preventDefault();
    try {
      await api("/api/admin/leads", "POST", {
        leadId: lead.id,
        type: activityType,
        note: activity,
      });
      setActivity("");
      history.reload();
      notify("تم تسجيل النشاط.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر التسجيل.", "error");
    }
  }
  return (
    <Dialog title="تفاصيل طلب الاستشارة" onClose={onClose} wide>
      <div className="lead-detail-head">
        <div className="patient-avatar">
          <UserRound size={22} />
        </div>
        <div>
          <h3>{lead.full_name}</h3>
          <span dir="ltr">{lead.reference}</span> · {lead.city}، {lead.country}
        </div>
        <div className="lead-contact-actions">
          <a
            href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`}
            className="admin-button outline"
          >
            <Phone size={15} /> اتصال
          </a>
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className="admin-button outline"
              onClick={() => {
                api("/api/admin/leads", "POST", {
                  leadId: lead.id,
                  type: "whatsapp_opened",
                  note: "تم فتح رابط واتساب؛ لا تتم مزامنة المحادثة تلقائيًا.",
                })
                  .then(() => history.reload())
                  .catch(() => notify("تعذر تسجيل فتح واتساب.", "error"));
              }}
            >
              <MessageCircle size={15} /> واتساب
            </a>
          )}
        </div>
      </div>
      <div className="detail-info-grid">
        <div>
          <small>رقم الهاتف</small>
          <strong dir="ltr">{lead.phone}</strong>
        </div>
        <div>
          <small>الخدمة المطلوبة</small>
          <strong>{lead.service}</strong>
        </div>
        <div>
          <small>التاريخ المفضل</small>
          <strong>
            {formatDate(lead.preferred_date)} ·{" "}
            {lead.preferred_time || "غير محدد"}
          </strong>
        </div>
        <div>
          <small>آخر تواصل مسجّل</small>
          <strong>{formatDate(lead.last_contact_at)}</strong>
        </div>
      </div>
      {lead.message && (
        <div className="admin-note">
          <strong>رسالة المراجع</strong>
          <p>{lead.message}</p>
        </div>
      )}
      <form onSubmit={save} className="admin-form-grid">
        <Field label="مرحلة الطلب">
          <select
            value={form.stage}
            onChange={(e) => setForm({ ...form, stage: e.target.value })}
          >
            {leadStages.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="الأولوية">
          <select
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
          >
            {Object.entries(priorityLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="الموظف المسؤول">
          <select
            value={form.assigneeId}
            onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
          >
            <option value="">غير مسند</option>
            {staff.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="المتابعة القادمة">
          <input
            type="date"
            value={form.nextFollowup}
            onChange={(e) => setForm({ ...form, nextFollowup: e.target.value })}
          />
        </Field>
        <Field label="ملاحظات إدارية داخلية" full>
          <textarea
            rows={3}
            maxLength={4000}
            value={form.internalNotes}
            onChange={(e) =>
              setForm({ ...form, internalNotes: e.target.value })
            }
            placeholder="ملاحظات إدارية فقط؛ لا تضع معلومات طبية هنا."
          />
        </Field>
        <div className="full form-actions">
          <button className="admin-button primary" disabled={saving}>
            حفظ التغييرات
          </button>
        </div>
      </form>
      <div className="history-section">
        <PanelHeader
          title="سجل التواصل"
          description="واتساب يفتح بشكل منفصل ولا تُزامن المحادثات تلقائيًا."
        />
        <form className="activity-form" onSubmit={addActivity}>
          <select
            value={activityType}
            onChange={(e) => setActivityType(e.target.value)}
          >
            <option value="call">تسجيل اتصال</option>
            <option value="note">ملاحظة تواصل</option>
          </select>
          <input
            required
            maxLength={1200}
            placeholder="أضف ملخصًا إداريًا للتواصل"
            value={activity}
            onChange={(e) => setActivity(e.target.value)}
          />
          <button className="admin-button outline">تسجيل</button>
        </form>
        {history.data?.activities?.length ? (
          <div className="history-list">
            {history.data.activities.map((item: Row, i: number) => (
              <div key={i}>
                <span className="history-dot" />
                <div>
                  <strong>
                    {item.type === "call"
                      ? "اتصال مسجّل"
                      : item.type === "whatsapp_opened"
                        ? "فتح واتساب"
                        : "ملاحظة"}
                  </strong>
                  <p>{item.note || "—"}</p>
                  <small>
                    {item.actor || "موظف"} · {formatDate(item.created_at)}
                  </small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="subtle-text">لا توجد أنشطة تواصل مسجّلة بعد.</p>
        )}
      </div>
    </Dialog>
  );
}
function ManualLeadForm({
  onClose,
  onSaved,
  notify,
}: {
  onClose: () => void;
  onSaved: () => void;
  notify: Notify;
}) {
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    city: "",
    country: "",
    contact: "phone",
    source: "facebook",
    consentConfirmed: false,
  });
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await api("/api/admin/leads", "POST", {
        action: "create_manual",
        ...form,
      });
      notify("تمت إضافة الطلب وملف المراجع.");
      onSaved();
      onClose();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر إضافة الطلب.", "error");
    }
  }
  return (
    <Dialog title="إضافة طلب استشارة" onClose={onClose}>
      <p className="modal-intro">
        للطلبات الواردة خارج الموقع. سجّل موافقة المراجع على التواصل قبل إضافة
        بياناته.
      </p>
      <form className="admin-form-grid" onSubmit={save}>
        <Field label="الاسم الكامل" full>
          <input
            required
            minLength={3}
            maxLength={100}
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
        </Field>
        <Field label="رقم الهاتف" full>
          <input
            required
            type="tel"
            maxLength={24}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </Field>
        <Field label="المدينة">
          <input
            required
            minLength={2}
            maxLength={80}
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
        </Field>
        <Field label="الدولة">
          <input
            required
            minLength={2}
            maxLength={80}
            value={form.country}
            onChange={(e) => setForm({ ...form, country: e.target.value })}
          />
        </Field>
        <Field label="طريقة التواصل">
          <select
            value={form.contact}
            onChange={(e) => setForm({ ...form, contact: e.target.value })}
          >
            <option value="phone">اتصال هاتفي</option>
            <option value="whatsapp">واتساب</option>
          </select>
        </Field>
        <Field label="مصدر الطلب">
          <select
            value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value })}
          >
            <option value="facebook">فيسبوك</option>
            <option value="phone">هاتف</option>
            <option value="whatsapp">واتساب</option>
            <option value="walk_in">زيارة مباشرة</option>
            <option value="other">مصدر آخر</option>
          </select>
        </Field>
        <label className="admin-check full">
          <input
            required
            type="checkbox"
            checked={form.consentConfirmed}
            onChange={(e) =>
              setForm({ ...form, consentConfirmed: e.target.checked })
            }
          />{" "}
          أؤكد موافقة المراجع على استخدام بيانات الاتصال للرد على استفساره.
        </label>
        <div className="full form-actions">
          <button className="admin-button primary">إضافة الطلب</button>
        </div>
      </form>
    </Dialog>
  );
}
export function Leads({ notify }: { notify: Notify }) {
  const { data, loading, reload } = useEndpoint("/api/admin/leads", notify);
  const [view, setView] = useState<"board" | "list">("board");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Row | null>(null);
  const [dragged, setDragged] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  async function move(id: string, stage: string) {
    try {
      await api("/api/admin/leads", "PATCH", { id, stage });
      await reload();
      notify("تم تحديث مرحلة الطلب.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر التحديث.", "error");
    }
  }
  if (loading || !data) return <Loading />;
  const leads = data.leads.filter((lead: Row) =>
    `${lead.full_name} ${lead.phone} ${lead.reference}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="admin-toolbar">
        <div className="search-box">
          <Search size={17} />
          <input
            placeholder="ابحث بالاسم أو الهاتف أو رقم الطلب"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="toolbar-actions">
          <div className="view-toggle">
            <button
              className={view === "board" ? "active" : ""}
              onClick={() => setView("board")}
            >
              <LayoutGrid size={16} /> المراحل
            </button>
            <button
              className={view === "list" ? "active" : ""}
              onClick={() => setView("list")}
            >
              <List size={16} /> القائمة
            </button>
          </div>
          <button
            className="admin-button primary"
            onClick={() => setManualOpen(true)}
          >
            <Plus size={16} /> إضافة طلب
          </button>
        </div>
      </div>
      <p className="admin-footnote">
        اسحب البطاقة بين المراحل أو افتح الطلب لتعديل حالته وبياناته.
      </p>
      {view === "board" ? (
        <div className="kanban-board">
          {leadStages.map(([key, label]) => {
            const items = leads.filter((lead: Row) => lead.stage === key);
            return (
              <section
                className="kanban-column"
                key={key}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragged) move(dragged, key);
                  setDragged(null);
                }}
              >
                <div className="kanban-header">
                  <div>
                    <span className={`stage-dot ${key}`} />
                    <strong>{label}</strong>
                  </div>
                  <span>{items.length}</span>
                </div>
                <div className="kanban-cards">
                  {items.map((lead: Row) => (
                    <button
                      key={lead.id}
                      draggable
                      onDragStart={() => setDragged(lead.id)}
                      onDragEnd={() => setDragged(null)}
                      onClick={() => setSelected(lead)}
                      className="lead-card"
                    >
                      <div className="lead-card-top">
                        <span dir="ltr">{lead.reference}</span>
                        <GripVertical size={15} />
                      </div>
                      <strong>{lead.full_name}</strong>
                      <p>{lead.service}</p>
                      <div className="lead-card-bottom">
                        <span>{lead.city}</span>
                        <span>{formatDate(lead.created_at)}</span>
                      </div>
                      <div className="lead-card-assignee">
                        <span>{(lead.assignee || "غ").slice(0, 1)}</span>
                        {lead.assignee || "غير مسند"}
                      </div>
                    </button>
                  ))}
                  {!items.length && (
                    <div className="kanban-empty">لا توجد طلبات</div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="admin-panel">
          <PanelHeader
            title="جميع طلبات الاستشارة"
            description={`${leads.length} طلب`}
          />
          {leads.length ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>المراجع</th>
                    <th>الهاتف</th>
                    <th>المدينة</th>
                    <th>الموظف المسؤول</th>
                    <th>المرحلة</th>
                    <th>التاريخ</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead: Row) => (
                    <tr key={lead.id}>
                      <td>
                        <strong>{lead.full_name}</strong>
                        <small dir="ltr">{lead.reference}</small>
                      </td>
                      <td dir="ltr">{lead.phone}</td>
                      <td>{lead.city}</td>
                      <td>{lead.assignee || "غير مسند"}</td>
                      <td>
                        <span className="status-pill">
                          {labelOf(leadStages, lead.stage)}
                        </span>
                      </td>
                      <td>{formatDate(lead.created_at)}</td>
                      <td>
                        <button
                          className="admin-text-link"
                          onClick={() => setSelected(lead)}
                        >
                          عرض <ArrowUpLeft size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty
              title="لا توجد طلبات"
              description="ستظهر طلبات الاستشارة الجديدة هنا."
            />
          )}
        </section>
      )}
      {selected && (
        <LeadDetail
          lead={selected}
          staff={data.staff}
          onClose={() => setSelected(null)}
          onSaved={reload}
          notify={notify}
        />
      )}{" "}
      {manualOpen && (
        <ManualLeadForm
          onClose={() => setManualOpen(false)}
          onSaved={reload}
          notify={notify}
        />
      )}
    </>
  );
}
function PatientDetail({
  id,
  user,
  onClose,
  onDeleted,
  notify,
}: {
  id: string;
  user: User;
  onClose: () => void;
  onDeleted: () => void;
  notify: Notify;
}) {
  const { data, loading } = useEndpoint(`/api/admin/patients?id=${id}`, notify);
  async function remove() {
    if (
      !window.confirm(
        "سيتم حذف الملف وطلباته ومواعيده وسجلاته المرتبطة نهائيًا. تحقق من متطلبات الاحتفاظ القانونية أولًا. هل تريد المتابعة؟",
      )
    )
      return;
    try {
      await api("/api/admin/patients", "DELETE", { id, confirm: "DELETE" });
      notify("تم حذف الملف والبيانات المرتبطة به.");
      onDeleted();
      onClose();
    } catch (err) {
      notify(err instanceof Error ? err.message : "تعذر الحذف.", "error");
    }
  }
  return (
    <Dialog title="ملف المراجع الإداري" onClose={onClose} wide>
      {loading || !data ? (
        <Loading />
      ) : (
        <>
          <div className="lead-detail-head">
            <div className="patient-avatar">
              <UserRound size={22} />
            </div>
            <div>
              <h3>{data.patient.full_name}</h3>
              <span>
                {data.patient.city}، {data.patient.country}
              </span>
            </div>
            {user.role === "super_admin" && (
              <button className="admin-button danger" onClick={remove}>
                حذف الملف
              </button>
            )}
          </div>
          <div className="detail-info-grid">
            <div>
              <small>الهاتف</small>
              <strong dir="ltr">{data.patient.phone}</strong>
            </div>
            <div>
              <small>التواصل المفضل</small>
              <strong>
                {data.patient.preferred_contact === "phone"
                  ? "اتصال"
                  : "واتساب"}
              </strong>
            </div>
            <div>
              <small>تاريخ الإنشاء</small>
              <strong>{formatDate(data.patient.created_at)}</strong>
            </div>
          </div>
          <div className="admin-note privacy-note">
            <ShieldCheck size={17} />
            <p>
              هذا ملف إداري فقط. السجلات الطبية منفصلة ولا تظهر إلا للكادر الطبي
              المخول.
            </p>
          </div>
          <div className="profile-sections">
            <section>
              <h4>طلبات الاستشارة</h4>
              {data.leads.length ? (
                data.leads.map((r: Row) => (
                  <div className="profile-row" key={r.id}>
                    <strong dir="ltr">{r.reference}</strong>
                    <span>
                      {labelOf(leadStages, r.stage)} ·{" "}
                      {formatDate(r.created_at)}
                    </span>
                    {r.internal_notes && <p>{r.internal_notes}</p>}
                  </div>
                ))
              ) : (
                <p>لا توجد طلبات.</p>
              )}
            </section>
            <section>
              <h4>المواعيد</h4>
              {data.appointments.length ? (
                data.appointments.map((r: Row) => (
                  <div className="profile-row" key={r.id}>
                    <strong>
                      {formatDate(r.appointment_date)} · {r.appointment_time}
                    </strong>
                    <span>{labelOf(appointmentStatuses, r.status)}</span>
                  </div>
                ))
              ) : (
                <p>لا توجد مواعيد.</p>
              )}
            </section>
            <section>
              <h4>المتابعات</h4>
              {data.followups.length ? (
                data.followups.map((r: Row) => (
                  <div className="profile-row" key={r.id}>
                    <strong>
                      {formatDate(r.due_date)} · {r.due_time}
                    </strong>
                    <span>
                      {r.status === "completed"
                        ? "مكتملة"
                        : r.status === "cancelled"
                          ? "ملغاة"
                          : "معلّقة"}
                    </span>
                    <p>{r.notes}</p>
                  </div>
                ))
              ) : (
                <p>لا توجد متابعات.</p>
              )}
            </section>
            <section>
              <h4>سجل التواصل والموافقة</h4>
              {data.activities.map((r: Row, i: number) => (
                <div className="profile-row" key={i}>
                  <strong>
                    {r.type === "call"
                      ? "اتصال"
                      : r.type === "whatsapp_opened"
                        ? "فتح واتساب"
                        : "ملاحظة"}
                  </strong>
                  <span>
                    {formatDate(r.created_at)} · {r.actor}
                  </span>
                  <p>{r.note}</p>
                </div>
              ))}
              {data.consents.map((r: Row, i: number) => (
                <div className="profile-row" key={`c${i}`}>
                  <strong>موافقة على التواصل</strong>
                  <span>{formatDate(r.recorded_at)}</span>
                  <p>{r.statement}</p>
                </div>
              ))}
            </section>
          </div>
        </>
      )}
    </Dialog>
  );
}
export function Patients({ notify, user }: { notify: Notify; user: User }) {
  const { data, loading, reload } = useEndpoint("/api/admin/patients", notify);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  if (loading || !data) return <Loading />;
  const patients = data.patients.filter((p: Row) =>
    `${p.full_name} ${p.phone} ${p.city}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="admin-toolbar">
        <div className="search-box">
          <Search size={17} />
          <input
            placeholder="ابحث عن مراجع"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="panel-chip">{patients.length} ملف</span>
      </div>
      <section className="admin-panel">
        <PanelHeader
          title="ملفات المراجعين"
          description="بيانات الاتصال وتاريخ الطلبات والمتابعات"
        />
        {patients.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>المراجع</th>
                  <th>رقم الهاتف</th>
                  <th>المدينة والدولة</th>
                  <th>الطلبات</th>
                  <th>تاريخ الإضافة</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {patients.map((p: Row) => (
                  <tr key={p.id}>
                    <td>
                      <div className="table-person">
                        <span>{p.full_name.slice(0, 1)}</span>
                        <strong>{p.full_name}</strong>
                      </div>
                    </td>
                    <td dir="ltr">{p.phone}</td>
                    <td>
                      {p.city}، {p.country}
                    </td>
                    <td>{p.inquiry_count}</td>
                    <td>{formatDate(p.created_at)}</td>
                    <td>
                      <button
                        className="admin-text-link"
                        onClick={() => setSelected(p.id)}
                      >
                        عرض الملف <ArrowUpLeft size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="لا توجد ملفات بعد"
            description="يُنشأ ملف إداري عند وصول طلب استشارة جديد."
          />
        )}
      </section>
      {selected && (
        <PatientDetail
          id={selected}
          user={user}
          onClose={() => setSelected(null)}
          onDeleted={reload}
          notify={notify}
        />
      )}
    </>
  );
}
