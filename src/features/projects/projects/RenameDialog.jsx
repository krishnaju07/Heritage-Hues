import { useId, useState } from 'react';
import { Button, Dialog, TextField } from '@/components/common';
import { sanitizeText } from '@/utils';
import { useOpenSession } from '../lib/useOpenSession.js';

function RenameForm({ formId, label, initialValue, maxLength, onSubmit }) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState(null);
  return (
    <form
      noValidate
      id={formId}
      onSubmit={(event) => {
        event.preventDefault();
        const clean = sanitizeText(value, maxLength);
        if (!clean) {
          setError('Give it a name.');
          return;
        }
        onSubmit(clean);
      }}
    >
      <TextField
        label={label}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          if (error) setError(null);
        }}
        error={error}
        maxLength={maxLength}
        autoComplete="off"
        size="md"
        data-autofocus
        onFocus={(event) => event.currentTarget.select()}
      />
    </form>
  );
}

/**
 * Small dialog that asks for a name (designs, collections). The value is sanitised and must
 * not be empty. Every opening starts again from `initialValue`.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {string} props.title
 * @param {string} [props.label='Name']
 * @param {string} props.initialValue
 * @param {number} props.maxLength
 * @param {string} [props.confirmLabel='Rename']
 * @param {(name: string) => Promise<boolean>|boolean|void} props.onSubmit  close happens when it resolves truthy
 */
export function RenameDialog({
  open,
  onClose,
  title,
  label = 'Name',
  initialValue,
  maxLength,
  confirmLabel = 'Rename',
  onSubmit,
}) {
  const formId = useId();
  const session = useOpenSession(open);
  const [busy, setBusy] = useState(false);
  const submit = async (name) => {
    if (name === initialValue) {
      onClose();
      return;
    }
    setBusy(true);
    try {
      const done = await onSubmit(name);
      if (done !== false) onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? null : onClose())}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={formId} loading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <RenameForm
        key={session}
        formId={formId}
        label={label}
        initialValue={initialValue}
        maxLength={maxLength}
        onSubmit={submit}
      />
    </Dialog>
  );
}
