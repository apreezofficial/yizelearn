import {ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, PlusIcon} from '@heroicons/react/20/solid';

/**
 * Small inline icons that replace the text characters (→ ↗ ← +) that used to sit inside links and buttons.
 * They size with the surrounding text and are hidden from screen readers; the label already says what the link does.
 */
const base = {'aria-hidden': true, focusable: false} as const;
export const GoRight = () => <ArrowRightIcon {...base} className="glyph glyph-after" />;
export const GoOut = () => <ArrowUpRightIcon {...base} className="glyph glyph-after" />;
export const GoBack = () => <ArrowLeftIcon {...base} className="glyph glyph-before" />;
export const AddGlyph = () => <PlusIcon {...base} className="glyph glyph-before" />;
