import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { apiCall } from '../api/client';
import { presentBangle } from '../api/media';
import {
  BANGLE_CATEGORIES,
  BANGLE_STACK_COMPOSITIONS,
  BANGLE_STYLE_PRESETS,
} from '../data';
import { useAuth } from './authContext';

export const MAX_WRIST_STACK = 9;

const BanglesContext = createContext(null);

function makeSlot(bangleId, seqRef) {
  seqRef.current += 1;
  return {
    uid: `slot-${seqRef.current}-${bangleId}`,
    bangleId,
  };
}

export function BanglesProvider({ children }) {
  const { user, ready } = useAuth();
  const seqRef = useRef(1);
  const inFlightRef = useRef(false);

  // Catalog state: falls back seamlessly to visual-only UI presets until admin API serves /bangles
  const [remoteBangles, setRemoteBangles] = useState([]);
  const [remoteCategories, setRemoteCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  // Interactive Wrist Studio state
  const initialStack = [
    {
      uid: `slot-1-${BANGLE_STYLE_PRESETS[0].id}`,
      bangleId: BANGLE_STYLE_PRESETS[0].id,
    },
  ];
  const [stack, setStack] = useState(initialStack);
  const stackRef = useRef(initialStack);
  const [history, setHistory] = useState([]);
  const [selectedSlotUid, setSelectedSlotUid] = useState(null);
  const [skinToneId, setSkinToneIdState] = useState('wheatish');
  const skinToneRef = useRef('wheatish');
  const [handTilt, setHandTilt] = useState(-10);

  // Saved bangles & custom wrist looks for Wardrobe
  const [savedBangles, setSavedBangles] = useState({});
  const [savedBangleLooks, setSavedBangleLooks] = useState([]);
  const savedBangleLooksRef = useRef([]);

  const setSkinToneId = useCallback((nextId) => {
    skinToneRef.current = nextId;
    setSkinToneIdState(nextId);
  }, []);

  const refresh = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true);
    try {
      const [banglesRes, catRes] = await Promise.all([
        apiCall('get', '/bangles', null, { params: { limit: 60 } }),
        apiCall('get', '/bangle-categories'),
      ]);

      const rawItems = Array.isArray(banglesRes?.data?.items)
        ? banglesRes.data.items
        : Array.isArray(banglesRes?.data)
          ? banglesRes.data
          : [];
      if (banglesRes?.success && rawItems.length > 0) {
        setRemoteBangles(rawItems.map(presentBangle).filter(Boolean));
      }

      if (catRes?.success && Array.isArray(catRes?.data) && catRes.data.length > 0) {
        const mapped = catRes.data.map((c) => ({
          id: c.id || c._id || String(c.label || '').toLowerCase(),
          label: c.label || c.name || 'Category',
          icon: c.icon || 'ellipse-outline',
        }));
        setRemoteCategories([{ id: 'all', label: 'All', icon: 'grid-outline' }, ...mapped]);
      }
    } catch {
      // Backend /bangles routes are optional until admin integration is enabled
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    let cancelled = false;
    (async () => {
      if (!cancelled) {
        await refresh();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, user?.id, refresh]);

  const bangles = useMemo(() => {
    if (remoteBangles.length > 0) {
      return remoteBangles;
    }
    return BANGLE_STYLE_PRESETS;
  }, [remoteBangles]);

  const bangleCategories = useMemo(() => {
    if (remoteCategories.length > 0) {
      return remoteCategories;
    }
    return BANGLE_CATEGORIES;
  }, [remoteCategories]);

  const bangleById = useMemo(() => {
    const map = {};
    bangles.forEach((item) => {
      map[item.id] = item;
    });
    BANGLE_STYLE_PRESETS.forEach((preset) => {
      if (!map[preset.id]) map[preset.id] = preset;
    });
    return map;
  }, [bangles]);

  const getBangle = useCallback(
    (id) => bangleById[id] || null,
    [bangleById],
  );

  const commitStackUpdate = useCallback((updater) => {
    const prev = stackRef.current;
    const next = typeof updater === 'function' ? updater(prev) : updater;
    if (next !== prev) {
      stackRef.current = next;
      setHistory((h) => [...h.slice(-14), prev]);
      setStack(next);
    }
  }, []);

  const addBangleToStack = useCallback(
    (bangleId, { replaceAll = false } = {}) => {
      if (!bangleId) return;
      const newSlot = makeSlot(bangleId, seqRef);
      commitStackUpdate((prev) => {
        if (replaceAll) return [newSlot];
        if (prev.length >= MAX_WRIST_STACK) return prev;
        return [...prev, newSlot];
      });
      setSelectedSlotUid(newSlot.uid);
    },
    [commitStackUpdate],
  );

  const duplicateSlot = useCallback(
    (uid) => {
      let createdUid = null;
      commitStackUpdate((prev) => {
        if (prev.length >= MAX_WRIST_STACK) return prev;
        const idx = prev.findIndex((s) => s.uid === uid);
        if (idx < 0) return prev;
        const clone = makeSlot(prev[idx].bangleId, seqRef);
        createdUid = clone.uid;
        const next = [...prev];
        next.splice(idx + 1, 0, clone);
        return next;
      });
      if (createdUid) {
        setSelectedSlotUid(createdUid);
      }
    },
    [commitStackUpdate],
  );

  const removeSlot = useCallback(
    (uid) => {
      commitStackUpdate((prev) => prev.filter((s) => s.uid !== uid));
      setSelectedSlotUid((curr) => (curr === uid ? null : curr));
    },
    [commitStackUpdate],
  );

  const moveSlot = useCallback(
    (uid, delta) => {
      commitStackUpdate((prev) => {
        const idx = prev.findIndex((s) => s.uid === uid);
        const targetIdx = idx + delta;
        if (idx < 0 || targetIdx < 0 || targetIdx >= prev.length) return prev;
        const next = [...prev];
        const [item] = next.splice(idx, 1);
        next.splice(targetIdx, 0, item);
        return next;
      });
    },
    [commitStackUpdate],
  );

  const undoStack = useCallback(() => {
    setHistory((prevHistory) => {
      if (prevHistory.length === 0) return prevHistory;
      const previousStack = prevHistory[prevHistory.length - 1];
      stackRef.current = previousStack;
      setStack(previousStack);
      setSelectedSlotUid(null);
      return prevHistory.slice(0, -1);
    });
  }, []);

  const clearStack = useCallback(() => {
    commitStackUpdate((prev) => (prev.length === 0 ? prev : []));
    setSelectedSlotUid(null);
  }, [commitStackUpdate]);

  const applyPresetComposition = useCallback(
    (bangleIds) => {
      if (!Array.isArray(bangleIds)) return;
      const validIds = bangleIds
        .filter((id) => Boolean(bangleById[id]))
        .slice(0, MAX_WRIST_STACK);
      const nextSlots = validIds.map((id) => makeSlot(id, seqRef));
      commitStackUpdate(nextSlots);
      setSelectedSlotUid(nextSlots[0]?.uid || null);
    },
    [bangleById, commitStackUpdate],
  );

  const startTryOnWithBangle = useCallback(
    (bangleOrId) => {
      const id = typeof bangleOrId === 'string' ? bangleOrId : bangleOrId?.id;
      if (!id) return;
      const slot = makeSlot(id, seqRef);
      const next = [slot];
      stackRef.current = next;
      setStack(next);
      setHistory([]);
      setSelectedSlotUid(slot.uid);
    },
    [],
  );

  const toggleSavedBangle = useCallback((bangleId) => {
    if (!bangleId) return;
    setSavedBangles((prev) => ({
      ...prev,
      [bangleId]: !prev[bangleId],
    }));
  }, []);

  const removeSavedBangle = useCallback((bangleId) => {
    if (!bangleId) return;
    setSavedBangles((prev) => {
      if (!prev[bangleId]) return prev;
      const next = { ...prev };
      delete next[bangleId];
      return next;
    });
  }, []);

  const savedBangleItems = useMemo(
    () => bangles.filter((item) => Boolean(savedBangles[item.id])),
    [bangles, savedBangles],
  );

  const currentLookSignature = useMemo(
    () => `${skinToneId}|${stack.map((s) => s.bangleId).join(',')}`,
    [skinToneId, stack],
  );

  const isCurrentBangleLookSaved = useMemo(
    () => savedBangleLooks.some((look) => look.signature === currentLookSignature),
    [savedBangleLooks, currentLookSignature],
  );

  const toggleSaveCurrentBangleLook = useCallback(() => {
    const activeStack = stackRef.current;
    const activeTone = skinToneRef.current;
    if (activeStack.length === 0) return { saved: false, empty: true };
    const signature = `${activeTone}|${activeStack.map((s) => s.bangleId).join(',')}`;
    const currentLooks = savedBangleLooksRef.current;
    const existing = currentLooks.find((l) => l.signature === signature);
    if (existing) {
      const updated = currentLooks.filter((l) => l.id !== existing.id);
      savedBangleLooksRef.current = updated;
      setSavedBangleLooks(updated);
      return { saved: false, empty: false };
    }
    const leadBangle = getBangle(activeStack[0]?.bangleId);
    const title =
      activeStack.length === 1
        ? leadBangle?.title || 'Single Bangle'
        : `${leadBangle?.title || 'Custom Stack'} +${activeStack.length - 1}`;
    const newLook = {
      id: `bangle-look-${Date.now()}`,
      signature,
      title,
      stackIds: activeStack.map((s) => s.bangleId),
      skinToneId: activeTone,
      createdAt: new Date().toISOString(),
    };
    const nextLooks = [newLook, ...currentLooks];
    savedBangleLooksRef.current = nextLooks;
    setSavedBangleLooks(nextLooks);
    return { saved: true, look: newLook };
  }, [getBangle]);

  const removeBangleLook = useCallback((lookId) => {
    const nextLooks = savedBangleLooksRef.current.filter((l) => l.id !== lookId);
    savedBangleLooksRef.current = nextLooks;
    setSavedBangleLooks(nextLooks);
  }, []);

  const loadBangleLook = useCallback(
    (look) => {
      if (!look) return;
      if (look.skinToneId) setSkinToneId(look.skinToneId);
      if (Array.isArray(look.stackIds)) {
        applyPresetComposition(look.stackIds);
      }
    },
    [applyPresetComposition, setSkinToneId],
  );

  const resolvedStack = useMemo(
    () =>
      stack
        .map((slot) => {
          const bangle = getBangle(slot.bangleId);
          return bangle ? { ...slot, bangle } : null;
        })
        .filter(Boolean),
    [stack, getBangle],
  );

  const value = useMemo(
    () => ({
      bangles,
      bangleCategories,
      presets: BANGLE_STACK_COMPOSITIONS,
      loading,
      refresh,
      getBangle,
      stack: resolvedStack,
      canUndo: history.length > 0,
      selectedSlotUid,
      setSelectedSlotUid,
      skinToneId,
      setSkinToneId,
      handTilt,
      setHandTilt,
      addBangleToStack,
      duplicateSlot,
      removeSlot,
      moveSlot,
      undoStack,
      clearStack,
      applyPresetComposition,
      startTryOnWithBangle,
      savedBangles,
      savedBangleItems,
      toggleSavedBangle,
      removeSavedBangle,
      savedBangleLooks,
      isCurrentBangleLookSaved,
      toggleSaveCurrentBangleLook,
      removeBangleLook,
      loadBangleLook,
    }),
    [
      bangles,
      bangleCategories,
      loading,
      refresh,
      getBangle,
      resolvedStack,
      history.length,
      selectedSlotUid,
      skinToneId,
      setSkinToneId,
      handTilt,
      addBangleToStack,
      duplicateSlot,
      removeSlot,
      moveSlot,
      undoStack,
      clearStack,
      applyPresetComposition,
      startTryOnWithBangle,
      savedBangles,
      savedBangleItems,
      toggleSavedBangle,
      removeSavedBangle,
      savedBangleLooks,
      isCurrentBangleLookSaved,
      toggleSaveCurrentBangleLook,
      removeBangleLook,
      loadBangleLook,
    ],
  );

  return <BanglesContext.Provider value={value}>{children}</BanglesContext.Provider>;
}

export function useBangles() {
  const ctx = useContext(BanglesContext);
  if (!ctx) {
    throw new Error('useBangles must be used within BanglesProvider');
  }
  return ctx;
}

export default BanglesContext;
