import React, { useId, useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, {
  ClipPath,
  Defs,
  Ellipse,
  G,
  Image as SvgImage,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { BANGLE_SKIN_TONES } from '../data';
import { BangleWristBandArc } from './bangleArtwork';

// Exact wrist axis measured directly from UNIFIED_HAND_PATH forearm contour (y=232..370)
const WRIST_CENTER_X = 180.9;

/**
 * Calibrated half-width of the UNIFIED_HAND_PATH wrist & forearm silhouette
 * so every bangle arc hugs both edges symmetrically.
 */
function wristRadiusAt(y) {
  const clamped = Math.max(232, Math.min(375, y));
  const t = clamped <= 250 ? 0 : (clamped - 250) / 120;
  return 34.4 + t * 8.0;
}

/**
 * Distribute stacked bangles cleanly along the wrist and lower forearm (y = 234..372).
 */
function computeWristSlots(stack) {
  if (!Array.isArray(stack) || stack.length === 0) return [];
  const gap = stack.length >= 7 ? 1.5 : 3;
  const heights = stack.map((slot) => slot.bangle?.thicknessPx || 10.5);
  const totalHeight =
    heights.reduce((sum, h) => sum + h, 0) + Math.max(0, stack.length - 1) * gap;

  const minTop = 234;
  const maxBot = 374;
  const targetCenter = 294;
  const startTop = Math.max(
    minTop,
    Math.min(maxBot - totalHeight, targetCenter - totalHeight / 2),
  );

  let cursor = startTop;
  return stack.map((slot, index) => {
    const h = heights[index];
    const cy = cursor + h / 2;
    cursor += h + gap;
    return {
      ...slot,
      cy,
      cx: WRIST_CENTER_X,
      thickness: h,
      halfWidth: wristRadiusAt(cy),
    };
  });
}

// Seamless single closed feminine hand & forearm silhouette (zero internal stitch seams)
const UNIFIED_HAND_PATH = [
  'M 134 464',
  // Graceful lower forearm rising into delicate concave wrist neck
  'C 136 406, 140 344, 143.5 294',
  'C 145.5 266, 147.5 246, 146 230',
  // Seamless radial wrist heel into curved, relaxed thumb
  'C 143 216, 134 202, 123 185',
  'C 113 170, 105 154, 102 140',
  'C 100 130, 105 124, 111.5 126',
  'C 117 128, 123 140, 129 156',
  // Soft natural thumb-index web saddle
  'C 134 166, 138 166, 138 155',
  // Index finger (slender anatomical taper with subtle PIP/DIP curve)
  'C 137 136, 136.5 118, 137.5 102',
  'C 138 90, 139 78, 140 65',
  'C 141 53, 143.5 46, 147.5 46',
  'C 151.5 46, 154 54, 154.5 67',
  'C 155 85, 155 106, 156 125',
  // Rounded U-shaped web (index-middle)
  'C 156.5 133, 160.5 133, 161 124',
  // Middle finger (tallest graceful anchor)
  'C 161.5 102, 162 74, 163.5 52',
  'C 164.5 37, 166.5 29, 170.5 29',
  'C 174.5 29, 176.5 37, 177 52',
  'C 177.5 76, 178 103, 178.5 125',
  // Rounded U-shaped web (middle-ring)
  'C 179 134, 183 134, 183.5 126',
  // Ring finger (step lower, slender tilt gently inward)
  'C 184 105, 185.5 82, 187.5 62',
  'C 189 49, 191 42, 195 42',
  'C 199 42, 200.5 50, 201 64',
  'C 201 86, 200.5 111, 200.5 134',
  // Rounded U-shaped web (ring-pinky)
  'C 200.5 142, 204 142, 205 134',
  // Pinky finger (gentle feminine curl slightly toward ring finger)
  'C 206.5 116, 208 98, 210 84',
  'C 211.5 74, 213.5 69, 217 70',
  'C 220.5 71, 222 78, 221.5 90',
  'C 221 110, 220.5 132, 220 154',
  // Outer ulnar hand & wrist bone into forearm
  'C 220.5 178, 218.5 202, 215.5 224',
  'C 214.5 234, 215 246, 216.5 262',
  'C 219 296, 223 352, 228 464',
  'Z',
].join(' ');

const FINGER_HIGHLIGHT_SPINES = [
  { key: 'thumb', cx: 112, cy: 152, rx: 4.2, ry: 17, rot: -26 },
  { key: 'index', cx: 146, cy: 88, rx: 4.0, ry: 34, rot: 2 },
  { key: 'middle', cx: 169.5, cy: 76, rx: 4.4, ry: 40, rot: 1 },
  { key: 'ring', cx: 193.5, cy: 86, rx: 4.1, ry: 35, rot: -1 },
  { key: 'pinky', cx: 214.5, cy: 106, rx: 3.6, ry: 27, rot: -3 },
];

const NAIL_SPECS = [
  { key: 'thumb', cx: 105.5, cy: 132.5, rx: 2.3, ry: 4.5, rot: -20 },
  { key: 'index', cx: 147.2, cy: 54.5, rx: 3.5, ry: 5.5, rot: 2 },
  { key: 'middle', cx: 170.2, cy: 37.5, rx: 3.8, ry: 6.0, rot: 0 },
  { key: 'ring', cx: 194.8, cy: 50.0, rx: 3.4, ry: 5.4, rot: -2 },
  { key: 'pinky', cx: 216.0, cy: 76.5, rx: 2.9, ry: 4.5, rot: -4 },
];

const FINGER_CREASES = [
  { d: 'M 141 96 Q 146 94 152 96', opacity: 0.3 },
  { d: 'M 142 74 Q 147 72 152 74', opacity: 0.24 },
  { d: 'M 163 82 Q 169.5 80 176 82', opacity: 0.32 },
  { d: 'M 164 58 Q 169.5 56 175 58', opacity: 0.24 },
  { d: 'M 186 94 Q 193 92 199 94', opacity: 0.3 },
  { d: 'M 188 70 Q 193.5 68 199 70', opacity: 0.24 },
  { d: 'M 208 112 Q 214 110 219 112', opacity: 0.28 },
  { d: 'M 210 92 Q 214.5 90 219 92', opacity: 0.22 },
  { d: 'M 111 158 Q 116 154 122 152', opacity: 0.3 },
];

const SOFT_SHADOW_LAYERS = [
  { dx: 11, dy: 13, opacity: 0.032 },
  { dx: 8, dy: 9.5, opacity: 0.042 },
  { dx: 5, dy: 6, opacity: 0.055 },
  { dx: 2.5, dy: 3, opacity: 0.065 },
];

/**
 * Multi-layered manicured almond nail with cuticle fold groove, tinted nail bed,
 * soft base lunula, natural free-edge arc, and subtle specular catchlight.
 */
function RealisticNail({ cx, cy, rx, ry, rot, skin, gradId }) {
  return (
    <G transform={`rotate(${rot} ${cx} ${cy})`}>
      {/* Soft proximal cuticle fold rim */}
      <Path
        d={`M ${cx - rx - 0.5} ${cy + ry * 0.2} C ${cx - rx - 0.5} ${cy + ry * 1.15}, ${cx + rx + 0.5} ${cy + ry * 1.15}, ${cx + rx + 0.5} ${cy + ry * 0.2}`}
        stroke={skin.crease}
        strokeWidth={0.85}
        fill="none"
        opacity={0.48}
      />
      {/* Natural manicured nail plate */}
      <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${gradId})`} opacity={0.94} />
      {/* Subtle half-moon lunula at cuticle */}
      <Ellipse
        cx={cx}
        cy={cy + ry * 0.44}
        rx={rx * 0.58}
        ry={ry * 0.24}
        fill={skin.lunula || skin.nail}
        opacity={0.45}
      />
      {/* Soft natural French free-edge crescent */}
      <Path
        d={`M ${cx - rx * 0.78} ${cy - ry * 0.56} Q ${cx} ${cy - ry * 1.05} ${cx + rx * 0.78} ${cy - ry * 0.56} Q ${cx} ${cy - ry * 0.76} ${cx - rx * 0.78} ${cy - ry * 0.56} Z`}
        fill={skin.lunula || '#FFF6F0'}
        opacity={0.55}
      />
      {/* Soft diffused vertical catchlight */}
      <Path
        d={`M ${cx - rx * 0.34} ${cy + ry * 0.28} Q ${cx - rx * 0.4} ${cy - ry * 0.06} ${cx - rx * 0.22} ${cy - ry * 0.42}`}
        stroke="#FFFFFF"
        strokeWidth={0.8}
        strokeLinecap="round"
        fill="none"
        opacity={0.42}
      />
    </G>
  );
}

/**
 * BangleHandCanvas
 *
 * Interactive luxury wrist & hand try-on stage:
 * - Seamless anatomical volumetric hand & forearm silhouette with dorsal softbox
 *   lighting, per-finger cylindrical highlights, delicate knuckle creases,
 *   manicured nails, natural skin occlusion under bangles, back arcs tucked behind wrist,
 *   and front metallic/gem arcs (plus optional Admin-uploaded studio PNG support).
 */
function BangleHandCanvas({
  stack = [],
  skinToneId = 'wheatish',
  handTilt = -10,
  selectedSlotUid = null,
  studioHandImage = null,
}) {
  const reactUid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const idPrefix = `bh_${reactUid}_`;
  const [canvasLayout, setCanvasLayout] = useState({ width: 320, height: 390 });

  const skin = useMemo(
    () => BANGLE_SKIN_TONES.find((t) => t.id === skinToneId) || BANGLE_SKIN_TONES[1],
    [skinToneId],
  );

  const slottedBangles = useMemo(() => computeWristSlots(stack), [stack]);

  const scaleX = canvasLayout.width / 360;
  const scaleY = canvasLayout.height / 440;
  const svgUniformScale = Math.min(scaleX, scaleY);
  const offsetLeft = (canvasLayout.width - 360 * svgUniformScale) / 2;
  const offsetTop = (canvasLayout.height - 440 * svgUniformScale) / 2;

  const adminOverlaySlots = slottedBangles.filter((s) => Boolean(s.bangle?.overlayImage));
  const vectorSlots = slottedBangles.filter((s) => !s.bangle?.overlayImage);

  const bgGradId = `${idPrefix}bg`;
  const armGradId = `${idPrefix}arm`;
  const dorsalGlowId = `${idPrefix}dorsalGlow`;
  const fingerGlowId = `${idPrefix}fingerGlow`;
  const webShadowId = `${idPrefix}webShadow`;
  const nailGradId = `${idPrefix}nail`;
  const handClipId = `${idPrefix}handClip`;

  return (
    <View
      onLayout={(e) => {
        const w = Math.round(e.nativeEvent.layout.width);
        const h = Math.round(e.nativeEvent.layout.height);
        if (w > 20 && h > 20) {
          setCanvasLayout({ width: w, height: h });
        }
      }}
      style={styles.root}>
      <View style={styles.studioStage}>
          <Svg width="100%" height="100%" viewBox="0 0 360 440">
            <Defs>
              <RadialGradient id={bgGradId} cx="50%" cy="40%" r="64%">
                <Stop offset="0%" stopColor="#FFFDF8" />
                <Stop offset="58%" stopColor="#F7EFE0" />
                <Stop offset="100%" stopColor="#EAE0CB" />
              </RadialGradient>

              {/* Multi-stop 3D forearm/hand shading spanning entire width symmetrically */}
              <LinearGradient id={armGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor={skin.subsurface || skin.shadow} />
                <Stop offset="20%" stopColor={skin.highlight} />
                <Stop offset="42%" stopColor={skin.highlight} />
                <Stop offset="62%" stopColor={skin.base} />
                <Stop offset="82%" stopColor={skin.shadow} />
                <Stop offset="100%" stopColor={skin.deepShadow} />
              </LinearGradient>

              {/* Soft dorsal beauty-dish light pool */}
              <RadialGradient id={dorsalGlowId} cx="46%" cy="38%" r="50%">
                <Stop offset="0%" stopColor={skin.knuckleLight || skin.highlight} stopOpacity="0.38" />
                <Stop offset="65%" stopColor={skin.highlight} stopOpacity="0.1" />
                <Stop offset="100%" stopColor={skin.base} stopOpacity="0" />
              </RadialGradient>

              {/* Cylindrical finger ridge highlight gradient (equalizes pinky/ring illumination) */}
              <RadialGradient id={fingerGlowId} cx="46%" cy="46%" r="52%">
                <Stop offset="0%" stopColor={skin.knuckleLight || skin.highlight} stopOpacity="0.52" />
                <Stop offset="55%" stopColor={skin.highlight} stopOpacity="0.22" />
                <Stop offset="100%" stopColor={skin.base} stopOpacity="0" />
              </RadialGradient>

              {/* Soft recessed crevice gradient for inter-finger webs & thumb saddle */}
              <RadialGradient id={webShadowId} cx="50%" cy="50%" r="55%">
                <Stop offset="0%" stopColor={skin.webShadow || skin.deepShadow} stopOpacity="0.26" />
                <Stop offset="65%" stopColor={skin.shadow} stopOpacity="0.08" />
                <Stop offset="100%" stopColor={skin.base} stopOpacity="0" />
              </RadialGradient>

              {/* Realistic rose-nude manicured nail bed gradient */}
              <LinearGradient id={nailGradId} x1="0%" y1="100%" x2="15%" y2="0%">
                <Stop offset="0%" stopColor={skin.nail} />
                <Stop offset="60%" stopColor={skin.nail} />
                <Stop offset="100%" stopColor={skin.nailEdge || skin.nail} />
              </LinearGradient>

              <ClipPath id={handClipId}>
                <Path d={UNIFIED_HAND_PATH} />
              </ClipPath>
            </Defs>

            {/* Studio radial vignette */}
            <Rect x="0" y="0" width="360" height="440" fill={`url(#${bgGradId})`} />

            {/* Subtle couture frame arch */}
            <Path
              d="M 46 440 V 176 A 134 134 0 0 1 314 176 V 440"
              stroke="#D4AF37"
              strokeWidth={0.95}
              fill="none"
              opacity={0.28}
            />

            <G transform={`rotate(${handTilt} 180 265)`}>
              {/* 1. Feathered multi-pass beauty-dish shadow behind hand */}
              {!studioHandImage &&
                SOFT_SHADOW_LAYERS.map((layer, idx) => (
                  <G key={idx} transform={`translate(${layer.dx}, ${layer.dy})`} opacity={layer.opacity}>
                    <Path d={UNIFIED_HAND_PATH} fill="#3B2310" />
                  </G>
                ))}

              {/* 2. Back half of curved bangles tucking cleanly behind the forearm */}
              {vectorSlots.map((slot) => (
                <BangleWristBandArc
                  key={`back_${slot.uid}`}
                  uid={`back_${idPrefix}${slot.uid}`}
                  bangle={slot.bangle}
                  slotY={slot.cy}
                  cx={slot.cx}
                  wristHalfWidth={slot.halfWidth}
                  renderHalf="back"
                />
              ))}

              {/* 3. Seamless photorealistic-style volumetric hand anatomy */}
              {!studioHandImage && (
                <G>
                  <Path d={UNIFIED_HAND_PATH} fill={`url(#${armGradId})`} />

                  <G clipPath={`url(#${handClipId})`}>
                    {/* Dorsal studio spotlight */}
                    <Ellipse cx="176" cy="186" rx="44" ry="56" fill={`url(#${dorsalGlowId})`} />

                    {/* Forearm longitudinal center bounce highlight */}
                    <Ellipse cx="174" cy="340" rx="18" ry="108" fill={`url(#${dorsalGlowId})`} opacity={0.85} />

                    {/* Individual cylindrical finger ridges (keeps ring & pinky luminous) */}
                    {FINGER_HIGHLIGHT_SPINES.map((f) => (
                      <Ellipse
                        key={f.key}
                        cx={f.cx}
                        cy={f.cy}
                        rx={f.rx}
                        ry={f.ry}
                        fill={`url(#${fingerGlowId})`}
                        transform={`rotate(${f.rot} ${f.cx} ${f.cy})`}
                      />
                    ))}

                    {/* Subtle extensor tendon highlights along dorsal metacarpals */}
                    <Path
                      d="M 169 216 Q 158 182 147 148"
                      stroke={skin.knuckleLight || skin.highlight}
                      strokeWidth={2.0}
                      strokeLinecap="round"
                      fill="none"
                      opacity={0.18}
                    />
                    <Path
                      d="M 177 216 Q 173 178 169 140"
                      stroke={skin.knuckleLight || skin.highlight}
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      fill="none"
                      opacity={0.22}
                    />
                    <Path
                      d="M 185 218 Q 189 182 193 144"
                      stroke={skin.knuckleLight || skin.highlight}
                      strokeWidth={1.9}
                      strokeLinecap="round"
                      fill="none"
                      opacity={0.18}
                    />
                    <Path
                      d="M 193 220 Q 202 188 210 156"
                      stroke={skin.knuckleLight || skin.highlight}
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      fill="none"
                      opacity={0.14}
                    />

                    {/* Soft MCP knuckle catches */}
                    <Ellipse cx="147" cy="144" rx="7" ry="4.5" fill={skin.knuckleLight || skin.highlight} opacity={0.2} />
                    <Ellipse cx="169" cy="138" rx="7.5" ry="5" fill={skin.knuckleLight || skin.highlight} opacity={0.24} />
                    <Ellipse cx="193" cy="144" rx="7" ry="4.5" fill={skin.knuckleLight || skin.highlight} opacity={0.2} />
                    <Ellipse cx="212" cy="154" rx="6" ry="4" fill={skin.knuckleLight || skin.highlight} opacity={0.16} />

                    {/* Delicate web crescent recesses */}
                    <Ellipse cx="158.5" cy="130" rx="6" ry="9" fill={`url(#${webShadowId})`} />
                    <Ellipse cx="181" cy="131" rx="6" ry="9" fill={`url(#${webShadowId})`} />
                    <Ellipse cx="203" cy="139" rx="5.5" ry="8" fill={`url(#${webShadowId})`} />
                    <Ellipse cx="135" cy="168" rx="11" ry="18" fill={`url(#${webShadowId})`} />

                    {/* Soft finger joint creases */}
                    {FINGER_CREASES.map((crease, idx) => (
                      <Path
                        key={idx}
                        d={crease.d}
                        stroke={skin.crease}
                        strokeWidth={0.75}
                        fill="none"
                        opacity={crease.opacity}
                      />
                    ))}

                    {/* Delicate ulnar wrist-bone specular sheen & natural wrist folds */}
                    <Ellipse cx="209" cy="233" rx="6" ry="9.5" fill={skin.highlight} opacity={0.3} />
                    <Path
                      d="M 150 232 Q 180.5 237 211 231"
                      stroke={skin.crease}
                      strokeWidth={0.9}
                      fill="none"
                      opacity={0.28}
                    />
                    <Path
                      d="M 154 239 Q 180.5 243 206 238"
                      stroke={skin.crease}
                      strokeWidth={0.65}
                      fill="none"
                      opacity={0.2}
                    />

                    {/* Ambient contact shadow cast on skin directly beneath/above worn bangles */}
                    {slottedBangles.map((slot) => (
                      <G key={`sh_${slot.uid}`}>
                        <Path
                          d={`M ${slot.cx - slot.halfWidth - 1} ${slot.cy + slot.thickness * 0.48} Q ${slot.cx} ${slot.cy + slot.thickness * 0.48 + Math.max(9.2, slot.halfWidth * 0.25) * 2 + 2} ${slot.cx + slot.halfWidth + 1} ${slot.cy + slot.thickness * 0.48}`}
                          stroke="#291005"
                          strokeWidth={3.8}
                          strokeLinecap="round"
                          fill="none"
                          opacity={0.24}
                        />
                        <Path
                          d={`M ${slot.cx - slot.halfWidth} ${slot.cy - slot.thickness * 0.45} Q ${slot.cx} ${slot.cy - slot.thickness * 0.45 + Math.max(9.2, slot.halfWidth * 0.25) * 2 - 1} ${slot.cx + slot.halfWidth} ${slot.cy - slot.thickness * 0.45}`}
                          stroke="#291005"
                          strokeWidth={1.8}
                          strokeLinecap="round"
                          fill="none"
                          opacity={0.14}
                        />
                      </G>
                    ))}

                    {/* Manicured almond fingernails nestled smoothly inside tips */}
                    {NAIL_SPECS.map((nail) => (
                      <RealisticNail
                        key={nail.key}
                        cx={nail.cx}
                        cy={nail.cy}
                        rx={nail.rx}
                        ry={nail.ry}
                        rot={nail.rot}
                        skin={skin}
                        gradId={nailGradId}
                      />
                    ))}
                  </G>

                  {/* Hairline contour rim */}
                  <Path
                    d={UNIFIED_HAND_PATH}
                    stroke={skin.deepShadow}
                    strokeWidth={0.6}
                    fill="none"
                    opacity={0.26}
                  />
                </G>
              )}

              {/* Optional Admin-uploaded transparent studio hand photo sits cleanly between back & front arcs */}
              {studioHandImage && (
                <SvgImage
                  href={studioHandImage}
                  x="0"
                  y="0"
                  width="360"
                  height="440"
                  preserveAspectRatio="xMidYMid meet"
                />
              )}

              {/* 4. Front curved bangle bands hugging the exact wrist silhouette */}
              {vectorSlots.map((slot) => (
                <BangleWristBandArc
                  key={`front_${slot.uid}`}
                  uid={`front_${idPrefix}${slot.uid}`}
                  bangle={slot.bangle}
                  slotY={slot.cy}
                  cx={slot.cx}
                  wristHalfWidth={slot.halfWidth}
                  renderHalf="front"
                  isSelected={slot.uid === selectedSlotUid}
                />
              ))}
            </G>
          </Svg>

          {/* 5. Admin-uploaded transparent PNG bangle overlay strips aligned to wrist coordinates */}
          {adminOverlaySlots.length > 0 && (
            <View
              pointerEvents="none"
              style={[
                styles.adminOverlayStage,
                {
                  left: offsetLeft,
                  top: offsetTop,
                  width: 360 * svgUniformScale,
                  height: 440 * svgUniformScale,
                  transform: [{ rotate: `${handTilt}deg` }],
                },
              ]}>
              {adminOverlaySlots.map((slot) => {
                const widthPx = (slot.halfWidth * 2 + 10) * svgUniformScale;
                const heightPx = Math.max(18, (slot.bangle.thicknessPx || 11) * 1.9) * svgUniformScale;
                return (
                  <Image
                    key={`admin_${slot.uid}`}
                    source={slot.bangle.overlayImage}
                    resizeMode="contain"
                    style={[
                      styles.adminOverlayImg,
                      {
                        left: slot.cx * svgUniformScale - widthPx / 2,
                        top: slot.cy * svgUniformScale - heightPx / 2,
                        width: widthPx,
                        height: heightPx,
                      },
                    ]}
                  />
                );
              })}
            </View>
          )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  studioStage: {
    flex: 1,
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  adminOverlayStage: {
    position: 'absolute',
  },
  adminOverlayImg: {
    position: 'absolute',
  },
});

export default BangleHandCanvas;
