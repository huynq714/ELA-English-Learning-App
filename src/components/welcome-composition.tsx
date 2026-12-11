import { StyleSheet, View } from 'react-native';

import { AppText, Asset } from './ui';
import { figmaAssets } from '@/theme/figma-assets';
import { colors, radii } from '@/theme/tokens';

/** Existing learner illustration inside the ELA folio language; no new mascot. */
export function WelcomeComposition({ size }: { size: number }) {
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{ width: size, height: size * 1.03 }}>
    <View style={styles.backPage} />
    <View style={styles.mintArc} />
    <View style={styles.page}><Asset source={figmaAssets.welcome.learningIllustration} width={size * 0.88} height={size * 0.92} /></View>
    <View style={styles.phonetic}><AppText allowFontScaling={false} color={colors.primaryStrong} size={size * 0.11} style={styles.ipa}>/æ/</AppText></View>
    <View style={styles.speech}><View style={styles.speechLine} /><View style={[styles.speechLine, styles.shortLine]} /></View>
  </View>;
}
const styles = StyleSheet.create({
  backPage: { position:'absolute',left:'12%',top:'5%',width:'76%',height:'88%',borderRadius:radii['2xl'],backgroundColor:colors.primarySurface,transform:[{rotate:'8deg'}] },
  mintArc: { position:'absolute',left:'2%',top:'10%',width:'90%',height:'86%',borderRadius:radii.full,backgroundColor:colors.accentSurface },
  page: { position:'absolute',left:'6%',top:'6%',width:'88%',height:'90%',borderRadius:radii['2xl'],backgroundColor:colors.surface,alignItems:'center',justifyContent:'center',transform:[{rotate:'-3deg'}] },
  phonetic: { position:'absolute',left:0,bottom:'5%',width:'30%',height:'24%',alignItems:'center',justifyContent:'center',borderRadius:radii.md,backgroundColor:colors.accentSurface,transform:[{rotate:'-8deg'}] },
  ipa: { fontFamily:undefined },
  speech: { position:'absolute',right:0,top:0,width:'28%',height:'22%',borderRadius:radii.md,backgroundColor:colors.primary,padding:'6%',justifyContent:'center',gap:5,transform:[{rotate:'8deg'}] },
  speechLine: { height:2,width:'100%',backgroundColor:colors.onPrimary,borderRadius:2 },
  shortLine: { width:'65%' },
});
