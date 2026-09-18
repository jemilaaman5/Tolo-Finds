import LegalLayout, { LegalHeading, LegalText, LegalList } from '@/components/legal-layout';

export default function Disclaimer() {
  return (
    <LegalLayout
      title="Disclaimer"
      description="Important notices about the nature of TOLO Finds' services and the limits of our liability."
      lastUpdated="August 7, 2026"
    >
      <LegalText>
        <strong className="text-tolo-text">Effective Date:</strong> August 7, 2026
        <br />
        <strong className="text-tolo-text">Application(s):</strong> TOLO Finds (Customer App) &amp; TOLO Finds Pro (Service Provider App)
        <br />
        <strong className="text-tolo-text">Entity:</strong> TOLO Technologies PLC / TOLO Finds ("TOLO", "we", "us", or "our")
      </LegalText>

      <LegalText>
        This Disclaimer supplements our <a href="/legal/terms" className="text-tolo-green hover:underline">Terms &amp; Conditions</a> and{' '}
        <a href="/legal/privacy" className="text-tolo-green hover:underline">Privacy Policy</a>. In case of conflict, the Terms &amp; Conditions prevail.
      </LegalText>

      <LegalHeading>1. Marketplace Role — No Direct Service Provision</LegalHeading>
      <LegalText>
        TOLO operates a digital marketplace technology platform that connects independent local
        service professionals ("Providers") with individual or business clients seeking local
        services ("Customers"). TOLO does not perform local services — including but not limited
        to plumbing, electrical work, cleaning, moving, repair, or construction — directly.
      </LegalText>
      <LegalText>
        TOLO's sole role is to facilitate the matchmaking, communication, location dispatching,
        and transaction settlement between Users. Any service contract formed through the
        Platform is between the Customer and the Provider only.
      </LegalText>

      <LegalHeading>2. Independent Contractor Relationship</LegalHeading>
      <LegalText>
        Providers on TOLO Finds are independent contractors and not employees, agents,
        joint-venturers, or partners of TOLO. Providers exercise complete discretion over when,
        where, and how long they work. TOLO does not supervise, direct, or control the manner or
        quality of the services they provide.
      </LegalText>

      <LegalHeading>3. Verification Is Not Endorsement</LegalHeading>
      <LegalText>
        TOLO conducts identity and background verification on Providers before listing, and may
        grant a "TOLO Verified Pro" badge based on compliance reviews, customer ratings, and
        document authenticity. However:
      </LegalText>
      <LegalList
        items={[
          'Verification confirms that a Provider has submitted valid identification and, where required, trade licenses or certifications.',
          'Verification does not constitute an endorsement, warranty, or guarantee of the quality, safety, legality, or outcome of any service.',
          'Badges may be granted, suspended, or revoked at TOLO\'s sole discretion.',
          'Customers are encouraged to review ratings, communicate clearly, and conduct their own due diligence before engaging any Provider.',
        ]}
      />

      <LegalHeading>4. No Direct Performance Warranty</LegalHeading>
      <LegalText>
        While TOLO conducts background verification on Providers, TOLO does not directly perform
        or supervise the physical work. All services are rendered directly by independent
        Providers. Any warranty, representation, or commitment regarding the outcome of a
        service is made by the Provider alone and not by TOLO.
      </LegalText>

      <LegalHeading>5. Limitation of Liability</LegalHeading>
      <LegalText>
        To the maximum extent permitted under the laws of the Federal Democratic Republic of
        Ethiopia, TOLO Technologies PLC shall not be liable for:
      </LegalText>
      <LegalList
        items={[
          'Indirect, incidental, consequential, special, or exemplary damages of any kind.',
          'Property loss, damage, or personal injuries resulting from interactions between Customers and Providers.',
          'Loss of profits, revenue, data, or business opportunity arising from use of the Platform.',
          'Service quality, delays, cancellations, or no-shows by independent Providers.',
          'Any unauthorized access to or alteration of your transmissions or data, unless caused by TOLO\'s gross negligence or willful misconduct.',
        ]}
      />

      <LegalHeading>6. Information Accuracy</LegalHeading>
      <LegalText>
        While we strive to keep the Platform's content accurate and current, TOLO makes no
        warranties regarding the completeness, reliability, accuracy, or timeliness of any
        information provided — including Provider profiles, ratings, reviews, availability,
        pricing, or service descriptions. Information may be updated, corrected, or removed at
        any time without notice.
      </LegalText>

      <LegalHeading>7. Platform Availability</LegalHeading>
      <LegalText>
        TOLO does not guarantee uninterrupted, error-free, or secure operation of the Platform.
        Access may be suspended, restricted, or terminated for maintenance, upgrades, security,
        or regulatory reasons. TOLO is not liable for any loss arising from such interruptions.
      </LegalText>

      <LegalHeading>8. External Links &amp; Third-Party Services</LegalHeading>
      <LegalText>
        The Platform may contain links to third-party websites, payment processors, or service
        providers. TOLO is not responsible for the content, privacy practices, security, or
        availability of those third-party services. Your use of them is governed by their own
        terms and policies.
      </LegalText>

      <LegalHeading>9. Dispute Resolution</LegalHeading>
      <LegalText>
        In the event of a quality dispute, Users agree to first utilize TOLO's internal Dispute
        Resolution &amp; Support team to investigate and mediate the issue before pursuing any
        external legal action.
      </LegalText>

      <LegalHeading>10. Governing Law</LegalHeading>
      <LegalText>
        This Disclaimer is governed by, construed, and enforced in accordance with the laws of
        the Federal Democratic Republic of Ethiopia. Any legal action or proceeding arising under
        or related to this Disclaimer shall be subject to the exclusive jurisdiction of the
        competent courts in Addis Ababa, Ethiopia.
      </LegalText>

      <LegalHeading>11. Contact</LegalHeading>
      <LegalText>
        For questions about this Disclaimer, please contact our Legal &amp; Support team:
      </LegalText>
      <LegalList
        items={[
          <>
            <strong className="text-tolo-text">Email:</strong>{' '}
            <a href="mailto:legal@tolofinds.com" className="text-tolo-green hover:underline">legal@tolofinds.com</a>{' '}
            /{' '}
            <a href="mailto:support@tolofinds.com" className="text-tolo-green hover:underline">support@tolofinds.com</a>
          </>,
          <>
            <strong className="text-tolo-text">Website:</strong>{' '}
            <a href="https://www.tolofinds.com" className="text-tolo-green hover:underline" target="_blank" rel="noopener noreferrer">
              https://www.tolofinds.com
            </a>
          </>,
          <><strong className="text-tolo-text">Head Office:</strong> TOLO Technologies PLC, Bole, Addis Ababa, Ethiopia</>,
        ]}
      />
    </LegalLayout>
  );
}