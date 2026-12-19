import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button, Dialog, Select, TextField } from '@/components/common';
import { useLocalStorageState } from '@/hooks';
import { useCollectionStore } from '@/stores';
import { GARMENTS, getGarment } from '@/assets/garments';
import { BRAND } from '@/config/brand.js';
import { CAPS, STORAGE_KEYS } from '@/constants';
import { GarmentChoice } from './GarmentChoice.jsx';
import { buildNewDesignUrl } from '../lib/studioLinks.js';
import { useOpenSession } from '../lib/useOpenSession.js';

const NO_COLLECTION = 'none';
const isGarmentId = (value) => typeof value === 'string' && Boolean(getGarment(value));

/**
 * The form inside the dialog. Keyed per opening, so every opening starts fresh from the
 * defaults (last garment used, or the one asked for).
 */
function NewProjectForm({ formId, initialGarmentId, initialCollectionId, onCreate }) {
  const collections = useCollectionStore((s) => s.collections);
  const [garmentId, setGarmentId] = useState(initialGarmentId);
  const [name, setName] = useState('');
  const knownCollection = collections.some((c) => c.id === initialCollectionId);
  const [collectionId, setCollectionId] = useState(
    knownCollection ? initialCollectionId : NO_COLLECTION,
  );
  const garment = getGarment(garmentId);

  const collectionOptions = [
    { value: NO_COLLECTION, label: 'No collection' },
    ...collections.map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <form
      noValidate
      id={formId}
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        onCreate({
          garmentId,
          name,
          collectionId: collectionId === NO_COLLECTION ? null : collectionId,
        });
      }}
    >
      <GarmentChoice name={`${formId}-garment`} value={garmentId} onChange={setGarmentId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Name"
          description="Optional. You can rename it any time."
          value={name}
          onValueChange={setName}
          maxLength={CAPS.projectNameLength}
          placeholder={garment ? `My ${garment.name.toLowerCase()}` : 'Untitled design'}
          autoComplete="off"
          size="md"
        />
        <Select
          label="Collection"
          description={
            collections.length
              ? 'Keep it with related looks.'
              : 'Create collections on the Collections page.'
          }
          options={collectionOptions}
          value={collectionId}
          onChange={setCollectionId}
          disabled={!collections.length}
          size="md"
        />
      </div>
    </form>
  );
}

/**
 * New design: pick a garment, optionally name it and file it in a collection, then open it in
 * the Atelier at /studio/new?garment=…&name=…&collection=… (docs/ARCHITECTURE.md §13).
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {string|null} [props.defaultCollectionId]  preselected collection ("New look" in a collection)
 * @param {string|null} [props.defaultGarmentId]     preselected garment
 */
export function NewProjectDialog({
  open,
  onClose,
  defaultCollectionId = null,
  defaultGarmentId = null,
}) {
  const navigate = useNavigate();
  const formId = useId();
  const [recentGarment, setRecentGarment] = useLocalStorageState(
    STORAGE_KEYS.recentGarment,
    GARMENTS[0]?.id,
    {
      validate: isGarmentId,
    },
  );
  const session = useOpenSession(open);

  const initialGarmentId = isGarmentId(defaultGarmentId) ? defaultGarmentId : recentGarment;

  const create = ({ garmentId, name, collectionId }) => {
    setRecentGarment(garmentId);
    onClose();
    navigate(buildNewDesignUrl({ garmentId, name, collectionId }));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? null : onClose())}
      eyebrow={`The ${BRAND.studio}`}
      title="Start a new design"
      description="Choose a garment to dress; every print, border, colour and motif on it is yours to change."
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={formId} iconRight={ArrowRight}>
            Open in the {BRAND.studio}
          </Button>
        </>
      }
    >
      <NewProjectForm
        key={session}
        formId={formId}
        initialGarmentId={initialGarmentId}
        initialCollectionId={defaultCollectionId}
        onCreate={create}
      />
    </Dialog>
  );
}
