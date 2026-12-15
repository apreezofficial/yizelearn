import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {colors, fonts, radius, type} from '../theme/tokens';
import {Icon} from './Icon';
import {Sheet} from './Sheet';

const font = {fontFamily: fonts.family};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const TIME_SLOTS = Array.from({length: 48}, (_, i) => {
  const h = Math.floor(i / 2);
  const m = (i % 2) * 30;
  const value = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return {value, label: `${h12}:${String(m).padStart(2, '0')} ${period}`};
});

const pad2 = (n: number) => String(n).padStart(2, '0');
const toYmd = (y: number, m: number, d: number) => `${y}-${pad2(m + 1)}-${pad2(d)}`;

export function formatMobileDateTime(isoOrLocal: string) {
  if (!isoOrLocal) return '';
  const dt = new Date(isoOrLocal);
  if (Number.isNaN(dt.getTime())) return isoOrLocal;
  return dt.toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'});
}

type Props = {
  label: string;
  value: string; // ISO string or ''
  onChange: (iso: string) => void;
  placeholder?: string;
  includeTime?: boolean;
};

/**
 * Custom touch-friendly Date & Time selector using our bottom Sheet,
 * avoiding raw text inputs or inconsistent platform pickers.
 */
export function MobileDateTimeField({label, value, onChange, placeholder = 'Choose date & time', includeTime = true}: Props) {
  const [open, setOpen] = useState(false);
  const initial = value ? new Date(value) : new Date();
  const safeInit = Number.isNaN(initial.getTime()) ? new Date() : initial;

  const [viewYear, setViewYear] = useState(safeInit.getFullYear());
  const [viewMonth, setViewMonth] = useState(safeInit.getMonth());
  const [pickedDate, setPickedDate] = useState(value ? toYmd(safeInit.getFullYear(), safeInit.getMonth(), safeInit.getDate()) : '');
  const [pickedTime, setPickedTime] = useState(value ? `${pad2(safeInit.getHours())}:${pad2(safeInit.getMinutes() >= 30 ? 30 : 0)}` : '09:00');

  const days = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1).getDay();
    const total = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < first; i++) cells.push(null);
    for (let d = 1; d <= total; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const now = new Date();
  const todayYmd = toYmd(now.getFullYear(), now.getMonth(), now.getDate());

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  };
  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const confirm = () => {
    const d = pickedDate || todayYmd;
    const localStr = includeTime ? `${d}T${pickedTime || '09:00'}` : `${d}T00:00`;
    const dt = new Date(localStr);
    onChange(Number.isNaN(dt.getTime()) ? '' : includeTime ? dt.toISOString() : d);
    setOpen(false);
  };

  return (
    <View style={styles.field}>
      <Text style={[font, styles.label]}>{label}</Text>
      <Pressable
        onPress={() => setOpen(true)}
        style={({pressed}) => [styles.trigger, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={label}>
        <Text style={[font, styles.triggerText, !value && styles.placeholder]} numberOfLines={1}>
          {value ? (includeTime ? formatMobileDateTime(value) : value) : placeholder}
        </Text>
        <Icon name="down" size={18} color={colors.muted} />
      </Pressable>

      <Sheet visible={open} onClose={() => setOpen(false)}>
        <Text style={[font, styles.sheetTitle]}>{label}</Text>

        <View style={styles.monthBar}>
          <Pressable onPress={prevMonth} style={styles.navBtn} accessibilityRole="button" accessibilityLabel="Previous month">
            <Icon name="back" size={16} color={colors.ink} />
          </Pressable>
          <Text style={[font, styles.monthLabel]}>{MONTHS[viewMonth]} {viewYear}</Text>
          <Pressable onPress={nextMonth} style={styles.navBtn} accessibilityRole="button" accessibilityLabel="Next month">
            <View style={{transform: [{rotate: '180deg'}]}}>
              <Icon name="back" size={16} color={colors.ink} />
            </View>
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {WEEKDAYS.map(w => (
            <Text key={w} style={[font, styles.weekText]}>{w}</Text>
          ))}
        </View>

        <View style={styles.grid}>
          {days.map((day, idx) => {
            if (!day) return <View key={`e-${idx}`} style={styles.dayCell} />;
            const ymd = toYmd(viewYear, viewMonth, day);
            const selected = ymd === (pickedDate || todayYmd);
            const isToday = ymd === todayYmd;
            return (
              <Pressable
                key={ymd}
                onPress={() => setPickedDate(ymd)}
                style={[styles.dayCell, isToday && styles.todayCell, selected && styles.selectedCell]}>
                <Text style={[font, styles.dayText, selected && styles.selectedText]}>{day}</Text>
              </Pressable>
            );
          })}
        </View>

        {includeTime && (
          <View style={styles.timeSection}>
            <Text style={[font, styles.timeLabel]}>Select time</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.timeRow}>
              {TIME_SLOTS.map(slot => {
                const active = slot.value === pickedTime;
                return (
                  <Pressable
                    key={slot.value}
                    onPress={() => setPickedTime(slot.value)}
                    style={[styles.timeChip, active && styles.timeChipActive]}>
                    <Text style={[font, styles.timeChipText, active && styles.timeChipTextActive]}>{slot.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        <View style={styles.footer}>
          <Pressable onPress={() => { onChange(''); setPickedDate(''); setOpen(false); }} style={styles.clearBtn}>
            <Text style={[font, styles.clearBtnText]}>Clear</Text>
          </Pressable>
          <Pressable onPress={confirm} style={styles.confirmBtn}>
            <Text style={[font, styles.confirmBtnText]}>Confirm</Text>
          </Pressable>
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {marginBottom: 14},
  label: {fontSize: type.caption, color: colors.ink, fontFamily: fonts.bold, marginBottom: 6},
  trigger: {minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  pressed: {opacity: 0.8},
  triggerText: {flex: 1, fontSize: type.label, color: colors.ink, fontFamily: fonts.medium},
  placeholder: {color: colors.muted},
  sheetTitle: {fontSize: type.heading, color: colors.ink, fontFamily: fonts.display, marginBottom: 14},
  monthBar: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12},
  navBtn: {width: 38, height: 38, borderRadius: 10, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center'},
  monthLabel: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold},
  weekRow: {flexDirection: 'row', marginBottom: 6},
  weekText: {flex: 1, textAlign: 'center', fontSize: 11, color: colors.muted, fontFamily: fonts.bold},
  grid: {flexDirection: 'row', flexWrap: 'wrap'},
  dayCell: {width: '14.28%', height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 10},
  todayCell: {borderWidth: 1, borderColor: colors.blue700},
  selectedCell: {backgroundColor: colors.blue700},
  dayText: {fontSize: 13, color: colors.ink, fontFamily: fonts.semibold},
  selectedText: {color: colors.white, fontFamily: fonts.bold},
  timeSection: {marginTop: 14},
  timeLabel: {fontSize: type.caption, color: colors.muted, fontFamily: fonts.bold, marginBottom: 8},
  timeRow: {gap: 8, paddingBottom: 4},
  timeChip: {paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white},
  timeChipActive: {backgroundColor: colors.blue700, borderColor: colors.blue700},
  timeChipText: {fontSize: 12, color: colors.ink, fontFamily: fonts.semibold},
  timeChipTextActive: {color: colors.white, fontFamily: fonts.bold},
  footer: {flexDirection: 'row', gap: 10, marginTop: 18},
  clearBtn: {flex: 1, minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center'},
  clearBtnText: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold},
  confirmBtn: {flex: 2, minHeight: 46, borderRadius: 12, backgroundColor: colors.blue700, alignItems: 'center', justifyContent: 'center'},
  confirmBtnText: {fontSize: type.label, color: colors.white, fontFamily: fonts.bold},
});
