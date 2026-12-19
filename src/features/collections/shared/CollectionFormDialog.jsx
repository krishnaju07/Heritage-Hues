import { useId, useState } from 'react';
import { Button, Dialog, Select, TextArea, TextField } from '@/components/common';
import { CAPS, SEASONS } from '@/constants';
import { sanitizeText } from '@/utils';
import { useOpenSession } from '@/features/projects/lib/useOpenSession.js';

const NO_SEASON = 'none';
const SEASON_OPTIONS = [
  { value: NO_SEASON, label: 'No season' },
  ...SEASONS.map((s) => ({ value: s.id, label: s.label })),
];
const NAME_MAX = CAPS.projectNameLength;

function CollectionForm({ formId, initial, onSubmit }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [season, setSeason] = useState(initial?.season ?? NO_SEASON);
  const [error, setError] = useState(null);

  return (
    <form
      noValidate
      id={formId}
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const clean = sanitizeText(name, NAME_MAX);
        if (!clean) {
          setError('Give the collection a name.');
          return;
        }
        onSubmit({ name: clean, description, season: season === NO_SEASON ? null : season });
      }}
    >
      <TextField
        label="Name"
        required
        value={name}
        onValueChange={(value) => {
          setName(value);
          if (error) setError(null);
        }}
        error={error}
        maxLength={NAME_MAX}
        placeholder="e.g. Indigo Monsoon"
        autoComplete="off"
        size="md"
        data-autofocus
      />
      <Select
        label="Season"
        options={SEASON_OPTIONS}
        value={season}
        onChange={setSeason}
        size="md"
      />
      <TextArea
        label="Description"
        description="Optional. The story of the collection, shown at the top of its page."
        value={description}
        onValueChange={setDescription}
        maxLength={CAPS.descriptionLength}
        minRows={3}
      />
    </form>
  );
}

/**
 * Create a collection, or edit one's name, season and description.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {object|null} [props.collection]     null = create
 * @param {(values: { name: string, description: string, season: string|null }) => Promise<boolean>} props.onSubmit
 */
export function CollectionFormDialog({ open, onClose, collection = null, onSubmit }) {
  const formId = useId();
  const session = useOpenSession(open);
  const [busy, setBusy] = useState(false);
  const editing = Boolean(collection);

  const submit = async (values) => {
    setBusy(true);
    try {
      if (await onSubmit(values)) onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? null : onClose())}
      eyebrow="Collections"
      title={editing ? 'Collection details' : 'New collection'}
      description={
        editing ? undefined : 'Group looks into a collection, like a lookbook of your own.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={formId} loading={busy}>
            {editing ? 'Save' : 'Create collection'}
          </Button>
        </>
      }
    >
      <CollectionForm key={session} formId={formId} initial={collection} onSubmit={submit} />
    </Dialog>
  );
}
