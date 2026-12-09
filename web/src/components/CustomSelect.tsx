'use client';
import {Children, Fragment, isValidElement, useEffect, useRef, useState, type ReactNode} from 'react';
import * as Select from '@radix-ui/react-select';
import {CheckIcon, ChevronDownIcon, ChevronUpIcon} from '@heroicons/react/20/solid';
import s from './CustomSelect.module.css';

type Option = {value: string; label: ReactNode; disabled?: boolean};
function optionsFrom(children: ReactNode): Option[] {
  return Children.toArray(children).flatMap(child => {
    if (!isValidElement<{value?: string | number; children?: ReactNode; disabled?: boolean}>(child)) return [];
    if (child.type === Fragment) return optionsFrom(child.props.children);
    if (child.type !== 'option') return [];
    return [{value: String(child.props.value ?? child.props.children ?? ''), label: child.props.children, disabled: child.props.disabled}];
  });
}
export function CustomSelect({children, value, defaultValue, onValueChange, name, required, disabled, id, className, 'aria-label': ariaLabel, translate}: {
  children: ReactNode; value?: string | number; defaultValue?: string | number;
  onValueChange?: (value: string) => void; name?: string; required?: boolean; disabled?: boolean;
  id?: string; className?: string; 'aria-label'?: string; translate?: 'yes' | 'no';
}) {
  const options = optionsFrom(children);
  const placeholder = options.find(option => !option.value)?.label ?? 'Choose an option';
  const initial = defaultValue === undefined ? (options.some(option => !option.value) ? '' : options[0]?.value ?? '') : String(defaultValue);
  const [internalValue, setInternalValue] = useState(initial);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const form = trigger.current?.closest('form');
    if (!form || value !== undefined) return;
    const reset = () => setInternalValue(initial);
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [initial, value]);
  return <Select.Root name={name} required={required} disabled={disabled}
    value={value === undefined ? internalValue : String(value)}
    onValueChange={next => {if (value === undefined) setInternalValue(next); onValueChange?.(next);}}>
    <Select.Trigger ref={trigger} id={id} aria-label={ariaLabel} translate={translate} className={`${s.trigger} ${className ?? ''}`}>
      <Select.Value placeholder={placeholder}/><Select.Icon className={s.chevron}><ChevronDownIcon/></Select.Icon>
    </Select.Trigger>
    <Select.Portal><Select.Content className={s.menu} position="popper" sideOffset={7} collisionPadding={14}>
      <Select.ScrollUpButton className={s.scroll}><ChevronUpIcon/></Select.ScrollUpButton>
      <Select.Viewport className={s.viewport}>{options.filter(option => option.value).map(option =>
        <Select.Item key={option.value} value={option.value} disabled={option.disabled} className={s.option}>
          <Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator className={s.check}><CheckIcon/></Select.ItemIndicator>
        </Select.Item>)}</Select.Viewport>
      <Select.ScrollDownButton className={s.scroll}><ChevronDownIcon/></Select.ScrollDownButton>
    </Select.Content></Select.Portal>
  </Select.Root>;
}
