import "server-only";
import { query } from "./db";
import { BUSINESS_PHONE, BUSINESS_WHATSAPP } from "./constants";
export async function getBusinessContacts() {
  const result = await query<{ key: string; value: string }>(
    "SELECT key,value FROM settings WHERE key IN ('business_phone','business_whatsapp')",
  );
  const values = Object.fromEntries(
    result.rows.map((row) => [row.key, row.value]),
  );
  return {
    phone: values.business_phone || BUSINESS_PHONE,
    whatsapp: (values.business_whatsapp || `+${BUSINESS_WHATSAPP}`).replace(
      /^\+/,
      "",
    ),
  };
}
export async function getPublicData() {
  const [content, gallery, testimonials, contacts] = await Promise.all([
    query<{ key: string; value: string }>(
      "SELECT key,value FROM website_content",
    ),
    query<{ id: string; title: string; caption: string }>(
      "SELECT id,title,caption FROM gallery_items WHERE published=TRUE AND consent_reference<>'' ORDER BY created_at DESC LIMIT 12",
    ),
    query<{ id: string; quote: string; attribution: string }>(
      "SELECT id,quote,attribution FROM testimonials WHERE published=TRUE AND consent_reference<>'' ORDER BY created_at DESC LIMIT 6",
    ),
    getBusinessContacts(),
  ]);
  return {
    content: Object.fromEntries(
      content.rows.map((row) => [row.key, row.value]),
    ),
    gallery: gallery.rows,
    testimonials: testimonials.rows,
    contacts,
  };
}
