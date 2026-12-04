import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import colours from '../assets/colours';
import { BANGLE_SKIN_TONES } from '../data';
import { MAX_WRIST_STACK, useBangles } from '../context/banglesContext';
import { usePopup } from '../context/popupContext';
import { formatInr, parseNumericPrice } from '../lib/text';
import BangleArtwork from './bangleArtwork';
import BangleHandCanvas from './bangleHandCanvas';

/**
 * BangleTryOnStudio
 *
 * Production interactive bangle hand try-on studio:
 * - Skin tone studio controls
 * - Real-time curved SVG/PNG wrist stack preview with contact occlusion
 * - Stack sequence strip with reorder (◀/▶), duplicate (+), remove (✕), undo & clear
 * - Category & preset selector dock for one-tap wrist simulation
 */
function BangleTryOnStudio({ bottomInset = 16 }) {
  const {
    bangles,
    bangleCategories,
    presets,
    stack,
    canUndo,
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
    ensureBanglesLoaded,
  } = useBangles();

  useEffect(() => {
    ensureBanglesLoaded?.();
  }, [ensureBanglesLoaded]);

  const { showAlert } = usePopup();
  const [activeFilter, setActiveFilter] = useState('all');

  const selectedSlotIndex = useMemo(
    () => stack.findIndex((s) => s.uid === selectedSlotUid),
    [stack, selectedSlotUid],
  );
  const activeSlot = selectedSlotIndex >= 0 ? stack[selectedSlotIndex] : null;

  const stackCountByBangleId = useMemo(() => {
    const counts = {};
    stack.forEach((slot) => {
      counts[slot.bangleId] = (counts[slot.bangleId] || 0) + 1;
    });
    return counts;
  }, [stack]);

  const filteredBangles = useMemo(() => {
    if (activeFilter === 'all' || activeFilter === 'presets') return bangles;
    return bangles.filter((item) => item.category === activeFilter);
  }, [activeFilter, bangles]);

  const stackTotalText = useMemo(() => {
    const sum = stack.reduce(
      (acc, slot) => acc + parseNumericPrice(slot.bangle?.numericPrice ?? slot.bangle?.price),
      0,
    );
    return sum > 0 ? formatInr(sum) : '';
  }, [stack]);

  const handleSelectBangle = (bangle) => {
    if (stack.length >= MAX_WRIST_STACK) {
      showAlert({
        title: 'Wrist Stack Full',
        message: `Up to ${MAX_WRIST_STACK} bangles can be stacked on the wrist at once.`,
      });
      return;
    }
    addBangleToStack(bangle.id);
  };

  return (
    <View style={styles.container}>
      {/* =========================================================================
          1. TOP STUDIO CONTROLS: SKIN TONES
         ========================================================================= */}
      <View style={styles.topControlsRow}>
        <View style={styles.skinGroup}>
          {BANGLE_SKIN_TONES.map((tone) => {
            const active = tone.id === skinToneId;
            return (
              <TouchableOpacity
                key={tone.id}
                activeOpacity={0.8}
                onPress={() => setSkinToneId(tone.id)}
                accessibilityLabel={`${tone.label} skin tone`}
                style={[styles.skinSwatchWrap, active && styles.skinSwatchActive]}>
                <View style={[styles.skinSwatch, { backgroundColor: tone.swatch }]} />
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* =========================================================================
          2. INTERACTIVE HAND STAGE
         ========================================================================= */}
      <View style={styles.canvasWrap}>
        <View style={styles.canvasCard}>
          <BangleHandCanvas
            stack={stack}
            skinToneId={skinToneId}
            handTilt={handTilt}
            selectedSlotUid={selectedSlotUid}
          />

          {/* Top-Left Stack Count + Studio Pose Tilt Toggle */}
          <View style={styles.topLeftOverlay}>
            <View style={styles.stackBadge}>
              <Text style={styles.stackBadgeText}>
                {stack.length}/{MAX_WRIST_STACK} on wrist{stackTotalText ? ` · ${stackTotalText}` : ''}
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setHandTilt((prev) => (prev === -10 ? 0 : prev === 0 ? 10 : -10))}
              accessibilityLabel="Rotate wrist angle"
              style={styles.tiltBtn}>
              <Icon name="sync-outline" size={12} color="#5B5044" />
              <Text style={styles.tiltBtnText}>Pose</Text>
            </TouchableOpacity>
          </View>

          {/* Top-Right Studio Watermark */}
          <View style={styles.watermarkBadge}>
            <Icon name="sparkles" size={11} color={colours.saffron || '#BF5B21'} style={{ marginRight: 4 }} />
            <Text style={styles.watermarkText}>Bangle Studio</Text>
          </View>

          {/* Floating Bottom-Right Quick Canvas Tools (Undo / Clear) */}
          <View style={styles.canvasToolsRow}>
            {canUndo && (
              <TouchableOpacity activeOpacity={0.8} onPress={undoStack} style={styles.canvasToolBtn}>
                <Icon name="arrow-undo-outline" size={13} color="#3B332A" />
                <Text style={styles.canvasToolText}>Undo</Text>
              </TouchableOpacity>
            )}
            {stack.length > 0 && (
              <TouchableOpacity activeOpacity={0.8} onPress={clearStack} style={styles.canvasToolBtn}>
                <Icon name="trash-outline" size={13} color="#8B1E2E" />
                <Text style={[styles.canvasToolText, { color: '#8B1E2E' }]}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Empty Wrist Prompt */}
          {stack.length === 0 && (
            <View pointerEvents="none" style={styles.emptyWristHint}>
              <Text style={styles.emptyWristHintText}>Tap any bangle below to place it on the hand</Text>
            </View>
          )}
        </View>
      </View>

      {/* =========================================================================
          3. WRIST ORDER SEQUENCE BAR + SELECTED SLOT MICRO-CONTROLS
         ========================================================================= */}
      {stack.length > 0 && (
        <View style={styles.sequenceSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.sequenceScroll}>
            {stack.map((slot, idx) => {
              const selected = slot.uid === selectedSlotUid;
              return (
                <TouchableOpacity
                  key={slot.uid}
                  activeOpacity={0.82}
                  onPress={() => setSelectedSlotUid(selected ? null : slot.uid)}
                  style={[styles.slotChip, selected && styles.slotChipActive]}>
                  <View style={styles.slotThumb}>
                    {slot.bangle.image ? (
                      <Image source={slot.bangle.image} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                    ) : (
                      <BangleArtwork bangle={slot.bangle} idPrefix={`seq_${idx}_`} />
                    )}
                  </View>
                  <Text numberOfLines={1} style={[styles.slotLabel, selected && styles.slotLabelActive]}>
                    {idx + 1}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {activeSlot && (
            <View style={styles.slotActionBar}>
              <TouchableOpacity
                activeOpacity={0.75}
                disabled={selectedSlotIndex <= 0}
                onPress={() => moveSlot(activeSlot.uid, -1)}
                style={[styles.slotActionBtn, selectedSlotIndex <= 0 && styles.slotActionDisabled]}>
                <Icon name="chevron-back" size={13} color="#3B332A" />
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.75}
                disabled={selectedSlotIndex >= stack.length - 1}
                onPress={() => moveSlot(activeSlot.uid, 1)}
                style={[
                  styles.slotActionBtn,
                  selectedSlotIndex >= stack.length - 1 && styles.slotActionDisabled,
                ]}>
                <Icon name="chevron-forward" size={13} color="#3B332A" />
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.75}
                disabled={stack.length >= MAX_WRIST_STACK}
                onPress={() => duplicateSlot(activeSlot.uid)}
                style={[styles.slotActionBtn, stack.length >= MAX_WRIST_STACK && styles.slotActionDisabled]}>
                <Icon name="add" size={14} color={colours.saffron || '#BF5B21'} />
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => removeSlot(activeSlot.uid)}
                style={styles.slotActionBtn}>
                <Icon name="close" size={14} color="#8B1E2E" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* =========================================================================
          4. BOTTOM BANGLE SELECTION DOCK (CATEGORY CHIPS + VISUAL BANGLE TILES)
         ========================================================================= */}
      <View style={[styles.pickerDock, { paddingBottom: Math.max(bottomInset, 10) }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterChipRow}>
          {bangleCategories.map((cat) => {
            const active = activeFilter === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                activeOpacity={0.8}
                onPress={() => setActiveFilter(cat.id)}
                style={[styles.filterChip, active && styles.filterChipActive]}>
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setActiveFilter('presets')}
            style={[styles.filterChip, activeFilter === 'presets' && styles.filterChipActive]}>
            <Icon
              name="layers-outline"
              size={11}
              color={activeFilter === 'presets' ? '#FFFFFF' : colours.saffron || '#BF5B21'}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.filterChipText, activeFilter === 'presets' && styles.filterChipTextActive]}>
              Sets
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {activeFilter === 'presets' ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.bangleStripRow}>
            {presets.map((preset) => (
              <TouchableOpacity
                key={preset.id}
                activeOpacity={0.85}
                onPress={() => applyPresetComposition(preset.bangleIds)}
                style={styles.presetCard}>
                <View style={styles.presetPreviewIcons}>
                  {preset.bangleIds.slice(0, 3).map((bId, idx) => {
                    const item = bangles.find((b) => b.id === bId) || bangles[0];
                    return (
                      <View key={idx} style={styles.presetMiniCircle}>
                        {item ? <BangleArtwork bangle={item} idPrefix={`pre_${preset.id}_${idx}_`} /> : null}
                      </View>
                    );
                  })}
                </View>
                <Text numberOfLines={1} style={styles.tileTitle}>
                  {preset.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.bangleStripRow}>
            {filteredBangles.map((item) => {
              const wornCount = stackCountByBangleId[item.id] || 0;
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.85}
                  onPress={() => handleSelectBangle(item)}
                  style={[styles.bangleTile, wornCount > 0 && styles.bangleTileActive]}>
                  <View style={styles.tileArtBox}>
                    {item.image ? (
                      <Image source={item.image} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                    ) : (
                      <BangleArtwork bangle={item} idPrefix={`dock_${item.id}_`} />
                    )}
                    {wornCount > 0 && (
                      <View style={styles.wornCountBadge}>
                        <Text style={styles.wornCountText}>{wornCount}</Text>
                      </View>
                    )}
                  </View>
                  <Text numberOfLines={1} style={styles.tileTitle}>
                    {item.title}
                  </Text>
                  {item.price ? (
                    <Text numberOfLines={1} style={styles.tilePrice}>
                      {item.price}
                    </Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 8,
  },
  skinGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  skinSwatchWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    padding: 2,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skinSwatchActive: {
    borderColor: colours.saffron || '#BF5B21',
    backgroundColor: '#FFFFFF',
  },
  skinSwatch: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 0.6,
    borderColor: 'rgba(0,0,0,0.12)',
  },
  canvasWrap: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 2,
    paddingBottom: 6,
  },
  canvasCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EDE9E2',
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  topLeftOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 10,
  },
  stackBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#EDE9E2',
  },
  stackBadgeText: {
    fontFamily: 'Manrope-Bold',
    fontSize: 10,
    color: '#3B332A',
  },
  tiltBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#EDE9E2',
    gap: 3,
  },
  tiltBtnText: {
    fontFamily: 'Manrope-Bold',
    fontSize: 10,
    color: '#5B5044',
  },
  watermarkBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#EDE9E2',
    zIndex: 10,
  },
  watermarkText: {
    fontFamily: 'Manrope-Bold',
    fontSize: 10,
    color: colours.maroon || '#6B1728',
  },
  canvasToolsRow: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    gap: 6,
    zIndex: 10,
  },
  canvasToolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8E2D5',
    gap: 4,
  },
  canvasToolText: {
    fontFamily: 'Manrope-Bold',
    fontSize: 10.5,
    color: '#3B332A',
  },
  emptyWristHint: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    backgroundColor: 'rgba(30, 27, 24, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  emptyWristHintText: {
    fontFamily: 'Manrope-SemiBold',
    fontSize: 10.5,
    color: '#FFFFFF',
  },
  sequenceSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 10,
    paddingBottom: 6,
    gap: 8,
  },
  sequenceScroll: {
    gap: 6,
    paddingRight: 6,
  },
  slotChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E8E2D5',
    padding: 3,
    paddingRight: 6,
    gap: 4,
  },
  slotChipActive: {
    borderColor: colours.saffron || '#BF5B21',
    backgroundColor: colours.saffronSoft || '#FDF2EB',
  },
  slotThumb: {
    width: 24,
    height: 20,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#FBF7EE',
  },
  slotLabel: {
    fontFamily: 'Manrope-Bold',
    fontSize: 10,
    color: '#5B5044',
  },
  slotLabelActive: {
    color: colours.saffron || '#BF5B21',
  },
  slotActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8E2D5',
    paddingHorizontal: 4,
    paddingVertical: 3,
    gap: 2,
  },
  slotActionBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotActionDisabled: {
    opacity: 0.3,
  },
  pickerDock: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#EDE9E2',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 4,
  },
  filterChipRow: {
    paddingHorizontal: 14,
    gap: 7,
    marginBottom: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#F7F3EB',
    borderWidth: 1,
    borderColor: '#EBE4D6',
  },
  filterChipActive: {
    backgroundColor: colours.saffron || '#BF5B21',
    borderColor: colours.saffron || '#BF5B21',
  },
  filterChipText: {
    fontFamily: 'Manrope-Bold',
    fontSize: 11,
    color: '#4B433B',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  bangleStripRow: {
    paddingHorizontal: 14,
    gap: 10,
  },
  bangleTile: {
    width: 96,
    backgroundColor: '#FCFBF8',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EDE8DD',
    padding: 5,
    alignItems: 'center',
  },
  bangleTileActive: {
    borderColor: colours.saffron || '#BF5B21',
    backgroundColor: '#FFF9F4',
  },
  tileArtBox: {
    width: 84,
    height: 58,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#F8F3E6',
    marginBottom: 5,
    position: 'relative',
  },
  wornCountBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colours.saffron || '#BF5B21',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  wornCountText: {
    fontFamily: 'Manrope-Bold',
    fontSize: 9.5,
    color: '#FFFFFF',
  },
  tileTitle: {
    fontFamily: 'Manrope-Bold',
    fontSize: 10.5,
    color: '#1E1B18',
    textAlign: 'center',
  },
  tilePrice: {
    fontFamily: 'Manrope-SemiBold',
    fontSize: 10,
    color: colours.saffron || '#BF5B21',
    textAlign: 'center',
    marginTop: 1,
  },
  presetCard: {
    width: 118,
    backgroundColor: '#FCFBF8',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EDE8DD',
    padding: 7,
    alignItems: 'center',
  },
  presetPreviewIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
    gap: -6,
  },
  presetMiniCircle: {
    width: 34,
    height: 28,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    backgroundColor: '#F8F3E6',
  },
});

export default BangleTryOnStudio;
