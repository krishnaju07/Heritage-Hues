import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, click, flush, press, render } from '../internal/testing.jsx';
import { ContextMenu } from './ContextMenu.jsx';
import { Menu } from './Menu.jsx';
import { MenuCheckboxItem, MenuItem } from './MenuItem.jsx';
import { MenuSeparator } from './MenuParts.jsx';
import { MenuSub } from './MenuSub.jsx';

afterEach(cleanup);

function Arrange({ onSelect = () => {} }) {
  const [snap, setSnap] = useState(false);
  return (
    <Menu label="Arrange" trigger={<button type="button">Arrange</button>}>
      <MenuItem onSelect={() => onSelect('front')}>Bring to front</MenuItem>
      <MenuItem onSelect={() => onSelect('back')}>Send to back</MenuItem>
      <MenuItem disabled onSelect={() => onSelect('flip')}>Flip</MenuItem>
      <MenuSub label="Align">
        <MenuItem onSelect={() => onSelect('left')}>Left edges</MenuItem>
        <MenuItem onSelect={() => onSelect('centre')}>Garment centre</MenuItem>
      </MenuSub>
      <MenuSeparator />
      <MenuCheckboxItem checked={snap} onCheckedChange={setSnap}>
        Snap to grid
      </MenuCheckboxItem>
      <MenuItem onSelect={() => onSelect('lock')}>Lock</MenuItem>
    </Menu>
  );
}

const triggerOf = (container) => container.querySelector('button');
const focused = () => document.activeElement?.textContent;

async function openWithKeyboard(container) {
  const trigger = triggerOf(container);
  trigger.focus();
  press(trigger, 'ArrowDown');
  await flush();
  return trigger;
}

describe('Menu', () => {
  it('opens from the keyboard on the first item and wires ARIA', async () => {
    const { container } = render(<Arrange />);
    const trigger = await openWithKeyboard(container);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const menu = document.querySelector('[role=menu]');
    expect(menu.getAttribute('aria-label')).toBe('Arrange');
    expect(trigger.getAttribute('aria-controls')).toBeTruthy();
    expect(focused()).toBe('Bring to front');
  });

  it('roves focus with arrows (skipping disabled items), wraps, and jumps with Home/End', async () => {
    const { container } = render(<Arrange />);
    await openWithKeyboard(container);
    press(document.activeElement, 'ArrowDown');
    expect(focused()).toBe('Send to back');
    press(document.activeElement, 'ArrowDown');
    expect(focused()).toBe('Align');
    press(document.activeElement, 'End');
    expect(focused()).toBe('Lock');
    press(document.activeElement, 'ArrowDown');
    expect(focused()).toBe('Bring to front');
    press(document.activeElement, 'ArrowUp');
    expect(focused()).toBe('Lock');
    press(document.activeElement, 'Home');
    expect(focused()).toBe('Bring to front');
  });

  it('jumps by typeahead', async () => {
    const { container } = render(<Arrange />);
    await openWithKeyboard(container);
    press(document.activeElement, 's');
    expect(focused()).toBe('Send to back');
    press(document.activeElement, 's');
    expect(focused()).toBe('Snap to grid');
  });

  it('selects with Enter, closes and returns focus to the trigger', async () => {
    const onSelect = vi.fn();
    const { container } = render(<Arrange onSelect={onSelect} />);
    const trigger = await openWithKeyboard(container);
    press(document.activeElement, 'ArrowDown');
    press(document.activeElement, 'Enter');
    expect(onSelect).toHaveBeenCalledWith('back');
    await flush();
    expect(document.querySelector('[role=menu]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('toggles checkbox items without closing', async () => {
    const { container } = render(<Arrange />);
    await openWithKeyboard(container);
    press(document.activeElement, 'End');
    press(document.activeElement, 'ArrowUp');
    const item = document.activeElement;
    expect(item.getAttribute('role')).toBe('menuitemcheckbox');
    expect(item.getAttribute('aria-checked')).toBe('false');
    press(item, ' ');
    expect(document.querySelector('[role=menuitemcheckbox]').getAttribute('aria-checked')).toBe('true');
    expect(document.querySelector('[role=menu]')).not.toBeNull();
  });

  it('opens a submenu with ArrowRight and closes it with ArrowLeft and Escape', async () => {
    const onSelect = vi.fn();
    const { container } = render(<Arrange onSelect={onSelect} />);
    const trigger = await openWithKeyboard(container);
    press(document.activeElement, 'ArrowDown');
    press(document.activeElement, 'ArrowDown');
    const subTrigger = document.activeElement;
    press(subTrigger, 'ArrowRight');
    await flush();
    expect(subTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(focused()).toBe('Left edges');
    press(document.activeElement, 'ArrowDown');
    expect(focused()).toBe('Garment centre');
    press(document.activeElement, 'ArrowLeft');
    await flush();
    expect(document.activeElement).toBe(subTrigger);
    expect(subTrigger.getAttribute('aria-expanded')).toBe('false');
    press(subTrigger, 'Enter');
    await flush();
    press(document.activeElement, 'Escape');
    await flush();
    expect(document.activeElement).toBe(subTrigger);
    expect(document.querySelectorAll('[role=menu]')).toHaveLength(1);
    press(document.activeElement, 'Escape');
    await flush();
    expect(document.querySelector('[role=menu]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('selecting inside a submenu closes the whole menu', async () => {
    const onSelect = vi.fn();
    const { container } = render(<Arrange onSelect={onSelect} />);
    const trigger = await openWithKeyboard(container);
    press(document.activeElement, 'ArrowDown');
    press(document.activeElement, 'ArrowDown');
    press(document.activeElement, 'ArrowRight');
    await flush();
    press(document.activeElement, 'Enter');
    expect(onSelect).toHaveBeenCalledWith('left');
    await flush();
    expect(document.querySelector('[role=menu]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('toggles from a pointer click and closes on an outside press', async () => {
    const { container } = render(
      <>
        <Arrange />
        <p>outside</p>
      </>,
    );
    click(triggerOf(container));
    await flush();
    expect(document.querySelector('[role=menu]')).not.toBeNull();
    container.querySelector('p').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await flush();
    expect(document.querySelector('[role=menu]')).toBeNull();
  });
});

describe('ContextMenu', () => {
  it('opens at the pointer on right click and from Shift+F10', async () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <ContextMenu label="Canvas" onOpenChange={onOpenChange} trigger={<div tabIndex={0}>canvas</div>}>
        <MenuItem>Duplicate</MenuItem>
        <MenuItem>Delete</MenuItem>
      </ContextMenu>,
    );
    const area = container.querySelector('[tabindex="0"]');
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 80 });
    area.dispatchEvent(event);
    await flush();
    expect(event.defaultPrevented).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    expect(document.querySelector('[role=menu]').getAttribute('aria-label')).toBe('Canvas');
    press(document.activeElement, 'Escape');
    await flush();
    expect(document.querySelector('[role=menu]')).toBeNull();
    area.focus();
    press(area, 'F10', { shiftKey: true });
    await flush();
    expect(focused()).toBe('Duplicate');
  });
});
