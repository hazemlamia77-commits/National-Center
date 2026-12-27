import Link from "next/link";
import Image from "next/image";
import { ArrowUpLeft, Check, MessageCircle, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/PublicSite";
import { whatsappUrl } from "@/lib/constants";
import { getBusinessContacts } from "@/lib/public-data";
export const metadata = {
  title: "زراعة الشعر",
  description:
    "تعرّف على زراعة الشعر وابدأ رحلتك بطلب استشارة من المركز الوطني الإماراتي لزراعة الشعر.",
};
export default async function ServicePage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const en = (await searchParams).lang === "en";
  const home = en ? "/?lang=en" : "/";
  const contacts = await getBusinessContacts();
  return (
    <div
      className="public-site detail-page"
      dir={en ? "ltr" : "rtl"}
      lang={en ? "en" : "ar"}
    >
      <header className="detail-header">
        <div className="container detail-nav">
          <Brand en={en} />
          <div>
            <Link href={home}>{en ? "Back to home" : "العودة للرئيسية"}</Link>
            <Link className="nav-book" href={`${home}#booking`}>
              {en ? "Request a consultation" : "احجز استشارة"}{" "}
              <ArrowUpLeft size={16} />
            </Link>
          </div>
        </div>
      </header>
      <main>
        <section className="detail-hero">
          <div className="container detail-hero-grid">
            <div>
              <span className="section-kicker">
                <i /> {en ? "OUR SPECIALTY" : "مجال تخصصنا"}
              </span>
              <h1>{en ? "Hair transplantation" : "زراعة الشعر"}</h1>
              <p>
                {en
                  ? "Your questions and goals are unique. Begin with a conversation and learn more about the options available at the center."
                  : "لأن لكل شخص قصة مختلفة، تبدأ رحلتك بفهم احتياجاتك والإجابة عن أسئلتك. تواصل معنا للتعرّف على التفاصيل المتاحة لدى المركز."}
              </p>
              <Link className="button button-primary" href={`${home}#booking`}>
                {en ? "Request a consultation" : "اطلب استشارتك"}{" "}
                <ArrowUpLeft size={18} />
              </Link>
            </div>
            <div className="detail-hero-image">
              <Image
                src="/images/hero-clinic.jpg"
                alt={
                  en
                    ? "Illustrative consultation image"
                    : "صورة تعبيرية لاستشارة"
                }
                fill
                sizes="(max-width:700px) 100vw, 50vw"
              />
              <span className="image-disclaimer">
                {en ? "Illustrative image" : "صورة تعبيرية"}
              </span>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container detail-content">
            <div>
              <span className="section-kicker">
                <i /> {en ? "A PERSONAL JOURNEY" : "رحلة شخصية"}
              </span>
              <h2>
                {en ? "A considered first step" : "البداية بفهم احتياجاتك"}
              </h2>
              <p>
                {en
                  ? "Hair transplantation is a hair restoration service. Suitability, available approaches and next steps depend on an individual assessment by the center’s professionals. Ask the center directly about the services and consultation options currently available."
                  : "زراعة الشعر إحدى خدمات استعادة الشعر، وتختلف ملاءمتها وخياراتها من شخص لآخر. يحدد المختص التفاصيل والخطوات المناسبة بعد تقييم الحالة. يُرجى الاستفسار مباشرةً من المركز عن الخدمات وخيارات الاستشارة المتاحة حاليًا."}
              </p>
              <div className="detail-callout">
                <ShieldCheck size={22} />
                <span>
                  {en
                    ? "Results vary between individuals. No outcome is guaranteed."
                    : "تختلف النتائج من شخص لآخر، ولا يمكن ضمان نتيجة محددة."}
                </span>
              </div>
            </div>
            <aside>
              <span className="section-kicker">
                <i /> {en ? "THE JOURNEY" : "كيف تبدأ الرحلة"}
              </span>
              {(en
                ? [
                    ["01", "Send your request"],
                    ["02", "Discuss availability"],
                    ["03", "Bring your questions"],
                  ]
                : [
                    ["01", "أرسل طلبك"],
                    ["02", "ناقش توفر الموعد"],
                    ["03", "اطرح أسئلتك"],
                  ]
              ).map(([n, t]) => (
                <div className="detail-step" key={n}>
                  <strong>{n}</strong>
                  <span>{t}</span>
                  <Check size={17} />
                </div>
              ))}
              <Link className="inline-link" href={`${home}#booking`}>
                {en ? "START HERE" : "ابدأ من هنا"} <ArrowUpLeft size={16} />
              </Link>
            </aside>
          </div>
        </section>
        <section className="detail-faq">
          <div className="container">
            <span className="section-kicker">
              <i /> {en ? "GOOD TO KNOW" : "معلومات تهمك"}
            </span>
            <h2>{en ? "Frequently asked questions" : "أسئلة شائعة"}</h2>
            <div className="detail-faq-grid">
              <div>
                <h3>
                  {en
                    ? "What should I ask during a consultation?"
                    : "ماذا يمكنني أن أسأل في الاستشارة؟"}
                </h3>
                <p>
                  {en
                    ? "Ask about your individual suitability, the options currently offered, preparation, follow-up and realistic expectations."
                    : "يمكنك السؤال عن ملاءمة الخدمة لحالتك، والخيارات المتاحة حاليًا، والاستعداد والمتابعة والتوقعات الواقعية."}
                </p>
              </div>
              <div>
                <h3>
                  {en
                    ? "Is my request an appointment confirmation?"
                    : "هل يعتبر إرسال الطلب تأكيدًا للموعد؟"}
                </h3>
                <p>
                  {en
                    ? "No. The center must contact you and confirm availability before an appointment is confirmed."
                    : "لا. يتواصل معك المركز للتحقق من التوفر وتأكيد الموعد بشكل منفصل."}
                </p>
              </div>
            </div>
            <a
              className="inline-link"
              href={whatsappUrl(
                en
                  ? "Hello, I would like to inquire about hair transplantation."
                  : "مرحباً، أود الاستفسار عن زراعة الشعر.",
                contacts.whatsapp,
              )}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={16} />
              {en ? "ASK US ON WHATSAPP" : "تواصل معنا عبر واتساب"}
            </a>
          </div>
        </section>
      </main>
      <footer className="detail-footer">
        <div className="container">
          <Brand en={en} />
          <Link href={home}>
            {en ? "Back to home" : "العودة للرئيسية"} <ArrowUpLeft size={15} />
          </Link>
        </div>
      </footer>
    </div>
  );
}
