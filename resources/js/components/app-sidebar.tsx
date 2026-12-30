import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import { type NavItem } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import {
    BookOpen, Folder, LayoutGrid, Users, CalendarClock, Newspaper, Receipt,
    Siren, ClipboardList, Headphones, FolderKanban, Wallet, TrendingUp,
    BarChart3, PlusCircle, Wrench, Briefcase, FilePlus2, FileText,
    HistoryIcon, MegaphoneIcon, Building2, UserCog2Icon, UserSearch, MailIcon, BuildingIcon,
} from 'lucide-react';
import AppLogo from './app-logo';

interface ProtectedNavItem extends NavItem {
    permission?: string;
}

const mainNavItems: ProtectedNavItem[] = [
    /* ─── System ─── */
    {
        title: 'Dashboard',
        href: '/dashboard',
        icon: LayoutGrid,
        // no permission — every authenticated user
    },
    {
        title: 'Analytics',
        href: '/analytics',
        icon: BarChart3,
        permission: 'view analytics',
    },


    /* ─── Jobs & orders ─── */
    {
        title: 'All Jobs',
        href: '/all-jobs',
        icon: Briefcase,
        permission: 'view all jobs',
    },

    {
    title: 'Vacancy Applications',
    href: '/vacancy-applications',
    icon: UserSearch,
   permission: 'manage vacancies', 
},



    /* ─── Money ─── */
    {
        title: 'Tolo Revenue',
        href: '/tolo-revenue',
        icon: TrendingUp,
        permission: 'view tolo revenue',
    },
    {
        title: 'Provider Payout',
        href: '/provider-payouts',
        icon: Wallet,
        permission: 'manage provider payouts',
    },
    {
        title: 'Wallet Top-up',
        href: '/wallet-topups',
        icon: PlusCircle,
        permission: 'manage wallet topups',
    },
    {
        title: 'View All Transactions',
        href: '/transactions',
        icon: Receipt,
        permission: 'view transactions',
    },
    {
        title: 'Subscription Payments',
        href: '/subscription-payments',
        icon: CalendarClock,
        permission: 'manage subscription payments',
    },

    /* ─── Support & trust ─── */
    {
        title: 'Customer Support',
        href: '/customer-support',
        icon: Headphones,
        permission: 'manage customer support',
    },
    {
        title: 'Emergency Incidents',
        href: '/emergency-incidents',
        icon: Siren,
        permission: 'manage emergency incidents',
    },
    {
        title: 'Contact Messages',
        href: '/contact-messages',
        icon: MailIcon,
        permission: 'view contact messages',
    },

    /* ─── Content ─── */
    {
        title: 'Portfolio Management',
        href: '/portfolio-management',
        icon: FolderKanban,
        permission: 'manage portfolio',
    },
    {
        title: 'TOLO News',
        href: '/tolo-news',
        icon: Newspaper,
        permission: 'manage tolo news',
    },
    {
        title: 'Blog Management',
        href: '/blog-management',
        icon: FileText,
        permission: 'manage blog',
    },
    {
        title: 'Advertisement',
        href: '/advertisement',
        icon: MegaphoneIcon,
        permission: 'manage advertisements',
    },

    /* ─── People ─── */
    {
        title: 'New Applications',
        href: '/new-applications',
        icon: FilePlus2,
        permission: 'view new applications',
    },
    {
        title: 'Provider Management',
        href: '/provider-management',
        icon: UserCog2Icon,
        permission: 'manage providers',
    },
    {
        title: 'Client Management',
        href: '/client-management',
        icon: Users,
        permission: 'manage clients',
    },
    {
        title: 'Corporate Onboarding',
        href: '/client-onboarding',
        icon: BuildingIcon,
        permission: 'manage client onboarding',
    },
{
    title: 'Service Requests',
    href: '/service-request',
    icon: Wrench,
    permission: 'service requests', 
},
    {
        title: 'Service Management',
        href: '/provider-services',
        icon: Briefcase,
        permission: 'manage services',
    },
];

const footerNavItems: NavItem[] = [];

export function AppSidebar() {
    const { auth } = usePage().props as any;
    const permissions: string[] = auth?.user?.permissions ?? [];

    const filteredNavItems = mainNavItems.filter((item) => {
        if (!item.permission) return true;
        return permissions.includes(item.permission);
    });

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={filteredNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}