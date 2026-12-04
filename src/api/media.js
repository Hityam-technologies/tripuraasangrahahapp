import { formatInr, parseNumericPrice } from '../lib/text';

/**
 * ImageKit answers a .jpg link with a WebP file when the phone asks for one.
 * The card then draws a blank box. Force a JPEG so the bytes match the link.
 */
export function catalogImageUrl(url) {
  if (typeof url !== 'string' || !/^https?:\/\/ik\.imagekit\.io\//.test(url)) return url;
  if (/[?&]tr=[^#]*f-jpg/.test(url)) return url;
  if (/[?&]tr=/.test(url)) return url.replace(/([?&]tr=)/, '$1f-jpg,');
  const join = url.includes('?') ? '&' : '?';
  return `${url}${join}tr=f-jpg,w-900,c-at_max,q-80`;
}

function stripImageKitTransform(url) {
  let next = String(url || '').trim();
  next = next.replace(
    /^(https?:\/\/ik\.imagekit\.io\/[^/]+)\/tr:[^/]+(\/.*)$/i,
    '$1$2',
  );
  const [withoutHash, hash] = next.split('#');
  const cleaned = withoutHash
    .replace(/([?&])tr=[^&]*/gi, '$1')
    .replace(/\?&/, '?')
    .replace(/[?&]$/, '')
    .replace(/\?&/, '?');
  return hash !== undefined ? `${cleaned}#${hash}` : cleaned;
}

/**
 * Deliver unmodified original quality from ImageKit (bypassing automatic
 * video/image compression and format re-encoding), while leaving external URLs
 * and adaptive streaming manifests (.m3u8 / .mpd) untouched.
 */
export function originalMediaUrl(url) {
  if (typeof url !== 'string') return url;
  const trimmed = url.trim();
  if (!/^https?:\/\/ik\.imagekit\.io\//i.test(trimmed)) return trimmed;
  if (/\.(m3u8|mpd)([?#]|$)/i.test(trimmed)) return trimmed;

  const base = stripImageKitTransform(trimmed);
  const [withoutHash, hash] = base.split('#');
  const join = withoutHash.includes('?') ? '&' : '?';
  const next = `${withoutHash}${join}tr=orig-true`;
  return hash !== undefined ? `${next}#${hash}` : next;
}

/**
 * Phone-safe hero reel URL. Prefer H.264 MP4 from ImageKit so Android/iOS
 * players can open the admin upload instead of falling back to the bundled clip.
 */
export function heroVideoUrl(url, variant = 'compat') {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) return trimmed;
  if (!/^https?:\/\/ik\.imagekit\.io\//i.test(trimmed)) return trimmed;
  if (/\.(m3u8|mpd)([?#]|$)/i.test(trimmed)) return trimmed;

  const base = stripImageKitTransform(trimmed);
  const [withoutHash, hash] = base.split('#');
  const join = withoutHash.includes('?') ? '&' : '?';
  const transform = variant === 'original'
    ? 'tr=orig-true'
    : variant === 'raw'
      ? ''
      : 'tr=f-mp4,q-80,vc-h264';
  const next = transform ? `${withoutHash}${join}${transform}` : withoutHash;
  return hash !== undefined ? `${next}#${hash}` : next;
}

/**
 * Still frame to show while the hero reel buffers.
 * Only uses an explicit poster image URL from admin (ImageKit video thumbnails
 * are not available on every account, so we never invent a broken thumbnail link).
 */
export function heroPosterUrl(posterUrl) {
  if (typeof posterUrl === 'string' && /^https?:\/\//i.test(posterUrl.trim())) {
    return catalogImageUrl(posterUrl.trim());
  }
  return '';
}

/** Accept a bundled require() number or an API url. */
export function imageSource(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return { uri: catalogImageUrl(value) };
  if (typeof value === 'object' && typeof value.uri === 'string') {
    return { ...value, uri: catalogImageUrl(value.uri) };
  }
  if (typeof value === 'object' && value.url) return { uri: catalogImageUrl(value.url) };
  return value;
}

export function presentSaree(row) {
  if (!row) return null;
  const images = (Array.isArray(row.images) ? row.images : [])
    .map((image) => imageSource(image.url || image))
    .filter(Boolean);
  const image = imageSource(row.image) || images[0] || null;
  return {
    ...row,
    image,
    images: images.length ? images : (image ? [image] : []),
    tryOnImage: imageSource(row.tryOnImage) || image,
  };
}

/**
 * Normalize an admin bangle payload into visual & price fields (image, overlay strip,
 * title, price, category, motif) without fabricating long spec descriptions.
 */
export function presentBangle(row) {
  if (!row) return null;
  const images = (Array.isArray(row.images) ? row.images : [])
    .map((image) => imageSource(image?.url || image))
    .filter(Boolean);
  const image = imageSource(row.image || row.coverImageUrl) || images[0] || null;
  const overlayImage = imageSource(
    row.overlayImage || row.overlayUrl || row.handOverlayUrl || row.tryOnOverlayUrl,
  );
  const numericPrice = parseNumericPrice(
    row.numericPrice ?? row.price ?? row.amount ?? 0,
  );
  const formattedPrice =
    numericPrice > 0
      ? formatInr(numericPrice)
      : typeof row.price === 'string'
        ? row.price.trim()
        : '';

  return {
    id: row.id || row._id || String(row.title || 'bangle').toLowerCase().replace(/\s+/g, '-'),
    title: row.title || row.name || 'Bangle',
    price: formattedPrice,
    numericPrice,
    category: row.category || 'all',
    motif: row.motif || row.finish || 'temple',
    bandThickness: row.bandThickness || 'medium',
    thicknessPx: Number(row.thicknessPx) || (row.bandThickness === 'kada' ? 14 : row.bandThickness === 'thin' ? 7.5 : 10.5),
    palette: row.palette || null,
    image,
    images: images.length ? images : (image ? [image] : []),
    overlayImage,
    isAdminAsset: Boolean(image || overlayImage),
  };
}
