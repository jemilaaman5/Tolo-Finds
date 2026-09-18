import SiteLayout from '@/layouts/site-layout';
import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { FEATURED_CATEGORIES } from '@/data/categories';

export default function Welcome() {
  return (
    <SiteLayout title="Find Trusted Local Services in Ethiopia">
      <Hero />
      <FeaturedCategories />
      <HowItWorks />
      <Testimonials />
      <CTASection />
    </SiteLayout>
  );
}
/* ---------------- HERO ---------------- */
function Hero() {
  const [query, setQuery] = useState('');

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-tolo-green-light to-tolo-bg">
      {/* Background Image */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/images/addis.jpg')" }}
        aria-hidden="true"
      />
      {/* Overlay for readability */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-tolo-green-light/90 to-tolo-bg/95"
        aria-hidden="true"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-tolo-surface border border-tolo-border text-xs font-semibold text-tolo-green mb-5">
            Trusted across Ethiopia
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-tolo-text leading-tight">
            Find Trusted. <span className="text-tolo-green">Book Easily.</span>{' '}
            <span className="text-tolo-yellow">Get It Done.</span>
          </h1>
          <p className="mt-6 text-lg text-tolo-text-muted max-w-2xl">
            Discover verified local service providers in Addis Ababa and across Ethiopia — all in one place.
          </p>

          <form
            onSubmit={e => {
              e.preventDefault();
              window.location.href = `/services?q=${encodeURIComponent(query)}`;
            }}
            className="mt-8 flex flex-col sm:flex-row gap-3 bg-tolo-surface rounded-2xl p-2 border border-tolo-border shadow-sm max-w-2xl"
          >
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="What service do you need? (e.g., Plumber, Cleaner)"
              className="flex-1 px-4 py-3 rounded-xl outline-none text-tolo-text placeholder-tolo-text-muted bg-transparent"
            />
            <button
              type="submit"
              className="bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition flex items-center justify-center gap-2"
            >
              Find a Service
            </button>
          </form>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link
              href="/providers/register"
              className="text-sm font-semibold text-tolo-text hover:text-tolo-green underline underline-offset-4"
            >
              Become a Provider →
            </Link>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-tolo-text-muted">
              <span>500+ Verified Providers</span>
              <span>4.8 Average Rating</span>
              <span>Serving All of Ethiopia</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- FEATURED CATEGORIES ---------------- */
function FeaturedCategories() {
  return (
    <section className="py-16 lg:py-20 bg-tolo-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
            Explore Our Core Services
          </h2>
          <p className="mt-3 text-tolo-text-muted">
            Professional help for every corner of your home, office, and daily life.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURED_CATEGORIES.map(cat => (
            <Link
              key={cat.slug}
              href={`/services/${cat.slug}`}
              className="group bg-tolo-bg-soft border border-tolo-border rounded-2xl p-6 hover:border-tolo-green hover:shadow-lg hover:-translate-y-1 transition-all"
            >
              <div className="text-4xl mb-4">{cat.icon}</div>
              <h3 className="font-bold text-lg text-tolo-text group-hover:text-tolo-green">
                {cat.name}
              </h3>
              <p className="mt-2 text-sm text-tolo-text-muted leading-relaxed">{cat.description}</p>
              <span className="inline-block mt-4 text-sm font-semibold text-tolo-green">
                Browse →
              </span>
            </Link>
          ))}
        </div>

        <div className="text-center mt-10">
          <Link
            href="/services"
            className="inline-block border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-6 py-3 rounded-xl transition"
          >
            View All 12 Categories
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ---------------- HOW IT WORKS ---------------- */
const STEPS = [
  {
    n: '1',
    title: 'Search & Compare',
    desc: 'Enter your requirement and browse through profiles of verified local experts.',
  },
  {
    n: '2',
    title: 'Book with Confidence',
    desc: 'Review ratings, clear pricing, and book your service instantly.',
  },
  {
    n: '3',
    title: 'Get It Done',
    desc: 'Sit back while professional service providers handle the job safely and efficiently.',
  },
];

function HowItWorks() {
  return (
    <section className="py-16 lg:py-20 bg-tolo-green-light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
            How TOLO Finds Works
          </h2>
          <p className="mt-3 text-tolo-text-muted">Getting trusted help in three simple steps.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {STEPS.map(s => (
            <div key={s.n} className="bg-tolo-surface rounded-2xl p-8 border border-tolo-border shadow-sm">
              <div className="w-14 h-14 rounded-full bg-tolo-green text-white text-xl font-extrabold flex items-center justify-center mb-5">
                {s.n}
              </div>
              <h3 className="font-bold text-xl text-tolo-text">{s.title}</h3>
              <p className="mt-3 text-sm text-tolo-text-muted leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>

        <div className="text-center mt-12">
          <Link
            href="/guides/how-it-works"
            className="inline-block bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
          >
            Learn More
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ---------------- TESTIMONIALS ---------------- */
const TESTIMONIALS = [
  {
    name: 'Hanna T.',
    role: 'Homeowner, Bole',
    quote:
      'Booked a cleaner in under 5 minutes. Professional, on-time, and fairly priced. TOLO Finds is a game changer.',
  },
  {
    name: 'Dawit K.',
    role: 'Office Manager, Kazanchis',
    quote:
      'We use TOLO Finds for our office maintenance. Vetted providers and instant booking save us hours every week.',
  },
  {
    name: 'Sara M.',
    role: 'New Resident, Addis Ababa',
    quote:
      'New to the city, and finding reliable help used to be hard. Now everything is one search away.',
  },
];

function Testimonials() {
  return (
    <section className="py-16 lg:py-20 bg-tolo-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-tolo-text">
            Loved by Customers & Providers
          </h2>
          <p className="mt-3 text-tolo-text-muted">
            Real stories from people using TOLO Finds every day.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map(t => (
            <figure
              key={t.name}
              className="bg-tolo-bg-soft border border-tolo-border rounded-2xl p-6"
            >
              <div className="text-tolo-yellow text-lg mb-3">★★★★★</div>
              <blockquote className="text-tolo-text text-sm leading-relaxed">
                "{t.quote}"
              </blockquote>
              <figcaption className="mt-5 pt-4 border-t border-tolo-border">
                <div className="font-semibold text-tolo-text text-sm">{t.name}</div>
                <div className="text-xs text-tolo-text-muted">{t.role}</div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- FINAL CTA ---------------- */
function CTASection() {
  return (
    <section className="py-16 lg:py-20 bg-tolo-green">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
          Ready to get things done?
        </h2>
        <p className="mt-4 text-white/85">
          Join thousands of customers and providers building trust across Ethiopia.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/services"
            className="bg-white text-tolo-green hover:bg-tolo-yellow hover:text-white font-semibold px-6 py-3 rounded-xl transition"
          >
            Find a Service
          </Link>
          <Link
            href="/providers/register"
            className="border-2 border-white text-white hover:bg-white hover:text-tolo-green font-semibold px-6 py-3 rounded-xl transition"
          >
            Become a Provider
          </Link>
        </div>
      </div>
    </section>
  );
}