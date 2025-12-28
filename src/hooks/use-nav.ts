'use client';

import { useMemo } from 'react';
import type { NavItem } from '@/types';

/**
 * Hook to filter navigation items (simplified without RBAC)
 */
export function useFilteredNavItems(items: NavItem[]) {
  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        // Remove items that require organization
        if (item.access?.requireOrg) return false;
        return true;
      })
      .map((item) => {
        if (item.items && item.items.length > 0) {
          const filteredChildren = item.items.filter((childItem) => {
            if (childItem.access?.requireOrg) return false;
            return true;
          });
          return { ...item, items: filteredChildren };
        }
        return item;
      });
  }, [items]);

  return filteredItems;
}
