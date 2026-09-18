import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import ContactForm from '@/components/contact-form';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Headphones,
  Building2,
  MessageSquare,
  AlertTriangle,
  Navigation,
} from 'lucide-react';

export default function Contact() {
  return (
    <SiteLayout title="Contact Us">
      <PageHero
        eyebrow="Contact"
        title="Contact Us"
        description="We're here to help — reach out any time. Whether you have a question, need support, or want to partner with us, our team responds fast."
      />

      {/* QUICK CONTACT CARDS */}
      <Section>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <QuickCard
            icon={<Phone className="w-5 h-5" />}
            label="Call Us"
            value="+251 921 140 131"
            hint="Direct line"
            href="tel:+251921140131"
          />
          <QuickCard
            icon={<Headphones className="w-5 h-5" />}
            label="Call Center"
            value="4141"
            hint="Toll-free 24/7"
            href="tel:4141"
          />
          <QuickCard
            icon={<Mail className="w-5 h-5" />}
            label="Email"
            value="info@tolofinds.com"
            hint="Replies within 24h"
            href="mailto:info@tolofinds.com"
          />
          <QuickCard
            icon={<MessageSquare className="w-5 h-5" />}
            label="Live Chat"
            value="Available in-app"
            hint="Mon–Sat, working hours"
          />
        </div>
      </Section>

      {/* FORM + INFO SIDE-BY-SIDE */}
      <Section alt>
        <div className="grid lg:grid-cols-5 gap-8">
          {/* FORM (3 cols) */}
          <div className="lg:col-span-3">
            <div className="bg-tolo-surface border border-tolo-border rounded-2xl p-6 sm:p-8">
              <h2 className="text-2xl font-extrabold text-tolo-text">Send us a message</h2>
              <p className="mt-2 text-sm text-tolo-text-muted">
                Fill in the form below and our team will get back to you within one business day.
              </p>
              <div className="mt-6">
                <ContactForm />
              </div>
            </div>
          </div>

          {/* INFO CARDS (2 cols) */}
          <div className="lg:col-span-2 space-y-5">
            <InfoCard
              icon={<Building2 className="w-5 h-5" />}
              title="Head Office"
            >
              <p>Bole Sub-City, Woreda 03</p>
              <p>Addis Ababa, Ethiopia</p>
              <p className="pt-2 text-xs text-tolo-text-muted">
                Near Bole Medhanialem, opposite Getu Commercial Center.
              </p>
            </InfoCard>

            <InfoCard
              icon={<Clock className="w-5 h-5" />}
              title="Office Hours"
            >
              <ul className="space-y-2">
                <li className="flex justify-between gap-4">
                  <span>Monday – Friday</span>
                  <span className="font-semibold text-tolo-text">8:30 – 17:30</span>
                </li>
                <li className="flex justify-between gap-4">
                  <span>Saturday</span>
                  <span className="font-semibold text-tolo-text">9:00 – 13:00</span>
                </li>
                <li className="flex justify-between gap-4">
                  <span>Sunday</span>
                  <span className="text-tolo-text-muted">Closed</span>
                </li>
                <li className="flex justify-between gap-4 pt-2 border-t border-tolo-border">
                  <span>Call Center (4141)</span>
                  <span className="font-semibold text-tolo-green">24 / 7</span>
                </li>
              </ul>
            </InfoCard>

            <InfoCard
              icon={<AlertTriangle className="w-5 h-5" />}
              title="Emergency & Issues"
            >
              <p>
                For urgent booking issues, safety concerns, or provider reports, call the 24/7
                hotline:
              </p>
              <a
                href="tel:4141"
                className="mt-3 inline-flex items-center gap-2 text-tolo-green font-bold text-lg hover:underline"
              >
                <Headphones className="w-5 h-5" />
                4141
              </a>
            </InfoCard>
          </div>
        </div>
      </Section>

      {/* MAP */}
      <Section>
        <div className="mb-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            Find us on the map
          </h2>
          <p className="mt-2 text-tolo-text-muted">
            Our office is located in Bole, one of Addis Ababa's most central districts.
          </p>
        </div>

        <div className="bg-tolo-surface border border-tolo-border rounded-2xl overflow-hidden">
          <div className="relative w-full aspect-[16/9] min-h-[400px]">
            <iframe
              title="TOLO Finds office location"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3940.5750019326956!2d38.78664931536048!3d9.010795993545523!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x164b85cef5ab402d%3A0x8467b6b037a24d49!2sBole%2C%20Addis%20Ababa!5e0!3m2!1sen!2set!4v1700000000000"
              className="absolute inset-0 w-full h-full border-0"
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>

          <div className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-tolo-border">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-tolo-green mt-0.5 shrink-0" />
              <div>
                <div className="font-semibold text-tolo-text">Bole Sub-City, Addis Ababa</div>
                <div className="text-sm text-tolo-text-muted">
                  Woreda 03, near Bole Medhanialem
                </div>
              </div>
            </div>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Bole%2C%20Addis%20Ababa"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold text-sm px-4 py-2.5 rounded-lg transition"
            >
              <Navigation className="w-4 h-4" />
              Get Directions
            </a>
          </div>
        </div>
      </Section>

      {/* DEPARTMENTS */}
      <Section alt>
        <div className="mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            Reach the right team
          </h2>
          <p className="mt-2 text-tolo-text-muted">
            Save time by contacting the department directly.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <DeptCard
            title="Customer Support"
            email="support@tolofinds.com"
            phone="+251 921 140 131"
            desc="Bookings, refunds, and account help."
          />
          <DeptCard
            title="Provider Onboarding"
            email="providers@tolofinds.com"
            phone="+251 921 140 132"
            desc="Verification, listings, and payments."
          />
          <DeptCard
            title="Corporate & Partnerships"
            email="partners@tolofinds.com"
            phone="+251 921 140 133"
            desc="Bulk bookings, ads, and integrations."
          />
          <DeptCard
            title="Legal & Compliance"
            email="legal@tolofinds.com"
            phone="+251 921 140 134"
            desc="Terms, privacy, and regulatory."
          />
          <DeptCard
            title="Press & Media"
            email="press@tolofinds.com"
            phone="+251 921 140 135"
            desc="Interviews, assets, and statements."
          />
          <DeptCard
            title="Report Abuse"
            email="trust@tolofinds.com"
            phone="4141"
            desc="Safety, fraud, or misconduct reports."
            accent
          />
        </div>
      </Section>

      {/* FAQ CTA */}
      <Section>
        <div className="bg-tolo-green-light border border-tolo-border rounded-2xl p-8 sm:p-12 text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            Looking for a quick answer?
          </h2>
          <p className="mt-3 text-tolo-text-muted max-w-2xl mx-auto">
            Many common questions are answered in our FAQ and Help Center. You might find what you
            need in seconds.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="/providers/faqs"
              className="inline-block bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
            >
              Browse FAQs
            </a>
            <a
              href="/guides/how-it-works"
              className="inline-block border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-6 py-3 rounded-xl transition"
            >
              How It Works
            </a>
          </div>
        </div>
      </Section>
    </SiteLayout>
  );
}

/* ---------------- SUBCOMPONENTS ---------------- */

function QuickCard({
  icon,
  label,
  value,
  hint,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  href?: string;
}) {
  const inner = (
    <div className="bg-tolo-surface border border-tolo-border rounded-2xl p-5 hover:border-tolo-green hover:shadow-md transition group h-full">
      <div className="w-10 h-10 rounded-lg bg-tolo-green-light text-tolo-green flex items-center justify-center mb-3 group-hover:bg-tolo-green group-hover:text-white transition">
        {icon}
      </div>
      <div className="text-xs uppercase tracking-wider text-tolo-text-muted font-semibold">
        {label}
      </div>
      <div className="mt-1 font-bold text-tolo-text">{value}</div>
      {hint && <div className="mt-1 text-xs text-tolo-text-muted">{hint}</div>}
    </div>
  );
  return href ? (
    <a href={href} className="block">
      {inner}
    </a>
  ) : (
    inner
  );
}

function InfoCard({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-tolo-surface border border-tolo-border rounded-2xl p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-tolo-green-light text-tolo-green flex items-center justify-center shrink-0">
          {icon}
        </div>
        <h3 className="font-bold text-tolo-text">{title}</h3>
      </div>
      <div className="text-sm text-tolo-text-muted space-y-1">{children}</div>
    </div>
  );
}

function DeptCard({
  title,
  email,
  phone,
  desc,
  accent = false,
}: {
  title: string;
  email: string;
  phone: string;
  desc: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-5 border ${
        accent
          ? 'bg-tolo-green text-white border-tolo-green'
          : 'bg-tolo-surface border-tolo-border'
      }`}
    >
      <h3 className={`font-bold ${accent ? 'text-white' : 'text-tolo-text'}`}>{title}</h3>
      <p className={`mt-1 text-sm ${accent ? 'text-white/85' : 'text-tolo-text-muted'}`}>
        {desc}
      </p>
      <div className="mt-4 space-y-2 text-sm">
        <a
          href={`mailto:${email}`}
          className={`flex items-center gap-2 ${
            accent ? 'text-white hover:text-tolo-yellow' : 'text-tolo-green hover:underline'
          }`}
        >
          <Mail className="w-4 h-4 shrink-0" />
          <span className="truncate">{email}</span>
        </a>
        <a
          href={`tel:${phone.replace(/\s/g, '')}`}
          className={`flex items-center gap-2 ${
            accent ? 'text-white hover:text-tolo-yellow' : 'text-tolo-green hover:underline'
          }`}
        >
          <Phone className="w-4 h-4 shrink-0" />
          <span>{phone}</span>
        </a>
      </div>
    </div>
  );
}