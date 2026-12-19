import { getKeepsakeGround } from '@/assets/keepsakes';
import { Select, Switch, TextField } from '@/components/common';
import { ChoiceField } from '../components/ChoiceField.jsx';
import { KEEPSAKE_TEXT_LIMITS } from '../lib/keepsakeRequests.js';

const VIEW_OPTIONS = [
  { value: 'front', label: 'Front' },
  { value: 'back', label: 'Back' },
];

/**
 * Personal touches for a keepsake: the title (defaults to the project name), an optional
 * "Designed by" line, which view of the garment, which region's print and which border the
 * template features, the ground it is printed on, and the bookmark's tassel hole.
 * Each control appears only when the chosen design draws it, and the print / border
 * pickers only when there is more than one to choose from.
 * @param {object} props
 * @param {object} props.options         normalised keepsake options
 * @param {(patch: object) => void} props.onChange
 * @param {object} props.context         export context (regions, slots, project)
 * @param {ReturnType<import('../lib/keepsakeRequests.js').templateFeatures>} props.features  what the layout draws
 * @param {string[]} props.grounds       ground ids the template offers ([] = none to choose)
 * @param {boolean} [props.disabled]
 */
export function PersonaliseFields({ options, onChange, context, features, grounds, disabled = false }) {
  const { regions, slots } = context;
  return (
    <div className="grid gap-4">
      {features.title && (
        <TextField
          label="Title"
          value={options.title}
          maxLength={KEEPSAKE_TEXT_LIMITS.title}
          placeholder={context.project.name}
          description="Leave it empty to use the design's name."
          onChange={(event) => onChange({ title: event.target.value })}
          disabled={disabled}
        />
      )}
      {features.line && (
        <TextField
          label="Designed by (optional)"
          value={options.designer}
          maxLength={KEEPSAKE_TEXT_LIMITS.designer}
          placeholder="Your name"
          autoComplete="name"
          onChange={(event) => onChange({ designer: event.target.value })}
          disabled={disabled}
        />
      )}
      {features.view && (
        <ChoiceField
          label="Garment view"
          value={options.viewId}
          options={VIEW_OPTIONS}
          onChange={(viewId) => onChange({ viewId })}
          disabled={disabled}
        />
      )}
      {features.print && regions.length > 1 && (
        <Select
          label="Featured print"
          value={options.regionId}
          options={regions.map((region) => ({ value: region.id, label: region.label }))}
          onChange={(regionId) => onChange({ regionId })}
          disabled={disabled}
        />
      )}
      {features.border && slots.length > 1 && (
        <Select
          label="Border"
          value={options.slotId}
          options={slots.map((slot) => ({ value: slot.id, label: slot.label }))}
          onChange={(slotId) => onChange({ slotId })}
          disabled={disabled}
        />
      )}
      {grounds.length > 1 && (
        <ChoiceField
          label="Printed on"
          value={options.groundId ?? grounds[0]}
          options={grounds.map((id) => ({ value: id, label: getKeepsakeGround(id)?.name ?? id }))}
          onChange={(groundId) => onChange({ groundId })}
          disabled={disabled}
        />
      )}
      {features.tasselHole && (
        <Switch
          label="Tassel hole"
          description="A small punched circle at the top for a ribbon or tassel."
          checked={options.tasselHole}
          onCheckedChange={(tasselHole) => onChange({ tasselHole })}
          disabled={disabled}
        />
      )}
    </div>
  );
}
