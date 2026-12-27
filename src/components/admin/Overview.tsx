"use client";
import {
  Activity,
  ArrowUpLeft,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  CircleCheck,
  ClipboardList,
  Clock3,
  PhoneCall,
  TrendingUp,
  UserRoundPlus,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { appointmentStatuses, labelOf, leadStages } from "@/lib/constants";
import {
  Empty,
  formatDate,
  Loading,
  PanelHeader,
  type Notify,
  type Row,
  useEndpoint,
} from "./ui";
const COLORS = [
  "#168b9a",
  "#174d78",
  "#83c7c6",
  "#d3e7e6",
  "#7795a5",
  "#c4847d",
  "#c9d6da",
  "#6b7f90",
];
function monthly(rows: Row[]) {
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return {
      name: new Intl.DateTimeFormat("ar", { month: "short" }).format(d),
      count: rows.find((row) => row.month === key)?.count || 0,
    };
  });
}
function BarPanel({
  data,
  dataKey = "count",
  label = "العدد",
  color = "#168b9a",
}: {
  data: Row[];
  dataKey?: string;
  label?: string;
  color?: string;
}) {
  return (
    <div className="chart-wrap" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 10, bottom: 0, left: -20 }}
        >
          <CartesianGrid stroke="#edf2f2" vertical={false} />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#95a5ac", fontSize: 11 }}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#a4b1b5", fontSize: 10 }}
          />
          <Tooltip
            contentStyle={{
              border: "1px solid #e3ecec",
              borderRadius: 8,
              fontSize: 12,
            }}
            cursor={{ fill: "#f4f8f8" }}
          />
          <Bar
            dataKey={dataKey}
            name={label}
            fill={color}
            radius={[5, 5, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
function Donut({ data }: { data: Row[] }) {
  if (!data.some((x) => Number(x.value) > 0))
    return (
      <Empty
        title="لا توجد بيانات للعرض"
        description="ستظهر المؤشرات عند إضافة سجلات."
      />
    );
  return (
    <div className="donut-wrap" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="48%"
            innerRadius={55}
            outerRadius={78}
            paddingAngle={3}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              border: "1px solid #e3ecec",
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
export function Overview({
  notify,
  navigate,
}: {
  notify: Notify;
  navigate: (section: any) => void;
}) {
  const { data, loading } = useEndpoint("/api/admin/overview", notify);
  if (loading || !data) return <Loading />;
  const m = data.metrics;
  const cards = [
    {
      label: "إجمالي الطلبات",
      value: m.inquiries,
      icon: ClipboardList,
      color: "blue",
      hint: "جميع طلبات الاستشارة",
    },
    {
      label: "طلبات جديدة",
      value: m.new_leads,
      icon: UserRoundPlus,
      color: "teal",
      hint: "بانتظار بدء المتابعة",
    },
    {
      label: "المواعيد المؤكدة",
      value: m.confirmed,
      icon: CalendarCheck,
      color: "green",
      hint: "تم تأكيدها من المركز",
    },
    {
      label: "متابعات معلّقة",
      value: m.pending_followups,
      icon: Clock3,
      color: "sand",
      hint: "مهام بحاجة للمتابعة",
    },
  ];
  const statuses = data.statuses.map((r: Row) => ({
    name: labelOf(appointmentStatuses, r.status),
    value: r.count,
  }));
  return (
    <>
      <div className="metric-grid">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div className="metric-card" key={card.label}>
              <div className="metric-top">
                <span>{card.label}</span>
                <span className={`metric-icon ${card.color}`}>
                  <Icon size={20} />
                </span>
              </div>
              <strong>{card.value}</strong>
              <small>{card.hint}</small>
            </div>
          );
        })}
      </div>
      <div className="overview-grid">
        <section className="admin-panel chart-panel">
          <PanelHeader
            title="حركة طلبات الاستشارة"
            description="عدد الطلبات خلال الأشهر الستة الأخيرة"
            action={
              <span className="panel-chip">
                <Activity size={13} /> بيانات مباشرة
              </span>
            }
          />
          <BarPanel data={monthly(data.months)} label="الطلبات" />
        </section>
        <section className="admin-panel">
          <PanelHeader
            title="حالة المواعيد"
            description="توزيع المواعيد المسجلة"
          />
          <Donut data={statuses} />
        </section>
      </div>
      <div className="summary-row">
        {[
          ["تم التواصل", m.contacted],
          ["طلبات المواعيد", m.bookings],
          ["استشارات مكتملة", m.completed],
          ["مواعيد ملغاة", m.cancelled],
          ["طلبات محوّلة", m.converted],
        ].map(([label, value]) => (
          <div key={String(label)}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="overview-grid bottom-grid">
        <section className="admin-panel">
          <PanelHeader
            title="أحدث طلبات الاستشارة"
            description="آخر الطلبات الواردة إلى المركز"
            action={
              <button
                className="admin-text-link"
                onClick={() => navigate("leads")}
              >
                عرض الكل <ArrowUpLeft size={14} />
              </button>
            }
          />
          {data.recent.length ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>المراجع</th>
                    <th>رقم الطلب</th>
                    <th>التاريخ</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent.map((r: Row) => (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.full_name}</strong>
                      </td>
                      <td dir="ltr">{r.reference}</td>
                      <td>{formatDate(r.created_at)}</td>
                      <td>
                        <span className="status-pill">
                          {labelOf(leadStages, r.stage)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty
              title="لا توجد طلبات حتى الآن"
              description="عند إرسال طلب استشارة سيظهر هنا تلقائيًا."
            />
          )}
        </section>
        <section className="admin-panel">
          <PanelHeader
            title="المتابعات القادمة"
            description="المهام التي تحتاج إلى اهتمام"
            action={
              <button
                className="admin-text-link"
                onClick={() => navigate("followups")}
              >
                عرض الكل <ArrowUpLeft size={14} />
              </button>
            }
          />
          {data.upcoming.length ? (
            <div className="upcoming-list">
              {data.upcoming.map((r: Row) => (
                <div key={r.id}>
                  <span className="upcoming-icon">
                    <PhoneCall size={16} />
                  </span>
                  <div>
                    <strong>{r.full_name}</strong>
                    <small>
                      {r.assignee || "غير مسندة"} · {formatDate(r.due_date)} —{" "}
                      {r.due_time}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="لا توجد متابعات معلّقة"
              description="المتابعات القادمة ستظهر في هذا المكان."
            />
          )}
        </section>
      </div>
    </>
  );
}
export function Reports({ notify }: { notify: Notify }) {
  const { data, loading } = useEndpoint("/api/admin/overview", notify);
  if (loading || !data) return <Loading />;
  const m = data.metrics;
  const groups = [
    {
      title: "تحويل الطلبات إلى مواعيد",
      description: "الطلبات المرتبطة بموعد مؤكد أو مكتمل",
      data: [
        { name: "موعد مؤكد أو مكتمل", value: m.appointment_converted },
        {
          name: "بقية الطلبات",
          value: Math.max(0, m.inquiries - m.appointment_converted),
        },
      ],
    },
    {
      title: "مصادر الطلبات",
      description: "بحسب المصدر المسجل",
      data: data.sources.map((r: Row) => ({
        name:
          (
            {
              website: "الموقع الإلكتروني",
              facebook: "فيسبوك",
              phone: "الهاتف",
              whatsapp: "واتساب",
              walk_in: "زيارة مباشرة",
              other: "مصدر آخر",
            } as Row
          )[r.source] || r.source,
        value: r.count,
      })),
    },
    {
      title: "حالة المواعيد",
      description: "توزيع المواعيد المسجلة",
      data: data.statuses.map((r: Row) => ({
        name: labelOf(appointmentStatuses, r.status),
        value: r.count,
      })),
    },
    {
      title: "إنجاز المتابعات",
      description: "المهام بحسب حالة إنجازها",
      data: data.followup.map((r: Row) => ({
        name:
          (
            { pending: "معلّقة", completed: "مكتملة", cancelled: "ملغاة" } as Row
          )[r.status] || r.status,
        value: r.count,
      })),
    },
  ];
  return (
    <>
      <div className="reports-grid">
        <section className="admin-panel">
          <PanelHeader title="الطلبات الشهرية" description="آخر ستة أشهر" />
          <BarPanel data={monthly(data.months)} label="الطلبات" />
        </section>
        {groups.map((group) => (
          <section className="admin-panel" key={group.title}>
            <PanelHeader title={group.title} description={group.description} />
            <Donut data={group.data} />
          </section>
        ))}
        <section className="admin-panel">
          <PanelHeader
            title="أداء الموظفين"
            description="الطلبات المسندة والمتابعات المكتملة لكل موظف"
          />
          {data.employees.length ? (
            <div className="chart-wrap" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.employees}
                  margin={{ top: 10, right: 10, bottom: 0, left: -20 }}
                >
                  <CartesianGrid stroke="#edf2f2" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#95a5ac", fontSize: 11 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#a4b1b5", fontSize: 10 }}
                  />
                  <Tooltip
                    contentStyle={{
                      border: "1px solid #e3ecec",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 10 }} />
                  <Bar
                    dataKey="leads"
                    name="طلبات مسندة"
                    fill="#174d78"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={26}
                  />
                  <Bar
                    dataKey="completed_followups"
                    name="متابعات مكتملة"
                    fill="#83c7c6"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={26}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty />
          )}
        </section>
      </div>
      <p className="admin-footnote">
        المؤشرات محسوبة من السجلات الفعلية؛ لا تعكس بيانات خارج هذا النظام.
      </p>
    </>
  );
}
