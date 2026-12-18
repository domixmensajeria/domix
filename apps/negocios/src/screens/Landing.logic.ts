import type { SyntheticEvent } from 'react';

export function useLandingLogic(): Record<string, any> {
  return { no: (e: SyntheticEvent) => e.preventDefault() };
}
