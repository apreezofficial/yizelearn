import React, {useEffect, useState} from 'react';
import {ActivityIndicator, ScrollView, StyleSheet, Text} from 'react-native';
import {accountApi, type OrderResult, type PaymentReceipt as ReceiptData} from '../../api/endpoints';
import {PaymentReceipt} from '../../components/PaymentReceipt';
import {PrimaryAction} from '../../components/Layout';
import {colors,fonts} from '../../theme/tokens';
export function PaymentReceivedScreen({order,onStartLearning}:{order:OrderResult;onStartLearning:()=>void}) {
  const [receipt,setReceipt]=useState<ReceiptData>();
  const [error,setError]=useState('');
  const [revision,setRevision]=useState(0);
  useEffect(() => {let active=true; accountApi.receipt(order.id).then(value=>{if(active)setReceipt(value);},e=>{if(active)setError(e instanceof Error?e.message:'Receipt not available yet.');});return()=>{active=false;};},[order.id,revision]);
  return <ScrollView style={s.screen} contentContainerStyle={s.content}><Text style={s.title}>Your learning starts now.</Text><Text style={s.copy}>Payment confirmed for order #{order.number}.</Text>{receipt?<PaymentReceipt receipt={receipt} titles={order.items?.map(item=>item.title) ?? []}/>:error?<><Text accessibilityRole="alert" style={s.copy}>{error}</Text><PrimaryAction label="Refresh receipt" outline onPress={()=>{setError('');setRevision(v=>v+1);}}/></>:<ActivityIndicator color={colors.blue700}/>}<PrimaryAction label="Start learning" onPress={onStartLearning}/></ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.cream},content:{padding:24,gap:22,paddingBottom:50},title:{fontFamily:fonts.display,fontSize:32,color:colors.ink},copy:{fontFamily:fonts.family,fontSize:15,color:colors.muted,lineHeight:23}});
