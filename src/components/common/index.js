/*
 * HUES Atelier UI kit (docs/ARCHITECTURE.md §12). Import from '@/components/common'.
 */

// Buttons
export { Button, IconButton, buttonClasses, iconButtonClasses } from './buttons/index.js';

// Overlays
export {
  Tooltip,
  TooltipProvider,
  Popover,
  Dialog,
  ConfirmDialog,
  ConfirmProvider,
  useConfirm,
  Sheet,
  Portal,
  FloatingPanel,
  Z_LAYERS,
  computePlacement,
  useAnchoredPosition,
} from './overlays/index.js';
export { Menu, MenuItem, MenuCheckboxItem, MenuSeparator, MenuLabel, MenuSub, ContextMenu } from './menu/index.js';
export { ToastProvider, useToast } from './toast/index.js';

// Form controls
export {
  Field,
  useFieldControl,
  useFieldContext,
  TextField,
  TextArea,
  SearchField,
  Switch,
  Checkbox,
  SegmentedControl,
  Select,
  Slider,
  NumberField,
  AngleDial,
  normalizeValue,
  formatNumber,
  parseNumericInput,
} from './forms/index.js';
export { ColorField, ColorPicker, normalizeHex, useRecentColors } from './color/index.js';

// Display
export { Tabs, TabList, Tab, TabPanel, Badge, Kbd, Skeleton, EmptyState, AjrakhMark, Spinner, ProgressBar, Divider, VisuallyHidden, Thumb } from './display/index.js';

// Motion
export { Reveal, Stagger, useReducedMotionSafe, MOTION_DURATIONS, EASE_OUT_QUINT } from './motion/index.js';

// Theme
export { ThemeProvider, useTheme, THEMES, UIProviders } from './theme/index.js';

// Class merging that understands the design tokens: an alias of cn from '@/utils'.
export { cx } from './internal/cx.js';
