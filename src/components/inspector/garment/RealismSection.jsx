import { LIMITS } from '@/constants';
import { InspectorSection } from '../InspectorSection.jsx';
import { LimitSlider } from '../controls/LimitSlider.jsx';

const FIELDS = [
  { key: 'folds', label: 'Folds', description: 'How much prints bend with the drape.' },
  { key: 'shadows', label: 'Shadows', description: 'Depth in creases and under seams.' },
  { key: 'sheen', label: 'Sheen', description: 'Light catching silk and satin.' },
];

/**
 * Realism of the illustrated flat: fold displacement, shading and sheen.
 * @param {{ realism: { folds: number, shadows: number, sheen: number }, actions: object, gesture: object }} props
 */
export function RealismSection({ realism, actions, gesture }) {
  return (
    <InspectorSection id="garment-realism" title="Realism" defaultOpen={false}>
      {FIELDS.map(({ key, label, description }) => (
        <LimitSlider
          key={key}
          label={label}
          description={description}
          limit={LIMITS.realism}
          scale="percent"
          value={realism[key]}
          gesture={gesture}
          onChange={(value) => actions.updateRealism({ [key]: value }, `realism-${key}`)}
        />
      ))}
    </InspectorSection>
  );
}
