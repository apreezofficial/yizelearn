import React, {useState} from 'react';
import {Linking, ScrollView, StyleSheet, Text, View} from 'react-native';
import {TitleBar, PrimaryAction} from '../../components/Layout';
import {Icon} from '../../components/Icon';
import {type OrderResult} from '../../api/endpoints';
import {colors, fonts} from '../../theme/tokens';

type Props = {courseCount: number; total: number; onBack: () => void; onPaid: (order: OrderResult) => void | Promise<void>; onSupport: () => void; initialOrder?: OrderResult; onOrderChange?: (order: OrderResult) => void};
export function PaymentCheckoutScreen({onBack, onSupport}: Props) {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  return <View style={s.screen}><TitleBar title="Continue on the website" onBack={onBack}/><ScrollView contentContainerStyle={s.body}>
    <View style={s.banner}><Icon name="lock" size={28} color={colors.blue700}/><Text style={s.heading}>Your next chapter, one step away.</Text><Text style={s.copy}>Complete your purchase on yizelearn.com using the same account. Your signed-in cart is available there.</Text></View>
    <View style={s.card}><Text style={s.label}>HOW IT WORKS</Text><Text style={s.copy}>1. Open the website and sign in.</Text><Text style={s.copy}>2. Review your cart and complete payment.</Text><Text style={s.copy}>3. Return to the app. Your courses update from your account.</Text></View>
    <PrimaryAction label={busy?'Opening website…':'Continue on yizelearn.com'} disabled={busy} onPress={async()=>{setBusy(true);setError('');try{await Linking.openURL('https://yizelearn.com/checkout');}catch{setError('Could not open your browser. Visit yizelearn.com to continue.');}finally{setBusy(false);}}}/>
    {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <PrimaryAction label="Contact support" outline onPress={onSupport}/>
    <Text style={s.copy}>No payment is collected on this screen.</Text>
  </ScrollView></View>;
}
const s = StyleSheet.create({screen:{flex:1,backgroundColor:colors.cream},body:{padding:24,gap:18,paddingBottom:40},banner:{gap:12,paddingVertical:16},heading:{fontFamily:fonts.bold,fontSize:25,color:colors.ink},copy:{fontFamily:fonts.family,fontSize:14,lineHeight:22,color:colors.muted},card:{backgroundColor:colors.white,padding:24,borderRadius:22,borderWidth:1,borderColor:colors.sandLine,gap:12},label:{fontFamily:fonts.bold,fontSize:11,letterSpacing:2,color:colors.blue700},amount:{fontFamily:fonts.display,fontSize:38,color:colors.ink},methods:{gap:12},method:{flexDirection:'row',gap:12,alignItems:'center',padding:18,borderRadius:14,borderWidth:1,borderColor:colors.sandLine,backgroundColor:colors.white},selected:{borderColor:colors.blue700,backgroundColor:colors.blue50},text:{flex:1,fontFamily:fonts.bold,color:colors.ink,fontSize:16},error:{color:colors.danger,fontFamily:fonts.family,lineHeight:22}});
