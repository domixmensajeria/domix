import { type ComponentType, type LazyExoticComponent, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { Arranque } from './Arranque';
import { AvisoCookies } from './AvisoCookies';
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
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    initDomixTracking();
  }, []);

  useEffect(() => {
    trackPageView(pathname);
    // Cada pantalla abre desde arriba, también si la anterior quedó a medio bajar.
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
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
      <Suspense fallback={<Arranque />}>
        <Routes>
          {routes.map(({ path, Component, layout }) => (
            <Route key={path} path={path} element={renderLayout(layout, Component)} />
          ))}
          {fallback ? (
            <Route path="*" element={renderLayout(fallback.layout, fallback.Component)} />
          ) : null}
        </Routes>
      </Suspense>
      <AvisoCookies ruta={pathname} />
    </DomixFeedbackProvider>
  );
}
