import React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

const DEFAULT_PALETTE = {
  primary: '#C99F42',
  highlight: '#F6DF96',
  shadow: '#7D5C16',
  rim: '#FBEBB2',
  accent: '#8B1E2E',
  inner: '#4E370D',
};

function sanitizeId(raw) {
  return String(raw || 'bangle').replace(/[^a-zA-Z0-9_-]/g, '');
}

/**
 * Evaluate point (x, yCenter) along a curved quadratic Bezier front bangle arc
 * whose left edge is (cx - rx, cy), right edge is (cx + rx, cy), and center
 * bows downward by `bow` pixels at u = 0.5.
 */
function pointOnFrontCurve(u, cx, cy, rx, bow) {
  const x = cx + (2 * u - 1) * rx;
  const y = cy + 4 * bow * u * (1 - u);
  return { x, y };
}

/**
 * Build closed curved band SVG path from yOffsetTop to yOffsetBottom along wrist width `rx`.
 */
function buildCurvedBandPath(cx, cyTop, cyBot, rx, bow) {
  const xL = cx - rx;
  const xR = cx + rx;
  const ctrlTopY = cyTop + 2 * bow;
  const ctrlBotY = cyBot + 2 * bow;
  return [
    `M ${xL} ${cyTop}`,
    `Q ${cx} ${ctrlTopY} ${xR} ${cyTop}`,
    `L ${xR} ${cyBot}`,
    `Q ${cx} ${ctrlBotY} ${xL} ${cyBot}`,
    'Z',
  ].join(' ');
}

/**
 * Motif embellishments rendered cleanly along the curved front surface of a wrist bangle.
 */
function WristFrontMotifs({ motif, cx, cy, rx, bow, thickness, palette }) {
  const stepPositions = [0.14, 0.28, 0.42, 0.5, 0.58, 0.72, 0.86];

  if (motif === 'kundan') {
    const stonePositions = [0.13, 0.25, 0.375, 0.5, 0.625, 0.75, 0.87];
    return (
      <G>
        {stonePositions.map((u, idx) => {
          const { x, y } = pointOnFrontCurve(u, cx, cy, rx, bow);
          const foreshorten = Math.max(0.55, 1 - Math.abs(u - 0.5) * 0.9);
          const rX = (thickness * 0.34) * foreshorten;
          const rY = thickness * 0.3;
          return (
            <G key={idx}>
              <Ellipse
                cx={x}
                cy={y}
                rx={rX + 1.1}
                ry={rY + 1}
                fill={palette.gemBorder || '#A97F22'}
              />
              <Ellipse
                cx={x}
                cy={y - 0.2}
                rx={rX}
                ry={rY}
                fill={palette.accent || '#FFFFFF'}
              />
              <Circle cx={x - rX * 0.25} cy={y - rY * 0.3} r={Math.max(0.9, rY * 0.28)} fill="#FFFFFF" opacity={0.95} />
            </G>
          );
        })}
      </G>
    );
  }

  if (motif === 'pearl') {
    const pearlPositions = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
    return (
      <G>
        {pearlPositions.map((u, idx) => {
          const { x, y } = pointOnFrontCurve(u, cx, cy, rx, bow);
          const foreshorten = Math.max(0.65, 1 - Math.abs(u - 0.5) * 0.7);
          const r = thickness * 0.27 * foreshorten;
          return (
            <G key={idx}>
              <Circle cx={x} cy={y + 0.5} r={r + 0.8} fill={palette.shadow} opacity={0.45} />
              <Circle cx={x} cy={y} r={r} fill={palette.accent || '#FBF7EF'} />
              <Circle cx={x - r * 0.28} cy={y - r * 0.28} r={Math.max(0.8, r * 0.35)} fill="#FFFFFF" />
            </G>
          );
        })}
      </G>
    );
  }

  if (motif === 'temple' || motif === 'kemp') {
    return (
      <G>
        {/* Inner engraved gold groove lines */}
        <Path
          d={`M ${cx - rx + 2} ${cy - thickness * 0.28} Q ${cx} ${cy - thickness * 0.28 + 2 * bow} ${cx + rx - 2} ${cy - thickness * 0.28}`}
          stroke={palette.shadow}
          strokeWidth={1}
          fill="none"
          opacity={0.7}
        />
        <Path
          d={`M ${cx - rx + 2} ${cy + thickness * 0.28} Q ${cx} ${cy + thickness * 0.28 + 2 * bow} ${cx + rx - 2} ${cy + thickness * 0.28}`}
          stroke={palette.shadow}
          strokeWidth={1}
          fill="none"
          opacity={0.7}
        />
        {stepPositions.map((u, idx) => {
          const { x, y } = pointOnFrontCurve(u, cx, cy, rx, bow);
          const foreshorten = Math.max(0.55, 1 - Math.abs(u - 0.5) * 0.85);
          const isEven = idx % 2 === 0;
          const gemColor =
            motif === 'kemp'
              ? isEven
                ? palette.accent || '#9E1B32'
                : palette.secondaryAccent || '#1B6E50'
              : idx === 3
                ? palette.accent || '#8B1E2E'
                : palette.rim;
          return (
            <G key={idx}>
              <Circle
                cx={x}
                cy={y}
                r={Math.max(1.8, thickness * 0.22 * foreshorten)}
                fill={palette.shadow}
              />
              <Ellipse
                cx={x}
                cy={y}
                rx={Math.max(1.3, thickness * 0.17 * foreshorten)}
                ry={Math.max(1.3, thickness * 0.17)}
                fill={gemColor}
              />
            </G>
          );
        })}
      </G>
    );
  }

  if (motif === 'meenakari') {
    return (
      <G>
        <Path
          d={`M ${cx - rx + 2} ${cy} Q ${cx} ${cy + 2 * bow} ${cx + rx - 2} ${cy}`}
          stroke={palette.rim}
          strokeWidth={1.4}
          strokeDasharray="4,4"
          fill="none"
        />
        {[0.18, 0.34, 0.5, 0.66, 0.82].map((u, idx) => {
          const { x, y } = pointOnFrontCurve(u, cx, cy, rx, bow);
          const s = thickness * 0.23;
          return (
            <Path
              key={idx}
              d={`M ${x} ${y - s} L ${x + s * 0.85} ${y} L ${x} ${y + s} L ${x - s * 0.85} ${y} Z`}
              fill={idx % 2 === 0 ? palette.accent || '#C92A42' : palette.rim}
              stroke={palette.shadow}
              strokeWidth={0.5}
            />
          );
        })}
      </G>
    );
  }

  if (motif === 'lac' || motif === 'silk') {
    const dashes = motif === 'silk' ? '3,2.5' : '6,5';
    return (
      <G>
        <Path
          d={`M ${cx - rx + 2} ${cy - thickness * 0.16} Q ${cx} ${cy - thickness * 0.16 + 2 * bow} ${cx + rx - 2} ${cy - thickness * 0.16}`}
          stroke={palette.accent || palette.rim}
          strokeWidth={1.3}
          strokeDasharray={dashes}
          fill="none"
          opacity={0.9}
        />
        <Path
          d={`M ${cx - rx + 2} ${cy + thickness * 0.22} Q ${cx} ${cy + thickness * 0.22 + 2 * bow} ${cx + rx - 2} ${cy + thickness * 0.22}`}
          stroke={palette.rim}
          strokeWidth={0.9}
          fill="none"
          opacity={0.85}
        />
      </G>
    );
  }

  // Faceted glass sheen highlight
  return (
    <G>
      <Path
        d={`M ${cx - rx * 0.62} ${cy - thickness * 0.16 + bow * 0.45} Q ${cx} ${cy - thickness * 0.16 + 1.8 * bow} ${cx + rx * 0.48} ${cy - thickness * 0.16 + bow * 0.55}`}
        stroke={palette.accent || '#FFFFFF'}
        strokeWidth={Math.max(1.2, thickness * 0.2)}
        strokeLinecap="round"
        fill="none"
        opacity={0.7}
      />
    </G>
  );
}

/**
 * Curved wrist bangle half-arc rendered cleanly behind ('back') or over ('front') the hand SVG.
 */
export function BangleWristBandArc({
  bangle,
  slotY,
  wristHalfWidth,
  cx = 180,
  renderHalf = 'front',
  isSelected = false,
  uid = 'slot',
}) {
  const palette = bangle?.palette || DEFAULT_PALETTE;
  const motif = bangle?.motif || 'temple';
  const thickness = bangle?.thicknessPx || 10.5;
  const overhang = 3.6;
  const rx = wristHalfWidth + overhang;
  const bow = Math.max(9.2, rx * 0.25);
  const gradId = `wristGrad_${sanitizeId(uid)}_${renderHalf}`;
  const xL = cx - rx;
  const xR = cx + rx;

  if (renderHalf === 'back') {
    const backArch = bow * 0.72;
    const backTopY = slotY - thickness * 0.5;
    const backBotY = slotY + thickness * 0.35;
    const ctrlBackTopY = backTopY - 2 * backArch;
    const ctrlBackBotY = backBotY - 2 * backArch;
    const backPath = [
      `M ${xL} ${backTopY}`,
      `Q ${cx} ${ctrlBackTopY} ${xR} ${backTopY}`,
      `L ${xR} ${backBotY}`,
      `Q ${cx} ${ctrlBackBotY} ${xL} ${backBotY}`,
      'Z',
    ].join(' ');
    return (
      <Path d={backPath} fill={palette.inner || palette.shadow} opacity={0.96} />
    );
  }

  const yTop = slotY - thickness / 2;
  const yBot = slotY + thickness / 2;
  const bandPath = buildCurvedBandPath(cx, yTop, yBot, rx, bow);

  return (
    <G>
      <Defs>
        <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={palette.shadow} />
          <Stop offset="22%" stopColor={palette.primary} />
          <Stop offset="45%" stopColor={palette.highlight} />
          <Stop offset="70%" stopColor={palette.primary} />
          <Stop offset="100%" stopColor={palette.shadow} />
        </LinearGradient>
      </Defs>

      {/* Subtle skin cast shadow under front curve */}
      <Path
        d={`M ${xL + 2} ${yBot + 0.5} Q ${cx} ${yBot + 2 * bow + 2.4} ${xR - 2} ${yBot + 0.5}`}
        stroke="#2E1508"
        strokeWidth={2.4}
        strokeLinecap="round"
        fill="none"
        opacity={0.22}
      />

      {/* Main metallic / lac / enamel body */}
      <Path
        d={bandPath}
        fill={`url(#${gradId})`}
        stroke={isSelected ? '#FFFFFF' : palette.shadow}
        strokeWidth={isSelected ? 1.5 : 0.7}
      />

      {/* Crisp top gold/glass edge bevel */}
      <Path
        d={`M ${xL} ${yTop + 0.7} Q ${cx} ${yTop + 0.7 + 2 * bow} ${xR} ${yTop + 0.7}`}
        stroke={palette.rim}
        strokeWidth={1.1}
        fill="none"
        opacity={0.92}
      />

      {/* Specular bottom catchlight */}
      <Path
        d={`M ${xL + 3} ${yBot - 0.8} Q ${cx} ${yBot - 0.8 + 2 * bow} ${xR - 3} ${yBot - 0.8}`}
        stroke={palette.shadow}
        strokeWidth={0.9}
        fill="none"
        opacity={0.55}
      />

      <WristFrontMotifs
        motif={motif}
        cx={cx}
        cy={slotY}
        rx={rx}
        bow={bow}
        thickness={thickness}
        palette={palette}
      />
    </G>
  );
}

/**
 * Luxury 3D Studio Bangle Preview Icon / Product Artwork
 * Used inside BangleProductCard and Stack Builder tiles whenever Admin images
 * are not yet uploaded.
 */
function BangleArtwork({ bangle, width = '100%', height = '100%', idPrefix = 'art_' }) {
  const palette = bangle?.palette || DEFAULT_PALETTE;
  const motif = bangle?.motif || 'temple';
  const uid = `${sanitizeId(idPrefix)}${sanitizeId(bangle?.id || 'default')}`;
  const isThick = bangle?.bandThickness === 'kada' || (bangle?.thicknessPx || 10) >= 13;
  const bandHeight = isThick ? 22 : 16;

  return (
    <Svg width={width} height={height} viewBox="0 0 160 124">
      <Defs>
        <RadialGradient id={`bg_${uid}`} cx="50%" cy="46%" r="58%">
          <Stop offset="0%" stopColor="#FFFDF7" />
          <Stop offset="65%" stopColor="#F8F0DF" />
          <Stop offset="100%" stopColor="#EFE2C7" />
        </RadialGradient>
        <LinearGradient id={`ring_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={palette.shadow} />
          <Stop offset="24%" stopColor={palette.primary} />
          <Stop offset="48%" stopColor={palette.highlight} />
          <Stop offset="76%" stopColor={palette.primary} />
          <Stop offset="100%" stopColor={palette.shadow} />
        </LinearGradient>
        <LinearGradient id={`inner_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={palette.inner || '#4A320C'} />
          <Stop offset="50%" stopColor={palette.shadow} />
          <Stop offset="100%" stopColor={palette.primary} />
        </LinearGradient>
      </Defs>

      <Rect x="0" y="0" width="160" height="124" fill={`url(#bg_${uid})`} />

      {/* Pedestal reflection shadow */}
      <Ellipse cx="80" cy="96" rx="46" ry="10" fill="#8C6E3B" opacity={0.18} />

      {/* Tilted Couture Bangle Ring Pair */}
      <G transform="rotate(-8 80 62)">
        {/* Back interior rim wall */}
        <Path
          d={`M 32 ${54} C 32 31, 128 31, 128 54 L 128 ${54 + bandHeight} C 128 45, 32 45, 32 ${54 + bandHeight} Z`}
          fill={`url(#inner_${uid})`}
        />

        {/* Back upper bezel edge */}
        <Path
          d="M 32 54 C 32 31, 128 31, 128 54"
          stroke={palette.rim}
          strokeWidth={2.2}
          fill="none"
        />

        {/* Subtle inner cutout highlight (back interior face) */}
        <Ellipse cx="80" cy="54" rx="44" ry="16" fill={`url(#bg_${uid})`} opacity={0.12} />

        {/* Front sculptural band face */}
        <Path
          d={`M 32 54 C 32 76, 128 76, 128 54 L 128 ${54 + bandHeight} C 128 ${76 + bandHeight}, 32 ${76 + bandHeight}, 32 ${54 + bandHeight} Z`}
          fill={`url(#ring_${uid})`}
          stroke={palette.shadow}
          strokeWidth={0.8}
        />

        {/* Front top edge glint */}
        <Path
          d="M 32 54 C 32 76, 128 76, 128 54"
          stroke={palette.rim}
          strokeWidth={1.6}
          fill="none"
          opacity={0.95}
        />

        {/* Front bottom edge bevel */}
        <Path
          d={`M 33 ${54 + bandHeight} C 33 ${75 + bandHeight}, 127 ${75 + bandHeight}, 127 ${54 + bandHeight}`}
          stroke={palette.shadow}
          strokeWidth={1.1}
          fill="none"
          opacity={0.7}
        />

        {/* Gemstone / enamel / bead centerpiece accents across the front curve */}
        {(motif === 'kundan' || motif === 'pearl') &&
          [0.18, 0.34, 0.5, 0.66, 0.82].map((u, idx) => {
            const bx = 32 + 96 * u;
            const by = 54 + bandHeight * 0.5 + 22 * Math.sin(Math.PI * u) * 0.72;
            const dotColor = motif === 'pearl' ? '#FBF7EF' : '#FFFFFF';
            return (
              <G key={idx}>
                <Circle cx={bx} cy={by} r={isThick ? 4.4 : 3.6} fill={palette.shadow} opacity={0.75} />
                <Circle cx={bx} cy={by - 0.3} r={isThick ? 3.5 : 2.8} fill={dotColor} />
                <Circle cx={bx - 0.9} cy={by - 1.1} r={1} fill="#FFFFFF" />
              </G>
            );
          })}

        {(motif === 'temple' || motif === 'kemp' || motif === 'meenakari') &&
          [0.2, 0.35, 0.5, 0.65, 0.8].map((u, idx) => {
            const bx = 32 + 96 * u;
            const by = 54 + bandHeight * 0.5 + 22 * Math.sin(Math.PI * u) * 0.72;
            const gemFill =
              motif === 'kemp' && idx % 2 === 1
                ? palette.secondaryAccent || '#1B6E50'
                : idx === 2 || motif === 'meenakari'
                  ? palette.accent || '#8B1E2E'
                  : palette.rim;
            return (
              <G key={idx}>
                <Circle cx={bx} cy={by} r={3.6} fill={palette.shadow} />
                <Circle cx={bx} cy={by} r={2.5} fill={gemFill} />
              </G>
            );
          })}

        {(motif === 'lac' || motif === 'silk' || motif === 'glass') && (
          <Path
            d={`M 42 ${54 + bandHeight * 0.45 + 6} C 56 ${74 + bandHeight * 0.45}, 104 ${74 + bandHeight * 0.45}, 118 ${54 + bandHeight * 0.45 + 6}`}
            stroke={palette.accent || palette.rim}
            strokeWidth={motif === 'glass' ? 2.4 : 1.6}
            strokeDasharray={motif === 'silk' ? '3,3' : motif === 'lac' ? '6,5' : undefined}
            strokeLinecap="round"
            fill="none"
            opacity={0.85}
          />
        )}
      </G>

      {/* Subtle second smaller companion glint arc on thick sets */}
      {motif === 'lac' && (
        <Line x1="40" y1="88" x2="120" y2="80" stroke={palette.rim} strokeWidth={0.5} opacity={0.25} />
      )}
    </Svg>
  );
}

export default BangleArtwork;
