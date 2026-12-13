import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

const SEEN_KEY = 'welcome-seen';

/** 'checking' until storage answers, then whether the first-launch welcome screen still needs showing. */
export type WelcomeState = 'checking' | 'show' | 'seen';
type Welcome = { state: WelcomeState; finish: () => Promise<void> };

const WelcomeContext = createContext<Welcome>({ state: 'seen', finish: async () => {} });

/**
 * Remembers whether the welcome screen has been seen on this device. Storage errors count as "seen": the
 * welcome screen must never stand between someone and the emergency guidance.
 */
export function WelcomeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WelcomeState>('checking');
  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(SEEN_KEY).then(
      (value) => {
        if (!cancelled) setState(value ? 'seen' : 'show');
      },
      () => {
        if (!cancelled) setState('seen');
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);
  const finish = useCallback(async () => {
    setState('seen');
    try {
      await AsyncStorage.setItem(SEEN_KEY, '1');
    } catch {
      // Not remembering only means the welcome screen shows again next launch.
    }
  }, []);
  return <WelcomeContext.Provider value={{ state, finish }}>{children}</WelcomeContext.Provider>;
}

export function useWelcome(): Welcome {
  return useContext(WelcomeContext);
}
