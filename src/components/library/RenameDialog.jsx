import { useId, useState } from 'react';
import { Button, Dialog, TextField } from '@/components/common';
import { sanitizeText } from '@/utils';

const NAME_LIMIT = 60;

/**
 * Small rename dialog for uploads. Enter saves, Escape cancels; the name is
 * sanitised and capped, and an empty name keeps the old one.
 *
 * @param {object} props
 * @param {{ id: string, name: string } | null} props.item   open while non-null
 * @param {(id: string, name: string) => Promise<boolean>} props.onRename  resolves true when saved
 *   (it reports its own errors; the dialog stays open on false so the person can retry)
 * @param {() => void} props.onClose
 */
export function RenameDialog({ item, onRename, onClose }) {
  return (
    <Dialog
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Rename upload"
      size="sm"
    >
      {item ? <RenameForm key={item.id} item={item} onRename={onRename} onClose={onClose} /> : null}
    </Dialog>
  );
}

function RenameForm({ item, onRename, onClose }) {
  const [name, setName] = useState(item.name);
  const [busy, setBusy] = useState(false);
  const formId = useId();
  const clean = sanitizeText(name, NAME_LIMIT);

  const submit = async (event) => {
    event.preventDefault();
    if (!clean || clean === item.name) {
      onClose();
      return;
    }
    setBusy(true);
    const ok = await onRename(item.id, clean);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <form id={formId} onSubmit={submit} className="space-y-4">
      <TextField
        label="Name"
        value={name}
        onValueChange={setName}
        maxLength={NAME_LIMIT}
        autoFocus
        data-autofocus
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" loading={busy} disabled={!clean}>
          Save name
        </Button>
      </div>
    </form>
  );
}
