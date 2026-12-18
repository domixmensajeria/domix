import { type ComponentType, type LazyExoticComponent, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { DomixFeedbackProvider } from './Feedback';
import { PhoneViewport } from './PhoneViewport';
import { trackPageView, initDomixTracking } from './telemetry';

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
    initDomixTracking();
  }, []);

  useEffect(() => {
    trackPageView(pathname);
  }, [pathname]);

  const fallback = routes.find((r) => r.path === fallbackPath) ?? routes[0];

  const renderLayout = (
    layout: 'phone' | 'desktop',
    Comp: LazyExoticComponent<ComponentType> | ComponentType,
  ) =>
    layout === 'phone' ? (
      <PhoneViewport>
        <Comp />
      </PhoneViewport>
    ) : (
      <div className="domix-desktop-shell" data-domix-desktop="1">
        <Comp />
      </div>
    );

  return (
    <DomixFeedbackProvider>
      <Suspense fallback={null}>
        <Routes>
          {routes.map(({ path, Component, layout }) => (
            <Route key={path} path={path} element={renderLayout(layout, Component)} />
          ))}
          {fallback ? (
            <Route path="*" element={renderLayout(fallback.layout, fallback.Component)} />
          ) : null}
        </Routes>
      </Suspense>
    </DomixFeedbackProvider>
  );
}
