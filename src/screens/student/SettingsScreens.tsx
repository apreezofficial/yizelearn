import {PaymentReceipt} from '../../components/PaymentReceipt';
import {Sheet} from '../../components/Sheet';
import type {PaymentReceipt as ReceiptData} from '../../api/endpoints';
import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, type KeyboardTypeOptions} from 'react-native';
import {getBiometricInfo, promptBiometric, setBiometricLock, useBiometricLockEnabled} from '../../security/biometrics';
import {useThemeMode, type ThemeMode} from '../../theme/preferences';
import {Icon, type IconName} from '../../components/Icon';
import {BottomButton, PrimaryAction, TitleBar} from '../../components/Layout';
import {Rise} from '../../components/Motion';
import {usePullToRefresh} from '../../hooks/usePullToRefresh';
import {haptic} from '../../theme/system';
import {errorCodes, isErrorWithCode, pick as pickFile, types} from '@react-native-documents/picker';
import {accountApi, uploadsApi, type NotificationPrefItem, type OrderSummary} from '../../api/endpoints';
import {session} from '../../api/session';
import {learner, setLearner} from '../../data/learning';
import {colors, fonts, radius, spacing, type} from '../../theme/tokens';

const font = {fontFamily: fonts.family};

// Sample account data until the profile and payments APIs are connected.
const profileSeed = () => ({name: learner.fullName, email: learner.email, phone: '', school: '', bio: ''});

function Section({title, delay, children}: {title: string; delay: number; children: React.ReactNode}) {
  return <Rise delay={delay}>
    <Text style={[font, styles.section]}>{title}</Text>
    <View style={styles.card}>{children}</View>
  </Rise>;
}

function Field({
  label,
  value,
  onChangeText,
  keyboardType,
  multiline,
  editable = true,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText?: (v: string) => void;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
  editable?: boolean;
  placeholder?: string;
}) {
  const [focused, setFocused] = useState(false);
  return <View style={styles.fieldWrap}>
    <Text style={[font, styles.fieldLabel]}>{label}</Text>
    <TextInput
      value={value}
      onChangeText={onChangeText}
      keyboardType={keyboardType}
      multiline={multiline}
      editable={editable}
      placeholder={placeholder}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        font,
        styles.field,
        multiline && styles.fieldMulti,
        focused && styles.fieldFocused,
        !editable && styles.fieldReadOnly,
      ]}
      placeholderTextColor={colors.muted}
      textAlignVertical={multiline ? 'top' : 'center'}
    />
  </View>;
}

export function ProfileScreen({onBack}: {onBack: () => void}) {
  const [saved, setSaved] = useState(profileSeed);
  const [form, setForm] = useState(profileSeed);
  const [loading, setLoading] = useState(session.isSignedIn());
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [roleLabel, setRoleLabel] = useState('Learner');
  const [prefs, setPrefs] = useState<NotificationPrefItem[]>([]);
  const set = (key: keyof typeof form) => (v: string) => setForm(f => ({...f, [key]: v}));
  const changed = form.name.trim() !== saved.name.trim() || form.phone.trim() !== saved.phone.trim();
  const initials = (form.name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const [photo, setPhoto] = useState<string | undefined>();

  const loadProfile = useCallback(async () => {
    if (!session.isSignedIn()) return;
    try {
      const [me, np] = await Promise.all([
        accountApi.profile(),
        accountApi.notificationPreferences().catch(() => ({items: [] as NotificationPrefItem[]})),
      ]);
      const next = {name: me.fullName, email: me.email, phone: me.phone ?? '', school: '', bio: ''};
      setSaved(next);
      setForm(next);
      setPhoto(me.avatarUrl ?? undefined);
      setRoleLabel(me.role.charAt(0).toUpperCase() + me.role.slice(1));
      setPrefs(np.items);
      setLearner(me.fullName, me.email);
    } catch {
      /* keep current state */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const refreshControl = usePullToRefresh(loadProfile);

  const changePhoto = async () => {
    if (!session.isSignedIn()) { Alert.alert('Log in first', 'Your photo is saved to your account.'); return; }
    if (uploadingPhoto) return;
    try {
      const [res] = await pickFile({type: [types.images]});
      setUploadingPhoto(true);
      const id = await uploadsApi.upload(
        {uri: res.uri, name: res.name ?? 'photo.jpg', type: res.type ?? 'image/jpeg', size: res.size ?? 0},
        'avatar',
      );
      const me = await uploadsApi.setAvatar(id);
      setPhoto(me.avatarUrl ?? res.uri);
      haptic.success();
      Alert.alert('Photo updated', 'Your profile photo has been saved.');
    } catch (e) {
      if (!(isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED)) {
        Alert.alert('Could not change your photo', e instanceof Error ? e.message : 'Try again.');
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  const saveProfile = async () => {
    if (!session.isSignedIn()) { setSaved(form); haptic.success(); return; }
    setSaving(true);
    try {
      const me = await accountApi.updateProfile({
        fullName: form.name.trim(),
        phone: form.phone.trim() || null,
      });
      const next = {...form, name: me.fullName, phone: me.phone ?? ''};
      setSaved(next);
      setForm(next);
      setLearner(me.fullName, me.email);
      haptic.success();
      Alert.alert('Profile saved', 'Your details are up to date.');
    } catch (e) {
      Alert.alert('Could not save profile', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  };

  const togglePref = async (item: NotificationPrefItem, enabled: boolean) => {
    setPrefs(list => list.map(p => (p.type === item.type ? {...p, enabled} : p)));
    try {
      await accountApi.updateNotificationPreference(item.type, enabled);
    } catch (e) {
      setPrefs(list => list.map(p => (p.type === item.type ? {...p, enabled: !enabled} : p)));
      Alert.alert('Could not update preference', e instanceof Error ? e.message : 'Try again.');
    }
  };

  return <View style={styles.screen}>
    <TitleBar title="Profile" onBack={onBack} />
    <ScrollView refreshControl={refreshControl} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <Rise style={styles.avatarBlock}>
        <Pressable onPress={changePhoto} disabled={uploadingPhoto} style={styles.avatar} accessibilityRole="button" accessibilityLabel="Change photo">
          {photo ? <Image source={{uri: photo}} style={styles.photo} /> : <Text style={[font, styles.avatarText]}>{initials}</Text>}
        </Pressable>
        <Pressable onPress={changePhoto} disabled={uploadingPhoto} style={({pressed}) => [styles.camera, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel="Change photo">
          {uploadingPhoto ? <ActivityIndicator size="small" color={colors.onAccent} /> : <Icon name="upload" size={16} color={colors.onAccent} />}
        </Pressable>
        <Text style={[font, styles.avatarName]}>{form.name || 'Your name'}</Text>
        <Text style={[font, styles.avatarMeta]}>{roleLabel}{form.email ? ` · ${form.email}` : ''}</Text>
      </Rise>
      {loading ? <ActivityIndicator color={colors.blue700} style={{marginTop: 20}} /> : (
        <>
          <Rise delay={90}>
            <Field label="Full name" value={form.name} onChangeText={set('name')} placeholder="Your full name" />
            <Field label="Email (read-only)" value={form.email} editable={false} keyboardType="email-address" />
            <Field label="Phone number" value={form.phone} onChangeText={set('phone')} placeholder="Add phone number" keyboardType="phone-pad" />
          </Rise>
          {prefs.length > 0 && (
            <Section title="Notification preferences" delay={140}>
              {prefs.map((item, idx) => (
                <View key={item.type} style={[styles.row, idx > 0 && styles.rowLine]}>
                  <View style={styles.rowCopy}>
                    <Text style={[font, styles.rowTitle]}>
                      {item.type.replaceAll('_', ' ').replace(/^\w/, c => c.toUpperCase())}
                    </Text>
                    {item.mandatory ? <Text style={[font, styles.rowMeta]}>Required</Text> : null}
                  </View>
                  <Switch
                    value={item.enabled}
                    disabled={item.mandatory}
                    onValueChange={val => void togglePref(item, val)}
                    trackColor={{false: colors.sandLine, true: colors.blue700}}
                    thumbColor={colors.onAccent}
                    ios_backgroundColor={colors.sandLine}
                  />
                </View>
              ))}
            </Section>
          )}
        </>
      )}
    </ScrollView>
    <BottomButton label={saving ? 'Saving…' : changed ? 'Save changes' : 'Saved'} disabled={saving || !changed || !form.name.trim()} onPress={() => void saveProfile()} />
  </View>;
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});

export function PaymentsScreen({onBack}: {onBack: () => void}) {
  const [receipt, setReceipt] = useState<{data: ReceiptData; titles: string[]}>();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [cards, setCards] = useState<{id: string; brand: string; last4: string; expMonth: number; expYear: number}[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'signed-out'>(session.isSignedIn() ? 'loading' : 'signed-out');
  useEffect(() => {
    if (!session.isSignedIn()) return;
    Promise.all([accountApi.orders(), accountApi.cards().catch(() => ({data: []}))]).then(([o, c]) => { setOrders(o.data); setCards(c.data); setState('ready'); }, () => setState('error'));
  }, []);
  const paid = orders.filter(o => o.status === 'paid' || o.receiptAvailable);
  const totalsByCurrency = paid.reduce<Record<string, number>>((sums, o) => {sums[o.total.currency] = (sums[o.total.currency] ?? 0) + o.total.amountMinor; return sums;}, {});
  const openReceipt = async (o: OrderSummary) => {
    try {
      const r = await accountApi.receipt(o.id);
      setReceipt({data:r,titles:o.titles});
    } catch (e) { Alert.alert('Could not open the receipt', e instanceof Error ? e.message : 'Try again.'); }
  };
  return <View style={styles.screen}>
    <Sheet visible={!!receipt} onClose={() => setReceipt(undefined)} tall><ScrollView contentContainerStyle={{paddingVertical:20}}>{receipt && <PaymentReceipt receipt={receipt.data} titles={receipt.titles}/>}<PrimaryAction label="Close receipt" outline onPress={() => setReceipt(undefined)}/></ScrollView></Sheet>
    <TitleBar title="Payments and receipts" onBack={onBack} />
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Rise style={styles.board}>
        <View style={styles.swirl} />
        <Text style={[font, styles.boardLabel]}>Payments in this list</Text>
        {Object.entries(totalsByCurrency).map(([currency, minor]) => <Text key={currency} style={[font, styles.boardValue]}>{new Intl.NumberFormat('en',{style:'currency',currency}).format(minor / 100)}</Text>)}
        <Text style={[font, styles.boardMeta]}>{paid.length} {paid.length === 1 ? 'order' : 'orders'} paid</Text>
      </Rise>
      {state === 'loading' && <ActivityIndicator color={colors.blue700} style={{marginTop: 24}} />}
      {state === 'signed-out' && <Text style={[font, styles.emptyNote]}>Log in to see your payments and receipts.</Text>}
      {state === 'error' && <Text style={[font, styles.emptyNote]}>Could not load your payments. Check your connection and open this page again.</Text>}
      {state === 'ready' && <>
        <Section title="Payment method" delay={90}>
          {cards.length === 0 && <Text style={[font, styles.emptyNote]}>No saved cards. You can save one when you pay for a course.</Text>}
          {cards.map((c, i) => <View key={c.id} style={[styles.row, i > 0 && styles.rowLine]}>
            <View style={styles.rowIcon}><Icon name="card" size={20} color={colors.blue700} /></View>
            <View style={styles.rowCopy}>
              <Text style={[font, styles.rowTitle]}>{c.brand} •••• {c.last4}</Text>
              <Text style={[font, styles.rowMeta]}>Expires {String(c.expMonth).padStart(2, '0')}/{String(c.expYear).slice(-2)}</Text>
            </View>
          </View>)}
        </Section>
        <Section title="Receipts" delay={180}>
          {orders.length === 0 && <Text style={[font, styles.emptyNote]}>No orders yet. Courses you buy will appear here.</Text>}
          {orders.map((o, i) => <Pressable key={o.id} onPress={() => o.receiptAvailable ? openReceipt(o) : undefined} style={({pressed}) => [styles.row, i > 0 && styles.rowLine, pressed && styles.rowPressed]} accessibilityRole="button">
            <View style={styles.rowIcon}><Icon name="book" size={20} color={colors.blue700} /></View>
            <View style={styles.rowCopy}>
              <Text style={[font, styles.rowTitle]} numberOfLines={1}>{o.titles.join(', ') || `Order #${o.number}`}</Text>
              <Text style={[font, styles.rowMeta]}>{fmtDate(o.createdAt)} · {o.cardLast4 ? `Card •••• ${o.cardLast4}` : o.paymentMethod === 'bank_transfer' ? 'Bank transfer' : o.status}</Text>
            </View>
            <Text style={[font, styles.amount]}>{new Intl.NumberFormat('en',{style:'currency',currency:o.total.currency}).format(o.total.amountMinor / 100)}</Text>
          </Pressable>)}
        </Section>
      </>}
    </ScrollView>
  </View>;
}

async function requestPrivacy(kind: 'data_export' | 'delete_account', title: string, done: string) {
  if (!session.isSignedIn()) { Alert.alert('Log in first', 'This request is tied to your account.'); return; }
  try { await accountApi.privacyRequest(kind); Alert.alert(title, done); }
  catch (e) { Alert.alert('Could not send the request', e instanceof Error ? e.message : 'Try again.'); }
}

function ToggleRow({icon, title, detail, value, onChange, first}: {icon: IconName; title: string; detail: string; value: boolean; onChange: (v: boolean) => void; first?: boolean}) {
  return <View style={[styles.row, !first && styles.rowLine]}>
    <View style={styles.rowIcon}><Icon name={icon} size={20} color={colors.blue700} /></View>
    <View style={styles.rowCopy}>
      <Text style={[font, styles.rowTitle]}>{title}</Text>
      <Text style={[font, styles.rowMeta]}>{detail}</Text>
    </View>
    <Switch value={value} onValueChange={v => { haptic.select(); onChange(v); }} trackColor={{false: colors.sandLine, true: colors.blue700}} thumbColor={colors.onAccent} ios_backgroundColor={colors.sandLine} accessibilityLabel={title} />
  </View>;
}

export function PrivacyScreen({onBack}: {onBack: () => void}) {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(true);
  const [recommend, setRecommend] = useState(true);
  const [emails, setEmails] = useState(false);
  return <View style={styles.screen}>
    <TitleBar title="Privacy and data" onBack={onBack} />
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Rise style={styles.note}>
        <Icon name="shield" size={22} color={colors.blue700} />
        <Text style={[font, styles.noteText]}>You decide who sees your learning. We never sell your data.</Text>
      </Rise>
      <Section title="Visibility" delay={90}>
        <ToggleRow first icon="user" title="Show my profile to classmates" detail="Name and photo in course discussions" value={visible} onChange={setVisible} />
        <ToggleRow icon="target" title="Share progress with instructors" detail="Helps them support you" value={progress} onChange={setProgress} />
      </Section>
      <Section title="Personalisation" delay={180}>
        <ToggleRow first icon="star" title="Course recommendations" detail="Based on what you learn" value={recommend} onChange={setRecommend} />
        <ToggleRow icon="mail" title="Learning tips by email" detail="About once a week" value={emails} onChange={setEmails} />
      </Section>
      <Rise delay={270}>
        <Text style={[font, styles.section]}>Your data</Text>
        <PrimaryAction label="Download my data" outline onPress={() => requestPrivacy('data_export', 'Download my data', 'We will email you a link to a copy of your data.')} />
        <Pressable onPress={() => Alert.alert('Delete account?', 'This removes your courses, progress and certificates for good.', [{text: 'Cancel', style: 'cancel'}, {text: 'Delete', style: 'destructive', onPress: () => requestPrivacy('delete_account', 'Request received', 'Our team will confirm by email before anything is deleted.')}])}
          style={({pressed}) => [styles.danger, pressed && styles.pressed]} accessibilityRole="button">
          <Text style={[font, styles.dangerText]}>Delete my account</Text>
        </Pressable>
      </Rise>
    </ScrollView>
  </View>;
}

const providers: {id: 'google' | 'apple' | 'microsoft' | 'sso'; name: string; icon: IconName; detail: string}[] = [
  {id: 'google', name: 'Google', icon: 'google', detail: 'Sign in with your Google account'},
  {id: 'apple', name: 'Apple', icon: 'apple', detail: 'Sign in with Apple ID'},
  {id: 'sso', name: 'School or work (SSO)', icon: 'school', detail: 'Institutional single sign-on'},
];

export function ConnectedAccountsScreen({onBack}: {onBack: () => void}) {
  const [linkedMap, setLinkedMap] = useState<Record<string, string | null>>({});
  const [loading, setLoading] = useState(session.isSignedIn());
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    if (!session.isSignedIn()) return;
    setLoading(true);
    accountApi
      .identities()
      .then(res => {
        const next: Record<string, string | null> = {};
        for (const item of res.data) next[item.provider] = item.email ?? 'Connected';
        setLinkedMap(next);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = async (id: 'google' | 'apple' | 'microsoft' | 'sso', name: string) => {
    if (!session.isSignedIn()) {
      Alert.alert('Log in first', 'Sign in to manage your connected accounts.');
      return;
    }
    const isLinked = id in linkedMap;
    if (!isLinked) {
      setBusyId(id);
      try {
        const identity = await accountApi.linkIdentity(id);
        setLinkedMap(prev => ({...prev, [identity.provider]: identity.email ?? 'Connected'}));
        haptic.success();
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Could not connect account.';
        if (msg !== 'Sign-in was cancelled.') Alert.alert(`Could not connect ${name}`, msg);
      } finally {
        setBusyId(null);
      }
      return;
    }
    Alert.alert(
      `Disconnect ${name}?`,
      'You won’t be able to sign in with it until you connect it again.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            setBusyId(id);
            try {
              await accountApi.unlinkIdentity(id);
              setLinkedMap(prev => {
                const copy = {...prev};
                delete copy[id];
                return copy;
              });
            } catch (e) {
              Alert.alert('Could not disconnect', e instanceof Error ? e.message : 'Try again.');
            } finally {
              setBusyId(null);
            }
          },
        },
      ],
    );
  };

  return <View style={styles.screen}>
    <TitleBar title="Connected accounts" onBack={onBack} />
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Rise style={styles.note}>
        <Icon name="attach" size={22} color={colors.blue700} />
        <Text style={[font, styles.noteText]}>Connect accounts to sign in faster. Your password is never shared with us.</Text>
      </Rise>
      {loading ? <ActivityIndicator color={colors.blue700} style={{marginTop: 24}} /> : (
        <Section title="Sign-in methods" delay={90}>
          {providers.map((p, i) => {
            const isLinked = p.id in linkedMap;
            const busy = busyId === p.id;
            return <View key={p.id} style={[styles.row, i > 0 && styles.rowLine]}>
              <View style={styles.rowIcon}><Icon name={p.icon} size={20} color={colors.ink} /></View>
              <View style={styles.rowCopy}>
                <Text style={[font, styles.rowTitle]}>{p.name}</Text>
                <Text style={[font, styles.rowMeta]}>{isLinked ? (linkedMap[p.id] || p.detail) : 'Not connected'}</Text>
              </View>
              <Pressable disabled={busy} onPress={() => void toggle(p.id, p.name)} style={({pressed}) => [styles.linkButton, isLinked && styles.linkButtonOn, pressed && styles.pressed]} accessibilityRole="button">
                <Text style={[font, styles.linkText, isLinked && styles.linkTextOn]}>{busy ? '…' : isLinked ? 'Disconnect' : 'Connect'}</Text>
              </Pressable>
            </View>;
          })}
        </Section>
      )}
    </ScrollView>
  </View>;
}

export function SecuritySettingsScreen({onBack}: {onBack: () => void}) {
  const [themeMode, setThemeMode] = useThemeMode();
  const faceIdOn = useBiometricLockEnabled();
  const [bioLabel, setBioLabel] = useState('Face ID');
  const [bioAvailable, setBioAvailable] = useState(true);
  const [sec, setSec] = useState<{twoStepEnabled: boolean; passwordChangedAt: string | null; sessions: {id: string; deviceName: string; city: string | null; country: string | null; lastActiveAt: string; isCurrent: boolean}[]} | null>(null);
  const [loading, setLoading] = useState(session.isSignedIn());

  const loadSec = useCallback(async () => {
    if (!session.isSignedIn()) { setLoading(false); return; }
    setLoading(true);
    try { setSec(await accountApi.security()); } catch { /* keep offline fallback */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    getBiometricInfo().then(info => {
      setBioLabel(info.label);
      setBioAvailable(info.available);
    }).catch(() => {});
    void loadSec();
  }, [loadSec]);

  const toggleFaceId = async (next: boolean) => {
    if (next) {
      if (!bioAvailable) {
        Alert.alert('Biometrics unavailable', 'Enable Face ID, Touch ID, or a passcode in iPhone Settings first.');
        return;
      }
      const ok = await promptBiometric(`Confirm ${bioLabel} to lock Yizelearn`);
      if (!ok) return;
    }
    await setBiometricLock(next);
  };

  const revokeOthers = async () => {
    try {
      await accountApi.revokeOtherSessions();
      await loadSec();
      Alert.alert('Done', 'Other signed-in devices have been signed out.');
    } catch (e) {
      Alert.alert('Could not sign out devices', e instanceof Error ? e.message : 'Try again.');
    }
  };

  const themes: {key: ThemeMode; label: string}[] = [
    {key: 'system', label: 'System'},
    {key: 'light', label: 'Light'},
    {key: 'dark', label: 'Dark'},
  ];

  return <View style={styles.screen}>
    <TitleBar title="Settings & security" onBack={onBack} />
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Section title="Appearance" delay={60}>
        <View style={styles.themeWrap}>
          <Text style={[font, styles.rowMeta, {marginBottom: 10}]}>Choose how Yizelearn looks on this device.</Text>
          <View style={styles.themeRow}>
            {themes.map(t => (
              <Pressable key={t.key} onPress={() => { haptic.select(); setThemeMode(t.key); }} style={[styles.themeChip, themeMode === t.key && styles.themeChipOn]} accessibilityRole="button">
                <Text style={[font, styles.themeText, themeMode === t.key && styles.themeTextOn]}>{t.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Section>

      <Section title="App lock" delay={120}>
        <ToggleRow
          first
          icon="shield"
          title={`${bioLabel} app lock`}
          detail={`Require ${bioLabel} when opening or returning to Yizelearn`}
          value={faceIdOn}
          onChange={v => void toggleFaceId(v)}
        />
      </Section>

      <Section title="Two-step sign-in (MFA)" delay={180}>
        {loading ? <ActivityIndicator color={colors.blue700} style={{marginVertical: 20}} /> : (
          <View style={styles.mfaBody}>
            <View style={styles.mfaTop}>
              <Text style={[font, styles.rowTitle]}>Authenticator protection</Text>
              <View style={[styles.pill, sec?.twoStepEnabled && {backgroundColor: colors.successSoft}]}>
                <Text style={[font, styles.pillText, sec?.twoStepEnabled && {color: colors.success}]}>
                  {sec?.twoStepEnabled ? 'Enabled' : 'Off'}
                </Text>
              </View>
            </View>
            <Text style={[font, styles.rowMeta, {lineHeight: 18, marginTop: 6}]}>
              {sec?.twoStepEnabled
                ? 'Your account asks for a 6-digit authenticator code when signing in from a new device.'
                : 'Turn on authenticator-based two-step sign-in from your web security settings for extra protection.'}
            </Text>
            <Pressable
              onPress={() => void Linking.openURL('https://yizelearn.com/dashboard/account').catch(() => {})}
              style={[styles.linkButton, {alignSelf: 'flex-start', marginTop: 12}]}
              accessibilityRole="button">
              <Text style={[font, styles.linkText]}>{sec?.twoStepEnabled ? 'Manage MFA on web' : 'Set up MFA on web'}</Text>
            </Pressable>
          </View>
        )}
      </Section>

      {sec && sec.sessions.length > 0 && (
        <Section title="Signed-in devices" delay={240}>
          {sec.sessions.map((s, i) => (
            <View key={s.id} style={[styles.row, i > 0 && styles.rowLine]}>
              <View style={styles.rowIcon}><Icon name="shield" size={20} color={colors.blue700} /></View>
              <View style={styles.rowCopy}>
                <Text style={[font, styles.rowTitle]}>{s.deviceName}{s.isCurrent ? ' (this device)' : ''}</Text>
                <Text style={[font, styles.rowMeta]}>{[s.city, s.country].filter(Boolean).join(', ') || 'Unknown location'} · {fmtDate(s.lastActiveAt)}</Text>
              </View>
            </View>
          ))}
        </Section>
      )}
      {sec && sec.sessions.length > 1 && (
        <View style={{marginTop: 14}}>
          <PrimaryAction label="Sign out other devices" outline onPress={() => void revokeOthers()} />
        </View>
      )}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  emptyNote: {fontSize: type.label, color: colors.muted, paddingVertical: 16, lineHeight: 22},
  screen: {flex: 1, backgroundColor: colors.cream},
  content: {padding: spacing.screen, paddingBottom: 32},
  section: {fontSize: type.subheading, color: colors.ink, fontFamily: fonts.display, marginTop: 24, marginBottom: 10},
  card: {backgroundColor: colors.white, borderRadius: radius.card, borderWidth: 1, borderColor: colors.sandLine, overflow: 'hidden'},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, paddingHorizontal: 14, paddingVertical: 10},
  rowLine: {borderTopWidth: 1, borderTopColor: colors.line},
  rowPressed: {backgroundColor: colors.sand},
  rowIcon: {width: 40, height: 40, borderRadius: 20, backgroundColor: colors.blue50, alignItems: 'center', justifyContent: 'center'},
  rowCopy: {flex: 1},
  rowTitle: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold},
  rowMeta: {fontSize: type.caption, color: colors.muted, marginTop: 3},
  amount: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold},
  pill: {paddingHorizontal: 12, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.blue100},
  pillText: {fontSize: type.caption, color: colors.blue900, fontFamily: fonts.bold},
  pressed: {opacity: 0.8},
  avatarBlock: {alignItems: 'center', marginBottom: 12},
  photo: {width: 90, height: 90, borderRadius: 45},
  avatar: {width: 96, height: 96, borderRadius: 48, backgroundColor: colors.blue100, borderWidth: 3, borderColor: colors.white, alignItems: 'center', justifyContent: 'center'},
  avatarText: {fontSize: type.title, color: colors.blue900, fontFamily: fonts.bold},
  camera: {position: 'absolute', top: 64, left: '57%', width: 34, height: 34, borderRadius: 17, backgroundColor: colors.blue700, borderWidth: 3, borderColor: colors.cream, alignItems: 'center', justifyContent: 'center'},
  avatarName: {fontSize: type.heading, color: colors.ink, fontFamily: fonts.bold, marginTop: 12},
  avatarMeta: {fontSize: type.small, color: colors.muted, marginTop: 4},
  fieldWrap: {marginTop: 14},
  fieldLabel: {fontSize: type.small, color: colors.ink, fontFamily: fonts.bold, marginBottom: 8},
  field: {height: 52, borderRadius: radius.field, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, paddingHorizontal: 16, fontSize: type.body, color: colors.ink},
  fieldMulti: {height: 104, paddingTop: 14},
  fieldFocused: {borderColor: colors.blue700, borderWidth: 1.5},
  fieldReadOnly: {backgroundColor: colors.sand, color: colors.muted},
  board: {backgroundColor: colors.chalk, borderRadius: radius.card, padding: 20, overflow: 'hidden'},
  swirl: {position: 'absolute', top: -40, right: -30, width: 140, height: 140, borderRadius: 70, borderWidth: 1.5, borderColor: 'rgba(254, 249, 242, 0.12)'},
  boardLabel: {fontSize: type.small, color: colors.chalkText, opacity: 0.8},
  boardValue: {fontFamily: 'Caveat', fontSize: 44, lineHeight: 52, color: colors.chalkText, marginTop: 4},
  boardMeta: {fontSize: type.caption, color: colors.marigold, fontFamily: fonts.bold, marginTop: 2},
  note: {flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.card, backgroundColor: colors.blue50},
  noteText: {flex: 1, fontSize: type.small, color: colors.ink, lineHeight: 20},
  danger: {height: spacing.button, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center', marginTop: 10},
  dangerText: {fontSize: type.label, color: colors.danger, fontFamily: fonts.bold},
  linkButton: {paddingHorizontal: 14, height: 36, borderRadius: radius.pill, backgroundColor: colors.blue700, justifyContent: 'center'},
  linkButtonOn: {backgroundColor: colors.white, borderWidth: 1, borderColor: colors.sandLine},
  linkText: {fontSize: type.caption, color: colors.onAccent, fontFamily: fonts.bold},
  linkTextOn: {color: colors.ink},
  themeWrap: {padding: 14},
  themeRow: {flexDirection: 'row', gap: 8},
  themeChip: {flex: 1, height: 40, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center'},
  themeChipOn: {backgroundColor: colors.blue700, borderColor: colors.blue700},
  themeText: {fontSize: type.small, color: colors.ink, fontFamily: fonts.semibold},
  themeTextOn: {color: colors.onAccent, fontFamily: fonts.bold},
  mfaBody: {padding: 14},
  mfaTop: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10},
});
