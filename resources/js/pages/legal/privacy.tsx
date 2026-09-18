import LegalLayout, { LegalHeading, LegalText, LegalList } from '@/components/legal-layout';

export default function Privacy() {
  return (
    <LegalLayout
      title="Privacy Policy"
      description="How TOLO Finds and TOLO Finds Pro collect, use, and protect your personal information."
      lastUpdated="August 7, 2026"
    >
      <LegalText>
        <strong className="text-tolo-text">Effective Date:</strong> August 7, 2026
        <br />
        <strong className="text-tolo-text">Application(s):</strong> TOLO Finds (Customer App) &amp; TOLO Finds Pro (Service Provider App)
        <br />
        <strong className="text-tolo-text">Entity:</strong> TOLO Technologies PLC / TOLO Finds ("TOLO", "we", "us", or "our")
      </LegalText>

      <LegalHeading>1. Introduction</LegalHeading>
      <LegalText>
        TOLO operates a digital marketplace connecting individual and corporate customers
        ("Customers") with verified local service professionals ("Providers") through our
        Android and iOS mobile applications and web platform (collectively, the "Platform").
      </LegalText>
      <LegalText>
        This Privacy Policy explains how we collect, use, disclose, store, and protect your
        personal information when you access or use our Platform. By accessing or using TOLO
        Finds or TOLO Finds Pro, you agree to the collection and use of your information in
        accordance with this Privacy Policy.
      </LegalText>

      <LegalHeading>2. Information We Collect</LegalHeading>
      <LegalText>
        We collect information directly from you, automatically from your device, and from
        third-party verification sources.
      </LegalText>

      <h3 className="text-base font-bold text-tolo-text pt-2">
        A. Personal Information You Provide
      </h3>
      <LegalList
        items={[
          <><strong className="text-tolo-text">Account Registration:</strong> Full name, phone number, email address, profile picture/avatar, preferred language, and account PIN.</>,
          <><strong className="text-tolo-text">Provider Identity &amp; Verification Data:</strong> Government-issued National ID (Fayda / Resident ID), Passport, trade licenses, certifications, police clearance certificates, business registry documents, and bank/mobile money account details.</>,
          <><strong className="text-tolo-text">Service &amp; Order Information:</strong> Service requests, addresses, scheduling preferences, job descriptions, photos/videos of work sites, and chat/voice messages exchanged on the Platform.</>,
          <><strong className="text-tolo-text">Ratings &amp; Reviews:</strong> Feedback, ratings, comments, and survey responses.</>,
        ]}
      />

      <h3 className="text-base font-bold text-tolo-text pt-2">
        B. Automatically Collected Information &amp; Device Data
      </h3>
      <LegalList
        items={[
          <><strong className="text-tolo-text">Geolocation Data:</strong> Precise background and foreground GPS location data from Customers and Providers to enable distance calculation, job dispatching, live navigation, and service delivery verification.</>,
          <><strong className="text-tolo-text">Device &amp; Usage Details:</strong> Device model, operating system version, unique device identifiers (Android ID, Advertising ID), IP address, app log events, crash reports, and performance metrics.</>,
          <><strong className="text-tolo-text">Communication Records:</strong> In-app chat messages, audio messages, call duration, and notification delivery receipts.</>,
        ]}
      />

      <LegalHeading>3. How We Use Your Information</LegalHeading>
      <LegalText>
        We use the collected information for the following legitimate business purposes:
      </LegalText>
      <LegalList
        items={[
          <><strong className="text-tolo-text">Service Delivery &amp; Order Fulfilling:</strong> Connecting Customers with nearby qualified Providers based on geographic proximity. Processing instant 45-second job dispatches, appointments, and service orders.</>,
          <><strong className="text-tolo-text">Account Security &amp; Verification:</strong> Verifying phone numbers via SMS OTP and email addresses via Email OTP. Performing KYC (Know Your Customer) identity and background checks on Providers.</>,
          <><strong className="text-tolo-text">Payments &amp; Wallet Operations:</strong> Calculating platform commission fees (10%), tracking Provider wallet balances (ETB), processing subscription billing, and managing customer invoices.</>,
          <><strong className="text-tolo-text">Platform Analytics &amp; Service Improvement:</strong> Monitoring service completion rates, Provider ratings, customer satisfaction scores, and platform stability.</>,
          <><strong className="text-tolo-text">Marketing &amp; Communications:</strong> Sending transactional push notifications, SMS job alerts, promotional updates, and customer support communications.</>,
        ]}
      />

      <LegalHeading>4. How We Share &amp; Disclose Information</LegalHeading>
      <LegalText>
        We respect your privacy and only share data under the following circumstances:
      </LegalText>
      <LegalList
        items={[
          <><strong className="text-tolo-text">Between Customer and Provider:</strong> When a service order is initiated or accepted, necessary details (name, service location, phone number, and job details) are shared between the Customer and Provider to facilitate job completion.</>,
          <><strong className="text-tolo-text">Service Providers &amp; Vendor Partners:</strong> We share data with trusted third-party service providers who assist our operations (e.g., SMS gateways such as SMSEthiopia, push notification services via Firebase Cloud Messaging, map services via Mapbox/Geoapify, and cloud host infrastructure).</>,
          <><strong className="text-tolo-text">Legal Compliance &amp; Protection:</strong> We may disclose your information if required by Ethiopian law, court orders, law enforcement requests, or to enforce our Terms &amp; Conditions and protect the safety and rights of TOLO users.</>,
          <><strong className="text-tolo-text">Business Transfers:</strong> In the event of a merger, acquisition, re-organization, or sale of assets, user data may be transferred as part of business assets.</>,
        ]}
      />

      <LegalHeading>5. Background &amp; Foreground Geolocation Usage</LegalHeading>
      <LegalText>
        TOLO Finds and TOLO Finds Pro collect location data as follows:
      </LegalText>
      <LegalList
        items={[
          <><strong className="text-tolo-text">Providers:</strong> Background location tracking is collected when the Provider sets their status to "Online" to dispatch nearby instant job requests and provide live arrival tracking to Customers. Providers can disable location tracking at any time by toggling their status to "Offline".</>,
          <><strong className="text-tolo-text">Customers:</strong> Foreground location tracking is used to autodetect address locations for service delivery requests.</>,
        ]}
      />

      <LegalHeading>6. Data Security &amp; Storage</LegalHeading>
      <LegalText>
        We implement industry-standard technical and organizational security measures to protect
        your data against unauthorized access, loss, alteration, or misuse:
      </LegalText>
      <LegalList
        items={[
          'Data in transit is encrypted using Secure Sockets Layer / Transport Layer Security (SSL/TLS / HTTPS).',
          'Account PINs and verification credentials are encrypted using SHA-256 / bcrypt cryptographic hashing.',
          'Access to Provider identity verification documents is restricted strictly to authorized compliance administrators.',
        ]}
      />

      <LegalHeading>7. Data Retention &amp; Account Deletion</LegalHeading>
      <LegalList
        items={[
          <><strong className="text-tolo-text">Retention:</strong> We retain personal data for as long as your account remains active or as needed to comply with legal, tax, and regulatory requirements in Ethiopia.</>,
          <><strong className="text-tolo-text">Account Deletion:</strong> You have the right to request deletion of your TOLO account and associated personal data at any time through the App Settings or by contacting <a href="mailto:privacy@tolofinds.com" className="text-tolo-green hover:underline">privacy@tolofinds.com</a>. Upon account deletion request, your personal profile data will be permanently anonymized or erased within 30 days, except records required by law for financial accounting.</>,
        ]}
      />

      <LegalHeading>8. Children's Privacy</LegalHeading>
      <LegalText>
        TOLO is strictly intended for individuals who are at least 18 years of age. We do not
        knowingly collect or solicit personal information from minors under the age of 18. If we
        become aware that a minor has created an account, we will immediately terminate the
        account and erase their data.
      </LegalText>

      <LegalHeading>9. Changes to This Privacy Policy</LegalHeading>
      <LegalText>
        We may update our Privacy Policy periodically. We will notify you of any material changes
        by posting the updated Privacy Policy within the App and updating the "Last Updated" date
        at the top of this document.
      </LegalText>

      <LegalHeading>10. Contact Us</LegalHeading>
      <LegalText>
        If you have questions, concerns, or requests regarding this Privacy Policy, please
        contact us at:
      </LegalText>
      <LegalList
        items={[
          <>
            <strong className="text-tolo-text">Email:</strong>{' '}
            <a href="mailto:privacy@tolofinds.com" className="text-tolo-green hover:underline">privacy@tolofinds.com</a>{' '}
            /{' '}
            <a href="mailto:support@tolofinds.com" className="text-tolo-green hover:underline">support@tolofinds.com</a>
          </>,
          <>
            <strong className="text-tolo-text">Website:</strong>{' '}
            <a href="https://www.tolofinds.com" className="text-tolo-green hover:underline" target="_blank" rel="noopener noreferrer">
              https://www.tolofinds.com
            </a>
          </>,
          <><strong className="text-tolo-text">Head Office:</strong> Bole, Addis Ababa, Ethiopia</>,
        ]}
      />
    </LegalLayout>
  );
}