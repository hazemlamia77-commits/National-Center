"use client";
import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, X } from "lucide-react";
export type Row = Record<string, any>;
export type Notify = (text: string, kind?: "success" | "error") => void;
export async function api(path: string, method = "GET", body?: unknown) {
  const options: RequestInit = { method, cache: "no-store" };
  if (body instanceof FormData) options.body = body;
  else if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }
  const response = await fetch(path, options);
  const result = await response.json().catch(() => ({}));
  if (response.status === 401 && path !== "/api/admin/login") {
    window.location.href = "/admin";
    throw new Error("يرجى تسجيل الدخول.");
  }
  if (!response.ok) throw new Error(result.error || "تعذر إتمام الطلب.");
  return result;
}
export function useEndpoint(path: string, notify: Notify) {
  const [data, setData] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    try {
      setData(await api(path));
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "تعذر تحميل البيانات.",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [path, notify]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, loading, reload };
}
export function Loading() {
  return (
    <div className="admin-loading">
      <LoaderCircle className="spin" size={22} /> جارٍ تحميل البيانات...
    </div>
  );
}
export function Empty({
  title = "لا توجد بيانات بعد",
  description = "ستظهر البيانات هنا عند إضافتها.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="empty-state">
      <span>✳</span>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}
export function Dialog({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`admin-modal ${wide ? "wide" : ""}`}
      >
        <div className="modal-title">
          <div>
            <span className="admin-kicker">المركز الوطني الإماراتي</span>
            <h2>{title}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function Field({
  label,
  children,
  full = false,
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
}) {
  return (
    <label className={`admin-field ${full ? "full" : ""}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}
export function PanelHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="panel-header">
      <div>
        <h3>{title}</h3>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function formatDate(value: string | undefined | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return value;
  return new Intl.DateTimeFormat("ar", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
