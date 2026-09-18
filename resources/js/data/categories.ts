export interface ServiceCategory {
  slug: string;
  name: string;
  icon: string;
  description: string;
  featured?: boolean;
}

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  { slug: 'beauty',       name: 'Beauty',       icon: '💅', description: 'Salon, spa & personal grooming at home.' },
  { slug: 'home-care',    name: 'Home Care',    icon: '🏠', description: 'Nannies, tutors & home nursing.',        featured: true },
  { slug: 'repair',       name: 'Repair',       icon: '🔧', description: 'Electricians, plumbers & technicians.',  featured: true },
  { slug: 'errands',      name: 'Errands',      icon: '🛵', description: 'Delivery, shopping & queue standing.' },
  { slug: 'cleaning',     name: 'Cleaning',     icon: '🧽', description: 'Deep cleaning & office sanitation.',     featured: true },
  { slug: 'brokerage',    name: 'Brokerage',    icon: '🤝', description: 'Property, vehicle & service brokerage.' },
  { slug: 'automotive',   name: 'Automotive',   icon: '🚗', description: 'Car wash, mechanics & roadside help.' },
  { slug: 'events',       name: 'Events',       icon: '🎉', description: 'Catering, photography & event staff.' },
  { slug: 'movers',       name: 'Movers',       icon: '📦', description: 'Residential & corporate relocation.',    featured: true },
  { slug: 'smart-home',   name: 'Smart Home',   icon: '💡', description: 'CCTV, network & home automation.' },
  { slug: 'construction', name: 'Construction', icon: '🧱', description: 'Masonry, painting & finishing work.' },
  { slug: 'education',    name: 'Education',    icon: '📚', description: 'Tutoring, language & test prep.' },
];

export const FEATURED_CATEGORIES = SERVICE_CATEGORIES.filter(c => c.featured);