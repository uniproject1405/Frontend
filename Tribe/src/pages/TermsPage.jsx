import { Link, useNavigate } from "react-router";

import "../styles/terms.css";
import logo from "../assets/logo/tribe-logo.svg";

/*
  متن قوانین و حریم خصوصی.
  برای ویرایش، فقط عنوان و متن هر بخش را در همین فایل عوض کنید.
  ⚠ قبل از انتشار، YOUR_SUPPORT_EMAIL را با ایمیل واقعی پشتیبانی عوض کنید.
*/
const sections = [
  {
    title: "شرایط استفاده از Tribe",
    content: (
      <>
        <p>با ایجاد حساب کاربری در Tribe تأیید می‌کنید که:</p>
        <ul>
          <li>اطلاعات ثبت‌نام شما صحیح و متعلق به خودتان است.</li>
          <li>مسئولیت حفظ امنیت حساب و رمز عبور خود را بر عهده دارید.</li>
          <li>از Tribe برای فعالیت‌های قانونی استفاده می‌کنید.</li>
          <li>بدون اجازه از حساب کاربری دیگران استفاده نمی‌کنید.</li>
        </ul>
      </>
    ),
  },
  {
    title: "رفتار کاربران و محتوای منتشرشده",
    content: (
      <>
        <p>همه کاربران باید به حقوق، حریم خصوصی و عقاید یکدیگر احترام بگذارند.</p>
        <ul>
          <li>توهین، تهدید، آزار یا ایجاد مزاحمت برای دیگران مجاز نیست.</li>
          <li>انتشار اطلاعات شخصی افراد بدون رضایت آن‌ها مجاز نیست.</li>
          <li>محتوای غیرقانونی یا ناقض حقوق دیگران نباید منتشر شود.</li>
          <li>استفاده از پلتفرم برای کلاهبرداری یا فعالیت مخرب ممنوع است.</li>
        </ul>
        <p>
          Tribe می‌تواند در صورت مشاهده تخلف، محتوا را بررسی و در چارچوب
          قوانین خود حساب متخلف را محدود یا تعلیق کند.
        </p>
      </>
    ),
  },
  {
    title: "اطلاعاتی که جمع‌آوری می‌کنیم",
    content: (
      <>
        <p>برای ارائه خدمات ممکن است اطلاعات زیر پردازش شوند:</p>
        <ul>
          <li>نام، نام کاربری و نشانی ایمیل.</li>
          <li>اطلاعات پروفایل و محتوایی که منتشر می‌کنید.</li>
          <li>اطلاعات فنی مانند نوع دستگاه و مرورگر.</li>
          <li>اطلاعات مربوط به استفاده از امکانات پلتفرم.</li>
        </ul>
      </>
    ),
  },
  {
    title: "نحوه استفاده از اطلاعات",
    content: (
      <>
        <p>اطلاعات کاربران برای اهداف زیر استفاده می‌شوند:</p>
        <ul>
          <li>ایجاد و مدیریت حساب کاربری.</li>
          <li>ارائه و بهبود امکانات Tribe.</li>
          <li>حفظ امنیت حساب‌ها و جلوگیری از سوءاستفاده.</li>
          <li>پاسخ‌گویی به درخواست‌ها و مشکلات کاربران.</li>
          <li>ارسال اطلاعیه‌های ضروری مرتبط با خدمات.</li>
        </ul>
      </>
    ),
  },
  {
    title: "حفاظت از حریم خصوصی",
    content: (
      <p>
        حفاظت از اطلاعات کاربران برای Tribe اهمیت دارد. ما باید اقدامات
        فنی و سازمانی متناسبی برای محافظت از اطلاعات در برابر دسترسی
        غیرمجاز، افشا، تغییر یا از بین رفتن آن‌ها در نظر بگیریم.
        با این حال، هیچ روش انتقال یا ذخیره‌سازی اطلاعات در اینترنت
        امنیت مطلق را تضمین نمی‌کند.
      </p>
    ),
  },
  {
    title: "اشتراک‌گذاری اطلاعات",
    content: (
      <p>
        اطلاعات کاربران تنها در موارد ضروری و با رعایت قوانین قابل اجرا
        ممکن است در اختیار ارائه‌دهندگان خدمات فنی یا مراجع قانونی
        ذی‌صلاح قرار گیرد. اطلاعات شخصی کاربران نباید بدون مبنای قانونی
        مناسب برای اهداف نامرتبط در اختیار دیگران قرار گیرد.
      </p>
    ),
  },
  {
    title: "محتوای کاربران و مالکیت فکری",
    content: (
      <p>
        مسئولیت محتوایی که در Tribe منتشر می‌کنید بر عهده خود شماست.
        با انتشار محتوا، به Tribe اجازه می‌دهید در حد لازم برای میزبانی،
        نمایش و ارائه خدمات از آن استفاده کند. مالکیت محتوای شما
        همچنان متعلق به شما باقی می‌ماند.
      </p>
    ),
  },
  {
    title: "حذف حساب کاربری",
    content: (
      <p>
        کاربران می‌توانند مطابق امکانات ارائه‌شده در Tribe درخواست حذف
        حساب خود را ثبت کنند. اطلاعات شخصی پس از حذف حساب، مطابق
        سیاست نگهداری اطلاعات و الزامات قانونی حذف یا ناشناس‌سازی
        خواهند شد. ممکن است نگهداری برخی اطلاعات به دلایل قانونی ضروری باشد.
      </p>
    ),
  },
  {
    title: "تغییر قوانین",
    content: (
      <p>
        ممکن است این قوانین برای بهبود خدمات یا هماهنگی با الزامات
        قانونی تغییر کنند. نسخه به‌روزشده از طریق همین صفحه در دسترس
        خواهد بود و در صورت تغییرات مهم، اطلاع‌رسانی مناسبی انجام می‌شود.
      </p>
    ),
  },
  {
    title: "ارتباط با Tribe",
    content: (
      <p>
        اگر درباره قوانین استفاده یا حریم خصوصی سؤالی دارید،
        از طریق ایمیل پشتیبانی با ما تماس بگیرید:
        {" "}
        <a href="mailto:YOUR_SUPPORT_EMAIL">
          YOUR_SUPPORT_EMAIL
        </a>
      </p>
    ),
  },
];

const pad = (n) => new Intl.NumberFormat("fa-IR", { minimumIntegerDigits: 2 }).format(n);

export default function TermsPage() {
  const navigate = useNavigate();
  const goBack = (e) => {
    e.preventDefault();
    if (window.history.length > 1) navigate(-1);
    else navigate("/");
  };
  return (
    <div className="terms-page">
      <header className="terms-bar">
        <Link to="/" className="terms-logo" aria-label="Tribe">
          <img src={logo} alt="Tribe" />
        </Link>
        <Link to="/" onClick={goBack} className="terms-back">
          بازگشت
        </Link>
      </header>

      <main className="terms-main">
        <section className="terms-heading">
          <p className="terms-kicker">جامعه Tribe</p>
          <h1>قوانین و حریم خصوصی</h1>
          <p className="terms-lead">
            برای تجربه‌ای امن و سازنده در Tribe، لطفاً این قوانین را مطالعه کنید.
          </p>
        </section>

        <div className="terms-layout">
          <aside className="terms-index">
            <h2>فهرست مطالب</h2>
            {sections.map((section, index) => (
              <a href={`#terms-${index + 1}`} key={section.title}>
                <span>{pad(index + 1)}</span>
                {section.title}
              </a>
            ))}
          </aside>

          <article className="terms-document">
            <div className="terms-welcome">
              <span className="terms-welcome-icon" aria-hidden="true">✦</span>
              <div>
                <h2>به Tribe خوش آمدید!</h2>
                <p>
                  استفاده از Tribe به معنای پذیرش شرایط این صفحه است. هدف ما
                  ایجاد فضایی برای همکاری، یادگیری و ارتباط سازنده میان افراد است.
                </p>
              </div>
            </div>

            {sections.map((section, index) => (
              <section
                className="terms-section"
                id={`terms-${index + 1}`}
                key={section.title}
              >
                <h2>
                  <span>{pad(index + 1)}</span>
                  {section.title}
                </h2>
                <div className="terms-section-body">{section.content}</div>
              </section>
            ))}

            <div className="terms-closing">
              <span aria-hidden="true">✦</span>
              <p>
                از اینکه بخشی از جامعه Tribe هستید سپاسگزاریم. با همکاری و احترام
                متقابل، این جامعه را بهتر می‌سازیم.
              </p>
            </div>
          </article>
        </div>

        <footer className="terms-footer">
          <span>© Tribe</span>
          <span>هر مهارت، یک تکه از پازل.</span>
          <Link to="/" onClick={goBack}>بازگشت</Link>
        </footer>
      </main>
    </div>
  );
}
