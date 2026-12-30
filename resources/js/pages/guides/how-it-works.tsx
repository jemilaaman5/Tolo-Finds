import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import { Link } from '@inertiajs/react';
import {
  Search,
  CalendarCheck,
  CheckCircle2,
  UserPlus,
  FileText,
  ShieldCheck,
  Wallet,
  Building2,
  Users,
  Briefcase,
  ClipboardList,
  Upload,
  BadgeCheck,
  ArrowRight,
  Phone,
  Mail,
  Smartphone,
  Star,
  MessageSquare,
  Bell,
  MapPin,
  Heart,
  History,
  TrendingUp,
} from 'lucide-react';
import type { ReactNode } from 'react';

const PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.tolofinds.app';

export default function HowItWorks() {
  return (
    <SiteLayout title="How It Works">
      <PageHero
        eyebrow="Guides"
        title="How TOLO Finds Works"
        description="Whether you're hiring help or offering services, TOLO Finds makes every step transparent, verified, and fast."
      />

      {/* ─── Section 0: What You Can Do ─── */}
      <Section>
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-tolo-green-light border border-tolo-border text-xs font-semibold text-tolo-green mb-3">
            Platform Overview
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
            Everything You Can Do on TOLO Finds
          </h2>
          <p className="mt-3 text-tolo-text-muted">
            A trusted local services marketplace connecting customers with skilled, reliable
            providers — on web and mobile.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          <FeatureItem icon={<Search className="w-5 h-5" />} label="Discover Providers" />
          <FeatureItem icon={<Briefcase className="w-5 h-5" />} label="Browse Categories" />
          <FeatureItem icon={<Star className="w-5 h-5" />} label="View Ratings & Reviews" />
          <FeatureItem icon={<MapPin className="w-5 h-5" />} label="Location-Based Search" />
          <FeatureItem icon={<CalendarCheck className="w-5 h-5" />} label="Request & Book Services" />
          <FeatureItem icon={<MessageSquare className="w-5 h-5" />} label="Chat with Providers" />
          <FeatureItem icon={<Bell className="w-5 h-5" />} label="Real-Time Updates" />
          <FeatureItem icon={<History className="w-5 h-5" />} label="Track Your Bookings" />
          <FeatureItem icon={<Heart className="w-5 h-5" />} label="Save Favorite Providers" />
          <FeatureItem icon={<CheckCircle2 className="w-5 h-5" />} label="Rate Completed Jobs" />
          <FeatureItem icon={<Wallet className="w-5 h-5" />} label="Secure Payments" />
          <FeatureItem icon={<ShieldCheck className="w-5 h-5" />} label="Verified Providers" />
        </div>

        {/* Play Store badge */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="transition hover:opacity-90"
            aria-label="Get it on Google Play"
          >
            <img
              src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png"
              alt="Get it on Google Play"
              className="h-14 w-auto"
            />
          </a>
          <span className="text-sm text-tolo-text-muted">
            Available now on Android · Free to download
          </span>
        </div>
      </Section>

      {/* ─── Section 1: For Customers ─── */}
      <Section alt>
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="inline-block px-3 py-1 rounded-full bg-tolo-green-light border border-tolo-border text-xs font-semibold text-tolo-green mb-3">
            For Customers
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
            Book a Service in 3 Steps
          </h2>
          <p className="mt-3 text-tolo-text-muted">
            From search to a completed job — everything happens in one place.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <StepCard
            n="1"
            icon={<Search className="w-6 h-6" />}
            title="Search & Compare"
            desc="Enter your requirement and browse verified local experts. Filter by rating, price, and location."
          />
          <StepCard
            n="2"
            icon={<CalendarCheck className="w-6 h-6" />}
            title="Book with Confidence"
            desc="Review profiles, past work, and pricing. Book instantly — online or via our app."
          />
          <StepCard
            n="3"
            icon={<CheckCircle2 className="w-6 h-6" />}
            title="Get It Done"
            desc="A vetted professional arrives on time. Pay securely, rate the service, and rebook anytime."
          />
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/services"
            className="inline-flex items-center gap-2 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
          >
            Browse Services
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-6 py-3 rounded-xl transition"
          >
            <Smartphone className="w-4 h-4" />
            Get the Android App
          </a>
        </div>
      </Section>

      {/* ─── Section 2: For Service Providers ─── */}
      <Section>
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="inline-block px-3 py-1 rounded-full bg-tolo-green-light border border-tolo-border text-xs font-semibold text-tolo-green mb-3">
            For Service Providers
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
            Join as a Provider in 4 Steps
          </h2>
          <p className="mt-3 text-tolo-text-muted">
            Register on the web, submit your credentials, and start receiving jobs.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StepCard
            n="1"
            icon={<UserPlus className="w-6 h-6" />}
            title="Register Online"
            desc="Create a free account on TOLO Finds with your name, phone, and email."
          />
          <StepCard
            n="2"
            icon={<FileText className="w-6 h-6" />}
            title="Complete Your Profile"
            desc="Add your services, service areas, experience, and pricing model."
          />
          <StepCard
            n="3"
            icon={<Upload className="w-6 h-6" />}
            title="Upload Credentials"
            desc="Attach ID, business license, certifications, insurance, and portfolio samples."
          />
          <StepCard
            n="4"
            icon={<ShieldCheck className="w-6 h-6" />}
            title="Get Verified"
            desc="Keep only if the team can meet it; otherwise: Our team reviews your documents and notifies you once approved."
          />
        </div>

        {/* Provider benefits — from Play Store listing */}
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <BenefitItem
            icon={<Briefcase className="w-5 h-5" />}
            title="Showcase Your Skills"
            desc="Build a professional profile customers trust."
          />
          <BenefitItem
            icon={<Bell className="w-5 h-5" />}
            title="Receive Customer Requests"
            desc="Get notified of jobs matching your services."
          />
          <BenefitItem
            icon={<ClipboardList className="w-5 h-5" />}
            title="Manage Your Jobs"
            desc="Track every booking from one dashboard."
          />
          <BenefitItem
            icon={<MessageSquare className="w-5 h-5" />}
            title="Communicate with Customers"
            desc="Chat directly, share updates, confirm details."
          />
          <BenefitItem
            icon={<TrendingUp className="w-5 h-5" />}
            title="Grow Your Business"
            desc="Get discovered, build reviews, expand reach."
          />
          <BenefitItem
            icon={<Wallet className="w-5 h-5" />}
            title="Secure Payouts"
            desc="Get paid through our in-app payment gateway (Telebirr, CBE Birr) and track every payment."
          />
        </div>

        {/* Documents checklist */}
        <div className="mt-14 bg-tolo-surface border border-tolo-border rounded-2xl p-6 sm:p-8">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 rounded-xl bg-tolo-green-light text-tolo-green flex items-center justify-center shrink-0">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-xl text-tolo-text">
                What You'll Need to Submit
              </h3>
              <p className="text-sm text-tolo-text-muted mt-1">
                Prepare these documents before you register to speed up verification.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <DocItem
              icon={<BadgeCheck className="w-5 h-5" />}
              title="Government-Issued ID"
              hint="Passport, National ID, or Driving License"
            />
            <DocItem
              icon={<FileText className="w-5 h-5" />}
              title="Business License"
              hint="Required if operating as a registered business"
            />
            <DocItem
              icon={<ShieldCheck className="w-5 h-5" />}
              title="Certifications"
              hint="Professional or trade certifications relevant to your service"
            />
            <DocItem
              icon={<Briefcase className="w-5 h-5" />}
              title="Portfolio / Work Samples"
              hint="Photos, references, or case studies from past jobs"
            />
            <DocItem
              icon={<Wallet className="w-5 h-5" />}
              title="Bank / Payout Details"
              hint="Your Telebirr, CBE Birr or bank account for receiving payments"
            />
            <DocItem
              icon={<Users className="w-5 h-5" />}
              title="References (Optional)"
              hint="Past clients or employers who can vouch for you"
            />
          </div>

          <div className="mt-8 pt-6 border-t border-tolo-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-sm text-tolo-text-muted">
              Ready to start earning? Registration is free — no upfront fees.
            </p>
            <Link
              href="/register?intent=provider"
              className="inline-flex items-center gap-2 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition shrink-0"
            >
              Register as Provider
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </Section>

      {/* ─── Section 3: For Corporate Clients ─── */}
      <Section alt>
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="inline-block px-3 py-1 rounded-full bg-tolo-green-light border border-tolo-border text-xs font-semibold text-tolo-green mb-3">
            For Corporate Clients
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
            Bulk Hiring, Made Simple
          </h2>
          <p className="mt-3 text-tolo-text-muted">
            Offices, hotels, real-estate firms, and event organizers — hire at scale with a single
            account.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StepCard
            n="1"
            icon={<Building2 className="w-6 h-6" />}
            title="Create a Corporate Account"
            desc="Register with your company email and business details on the web."
          />
          <StepCard
            n="2"
            icon={<Upload className="w-6 h-6" />}
            title="Submit Your Request"
            desc="Upload your business license, TIN certificate, and a description of ongoing needs."
          />
          <StepCard
            n="3"
            icon={<ShieldCheck className="w-6 h-6" />}
            title="Get Approved"
            desc="We verify your business, assign a dedicated account manager, and enable bulk booking."
          />
          <StepCard
            n="4"
            icon={<Briefcase className="w-6 h-6" />}
            title="Hire & Manage"
            desc="Post bulk requests, compare provider teams, and manage invoices from one dashboard."
          />
        </div>

        {/* Corporate documents */}
        <div className="mt-14 bg-tolo-surface border border-tolo-border rounded-2xl p-6 sm:p-8">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 rounded-xl bg-tolo-green-light text-tolo-green flex items-center justify-center shrink-0">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-xl text-tolo-text">
                Corporate Onboarding Documents
              </h3>
              <p className="text-sm text-tolo-text-muted mt-1">
                To activate a corporate account, submit the following during signup.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <DocItem
              icon={<Building2 className="w-5 h-5" />}
              title="Business Registration Certificate"
              hint="Issued by the Ministry of Trade or relevant authority"
            />
            <DocItem
              icon={<FileText className="w-5 h-5" />}
              title="TIN Certificate"
              hint="Tax Identification Number document"
            />
            <DocItem
              icon={<UserPlus className="w-5 h-5" />}
              title="Authorized Representative ID"
              hint="ID of the person creating the corporate account"
            />
            <DocItem
              icon={<ClipboardList className="w-5 h-5" />}
              title="Service Requirements Brief"
              hint="A short document describing your recurring or one-time needs"
            />
            <DocItem
              icon={<Wallet className="w-5 h-5" />}
              title="Billing Information"
              hint="Company bank details for invoicing and payments"
            />
            <DocItem
              icon={<Users className="w-5 h-5" />}
              title="Primary Contact Details"
              hint="Name, email, and phone of the person managing bookings"
            />
          </div>

          <div className="mt-8 pt-6 border-t border-tolo-border grid sm:grid-cols-2 gap-6">
            <div>
              <h4 className="font-bold text-tolo-text mb-2">What You Get</h4>
              <ul className="space-y-2 text-sm text-tolo-text-muted">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-tolo-green mt-0.5 shrink-0" />
                  Dedicated account manager
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-tolo-green mt-0.5 shrink-0" />
                  Priority provider matching
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-tolo-green mt-0.5 shrink-0" />
                  Consolidated monthly invoicing
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-tolo-green mt-0.5 shrink-0" />
                  Bulk booking discounts
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-tolo-green mt-0.5 shrink-0" />
                  Compliance and insurance documentation
                </li>
              </ul>
            </div>

            <div className="flex flex-col justify-end gap-3">
              <Link
                href="/register?intent=corporate"
                className="inline-flex items-center justify-center gap-2 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
              >
                Create Corporate Account
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-6 py-3 rounded-xl transition"
              >
                Talk to Sales
              </Link>
            </div>
          </div>
        </div>
      </Section>

      {/* ─── Section 4: Mobile App ─── */}
      <Section>
        <div className="bg-tolo-green-light border border-tolo-border rounded-2xl p-8 sm:p-12">
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-tolo-surface border border-tolo-border text-xs font-semibold text-tolo-green mb-4">
                Now on Android
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
                TOLO Finds on your phone
              </h2>
              <p className="mt-4 text-tolo-text-muted leading-relaxed">
                Book services, track your requests, chat with providers, and get real-time
                updates — all from the TOLO Finds Android app.
              </p>

              <ul className="mt-6 space-y-3">
                {[
                  'Browse & book providers on the go',
                  'Real-time location and map features',
                  'Notifications on every booking update',
                  'Manage bookings and service history',
                  'Rate and review completed jobs',
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-tolo-text-muted">
                    <CheckCircle2 className="w-4 h-4 text-tolo-green mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                <a
                  href={PLAY_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block transition hover:opacity-90"
                  aria-label="Get it on Google Play"
                >
                  <img
                    src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png"
                    alt="Get it on Google Play"
                    className="h-14 w-auto"
                  />
                </a>
              </div>
            </div>

            <div className="flex justify-center">
              <div className="w-56 h-96 rounded-[2.5rem] bg-tolo-surface border-4 border-tolo-border shadow-xl flex flex-col overflow-hidden">
                <div className="h-6 bg-tolo-border" />
                <div className="flex-1 bg-tolo-bg p-4 flex flex-col gap-3">
                  <div className="text-2xl font-extrabold">
                    <span className="text-tolo-green">TOLO</span>{' '}
                    <span className="text-tolo-yellow">Finds</span>
                  </div>
                  <div className="h-8 rounded-lg bg-tolo-bg-soft border border-tolo-border" />
                  <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <div
                        key={n}
                        className="aspect-square rounded-lg bg-tolo-green-light border border-tolo-border"
                      />
                    ))}
                  </div>
                  <div className="h-20 rounded-lg bg-tolo-surface border border-tolo-border" />
                  <div className="h-20 rounded-lg bg-tolo-surface border border-tolo-border" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* ─── Section 5: Common Questions ─── */}
      <Section alt>
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
            Common Questions
          </h2>
          <p className="mt-3 text-tolo-text-muted">
            Quick answers before you get started.
          </p>
        </div>

        <div className="max-w-3xl mx-auto space-y-4">
          <FaqItem
            q="Is registration free?"
            a="Yes. Creating an account on TOLO Finds is completely free for both customers and providers. We only take a small commission when a job is completed."
          />
          <FaqItem
            q="How long does provider verification take?"
            a="Once you submit all required documents, our team reviews your application within 48 hours. You'll be notified by email and SMS as soon as you're approved."
          />
          <FaqItem
            q="Can a corporate account have multiple users?"
            a="Yes. Corporate accounts can invite team members with role-based access — manager, booker, or viewer — so your whole operations team can coordinate."
          />
          <FaqItem
            q="What if a provider doesn't show up?"
            a="We guarantee a replacement or full refund. Report the issue within 24 hours and our support team will resolve it — usually within a few hours."
          />
          <FaqItem
            q="Do I need a business license to work as a provider?"
            a="Not always. Individual providers can work with just a government ID. A business license is only required if you operate as a registered company or hire staff."
          />
          <FaqItem
            q="Is there a mobile app?"
            a="Yes! The TOLO Finds Android app is available on Google Play. Download it to browse, book, and manage services on the go."
          />
        </div>
      </Section>

      {/* ─── Final CTA ─── */}
      <Section>
        <div className="bg-tolo-green border border-tolo-green rounded-2xl p-8 sm:p-12 text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
            Ready to get started?
          </h2>
          <p className="mt-3 text-white/85 max-w-2xl mx-auto">
            Join thousands of customers, providers, and businesses building trust across Ethiopia.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/services"
              className="bg-white text-tolo-green hover:bg-tolo-yellow hover:text-white font-semibold px-6 py-3 rounded-xl transition"
            >
              Find a Service
            </Link>
            <Link
              href="/register"
              className="border-2 border-white text-white hover:bg-white hover:text-tolo-green font-semibold px-6 py-3 rounded-xl transition"
            >
              Create an Account
            </Link>
          </div>

          <div className="mt-6">
            <a
              href={PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block transition hover:opacity-90"
              aria-label="Get it on Google Play"
            >
              <img
                src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png"
                alt="Get it on Google Play"
                className="h-14 w-auto mx-auto"
              />
            </a>
          </div>

          <div className="mt-8 pt-6 border-t border-white/20 flex flex-col sm:flex-row items-center justify-center gap-x-8 gap-y-2 text-sm text-white/80">
            <span className="inline-flex items-center gap-2">
              <Phone className="w-4 h-4" /> +251 921 140 131
            </span>
            <span className="inline-flex items-center gap-2">
              <Mail className="w-4 h-4" /> info@tolofinds.com
            </span>
          </div>
        </div>
      </Section>
    </SiteLayout>
  );
}

/* ─── Subcomponents ─── */

function StepCard({
  n,
  icon,
  title,
  desc,
}: {
  n: string;
  icon: ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="relative bg-tolo-surface border border-tolo-border rounded-2xl p-6 hover:border-tolo-green transition-colors">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-xl bg-tolo-green text-white font-extrabold flex items-center justify-center shrink-0">
          {n}
        </div>
        <div className="w-10 h-10 rounded-lg bg-tolo-green-light text-tolo-green flex items-center justify-center shrink-0">
          {icon}
        </div>
      </div>
      <h3 className="font-bold text-lg text-tolo-text">{title}</h3>
      <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed">{desc}</p>
    </div>
  );
}

function DocItem({
  icon,
  title,
  hint,
}: {
  icon: ReactNode;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex items-start gap-3 p-4 rounded-xl bg-tolo-bg-soft border border-tolo-border">
      <div className="w-9 h-9 rounded-lg bg-tolo-green-light text-tolo-green flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <div className="font-semibold text-tolo-text text-sm">{title}</div>
        {hint && <div className="text-xs text-tolo-text-muted mt-0.5">{hint}</div>}
      </div>
    </div>
  );
}

function FeatureItem({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-3 p-4 rounded-xl bg-tolo-surface border border-tolo-border hover:border-tolo-green transition-colors">
      <div className="w-9 h-9 rounded-lg bg-tolo-green-light text-tolo-green flex items-center justify-center shrink-0">
        {icon}
      </div>
      <span className="text-sm font-semibold text-tolo-text">{label}</span>
    </div>
  );
}

function BenefitItem({
  icon,
  title,
  desc,
}: {
  icon: ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-4 p-5 rounded-2xl bg-tolo-bg-soft border border-tolo-border">
      <div className="w-10 h-10 rounded-lg bg-tolo-green-light text-tolo-green flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <div className="font-bold text-tolo-text">{title}</div>
        <div className="text-xs text-tolo-text-muted mt-1 leading-relaxed">{desc}</div>
      </div>
    </div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  return (
    <details className="group bg-tolo-surface border border-tolo-border rounded-2xl overflow-hidden">
      <summary className="cursor-pointer list-none p-5 flex items-center justify-between gap-4 hover:bg-tolo-bg-soft transition-colors">
        <span className="font-semibold text-tolo-text">{q}</span>
        <svg
          className="w-5 h-5 text-tolo-green shrink-0 transition-transform group-open:rotate-180"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </summary>
      <div className="px-5 pb-5 text-sm text-tolo-text-muted leading-relaxed">{a}</div>
    </details>
  );
}