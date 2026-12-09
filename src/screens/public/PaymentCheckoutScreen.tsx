import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {TitleBar, PrimaryAction} from '../../components/Layout';
import {Icon} from '../../components/Icon';
import {ordersApi, type OrderResult} from '../../api/endpoints';
import {idempotencyKey} from '../../api/client';
import {openPaymentBrowser} from '../../payments/browser';
import {formatNaira} from '../../data/catalog';
import {colors, fonts} from '../../theme/tokens';

type Props = {courseCount: number; total: number; onBack: () => void; onPaid: (order: OrderResult) => void | Promise<void>; onSupport: () => void; initialOrder?: OrderResult; onOrderChange?: (order: OrderResult) => void};
export function PaymentCheckoutScreen({courseCount, total, onBack, onPaid, onSupport, initialOrder, onOrderChange}: Props) {
  const [method, setMethod] = useState<'card' | 'bank_transfer'>('card');
  const [order, setOrder] = useState<OrderResult | undefined>(initialOrder);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const key = useRef(idempotencyKey());
  const locked = useRef(false);
  const active = useRef(true);
  useEffect(() => {active.current = true; return () => {active.current = false;};}, []);
  const run = async (recheck = false) => {
    if (locked.current) return;
    locked.current = true; setBusy(true); setError('');
    try {
      let current = order ?? await ordersApi.create(method, key.current);
      if (!active.current) return;
      setOrder(current); onOrderChange?.(current);
      if (current.status === 'paid') {await onPaid(current); return;}
      if (!recheck && current.status === 'pending') {
        const url = current.payment?.next?.authorizationUrl;
        if (!url && current.payment?.next?.bankTransfer) return;
        if (!url) throw new Error(current.payment?.failureMessage || 'Payment instructions are not ready. Refresh the payment status or contact support.');
        await openPaymentBrowser(url);
      }
      current = await ordersApi.settle(current.id);
      if (!active.current) return;
      setOrder(current); onOrderChange?.(current);
      if (current.status === 'paid') await onPaid(current);
      else if (current.status === 'pending') setError('Payment is still pending. You can check again without creating another order.');
      else setError(current.payment?.failureMessage || `This order is ${current.status.replace(/_/g, ' ')}. Check your order history or contact support before trying again.`);
    } catch (e) {if (active.current) setError(e instanceof Error ? e.message : 'Payment could not be checked. Please try again.');}
    finally {locked.current = false; if (active.current) setBusy(false);}
  };
  return <View style={s.screen}><TitleBar title="Secure checkout" onBack={onBack}/><ScrollView contentContainerStyle={s.body}>
    <View style={s.banner}><Icon name="lock" size={28} color={colors.blue700}/><Text style={s.heading}>A new skill starts here.</Text><Text style={s.copy}>Complete payment securely inside the app. Your bank details are handled by the payment provider.</Text></View>
    <View style={s.card}><Text style={s.label}>ORDER SUMMARY</Text><Text style={s.heading}>{courseCount} {courseCount === 1 ? 'course' : 'courses'}</Text><Text style={s.amount}>{order ? new Intl.NumberFormat('en', {style:'currency', currency:order.total.currency}).format(order.total.amountMinor / 100) : formatNaira(total)}</Text><Text style={s.copy}>The server confirms the final total before payment.</Text></View>
    {!order && <View style={s.methods}>{(['card','bank_transfer'] as const).map(value => <Pressable key={value} disabled={busy} accessibilityRole="radio" accessibilityState={{selected: method === value}} onPress={() => {setMethod(value); key.current = idempotencyKey();}} style={[s.method, method === value && s.selected]}><Icon name={value === 'card' ? 'card' : 'bank'} size={22} color={colors.blue700}/><Text style={s.text}>{value === 'card' ? 'Pay by card' : 'Bank transfer'}</Text>{method === value && <Icon name="check" size={20} color={colors.blue700}/>}</Pressable>)}</View>}
    {order?.payment?.next?.bankTransfer && <View style={s.card}><Text style={s.heading}>Bank transfer details</Text><Text style={s.copy}>{order.payment.next.bankTransfer.bankName}</Text><Text selectable style={s.heading}>{order.payment.next.bankTransfer.accountNumber}</Text><Text style={s.copy}>{order.payment.next.bankTransfer.accountName}</Text><Text style={s.copy}>Reference: {order.payment.next.bankTransfer.reference}</Text><Text style={s.copy}>Amount: {new Intl.NumberFormat('en',{style:'currency',currency:order.payment.next.bankTransfer.amount.currency}).format(order.payment.next.bankTransfer.amount.amountMinor / 100)}</Text><Text style={s.copy}>Expires: {new Date(order.payment.next.bankTransfer.expiresAt).toLocaleString()}</Text><Text style={s.copy}>Use Refresh payment status after completing your transfer.</Text></View>}
    {order && <Text style={s.copy}>Order #{order.number} · {order.status.replace(/_/g,' ')}</Text>}
    {busy && <View accessibilityLiveRegion="polite"><ActivityIndicator color={colors.blue700}/><Text style={s.copy}>Waiting for the payment provider and checking your order…</Text></View>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <PrimaryAction label={busy ? 'Checking payment…' : order ? 'Continue payment' : 'Continue to secure payment'} disabled={busy || !courseCount || (!!order && order.status !== 'pending')} onPress={() => run()}/>
    {order && <PrimaryAction label="Refresh payment status" outline disabled={busy} onPress={() => run(true)}/>}
    <PrimaryAction label="Contact support" outline disabled={busy} onPress={onSupport}/>
    <Text style={s.copy}>Closing the browser does not confirm payment. Courses unlock only after the server confirms a successful payment.</Text>
  </ScrollView></View>;
}
const s = StyleSheet.create({screen:{flex:1,backgroundColor:colors.cream},body:{padding:24,gap:18,paddingBottom:40},banner:{gap:12,paddingVertical:16},heading:{fontFamily:fonts.bold,fontSize:25,color:colors.ink},copy:{fontFamily:fonts.family,fontSize:14,lineHeight:22,color:colors.muted},card:{backgroundColor:colors.white,padding:24,borderRadius:22,borderWidth:1,borderColor:colors.sandLine,gap:12},label:{fontFamily:fonts.bold,fontSize:11,letterSpacing:2,color:colors.blue700},amount:{fontFamily:fonts.display,fontSize:38,color:colors.ink},methods:{gap:12},method:{flexDirection:'row',gap:12,alignItems:'center',padding:18,borderRadius:14,borderWidth:1,borderColor:colors.sandLine,backgroundColor:colors.white},selected:{borderColor:colors.blue700,backgroundColor:colors.blue50},text:{flex:1,fontFamily:fonts.bold,color:colors.ink,fontSize:16},error:{color:colors.danger,fontFamily:fonts.family,lineHeight:22}});
