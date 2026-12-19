import { useCallback, useState } from 'react';
import { useToast } from '@/components/common';
import { UPLOAD_TYPES } from '@/constants';
import { useLibraryStore } from '@/stores';
import { reportError, sanitizeText } from '@/utils';

/** File-picker / drop-zone accept list: the upload MIME types plus their extensions. */
export const UPLOAD_ACCEPT = Object.freeze([
  ...Object.keys(UPLOAD_TYPES),
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
]);

/** Most files taken from one drop or pick, so a stray folder drag cannot queue hundreds. */
export const UPLOAD_BATCH_LIMIT = 12;

/**
 * Upload files into the personal library one at a time, so each file gets its
 * own progress step and its own friendly error. Validation and sanitising
 * happen in services/uploads (via the library store); this hook reports.
 *
 * @returns {{ uploadFiles: (files: Iterable<File>) => Promise<object[]>, progress: { done: number, total: number, name: string } | null, rejectFiles: (rejected: Array<{ file: File }>) => void }}
 */
export function useLibraryUploads() {
  const upload = useLibraryStore((s) => s.upload);
  const toast = useToast();
  const [progress, setProgress] = useState(null);

  const uploadFiles = useCallback(
    async (files) => {
      const all = Array.from(files ?? []);
      const list = all.slice(0, UPLOAD_BATCH_LIMIT);
      if (list.length === 0) return [];
      if (all.length > list.length) {
        toast.info(
          `Adding the first ${UPLOAD_BATCH_LIMIT} files. Drop the rest in a second batch.`,
        );
      }
      const added = [];
      for (const [index, file] of list.entries()) {
        const name = sanitizeText(file.name, 60) || 'file';
        setProgress({ done: index, total: list.length, name });
        try {
          const assets = await upload([file]);
          added.push(...(Array.isArray(assets) ? assets : []));
        } catch (error) {
          reportError(error, 'library upload');
          toast.error(error, { title: `Couldn’t add ${name}` });
        }
      }
      setProgress(null);
      if (added.length === 1) toast.success(`${added[0].name} is in your uploads.`);
      else if (added.length > 1) toast.success(`${added.length} motifs added to your uploads.`);
      return added;
    },
    [toast, upload],
  );

  const rejectFiles = useCallback(
    (rejected) => {
      if (!rejected?.length) return;
      const names = rejected.map((r) => sanitizeText(r.file?.name ?? '', 40)).filter(Boolean);
      toast.error({
        title:
          rejected.length === 1 ? 'That file type isn’t supported' : 'Some files aren’t supported',
        description: `${names.slice(0, 3).join(', ')}${names.length > 3 ? '…' : ''} — use PNG, JPG, WebP or SVG artwork.`,
      });
    },
    [toast],
  );

  return { uploadFiles, progress, rejectFiles };
}
