import { useRef } from 'react';
import { Button } from '../buttons/Button.jsx';
import { Dialog } from './Dialog.jsx';

/**
 * Yes/no question as an alertdialog. Destructive questions (`tone="danger"`)
 * focus Cancel first so Enter never deletes by accident.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {import('react').ReactNode} props.title
 * @param {import('react').ReactNode} [props.description]
 * @param {string} [props.confirmLabel='Confirm']
 * @param {string} [props.cancelLabel='Cancel']
 * @param {'default' | 'danger'} [props.tone='default']
 * @param {boolean} [props.loading] confirm in progress: buttons inert, dialog stays open
 * @param {() => void} props.onConfirm
 * @param {() => void} props.onCancel    Cancel, Escape or scrim press
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);
  const danger = tone === 'danger';

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !loading) onCancel?.();
      }}
      role="alertdialog"
      size="sm"
      title={title}
      description={description}
      showClose={false}
      closeOnOutsidePress={!loading}
      closeOnEscape={!loading}
      initialFocusRef={danger ? cancelRef : confirmRef}
      footer={
        <>
          <Button ref={cancelRef} variant="ghost" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button ref={confirmRef} variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}
