import {
  buildUrbanOrderViewModel,
  INITIAL_URBAN_ORDER_STATE,
  type UrbanOrderState,
} from '@domix/core/viewmodels';
import { useState } from 'react';

export function useWebPedirLogic(): Record<string, any> {
  const [state, setRawState] = useState<UrbanOrderState>(INITIAL_URBAN_ORDER_STATE);
  return buildUrbanOrderViewModel(state, (patch) => setRawState((prev) => ({ ...prev, ...patch })));
}
