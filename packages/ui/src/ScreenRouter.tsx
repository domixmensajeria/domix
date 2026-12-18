import { type ComponentType, type LazyExoticComponent, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { PhoneViewport } from './PhoneViewport';
import { trackPageView } from './telemetry';

export interface AppScreenRoute {
  readonly path: string;
  readonly Component: LazyExoticComponent<ComponentType> | ComponentType;
  readonly layout: 'phone' | 'desktop';
}

export function ScreenRouter({
  routes,
  fallbackPath,
}: {
  routes: readonly AppScreenRoute[];
  fallbackPath?: string;
}) {
  const { pathname } = useLocation();

  useEffect(() => {
    trackPageView(pathname);
  }, [pathname]);

  const fallback = routes.find((r) => r.path === fallbackPath) ?? routes[0];

  return (
    <Suspense fallback={null}>
      <Routes>
        {routes.map(({ path, Component, layout }) => (
          <Route
            key={path}
            path={path}
            element={
              layout === 'phone' ? (
                <PhoneViewport>
                  <Component />
                </PhoneViewport>
              ) : (
                <Component />
              )
            }
          />
        ))}
        {fallback ? (
          <Route
            path="*"
            element={
              fallback.layout === 'phone' ? (
                <PhoneViewport>
                  <fallback.Component />
                </PhoneViewport>
              ) : (
                <fallback.Component />
              )
            }
          />
        ) : null}
      </Routes>
    </Suspense>
  );
}
