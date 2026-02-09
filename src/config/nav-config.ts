import { NavItem } from '@/types';

export const navItems: NavItem[] = [
  {
    title: 'Home',
    url: '/dashboard',
    icon: 'dashboard',
    isActive: false,
    shortcut: ['h', 'h'],
    items: []
  },
  {
    title: 'Profile',
    url: '/dashboard/profile',
    icon: 'profile',
    shortcut: ['p', 'p'],
    isActive: false,
    items: []
  },
  {
    title: 'Analytics',
    url: '/dashboard/analytics',
    icon: 'analytics',
    shortcut: ['a', 'a'],
    isActive: false,
    items: []
  },
  {
    title: 'Settings',
    url: '/dashboard/settings',
    icon: 'settings',
    shortcut: ['s', 's'],
    isActive: false,
    items: []
  }
];
