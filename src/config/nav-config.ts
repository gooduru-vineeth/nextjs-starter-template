import { NavItem } from '@/types'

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
    title: 'Projects',
    url: '/dashboard/projects',
    icon: 'projects',
    isActive: false,
    shortcut: ['g', 'p'],
    items: []
  },
  {
    title: 'Profile',
    url: '/dashboard/profile',
    icon: 'profile',
    shortcut: ['p', 'p'],
    isActive: false,
    items: []
  }
]
