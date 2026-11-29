import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { NativeModules } from 'react-native';

const NetworkContext = createContext({
  isOffline: false,
  isConnected: true,
  isChecking: false,
  retryConnection: async () => true,
});

function getNetInfo() {
  try {
    // Only require if the native module is present or in jest mock environment
    if (NativeModules.RNCNetInfo || typeof jest !== 'undefined') {
      const netInfo = require('@react-native-community/netinfo');
      return netInfo.default || netInfo;
    }
  } catch {
    // Not linked yet
  }
  return null;
}

// Fallback connectivity probe if native module is not yet compiled
async function probeInternet() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const res = await fetch('https://clients3.google.com/generate_204', {
      method: 'HEAD',
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timeout);
    return res.status >= 200 && res.status < 400;
  } catch {
    return false;
  }
}

export function NetworkProvider({ children }) {
  const [isConnected, setIsConnected] = useState(true);
  const [isInternetReachable, setIsInternetReachable] = useState(true);
  const [isChecking, setIsChecking] = useState(false);

  const updateNetworkState = useCallback((state) => {
    if (!state) return;
    const connected = state.isConnected !== false;
    // Reachability may briefly report false on some carriers even while connected.
    // We still store it for diagnostics/retry logic, but offline UI should not depend on it.
    const reachable = state.isInternetReachable !== false;
    setIsConnected(connected);
    setIsInternetReachable(reachable);
  }, []);

  useEffect(() => {
    const NetInfo = getNetInfo();

    if (NetInfo) {
      NetInfo.fetch().then(updateNetworkState).catch(() => {});
      const unsubscribe = NetInfo.addEventListener(updateNetworkState);
      return () => {
        if (typeof unsubscribe === 'function') unsubscribe();
      };
    }

    // Fallback: Check once on mount and interval
    let active = true;
    const checkFallback = async () => {
      const online = await probeInternet();
      if (active) {
        setIsConnected(online);
        setIsInternetReachable(online);
      }
    };
    checkFallback();
    const interval = setInterval(checkFallback, 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [updateNetworkState]);

  const retryConnection = useCallback(async () => {
    setIsChecking(true);
    const NetInfo = getNetInfo();
    try {
      if (NetInfo && typeof NetInfo.refresh === 'function') {
        const state = await NetInfo.refresh();
        updateNetworkState(state);
        const isOnline = state.isConnected !== false;
        return isOnline;
      }
      if (NetInfo && typeof NetInfo.fetch === 'function') {
        const state = await NetInfo.fetch();
        updateNetworkState(state);
        return state.isConnected !== false;
      }
      // Fallback probe
      const online = await probeInternet();
      setIsConnected(online);
      setIsInternetReachable(online);
      return online;
    } catch {
      return false;
    } finally {
      setIsChecking(false);
    }
  }, [updateNetworkState]);

  // Real-world requirement: show offline sheet only when device is actually disconnected
  // from network (Wi-Fi/mobile). Avoid false positives from transient reachability probes.
  const isOffline = isConnected === false;

  const value = useMemo(
    () => ({
      isOffline,
      isConnected,
      isInternetReachable,
      isChecking,
      retryConnection,
    }),
    [isOffline, isConnected, isInternetReachable, isChecking, retryConnection],
  );

  return <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>;
}

export function useNetwork() {
  return useContext(NetworkContext);
}
