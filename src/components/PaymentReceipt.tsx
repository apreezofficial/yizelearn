import React, {useState} from 'react';
import {Share, StyleSheet, Text, View} from 'react-native';
import {PrimaryAction} from './Layout';
import {Icon} from './Icon';
import {accountApi, type PaymentReceipt as ReceiptData} from '../api/endpoints';
import {openPaymentBrowser} from '../payments/browser';
import {colors, fonts} from '../theme/tokens';

export function PaymentReceipt({receipt, titles = []}: {receipt: ReceiptData; titles?: string[]}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const total = new Intl.NumberFormat('en', {style:'currency',currency:receipt.total.currency}).format(receipt.total.amountMinor / 100);
  const date = new Date(receipt.issuedAt).toLocaleString();
  const method = receipt.method.replace(/_/g,' ') + (receipt.cardLast4 ? ` · •••• ${receipt.cardLast4}` : '');
  return <View style={s.wrap}>
    <View style={s.paper}><View style={s.header}><Text style={s.brand}>Yizelearn<Text style={s.dot}>.</Text></Text><Text style={s.label}>PAYMENT RECEIPT</Text><View style={s.badge}><Icon name="check" size={15} color={colors.success}/><Text style={s.badgeText}>Payment received</Text></View></View>
      <View style={s.content}><Text style={s.small}>YOUR INVESTMENT IN LEARNING</Text><Text style={s.total}>{total}</Text><Text style={s.subtitle}>A step forward, worth keeping.</Text>
        <View style={s.rule}/><Row label="Receipt number" value={`#${receipt.number}`}/><Row label="Issued" value={date}/><Row label="Payment method" value={method}/>
        {titles.length > 0 && <View style={s.items}><Text style={s.small}>COURSES</Text>{titles.map((title,i) => <Text key={`${i}-${title}`} style={s.item}>{title}</Text>)}</View>}
        <View style={s.rule}/><Row label="Total paid" value={total}/><Text style={s.footer}>Thank you for learning with Yizelearn.</Text><Text style={s.support}>yizelearn.com · support@yizelearn.com</Text>
        {receipt.emailedAt && <Text style={s.support}>Emailed {new Date(receipt.emailedAt).toLocaleString()}</Text>}
      </View><View style={s.edge}/></View>
    <PrimaryAction label={busy ? 'Opening receipt…' : 'Open official PDF'} disabled={busy || !receipt.pdfUrl} onPress={async () => {setBusy(true);setError('');try {const fresh = await accountApi.receipt(receipt.orderId);if (!fresh.pdfUrl) throw new Error('The receipt PDF is still being prepared. Please try again later.');await openPaymentBrowser(fresh.pdfUrl);}catch(e){setError(e instanceof Error ? e.message : 'Could not open receipt.');}finally{setBusy(false);}}}/>
    <PrimaryAction label="Share receipt details" outline onPress={() => {Share.share({message:`Yizelearn receipt #${receipt.number}\n${date}\n${titles.join('\n')}\nTotal paid: ${total}\nMethod: ${method}`}).catch(() => setError('Could not share this receipt.'));}}/>
    {!receipt.pdfUrl && <Text style={s.support}>The official PDF is not available yet.</Text>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
  </View>;
}
function Row({label,value}:{label:string;value:string}) {return <View style={s.row}><Text style={s.rowLabel}>{label}</Text><Text style={s.value}>{value}</Text></View>;}
const s = StyleSheet.create({wrap:{gap:14},paper:{backgroundColor:colors.white,borderRadius:22,overflow:'hidden',borderWidth:1,borderColor:colors.sandLine},header:{backgroundColor:'#132A46',padding:24,gap:14},brand:{fontFamily:fonts.bold,fontSize:30,color:colors.white},dot:{color:colors.marigold},label:{fontFamily:fonts.bold,fontSize:10,color:'#C5D9F0',letterSpacing:2},badge:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:6,backgroundColor:'#E2F3E9',paddingVertical:7,paddingHorizontal:11,borderRadius:20},badgeText:{fontFamily:fonts.bold,fontSize:12,color:colors.success},content:{padding:24,gap:14},small:{fontFamily:fonts.bold,fontSize:10,letterSpacing:1.4,color:colors.muted},total:{fontFamily:fonts.display,fontSize:36,color:colors.ink},subtitle:{fontFamily:fonts.family,color:colors.muted,fontSize:14},rule:{borderTopWidth:1,borderStyle:'dashed',borderColor:colors.sandLine,marginVertical:6},row:{flexDirection:'row',gap:14,justifyContent:'space-between'},rowLabel:{fontFamily:fonts.family,fontSize:13,color:colors.muted,flex:1},value:{fontFamily:fonts.bold,fontSize:13,color:colors.ink,textAlign:'right',flex:1.4},items:{gap:10,paddingVertical:10},item:{fontFamily:fonts.bold,fontSize:15,lineHeight:22,color:colors.ink},footer:{fontFamily:fonts.bold,fontSize:15,color:colors.ink,marginTop:12},support:{fontFamily:fonts.family,fontSize:12,color:colors.muted,lineHeight:19,textAlign:'center'},edge:{height:8,backgroundColor:colors.marigold},error:{fontFamily:fonts.family,color:colors.danger,lineHeight:22}});
