import {
  buildEncomiendaViewModel,
  type EncomiendaFormState,
  INITIAL_ENCOMIENDA_STATE,
} from '@domix/core/viewmodels';
import { useState } from 'react';

export function useCaliEncomiendaLogic(): Record<string, any> {
  const [state, setRawState] = useState<EncomiendaFormState>(INITIAL_ENCOMIENDA_STATE);
  return buildEncomiendaViewModel(state, (patch) => setRawState((prev) => ({ ...prev, ...patch })));
}
