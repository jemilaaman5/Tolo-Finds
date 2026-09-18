import { Head, Link, usePage } from '@inertiajs/react';
import { ReactNode, useState, useEffect } from 'react';
import { useServiceCategories } from '@/hooks/useServiceCategories';
import { useFlashToasts } from '@/hooks/useFlashToasts';
import ThemeToggle from '@/components/theme-toggle';
import CookieBanner from '@/components/cookie-banner';
import CookiePreferencesModal from '@/components/cookie-preferences-modal';
import ManageCookiesButton from '@/components/manage-cookies-button';
import { MapPin, Phone, Mail, Clock, ArrowUp } from 'lucide-react';

interface Props {
  title?: string;
  children: ReactNode;
}

export default function SiteLayout({ title, children }: Props) {
  // 🔥 Global flash messages → SweetAlert2 toasts
  useFlashToasts();

  return (
    <>
      <Head title={title} />
      <div className="min-h-screen flex flex-col bg-tolo-bg text-tolo-text">
        <TopBar />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>

      {/* Global UI */}
      <BackToTop />
      <CookieBanner />
      <CookiePreferencesModal />
    </>
  );
}

/* ---------------- SOCIAL LINKS ---------------- */
const SOCIALS: { name: string; href: string; path: string }[] = [
  {
    name: 'Facebook',
    href: '#',
    path: 'M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z',
  },
  {
    name: 'Instagram',
    href: '#',
    path: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z',
  },
  {
    name: 'TikTok',
    href: '#',
    path: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  },
  {
    name: 'Telegram',
    href: '#',
    path: 'M11.944 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0a12 12 0 00-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 01.171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z',
  },
  {
    name: 'X',
    href: '#',
    path: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  },
  {
    name: 'LinkedIn',
    href: '#',
    path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  },
  {
    name: 'YouTube',
    href: '#',
    path: 'M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  },
];

function SocialIcon({
  name,
  href,
  path,
  variant = 'dark',
}: {
  name: string;
  href: string;
  path: string;
  variant?: 'dark' | 'light';
}) {
  const base =
    variant === 'light'
      ? 'text-white hover:bg-white/20'
      : 'bg-tolo-bg-soft border border-tolo-border text-tolo-text-muted hover:bg-tolo-green hover:text-white hover:border-tolo-green';
  return (
    <a
      href={href}
      aria-label={name}
      title={name}
      className={`w-9 h-9 rounded-full flex items-center justify-center transition ${base}`}
    >
      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d={path} />
      </svg>
    </a>
  );
}

/* ---------------- BACK TO TOP ---------------- */
function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      title="Back to top"
      className={`fixed bottom-6 right-6 z-[90] w-11 h-11 rounded-full bg-tolo-green text-white shadow-lg hover:bg-tolo-green-dark transition-all duration-300 flex items-center justify-center ${
        visible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-4 pointer-events-none'
      }`}
    >
      <ArrowUp className="w-5 h-5" />
    </button>
  );
}

/* ---------------- TOP BAR ---------------- */
function TopBar() {
  return (
    <div className="hidden md:block bg-tolo-green text-white text-sm">
      <div className="w-full max-w-[1600px] mx-auto px-6 lg:px-10">
        <div className="flex items-center justify-between h-10">
          <div className="flex items-center gap-6">
            <a
              href="mailto:info@tolofinds.com"
              className="flex items-center gap-2 hover:text-tolo-yellow transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
              <span>info@tolofinds.com</span>
            </a>
            <a
              href="tel:+251921140131"
              className="flex items-center gap-2 hover:text-tolo-yellow transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                />
              </svg>
              <span>+251 921 140 131</span>
            </a>
          </div>

          <div className="flex items-center gap-1">
            {SOCIALS.map(s => (
              <SocialIcon
                key={s.name}
                name={s.name}
                href={s.href}
                path={s.path}
                variant="light"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- NAVBAR ---------------- */
function Navbar() {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSubmenu, setMobileSubmenu] = useState<string | null>(null);
  const { url } = usePage();

  // 🔥 Dynamic categories from DB via Inertia shared props
  const { categories } = useServiceCategories();

  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
    setMobileSubmenu(null);
  }, [url]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const menus: Record<string, { label: string; href: string }[]> = {
    Services: categories.map(c => ({ label: c.name, href: `/services/${c.slug}` })),
    Providers: [
      { label: 'Provider Guidelines', href: '/providers/guidelines' },
      { label: 'Provider FAQs', href: '/providers/faqs' },
      { label: 'Become a Provider', href: '/providers/register' },
    ],
    Guides: [
      { label: 'How It Works', href: '/guides/how-it-works' },
      { label: 'Safety & Trust', href: '/guides/safety' },
    ],
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-tolo-bg border-b border-tolo-border">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex items-center justify-between h-20">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <span className="text-3xl font-extrabold tracking-tight">
                <span className="text-tolo-green">TOLO</span>{' '}
                <span className="text-tolo-yellow">Finds</span>
              </span>
            </Link>

            <nav className="hidden xl:flex items-center gap-1">
              <NavItem href="/" label="Home" />
              {Object.entries(menus).map(([key, items]) => (
                <div
                  key={key}
                  className="relative"
                  onMouseEnter={() => setOpenMenu(key)}
                  onMouseLeave={() => setOpenMenu(null)}
                >
                  <button
                    type="button"
                    className={`px-4 py-2.5 text-base font-medium flex items-center gap-1.5 transition-colors ${
                      openMenu === key ? 'text-tolo-green' : 'text-tolo-text hover:text-tolo-green'
                    }`}
                  >
                    {key}
                    <svg
                      className={`w-3.5 h-3.5 transition-transform ${openMenu === key ? 'rotate-180' : ''}`}
                      viewBox="0 0 12 12"
                      fill="none"
                    >
                      <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </button>
                  {openMenu === key && (
                    <div className="absolute left-0 top-full pt-2 w-72 z-50">
                      <div className="bg-tolo-surface border border-tolo-border rounded-xl shadow-xl py-2 overflow-hidden">
                        {items.map(it => (
                          <Link
                            key={it.href}
                            href={it.href}
                            className="block px-4 py-2.5 text-sm text-tolo-text hover:bg-tolo-green-light hover:text-tolo-green transition-colors"
                          >
                            {it.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <NavItem href="/blog" label="Blog" />
              <NavItem href="/about" label="About Us" />
              <NavItem href="/contact" label="Contact Us" />
            </nav>

            <div className="hidden xl:flex items-center gap-3">
              <ThemeToggle />
              <Link
                href="/login"
                className="text-base font-medium text-tolo-text hover:text-tolo-green px-4 py-2.5 transition-colors"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="text-base font-semibold bg-tolo-green hover:bg-tolo-green-dark text-white px-5 py-2.5 rounded-lg transition"
              >
                Register
              </Link>
            </div>

            <div className="xl:hidden flex items-center gap-2">
              <ThemeToggle />
              <button
                type="button"
                className="p-2.5 text-tolo-text hover:text-tolo-green transition-colors rounded-lg hover:bg-tolo-green-light"
                onClick={() => setMobileOpen(v => !v)}
                aria-label="Toggle menu"
                aria-expanded={mobileOpen}
              >
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d={mobileOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'}
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MOBILE MENU */}
      <div
        className={`xl:hidden fixed inset-0 z-[60] ${
          mobileOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${
            mobileOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setMobileOpen(false)}
        />

        <div
          className={`absolute top-0 right-0 h-full w-full max-w-sm bg-tolo-bg shadow-2xl overflow-y-auto transition-transform duration-300 ease-out ${
            mobileOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="px-5 py-5 space-y-1 pb-24">
            <div className="flex items-center justify-between pb-4 mb-3 border-b border-tolo-border">
              <span className="text-2xl font-extrabold tracking-tight">
                <span className="text-tolo-green">TOLO</span>{' '}
                <span className="text-tolo-yellow">Finds</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-lg text-tolo-text hover:bg-tolo-green-light hover:text-tolo-green transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex flex-col gap-3 pb-5 mb-3 border-b border-tolo-border">
              <a
                href="mailto:info@tolofinds.com"
                className="flex items-center gap-3 text-base text-tolo-text"
              >
                <Mail className="w-5 h-5 text-tolo-green shrink-0" />
                info@tolofinds.com
              </a>
              <a href="tel:+251921140131" className="flex items-center gap-3 text-base text-tolo-text">
                <Phone className="w-5 h-5 text-tolo-green shrink-0" />
                +251 921 140 131
              </a>
            </div>

            <MobileLink href="/" active={url === '/'}>Home</MobileLink>

            {Object.entries(menus).map(([key, items]) => (
              <div key={key} className="border-b border-tolo-border/50 last:border-b-0">
                <button
                  type="button"
                  onClick={() => setMobileSubmenu(mobileSubmenu === key ? null : key)}
                  className="w-full flex items-center justify-between px-3 py-3.5 text-base font-semibold text-tolo-text hover:text-tolo-green transition-colors"
                >
                  <span>{key}</span>
                  <svg
                    className={`w-5 h-5 transition-transform ${mobileSubmenu === key ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {mobileSubmenu === key && (
                  <div className="pl-3 pb-2 space-y-0.5">
                    {items.map(it => (
                      <MobileLink key={it.href} href={it.href} active={url === it.href}>
                        {it.label}
                      </MobileLink>
                    ))}
                  </div>
                )}
              </div>
            ))}

            <MobileLink href="/blog" active={url === '/blog'}>Blog</MobileLink>
            <MobileLink href="/about" active={url === '/about'}>About Us</MobileLink>
            <MobileLink href="/contact" active={url === '/contact'}>Contact Us</MobileLink>

            <div className="pt-5">
              <div className="text-xs text-tolo-text-muted uppercase tracking-wider mb-3">
                Follow Us
              </div>
              <div className="flex flex-wrap gap-2">
                {SOCIALS.map(s => (
                  <SocialIcon
                    key={s.name}
                    name={s.name}
                    href={s.href}
                    path={s.path}
                    variant="dark"
                  />
                ))}
              </div>
            </div>

            <div className="pt-5 flex gap-3">
              <Link
                href="/login"
                className="flex-1 text-center border border-tolo-border py-3 rounded-lg text-base font-medium text-tolo-text hover:bg-tolo-surface transition"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="flex-1 text-center bg-tolo-green hover:bg-tolo-green-dark text-white py-3 rounded-lg text-base font-semibold transition"
              >
                Register
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function NavItem({ href, label }: { href: string; label: string }) {
  const { url } = usePage();
  const active = url === href;
  return (
    <Link
      href={href}
      className={`px-4 py-2.5 text-base font-medium transition-colors ${
        active ? 'text-tolo-green' : 'text-tolo-text hover:text-tolo-green'
      }`}
    >
      {label}
    </Link>
  );
}

function MobileLink({ href, children, active }: { href: string; children: ReactNode; active?: boolean }) {
  return (
    <Link
      href={href}
      className={`block px-3 py-3 text-base rounded-lg transition-colors ${
        active
          ? 'bg-tolo-green-light text-tolo-green font-medium'
          : 'text-tolo-text hover:bg-tolo-green-light hover:text-tolo-green'
      }`}
    >
      {children}
    </Link>
  );
}

/* ---------------- FOOTER ---------------- */
function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-tolo-surface border-t border-tolo-border text-tolo-text">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8">
          <div className="col-span-2 lg:col-span-1">
            <div className="text-2xl font-extrabold">
              <span className="text-tolo-green">TOLO</span>{' '}
              <span className="text-tolo-yellow">Finds</span>
            </div>
            <p className="mt-3 text-sm text-tolo-text-muted leading-relaxed">
              Find Trusted. Book Easily. Get It Done.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {SOCIALS.map(s => (
                <SocialIcon
                  key={s.name}
                  name={s.name}
                  href={s.href}
                  path={s.path}
                  variant="dark"
                />
              ))}
            </div>
          </div>

          <FooterCol
            title="Quick Links"
            links={[
              ['Home', '/'],
              ['Services', '/services'],
              ['Providers', '/providers/guidelines'],
              ['Guides', '/guides/how-it-works'],
              ['Blog', '/blog'],
              ['About', '/about'],
            ]}
          />

          <FooterCol
            title="For Providers"
            links={[
              ['Register as Provider', '/providers/register'],
              ['Provider Login', '/login'],
              ['Provider Dashboard', '/login'],
              ['Provider Guidelines', '/providers/guidelines'],
              ['Success Stories', '/blog'],
            ]}
          />

          <FooterCol
            title="Support"
            links={[
              ['Contact Us', '/contact'],
              ['FAQs', '/providers/faqs'],
              ['How It Works', '/guides/how-it-works'],
              ['Report an Issue', '/contact'],
              ['Safety & Trust', '/guides/safety'],
            ]}
          />

          <div>
            <h4 className="font-semibold text-tolo-text mb-4 text-sm uppercase tracking-wider">
              Contact
            </h4>
            <ul className="space-y-3 text-sm text-tolo-text-muted">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-tolo-green" />
                <span>Bole, Addis Ababa, Ethiopia</span>
              </li>
              <li className="flex items-start gap-2">
                <Phone className="w-4 h-4 mt-0.5 shrink-0 text-tolo-green" />
                <span>+251 921 140 131</span>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="w-4 h-4 mt-0.5 shrink-0 text-tolo-green" />
                <span>info@tolofinds.com</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 mt-0.5 shrink-0 text-tolo-green" />
                <span>
                  Mon–Fri: 8:30–5:30
                  <br />
                  Sat: 9:00–1:00
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-tolo-border flex flex-col items-center gap-4">
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-tolo-text-muted text-center">
            <span>© {year} TOLO Finds. All rights reserved.</span>
            <span>·</span>
            <Link href="/legal/terms" className="hover:text-tolo-green transition-colors">
              Terms of Service
            </Link>
            <span>·</span>
            <Link href="/legal/privacy" className="hover:text-tolo-green transition-colors">
              Privacy Policy
            </Link>
            <span>·</span>
            <Link href="/legal/cookies" className="hover:text-tolo-green transition-colors">
              Cookie Policy
            </Link>
            <span>·</span>
            <Link href="/legal/disclaimer" className="hover:text-tolo-green transition-colors">
              Disclaimer
            </Link>
            <span>·</span>
            <ManageCookiesButton className="hover:text-tolo-green transition-colors underline underline-offset-2" />
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h4 className="font-semibold text-tolo-text mb-4 text-sm uppercase tracking-wider">
        {title}
      </h4>
      <ul className="space-y-2">
        {links.map(([label, href]) => (
          <li key={label}>
            <Link
              href={href}
              className="text-sm text-tolo-text-muted hover:text-tolo-yellow transition"
            >
              › {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}