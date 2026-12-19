import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { GARMENT_IDS } from '@/assets/garments';
import {
  SAMPLE_LOOK_NUMBERS,
  STUDIO_EXTRAS,
  getSampleLook,
  getStudioExtra,
} from '@/assets/lookbook';
import { TITLE_SUFFIX } from '@/config/brand.js';
import { STORAGE_KEYS } from '@/constants';
import { useLocalStorageState } from '@/hooks';
import { useCollectionStore, useProjectStore } from '@/stores';
import { AppError, getErrorMessage, reportError } from '@/utils';
import { EditorLoadError } from './EditorLoadError.jsx';
import { EditorSkeleton } from './EditorSkeleton.jsx';
import { parseNewProjectParams } from './newProjectParams.js';

const EXTRA_IDS = Object.freeze(STUDIO_EXTRAS.map((e) => e.id));
const isGarmentId = (value) => typeof value === 'string' && GARMENT_IDS.includes(value);

/** Make sure a collection named in the link exists before filing a look in it. */
async function requireCollection(collectionId) {
  if (!collectionId) return;
  const store = useCollectionStore.getState();
  if (store.status !== 'ready') await store.load();
  const found = (useCollectionStore.getState().collections ?? []).some(
    (c) => c.id === collectionId,
  );
  if (!found) {
    throw new AppError(
      'new/missing-collection',
      'That collection is no longer in this browser. Start the design from the home page instead.',
    );
  }
}

/** The sample look (or studio extra) a remix intent copies, carrying the name from the link. */
function sampleFor(intent) {
  const sample =
    intent.kind === 'remix' ? getSampleLook(intent.lookNumber) : getStudioExtra(intent.extraId);
  if (!sample) {
    throw new AppError('new/unknown-look', 'That look is no longer in the sample collection.');
  }
  // The lookbook data is frozen: a named copy is a new object, never an edit.
  return intent.name ? { ...sample, remix: { ...sample.remix, name: intent.name } } : sample;
}

/**
 * Create the design a validated intent describes and return its id.
 * @param {import('./newProjectParams.js').NewProjectIntent} intent
 */
async function createFromIntent(intent) {
  await requireCollection(intent.collectionId);
  const collections = useCollectionStore.getState();
  if (intent.kind === 'remix' || intent.kind === 'extra') {
    const id = await collections.remixSampleLook(sampleFor(intent));
    // Remixes start unfiled; a link from inside a collection files the copy there.
    if (intent.collectionId) await useCollectionStore.getState().moveLook(id, intent.collectionId);
    return id;
  }
  const { garmentId, name, collectionId } = intent;
  if (collectionId)
    return collections.createLook(collectionId, { garmentId, name: name || undefined });
  return useProjectStore
    .getState()
    .create({ garmentId, name: name || undefined, collectionId: null });
}

/**
 * Route /studio/new?garment=&collection=&name=&remix=&extra= — validates the
 * link, creates the design (a garment, a remix of a sample look or a studio
 * extra) and replaces the URL with /studio/<id>, so Back never re-creates it.
 */
export default function NewProjectRoute() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [recentGarment, setRecentGarment] = useLocalStorageState(STORAGE_KEYS.recentGarment, null, {
    validate: isGarmentId,
  });
  const [failure, setFailure] = useState(null);
  const startedRef = useRef(null);
  const query = params.toString();

  const parsed = useMemo(
    () =>
      parseNewProjectParams(new URLSearchParams(query), {
        garmentIds: GARMENT_IDS,
        lookNumbers: SAMPLE_LOOK_NUMBERS,
        extraIds: EXTRA_IDS,
        fallbackGarmentId: recentGarment ?? GARMENT_IDS[0],
      }),
    // The fallback only matters for a bare /studio/new; read it once per link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query],
  );

  const start = useCallback(() => {
    if (!parsed.ok) return;
    setFailure(null);
    createFromIntent(parsed.intent).then(
      (id) => {
        if (parsed.intent.kind === 'garment') setRecentGarment(parsed.intent.garmentId);
        navigate(`/studio/${id}`, { replace: true });
      },
      (error) => {
        // AppErrors are expected outcomes (a stale collection link) and are shown; anything else is a bug.
        if (!(error instanceof AppError)) reportError(error, 'new project');
        setFailure(error);
      },
    );
  }, [navigate, parsed, setRecentGarment]);

  useEffect(() => {
    // StrictMode runs effects twice in development: create exactly one design per link.
    if (startedRef.current === query) return;
    startedRef.current = query;
    start();
  }, [query, start]);

  useEffect(() => {
    document.title = `Preparing your design — ${TITLE_SUFFIX}`;
  }, []);

  if (!parsed.ok)
    return (
      <EditorLoadError kind="bad-link" title={parsed.error.title} message={parsed.error.message} />
    );
  if (failure) {
    return (
      <EditorLoadError
        kind="error"
        title="We could not start this design"
        message={getErrorMessage(
          failure,
          'Something went wrong while creating it in this browser. Please try again.',
        )}
        onRetry={start}
      />
    );
  }
  return <EditorSkeleton />;
}
