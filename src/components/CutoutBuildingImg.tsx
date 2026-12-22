import { useEffect, useState } from 'react';

const cutoutCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string>>();

/**
 * Strips pure chroma-key magenta (#FF00FF) from hand-painted isometric building
 * JPGs on an offscreen canvas with soft edge feathering and color despill so the
 * architecture floats seamlessly onto the sunlit sandstone courtyard.
 */
function processMagentaCutout(src: string, maxDim = 512): Promise<string> {
  const key = `${src}::${maxDim}`;
  const cached = cutoutCache.get(key);
  if (cached) return Promise.resolve(cached);
  const pending = inFlight.get(key);
  if (pending) return pending;

  const task = new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // Pure, compressed, or dark-shadowed magenta all share high R AND high B with very low G
          const magentaScore = Math.min(r, b) - g;
          if ((magentaScore > 90 && r > 110 && b > 102) || (magentaScore > 58 && g < 55 && r > 78 && b > 84 && Math.abs(r - b) < 75)) {
            data[i + 3] = 0;
          } else if (magentaScore > 28 && r > 70 && b > 70 && Math.abs(r - b) < 88) {
            // Soft feather band + magenta spill suppression on edges
            const t = Math.max(0, Math.min(1, (82 - magentaScore) / 54));
            data[i + 3] = Math.round(data[i + 3] * t);
            const spill = Math.max(0, magentaScore - 12);
            data[i] = Math.max(0, Math.round(r - spill * 0.72));
            data[i + 2] = Math.max(0, Math.round(b - spill * 0.78));
          }
        }

        // Light 1px anti-fringe trim for crisp ink outlines against bright limestone
        const alphaCopy = new Uint8Array(w * h);
        for (let p = 0; p < w * h; p++) {
          alphaCopy[p] = data[p * 4 + 3];
        }
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            if (alphaCopy[p] === 0) continue;
            const neighborTransparent =
              alphaCopy[p - 1] === 0 ||
              alphaCopy[p + 1] === 0 ||
              alphaCopy[p - w] === 0 ||
              alphaCopy[p + w] === 0;
            if (neighborTransparent) {
              const idx = p * 4;
              const r = data[idx];
              const g = data[idx + 1];
              const b = data[idx + 2];
              const ms = Math.min(r, b) - g;
              if (ms > 18) {
                data[idx] = Math.max(0, Math.round(r - ms * 0.8));
                data[idx + 2] = Math.max(0, Math.round(b - ms * 0.85));
                data[idx + 3] = Math.round(data[idx + 3] * 0.85);
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const outUrl = canvas.toDataURL('image/png');
        cutoutCache.set(key, outUrl);
        resolve(outUrl);
      } catch (err) {
        reject(err);
      } finally {
        inFlight.delete(key);
      }
    };
    img.onerror = (err) => {
      inFlight.delete(key);
      reject(err);
    };
    img.src = src;
  });

  inFlight.set(key, task);
  return task;
}

interface CutoutBuildingImgProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  fallback?: React.ReactNode;
  maxDim?: number;
}

export function CutoutBuildingImg({
  src,
  alt,
  className = '',
  style,
  fallback = null,
  maxDim = 512,
}: CutoutBuildingImgProps) {
  const key = `${src}::${maxDim}`;
  const [cutUrl, setCutUrl] = useState<string | null>(() => cutoutCache.get(key) ?? null);

  useEffect(() => {
    let alive = true;
    const cached = cutoutCache.get(key);
    if (cached) {
      setCutUrl(cached);
      return;
    }
    processMagentaCutout(src, maxDim)
      .then((url) => {
        if (alive) setCutUrl(url);
      })
      .catch(() => {
        // Fallback smoothly if image processing fails
      });
    return () => {
      alive = false;
    };
  }, [src, maxDim, key]);

  if (!cutUrl) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={cutUrl}
      alt={alt}
      draggable={false}
      referrerPolicy="no-referrer"
      style={style}
      className={className}
    />
  );
}
