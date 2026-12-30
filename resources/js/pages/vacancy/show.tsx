import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import { Link } from '@inertiajs/react';
import {
  MapPin,
  Clock,
  Briefcase,
  CalendarDays,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mail,
  Lock,
} from 'lucide-react';

interface VacancyDetail {
  id: number;
  title: string;
  slug: string;
  department: string | null;
  location: string;
  type: 'full_time' | 'part_time' | 'contract' | 'internship' | 'remote' | string;
  experience_level: string | null;
  salary_range: string | null;
  short_description: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  posted_at: string | null;
  expires_at: string | null;
  apply_email: string;
  is_open: boolean;
}

interface RelatedVacancy {
  id: number;
  title: string;
  slug: string;
  department: string | null;
  location: string;
  type: string;
  short_description: string;
  posted_at: string | null;
  is_open: boolean;
}

interface Props {
  vacancy: VacancyDetail;
  related: RelatedVacancy[];
}

const TYPE_LABELS: Record<string, string> = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contract: 'Contract',
  internship: 'Internship',
  remote: 'Remote',
};

export default function VacancyShow({ vacancy, related }: Props) {
  const typeLabel = TYPE_LABELS[vacancy.type] ?? vacancy.type;
  const isOpen = vacancy.is_open;

  return (
    <SiteLayout title={`${vacancy.title} — Vacancy`}>
      <PageHero
        eyebrow={vacancy.department ?? 'Careers'}
        title={vacancy.title}
        description={vacancy.short_description}
      />

      <Section>
        <div className="grid lg:grid-cols-3 gap-10 items-start">
          {/* MAIN CONTENT */}
          <div className="lg:col-span-2 space-y-10">
            <div>
              <h2 className="text-2xl font-extrabold text-tolo-text">About the role</h2>
              <div
                className="mt-4 prose prose-sm sm:prose-base max-w-none text-tolo-text-muted leading-relaxed whitespace-pre-line"
                dangerouslySetInnerHTML={{ __html: vacancy.description }}
              />
            </div>

            {vacancy.responsibilities.length > 0 && (
              <div>
                <h2 className="text-2xl font-extrabold text-tolo-text">
                  What you'll do
                </h2>
                <ul className="mt-4 space-y-3">
                  {vacancy.responsibilities.map((item, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-tolo-green shrink-0 mt-0.5" />
                      <span className="text-tolo-text-muted leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {vacancy.requirements.length > 0 && (
              <div>
                <h2 className="text-2xl font-extrabold text-tolo-text">
                  What we're looking for
                </h2>
                <ul className="mt-4 space-y-3">
                  {vacancy.requirements.map((item, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="w-1.5 h-1.5 rounded-full bg-tolo-green mt-2 shrink-0" />
                      <span className="text-tolo-text-muted leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {vacancy.benefits.length > 0 && (
              <div>
                <h2 className="text-2xl font-extrabold text-tolo-text">
                  What we offer
                </h2>
                <ul className="mt-4 space-y-3">
                  {vacancy.benefits.map((item, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-tolo-yellow shrink-0 mt-0.5" />
                      <span className="text-tolo-text-muted leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Apply CTA */}
            {isOpen ? (
              <div className="bg-tolo-green-light border border-tolo-border rounded-2xl p-8">
                <h3 className="text-xl font-extrabold text-tolo-text">
                  Ready to apply?
                </h3>
                <p className="mt-2 text-tolo-text-muted">
                  Click below to fill out the application form and upload your CV. No account
                  needed — anyone can apply. Prefer email? Send your CV and a short cover note to{' '}
                  <a
                    href={`mailto:${vacancy.apply_email}?subject=Application: ${encodeURIComponent(vacancy.title)}`}
                    className="text-tolo-green font-semibold hover:underline"
                  >
                    {vacancy.apply_email}
                  </a>
                  .
                </p>
                <Link
                  href={`/vacancy/${vacancy.slug}/apply`}
                  className="mt-5 inline-flex items-center gap-2 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
                >
                  Apply Online
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="bg-tolo-bg-soft border border-tolo-border rounded-2xl p-8">
                <div className="flex items-center gap-3 mb-2">
                  <Lock className="w-5 h-5 text-tolo-text-muted" />
                  <h3 className="text-xl font-extrabold text-tolo-text">
                    This role is closed
                  </h3>
                </div>
                <p className="text-tolo-text-muted">
                  Applications for this position are no longer being accepted. Browse our other
                  open roles below or email{' '}
                  <a
                    href={`mailto:${vacancy.apply_email}`}
                    className="text-tolo-green font-semibold hover:underline"
                  >
                    {vacancy.apply_email}
                  </a>{' '}
                  to be notified of future openings.
                </p>
              </div>
            )}

            <div>
              <Link
                href="/vacancy"
                className="inline-flex items-center gap-2 text-sm font-semibold text-tolo-green hover:gap-3 transition-all"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to all vacancies
              </Link>
            </div>
          </div>

          {/* SIDEBAR */}
          <aside className="space-y-5 lg:sticky lg:top-28">
            <div className="bg-tolo-surface border border-tolo-border rounded-2xl p-6">
              <h3 className="text-xs uppercase tracking-wider text-tolo-text-muted font-bold mb-4">
                Role Summary
              </h3>
              <ul className="space-y-4 text-sm">
                <SummaryRow
                  icon={<MapPin className="w-4 h-4" />}
                  label="Location"
                  value={vacancy.location}
                />
                <SummaryRow
                  icon={<Clock className="w-4 h-4" />}
                  label="Job Type"
                  value={typeLabel}
                />
                {vacancy.experience_level && (
                  <SummaryRow
                    icon={<Briefcase className="w-4 h-4" />}
                    label="Experience"
                    value={vacancy.experience_level}
                  />
                )}
                {vacancy.salary_range && (
                  <SummaryRow
                    icon={<CalendarDays className="w-4 h-4" />}
                    label="Compensation"
                    value={vacancy.salary_range}
                  />
                )}
                {vacancy.posted_at && (
                  <SummaryRow
                    icon={<CalendarDays className="w-4 h-4" />}
                    label="Posted"
                    value={formatDate(vacancy.posted_at)}
                  />
                )}
                {vacancy.expires_at && (
                  <SummaryRow
                    icon={<CalendarDays className="w-4 h-4" />}
                    label="Apply before"
                    value={formatDate(vacancy.expires_at)}
                  />
                )}
              </ul>

              {isOpen ? (
                <Link
                  href={`/vacancy/${vacancy.slug}/apply`}
                  className="mt-6 block text-center bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-5 py-2.5 rounded-xl transition"
                >
                  Apply for this role
                </Link>
              ) : (
                <div className="mt-6 block text-center bg-tolo-bg-soft border border-tolo-border text-tolo-text-muted font-semibold px-5 py-2.5 rounded-xl cursor-not-allowed">
                  Applications closed
                </div>
              )}
            </div>

            <div className="bg-tolo-surface border border-tolo-border rounded-2xl p-6">
              <h3 className="text-xs uppercase tracking-wider text-tolo-text-muted font-bold mb-3">
                Questions?
              </h3>
              <p className="text-sm text-tolo-text-muted leading-relaxed">
                Reach out to our team and we'll be happy to help.
              </p>
              <Link
                href="/contact"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-tolo-green hover:gap-2.5 transition-all"
              >
                Contact Us
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      </Section>

      {/* RELATED */}
      {related.length > 0 && (
        <Section alt>
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
              Other open roles
            </h2>
            <p className="mt-2 text-tolo-text-muted">
              Explore more opportunities to join the TOLO Finds team.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/vacancy/${r.slug}`}
                className="group block bg-tolo-surface border border-tolo-border rounded-2xl p-6 hover:border-tolo-green hover:shadow-md transition-all"
              >
                {r.department && (
                  <div className="text-xs font-semibold uppercase tracking-wider text-tolo-green mb-2">
                    {r.department}
                  </div>
                )}
                <h3 className="text-lg font-bold text-tolo-text group-hover:text-tolo-green transition-colors">
                  {r.title}
                </h3>
                <p className="mt-2 text-sm text-tolo-text-muted line-clamp-2">
                  {r.short_description}
                </p>
                <div className="mt-4 flex items-center justify-between text-xs text-tolo-text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-tolo-green" />
                    {r.location}
                  </span>
                  <span className="inline-flex items-center gap-1 text-tolo-green font-semibold group-hover:gap-2 transition-all">
                    View
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Section>
      )}
    </SiteLayout>
  );
}

/* ---------------- SUBCOMPONENTS ---------------- */

function SummaryRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <li className="flex items-start gap-3">
      <span className="w-8 h-8 rounded-lg bg-tolo-green-light text-tolo-green flex items-center justify-center shrink-0">
        {icon}
      </span>
      <span>
        <span className="block text-[11px] uppercase tracking-wider text-tolo-text-muted font-semibold">
          {label}
        </span>
        <span className="block text-tolo-text font-medium">{value}</span>
      </span>
    </li>
  );
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}