import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  View,
} from 'react-native';
import { catalogImageUrl } from '../api/media';

/**
 * HeroCarousel
 * Auto-advancing still images for the home hero (carousel mode).
 * Fades between slides after the admin interval — and only once the next
 * image has finished loading. Calls onReady when the first image can display.
 */
function HeroCarousel({
  images = [],
  intervalMs = 4500,
  width,
  height,
  onReady,
  active = true,
}) {
  const slides = useMemo(
    () =>
      (Array.isArray(images) ? images : [])
        .map((item, index) => {
          const raw = typeof item === 'string' ? item : item?.url;
          if (!raw || !/^https?:\/\//i.test(String(raw).trim())) return null;
          return {
            id: item?.id || `slide-${index}`,
            uri: catalogImageUrl(String(raw).trim()),
          };
        })
        .filter(Boolean),
    [images],
  );

  const slideKey = slides.map((s) => s.uri).join('|');
  const [index, setIndex] = useState(0);
  const [loadedMap, setLoadedMap] = useState({});
  const fade = useRef(new Animated.Value(1)).current;
  const readySent = useRef(false);
  const indexRef = useRef(0);
  const loadedRef = useRef({});
  const transitioningRef = useRef(false);

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    loadedRef.current = loadedMap;
  }, [loadedMap]);

  const markLoaded = useCallback((uri) => {
    if (!uri) return;
    setLoadedMap((prev) => (prev[uri] ? prev : { ...prev, [uri]: true }));
  }, []);

  useEffect(() => {
    readySent.current = false;
    transitioningRef.current = false;
    setIndex(0);
    indexRef.current = 0;
    setLoadedMap({});
    loadedRef.current = {};
    fade.setValue(1);
  }, [slideKey, fade]);

  useEffect(() => {
    if (!slides.length) return undefined;
    let cancelled = false;
    slides.forEach((slide) => {
      Image.prefetch(slide.uri)
        .then(() => {
          if (!cancelled) markLoaded(slide.uri);
        })
        .catch(() => {});
    });
    return () => {
      cancelled = true;
    };
  }, [slideKey, slides, markLoaded]);

  const markReady = useCallback(() => {
    if (readySent.current) return;
    readySent.current = true;
    onReady?.();
  }, [onReady]);

  const waitUntilLoaded = useCallback((uri) => {
    return new Promise((resolve) => {
      if (!uri || loadedRef.current[uri]) {
        resolve(true);
        return;
      }

      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearInterval(poll);
        clearTimeout(safety);
        markLoaded(uri);
        resolve(true);
      };

      Image.prefetch(uri).then(finish).catch(finish);
      const poll = setInterval(() => {
        if (loadedRef.current[uri]) finish();
      }, 80);
      const safety = setTimeout(finish, 8000);
    });
  }, [markLoaded]);

  useEffect(() => {
    if (!active || slides.length < 2) return undefined;

    let cancelled = false;
    let timeoutId = null;
    const waitMs = Math.min(20000, Math.max(2000, Number(intervalMs) || 4500));

    const schedule = () => {
      if (cancelled) return;
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        goToNext();
      }, waitMs);
    };

    const goToNext = async () => {
      if (cancelled || transitioningRef.current) return;

      const next = (indexRef.current + 1) % slides.length;
      const nextUri = slides[next]?.uri;
      if (!nextUri) return;

      // Wait until the next image is loaded, then fade
      await waitUntilLoaded(nextUri);
      if (cancelled || transitioningRef.current) return;

      transitioningRef.current = true;
      Animated.timing(fade, {
        toValue: 0,
        duration: 380,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished || cancelled) {
          fade.setValue(1);
          transitioningRef.current = false;
          schedule();
          return;
        }

        indexRef.current = next;
        setIndex(next);
        Animated.timing(fade, {
          toValue: 1,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start(() => {
          transitioningRef.current = false;
          schedule();
        });
      });
    };

    schedule();

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      fade.stopAnimation();
      transitioningRef.current = false;
    };
  }, [active, slides, slideKey, intervalMs, fade, waitUntilLoaded]);

  if (!slides.length) {
    return <View style={[styles.fill, { width, height, backgroundColor: '#120E0C' }]} />;
  }

  const current = slides[index] || slides[0];

  return (
    <View style={[styles.fill, { width, height, backgroundColor: '#120E0C' }]}>
      <Animated.View style={[styles.fill, { opacity: fade }]}>
        <Image
          key={current.id}
          source={{ uri: current.uri }}
          style={{ width, height }}
          resizeMode="cover"
          onLoad={() => {
            markLoaded(current.uri);
            markReady();
          }}
          onError={() => {
            markLoaded(current.uri);
            markReady();
          }}
        />
      </Animated.View>

      {slides.length > 1 ? (
        <View style={styles.dots} pointerEvents="none">
          {slides.map((slide, i) => (
            <View
              key={slide.id}
              style={[styles.dot, i === index ? styles.dotActive : null]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    overflow: 'hidden',
  },
  dots: {
    position: 'absolute',
    bottom: 28,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  dotActive: {
    width: 16,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
});

export default HeroCarousel;
