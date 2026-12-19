import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, click, press, render } from '../internal/testing.jsx';
import { Tab, TabList, TabPanel, Tabs } from './Tabs.jsx';

afterEach(cleanup);

function Library({ activation }) {
  const [tab, setTab] = useState('prints');
  return (
    <Tabs value={tab} onValueChange={setTab} activation={activation}>
      <TabList aria-label="Library">
        <Tab value="garments">Garments</Tab>
        <Tab value="prints">Prints</Tab>
        <Tab value="borders" disabled>
          Borders
        </Tab>
        <Tab value="uploads">Uploads</Tab>
      </TabList>
      <TabPanel value="garments">Ten flats</TabPanel>
      <TabPanel value="prints">Print Archive</TabPanel>
      <TabPanel value="uploads">Your artwork</TabPanel>
    </Tabs>
  );
}

const tabs = (container) => [...container.querySelectorAll('[role=tab]')];
const selected = (container) => container.querySelector('[role=tab][aria-selected=true]').textContent;

describe('Tabs', () => {
  it('wires tabs to panels with one tab stop', () => {
    const { container } = render(<Library />);
    const [garments, prints] = tabs(container);
    expect(prints.getAttribute('tabindex')).toBe('0');
    expect(garments.getAttribute('tabindex')).toBe('-1');
    const panel = container.querySelector('[role=tabpanel]');
    expect(panel.textContent).toBe('Print Archive');
    expect(panel.getAttribute('aria-labelledby')).toBe(prints.id);
    expect(prints.getAttribute('aria-controls')).toBe(panel.id);
  });

  it('moves and selects with arrows, skipping disabled tabs and wrapping', () => {
    const { container } = render(<Library />);
    const prints = tabs(container)[1];
    prints.focus();
    press(prints, 'ArrowRight');
    expect(selected(container)).toBe('Uploads');
    expect(document.activeElement.textContent).toBe('Uploads');
    press(document.activeElement, 'ArrowRight');
    expect(selected(container)).toBe('Garments');
    press(document.activeElement, 'End');
    expect(selected(container)).toBe('Uploads');
    press(document.activeElement, 'Home');
    expect(container.querySelector('[role=tabpanel]').textContent).toBe('Ten flats');
  });

  it('only moves focus with manual activation', () => {
    const { container } = render(<Library activation="manual" />);
    const prints = tabs(container)[1];
    prints.focus();
    press(prints, 'ArrowLeft');
    expect(document.activeElement.textContent).toBe('Garments');
    expect(selected(container)).toBe('Prints');
    click(document.activeElement);
    expect(selected(container)).toBe('Garments');
  });

  it('supports the data-driven form with an external panel', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <Tabs label="Inspector view" value="properties" onValueChange={onValueChange} controls="inspector-panel" items={[{ value: 'properties', label: 'Properties' }, { id: 'layers', label: 'Layers' }]} />,
    );
    const list = container.querySelector('[role=tablist]');
    expect(list.getAttribute('aria-label')).toBe('Inspector view');
    const [properties, layers] = tabs(container);
    expect(properties.getAttribute('aria-controls')).toBe('inspector-panel');
    expect(layers.getAttribute('aria-controls')).toBeNull();
    click(layers);
    expect(onValueChange).toHaveBeenCalledWith('layers');
  });
});
