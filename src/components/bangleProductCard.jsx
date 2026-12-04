import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import colours from '../assets/colours';
import BangleArtwork from './bangleArtwork';

function TryOnSparkleIcon({ size = 11, color = '#FFFFFF' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path d="M 3 6.5 V 4.5 C 3 3.7 3.7 3 4.5 3 H 6.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <Path d="M 13.5 3 H 15.5 C 16.3 3 17 3.7 17 4.5 V 6.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <Path d="M 3 13.5 V 15.5 C 3 16.3 3.7 17 4.5 17 H 6.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <Path d="M 13.5 17 H 15.5 C 16.3 17 17 16.3 17 15.5 V 13.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <Path
        d="M 10 5.5 C 10 7.8 11.8 10 14.5 10 C 11.8 10 10 12.2 10 14.5 C 10 12.2 8.2 10 5.5 10 C 8.2 10 10 7.8 10 5.5 Z"
        fill={color}
      />
    </Svg>
  );
}

function AnimatedBangleTryOnButton({ onPress, isCompact }) {
  const pulseAnim = useRef(new Animated.Value(0)).current;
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

    const sheenLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(sheenAnim, {
          toValue: 1,
          duration: 750,
          easing: Easing.out(Easing.quad),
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
    sheenLoop.start();
    return () => {
      pulseLoop.stop();
      sheenLoop.stop();
    };
  }, [pulseAnim, sheenAnim]);

  const containerScale = Animated.multiply(
    pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }),
    pressScale,
  );
  const sheenTranslateX = sheenAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-50, 95],
  });

  return (
    <Animated.View style={{ transform: [{ scale: containerScale }] }}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        onPressIn={() => {
          Animated.spring(pressScale, {
            toValue: 0.94,
            useNativeDriver: true,
            speed: 40,
            bounciness: 0,
          }).start();
        }}
        onPressOut={() => {
          Animated.spring(pressScale, {
            toValue: 1,
            useNativeDriver: true,
            speed: 22,
            bounciness: 8,
          }).start();
        }}
        style={[
          styles.tryOnButton,
          isCompact ? styles.tryOnButtonCompact : styles.tryOnButtonWide,
        ]}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.sheenOverlay,
            { transform: [{ translateX: sheenTranslateX }, { rotate: '22deg' }] },
          ]}>
          <Svg width="18" height="50">
            <Defs>
              <LinearGradient id="bangleSheen" x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.45" />
                <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect width="18" height="50" fill="url(#bangleSheen)" />
          </Svg>
        </Animated.View>

        <TryOnSparkleIcon size={isCompact ? 10 : 11.5} color="#FFFFFF" />
        <Text style={[styles.tryOnLabel, isCompact ? styles.tryOnLabelCompact : styles.tryOnLabelWide]}>
          Try On
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

/**
 * BangleProductCard
 *
 * Strictly visual luxury card for bangles (image/artwork gallery, title,
 * save heart, and Try On trigger — intentionally omits price or text specs).
 */
function BangleProductCard({
  bangle,
  cardWidth,
  isSaved = false,
  onPress,
  onTryOn,
  onToggleSave,
  showRemoveButton = false,
  style,
}) {
  const imageList = bangle
    ? Array.isArray(bangle.images) && bangle.images.length > 0
      ? bangle.images
      : bangle.image
        ? [bangle.image]
        : []
    : [];

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [imageWidth, setImageWidth] = useState(cardWidth || 0);
  const scrollRef = useRef(null);
  const isCompact = typeof cardWidth === 'number' && cardWidth < 240;

  useEffect(() => {
    if (cardWidth) {
      setImageWidth((prev) => (Math.abs(cardWidth - prev) > 1 ? cardWidth : prev));
    }
    setActiveImageIndex(0);
    scrollRef.current?.scrollTo?.({ x: 0, animated: false });
  }, [cardWidth]);

  if (!bangle) return null;

  const handleScroll = (event) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const targetWidth = imageWidth || cardWidth || 0;
    if (targetWidth > 0) {
      const idx = Math.round(offsetX / targetWidth);
      if (idx !== activeImageIndex && idx >= 0 && idx < imageList.length) {
        setActiveImageIndex(idx);
      }
    }
  };

  return (
    <View
      style={[
        styles.card,
        isCompact ? styles.cardCompactMargin : styles.cardWideMargin,
        { width: cardWidth || '100%' },
        style,
      ]}>
      {/* Visual Bangle Gallery / Studio Artwork */}
      <View
        onLayout={(e) => {
          const w = Math.round(e.nativeEvent.layout.width);
          if (w > 0 && Math.abs(w - imageWidth) > 1) {
            setImageWidth(w);
          }
        }}
        style={[styles.mediaFrame, { aspectRatio: isCompact ? 16 / 11.5 : 16 / 7.5 }]}>
        {imageList.length > 1 ? (
          <ScrollView
            key={`bangle-gallery-${bangle.id}-${isCompact ? 'grid' : 'wide'}`}
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled={true}
            scrollEventThrottle={16}
            onScroll={handleScroll}
            style={styles.fullSize}>
            {imageList.map((img, idx) => (
              <TouchableOpacity
                key={idx}
                activeOpacity={0.96}
                onPress={() => onPress?.(bangle)}
                style={[styles.slideItem, { width: imageWidth || cardWidth || '100%' }]}>
                <Image source={img} style={styles.fullSize} resizeMode="cover" />
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <TouchableOpacity
            activeOpacity={0.96}
            onPress={() => onPress?.(bangle)}
            style={styles.fullSize}>
            {imageList[0] ? (
              <Image source={imageList[0]} style={styles.fullSize} resizeMode="cover" />
            ) : (
              <BangleArtwork bangle={bangle} idPrefix={`card_${bangle.id}_`} />
            )}
          </TouchableOpacity>
        )}

        {imageList.length > 1 && (
          <View style={styles.counterBadge}>
            <Text style={styles.counterText}>
              {activeImageIndex + 1}/{imageList.length}
            </Text>
          </View>
        )}

        {!showRemoveButton && (
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => onToggleSave?.(bangle.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel={isSaved ? 'Remove bangle from wardrobe' : 'Save bangle'}
            style={[
              styles.heartBtn,
              isCompact ? styles.heartBtnCompact : styles.heartBtnWide,
            ]}>
            <Icon
              name={isSaved ? 'heart' : 'heart-outline'}
              size={isCompact ? 13 : 14.5}
              color={isSaved ? colours.saffron || '#BF5B21' : '#1A1715'}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Visual Footer: Title + Try On Action (no text details/specs) */}
      <View style={isCompact ? styles.footerCompact : styles.footerWide}>
        <TouchableOpacity activeOpacity={0.9} onPress={() => onPress?.(bangle)}>
          <Text
            numberOfLines={2}
            style={[styles.title, isCompact ? styles.titleCompact : styles.titleWide]}>
            {bangle.title}
          </Text>
        </TouchableOpacity>

        <View style={styles.actionRow}>
          <Text
            numberOfLines={1}
            style={[styles.priceText, isCompact ? styles.priceTextCompact : styles.priceTextWide]}>
            {bangle.price || ''}
          </Text>
          <AnimatedBangleTryOnButton
            isCompact={isCompact}
            onPress={() => onTryOn?.(bangle)}
          />
        </View>
      </View>

      {showRemoveButton && (
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => onToggleSave?.(bangle.id)}
          style={[
            styles.removeBar,
            isCompact ? styles.removeBarCompact : styles.removeBarWide,
          ]}>
          <Icon name="trash-outline" size={isCompact ? 12 : 13.5} color="#8A8277" />
          <Text style={[styles.removeText, isCompact ? styles.removeTextCompact : styles.removeTextWide]}>
            Remove
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F0ECE4',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardCompactMargin: {
    marginBottom: 12,
  },
  cardWideMargin: {
    marginBottom: 14,
  },
  mediaFrame: {
    width: '100%',
    backgroundColor: '#F8F6F2',
    position: 'relative',
  },
  fullSize: {
    width: '100%',
    height: '100%',
  },
  slideItem: {
    height: '100%',
  },
  counterBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(20, 18, 24, 0.62)',
    paddingHorizontal: 5.5,
    paddingVertical: 2,
    borderRadius: 6,
  },
  counterText: {
    fontFamily: 'Manrope-Bold',
    fontSize: 9,
    color: '#FFFFFF',
  },
  heartBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2.5,
    elevation: 2,
  },
  heartBtnCompact: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  heartBtnWide: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  footerCompact: {
    paddingHorizontal: 9,
    paddingTop: 7,
    paddingBottom: 9,
  },
  footerWide: {
    paddingHorizontal: 12,
    paddingTop: 9,
    paddingBottom: 11,
  },
  title: {
    fontFamily: 'Comfortaa-Bold',
    color: '#161413',
    letterSpacing: -0.2,
  },
  titleCompact: {
    fontSize: 12,
    lineHeight: 16,
    minHeight: 32,
    marginBottom: 7,
  },
  titleWide: {
    fontSize: 14,
    lineHeight: 19,
    minHeight: 20,
    marginBottom: 8,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceText: {
    fontFamily: 'Manrope-Bold',
    color: '#161413',
    letterSpacing: -0.3,
  },
  priceTextCompact: {
    fontSize: 14,
  },
  priceTextWide: {
    fontSize: 16.5,
  },
  tryOnButton: {
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.saffron || '#BF5B21',
    borderRadius: 10,
    shadowColor: colours.saffron || '#BF5B21',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  tryOnButtonCompact: {
    paddingHorizontal: 10,
    paddingVertical: 5.5,
  },
  tryOnButtonWide: {
    paddingHorizontal: 13,
    paddingVertical: 6.5,
  },
  sheenOverlay: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 18,
  },
  tryOnLabel: {
    fontFamily: 'Manrope-Bold',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  tryOnLabelCompact: {
    fontSize: 10.5,
    marginLeft: 4.5,
  },
  tryOnLabelWide: {
    fontSize: 11.5,
    marginLeft: 4.5,
  },
  removeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F5EFEB',
    backgroundColor: '#FAFAF8',
    gap: 5,
  },
  removeBarCompact: {
    paddingVertical: 6,
  },
  removeBarWide: {
    paddingVertical: 7.5,
  },
  removeText: {
    fontFamily: 'Manrope-SemiBold',
    color: '#6E675D',
  },
  removeTextCompact: {
    fontSize: 10.5,
  },
  removeTextWide: {
    fontSize: 11.5,
  },
});

export default BangleProductCard;
