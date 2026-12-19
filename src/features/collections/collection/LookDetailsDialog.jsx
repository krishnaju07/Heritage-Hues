import { useId, useState } from 'react';
import { Button, Dialog, Select, TextArea, TextField } from '@/components/common';
import { CAPS, SEASONS } from '@/constants';
import { useOpenSession } from '@/features/projects/lib/useOpenSession.js';

const NO_SEASON = 'none';
const SEASON_OPTIONS = [
  { value: NO_SEASON, label: 'No season' },
  ...SEASONS.map((s) => ({ value: s.id, label: s.label })),
];

function DetailsForm({ formId, initial, onSubmit }) {
  const [values, setValues] = useState(() => ({
    description: initial.description ?? '',
    fabric: initial.fabric ?? '',
    details: initial.details ?? '',
    season: initial.season ?? NO_SEASON,
    notes: initial.notes ?? '',
  }));
  const set = (key) => (value) => setValues((v) => ({ ...v, [key]: value }));

  return (
    <form
      noValidate
      id={formId}
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ ...values, season: values.season === NO_SEASON ? null : values.season });
      }}
    >
      <TextArea
        label="Description"
        description="A few lines about the look, as it would read in a lookbook."
        value={values.description}
        onValueChange={set('description')}
        maxLength={CAPS.descriptionLength}
        minRows={3}
        data-autofocus
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Fabric"
          description="Separate with “·”, e.g. Ajrakh silk · Cotton-linen"
          value={values.fabric}
          onValueChange={set('fabric')}
          maxLength={CAPS.fieldLength}
          size="md"
        />
        <TextField
          label="Details"
          description="e.g. Wrap bodice · Cape sleeves"
          value={values.details}
          onValueChange={set('details')}
          maxLength={CAPS.fieldLength}
          size="md"
        />
      </div>
      <Select
        label="Season"
        options={SEASON_OPTIONS}
        value={values.season}
        onChange={set('season')}
        size="md"
      />
      <TextArea
        label="Notes"
        description="Private notes: references, colour ideas, what to try next."
        value={values.notes}
        onValueChange={set('notes')}
        maxLength={CAPS.descriptionLength}
        minRows={2}
      />
    </form>
  );
}

/**
 * Edit a look's lookbook details (LookMeta): description, fabric, details, season and notes.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {string} props.lookName
 * @param {object|null} props.look                 current LookMeta (null while loading)
 * @param {(patch: object) => Promise<boolean>} props.onSave
 */
export function LookDetailsDialog({ open, onClose, lookName, look, onSave }) {
  const formId = useId();
  const session = useOpenSession(open);
  const [saving, setSaving] = useState(false);

  const submit = async (patch) => {
    setSaving(true);
    try {
      if (await onSave(patch)) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? null : onClose())}
      eyebrow="Look details"
      title={lookName || 'Look'}
      description="Shown in the collection's editorial view and on presentation sheets."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={formId} loading={saving} disabled={!look}>
            Save details
          </Button>
        </>
      }
    >
      {look ? (
        <DetailsForm key={session} formId={formId} initial={look} onSubmit={submit} />
      ) : (
        <p className="text-body text-ink-muted">Loading…</p>
      )}
    </Dialog>
  );
}
