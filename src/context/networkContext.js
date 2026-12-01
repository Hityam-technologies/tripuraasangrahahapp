import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, NativeModules, TurboModuleRegistry } from 'react-native';
import { API_BASE_URL, onNetworkOnline } from '../api/client';

const PROBE_TIMEOUT_MS = 6000;
const OFFLINE_DEBOUNCE_MS = 800;
const FALLBACK_POLL_MS = 15000;
const OFFLINE_RECOVERY_POLL_MS = 8000;

const PROBE_ENDPOINTS = [
  { url: `${API_BASE_URL}/api/v1/health`, maxStatus: 499 },
  { url: 'https://clients3.google.com/generate_204', maxStatus: 399 },
  { url: 'https://cp.cloudflare.com/generate_204', maxStatus: 399 },
  { url: 'https://www.gstatic.com/generate_204', maxStatus: 399 },
];

const NetworkContext = createContext({
  isOffline: false,
  isConnected: true,
  isChecking: false,
  retryConnection: async () => true,
});

function getNetInfo() {
  try {
    const turboModule = TurboModuleRegistry?.get?.('RNCNetInfo');
    if (turboModule || NativeModules?.RNCNetInfo || typeof jest !== 'undefined') {
      const netInfo = require('@react-native-community/netinfo');
      return netInfo.default || netInfo;
    }
  } catch {
    // Native module not linked yet
  }
  return null;
}

/**
 * Race multiple lightweight HTTPS GET endpoints so a blocked or slow single
 * captive-check domain never falsely flags the device as offline.
 */
export async function probeInternet(timeoutMs = PROBE_TIMEOUT_MS) {
  if (typeof fetch !== 'function') {
    return true;
  }

  return new Promise((resolve) => {
    let settled = false;
    let remaining = PROBE_ENDPOINTS.length;
    const controllers = [];
    let masterTimeout = null;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      if (masterTimeout) {
        clearTimeout(masterTimeout);
        masterTimeout = null;
      }
      controllers.forEach((controller) => {
        try {
          controller?.abort?.();
        } catch {
          // Ignore cleanup abort errors
        }
      });
      resolve(result);
    };

    masterTimeout = setTimeout(() => finish(false), timeoutMs);

    PROBE_ENDPOINTS.forEach(({ url, maxStatus }) => {
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      if (controller) {
        controllers.push(controller);
      }

      Promise.resolve()
        .then(() =>
          fetch(url, {
            method: 'GET',
            ...(controller ? { signal: controller.signal } : {}),
          }),
        )
        .then((res) => {
          if (res && typeof res.status === 'number' && res.status >= 200 && res.status <= maxStatus) {
            finish(true);
            return;
          }
          remaining -= 1;
          if (remaining <= 0) {
            finish(false);
          }
        })
        .catch(() => {
          remaining -= 1;
          if (remaining <= 0) {
            finish(false);
          }
        });
    });
  });
}

export function NetworkProvider({ children }) {
  const [isConnected, setIsConnected] = useState(true);
  const [isInternetReachable, setIsInternetReachable] = useState(true);
  const [isChecking, setIsChecking] = useState(false);

  const mountedRef = useRef(true);
  const latestNetInfoConnectedRef = useRef(true);
  const debounceTimerRef = useRef(null);
  const checkIdRef = useRef(0);

  const clearPendingOfflineCheck = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    checkIdRef.current += 1;
  }, []);

  const markOnline = useCallback(
    (reachable = true) => {
      clearPendingOfflineCheck();
      latestNetInfoConnectedRef.current = true;
      if (!mountedRef.current) return;
      setIsConnected((prev) => (prev === true ? prev : true));
      setIsInternetReachable((prev) => (prev === reachable ? prev : reachable));
    },
    [clearPendingOfflineCheck],
  );

  const verifyOfflineWithProbe = useCallback(() => {
    if (debounceTimerRef.current) return;

    const checkId = checkIdRef.current + 1;
    checkIdRef.current = checkId;

    // Debounce transient Android NetworkCallback transitions and confirm via live HTTP probe
    debounceTimerRef.current = setTimeout(async () => {
      debounceTimerRef.current = null;
      if (!mountedRef.current || checkId !== checkIdRef.current) return;

      if (latestNetInfoConnectedRef.current) {
        markOnline(true);
        return;
      }

      const reachable = await probeInternet();
      if (!mountedRef.current || checkId !== checkIdRef.current) return;

      if (reachable || latestNetInfoConnectedRef.current) {
        markOnline(true);
      } else {
        setIsConnected(false);
        setIsInternetReachable(false);
      }
    }, OFFLINE_DEBOUNCE_MS);
  }, [markOnline]);

  const updateNetworkState = useCallback(
    (state) => {
      // Android ConnectivityReceiver emits 'unknown' before native capabilities resolve
      if (!state || state.type === 'unknown') return;

      const connected = state.type !== 'none' && state.isConnected !== false;
      const reachable = state.isInternetReachable !== false;
      latestNetInfoConnectedRef.current = connected;

      if (connected) {
        markOnline(reachable);
        return;
      }

      verifyOfflineWithProbe();
    },
    [markOnline, verifyOfflineWithProbe],
  );

  useEffect(() => {
    mountedRef.current = true;
    const unsubscribeOnline = onNetworkOnline(() => markOnline(true));
    const NetInfo = getNetInfo();

    let unsubscribeNetInfo = null;
    let fallbackInterval = null;

    const runCheck = async () => {
      if (NetInfo) {
        try {
          const state = await NetInfo.fetch();
          updateNetworkState(state);
        } catch {
          // Ignore native fetch errors
        }
        return;
      }
      const checkId = checkIdRef.current;
      const online = await probeInternet();
      if (!mountedRef.current || checkId !== checkIdRef.current) return;
      if (online) {
        markOnline(true);
      } else {
        setIsConnected(false);
        setIsInternetReachable(false);
      }
    };

    if (NetInfo) {
      runCheck();
      unsubscribeNetInfo = NetInfo.addEventListener(updateNetworkState);
    } else {
      runCheck();
      fallbackInterval = setInterval(runCheck, FALLBACK_POLL_MS);
    }

    const appStateSub = AppState?.addEventListener?.('change', (nextState) => {
      if (nextState === 'active') {
        runCheck();
      }
    });

    return () => {
      mountedRef.current = false;
      clearPendingOfflineCheck();
      unsubscribeOnline();
      if (typeof unsubscribeNetInfo === 'function') {
        unsubscribeNetInfo();
      }
      if (fallbackInterval) {
        clearInterval(fallbackInterval);
      }
      appStateSub?.remove?.();
    };
  }, [clearPendingOfflineCheck, markOnline, updateNetworkState]);

  const isOffline = isConnected === false;

  useEffect(() => {
    if (!isOffline) return undefined;

    const recoveryInterval = setInterval(async () => {
      const online = await probeInternet();
      if (!mountedRef.current) return;
      if (online) {
        markOnline(true);
      }
    }, OFFLINE_RECOVERY_POLL_MS);

    return () => clearInterval(recoveryInterval);
  }, [isOffline, markOnline]);

  const retryConnection = useCallback(async () => {
    clearPendingOfflineCheck();
    const checkId = checkIdRef.current;
    setIsChecking(true);
    const NetInfo = getNetInfo();

    try {
      let state = null;
      try {
        if (NetInfo && typeof NetInfo.refresh === 'function') {
          state = await NetInfo.refresh();
        } else if (NetInfo && typeof NetInfo.fetch === 'function') {
          state = await NetInfo.fetch();
        }
      } catch {
        // Ignore native NetInfo refresh errors and verify via live HTTP probes
      }

      if (state && state.type !== 'unknown') {
        latestNetInfoConnectedRef.current = state.type !== 'none' && state.isConnected !== false;
      }

      const online = await probeInternet();
      if (!mountedRef.current || checkId !== checkIdRef.current) {
        return online;
      }

      if (online) {
        markOnline(true);
        return true;
      }

      setIsConnected(false);
      setIsInternetReachable(false);
      return false;
    } finally {
      if (mountedRef.current) {
        setIsChecking(false);
      }
    }
  }, [clearPendingOfflineCheck, markOnline]);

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

export default NetworkContext;
