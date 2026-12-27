"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowUpLeft,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  FileHeart,
  FileText,
  GalleryHorizontal,
  Globe2,
  LayoutDashboard,
  ListTodo,
  LockKeyhole,
  LogOut,
  Menu,
  MessageSquareQuote,
  Settings,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import { Brand } from "../PublicSite";
import { roleLabels } from "@/lib/constants";
import type { User } from "@/lib/security";
import { api, type Notify } from "./ui";
import { Overview, Reports } from "./Overview";
import { Leads, Patients } from "./People";
import { Appointments, Followups, Consultations } from "./Workflow";
import {
  GalleryManagement,
  TestimonialsManagement,
  WebsiteContent,
  Employees,
  AdminSettings,
} from "./Management";

type Section =
  | "overview"
  | "leads"
  | "patients"
  | "appointments"
  | "followups"
  | "consultations"
  | "testimonials"
  | "gallery"
  | "content"
  | "reports"
  | "employees"
  | "settings";
const nav: {
  id: Section;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: string[];
}[] = [
  { id: "overview", label: "نظرة عامة", icon: LayoutDashboard },
  { id: "leads", label: "طلبات المراجعين", icon: ClipboardList },
  { id: "patients", label: "ملفات المراجعين", icon: Users },
  { id: "appointments", label: "المواعيد", icon: CalendarDays },
  { id: "followups", label: "المتابعات", icon: ListTodo },
  {
    id: "consultations",
    label: "السجلات الطبية",
    icon: Stethoscope,
    roles: ["medical"],
  },
  {
    id: "testimonials",
    label: "آراء المراجعين",
    icon: MessageSquareQuote,
    roles: ["super_admin", "manager"],
  },
  {
    id: "gallery",
    label: "إدارة معرض النتائج",
    icon: GalleryHorizontal,
    roles: ["super_admin", "manager"],
  },
  {
    id: "content",
    label: "محتوى الموقع",
    icon: FileText,
    roles: ["super_admin", "manager"],
  },
  {
    id: "reports",
    label: "التقارير",
    icon: ChartNoAxesCombined,
    roles: ["super_admin", "manager"],
  },
  { id: "employees", label: "الموظفون", icon: Users, roles: ["super_admin"] },
  {
    id: "settings",
    label: "الإعدادات والسجل",
    icon: Settings,
    roles: ["super_admin"],
  },
];
function Login({
  demo,
  demoEmail,
  demoPassword,
}: {
  demo: boolean;
  demoEmail: string;
  demoPassword: string;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(
    event: FormEvent,
    account?: { email: string; password: string },
  ) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api("/api/admin/login", "POST", account || { email, password });
      window.location.href = "/admin";
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تسجيل الدخول.");
      setLoading(false);
    }
  }
  return (
    <div className="admin-login" dir="rtl">
      <div className="login-side">
        <Brand />
        <div className="login-side-content">
          <span className="admin-kicker light">بوابة الإدارة</span>
          <h1>
            رعاية أفضل تبدأ
            <br />
            <em>بتواصل أفضل.</em>
          </h1>
          <p>
            مساحتك الآمنة لإدارة طلبات المراجعين والمواعيد، ومتابعة كل خطوة
            باهتمام.
          </p>
          <div className="login-side-feature">
            <ShieldCheck size={21} />
            <span>وصول مخصص للموظفين المصرح لهم</span>
          </div>
        </div>
        <div className="login-side-bottom">CONFIDENCE BEGINS WITH CARE.</div>
      </div>
      <div className="login-main">
        <div className="login-box">
          <a href="/" className="back-site">
            العودة إلى الموقع <ArrowUpLeft size={15} />
          </a>
          <div className="login-icon">
            <LockKeyhole size={22} />
          </div>
          <span className="admin-kicker">أهلًا بعودتك</span>
          <h2>تسجيل الدخول</h2>
          <p>أدخل بيانات حساب الموظف للوصول إلى لوحة التحكم.</p>
          {demo && (
            <div className="demo-alert">
              <strong>بيئة معاينة تجريبية</strong>
              <span>لا تُدخل بيانات مراجعين حقيقية في هذه النسخة.</span>
            </div>
          )}
          <form onSubmit={submit}>
            <label className="admin-field">
              <span>البريد الإلكتروني</span>
              <input
                required
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                dir="ltr"
              />
            </label>
            <label className="admin-field">
              <span>كلمة المرور</span>
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                dir="ltr"
              />
            </label>
            {error && (
              <div className="admin-error" role="alert">
                {error}
              </div>
            )}
            <button
              className="admin-button primary login-submit"
              disabled={loading}
            >
              {loading ? "جارٍ الدخول..." : "تسجيل الدخول"}{" "}
              <ArrowUpLeft size={16} />
            </button>
          </form>
          {demo && demoEmail && demoPassword && (
            <button
              className="demo-login-button"
              disabled={loading}
              onClick={(e) =>
                submit(e, { email: demoEmail, password: demoPassword })
              }
            >
              الدخول إلى لوحة المعاينة التجريبية
            </button>
          )}
          <p className="login-help">
            للحصول على حساب، تواصل مع مدير النظام في المركز.
          </p>
        </div>
      </div>
    </div>
  );
}
export function AdminApp({
  initialUser,
  demo,
  demoEmail,
  demoPassword,
}: {
  initialUser: User | null;
  demo: boolean;
  demoEmail: string;
  demoPassword: string;
}) {
  const [section, setSection] = useState<Section>("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const [toast, setToast] = useState<{ text: string; kind: string } | null>(
    null,
  );
  const notify: Notify = useCallback((text, kind = "success") => {
    setToast({ text, kind });
    setTimeout(() => setToast(null), 4500);
  }, []);
  if (!initialUser)
    return (
      <Login demo={demo} demoEmail={demoEmail} demoPassword={demoPassword} />
    );
  const user = initialUser;
  const current = nav.find((item) => item.id === section)!;
  const visible = nav.filter(
    (item) => !item.roles || item.roles.includes(user.role),
  );
  function navigate(next: Section) {
    setSection(next);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function signout() {
    try {
      await api("/api/admin/logout", "POST");
      window.location.href = "/admin";
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "تعذر تسجيل الخروج.",
        "error",
      );
    }
  }
  return (
    <div className="admin-shell" dir="rtl">
      <aside className={`admin-sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="admin-brand">
          <Brand />
          <button
            className="sidebar-close icon-button"
            onClick={() => setMobileOpen(false)}
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </div>
        <div className="sidebar-caption">القائمة الرئيسية</div>
        <nav className="admin-nav">
          {visible.map((item, index) => {
            const Icon = item.icon;
            return (
              <div key={item.id}>
                {index === 5 && (
                  <div className="sidebar-caption secondary">
                    الإدارة والمحتوى
                  </div>
                )}
                <button
                  className={section === item.id ? "selected" : ""}
                  onClick={() => navigate(item.id)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                  {section === item.id && <i />}
                </button>
              </div>
            );
          })}
          {user.role !== "medical" && (
            <div className="sidebar-locked">
              <LockKeyhole size={15} /> السجلات الطبية للكادر الطبي فقط
            </div>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <span className="user-avatar">{user.name.slice(0, 1)}</span>
            <div>
              <strong>{user.name}</strong>
              <small>{roleLabels[user.role]}</small>
            </div>
            <button onClick={signout} aria-label="تسجيل الخروج">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      {mobileOpen && (
        <button
          className="sidebar-overlay"
          onClick={() => setMobileOpen(false)}
          aria-label="إغلاق القائمة"
        />
      )}
      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <button
              className="admin-mobile-menu icon-button"
              disabled={!hydrated}
              onClick={() => setMobileOpen(true)}
              aria-label="فتح القائمة"
            >
              <Menu size={20} />
            </button>
            <span>لوحة التحكم</span>
            <span className="crumb-sep">/</span>
            <strong>{current.label}</strong>
          </div>
          <div className="topbar-actions">
            <a href="/" target="_blank">
              زيارة الموقع <ArrowUpLeft size={15} />
            </a>
            <span className="topbar-divider" />
            <span className="top-user">{user.name.slice(0, 1)}</span>
            <span className="top-user-name">{user.name}</span>
            <ChevronDown size={14} />
          </div>
        </header>
        {demo && (
          <div className="admin-demo-banner">
            <ShieldCheck size={15} /> بيئة معاينة تجريبية — لا تُدخل بيانات
            مراجعين حقيقية.
          </div>
        )}
        <div className="admin-content">
          <div className="admin-page-heading">
            <div>
              <span className="admin-kicker">
                المركز الوطني الإماراتي لزراعة الشعر
              </span>
              <h1>{current.label}</h1>
              <p>
                {section === "overview"
                  ? `مرحبًا ${user.name}، إليك ملخص ما يحدث في المركز.`
                  : (
                      {
                        leads:
                          "تابع طلبات الاستشارة ومراحل التواصل مع المراجعين.",
                        patients:
                          "ملفات إدارية منظمة مع الحفاظ على خصوصية المعلومات.",
                        appointments: "نظّم المواعيد وتحقق من توفر الموظفين.",
                        followups: "كل المهام والمتابعات في مكان واحد.",
                        consultations:
                          "مساحة منفصلة ومقيدة للكادر الطبي المصرح له.",
                        gallery: "انشر الحالات بعد التحقق من الموافقة الموثّقة.",
                        testimonials: "أدر الشهادات الحقيقية المصرح بنشرها.",
                        content: "عدّل النصوص الأساسية الظاهرة على الموقع.",
                        reports: "مؤشرات مستمدة من سجلات قاعدة البيانات.",
                        employees: "إدارة الحسابات والصلاحيات.",
                        settings: "إعدادات الخصوصية والتنبيهات وسجل النشاط.",
                      } as Record<string, string>
                    )[section]}
              </p>
            </div>
            <div className="heading-date">
              <CalendarDays size={16} />
              {hydrated
                ? new Intl.DateTimeFormat("ar", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }).format(new Date())
                : "—"}
            </div>
          </div>
          {section === "overview" && (
            <Overview notify={notify} navigate={navigate} />
          )}{" "}
          {section === "reports" && <Reports notify={notify} />}{" "}
          {section === "leads" && <Leads notify={notify} />}{" "}
          {section === "patients" && <Patients notify={notify} user={user} />}{" "}
          {section === "appointments" && <Appointments notify={notify} />}{" "}
          {section === "followups" && <Followups notify={notify} />}{" "}
          {section === "consultations" && user.role === "medical" && (
            <Consultations notify={notify} />
          )}{" "}
          {section === "gallery" && <GalleryManagement notify={notify} />}{" "}
          {section === "testimonials" && (
            <TestimonialsManagement notify={notify} />
          )}{" "}
          {section === "content" && <WebsiteContent notify={notify} />}{" "}
          {section === "employees" && <Employees notify={notify} />}{" "}
          {section === "settings" && <AdminSettings notify={notify} />}
        </div>
      </main>
      {toast && (
        <div className={`admin-toast ${toast.kind}`} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
}
