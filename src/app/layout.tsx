import type { Metadata } from "next";
import "@fontsource/tajawal/400.css";
import "@fontsource/tajawal/500.css";
import "@fontsource/tajawal/700.css";
import "@fontsource/tajawal/800.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ? new URL(process.env.NEXT_PUBLIC_SITE_URL)
  : undefined;
export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: "المركز الوطني الإماراتي لزراعة الشعر",
    template: "%s | المركز الوطني الإماراتي",
  },
  description:
    "المركز الوطني الإماراتي لزراعة الشعر. تواصل معنا لطلب استشارة والتعرّف على رحلتك المقبلة بثقة واهتمام.",
  openGraph: {
    title: "المركز الوطني الإماراتي لزراعة الشعر",
    description: "نرافقك في رحلة استعادة مظهرك بثقة واهتمام.",
    type: "website",
    ...(siteUrl ? { images: ["/images/original-logo.jpg"] } : {}),
  },
  robots: { index: true, follow: true },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
