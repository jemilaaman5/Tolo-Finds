import LegalLayout, { LegalHeading, LegalText, LegalList } from '@/components/legal-layout';
import ManageCookiesButton from '@/components/manage-cookies-button';

export default function CookiePolicy() {
  return (
    <LegalLayout
      title="Cookie Policy"
      description="What cookies we use, why, and how you can control them."
      lastUpdated="January 1, 2026"
    >
      <LegalHeading>1. What Are Cookies</LegalHeading>
      <LegalText>
        Cookies are small text files stored on your device when you visit a website. They help
        the site remember your actions and preferences over time. We also use similar
        technologies such as local storage.
      </LegalText>

      <LegalHeading>2. Categories We Use</LegalHeading>
      <LegalList
        items={[
          'Strictly Necessary — required for authentication, security, and core functionality. Cannot be disabled.',
          'Preferences — remember your theme, language, and layout choices.',
          'Analytics — help us understand how the Platform is used so we can improve it.',
          'Marketing — used to measure and personalize promotional campaigns.',
        ]}
      />

      <LegalHeading>3. Specific Cookies</LegalHeading>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border border-tolo-border rounded-xl overflow-hidden">
          <thead className="bg-tolo-bg-soft text-tolo-text">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Name</th>
              <th className="text-left px-4 py-3 font-semibold">Category</th>
              <th className="text-left px-4 py-3 font-semibold">Purpose</th>
              <th className="text-left px-4 py-3 font-semibold">Duration</th>
            </tr>
          </thead>
          <tbody className="text-tolo-text-muted">
            <tr className="border-t border-tolo-border">
              <td className="px-4 py-3 font-mono text-xs">tolo_session</td>
              <td className="px-4 py-3">Necessary</td>
              <td className="px-4 py-3">Authenticates your session.</td>
              <td className="px-4 py-3">Session</td>
            </tr>
            <tr className="border-t border-tolo-border">
              <td className="px-4 py-3 font-mono text-xs">XSRF-TOKEN</td>
              <td className="px-4 py-3">Necessary</td>
              <td className="px-4 py-3">Protects against cross-site request forgery.</td>
              <td className="px-4 py-3">2 hours</td>
            </tr>
            <tr className="border-t border-tolo-border">
              <td className="px-4 py-3 font-mono text-xs">appearance</td>
              <td className="px-4 py-3">Preferences</td>
              <td className="px-4 py-3">Remembers your light/dark theme.</td>
              <td className="px-4 py-3">1 year</td>
            </tr>
            <tr className="border-t border-tolo-border">
              <td className="px-4 py-3 font-mono text-xs">tolo_cookie_consent</td>
              <td className="px-4 py-3">Necessary</td>
              <td className="px-4 py-3">Stores your cookie choices.</td>
              <td className="px-4 py-3">1 year</td>
            </tr>
            <tr className="border-t border-tolo-border">
              <td className="px-4 py-3 font-mono text-xs">_ga, _gid</td>
              <td className="px-4 py-3">Analytics</td>
              <td className="px-4 py-3">Google Analytics — usage statistics.</td>
              <td className="px-4 py-3">Up to 2 years</td>
            </tr>
          </tbody>
        </table>
      </div>

      <LegalHeading>4. Managing Your Preferences</LegalHeading>
      <LegalText>
        You can change your choices at any time using the button below, or via the "Manage
        Cookies" link in the footer.
      </LegalText>
      <div className="pt-2">
        <ManageCookiesButton className="inline-flex items-center bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold text-sm px-5 py-2.5 rounded-lg transition" />
      </div>

      <LegalHeading>5. Browser Controls</LegalHeading>
      <LegalText>
        Most browsers let you block or delete cookies via their settings. Blocking strictly
        necessary cookies may prevent parts of the Platform from working.
      </LegalText>

      <LegalHeading>6. Contact</LegalHeading>
      <LegalText>
        Questions: <span className="text-tolo-text font-semibold">privacy@tolofinds.com</span>.
      </LegalText>
    </LegalLayout>
  );
}