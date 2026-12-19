import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@/components/common/internal/testing.jsx';
import { fileMatchesAccept, partitionFiles, useFileDrop } from './useFileDrop.js';

afterEach(cleanup);

const png = { name: 'buta.png', type: 'image/png' };
const svg = { name: 'Lotus.SVG', type: '' };
const pdf = { name: 'brief.pdf', type: 'application/pdf' };

describe('accept rules', () => {
  it('matches MIME types, families and extensions', () => {
    expect(fileMatchesAccept(png, ['image/png'])).toBe(true);
    expect(fileMatchesAccept(png, ['image/*'])).toBe(true);
    expect(fileMatchesAccept(svg, ['.svg'])).toBe(true);
    expect(fileMatchesAccept(pdf, ['image/*', '.svg'])).toBe(false);
    expect(fileMatchesAccept(pdf, [])).toBe(true);
  });

  it('partitions by type and count', () => {
    const { accepted, rejected } = partitionFiles([png, pdf, svg], ['image/png', '.svg'], false);
    expect(accepted).toEqual([png]);
    expect(rejected).toEqual([
      { file: pdf, reason: 'type' },
      { file: svg, reason: 'count' },
    ]);
  });
});

function DropZone(props) {
  const { isOver, dropProps } = useFileDrop(props);
  return <div data-testid="zone" data-over={isOver ? 'yes' : 'no'} {...dropProps} />;
}

function dragEvent(type, files, types = ['Files']) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: { types, files, dropEffect: 'none' } });
  return event;
}

describe('useFileDrop', () => {
  it('tracks drag-over and delivers accepted and rejected files', () => {
    const onFiles = vi.fn();
    const onReject = vi.fn();
    const { container } = render(<DropZone accept={['image/*']} onFiles={onFiles} onReject={onReject} />);
    const zone = container.querySelector('[data-testid=zone]');
    act(() => zone.dispatchEvent(dragEvent('dragenter', [])));
    expect(zone.dataset.over).toBe('yes');
    act(() => zone.dispatchEvent(dragEvent('drop', [png, pdf])));
    expect(zone.dataset.over).toBe('no');
    expect(onFiles).toHaveBeenCalledWith([png]);
    expect(onReject).toHaveBeenCalledWith([{ file: pdf, reason: 'type' }]);
  });

  it('ignores drags without files (in-app motif drags)', () => {
    const onFiles = vi.fn();
    const { container } = render(<DropZone onFiles={onFiles} />);
    const zone = container.querySelector('[data-testid=zone]');
    act(() => zone.dispatchEvent(dragEvent('dragenter', [], ['application/x-hues-source'])));
    expect(zone.dataset.over).toBe('no');
  });

  it('keeps the over state while moving across children', () => {
    const { container } = render(<DropZone onFiles={() => {}} />);
    const zone = container.querySelector('[data-testid=zone]');
    act(() => {
      zone.dispatchEvent(dragEvent('dragenter', []));
      zone.dispatchEvent(dragEvent('dragenter', []));
      zone.dispatchEvent(dragEvent('dragleave', []));
    });
    expect(zone.dataset.over).toBe('yes');
    act(() => zone.dispatchEvent(dragEvent('dragleave', [])));
    expect(zone.dataset.over).toBe('no');
  });
});
