import { useNavigate } from 'react-router-dom';
import { Shuffle } from 'lucide-react';
import { Button, Menu, MenuItem, MenuLabel, MenuSeparator } from '@/components/common';
import { SAMPLE_COLLECTION, STUDIO_EXTRAS } from '@/assets/lookbook';
import { buildExtraUrl, buildRemixUrl } from '@/features/projects';

/**
 * "Remix a look" inside one of the visitor's collections: every lookbook look and studio extra,
 * opened in the Atelier as a new design that lands in this collection
 * (`/studio/new?remix=05&collection=<id>`, `?extra=<id>&collection=<id>`).
 *
 * @param {object} props
 * @param {string} props.collectionId
 * @param {boolean} [props.disabled]       the collection is full
 * @param {'primary'|'secondary'} [props.variant='secondary']
 * @param {'start'|'end'} [props.align='end']
 */
export function LookbookRemixMenu({
  collectionId,
  disabled = false,
  variant = 'secondary',
  align = 'end',
}) {
  const navigate = useNavigate();

  return (
    <Menu
      label="Remix a lookbook look into this collection"
      align={align}
      trigger={
        <Button variant={variant} icon={Shuffle} disabled={disabled}>
          Remix a look
        </Button>
      }
    >
      <MenuLabel>{SAMPLE_COLLECTION.name}</MenuLabel>
      {SAMPLE_COLLECTION.looks.map((look) => (
        <MenuItem
          key={look.number}
          textValue={look.title}
          onSelect={() => navigate(buildRemixUrl(look.number, { collectionId }))}
        >
          <span className="tabular text-ink-subtle">{look.number}</span> {look.title}
        </MenuItem>
      ))}
      {STUDIO_EXTRAS.length ? (
        <>
          <MenuSeparator />
          <MenuLabel>Studio extras</MenuLabel>
          {STUDIO_EXTRAS.map((extra) => (
            <MenuItem
              key={extra.id}
              textValue={extra.title}
              description={`Pattern ${extra.archiveNumber}`}
              onSelect={() => navigate(buildExtraUrl(extra.id, { collectionId }))}
            >
              {extra.title}
            </MenuItem>
          ))}
        </>
      ) : null}
    </Menu>
  );
}
