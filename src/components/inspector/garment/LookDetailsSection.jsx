import { Select, TextArea, TextField } from '@/components/common';
import { CAPS, SEASONS } from '@/constants';
import { sanitizeMultiline, sanitizeText } from '@/utils';
import { InspectorSection } from '../InspectorSection.jsx';
import { useDraftText } from '../hooks/useDraftText.js';

const SEASON_OPTIONS = [{ value: '', label: 'No season' }, ...SEASONS.map((s) => ({ value: s.id, label: s.label }))];

const single = (max) => (raw) => sanitizeText(raw, max);
const multi = (max) => (raw) => sanitizeMultiline(raw, max);

function LookText({ field, label, description, multiline, max, value, onCommit }) {
  const [draft, change] = useDraftText(value, (raw) => onCommit(field, raw), multiline ? multi(max) : single(max));
  const Control = multiline ? TextArea : TextField;
  const hint = (
    <span className="flex items-baseline justify-between gap-3">
      <span>{description}</span>
      <span className="tabular shrink-0" aria-label={`${draft.length} of ${max} characters`}>
        {draft.length}/{max}
      </span>
    </span>
  );
  return (
    <Control
      label={label}
      description={hint}
      value={draft}
      maxLength={max}
      minRows={multiline ? 3 : undefined}
      onValueChange={change}
    />
  );
}

/**
 * Lookbook details of the design (shown on presentation sheets and keepsakes):
 * description, fabric, details, season and private notes, each capped.
 * Typing merges into one undo step per field.
 * @param {{ look: object, actions: object }} props
 */
export function LookDetailsSection({ look, actions }) {
  const commit = (field, raw) => actions.updateLook({ [field]: raw }, `look-${field}`);
  return (
    <InspectorSection id="garment-look" title="Look details" defaultOpen={false}>
      <LookText
        field="description"
        label="Description"
        description="Appears on presentation sheets, like the lookbook."
        multiline
        max={CAPS.descriptionLength}
        value={look.description}
        onCommit={commit}
      />
      <LookText
        field="fabric"
        label="Fabric"
        description="For example: Hand-block printed Ajrakh silk · Tailored cotton-linen"
        max={CAPS.fieldLength}
        value={look.fabric}
        onCommit={commit}
      />
      <LookText
        field="details"
        label="Details"
        description="For example: Wrap bodice · Flowing cape sleeves"
        max={CAPS.fieldLength}
        value={look.details}
        onCommit={commit}
      />
      <Select
        label="Season"
        value={look.season ?? ''}
        options={SEASON_OPTIONS}
        onChange={(season) => actions.updateLook({ season: season || null })}
      />
      <LookText
        field="notes"
        label="Notes"
        description="Your own working notes for this look."
        multiline
        max={CAPS.descriptionLength}
        value={look.notes}
        onCommit={commit}
      />
    </InspectorSection>
  );
}
