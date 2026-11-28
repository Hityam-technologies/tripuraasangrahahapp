import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Path,
} from 'react-native-svg';
import { useTabBar } from '../context/tabBarContext';
import FloatingCartBar from './floatingCartBar';

/**
 * Home Icon
 * Minimal architectural pavilion silhouette with arched doorway.
 */
function HomeIcon({ size = 25, isFocused = true, color = '#000000' }) {
  if (isFocused) {
    return (
      <Svg width={size} height={size} viewBox="0 0 26 26" fill="none">
        <Path
          d="M 13 3.2 L 3.8 11.4 C 3.4 11.8 3.6 12.5 4.2 12.5 H 5.5 V 20.4 C 5.5 21.6 6.4 22.5 7.6 22.5 H 18.4 C 19.6 22.5 20.5 21.6 20.5 20.4 V 12.5 H 21.8 C 22.4 12.5 22.6 11.8 22.2 11.4 L 13 3.2 Z"
          fill={color}
        />
        <Path
          d="M 10.7 22.5 V 17 C 10.7 15.6 11.7 14.6 13 14.6 C 14.3 14.6 15.3 15.6 15.3 17 V 22.5 Z"
          fill="#FFFFFF"
        />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 26 26" fill="none">
      <Path
        d="M 3.6 11.8 L 13 3.4 L 22.4 11.8"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M 6 9.8 V 20 C 6 21.2 6.9 22 8 22 H 18 C 19.1 22 20 21.2 20 20 V 9.8"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M 10.6 22 V 16.8 C 10.6 15.5 11.6 14.5 13 14.5 C 14.4 14.5 15.4 15.5 15.4 16.8 V 22"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Search Icon
 * Exact match: circle lens with diagonal straight handle.
 */
function SearchIcon({ size = 25, isFocused = false, color = '#787B86' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 26 26" fill="none">
      <Circle
        cx="11.5"
        cy="11"
        r="7.2"
        stroke={color}
        strokeWidth={isFocused ? 2.4 : 2}
      />
      <Path
        d="M 16.8 16.3 L 21.8 21.3"
        stroke={color}
        strokeWidth={isFocused ? 2.4 : 2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/**
 * Wardrobe Icon
 * Luxury clothes hanger with curved hook and triangular drape base.
 */
function WardrobeIcon({ size = 25, isFocused = false, color = '#787B86' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 26 26" fill="none">
      {/* Top hook */}
      <Path
        d="M 13 8 C 13 6.3 14.1 5 15.4 5 C 16.7 5 17.6 6 17.4 7.2 C 17.1 8.4 15.6 9.5 14 10.3 L 13 11"
        stroke={color}
        strokeWidth={isFocused ? 2.4 : 2}
        strokeLinecap="round"
      />
      {/* Triangle hanger frame */}
      <Path
        d="M 13 11 L 4.2 16.8 C 3.6 17.2 3.9 18.2 4.7 18.2 H 21.3 C 22.1 18.2 22.4 17.2 21.8 16.8 L 13 11 Z"
        stroke={color}
        strokeWidth={isFocused ? 2.4 : 2}
        strokeLinejoin="round"
        fill={isFocused ? color : 'none'}
      />
      {/* Lower horizontal drape bar accent */}
      <Path
        d="M 7 18.2 V 19.5 C 7 20.3 7.7 21 8.5 21 H 17.5 C 18.3 21 19 20.3 19 19.5 V 18.2"
        stroke={color}
        strokeWidth={isFocused ? 2 : 1.7}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/**
 * Wishlist Icon
 * Exact match: elegant heart outline.
 */
function WishlistIcon({ size = 25, isFocused = false, color = '#787B86' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 26 26" fill="none">
      <Path
        d="M 13 22 C 12.6 22 12.2 21.8 11.9 21.5 C 6.8 16.8 3.5 13.7 3.5 9.8 C 3.5 6.6 6 4 9.2 4 C 11 4 12.5 4.8 13 5.9 C 13.5 4.8 15 4 16.8 4 C 20 4 22.5 6.6 22.5 9.8 C 22.5 13.7 19.2 16.8 14.1 21.5 C 13.8 21.8 13.4 22 13 22 Z"
        stroke={color}
        strokeWidth={isFocused ? 2.4 : 2}
        strokeLinejoin="round"
        fill={isFocused ? color : 'none'}
      />
    </Svg>
  );
}

/**
 * Account Icon
 * Clean minimal person portrait silhouette matching the tab bar weight.
 */
function AccountIcon({ size = 25, isFocused = false, color = '#787B86' }) {
  if (isFocused) {
    return (
      <Svg width={size} height={size} viewBox="0 0 26 26" fill="none">
        <Circle cx="13" cy="8.2" r="4.3" fill={color} />
        <Path
          d="M 4.6 21.2 C 4.6 17.2 8.2 14.8 13 14.8 C 17.8 14.8 21.4 17.2 21.4 21.2 C 21.4 21.9 20.8 22.4 20.1 22.4 H 5.9 C 5.2 22.4 4.6 21.9 4.6 21.2 Z"
          fill={color}
        />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 26 26" fill="none">
      <Circle
        cx="13"
        cy="8.2"
        r="4.1"
        stroke={color}
        strokeWidth="2"
      />
      <Path
        d="M 5 21 C 5 17.3 8.4 15 13 15 C 17.6 15 21 17.3 21 21 C 21 21.8 20.3 22.2 19.5 22.2 H 6.5 C 5.7 22.2 5 21.8 5 21 Z"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * CustomBottomTabBar
 * Spacious 4-tab white bottom bar: Home, Search, Wishlist, Account
 */
/**
 * TabBarButton with subtle spring bounce animation when activated
 */
function TabBarButton({
  isFocused,
  config,
  options,
  onPress,
  onLongPress,
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isFocused) {
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.9,
          duration: 90,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 4,
          tension: 110,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isFocused, scaleAnim]);

  const activeColor = '#000000';
  const inactiveColor = '#8E8E93';
  const itemColor = isFocused ? activeColor : inactiveColor;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={options.tabBarAccessibilityLabel || config.label}
      activeOpacity={0.7}
      onPress={onPress}
      onLongPress={onLongPress}
      className="flex-1 h-full items-center justify-center pt-1">
      {/* Animated Tab Icon */}
      <Animated.View
        style={{ transform: [{ scale: scaleAnim }] }}
        className="items-center justify-center h-[28px]">
        {config.renderIcon(isFocused, itemColor)}
      </Animated.View>

      {/* Tab Label */}
      <Text
        numberOfLines={1}
        style={{
          color: itemColor,
          fontSize: 11.5,
          fontFamily: config.fontFamily || 'Comfortaa-Bold',
          letterSpacing: -0.2,
          marginTop: 3.5,
          ...(Platform.OS === 'ios' ? { fontWeight: '700' } : {}),
        }}>
        {config.label}
      </Text>
    </TouchableOpacity>
  );
}

function CustomBottomTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 12);

  const tabMap = {
    HomeTab: {
      label: 'Home',
      renderIcon: (isFocused, color) => (
        <HomeIcon size={25} isFocused={isFocused} color={color} />
      ),
    },
    CollectionsTab: {
      label: 'Collections',
      renderIcon: (isFocused, color) => (
        <SearchIcon size={25} isFocused={isFocused} color={color} />
      ),
    },
    WardrobeTab: {
      label: 'Wardrobe',
      renderIcon: (isFocused, color) => (
        <WardrobeIcon size={25} isFocused={isFocused} color={color} />
      ),
    },
    WishlistTab: {
      label: 'Wardrobe',
      renderIcon: (isFocused, color) => (
        <WardrobeIcon size={25} isFocused={isFocused} color={color} />
      ),
    },
    CommunityTab: {
      label: 'Account',
      fontFamily: 'Comfortaa-Bold',
      renderIcon: (isFocused, color) => (
        <AccountIcon size={25} isFocused={isFocused} color={color} />
      ),
    },
  };

  const { tabBarTranslateY } = useTabBar();

  return (
    <Animated.View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 999,
        alignItems: 'center',
        transform: [{ translateY: tabBarTranslateY }],
      }}>
      {/* Floating Cart Button when cart is not empty */}
      <FloatingCartBar navigation={navigation} />

      {/* Spacious White Tab Bar Body with Gentle Top Corner Radius */}
      <View
        style={{
          width: '100%',
          backgroundColor: '#FFFFFF',
          borderTopLeftRadius: 18,
          borderTopRightRadius: 18,
          paddingBottom: bottomPadding,
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: -3 },
          shadowOpacity: 0.05,
          shadowRadius: 10,
          elevation: 10,
          borderTopWidth: 1,
          borderColor: '#EFEFEF',
        }}>
        <View className="flex-row items-center h-[62px]">
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;
            const config = tabMap[route.name] || {
              label: options.tabBarLabel || route.name,
              renderIcon: () => null,
            };

            const activeColor = '#000000';
            const inactiveColor = '#8E8E93';
            const itemColor = isFocused ? activeColor : inactiveColor;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                // jumpTo triggers the built-in tab screen animation for every tab
                if (typeof navigation.jumpTo === 'function') {
                  navigation.jumpTo(route.name);
                } else {
                  navigation.navigate(route.name);
                }
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <TabBarButton
                key={route.key}
                isFocused={isFocused}
                config={config}
                options={options}
                onPress={onPress}
                onLongPress={onLongPress}
              />
            );
          })}
        </View>
      </View>
    </Animated.View>
  );
}

export default CustomBottomTabBar;
