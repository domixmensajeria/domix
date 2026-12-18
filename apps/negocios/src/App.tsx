import { ScreenRouter } from '@domix/ui';
import { BrowserRouter } from 'react-router';
import { screenRoutes } from './screen-routes';

export function App() {
  return (
    <BrowserRouter>
      <ScreenRouter routes={screenRoutes} fallbackPath="/" />
    </BrowserRouter>
  );
}
