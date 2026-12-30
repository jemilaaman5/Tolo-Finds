import SiteLayout from '@/layouts/site-layout';
import PageHero from '@/components/page-hero';
import Section from '@/components/section';
import { Link } from '@inertiajs/react';

export default function About() {
  return (
    <SiteLayout title="About Us">
      <PageHero
        eyebrow="About"
        title="About TOLO Finds"
        description="Connecting Ethiopians with trusted local service providers — one booking at a time."
      />

      {/* WHO WE ARE */}
      <Section>
        <div className="grid lg:grid-cols-2 gap-10 items-start">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
              Who we are
            </h2>
            <p className="mt-4 text-tolo-text-muted leading-relaxed">
              TOLO Finds exists to make finding reliable local help effortless. We verify every
              provider, standardize pricing, and give customers the confidence to book in
              seconds. Headquartered in Bole, Addis Ababa, we serve customers and providers across Addis Ababa, with more Ethiopian cities coming soon.
            </p>
            <p className="mt-4 text-tolo-text-muted leading-relaxed">
              From beauty and home care to repair, cleaning, logistics, and education — our
              marketplace brings 12 core service categories into one trusted platform.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/services"
                className="inline-block bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-5 py-2.5 rounded-xl transition"
              >
                Explore Services
              </Link>
              <Link
                href="/providers/register"
                className="inline-block border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-5 py-2.5 rounded-xl transition"
              >
                Become a Provider
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <StatCard value="8" label="Service Categories" />
            <StatCard value="15+" label="Verified Providers" />
            <StatCard value="4.8" label="Average Rating" />
            <StatCard value="24/7" label="Call Center 4141" />
          </div>
        </div>
      </Section>

      {/* VISION */}
      <Section alt>
        <div className="max-w-4xl">
          <div className="text-xs uppercase tracking-wider text-tolo-green font-bold mb-3">
            Our Vision
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text leading-snug">
            To become Ethiopia's most trusted and innovative digital marketplace for
            professional services.
          </h2>
          <p className="mt-5 text-lg text-tolo-text-muted leading-relaxed">
            We aim to empower communities through technology while expanding our platform across
            East Africa.
          </p>
        </div>
      </Section>
      {/* MISSION */}
      <Section>
        <div className="max-w-4xl">
          <div className="text-xs uppercase tracking-wider text-tolo-yellow font-bold mb-3">
            Our Mission
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text leading-snug">
            Simplify access to reliable professional services.
          </h2>
          <p className="mt-5 text-lg text-tolo-text-muted leading-relaxed">
            TOLO Finds mission is to connect customers with verified service providers through
            secure digital technology. This mission is built on a set of operating principles we
            hold ourselves to every day:
          </p>

          <ul className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
            {[
              'Customer excellence',
              'Sustainable employment',
              'Digital entrepreneurship',
              'Transparency',
              'Accountability',
              'Service quality improvement',
            ].map((item) => (
              <li key={item} className="flex items-baseline gap-3">
                <span className="w-1.5 h-1.5 rounded-full bg-tolo-green mt-2 shrink-0" />
                <span className="text-tolo-text">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* VALUES */}
      <Section alt>
        <div className="mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">Our Values</h2>
          <p className="mt-3 text-tolo-text-muted max-w-2xl">
            The principles that guide every decision we make as a team and as a platform.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <ValueCard
            title="Trust"
            desc="We earn it every day through verification, transparency, and dependable service."
          />
          <ValueCard
            title="Customer First"
            desc="Every feature and policy starts with what's best for our users."
          />
          <ValueCard
            title="Innovation"
            desc="We use technology thoughtfully to solve real problems on the ground."
          />
          <ValueCard
            title="Integrity"
            desc="We do what's right, even when it's not the easiest path."
          />
          <ValueCard
            title="Quality"
            desc="We set high standards for providers and hold ourselves to the same."
          />
          <ValueCard
            title="Collaboration"
            desc="We grow together with customers, providers, and partners."
          />
          <ValueCard
            title="Inclusiveness"
            desc="Opportunity for everyone, everywhere we operate."
          />
          <ValueCard
            title="Sustainability"
            desc="Building for the long term — economically, socially, and environmentally."
          />
        </div>
      </Section>

      {/* COMMITMENT */}
      <Section>
        <div className="bg-tolo-green-light border border-tolo-border rounded-2xl p-8 sm:p-12">
          <div className="max-w-3xl">
            <div className="text-xs uppercase tracking-wider text-tolo-green font-bold mb-3">
              Our Commitment
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
              Built for the long term
            </h2>
            <p className="mt-5 text-tolo-text leading-relaxed">
              We are building TOLO Finds for the long term — investing in verification, customer
              support, and platform stability so both sides of the marketplace can rely on us.
            </p>
            <p className="mt-4 text-tolo-text leading-relaxed">
              We listen to feedback from customers and providers and improve the platform based
              on real needs on the ground in Ethiopia.
            </p>
          </div>
        </div>
      </Section>

      {/* CTA */}
      <Section alt>
        <div className="text-center max-w-3xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
            Join us in building trusted services across Ethiopia
          </h2>
          <p className="mt-4 text-tolo-text-muted">
            Whether you're looking for help or offering it, TOLO Finds is the platform built for
            you.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/services"
              className="inline-block bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
            >
              Find a Service
            </Link>
            <Link
              href="/providers/register"
              className="inline-block border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-6 py-3 rounded-xl transition"
            >
              Become a Provider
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

function ValueCard({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="bg-tolo-surface border border-tolo-border rounded-2xl p-6 hover:border-tolo-green transition h-full">
      <h3 className="font-bold text-tolo-text text-lg">{title}</h3>
      <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed">{desc}</p>
    </div>
  );
}