import type { LocationQueryRaw, RouteRecordRaw } from 'vue-router';
import { isExternal } from '@/utils/validate';

export const isMenuEntry = (path: string) => /^\/(?:index\/?)?$/i.test(path);

interface MenuEntry {
  path: string;
  query?: LocationQueryRaw;
}

export const findFirstMenu = (routes: RouteRecordRaw[], parentPath = ''): MenuEntry | undefined => {
  for (const route of routes) {
    if (route.hidden || isExternal(route.path) || route.path.startsWith('//')) continue;

    const path = route.path.startsWith('/') ? route.path : `${parentPath}/${route.path}`;
    if (route.children?.length) {
      const child = findFirstMenu(route.children, path.replace(/\/$/, ''));
      if (child) return child;
    } else if (route.component && route.meta?.title && !route.redirect && !isMenuEntry(path) && !path.includes('/:')) {
      return { path, query: route.query ? JSON.parse(route.query) : undefined };
    }
  }
};
