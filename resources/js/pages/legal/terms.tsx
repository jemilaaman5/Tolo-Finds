import LegalLayout, { LegalHeading, LegalText, LegalList } from '@/components/legal-layout';

export default function Terms() {
  return (
    <LegalLayout
      title="Terms & Conditions"
      description="The rules that govern your use of TOLO Finds (Customer App) and TOLO Finds Pro (Provider App)."
      lastUpdated="August 7, 2026"
    >
      <LegalText>
        <strong className="text-tolo-text">Effective Date:</strong> August 7, 2026
        <br />
        <strong className="text-tolo-text">Application(s):</strong> TOLO Finds (Customer App) &amp; TOLO Finds Pro (Service Provider App)
        <br />
        <strong className="text-tolo-text">Entity:</strong> TOLO Technologies PLC / TOLO Finds ("TOLO", "Company", "we", "us", or "our")
      </LegalText>

      <LegalHeading>1. Acceptance of Terms</LegalHeading>
      <LegalText>
        By downloading, installing, registering, accessing, or using TOLO Finds or TOLO Finds
        Pro (collectively, the "Platform"), you ("User", "Customer", or "Provider") enter into a
        legally binding contract with TOLO Technologies PLC.
      </LegalText>
      <LegalText>
        If you do not agree to these Terms &amp; Conditions ("Terms"), you must immediately cease
        using the Platform and delete the applications from your devices.
      </LegalText>

      <LegalHeading>2. Platform Concept &amp; Service Nature</LegalHeading>
      <LegalList
        items={[
          <><strong className="text-tolo-text">Marketplace Role:</strong> TOLO operates a digital marketplace technology platform that connects independent local service professionals ("Providers") with individual or business clients seeking local services ("Customers").</>,
          <><strong className="text-tolo-text">Independent Contractor Relationship:</strong> Providers are independent contractors and not employees, agents, joint-venturers, or partners of TOLO. Providers exercise complete discretion over when, where, and how long they work.</>,
          <><strong className="text-tolo-text">No Direct Employment:</strong> TOLO does not perform local services (such as plumbing, electrical work, cleaning, moving, etc.) directly. TOLO's sole role is to facilitate the matchmaking, communication, location dispatching, and transaction settlement between Users.</>,
        ]}
      />

      <LegalHeading>3. Account Registration &amp; User Obligations</LegalHeading>

      <h3 className="text-base font-bold text-tolo-text pt-2">A. Eligibility</h3>
      <LegalText>
        You must be at least 18 years of age and legally competent to enter into contracts under
        the laws of Ethiopia.
      </LegalText>

      <h3 className="text-base font-bold text-tolo-text pt-2">B. User Responsibilities</h3>
      <LegalList
        items={[
          'You must provide accurate, current, and complete information during registration and keep your profile updated.',
          'You are strictly responsible for maintaining the confidentiality of your credentials (phone number, OTP, account PIN, and login tokens).',
          'You must not share your account or allow third parties to operate under your registered Provider or Customer profile.',
        ]}
      />

      <h3 className="text-base font-bold text-tolo-text pt-2">C. Provider Verification (KYC) &amp; Badges</h3>
      <LegalList
        items={[
          'Providers must submit valid identification (Fayda / Resident ID, Passport), trade licenses, certifications, and background verification documents.',
          'TOLO reserves the right to grant, suspend, or revoke the "TOLO Verified Pro" badge based on compliance reviews, customer ratings, and document authenticity.',
        ]}
      />

      <LegalHeading>4. Bookings, Dispatching &amp; Cancellation Policy</LegalHeading>
      <LegalList
        items={[
          <><strong className="text-tolo-text">Job Request &amp; 45-Second Dispatch:</strong> When a Customer submits an instant booking request, TOLO dispatches the alert to nearby online Providers. The Provider has a 45-second window to accept or decline the job.</>,
          <><strong className="text-tolo-text">Acceptance Commitment:</strong> Once a Provider accepts a job, they commit to arriving at the customer site promptly.</>,
          <><strong className="text-tolo-text">Customer Cancellations:</strong> Customers may cancel a booking free of charge prior to Provider dispatch. Late cancellations after a Provider is en route may incur a cancellation fee.</>,
          <><strong className="text-tolo-text">Provider Cancellations:</strong> Repeated unexcused job cancellations or no-shows by a Provider will result in a penalty, lowered TOLO Score, or account suspension.</>,
        ]}
      />

      <LegalHeading>5. Platform Fees, Wallet Operations &amp; Payments</LegalHeading>
      <LegalList
        items={[
          <><strong className="text-tolo-text">Service Commissions:</strong> TOLO charges a standard platform commission (default 10%) on completed service jobs. This fee is automatically deducted from the Provider's TOLO Wallet balance.</>,
          <><strong className="text-tolo-text">Provider Wallet &amp; Credit Limit:</strong> Providers maintain an in-app ETB Wallet. TOLO enforces a minimum credit limit threshold (e.g. -100 ETB). If a Provider's wallet balance drops below the threshold due to unpaid commissions, their job dispatching will be paused until the wallet is topped up.</>,
          <><strong className="text-tolo-text">Subscriptions &amp; Memberships:</strong> TOLO offers optional Provider subscription plans and Customer memberships. Subscription fees are recurring and non-refundable once activated.</>,
          <><strong className="text-tolo-text">Off-Platform Payment Prohibitions:</strong> All service agreements initiated via TOLO must be recorded on the Platform. Soliciting off-platform direct arrangements to evade platform commission is strictly prohibited and constitutes grounds for permanent ban.</>,
        ]}
      />

      <LegalHeading>6. Code of Conduct &amp; Prohibited Activities</LegalHeading>
      <LegalText>Users agree NOT to:</LegalText>
      <LegalList
        items={[
          'Solicit, engage in, or promote unlawful activities, fraud, or unsafe work conditions.',
          'Verbally, physically, or sexually harass, threaten, or abuse any Customer, Provider, or TOLO staff member.',
          'Upload fraudulent identification documents, false reviews, or misleading portfolio images.',
          'Reverse-engineer, decompile, crawl, or attempt to compromise the integrity of the Platform, mobile apps, or backend APIs.',
        ]}
      />

      <LegalHeading>7. Quality Disclaimer &amp; Limitation of Liability</LegalHeading>
      <LegalList
        items={[
          <><strong className="text-tolo-text">No Direct Performance Warranty:</strong> While TOLO conducts background verification on Providers, TOLO does not directly perform or supervise the physical work. Services are rendered directly by independent Providers.</>,
          <><strong className="text-tolo-text">Limitation of Damages:</strong> To the maximum extent permitted under Ethiopian law, TOLO Technologies PLC shall not be liable for indirect, incidental, consequential, special, or exemplary damages, property loss, or personal injuries resulting from interactions between Customers and Providers.</>,
          <><strong className="text-tolo-text">Dispute Resolution:</strong> In the event of a quality dispute, Users agree to first utilize TOLO's internal Dispute Resolution &amp; Support team to investigate and mediate the issue.</>,
        ]}
      />

      <LegalHeading>8. Intellectual Property Rights</LegalHeading>
      <LegalText>
        All software code, mobile applications, logos, trademarks ("TOLO", "TOLO Finds", "TOLO
        Finds Pro"), graphics, brand visual identities, database schemas, and content provided on
        the Platform are the exclusive property of TOLO Technologies PLC and protected by
        applicable copyright and trademark laws.
      </LegalText>

      <LegalHeading>9. Account Termination &amp; Suspension</LegalHeading>
      <LegalText>
        TOLO reserves the right, in its sole discretion, to suspend, deactivate, or permanently
        terminate any Customer or Provider account immediately and without prior notice if:
      </LegalText>
      <LegalList
        items={[
          'You breach any provision of these Terms.',
          "A Provider's rating drops below the acceptable quality threshold (e.g. < 3.5 stars) or incurs high cancellation rates.",
          'Fraudulent activity, document falsification, or safety violations are detected.',
        ]}
      />

      <LegalHeading>10. Governing Law &amp; Jurisdiction</LegalHeading>
      <LegalText>
        These Terms shall be governed by, construed, and enforced in accordance with the laws of
        the Federal Democratic Republic of Ethiopia. Any legal action or proceeding arising under
        these Terms shall be subject to the exclusive jurisdiction of the competent courts in
        Addis Ababa, Ethiopia.
      </LegalText>

      <LegalHeading>11. Amendments to Terms</LegalHeading>
      <LegalText>
        TOLO reserves the right to modify or update these Terms at any time. Continued use of the
        Platform following the posting of revised Terms constitutes your acceptance of the
        updated terms.
      </LegalText>

      <LegalHeading>12. Contact Information</LegalHeading>
      <LegalText>
        For legal inquiries, dispute reports, or support regarding these Terms, please contact:
      </LegalText>
      <LegalList
        items={[
          <>
            <strong className="text-tolo-text">Legal &amp; Support Team:</strong>{' '}
            <a href="mailto:legal@tolofinds.com" className="text-tolo-green hover:underline">legal@tolofinds.com</a>{' '}
            /{' '}
            <a href="mailto:support@tolofinds.com" className="text-tolo-green hover:underline">support@tolofinds.com</a>
          </>,
          <><strong className="text-tolo-text">Address:</strong> TOLO Technologies PLC, Bole, Addis Ababa, Ethiopia</>,
          <>
            <strong className="text-tolo-text">Website:</strong>{' '}
            <a href="https://www.tolofinds.com" className="text-tolo-green hover:underline" target="_blank" rel="noopener noreferrer">
              https://www.tolofinds.com
            </a>
          </>,
        ]}
      />
    </LegalLayout>
  );
}