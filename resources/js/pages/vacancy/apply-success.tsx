import SiteLayout from '@/layouts/site-layout';
import Section from '@/components/section';
import { Link } from '@inertiajs/react';
import { CheckCircle2, ArrowRight } from 'lucide-react';

export default function ApplySuccess({ vacancy }: { vacancy: { title: string; slug: string } }) {
  return (
    <SiteLayout title="Application Received">
      <Section>
        <div className="max-w-xl mx-auto text-center py-12">
          <div className="w-16 h-16 rounded-full bg-tolo-green-light text-tolo-green flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-extrabold text-tolo-text">Application received</h1>
          <p className="mt-4 text-tolo-text-muted leading-relaxed">
            Thanks for applying for <strong>{vacancy.title}</strong>. Our team will review
            your application and get back to you if there's a fit.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/vacancy"
              className="inline-block bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
            >
              Browse other roles
            </Link>
            <Link
              href="/"
              className="inline-block border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-6 py-3 rounded-xl transition"
            >
              Back to home
            </Link>
          </div>
        </div>
      </Section>
    </SiteLayout>
  );
}