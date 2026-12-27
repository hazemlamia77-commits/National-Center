export const BUSINESS_PHONE = "+9647750858027";
export const BUSINESS_WHATSAPP = "9647848023857";
export const FACEBOOK_URL = "https://www.facebook.com/share/1EHXp6HUwr/";
export const whatsappUrl = (text: string, number = BUSINESS_WHATSAPP) =>
  `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
export const leadStages = [
  ["new", "طلب جديد"],
  ["contact_pending", "بانتظار التواصل"],
  ["contacted", "تم التواصل"],
  ["scheduled", "حُددت الاستشارة"],
  ["completed", "اكتملت الاستشارة"],
  ["decision", "بانتظار القرار"],
  ["converted", "تم التحويل"],
  ["not_converted", "لم يتم التحويل"],
] as const;
export const appointmentStatuses = [
  ["pending", "قيد الانتظار"],
  ["confirmed", "مؤكد"],
  ["completed", "مكتمل"],
  ["rescheduled", "أُعيدت جدولته"],
  ["cancelled", "ملغي"],
  ["no_show", "لم يحضر"],
] as const;
export const appointmentTypes = [
  ["initial", "استشارة أولية"],
  ["online", "استشارة عن بُعد"],
  ["in_person", "استشارة حضورية"],
  ["follow_up", "موعد متابعة"],
] as const;
export const roleLabels: Record<string, string> = {
  super_admin: "مدير النظام",
  manager: "مدير المركز",
  receptionist: "موظف استقبال",
  sales: "موظف متابعة",
  medical: "الكادر الطبي",
};
export const priorityLabels: Record<string, string> = {
  low: "منخفضة",
  normal: "عادية",
  high: "عالية",
};
export function labelOf(
  items: readonly (readonly [string, string])[],
  key: string,
) {
  return items.find(([value]) => value === key)?.[1] || key;
}
export function phoneForWhatsApp(phone: string) {
  let digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("00")) digits = "+" + digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11)
    digits = "+964" + digits.slice(1);
  if (!digits.startsWith("+") || digits.length < 10 || digits.length > 16)
    return null;
  return digits.slice(1).replace(/\D/g, "");
}
