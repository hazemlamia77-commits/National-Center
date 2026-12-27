import Link from "next/link";
import { Brand } from "@/components/PublicSite";
export const metadata = {
  title: "إشعار الخصوصية",
  robots: { index: false, follow: true },
};
export default async function PrivacyPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const en = (await searchParams).lang === "en";
  const home = en ? "/?lang=en" : "/";
  return (
    <div
      className="public-site detail-page"
      dir={en ? "ltr" : "rtl"}
      lang={en ? "en" : "ar"}
    >
      <header className="detail-header">
        <div className="container detail-nav">
          <Brand en={en} />
          <Link href={home}>{en ? "Back to home" : "العودة للرئيسية"}</Link>
        </div>
      </header>
      <main className="container privacy-content">
        <span className="section-kicker">
          <i /> {en ? "YOUR PRIVACY" : "خصوصيتك"}
        </span>
        <h1>{en ? "Privacy notice" : "إشعار الخصوصية"}</h1>
        <div className="privacy-warning">
          {en
            ? "This notice must be reviewed and approved by the center for its operating jurisdiction before the service is used for real patient information."
            : "يجب مراجعة هذا الإشعار واعتماده من المركز وفقًا لاختصاصه القضائي قبل استخدام الخدمة لبيانات المراجعين الفعلية."}
        </div>
        {(en
          ? [
              [
                "What we collect",
                "When you submit an inquiry, we collect your name, phone number, city, country, preferred contact method, requested date and time, inquiry type, optional message and your consent to contact. Please do not include sensitive medical details or photographs in the public form.",
              ],
              [
                "How the information is used",
                "The center uses your details to respond to your inquiry and manage requested appointments and follow-ups. An inquiry is not a confirmed appointment.",
              ],
              [
                "Access and communications",
                "Authorized staff can access administrative information according to their roles. Clinical records are restricted to medical staff. WhatsApp links open a separate service; conversations are not automatically synchronized with this website.",
              ],
              [
                "Your choices",
                "Contact the center using the published phone numbers to ask about your information or request correction or deletion, subject to applicable legal and medical retention requirements. The center must establish and publish its controller details and retention periods.",
              ],
            ]
          : [
              [
                "ما البيانات التي نجمعها؟",
                "عند إرسال طلب استشارة، نجمع الاسم ورقم الهاتف والمدينة والدولة وطريقة التواصل والتاريخ والوقت المفضلين ونوع الاستفسار والرسالة الاختيارية وموافقتك على التواصل. يرجى عدم إدراج تفاصيل طبية حساسة أو صور في النموذج العام.",
              ],
              [
                "كيف تُستخدم البيانات؟",
                "يستخدم المركز بياناتك للرد على استفسارك وإدارة طلبات المواعيد والمتابعة. لا يعني إرسال الطلب تأكيد الموعد.",
              ],
              [
                "الوصول والتواصل",
                "يمكن للموظفين المخولين الوصول إلى البيانات الإدارية بحسب صلاحياتهم، وتقتصر السجلات الطبية على الكادر الطبي. تفتح روابط واتساب خدمة منفصلة؛ ولا تتم مزامنة المحادثات تلقائيًا مع الموقع.",
              ],
              [
                "خياراتك",
                "يمكنك التواصل مع المركز عبر الأرقام المنشورة للاستفسار عن بياناتك أو طلب تصحيحها أو حذفها، مع مراعاة متطلبات الاحتفاظ القانونية والطبية المعمول بها. يجب على المركز تحديد جهة التحكم وفترات الاحتفاظ ونشرها.",
              ],
            ]
        ).map(([title, body]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </section>
        ))}
        <Link className="inline-link" href={home}>
          {en ? "BACK TO HOME" : "العودة للرئيسية"} ←
        </Link>
      </main>
    </div>
  );
}
