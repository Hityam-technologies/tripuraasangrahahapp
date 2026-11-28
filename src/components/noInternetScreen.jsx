import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import colours from '../assets/colours';
import BottomSheet from './bottomSheet';

/**
 * NoInternetScreen
 *
 * Smooth bottom-sheet popup modal displayed when no internet connection is detected.
 * Built directly on the app's unified BottomSheet component:
 * - Deep dark backdrop scrim (rgba(0, 0, 0, 0.65)) covering the entire screen behind the sheet.
 * - Non-dismissible: Cannot be dismissed via backdrop tap, drag down, or hardware back button while offline.
 * - Silky smooth 60fps entrance & exit animations.
 * - Retry button CTA with loading spinner and failure feedback.
 */
function NoInternetScreen({ visible = true, onRetry, isChecking = false }) {
  const [retryFailedNotice, setRetryFailedNotice] = useState(false);

  const handlePressRetry = async () => {
    setRetryFailedNotice(false);
    if (onRetry) {
      const isOnline = await onRetry();
      if (!isOnline) {
        setRetryFailedNotice(true);
      }
    }
  };

  return (
    <BottomSheet
      visible={visible}
      dismissible={false}
      showHandle={true}
      contentContainerStyle={styles.sheetContainer}>
      <View style={styles.content}>
        {/* Soft Icon Badge */}
        <View style={styles.iconCircle}>
          <View style={styles.iconInner}>
            <Icon
              name="cloud-offline-outline"
              size={34}
              color={colours.saffron}
            />
          </View>
        </View>

        {/* Headings */}
        <Text style={styles.title}>No Internet Connection</Text>
        <Text style={styles.subtitle}>
          Your device appears to be offline. Please check your Wi-Fi or mobile data connection and try again.
        </Text>

        {/* Failure Alert Notice */}
        {retryFailedNotice ? (
          <View style={styles.noticeBox}>
            <Icon name="alert-circle-outline" size={16} color="#DC2626" />
            <Text style={styles.noticeText}>
              Still offline. Please check your network and try again.
            </Text>
          </View>
        ) : null}

        {/* Action CTA Button */}
        <TouchableOpacity
          activeOpacity={0.88}
          disabled={isChecking}
          onPress={handlePressRetry}
          style={[
            styles.retryBtn,
            isChecking && { opacity: 0.8 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Try again">
          {isChecking ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={[styles.retryBtnText, { marginLeft: 8 }]}>
                Checking Connection...
              </Text>
            </View>
          ) : (
            <Text style={styles.retryBtnText}>Try Again</Text>
          )}
        </TouchableOpacity>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetContainer: {
    paddingTop: 8,
    paddingHorizontal: 24,
  },
  content: {
    alignItems: 'center',
    paddingBottom: 6,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(191, 91, 33, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  iconInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  title: {
    fontFamily: 'Manrope-Bold',
    fontSize: 20,
    lineHeight: 26,
    color: '#161413',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'Manrope-Medium',
    fontSize: 13.5,
    lineHeight: 21,
    color: '#7D756A',
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 14,
    gap: 6,
  },
  noticeText: {
    fontFamily: 'Manrope-Medium',
    fontSize: 12.5,
    color: '#B91C1C',
  },
  retryBtn: {
    width: '100%',
    backgroundColor: colours.saffron,
    borderRadius: 16,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
    shadowColor: colours.saffron,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 4,
  },
  retryBtnText: {
    fontFamily: 'Manrope-Bold',
    fontSize: 15,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default NoInternetScreen;
