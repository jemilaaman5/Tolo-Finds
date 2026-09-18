import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import { Link } from '@inertiajs/react';

/* ---------------- DATA ---------------- */

const PILLARS = [
  {
    title: 'ID Verification',
    desc: 'Every provider submits a government ID and is checked before going live.',
    detail:
      'We cross-check the name, photo, and ID number against the profile. Providers who cannot be verified are never listed.',
  },
  {
    title: 'Ratings & Reviews',
    desc: 'Only customers who completed a booking can leave a review.',
    detail:
      'No anonymous reviews. No review bombing. Every rating is tied to a real, completed transaction so you can trust what you read.',
  },
  {
    title: 'Secure Payments',
    desc: 'Escrow-style release after the job is confirmed complete.',
    detail:
      'Funds are held safely until you confirm the work is done. If something goes wrong, our team can step in before money changes hands.',
  },
  {
    title: '24/7 Support',
    desc: 'Report an issue any time — our team responds within hours.',
    detail:
      'Call center 4141 is available around the clock. Trained staff handle safety, fraud, and booking disputes.',
  },
];

const CUSTOMER_PROTECTIONS = [
  {
    title: 'Verified providers only',
    body: 'Before a provider can accept a single booking, they must pass our identity check and, for regulated services, submit valid licenses or certifications.',
  },
  {
    title: 'Transparent pricing',
    body: 'Every listing shows the price upfront — hourly rates, per-job starting prices, or quote-on-request. No surprise charges after the work is done.',
  },
  {
    title: 'Secure messaging',
    body: 'All chat between customers and providers happens inside TOLO Finds. This protects both sides and gives our support team a record if a dispute arises.',
  },
  {
    title: 'Payment protection',
    body: 'We hold the payment in escrow until the job is confirmed complete. If you are not satisfied, you can open a dispute before funds are released.',
  },
  {
    title: 'Right to review',
    body: 'After every completed booking you can rate and review the provider. Reviews are public and help other customers make safer choices.',
  },
  {
    title: 'Booking history',
    body: 'Every job you book is logged to your account — date, provider, amount, and status. You always have a record of who did what, when.',
  },
];

const PROVIDER_PROTECTIONS = [
  {
    title: 'Payment guarantee',
    body: 'Once a customer confirms a booking, the funds are reserved. You will be paid for completed work, even if the customer delays confirmation.',
  },
  {
    title: 'Customer verification',
    body: 'Customers register with a verified phone number and email. We take action against any account that abuses the platform.',
  },
  {
    title: 'Rate your customer',
    body: 'Just as customers rate providers, providers rate customers. Problematic accounts are flagged and removed from the marketplace.',
  },
  {
    title: 'Dispute support',
    body: 'If a customer refuses to pay or claims work was not done when it was, our support team investigates with the messages, photos, and timestamps on file.',
  },
  {
    title: 'Public profile control',
    body: 'You control what appears on your public profile — bio, service area, rates, portfolio. You can pause your listing at any time.',
  },
  {
    title: 'Safety on the job',
    body: 'You can decline any booking. If a job feels unsafe, walk away and report it. We do not penalize providers for refusing unsafe work.',
  },
];

const RED_FLAGS = [
  'Asking to move the conversation off the platform before booking.',
  'Requesting payment outside TOLO Finds (cash, direct bank transfer, or mobile money).',
  'Refusing to share a photo, ID, or basic contact information for verification.',
  'Pressuring you to book urgently or at an unusually low price.',
  'Promising services that are outside their listed category.',
  'Contacting you after a booking has ended to ask for more money.',
];

const REPORT_STEPS = [
  {
    n: '1',
    title: 'Report in-app',
    body: 'Go to your booking, tap the three-dot menu, and choose "Report an issue". This keeps everything on record.',
  },
  {
    n: '2',
    title: 'Or call 4141',
    body: 'Our 24/7 call center is available for urgent safety concerns, harassment, or suspected fraud.',
  },
  {
    n: '3',
    title: 'We investigate',
    body: 'A trained agent reviews the messages, booking details, and any evidence you share — usually within a few hours.',
  },
  {
    n: '4',
    title: 'We take action',
    body: 'Depending on the outcome: warnings, temporary suspension, permanent removal, or escalation to the authorities.',
  },
];

const FAQS = [
  {
    q: 'How do I know a provider is real?',
    a: 'Every provider has passed ID verification before their profile is listed. Look for the verification badge on their profile — it means we have seen and validated a government ID.',
  },
  {
    q: 'What if the provider does not show up?',
    a: 'Open a dispute from your booking within 24 hours. You will get a full refund and the provider will receive a strike on their account. Three strikes means permanent removal.',
  },
  {
    q: 'Can I pay in cash?',
    a: 'We strongly discourage it. Cash payments remove all the protections you get from TOLO Finds — escrow, dispute resolution, and refunds. If a provider insists on cash, report them.',
  },
  {
    q: 'What happens to my personal information?',
    a: 'Your phone and email are never shown to providers until you confirm a booking. Your ID documents are encrypted and never shared publicly. See our Privacy Policy for details.',
  },
  {
    q: 'Can I cancel a booking?',
    a: 'Yes. Cancellation policies are stated at the time of booking. Cancelling well before the scheduled time is always free. Late cancellations may be subject to a small fee.',
  },
  {
    q: 'How long does a dispute take?',
    a: 'Most disputes are resolved within 48 hours. Complex cases involving multiple bookings or law enforcement may take longer, and you will be updated at every stage.',
  },
];

/* ---------------- PAGE ---------------- */

export default function Safety() {
  return (
    <SiteLayout title="Safety & Trust">
      <PageHero
        eyebrow="Guides"
        title="Safety & Trust"
        description="How TOLO Finds keeps customers and providers protected — before, during, and after every booking."
      />

      {/* INTRO + PILLARS */}
      <Section>
        <div className="max-w-3xl mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            Trust is our foundation
          </h2>
          <p className="mt-4 text-tolo-text-muted leading-relaxed">
            A marketplace only works when both sides feel safe. We invest heavily in
            verification, dispute resolution, and secure payments because without trust, no
            amount of technology matters. Here is how we build it.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {PILLARS.map(p => (
            <div
              key={p.title}
              className="bg-tolo-surface border border-tolo-border rounded-2xl p-6 hover:border-tolo-green transition"
            >
              <h3 className="font-bold text-lg text-tolo-text">{p.title}</h3>
              <p className="mt-2 text-sm text-tolo-text">{p.desc}</p>
              <p className="mt-3 text-sm text-tolo-text-muted leading-relaxed">{p.detail}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* CUSTOMER PROTECTIONS */}
      <Section alt>
        <div className="mb-10">
          <div className="text-xs uppercase tracking-wider text-tolo-green font-bold mb-3">
            For Customers
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            Your protections as a customer
          </h2>
          <p className="mt-3 text-tolo-text-muted max-w-2xl">
            From the moment you search to the moment the work is done, these safeguards are in
            place.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CUSTOMER_PROTECTIONS.map(p => (
            <div key={p.title} className="bg-tolo-surface border border-tolo-border rounded-2xl p-6">
              <h3 className="font-bold text-tolo-text">{p.title}</h3>
              <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* PROVIDER PROTECTIONS */}
      <Section>
        <div className="mb-10">
          <div className="text-xs uppercase tracking-wider text-tolo-yellow font-bold mb-3">
            For Providers
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            Your protections as a provider
          </h2>
          <p className="mt-3 text-tolo-text-muted max-w-2xl">
            Trust goes both ways. Providers who deliver quality work deserve to be paid fairly
            and treated with respect.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PROVIDER_PROTECTIONS.map(p => (
            <div key={p.title} className="bg-tolo-surface border border-tolo-border rounded-2xl p-6">
              <h3 className="font-bold text-tolo-text">{p.title}</h3>
              <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* RED FLAGS */}
      <Section alt>
        <div className="grid lg:grid-cols-2 gap-10 items-start">
          <div>
            <div className="text-xs uppercase tracking-wider text-tolo-text-muted font-bold mb-3">
              Stay Alert
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
              Warning signs to watch for
            </h2>
            <p className="mt-4 text-tolo-text-muted leading-relaxed">
              The vast majority of bookings go smoothly. But like any marketplace, a small
              number of bad actors try to exploit trust. If you see any of these behaviors,
              stop and report.
            </p>

            <ul className="mt-6 space-y-3">
              {RED_FLAGS.map((flag) => (
                <li key={flag} className="flex items-start gap-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-tolo-yellow mt-2 shrink-0" />
                  <span className="text-tolo-text text-sm leading-relaxed">{flag}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-tolo-surface border border-tolo-border rounded-2xl p-6 sm:p-8">
            <h3 className="font-bold text-tolo-text text-lg">If something feels wrong</h3>
            <p className="mt-3 text-sm text-tolo-text-muted leading-relaxed">
              Trust your instincts. It is always okay to:
            </p>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <span className="text-tolo-green font-bold shrink-0">—</span>
                <span className="text-tolo-text">End a conversation early.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-tolo-green font-bold shrink-0">—</span>
                <span className="text-tolo-text">Cancel a booking before the job starts.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-tolo-green font-bold shrink-0">—</span>
                <span className="text-tolo-text">Ask a friend or family member to be present.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-tolo-green font-bold shrink-0">—</span>
                <span className="text-tolo-text">Report the account — even if the booking hasn't happened yet.</span>
              </li>
            </ul>
            <p className="mt-5 text-sm text-tolo-text-muted">
              Reports are confidential. We never tell the other party who reported them.
            </p>
          </div>
        </div>
      </Section>

      {/* REPORTING */}
      <Section>
        <div className="mb-10">
          <div className="text-xs uppercase tracking-wider text-tolo-green font-bold mb-3">
            Report an Issue
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            How reporting works
          </h2>
          <p className="mt-3 text-tolo-text-muted max-w-2xl">
            Every report goes to a trained human. Here is exactly what happens after you submit
            one.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {REPORT_STEPS.map((s) => (
            <div key={s.n} className="bg-tolo-surface border border-tolo-border rounded-2xl p-6">
              <div className="w-10 h-10 rounded-full bg-tolo-green text-white font-extrabold flex items-center justify-center mb-4">
                {s.n}
              </div>
              <h3 className="font-bold text-tolo-text">{s.title}</h3>
              <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 bg-tolo-green-light border border-tolo-border rounded-2xl p-6 sm:p-8">
          <h3 className="font-bold text-tolo-text">Urgent safety concern?</h3>
          <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed">
            If you feel physically unsafe, call the police first. Then call our 24/7 hotline at{' '}
            <a href="tel:4141" className="text-tolo-green font-bold hover:underline">
              4141
            </a>{' '}
            and we will coordinate with the relevant authorities.
          </p>
        </div>
      </Section>

      {/* FAQS */}
      <Section alt>
        <div className="mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            Frequently asked questions
          </h2>
          <p className="mt-3 text-tolo-text-muted max-w-2xl">
            Quick answers to the questions we hear most often about safety on TOLO Finds.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-5 max-w-4xl">
          {FAQS.map((f) => (
            <div
              key={f.q}
              className="bg-tolo-surface border border-tolo-border rounded-2xl p-6"
            >
              <h3 className="font-bold text-tolo-text">{f.q}</h3>
              <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* COMMITMENT */}
      <Section>
        <div className="max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            Our ongoing commitment
          </h2>
          <p className="mt-4 text-tolo-text-muted leading-relaxed">
            Safety is not a feature we ship once — it is an ongoing practice. We monitor every
            booking, review every dispute, and update our policies based on what we learn from
            customers and providers across Ethiopia.
          </p>
          <p className="mt-4 text-tolo-text-muted leading-relaxed">
            If you ever see something that could harm the platform or the people on it, tell us.
            Your feedback makes the marketplace safer for everyone.
          </p>
        </div>
      </Section>

      {/* CTA */}
      <Section alt>
        <div className="text-center max-w-3xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            Need help right now?
          </h2>
          <p className="mt-4 text-tolo-text-muted">
            Our support team is on call 24/7. Reach us by phone, email, or through the platform.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/contact"
              className="inline-block bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
            >
              Contact Support
            </Link>
            <Link
              href="/providers/faqs"
              className="inline-block border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-6 py-3 rounded-xl transition"
            >
              Provider FAQs
            </Link>
          </div>
        </div>
      </Section>
    </SiteLayout>
  );
}