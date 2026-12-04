import React, { useEffect, useId, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import colours from '../assets/colours';

/**
 * TryOnSparkleIcon
 * Minimal camera viewfinder brackets framing an AI sparkle star.
 */
function TryOnSparkleIcon({ size = 11, color = '#FFFFFF' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        d="M 3 6.5 V 4.5 C 3 3.7 3.7 3 4.5 3 H 6.5"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <Path
        d="M 13.5 3 H 15.5 C 16.3 3 17 3.7 17 4.5 V 6.5"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <Path
        d="M 3 13.5 V 15.5 C 3 16.3 3.7 17 4.5 17 H 6.5"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <Path
        d="M 13.5 17 H 15.5 C 16.3 17 17 16.3 17 15.5 V 13.5"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <Path
        d="M 10 5.5 C 10 7.8 11.8 10 14.5 10 C 11.8 10 10 12.2 10 14.5 C 10 12.2 8.2 10 5.5 10 C 8.2 10 10 7.8 10 5.5 Z"
        fill={color}
      />
    </Svg>
  );
}

/**
 * AnimatedTryOnButton
 * Gold-trimmed saffron pill with gentle pulse, twinkling sparkle, and sheen sweep.
 */
function AnimatedTryOnButton({ onPress, isCompact }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const sheenGradId = `tryOnSheen_${uid}`;

  const pulseAnim = useRef(new Animated.Value(0)).current;
  const sparkleAnim = useRef(new Animated.Value(0)).current;
  const sheenAnim = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    const sparkleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleAnim, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sparkleAnim, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    );

    const sheenLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(2000),
        Animated.timing(sheenAnim, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(sheenAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );

    pulseLoop.start();
    sparkleLoop.start();
    sheenLoop.start();

    return () => {
      pulseLoop.stop();
      sparkleLoop.stop();
      sheenLoop.stop();
    };
  }, [pulseAnim, sparkleAnim, sheenAnim]);

  const handlePressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.92,
      speed: 40,
      bounciness: 4,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      speed: 26,
      bounciness: 8,
      useNativeDriver: true,
    }).start();
  };

  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.03],
  });
  const combinedScale = Animated.multiply(pressScale, pulseScale);

  const sparkleScale = sparkleAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.92, 1.18, 0.92],
  });
  const sparkleRotate = sparkleAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['-8deg', '12deg', '-8deg'],
  });
  const sheenTranslateX = sheenAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-50, 90],
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      accessibilityRole="button"
      accessibilityLabel="Try On saree"
      style={styles.tryOnMotionWrap}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.tryOnPill,
          isCompact ? styles.tryOnPillCompact : styles.tryOnPillWide,
          { transform: [{ scale: combinedScale }] },
        ]}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.sheenStrip,
            { transform: [{ translateX: sheenTranslateX }, { rotate: '22deg' }] },
          ]}>
          <Svg width="18" height="50">
            <Defs>
              <LinearGradient id={sheenGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.45" />
                <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect width="18" height="50" fill={`url(#${sheenGradId})`} />
          </Svg>
        </Animated.View>

        <Animated.View
          pointerEvents="none"
          style={{ transform: [{ scale: sparkleScale }, { rotate: sparkleRotate }] }}>
          <TryOnSparkleIcon size={isCompact ? 10 : 11.5} color="#FFFFFF" />
        </Animated.View>

        <Text style={[styles.tryOnText, isCompact ? styles.tryOnTextCompact : styles.tryOnTextWide]}>
          Try On
        </Text>
      </Animated.View>
    </Pressable>
  );
}

/**
 * SareeProductCard
 *
 * Signature Silk-Framed Single-Image Exhibition Card:
 * - Warm ivory gallery mat rimmed with subtle antique temple gold
 * - Tall single cover image edge-to-edge inside the frame (0.68 portrait in grid, 0.92 in wide)
 * - Smooth bottom scrim carrying only the price and gold-trimmed Try On pill
 * - No title, repeated fabric/zari captions, or multi-image clutter; full details open on tap
 */
function SareeProductCard({
  product,
  cardWidth,
  isWishlisted = false,
  onPress,
  onTryOn,
  onToggleWishlist,
  onRemoveFromWishlist,
  showRemoveButton = false,
  style,
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const scrimGradId = `sareeCardScrim_${uid}`;
  const isCompact = typeof cardWidth === 'number' && cardWidth < 240;

  if (!product) return null;

  const coverImage =
    product.image ||
    (Array.isArray(product.images) && product.images.length > 0
      ? product.images[0]
      : null);

  const openDetails = () => onPress?.(product);

  return (
    <View
      style={[
        styles.outerFrame,
        isCompact ? styles.outerFrameCompact : styles.outerFrameWide,
        { width: cardWidth || '100%' },
        style,
      ]}>
      {/* Framed Tall Single Cover Image */}
      <View
        style={[
          styles.mediaStage,
          isCompact ? styles.mediaStageCompact : styles.mediaStageWide,
        ]}>
        {coverImage ? (
          <Image
            source={coverImage}
            style={styles.fullFill}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.emptyArtwork}>
            <Icon name="diamond-outline" size={26} color={colours.primary} />
          </View>
        )}

        {/* Smooth Velvet-Maroon Scrim across lower half for clean contrast */}
        <View pointerEvents="none" style={styles.scrimContainer}>
          <Svg width="100%" height="100%" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id={scrimGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#1A0E0C" stopOpacity="0" />
                <Stop offset="42%" stopColor="#1A0E0C" stopOpacity="0.28" />
                <Stop offset="76%" stopColor="#160B09" stopOpacity="0.72" />
                <Stop offset="100%" stopColor="#120807" stopOpacity="0.92" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${scrimGradId})`} />
          </Svg>
        </View>

        {/* Delicate Inner Gold-Ivory Hairline Bevel */}
        <View
          pointerEvents="none"
          style={[
            styles.innerBevel,
            isCompact ? styles.innerBevelCompact : styles.innerBevelWide,
          ]}
        />

        {/* Non-overlapping Touch Layer: Upper photo opens details; bottom footer handles Price & Try On independently */}
        <View collapsable={false} style={styles.interactiveStage}>
          <TouchableOpacity
            activeOpacity={0.96}
            onPress={openDetails}
            accessibilityRole="button"
            accessibilityLabel={product.title ? `View ${product.title}` : 'View saree details'}
            style={styles.upperTapArea}
          />

          <View
            collapsable={false}
            style={[
              styles.overlayFooter,
              isCompact ? styles.overlayFooterCompact : styles.overlayFooterWide,
            ]}>
            <View collapsable={false} style={styles.actionRow}>
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={openDetails}
                style={styles.priceSlot}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                  style={[
                    styles.priceText,
                    isCompact ? styles.priceTextCompact : styles.priceTextWide,
                  ]}>
                  {product.price || ''}
                </Text>
              </TouchableOpacity>

              <AnimatedTryOnButton
                isCompact={isCompact}
                onPress={() => onTryOn?.(product)}
              />
            </View>
          </View>
        </View>

        {/* Top-Right Frosted Heritage Wishlist Badge */}
        {!showRemoveButton && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onToggleWishlist?.(product.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={isWishlisted ? 'Remove from wardrobe' : 'Save to wardrobe'}
            style={[
              styles.heartBadge,
              isCompact ? styles.heartBadgeCompact : styles.heartBadgeWide,
              isWishlisted && styles.heartBadgeActive,
            ]}>
            <Icon
              name={isWishlisted ? 'heart' : 'heart-outline'}
              size={isCompact ? 14 : 16}
              color={isWishlisted ? (colours.saffron || '#BF5B21') : '#1E1B18'}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Dedicated "Remove from Wishlist" Strip inside Frame (Wardrobe Saved Tab) */}
      {showRemoveButton && onRemoveFromWishlist && (
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => onRemoveFromWishlist(product.id)}
          accessibilityRole="button"
          accessibilityLabel="Remove from Wishlist"
          style={[
            styles.removeStrip,
            isCompact ? styles.removeStripCompact : styles.removeStripWide,
          ]}>
          <Icon
            name="trash-outline"
            size={isCompact ? 12 : 13.5}
            color="#7E7364"
          />
          <Text
            style={[
              styles.removeStripText,
              isCompact ? styles.removeStripTextCompact : styles.removeStripTextWide,
            ]}>
            Remove from Wishlist
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  outerFrame: {
    backgroundColor: '#FFFDF7',
    borderWidth: 1,
    borderColor: 'rgba(197, 162, 83, 0.42)',
    overflow: 'hidden',
    shadowColor: '#2A1D11',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  outerFrameCompact: {
    borderRadius: 20,
    padding: 4.5,
    marginBottom: 12,
  },
  outerFrameWide: {
    borderRadius: 22,
    padding: 5.5,
    marginBottom: 14,
  },
  mediaStage: {
    width: '100%',
    backgroundColor: '#F3ECE0',
    position: 'relative',
    overflow: 'hidden',
  },
  mediaStageCompact: {
    aspectRatio: 0.68,
    borderRadius: 15.5,
  },
  mediaStageWide: {
    aspectRatio: 0.92,
    borderRadius: 17,
  },
  fullFill: {
    width: '100%',
    height: '100%',
  },
  emptyArtwork: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F6EFE2',
  },
  scrimContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '34%',
  },
  innerBevel: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 1,
    borderColor: 'rgba(255, 244, 214, 0.24)',
  },
  innerBevelCompact: {
    borderRadius: 15.5,
  },
  innerBevelWide: {
    borderRadius: 17,
  },
  heartBadge: {
    position: 'absolute',
    zIndex: 20,
    backgroundColor: 'rgba(255, 253, 247, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(197, 162, 83, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 5,
  },
  interactiveStage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    justifyContent: 'flex-end',
  },
  upperTapArea: {
    flex: 1,
    width: '100%',
  },
  heartBadgeCompact: {
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  heartBadgeWide: {
    top: 11,
    right: 11,
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  heartBadgeActive: {
    backgroundColor: '#FFF7ED',
    borderColor: colours.saffron || '#BF5B21',
  },
  overlayFooter: {
    width: '100%',
    zIndex: 15,
  },
  overlayFooterCompact: {
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  overlayFooterWide: {
    paddingHorizontal: 14,
    paddingBottom: 13,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceSlot: {
    flex: 1,
    marginRight: 6,
  },
  priceText: {
    fontFamily: 'Manrope-Bold',
    color: '#FFFDF7',
    letterSpacing: -0.25,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  priceTextCompact: {
    fontSize: 14.5,
  },
  priceTextWide: {
    fontSize: 18,
  },
  tryOnMotionWrap: {
    flexShrink: 0,
    zIndex: 20,
  },
  tryOnPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.saffron || '#BF5B21',
    borderWidth: 1,
    borderColor: 'rgba(255, 226, 168, 0.55)',
    borderRadius: 999,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.28,
    shadowRadius: 5,
    elevation: 4,
  },
  tryOnPillCompact: {
    paddingHorizontal: 8.5,
    paddingVertical: 5,
  },
  tryOnPillWide: {
    paddingHorizontal: 12,
    paddingVertical: 6.5,
  },
  sheenStrip: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 18,
  },
  tryOnText: {
    fontFamily: 'Manrope-Bold',
    color: '#FFFFFF',
    marginLeft: 4.5,
    letterSpacing: 0.2,
  },
  tryOnTextCompact: {
    fontSize: 10,
  },
  tryOnTextWide: {
    fontSize: 11.5,
  },
  removeStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FBF5EA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EFE4CE',
    gap: 5,
  },
  removeStripCompact: {
    marginTop: 5,
    paddingVertical: 6,
  },
  removeStripWide: {
    marginTop: 6,
    paddingVertical: 7.5,
  },
  removeStripText: {
    fontFamily: 'Comfortaa-SemiBold',
    color: '#6E675D',
  },
  removeStripTextCompact: {
    fontSize: 10,
  },
  removeStripTextWide: {
    fontSize: 11.5,
  },
});

export const ProductCard = React.memo(SareeProductCard);
export default React.memo(SareeProductCard);
