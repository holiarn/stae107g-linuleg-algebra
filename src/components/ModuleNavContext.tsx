import { createContext, useContext } from 'react';
import type { NavViewId } from '../hooks/useProgress';

/**
 * Lets deeply nested views (e.g. ModuleShell's "Áfram í næsta módúl" button)
 * navigate between modules without threading a callback through every module.
 */
export interface ModuleNavContextValue {
  goToView: (id: NavViewId) => void;
}

export const ModuleNavContext = createContext<ModuleNavContextValue>({
  goToView: () => {},
});

export function useModuleNav(): ModuleNavContextValue {
  return useContext(ModuleNavContext);
}
