"use client";
import Image from "next/image";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUpLeft,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Facebook,
  HeartHandshake,
  LockKeyhole,
  Menu,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { BookingForm } from "./BookingForm";
import { BUSINESS_PHONE, FACEBOOK_URL, whatsappUrl } from "@/lib/constants";

type Language = "ar" | "en";
type Gallery = { id: string; title: string; caption: string };
type Testimonial = { id: string; quote: string; attribution: string };
type PublicProps = {
  language: Language;
  content: Record<string, string>;
  gallery: Gallery[];
  testimonials: Testimonial[];
  contacts: { phone: string; whatsapp: string };
  demo: boolean;
};
function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
export function Brand({
  light = false,
  en = false,
}: {
  light?: boolean;
  en?: boolean;
}) {
  return (
    <a
      className={`brand ${light ? "brand-light" : ""}`}
      href={en ? "/?lang=en" : "/"}
      aria-label={
        en
          ? "National Emirati Hair Transplant Center — home"
          : "المركز الوطني الإماراتي لزراعة الشعر - الرئيسية"
      }
    >
      <span className="brand-mark">
        <Image src="/images/brand-symbol.png" width={51} height={52} alt="" />
      </span>
      <span className="brand-type">
        <strong>{en ? "National Emirati" : "المركز الوطني الإماراتي"}</strong>
        <small>{en ? "HAIR TRANSPLANT CENTER" : "لزراعة الشعر"}</small>
      </span>
    </a>
  );
}
export function Header({
  language,
  phone = BUSINESS_PHONE,
  demo = false,
}: {
  language: Language;
  phone?: string;
  demo?: boolean;
}) {
  const en = language === "en";
  const [open, setOpen] = useState(false);
  const links = en
    ? [
        ["Home", "#home"],
        ["About", "#about"],
        ["Services", "#services"],
        ["Our journey", "#journey"],
        ["Results", "#results"],
        ["FAQ", "#faq"],
      ]
    : [
        ["الرئيسية", "#home"],
        ["عن المركز", "#about"],
        ["خدماتنا", "#services"],
        ["رحلتك معنا", "#journey"],
        ["النتائج", "#results"],
        ["الأسئلة الشائعة", "#faq"],
      ];
  return (
    <>
      <div className="utility-bar">
        <div className="container utility-inner">
          <p>
            <span className="utility-dot" />
            {demo
              ? en
                ? "Demo preview — please do not enter real patient data"
                : "معاينة تجريبية — لا تُدخل بيانات حقيقية"
              : en
                ? "A little care can make a difference"
                : "لأن العناية تصنع الفرق"}
          </p>
          <div>
            <a href={`tel:${phone}`} dir="ltr">
              <Phone size={13} />{" "}
              {phone === BUSINESS_PHONE ? "+964 775 085 8027" : phone}
            </a>
            <span className="utility-divider" />
            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
            >
              <Facebook size={14} />
            </a>
          </div>
        </div>
      </div>
      <header className="site-header">
        <div className="container nav-inner">
          <Brand en={en} />
          <nav
            className={`site-nav ${open ? "nav-open" : ""}`}
            aria-label={en ? "Main navigation" : "التنقل الرئيسي"}
          >
            {links.map(([label, href], i) => (
              <a
                key={href}
                href={href}
                className={i === 0 ? "active" : ""}
                onClick={() => setOpen(false)}
              >
                {label}
              </a>
            ))}
            <a
              className="mobile-nav-cta"
              href="#booking"
              onClick={() => setOpen(false)}
            >
              {en ? "Book a consultation" : "احجز استشارتك"}
            </a>
          </nav>
          <div className="nav-actions">
            <a className="language-switch" href={en ? "/" : "/?lang=en"}>
              {en ? "العربية" : "EN"} <span>⌄</span>
            </a>
            <a className="nav-book" href="#booking">
              {en ? "Book a consultation" : "احجز استشارتك"}{" "}
              <ArrowUpLeft size={16} />
            </a>
            <button
              className="menu-toggle"
              onClick={() => setOpen(!open)}
              aria-label={en ? "Open menu" : "فتح القائمة"}
              aria-expanded={open}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
function Comparison({ item, language }: { item: Gallery; language: Language }) {
  const [position, setPosition] = useState(50);
  const en = language === "en";
  return (
    <div className="comparison-card">
      <div className="comparison-image" dir="ltr">
        <img
          src={`/api/gallery/${item.id}/before`}
          alt={
            en
              ? "Before image shared with consent"
              : "صورة قبل منشورة بموافقة صاحبها"
          }
        />
        <div
          className="comparison-after"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <img
            src={`/api/gallery/${item.id}/after`}
            alt={
              en
                ? "After image shared with consent"
                : "صورة بعد منشورة بموافقة صاحبها"
            }
          />
        </div>
        <span className="compare-tag before-tag">{en ? "BEFORE" : "قبل"}</span>
        <span className="compare-tag after-tag">{en ? "AFTER" : "بعد"}</span>
        <div className="comparison-line" style={{ left: `${position}%` }}>
          <span>↔</span>
        </div>
        <input
          aria-label={
            en ? "Compare before and after" : "المقارنة بين صورتي قبل وبعد"
          }
          type="range"
          min="0"
          max="100"
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
        />
      </div>
      <div className="comparison-caption">
        <strong>{item.title}</strong>
        <p>{item.caption}</p>
      </div>
    </div>
  );
}
const arFaq = [
  [
    "كيف أطلب استشارة؟",
    "املأ نموذج طلب الاستشارة أو تواصل معنا عبر الهاتف أو واتساب، وسيتم التواصل معك بشأن طلبك.",
  ],
  [
    "هل يعني إرسال الطلب تأكيد الموعد؟",
    "لا. التاريخ والوقت المفضلان هما طلب مبدئي فقط، ويؤكد المركز الموعد بعد مراجعة التوفر والتواصل معك.",
  ],
  [
    "هل تتشابه النتائج بين جميع الأشخاص؟",
    "تختلف التجارب والنتائج من شخص لآخر. يمكنك مناقشة توقعاتك وأسئلتك مع المختص أثناء الاستشارة.",
  ],
  [
    "هل تتوفر استشارة عن بُعد؟",
    "يمكنك الاستفسار عن إتاحة الاستشارة عن بُعد عند التواصل مع المركز؛ يخضع ذلك لتأكيد المركز.",
  ],
];
const enFaq = [
  [
    "How can I request a consultation?",
    "Complete the consultation request form or reach us by phone or WhatsApp. The center will get in touch about your request.",
  ],
  [
    "Is my appointment confirmed when I submit?",
    "No. Your preferred date and time are a request only. The center will contact you and confirm availability.",
  ],
  [
    "Are results the same for everyone?",
    "Experiences and results vary from person to person. Discuss your expectations and questions with the professional during your consultation.",
  ],
  [
    "Are online consultations available?",
    "Please ask the center about availability when you get in touch.",
  ],
];
export function PublicSite({
  language,
  content,
  gallery,
  testimonials,
  contacts,
  demo,
}: PublicProps) {
  const en = language === "en";
  const [faq, setFaq] = useState<number | null>(0);
  const wa = whatsappUrl(
    en
      ? "Hello, I would like to inquire about a hair transplant consultation."
      : "مرحباً، أود الاستفسار عن استشارة زراعة الشعر.",
    contacts.whatsapp,
  );
  const phoneDisplay =
    contacts.phone === BUSINESS_PHONE ? "+964 775 085 8027" : contacts.phone;
  const whatsappDisplay =
    contacts.whatsapp === "9647848023857"
      ? "+964 784 802 3857"
      : `+${contacts.whatsapp}`;
  const structured = {
    "@context": "https://schema.org",
    "@type": "MedicalBusiness",
    name: en
      ? "National Emirati Hair Transplant Center"
      : "المركز الوطني الإماراتي لزراعة الشعر",
    telephone: contacts.phone,
    sameAs: [FACEBOOK_URL],
  };
  return (
    <div
      className="public-site"
      dir={en ? "ltr" : "rtl"}
      lang={language}
      id="home"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structured).replace(/</g, "\\u003c"),
        }}
      />
      <Header language={language} phone={contacts.phone} demo={demo} />
      <main>
        <section className="hero">
          <div className="hero-grid-pattern" aria-hidden="true" />
          <div className="container hero-inner">
            <motion.div
              className="hero-copy"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
            >
              <div className="hero-eyebrow">
                <span className="small-star">✦</span>
                {en
                  ? "A MORE CONFIDENT YOU STARTS HERE"
                  : "عناية متخصصة تبدأ بالاهتمام"}
              </div>
              <h1>
                {content[en ? "hero_title_en" : "hero_title_ar"] ||
                  (en ? (
                    <>
                      A new look.
                      <br />
                      <em>A more confident you.</em>
                    </>
                  ) : (
                    <>
                      استعد ثقتك
                      <br />
                      <em>بإطلالة جديدة.</em>
                    </>
                  ))}
              </h1>
              <p className="hero-description">
                {content[en ? "hero_description_en" : "hero_description_ar"] ||
                  (en
                    ? "National Emirati Hair Transplant Center — by your side on the journey to looking and feeling more like yourself."
                    : "المركز الوطني الإماراتي لزراعة الشعر — نرافقك في رحلة استعادة مظهرك بثقة واهتمام.")}
              </p>
              <div className="hero-actions">
                <a className="button button-primary" href="#booking">
                  {en ? "Book your consultation" : "احجز استشارتك الآن"}{" "}
                  <ArrowUpLeft size={19} />
                </a>
                <a className="hero-text-link" href="#services">
                  {en ? "Explore our services" : "اكتشف خدماتنا"}{" "}
                  <span>
                    <ArrowDown size={17} />
                  </span>
                </a>
              </div>
              <div className="hero-bottom">
                <div className="hero-icon-stack">
                  <span>
                    <ShieldCheck size={18} />
                  </span>
                  <span>
                    <HeartHandshake size={19} />
                  </span>
                </div>
                <p>
                  <strong>{en ? "Thoughtful care," : "عناية تبدأ بك،"}</strong>{" "}
                  {en ? "every step of the way." : "في كل خطوة من رحلتك."}
                </p>
              </div>
            </motion.div>
            <motion.div
              className="hero-visual-wrap"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, delay: 0.15 }}
            >
              <div className="hero-image">
                <Image
                  src="/images/hero-clinic.jpg"
                  alt={
                    en
                      ? "Illustrative image of a hair consultation"
                      : "صورة تعبيرية لاستشارة حول الشعر"
                  }
                  fill
                  priority
                  sizes="(max-width: 800px) 100vw, 50vw"
                />
                <span className="image-disclaimer">
                  {en ? "Illustrative image" : "صورة تعبيرية"}
                </span>
              </div>
              <div className="hero-float-card">
                <div className="float-icon">
                  <Sparkles size={21} />
                </div>
                <div>
                  <strong>
                    {en ? "Your journey, your pace" : "رحلتك تبدأ بك"}
                  </strong>
                  <span>
                    {en ? "A thoughtful first step" : "خطوة أولى نحو الاهتمام"}
                  </span>
                </div>
                <ArrowUpLeft size={17} />
              </div>
              <div className="hero-image-index" aria-hidden="true">
                <span>01</span>
                <i /> 03
              </div>
            </motion.div>
          </div>
          <div className="container hero-scroll">
            <a href="#services">
              <span>
                <ArrowDown size={14} />
              </span>
              {en ? "SCROLL TO DISCOVER" : "اكتشف المزيد"}
            </a>
            <span>CONFIDENCE BEGINS WITH CARE.</span>
          </div>
        </section>
        <div className="care-strip">
          <div className="container care-strip-inner">
            <div>
              <ShieldCheck size={23} />
              <span>
                <strong>{en ? "Your privacy matters" : "خصوصيتك تهمنا"}</strong>
                <small>
                  {en ? "Thoughtful, respectful care" : "مساحة آمنة لأسئلتك"}
                </small>
              </span>
            </div>
            <div>
              <HeartHandshake size={23} />
              <span>
                <strong>
                  {en ? "Care that listens" : "اهتمام يبدأ بالاستماع"}
                </strong>
                <small>
                  {en
                    ? "A conversation centered on you"
                    : "لأن لكل رحلة حكاية مختلفة"}
                </small>
              </span>
            </div>
            <div>
              <ClipboardList size={23} />
              <span>
                <strong>{en ? "A clear first step" : "خطوة أولى واضحة"}</strong>
                <small>
                  {en
                    ? "Start with a consultation request"
                    : "ابدأ بطلب استشارتك"}
                </small>
              </span>
            </div>
            <a href="#booking">
              {en ? "GET STARTED" : "ابدأ رحلتك"} <ArrowUpLeft size={16} />
            </a>
          </div>
        </div>
        <section className="section services-section" id="services">
          <div className="container">
            <Reveal className="section-intro">
              <div>
                <span className="section-kicker">
                  <i /> 01 / {en ? "OUR FOCUS" : "مجال اهتمامنا"}
                </span>
                <h2>
                  {en ? (
                    <>
                      Care for your hair.
                      <br />
                      <em>Confidence for you.</em>
                    </>
                  ) : (
                    <>
                      عناية بشعرك،
                      <br />
                      <em>واهتمام بتفاصيلك.</em>
                    </>
                  )}
                </h2>
              </div>
              <div className="section-intro-side">
                <p>
                  {en
                    ? "Every journey is personal. We’re here to help you take the first step with clarity and confidence."
                    : "لكل شخص رحلة مختلفة. نؤمن أن البداية الأفضل هي أن تجد مساحة للاستماع إلى أسئلتك وفهم تطلعاتك."}
                </p>
                <a
                  className="inline-link"
                  href={
                    en
                      ? "/services/hair-transplant?lang=en"
                      : "/services/hair-transplant"
                  }
                >
                  {en ? "DISCOVER THE SERVICE" : "تعرّف على الخدمة"}{" "}
                  <ArrowUpLeft size={17} />
                </a>
              </div>
            </Reveal>
            <div className="service-grid">
              <Reveal className="service-card service-card-main">
                <div className="service-card-top">
                  <span className="service-icon">
                    <Sparkles size={23} />
                  </span>
                  <span className="card-num">01 / 03</span>
                </div>
                <div>
                  <span className="card-overline">
                    {en ? "OUR SPECIALTY" : "مجال تخصصنا"}
                  </span>
                  <h3>{en ? "Hair transplantation" : "زراعة الشعر"}</h3>
                  <p>
                    {content[
                      en ? "service_description_en" : "service_description_ar"
                    ] ||
                      (en
                        ? "Explore hair transplantation and begin with a conversation about what matters to you."
                        : "تعرّف على زراعة الشعر، وابدأ بخطوة أولى نحو فهم الخيارات التي تناسب تساؤلاتك.")}
                  </p>
                  <a
                    href={
                      en
                        ? "/services/hair-transplant?lang=en"
                        : "/services/hair-transplant"
                    }
                    className="round-arrow"
                    aria-label={
                      en
                        ? "Read about hair transplantation"
                        : "المزيد عن زراعة الشعر"
                    }
                  >
                    <ArrowUpLeft size={20} />
                  </a>
                </div>
                <div className="service-circles" aria-hidden="true" />
              </Reveal>
              <Reveal className="service-card service-card-light">
                <div className="service-card-top">
                  <span className="service-icon">
                    <MessageCircle size={23} />
                  </span>
                  <span className="card-num">02 / 03</span>
                </div>
                <div>
                  <span className="card-overline">
                    {en ? "A CONVERSATION FIRST" : "البداية بالحوار"}
                  </span>
                  <h3>{en ? "Your consultation" : "استشارتك أولاً"}</h3>
                  <p>
                    {en
                      ? "Bring your questions. Request a consultation and let the conversation begin."
                      : "كل سؤال يستحق الاهتمام. تواصل معنا واستفسر عن كل ما تود معرفته."}
                  </p>
                  <a
                    href="#booking"
                    className="round-arrow"
                    aria-label={en ? "Request a consultation" : "اطلب استشارة"}
                  >
                    <ArrowUpLeft size={20} />
                  </a>
                </div>
              </Reveal>
              <Reveal className="service-card service-card-image">
                <Image
                  src="/images/clinic-interior.jpg"
                  alt={
                    en
                      ? "Illustrative image of a calm consultation space"
                      : "صورة تعبيرية لمساحة استشارة هادئة"
                  }
                  fill
                  sizes="(max-width: 800px) 100vw, 33vw"
                />
                <div className="service-card-image-content">
                  <span className="card-num">03 / 03</span>
                  <div>
                    <span className="card-overline">
                      {en ? "HERE FOR YOUR JOURNEY" : "معك في رحلتك"}
                    </span>
                    <h3>{en ? "A thoughtful experience" : "تجربة باهتمام"}</h3>
                    <p>
                      {en
                        ? "A clearer next step begins with a simple conversation."
                        : "رحلة تبدأ بالثقة، وخطوة تليها خطوة."}
                    </p>
                    <a
                      href="#journey"
                      className="round-arrow"
                      aria-label={en ? "Discover the journey" : "اكتشف الرحلة"}
                    >
                      <ArrowUpLeft size={20} />
                    </a>
                  </div>
                </div>
                <span className="image-disclaimer image-disclaimer-small">
                  {en ? "Illustrative image" : "صورة تعبيرية"}
                </span>
              </Reveal>
            </div>
          </div>
        </section>
        <section className="about-section" id="about">
          <div className="container about-grid">
            <Reveal className="about-image-wrap">
              <div className="about-image">
                <Image
                  src="/images/clinic-interior.jpg"
                  alt={
                    en
                      ? "Illustrative image of an elegant medical interior"
                      : "صورة تعبيرية لمساحة طبية هادئة"
                  }
                  fill
                  sizes="(max-width: 800px) 100vw, 45vw"
                />
                <span className="image-disclaimer">
                  {en ? "Illustrative image" : "صورة تعبيرية"}
                </span>
              </div>
              <div className="about-image-stamp">
                <span>✳</span>
                <strong>
                  {en ? "Care in every detail" : "الاهتمام يصنع الفرق"}
                </strong>
              </div>
            </Reveal>
            <Reveal className="about-copy">
              <span className="section-kicker light">
                <i /> 02 / {en ? "ABOUT THE CENTER" : "عن المركز"}
              </span>
              <h2>
                {content[en ? "about_title_en" : "about_title_ar"] ||
                  (en ? (
                    <>
                      A little care.
                      <br />
                      <em>A meaningful difference.</em>
                    </>
                  ) : (
                    <>
                      اهتمام بالتفاصيل،
                      <br />
                      <em>وثقة في كل خطوة.</em>
                    </>
                  ))}
              </h2>
              <p>
                {content[
                  en ? "about_description_en" : "about_description_ar"
                ] ||
                  (en
                    ? "At the National Emirati Hair Transplant Center, your questions and aspirations are the beginning of the conversation. We invite you to connect with us and explore the next step at your own pace."
                    : "في المركز الوطني الإماراتي لزراعة الشعر، تبدأ الرحلة بالاستماع إليك. نرحب بأسئلتك وتطلعاتك، وندعوك للتواصل معنا لتتعرف على الخطوة المناسبة لك بكل وضوح.")}
              </p>
              <div className="about-divider" />
              <div className="about-point">
                <span>
                  <Check size={17} />
                </span>
                <p>
                  {en
                    ? "A conversation that begins with you"
                    : "مساحة للحوار تبدأ باحتياجاتك"}
                </p>
              </div>
              <div className="about-point">
                <span>
                  <Check size={17} />
                </span>
                <p>
                  {en
                    ? "A considered approach to your questions"
                    : "اهتمام بأسئلتك في كل مرحلة"}
                </p>
              </div>
              <a href="#booking" className="button button-light">
                {en ? "Let’s talk" : "لنتحدث معًا"} <ArrowUpLeft size={18} />
              </a>
            </Reveal>
          </div>
        </section>
        <section className="team-note" id="team">
          <div className="container team-note-inner">
            <div className="team-note-icon">
              <HeartHandshake size={24} />
            </div>
            <div>
              <span className="section-kicker">
                <i /> {en ? "THE MEDICAL TEAM" : "الفريق الطبي"}
              </span>
              <h3>
                {en
                  ? "People at the heart of care."
                  : "الاهتمام يبدأ بالإنسان."}
              </h3>
              <p>
                {content[en ? "team_description_en" : "team_description_ar"] ||
                  (en
                    ? "Team identities and qualifications will be added after they have been verified and approved by the center."
                    : "ستُضاف أسماء الفريق الطبي ومؤهلاته بعد التحقق منها واعتمادها من المركز.")}
              </p>
            </div>
            <a className="inline-link" href="#booking">
              {en ? "ASK THE CENTER" : "استفسر من المركز"}{" "}
              <ArrowUpLeft size={16} />
            </a>
          </div>
        </section>
        <section className="section results-section" id="results">
          <div className="container">
            <Reveal className="section-intro">
              <div>
                <span className="section-kicker">
                  <i /> 03 / {en ? "REAL STORIES" : "قصص حقيقية"}
                </span>
                <h2>
                  {en ? (
                    <>
                      Every journey
                      <br />
                      <em>has its own story.</em>
                    </>
                  ) : (
                    <>
                      لكل رحلة حكاية،
                      <br />
                      <em>ولكل حكاية أثر.</em>
                    </>
                  )}
                </h2>
              </div>
              <div className="section-intro-side">
                <p>
                  {en
                    ? "Real experiences, shared responsibly. Patient images are published only with documented consent."
                    : "نؤمن بأن القصص الحقيقية تستحق أن تُروى بمسؤولية. لا ننشر صور المراجعين إلا بعد الحصول على موافقة موثّقة."}
                </p>
                <span className="privacy-pill">
                  <LockKeyhole size={14} />
                  {en ? "PRIVACY COMES FIRST" : "خصوصيتك أولويتنا"}
                </span>
              </div>
            </Reveal>
            {gallery.length ? (
              <div className="gallery-grid">
                {gallery.map((item) => (
                  <Comparison key={item.id} item={item} language={language} />
                ))}
              </div>
            ) : (
              <Reveal className="gallery-empty">
                <div className="gallery-empty-art">
                  <div className="gallery-orbit orbit-one" />
                  <div className="gallery-orbit orbit-two" />
                  <div className="gallery-symbol">
                    <Image
                      src="/images/brand-symbol.png"
                      alt=""
                      width={90}
                      height={90}
                    />
                  </div>
                  <span className="gallery-art-label">
                    {en
                      ? "REAL STORIES. REAL PEOPLE."
                      : "قصص حقيقية، لأشخاص حقيقيين."}
                  </span>
                </div>
                <div className="gallery-empty-copy">
                  <span className="gallery-badge">
                    <span />
                    {en ? "COMING SOON" : "قريبًا"}
                  </span>
                  <h3>
                    {en ? (
                      <>
                        Real stories,
                        <br />
                        shared with care.
                      </>
                    ) : (
                      <>
                        نتائج حقيقية،
                        <br />
                        بموافقة أصحابها.
                      </>
                    )}
                  </h3>
                  <p>
                    {en
                      ? "We will share documented journeys here after obtaining the necessary permission. Individual experiences and results vary."
                      : "نعمل على مشاركة قصص موثّقة هنا بعد الحصول على الموافقات اللازمة. تختلف التجارب والنتائج من شخص لآخر."}
                  </p>
                  <a href="#booking" className="inline-link">
                    {en ? "START YOUR JOURNEY" : "ابدأ رحلتك"}{" "}
                    <ArrowUpLeft size={16} />
                  </a>
                </div>
              </Reveal>
            )}
            <p className="results-note">
              <ShieldCheck size={15} />
              {en
                ? "Images are only published with documented consent. Individual results vary."
                : "تُنشر الصور بموافقة موثّقة فقط، وتختلف النتائج من شخص لآخر."}
            </p>
            {testimonials.length > 0 ? (
              <div className="testimonials">
                <span className="section-kicker">
                  <i /> {en ? "PATIENT WORDS" : "من كلمات المراجعين"}
                </span>
                <div className="testimonial-grid">
                  {testimonials.map((t) => (
                    <blockquote key={t.id}>
                      <span>“</span>
                      <p>{t.quote}</p>
                      <cite>— {t.attribution}</cite>
                    </blockquote>
                  ))}
                </div>
              </div>
            ) : (
              <div className="testimonial-placeholder">
                <span>“</span>
                <div>
                  <strong>
                    {en
                      ? "Words from real experiences"
                      : "كلمات من تجارب حقيقية"}
                  </strong>
                  <p>
                    {en
                      ? "Testimonials will be shared only after they are verified and approved for publication."
                      : "ستُشارك آراء المراجعين الحقيقية بعد التحقق منها والحصول على موافقة أصحابها."}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
        <section className="journey-section" id="journey">
          <div className="container">
            <Reveal className="journey-heading">
              <span className="section-kicker">
                <i /> 04 / {en ? "YOUR JOURNEY" : "رحلتك معنا"}
              </span>
              <h2>
                {en ? (
                  <>
                    A thoughtful journey,
                    <br />
                    <em>one step at a time.</em>
                  </>
                ) : (
                  <>
                    خطوات بسيطة،
                    <br />
                    <em>لبداية مطمئنة.</em>
                  </>
                )}
              </h2>
              <p>
                {en
                  ? "From your first question to the next step, we’re here to listen."
                  : "من سؤالك الأول إلى خطوتك التالية، نبدأ دائمًا بالاستماع."}
              </p>
            </Reveal>
            <div className="steps-grid">
              {(en
                ? [
                    [
                      "01",
                      "Reach out",
                      "Tell us what you are looking for through the request form or by phone.",
                    ],
                    [
                      "02",
                      "Let’s connect",
                      "The center will contact you to discuss your request and availability.",
                    ],
                    [
                      "03",
                      "Take the next step",
                      "Once a time is confirmed, bring your questions to the conversation.",
                    ],
                  ]
                : [
                    [
                      "01",
                      "تواصل معنا",
                      "أخبرنا بما تبحث عنه من خلال نموذج الاستشارة أو عبر الهاتف.",
                    ],
                    [
                      "02",
                      "لنتحدث معًا",
                      "يتواصل معك المركز لمناقشة طلبك والتحقق من المواعيد المتاحة.",
                    ],
                    [
                      "03",
                      "خطوتك التالية",
                      "بعد تأكيد الموعد، اطرح أسئلتك وتعرّف على التفاصيل بوضوح.",
                    ],
                  ]
              ).map(([num, title, desc]) => (
                <Reveal className="step" key={num}>
                  <span className="step-number">{num}</span>
                  <div className="step-line">
                    <i />
                  </div>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
        <section className="section faq-section" id="faq">
          <div className="container faq-grid">
            <Reveal className="faq-intro">
              <span className="section-kicker">
                <i /> 05 / {en ? "GOOD TO KNOW" : "ما يهمك معرفته"}
              </span>
              <h2>
                {en ? (
                  <>
                    Questions?
                    <br />
                    <em>We’re here.</em>
                  </>
                ) : (
                  <>
                    لديك أسئلة؟
                    <br />
                    <em>نحن هنا لأجلك.</em>
                  </>
                )}
              </h2>
              <p>
                {en
                  ? "A little more clarity for the first step of your journey."
                  : "إجابات بسيطة تساعدك على بدء رحلتك بثقة ووضوح."}
              </p>
              <a
                href={wa}
                target="_blank"
                rel="noreferrer"
                className="inline-link"
              >
                {en ? "ASK US ON WHATSAPP" : "تحدث معنا عبر واتساب"}{" "}
                <ArrowUpLeft size={16} />
              </a>
            </Reveal>
            <Reveal className="faq-list">
              {(en ? enFaq : arFaq).map(([q, a], i) => (
                <div
                  className={`faq-item ${faq === i ? "is-open" : ""}`}
                  key={q}
                >
                  <button
                    onClick={() => setFaq(faq === i ? null : i)}
                    aria-expanded={faq === i}
                  >
                    <span>
                      {content[`faq_question_${i + 1}_${language}`] || q}
                    </span>
                    <span className="faq-toggle">{faq === i ? "−" : "+"}</span>
                  </button>
                  {faq === i && (
                    <p>{content[`faq_answer_${i + 1}_${language}`] || a}</p>
                  )}
                </div>
              ))}
            </Reveal>
          </div>
        </section>
        <section className="booking-section" id="booking">
          <div className="container booking-grid">
            <Reveal className="booking-copy">
              <span className="section-kicker light">
                <i /> 06 / {en ? "YOUR FIRST STEP" : "خطوتك الأولى"}
              </span>
              <h2>
                {en ? (
                  <>
                    Let’s begin
                    <br />
                    <em>your story.</em>
                  </>
                ) : (
                  <>
                    خطوة واحدة،
                    <br />
                    <em>نحو ثقة جديدة.</em>
                  </>
                )}
              </h2>
              <p>
                {en
                  ? "Whether you have a question or are ready to take the next step, we’re here to listen."
                  : "سواء كان لديك سؤال أو كنت مستعدًا للخطوة التالية، يسعدنا أن نبدأ معك الحديث."}
              </p>
              <div className="booking-contact">
                <span>
                  <Phone size={19} />
                </span>
                <div>
                  <small>{en ? "CALL US" : "تواصل معنا"}</small>
                  <a href={`tel:${contacts.phone}`} dir="ltr">
                    {phoneDisplay}
                  </a>
                </div>
              </div>
              <div className="booking-contact">
                <span>
                  <MessageCircle size={19} />
                </span>
                <div>
                  <small>{en ? "WHATSAPP" : "واتساب"}</small>
                  <a href={wa} target="_blank" rel="noreferrer" dir="ltr">
                    {whatsappDisplay}
                  </a>
                </div>
              </div>
              <div className="booking-copy-note">
                <ShieldCheck size={18} />
                <span>
                  {en
                    ? "Your details are used to respond to your request."
                    : "بياناتك تُستخدم للرد على طلبك والتواصل معك."}
                </span>
              </div>
              <div className="booking-decor" aria-hidden="true" />
            </Reveal>
            <Reveal className="booking-form-wrap">
              <BookingForm language={language} />
            </Reveal>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-main">
            <div className="footer-about">
              <Image
                className="footer-original-logo"
                src="/images/full-logo.png"
                width={110}
                height={118}
                alt={
                  en
                    ? "Original National Emirati Hair Transplant Center logo"
                    : "الشعار الأصلي للمركز الوطني الإماراتي لزراعة الشعر"
                }
              />
              <p>
                {en
                  ? "Care, confidence, and a conversation that begins with you."
                  : "لأن الثقة تبدأ بالاهتمام، نحن هنا لنستمع إلى حكايتك."}
              </p>
              <a
                className="footer-social"
                href={FACEBOOK_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
              >
                <Facebook size={18} />
              </a>
            </div>
            <div className="footer-links">
              <h4>{en ? "EXPLORE" : "اكتشف"}</h4>
              <a href="#about">{en ? "About" : "عن المركز"}</a>
              <a href="#services">{en ? "Services" : "خدماتنا"}</a>
              <a href="#results">{en ? "Results" : "النتائج"}</a>
              <a href="#faq">{en ? "FAQ" : "الأسئلة الشائعة"}</a>
            </div>
            <div className="footer-links">
              <h4>{en ? "GET IN TOUCH" : "تواصل معنا"}</h4>
              <a href={`tel:${contacts.phone}`} dir="ltr">
                {phoneDisplay}
              </a>
              <a href={wa} target="_blank" rel="noreferrer" dir="ltr">
                {whatsappDisplay}
              </a>
              <a href="#booking">
                {en ? "Request a consultation" : "اطلب استشارة"}
              </a>
            </div>
            <div className="footer-tagline">
              <span>
                CONFIDENCE
                <br />
                BEGINS WITH
                <br />
                <strong>CARE.</strong>
              </span>
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()}{" "}
              {en
                ? "National Emirati Hair Transplant Center"
                : "المركز الوطني الإماراتي لزراعة الشعر"}
            </span>
            <div>
              <a href={en ? "/privacy?lang=en" : "/privacy"}>
                {en ? "Privacy notice" : "إشعار الخصوصية"}
              </a>
              <a href="/admin">{en ? "Staff portal" : "بوابة الموظفين"}</a>
            </div>
            <span>MADE WITH CARE ✳</span>
          </div>
        </div>
      </footer>
      <a
        className="floating-whatsapp"
        href={wa}
        target="_blank"
        rel="noreferrer"
        aria-label={en ? "Contact us on WhatsApp" : "تواصل معنا عبر واتساب"}
      >
        <MessageCircle size={23} />
        <span>{en ? "Let’s talk" : "تحدث معنا"}</span>
      </a>
    </div>
  );
}
