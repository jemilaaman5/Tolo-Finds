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
import { BookOpen, Folder, LayoutGrid, Users,ClipboardList, PlusCircle, Wrench, Briefcase, FilePlus2, FileText, HistoryIcon, MegaphoneIcon, UserCog2Icon, MailIcon, BuildingIcon } from 'lucide-react';
import AppLogo from './app-logo';

// Define a type that includes an optional permission string
interface ProtectedNavItem extends NavItem {
    permission?: string;
}


const mainNavItems: ProtectedNavItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
        icon: LayoutGrid,
        // No permission — every authenticated user sees it
    },
    {
        title: 'New Applications',
        href: '/new-applications',
        icon: FilePlus2,
        permission: 'view new applications',
    },
    {
        title: 'Corporate Onboarding',
        href: '/client-onboarding',
        icon: BuildingIcon,
        permission: 'manage client onboarding',
    },
    {
        title: 'Blog Management',
        href: '/blog-management',
        icon: FileText,
        permission: 'manage blog',
    },
    {
        title: 'Service Management',
        href: '/service-management',
        icon: Briefcase,
        permission: 'manage services',
    },
    {
        title: 'New Request',
        href: '/new-request',
        icon: PlusCircle,
        permission: 'manage service requests',
    },
    {
        title: 'Service Request',
        href: '/service-request',
        icon: Wrench,
        permission: 'create service request',
    },
    {
        title: 'Client Management',
        href: '/client-management',
        icon: Users,
        permission: 'manage clients',
    },
    {
        title: 'Provider Management',
        href: '/provider-management',
        icon: UserCog2Icon,
        permission: 'manage providers',
    },
    {
        title: 'Advertisement',
        href: '/advertisement',
        icon: MegaphoneIcon,
        permission: 'manage advertisements',
    },
    {
        title: 'Contact Messages',
        href: '/contact-messages',
        icon: MailIcon,
        permission: 'view contact messages',
    },
    {
        title: 'Reports',
        href: '/reports',
        icon: ClipboardList,
        permission: 'view reports',
    },
];

const footerNavItems: NavItem[] = [

];

export function AppSidebar() {
    // Get the shared auth data from Inertia
    const { auth } = usePage().props as any;
    const permissions = auth.user?.permissions || [];

    // Filter items based on user permissions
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