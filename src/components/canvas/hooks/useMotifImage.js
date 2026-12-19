import { useEffect, useState } from 'react';
import { bucketPixelSize, loadSourceImage, peekSourceImage, sourceKey } from '@/engine/motif';
import { reportError } from '@/utils';

/**
 * Decoded image for a placed motif at its on-screen pixel size. Shows any
 * cached size immediately (so zooming never blanks a motif) and swaps in the
 * sharp one when it is ready.
 * @param {object} source
 * @param {object} colors
 * @param {number} pixelSize long side in device px
 * @param {object} resolvers
 * @returns {{ image: CanvasImageSource | null, failed: boolean }}
 */
export function useMotifImage(source, colors, pixelSize, resolvers) {
  const key = sourceKey(source, colors);
  const bucket = bucketPixelSize(pixelSize);
  const [state, setState] = useState(() => ({ key, image: peekSourceImage(source, colors, bucket), failed: false }));

  useEffect(() => {
    let alive = true;
    const cached = peekSourceImage(source, colors, bucket);
    // Keep showing the previous image of the same source while a sharper one decodes.
    setState((s) => (cached ? { key, image: cached, failed: false } : s.key === key ? s : { key, image: null, failed: false }));
    loadSourceImage(source, colors, bucket, resolvers).then(
      (image) => {
        if (alive) setState({ key, image, failed: false });
      },
      (error) => {
        reportError(error, 'canvas motif image');
        if (alive) setState({ key, image: null, failed: true });
      },
    );
    return () => {
      alive = false;
    };
    // `key` covers source + colours; objects are compared by that key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, bucket, resolvers]);

  return state.key === key ? { image: state.image, failed: state.failed } : { image: null, failed: false };
}
