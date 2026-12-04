import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  PanResponder,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import Video, { ViewType } from 'react-native-video';
import Icon from 'react-native-vector-icons/Ionicons';
import GradientBackground from '../../../components/gradientBackground';
import { useTabBar } from '../../../context/tabBarContext';
import { useWishlist } from '../../../context/wardrobeContext';
import SareeProductCard from '../../../components/sareeProductCard';
import CategoryStoryBar from '../../../components/categoryStoryBar';
import SearchBar from '../../../components/searchBar';
import TryOnConfirmModal from '../../../components/tryOnConfirmModal';
import HeroCarousel from '../../../components/heroCarousel';
import { SectionLoader } from '../../../components/loadingSpinner';
import colours from '../../../assets/colours';
import { HERO_VIDEO } from '../../../assets/videos';
import { useCatalog } from '../../../context/catalogContext';
import { useLoading } from '../../../context/loadingContext';
import { heroPosterUrl, heroVideoUrl, originalMediaUrl } from '../../../api/media';

/**
 * Build a source react-native-video can actually open.
 * Important (Android): do NOT use android.resource:// — this library's
 * isValidScheme() rejects it and the player stays blank. Use either:
 * - Metro http(s) URL in __DEV__
 * - bare raw name "kausalya_edit" so native looks up res/raw/kausalya_edit
 */
function getHeroVideoSource() {
  const resolved = Image.resolveAssetSource(HERO_VIDEO);

  if (__DEV__ && resolved?.uri && /^https?:\/\//i.test(resolved.uri)) {
    return { uri: resolved.uri };
  }

  if (Platform.OS === 'android') {
    return { uri: 'kausalya_edit' };
  }

  return HERO_VIDEO;
}

const HERO_VIDEO_SOURCE = getHeroVideoSource();
const HERO_BUFFER_CONFIG = {
  minBufferMs: 2500,
  maxBufferMs: 12000,
  bufferForPlaybackMs: 500,
  bufferForPlaybackAfterRebufferMs: 1000,
  initialBitrate: 15000000,
};

function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0,
  );

  // Dynamic responsive screen dimensions
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const isSmallDevice = screenWidth < 375;
  const isTablet = screenWidth >= 600;
  const numColumns = isTablet ? 3 : 2;

  // Responsive Hero Height (keeps 16:9 runway video sharp without excessive vertical zoom)
  const heroHeight = Math.round(
    Math.min(Math.max(screenHeight * 0.30, 245), 295)
  );
  // Tuck hero backdrop just past RESTING_Y (heroHeight - 16) so 18px rounded sheet corners never gap
  const heroBackdropHeight = heroHeight + 16;

  // Sheet Positions:
  // 1. Resting: sits right below the hero with 16px curve overlap
  const RESTING_Y = heroHeight - 16;
  // 2. Docked: fixed at the top right below the status bar
  const DOCKED_Y = topInset + 6;
  // Sheet container total height: aligns bottom of sheet cleanly with screen height
  const sheetHeight = screenHeight - DOCKED_Y;

  // Dynamic horizontal padding & card sizing
  const hPadding = isSmallDevice ? 12 : isTablet ? 20 : 15;
  const cardGap = isSmallDevice ? 12 : 14;
  const [cardLayout, setCardLayout] = useState('grid'); // 2 cards per row default on phones!
  const [tryOnConfirmSaree, setTryOnConfirmSaree] = useState(null);

  // Device-Responsive Column Calculation:
  // Dynamically adapts based on viewport width:
  // - Large Tablets / Desktop (>= 1200px): 3 to 4 cards in a row
  // - Medium Tablets / iPad (900px - 1199px): 3 cards in a row
  // - Small Tablets / Foldables (600px - 899px): 2 cards in a row
  // - Phones (< 600px): 1 card per row in 'wide' mode; 2 in 'grid' mode
  const responsiveColumns = useMemo(() => {
    if (screenWidth >= 1200) {
      return cardLayout === 'grid' ? 4 : 3;
    }
    if (screenWidth >= 900) {
      return cardLayout === 'grid' ? 3 : 2;
    }
    if (screenWidth >= 600) {
      return 2;
    }
    // Mobile phones (< 600px)
    return cardLayout === 'grid' ? 2 : 1;
  }, [screenWidth, cardLayout]);

  const cardWidth = useMemo(() => {
    const totalGap = cardGap * (responsiveColumns - 1);
    const availableWidth = screenWidth - hPadding * 2 - totalGap;
    return Math.floor(availableWidth / responsiveColumns);
  }, [screenWidth, hPadding, cardGap, responsiveColumns]);

  const isWide = responsiveColumns === 1;

  const { hideTabBar, showTabBar } = useTabBar();
  const isFocused = useIsFocused();
  const [isDocked, setIsDocked] = useState(false);
  const isDockedRef = useRef(false);

  // Catalog (hero video URL) must load before video source effects
  const { sarees, categories, hero, loading, error, refresh } = useCatalog();
  const { navigateWithLoading } = useLoading();

  // Simple hero video: muted autoplay loop, no controls / overlays
  const videoRef = useRef(null);
  // Start empty so the bundled fallback clip does not flash before the admin URL arrives
  const [videoSource, setVideoSource] = useState(null);
  const [videoReady, setVideoReady] = useState(false);
  const fallbackStepRef = useRef(0);
  const lastHeroUriRef = useRef('');
  const carouselImages = useMemo(
    () => (Array.isArray(hero?.carouselImages) ? hero.carouselImages : []),
    [hero?.carouselImages],
  );
  const isCarouselMode =
    hero?.mode === 'carousel'
    && hero?.isActive !== false
    && carouselImages.length > 0;
  const carouselIntervalMs = Number(hero?.carouselIntervalMs) || 4500;
  const adminVideoUrl = (
    !isCarouselMode
    && hero?.isActive !== false
    && typeof hero?.videoUrl === 'string'
    && /^https?:\/\//i.test(hero.videoUrl.trim())
  ) ? hero.videoUrl.trim() : '';
  const posterUri = heroPosterUrl(hero?.posterUrl);
  const [posterLoaded, setPosterLoaded] = useState(false);

  useEffect(() => {
    setPosterLoaded(false);
  }, [posterUri]);

  const handleVideoError = useCallback(
    (err) => {
      if (__DEV__) {
        console.warn('Hero video load error:', err);
      }
      if (isCarouselMode) return;

      setVideoReady(false);
      const currentUri = typeof videoSource?.uri === 'string' ? videoSource.uri : '';
      if (!adminVideoUrl) {
        // No admin reel configured — only then use the bundled clip
        setVideoSource(HERO_VIDEO_SOURCE);
        return;
      }

      // Keep trying phone-friendly remote variants before ever using the bundled fallback
      const candidates = [
        heroVideoUrl(adminVideoUrl, 'compat'),
        heroVideoUrl(adminVideoUrl, 'raw'),
        heroVideoUrl(adminVideoUrl, 'original'),
        adminVideoUrl,
      ].filter((uri, index, list) => uri && list.indexOf(uri) === index);

      const nextIndex = fallbackStepRef.current;
      if (nextIndex < candidates.length) {
        const nextUri = candidates[nextIndex];
        fallbackStepRef.current = nextIndex + 1;
        if (nextUri !== currentUri) {
          setVideoSource({ uri: nextUri, bufferConfig: HERO_BUFFER_CONFIG });
          return;
        }
        // Same URI already failed — advance and retry once more in this tick
        fallbackStepRef.current = nextIndex + 1;
        const skip = candidates[nextIndex + 1];
        if (skip && skip !== currentUri) {
          setVideoSource({ uri: skip, bufferConfig: HERO_BUFFER_CONFIG });
        }
      }
    },
    [adminVideoUrl, isCarouselMode, videoSource],
  );

  useEffect(() => {
    // Carousel mode does not use the video player
    if (isCarouselMode) {
      setVideoSource(null);
      lastHeroUriRef.current = 'carousel';
      setVideoReady(false);
      return;
    }

    // Still loading catalog — wait on poster (not black, not bundled flash)
    if (hero == null && loading) return;

    const nextRemoteUri = adminVideoUrl ? heroVideoUrl(adminVideoUrl, 'compat') : '';
    if (nextRemoteUri === lastHeroUriRef.current) return;

    lastHeroUriRef.current = nextRemoteUri;
    fallbackStepRef.current = 0;
    setVideoReady(false);

    if (nextRemoteUri) {
      setVideoSource({
        uri: nextRemoteUri,
        bufferConfig: HERO_BUFFER_CONFIG,
      });
      return;
    }

    // Admin has no active remote reel — bundled clip is intentional fallback only
    setVideoSource(HERO_VIDEO_SOURCE);
  }, [adminVideoUrl, hero, isCarouselMode, loading]);

  const handleVideoReady = useCallback(() => {
    setVideoReady(true);
  }, []);

  const handleCarouselReady = useCallback(() => {
    setVideoReady(true);
  }, []);

  const handleVideoEnd = useCallback(() => {
    // Extra safety so the runway clip always loops
    videoRef.current?.seek(0);
  }, []);

  // 0 = logo centered while reel buffers, 1 = logo settled in the top-left
  const logoSettle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(logoSettle, {
      toValue: videoReady ? 1 : 0,
      duration: videoReady ? 820 : 240,
      easing: videoReady
        ? Easing.bezier(0.22, 1, 0.36, 1)
        : Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [videoReady, logoSettle]);

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const { wishlist, toggleWishlist } = useWishlist();

  const innerScrollRef = useRef(null);
  const searchInputRef = useRef(null);
  const lastScrollY = useRef(0);

  // sheetAnim: 0 = Resting, 1 = Docked at top
  const sheetAnim = useRef(new Animated.Value(0)).current;

  const dockSheet = useCallback(() => {
    setIsDocked(true);
    isDockedRef.current = true;
    Animated.timing(sheetAnim, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [sheetAnim]);

  const undockSheet = useCallback(() => {
    setIsDocked(false);
    isDockedRef.current = false;
    showTabBar();
    Animated.timing(sheetAnim, {
      toValue: 0,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [sheetAnim, showTabBar]);

  // Sheet container translateY
  const sheetTranslateY = sheetAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [RESTING_Y, DOCKED_Y],
  });

  const TRAVEL_DISTANCE = RESTING_Y - DOCKED_Y;

  // Smooth parallax translation on the hero logo when the sheet docks
  const heroTranslateY = sheetAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -TRAVEL_DISTANCE * 0.35],
  });

  // Soft fade on the hero logo when the overlay sheet docks
  const heroOpacity = sheetAnim.interpolate({
    inputRange: [0, 0.75, 1],
    outputRange: [1, 0.45, 0],
  });

  const logoWidth = isSmallDevice ? 175 : 210;
  const logoHeight = Math.round(logoWidth / (1672 / 941));
  const logoCornerLeft = isSmallDevice ? 2 : 4;
  const logoCornerTop = topInset + (Platform.OS === 'android' ? -20 : -2);
  const logoCenterLeft = (screenWidth - logoWidth) / 2;
  const logoCenterTop = Math.max(
    topInset + 8,
    (heroBackdropHeight - logoHeight) / 2,
  );

  const logoTranslateX = logoSettle.interpolate({
    inputRange: [0, 1],
    outputRange: [logoCenterLeft, logoCornerLeft],
  });
  const logoTranslateY = Animated.add(
    logoSettle.interpolate({
      inputRange: [0, 1],
      outputRange: [logoCenterTop, logoCornerTop],
    }),
    // Dock parallax only after the logo has settled in the corner
    Animated.multiply(logoSettle, heroTranslateY),
  );
  const logoScale = logoSettle.interpolate({
    inputRange: [0, 1],
    outputRange: [1.14, 1],
  });
  // Centered: full opacity. Corner: follow sheet fade.
  const logoOpacity = Animated.add(
    Animated.multiply(logoSettle, heroOpacity),
    logoSettle.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 0],
    }),
  );

  // PanResponder for Header Handle & Search Bar
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return (
          Math.abs(gestureState.dy) > 7 &&
          Math.abs(gestureState.dy) > Math.abs(gestureState.dx)
        );
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy < -20) {
          // Swiped up -> dock
          dockSheet();
        } else if (gestureState.dy > 20) {
          // Swiped down -> undock
          undockSheet();
        }
      },
    })
  ).current;

  // Keep bottom tab bar reliably visible on HomeScreen
  useEffect(() => {
    if (isFocused) {
      showTabBar?.();
    }
  }, [isFocused, showTabBar]);

  // Inner Scroll Handler: hides bottom tab bar on scroll down, shows on scroll up or top
  const handleInnerScroll = (event) => {
    const currentY = event.nativeEvent.contentOffset.y;
    const diff = currentY - lastScrollY.current;

    if (diff > 6 && currentY > 20) {
      // Scrolling down -> hide tab bar (goes down off-screen)
      hideTabBar?.();
    } else if (diff < -6 || currentY <= 10) {
      // Scrolling up or at top -> show tab bar
      showTabBar?.();
    }

    lastScrollY.current = currentY;
  };

  const handleInnerScrollEndDrag = (event) => {
    const currentY = event.nativeEvent.contentOffset.y;
    // Pulling down past top while docked undocks back to resting
    if (currentY <= -20 && isDockedRef.current) {
      undockSheet();
    }
  };

  // Uses built-in tab `shift` animation from TabNavigator
  const goToCollections = useCallback(
    (categoryId = 'all') => {
      navigation?.navigate?.({
        name: 'CollectionsTab',
        params: {
          category: categoryId,
          timestamp: Date.now(),
        },
        merge: true,
      });
    },
    [navigation],
  );

  const handleSelectCategory = useCallback(
    (categoryId) => {
      goToCollections(categoryId);
    },
    [goToCollections],
  );

  const openProduct = useCallback(
    (prod) => {
      navigateWithLoading(navigation, 'CardDetail', {
        sareeId: prod.id,
        product: prod,
      });
    },
    [navigation, navigateWithLoading],
  );

  const topPicksProducts = useMemo(() => {
    const featured = sarees.filter((item) => item.isFeatured);
    const list = featured.length ? featured : sarees;

    if (!searchQuery.trim()) {
      return list;
    }

    const q = searchQuery.toLowerCase();
    return list.filter((item) => {
      return (
        item.title.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        (item.weave && item.weave.toLowerCase().includes(q)) ||
        (item.fabric && item.fabric.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, sarees]);

  const filteredProducts = topPicksProducts;

  return (
    <GradientBackground idPrefix="homeOuter_" className="flex-1">
      <StatusBar
        barStyle={isDocked ? 'dark-content' : 'light-content'}
        backgroundColor="transparent"
        translucent={true}
      />

      {/* =========================================================================
          1. TOP HERO BACKDROP (Full-bleed rectangle without bottom curves)
         ========================================================================= */}
      {/* Hero: video mode OR auto-sliding carousel mode */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: heroBackdropHeight,
          zIndex: 1,
          backgroundColor: '#120E0C',
          overflow: 'hidden',
        }}
        pointerEvents="none">
        {isCarouselMode ? (
          <HeroCarousel
            images={carouselImages}
            intervalMs={carouselIntervalMs}
            width={screenWidth}
            height={heroBackdropHeight}
            active={isFocused}
            onReady={handleCarouselReady}
          />
        ) : (
          <>
            {posterUri ? (
              <Image
                source={{ uri: posterUri }}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: screenWidth,
                  height: heroBackdropHeight,
                  opacity: posterLoaded ? 1 : 0,
                }}
                resizeMode="cover"
                onLoad={() => setPosterLoaded(true)}
                onError={() => setPosterLoaded(false)}
              />
            ) : null}

            {videoSource ? (
              <Video
                key={typeof videoSource?.uri === 'string' ? videoSource.uri : 'bundled-hero'}
                ref={videoRef}
                source={videoSource}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: screenWidth,
                  height: heroBackdropHeight,
                  opacity: videoReady ? 1 : 0,
                }}
                resizeMode="cover"
                repeat
                muted
                paused={!isFocused}
                controls={false}
                poster={posterUri || undefined}
                posterResizeMode="cover"
                maxBitRate={0}
                preferredForwardBufferDuration={8}
                disableFocus
                shutterColor="transparent"
                viewType={ViewType.TEXTURE}
                playInBackground={false}
                playWhenInactive={false}
                ignoreSilentSwitch="ignore"
                preventsDisplaySleepDuringVideoPlayback={false}
                onReadyForDisplay={handleVideoReady}
                onLoad={handleVideoReady}
                onError={handleVideoError}
                onEnd={handleVideoEnd}
              />
            ) : null}
          </>
        )}
      </View>

      {/* Brand logo: centered while hero loads → slides to top-left when ready */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          zIndex: 5,
          opacity: logoOpacity,
          transform: [
            { translateX: logoTranslateX },
            { translateY: logoTranslateY },
            { scale: logoScale },
          ],
        }}>
        <Image
          source={
            hero?.logoUrl && /^https?:\/\//i.test(hero.logoUrl)
              ? { uri: originalMediaUrl(hero.logoUrl) }
              : require('../../../assets/homeLogo.png')
          }
          style={{
            width: logoWidth,
            height: logoHeight,
          }}
          resizeMode="contain"
          accessibilityRole="image"
          accessibilityLabel="Tripuraa Sangrahah Logo"
        />
      </Animated.View>

      {/* =========================================================================
          2. BOTTOM OVERLAY SHEET (Fixed Search Bar, Scrollable Inner Content)
         ========================================================================= */}
      <Animated.View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: sheetHeight,
          transform: [{ translateY: sheetTranslateY }],
          zIndex: 10,
          backgroundColor: colours.bgCenter || '#FAF7F2',
          borderTopLeftRadius: 18,
          borderTopRightRadius: 18,
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: -6 },
          shadowOpacity: 0.12,
          shadowRadius: 12,
          elevation: 10,
        }}>
        <GradientBackground
          idPrefix="homeSheet_"
          style={{
            borderTopLeftRadius: 18,
            borderTopRightRadius: 18,
            overflow: 'hidden',
          }}>
          {/* =====================================================================
              FIXED SHEET HEADER (Drag Handle + Search Bar & Filter Row)
              Stays permanently pinned at top of the sheet when docked!
             ===================================================================== */}
          <View
            {...panResponder.panHandlers}
            style={{
              backgroundColor: 'transparent',
              borderTopLeftRadius: 18,
              borderTopRightRadius: 18,
              paddingTop: isSmallDevice ? 10 : 12,
              paddingBottom: isSmallDevice ? 10 : 12,
            }}>
            {/* Subtle Top Drag Pill Handle */}
            <TouchableOpacity
              activeOpacity={0.6}
              hitSlop={{ top: 12, bottom: 12, left: 30, right: 30 }}
              onPress={() => (isDockedRef.current ? undockSheet() : dockSheet())}
              style={{ alignItems: 'center', marginBottom: isSmallDevice ? 8 : 10 }}>
              <View
                style={{
                  width: 40,
                  height: 4.5,
                  borderRadius: 3,
                  backgroundColor: '#C7BCAE',
                }}
              />
            </TouchableOpacity>

            {/* Search Bar & View Changer Row */}
            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              inputRef={searchInputRef}
              placeholder="Find your Style"
              cardLayout={cardLayout}
              onFocus={() => {
                if (!isDockedRef.current) {
                  dockSheet();
                }
              }}
              onToggleLayout={() => {
                if (!isDockedRef.current) {
                  dockSheet();
                }
                setCardLayout((prev) => (prev === 'grid' ? 'wide' : 'grid'));
              }}
              style={{
                paddingHorizontal: hPadding,
              }}
            />
          </View>

          {/* =====================================================================
            SCROLLABLE INNER CONTENT (For You + Category Tabs + Products Grid)
            Scrolls freely while the header above remains fixed!
           ===================================================================== */}
          <Animated.ScrollView
            ref={innerScrollRef}
            style={{ flex: 1 }}
            nestedScrollEnabled={true}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: hPadding,
              paddingTop: 4,
              paddingBottom: 110, // Full clearance so last cards scroll comfortably above floating bottom tab bar
            }}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={handleInnerScroll}
            onScrollBeginDrag={() => {
              if (!isDockedRef.current) {
                dockSheet();
              }
            }}
            onScrollEndDrag={handleInnerScrollEndDrag}
            bounces={true}
            overScrollMode="always">
            {/* =====================================================================
              CATEGORY SECTION HEADER (Heading: Category, Action: See all)
             ===================================================================== */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 10,
              }}>
              <Text
                style={{
                  fontFamily: 'Comfortaa-Bold',
                  fontSize: isSmallDevice ? 19 : 21,
                  color: '#161413',
                  letterSpacing: -0.3,
                }}>
                Category
              </Text>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => goToCollections('all')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text
                  style={{
                    fontFamily: 'Comfortaa-Bold',
                    fontSize: 13,
                    color: colours.saffron || '#BF5B21',
                  }}>
                  See all
                </Text>
              </TouchableOpacity>
            </View>

            {/* =====================================================================
              CATEGORY STORY BAR (Tap category -> navigates directly to Search/Collections)
             ===================================================================== */}
            {error && !loading ? (
              <Text className="font-manrope text-sm text-blue-600 mb-3" onPress={refresh}>
                {`${error} Tap to retry.`}
              </Text>
            ) : null}
            <CategoryStoryBar
              categories={categories}
              activeCategory="all"
              onSelectCategory={handleSelectCategory}
              style={{
                marginHorizontal: -hPadding,
                marginBottom: 16,
              }}
              contentContainerStyle={{
                paddingHorizontal: hPadding,
              }}
            />

            {/* =====================================================================
              SECTION HEADER: TOP PICKS (Fixed Curated Selection)
             ===================================================================== */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}>
              <Text
                style={{
                  fontFamily: 'Comfortaa-Bold',
                  fontSize: isSmallDevice ? 19 : 21,
                  color: '#161413',
                  letterSpacing: -0.3,
                }}>
                Top Picks
              </Text>
            </View>

            {/* =====================================================================
              RESPONSIVE HORIZONTAL SAREE CARDS (Fixed Curated 4 Items)
              Specially designed for landscape saree photos with color-adaptive styling
             ===================================================================== */}
            {loading && sarees.length === 0 ? (
              <SectionLoader message="Loading collection..." minHeight={220} />
            ) : (
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: responsiveColumns > 1 ? 'space-between' : 'flex-start',
                  rowGap: isSmallDevice ? 12 : 14,
                }}>
                {topPicksProducts.map((item) => (
                  <SareeProductCard
                    key={`${item.id}-${cardLayout}`}
                    product={item}
                    cardWidth={cardWidth}
                    isWishlisted={!!wishlist[item.id]}
                    onPress={openProduct}
                    onTryOn={(prod) => setTryOnConfirmSaree(prod)}
                    onToggleWishlist={toggleWishlist}
                    style={{
                      marginBottom: isWide ? 18 : (isSmallDevice ? 14 : 16),
                    }}
                  />
                ))}
              </View>
            )}

            {/* Empty Search State */}
            {!loading && filteredProducts.length === 0 && (
              <View
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: 40,
                }}>
                <Icon name="search-outline" size={38} color="#BFB8AF" />
                <Text
                  style={{
                    fontFamily: 'Comfortaa-Bold',
                    fontSize: 16,
                    color: '#1E1B18',
                    marginTop: 12,
                  }}>
                  No sarees found
                </Text>
                <Text
                  style={{
                    fontFamily: 'Comfortaa-Medium',
                    fontSize: 13,
                    color: '#8F8B98',
                    marginTop: 4,
                    textAlign: 'center',
                  }}>
                  Try exploring another weave or collection
                </Text>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    setSearchQuery('');
                    setActiveTab('all');
                  }}
                  style={{
                    marginTop: 16,
                    paddingHorizontal: 18,
                    paddingVertical: 8,
                    borderRadius: 20,
                    backgroundColor: colours.saffron || '#BF5B21',
                  }}>
                  <Text
                    style={{
                      fontFamily: 'Comfortaa-Bold',
                      fontSize: 12,
                      color: '#FFFFFF',
                    }}>
                    Reset Filters
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </Animated.ScrollView>
        </GradientBackground>
      </Animated.View>

      {/* Try-On Confirmation Modal */}
      <TryOnConfirmModal
        visible={!!tryOnConfirmSaree}
        saree={tryOnConfirmSaree}
        onConfirm={() => {
          const target = tryOnConfirmSaree;
          setTryOnConfirmSaree(null);
          navigateWithLoading(navigation, 'TryOnTab', { product: target });
        }}
        onCancel={() => setTryOnConfirmSaree(null)}
      />
    </GradientBackground>
  );
}

export default HomeScreen;
