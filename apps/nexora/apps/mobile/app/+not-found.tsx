import type { AppColors } from '@prediction/design-tokens';
import { spacing } from '@prediction/design-tokens';
import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../theme';
export default function NotFoundScreen(){const styles=useThemedStyles(createStyles);return <View style={styles.container}><Text style={styles.title}>页面不存在</Text><Text style={styles.body}>这个页面可能已经被移动或删除。</Text><Link href="/" style={styles.link}>返回首页</Link></View>}
function createStyles(colors:AppColors){return StyleSheet.create({container:{flex:1,backgroundColor:colors.background,alignItems:'center',justifyContent:'center',padding:spacing.xl},title:{color:colors.text,fontSize:20,fontWeight:'800'},body:{color:colors.textMuted,fontSize:13,marginTop:7},link:{color:colors.text,fontSize:13,fontWeight:'700',marginTop:18,textDecorationLine:'underline'}})}
