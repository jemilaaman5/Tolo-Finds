import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import { Link } from '@inertiajs/react';
import {
  Briefcase,
  MapPin,
  Clock,
  ArrowRight,
  Users,
  TrendingUp,
  Building2,
} from 'lucide-react';

interface Vacancy {
  id: number;
  title: string;
  slug: string;
  department: string | null;
  location: string;
  type: 'full_time' | 'part_time' | 'contract' | 'internship' | 'remote' | string;
  experience_level: string | null;
  short_description: string;
  posted_at: string | null;
  is_open: boolean;
}

interface Props {
  vacancies: Vacancy[];
}

const TYPE_LABELS: Record<string, string> = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contract: 'Contract',
  internship: 'Internship',
  remote: 'Remote',
};

export default function VacancyIndex({ vacancies }: Props) {
  const openCount = vacancies.filter((v) => v.is_open).length;

  return (
    <SiteLayout title="Vacancies">
      <PageHero
        eyebrow="Careers"
        title="Join the TOLO Finds Team"
        description="Help us build Ethiopia's most trusted digital marketplace for professional services."
      />

      {/* WHY JOIN US */}
      <Section>
        <div className="grid lg:grid-cols-2 gap-10 items-start">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
              Why work with us
            </h2>
            <p className="mt-4 text-tolo-text-muted leading-relaxed">
              We're a fast-moving team solving real problems on the ground in Ethiopia. Every
              role here has direct impact on how thousands of customers and providers experience
              TOLO Finds every day.
            </p>
            <p className="mt-4 text-tolo-text-muted leading-relaxed">
              We invest in our people — competitive pay, real ownership, and a culture where
              good ideas win regardless of title.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="#open-roles"
                className="inline-block bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-5 py-2.5 rounded-xl transition"
              >
                View Open Roles
              </Link>
              <Link
                href="/contact"
                className="inline-block border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-5 py-2.5 rounded-xl transition"
              >
                Contact Us
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <StatCard value="8+" label="Service Categories" />
            <StatCard value="15+" label="Verified Providers" />
            <StatCard value="4.8" label="Average Rating" />
            <StatCard value="24/7" label="Customer Support" />
          </div>
        </div>
      </Section>

      {/* PERKS */}
      <Section alt>
        <div className="mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            What you'll get
          </h2>
          <p className="mt-3 text-tolo-text-muted max-w-2xl">
            The benefits of building something meaningful with a team that has your back.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <PerkCard
            icon={<TrendingUp className="w-5 h-5" />}
            title="Growth"
            desc="Real ownership and a clear path to grow with the company."
          />
          <PerkCard
            icon={<Users className="w-5 h-5" />}
            title="Great Team"
            desc="Work with smart, kind people who care about the mission."
          />
          <PerkCard
            icon={<Building2 className="w-5 h-5" />}
            title="Modern Office"
            desc="A comfortable workspace in Bole, Addis Ababa — plus hybrid options."
          />
          <PerkCard
            icon={<Briefcase className="w-5 h-5" />}
            title="Meaningful Work"
            desc="Build products that create real income for providers across Ethiopia."
          />
        </div>
      </Section>

      {/* OPEN ROLES */}
      <Section>
        <div id="open-roles" className="mb-10">
          <div className="text-xs uppercase tracking-wider text-tolo-green font-bold mb-3">
            Open Roles
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            Current openings
          </h2>
          <p className="mt-3 text-tolo-text-muted max-w-2xl">
            {openCount > 0
              ? `We're hiring for ${openCount} role${openCount === 1 ? '' : 's'}. Find your fit below and apply online — no account needed.`
              : "We don't have any open roles right now — but we're always happy to hear from great people."}
          </p>
        </div>

        {vacancies.length === 0 ? (
          <div className="bg-tolo-surface border border-tolo-border rounded-2xl p-10 text-center">
            <Briefcase className="w-10 h-10 text-tolo-green mx-auto mb-4" />
            <h3 className="text-lg font-bold text-tolo-text">No open roles right now</h3>
            <p className="mt-2 text-sm text-tolo-text-muted max-w-md mx-auto">
              Send us your CV at{' '}
              <a
                href="mailto:careers@tolofinds.com"
                className="text-tolo-green font-semibold hover:underline"
              >
                careers@tolofinds.com
              </a>{' '}
              and we'll reach out when something matches.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {vacancies.map((v) => (
              <VacancyCard key={v.id} vacancy={v} />
            ))}
          </div>
        )}
      </Section>

      {/* CTA */}
      <Section alt>
        <div className="text-center max-w-3xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            Don't see your role?
          </h2>
          <p className="mt-4 text-tolo-text-muted">
            We're always interested in meeting exceptional people. Send us a note and tell us
            what you'd love to build with us.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="mailto:careers@tolofinds.com"
              className="inline-block bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
            >
              Email Careers
            </a>
            <Link
              href="/about"
              className="inline-block border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-6 py-3 rounded-xl transition"
            >
              Learn About Us
            </Link>
          </div>
        </div>
      </Section>
    </SiteLayout>
  );
}

/* ---------------- SUBCOMPONENTS ---------------- */

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <div className="bg-tolo-surface border border-tolo-border rounded-2xl p-5 text-center">
      <div className="text-3xl font-extrabold text-tolo-green">{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wider text-tolo-text-muted font-semibold">
        {label}
      </div>
    </div>
  );
}

function PerkCard({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="bg-tolo-surface border border-tolo-border rounded-2xl p-6 hover:border-tolo-green transition h-full">
      <div className="w-10 h-10 rounded-xl bg-tolo-green-light text-tolo-green flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-bold text-tolo-text text-lg">{title}</h3>
      <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed">{desc}</p>
    </div>
  );
}

function VacancyCard({ vacancy }: { vacancy: Vacancy }) {
  const typeLabel = TYPE_LABELS[vacancy.type] ?? vacancy.type;
  const isOpen = vacancy.is_open;

  return (
    <div className="group bg-tolo-surface border border-tolo-border rounded-2xl p-6 hover:border-tolo-green hover:shadow-md transition-all duration-300">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {vacancy.department && (
              <span className="text-xs font-semibold uppercase tracking-wider text-tolo-green">
                {vacancy.department}
              </span>
            )}
            {vacancy.experience_level && (
              <span className="text-xs text-tolo-text-muted">
                · {vacancy.experience_level}
              </span>
            )}
            {!isOpen && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                Closed
              </span>
            )}
          </div>

          <Link
            href={`/vacancy/${vacancy.slug}`}
            className="block"
          >
            <h3 className="text-lg sm:text-xl font-bold text-tolo-text hover:text-tolo-green transition-colors">
              {vacancy.title}
            </h3>
          </Link>

          <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed line-clamp-2">
            {vacancy.short_description}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-tolo-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-tolo-green" />
              {vacancy.location}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-tolo-green" />
              {typeLabel}
            </span>
            {vacancy.posted_at && (
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-tolo-green" />
                Posted {formatDate(vacancy.posted_at)}
              </span>
            )}
          </div>
        </div>

        <div className="shrink-0 self-start flex flex-col gap-2 items-stretch sm:items-end">
          {isOpen ? (
            <Link
              href={`/vacancy/${vacancy.slug}/apply`}
              className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-white bg-tolo-green hover:bg-tolo-green-dark px-4 py-2 rounded-lg transition"
            >
              Apply
            </Link>
          ) : (
            <span className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-tolo-text-muted bg-tolo-bg-soft border border-tolo-border px-4 py-2 rounded-lg cursor-not-allowed">
              Closed
            </span>
          )}

          <Link
            href={`/vacancy/${vacancy.slug}`}
            className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-tolo-green hover:gap-2.5 transition-all"
          >
            View role
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </div>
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