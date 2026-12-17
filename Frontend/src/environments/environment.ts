// Development values. The production build replaces this file with environment.prod.ts (angular.json).
// The dev server proxies /api to the local API (src/proxy.conf.json), so the app calls its own origin, as in
// production.
export const environment = {
  production: false,
  apiUrl: '/api/v1',
} as const;
