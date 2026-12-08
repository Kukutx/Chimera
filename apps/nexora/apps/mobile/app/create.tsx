import type { Market, MarketCategory, MarketDraftSuggestion } from '@prediction/contracts';
import type { AppColors } from '@prediction/design-tokens';
import { spacing } from '@prediction/design-tokens';
import { categoryLabels } from '@prediction/domain';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { CheckCircle2, ChevronLeft, Sparkles, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { MarketCard } from '../components/market-card';
import { Badge, Button, IconButton, Screen, SectionTitle, TopBar } from '../components/ui';
import { predictionApi } from '../lib/api';
import { hapticSuccess } from '../lib/haptics';
import { useAppTheme, useThemedStyles } from '../theme';

type Step = 'idea' | 'draft' | 'preview';

export default function CreateScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [step, setStep] = useState<Step>('idea');
  const [raw, setRaw] = useState('');
  const [draft, setDraft] = useState<MarketDraftSuggestion | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MarketCategory>('WORLD');
  const [closesAt, setClosesAt] = useState('2026-12-31');
  const [source, setSource] = useState('');
  const [rule, setRule] = useState('');
  const closeDateValue = /^\d{4}-\d{2}-\d{2}$/.test(closesAt) ? new Date(`${closesAt}T22:59:00.000Z`) : null;
  const dateValid = Boolean(closeDateValue && !Number.isNaN(closeDateValue.getTime()));
  const closeIso = dateValid && closeDateValue ? closeDateValue.toISOString() : '2026-12-31T22:59:00.000Z';

  const suggest = useMutation({
    mutationFn: () => predictionApi.suggestMarketDraft(raw.trim()),
    onSuccess: (value) => {
      setDraft(value); setTitle(value.normalizedTitle); setCategory(value.category); setClosesAt(value.closesAt.slice(0, 10)); setSource(value.sources[0]?.label ?? ''); setRule(value.resolutionRule); setStep('draft');
    },
  });
  const create = useMutation({
    mutationFn: () => predictionApi.createMarket({ title: title.trim(), category, closesAt: closeIso, resolutionRule: rule.trim(), sources: [{ label: source.trim() }] }),
    onSuccess: async (market) => { void hapticSuccess(); await queryClient.invalidateQueries({ queryKey: ['markets'] }); router.replace(`/market/${market.id}`); },
  });
  const canPublish = title.trim().length > 10 && rule.trim().length > 10 && source.trim().length > 2 && dateValid;
  const previewMarket = useMemo<Market>(() => ({
    id: 'preview', slug: 'preview', title: title || '你的市场标题会显示在这里', category, probabilityYes: 50, status: 'OPEN', closesAt: closeIso, participantCount: 0, commentCount: 0, weeklyDelta: 0, resolutionRule: rule, sources: [{ label: source }], createdBy: { id: 'me', handle: '@nova', displayName: 'Nova' }, createdAt: new Date().toISOString(),
  }), [category, closeIso, rule, source, title]);

  const back = () => { if (step === 'preview') setStep('draft'); else if (step === 'draft') setStep('idea'); else router.back(); };

  return <Screen><TopBar title={step === 'idea' ? '创建预测' : step === 'draft' ? '完善市场' : '发布预览'} left={<IconButton label="返回" icon={step === 'idea' ? <X size={20} color={colors.text} /> : <ChevronLeft size={20} color={colors.text} />} onPress={back} />} />
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {step === 'idea' ? <View style={styles.ideaWrap}>
          <View><Text style={styles.kicker}>AI MARKET BUILDER</Text><Text style={styles.heroTitle}>你想让大家预测什么？</Text><Text style={styles.heroBody}>先自然地描述一个未来事件。NEXORA 会把它整理成可以客观结算的 YES / NO 市场。</Text></View>
          <TextInput autoFocus value={raw} onChangeText={setRaw} multiline placeholder="例如：GTA VI 会在 2026 年再次宣布延期吗？" placeholderTextColor={colors.textMuted} style={[styles.input, styles.ideaInput]} />
          {suggest.error ? <Text style={styles.error}>{suggest.error.message}</Text> : null}
          <Button label={suggest.isPending ? '正在整理…' : '智能整理'} icon={<Sparkles size={16} color={colors.background} />} disabled={raw.trim().length < 4} loading={suggest.isPending} onPress={() => suggest.mutate()} />
          <Text style={styles.privacyHint}>你仍然可以在下一步编辑 AI 生成的任何内容。</Text>
        </View> : null}

        {step === 'draft' ? <>
          {draft ? <View style={styles.validation}><View style={styles.validationHead}><Sparkles size={16} color={colors.text} /><Text style={styles.validationTitle}>市场结构已整理</Text></View><View style={styles.checks}>{draft.checks.map((check) => <View key={check.label} style={styles.checkRow}><CheckCircle2 size={14} color={colors.success} /><Text style={styles.checkText}>{check.label}</Text></View>)}</View></View> : null}
          <View><SectionTitle>市场信息</SectionTitle><Text style={styles.helper}>确认标题、截止时间和结算规则。发布后这些信息应该保持稳定。</Text>
            <Field label="规范问题"><TextInput value={title} onChangeText={setTitle} multiline placeholder="问题会显示在市场首页" placeholderTextColor={colors.textMuted} style={[styles.input, styles.titleInput]} /></Field>
            <Text style={styles.label}>分类</Text><View style={styles.categories}>{(Object.keys(categoryLabels) as MarketCategory[]).map((key) => <Pressable key={key} onPress={() => setCategory(key)} style={({ pressed }) => [styles.category, category === key && styles.categoryActive, pressed && styles.pressed]}><Text style={[styles.categoryText, category === key && styles.categoryTextActive]}>{categoryLabels[key]}</Text></Pressable>)}</View>
            <Field label="截止日期"><TextInput value={closesAt} onChangeText={setClosesAt} placeholder="YYYY-MM-DD" placeholderTextColor={colors.textMuted} style={styles.input} />{!dateValid ? <Text style={styles.fieldError}>请输入有效日期，例如 2026-12-31。</Text> : null}</Field>
            <Field label="主要结算来源"><TextInput value={source} onChangeText={setSource} placeholder="例如：Rockstar Games 官方公告" placeholderTextColor={colors.textMuted} style={styles.input} /></Field>
            <Field label="结算规则"><TextInput value={rule} onChangeText={setRule} multiline placeholder="明确什么情况下结算为 YES，什么情况下结算为 NO。" placeholderTextColor={colors.textMuted} style={[styles.input, styles.ruleInput]} /></Field>
          </View>
          <View style={styles.notice}><Text style={styles.noticeTitle}>发布前检查</Text><Text style={styles.noticeText}>已有用户参与后，不应随意修改问题、截止时间或结算规则。</Text></View>
          <Button label="预览市场" disabled={!canPublish} onPress={() => setStep('preview')} />
        </> : null}

        {step === 'preview' ? <>
          <View><Text style={styles.kicker}>PREVIEW</Text><Text style={styles.previewTitle}>这是用户在首页看到的样子</Text><Text style={styles.helper}>初始概率为 50%。发布后你会进入完整市场详情页。</Text></View>
          <View style={styles.previewCard}><MarketCard market={previewMarket} onOpen={() => undefined} onTrade={() => undefined} /></View>
          <View style={styles.previewRules}><View style={styles.previewRuleHead}><Badge label={categoryLabels[category]} /><Text style={styles.previewDate}>{closesAt} 截止</Text></View><Text style={styles.previewQuestion}>{title}</Text><Text style={styles.previewLabel}>结算规则</Text><Text style={styles.previewText}>{rule}</Text><Text style={styles.previewLabel}>主要来源</Text><Text style={styles.previewText}>{source}</Text></View>
          {create.error ? <Text style={styles.error}>{create.error.message}</Text> : null}
          <View style={styles.previewActions}><Button label="返回编辑" variant="secondary" onPress={() => setStep('draft')} /><Button label="发布预测" loading={create.isPending} disabled={!canPublish} onPress={() => create.mutate()} /></View>
        </> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  </Screen>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { const styles = useThemedStyles(createStyles); return <View style={styles.field}><Text style={styles.label}>{label}</Text>{children}</View>; }

function createStyles(colors: AppColors) { return StyleSheet.create({
  content: { padding: spacing.lg, gap: 24, paddingBottom: 42 }, ideaWrap: { gap: 14, paddingTop: 12 }, kicker: { color: colors.textMuted, fontSize: 10, fontWeight: '900', letterSpacing: 1.2 }, heroTitle: { color: colors.text, fontSize: 27, lineHeight: 34, fontWeight: '900', marginTop: 9 }, heroBody: { color: colors.textSecondary, fontSize: 13, lineHeight: 20, marginTop: 8, maxWidth: 420 }, input: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 8, backgroundColor: colors.surface, color: colors.text, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14, lineHeight: 20 }, ideaInput: { minHeight: 150, textAlignVertical: 'top', fontSize: 17, lineHeight: 25 }, privacyHint: { color: colors.textMuted, fontSize: 10, textAlign: 'center' }, validation: { padding: 14, borderRadius: 10, backgroundColor: colors.successBg }, validationHead: { flexDirection: 'row', alignItems: 'center', gap: 7 }, validationTitle: { color: colors.text, fontSize: 13, fontWeight: '800' }, checks: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }, checkRow: { flexDirection: 'row', alignItems: 'center', gap: 5 }, checkText: { color: colors.textSecondary, fontSize: 11 }, helper: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginTop: 5, marginBottom: 12 }, titleInput: { minHeight: 78, textAlignVertical: 'top' }, ruleInput: { minHeight: 108, textAlignVertical: 'top' }, field: { marginTop: 16 }, label: { color: colors.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 7 }, fieldError: { color: colors.no, fontSize: 10, marginTop: 6 }, categories: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }, category: { minWidth: '33.33%', paddingHorizontal: 5, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border, alignItems: 'center' }, categoryActive: { borderBottomColor: colors.text, borderBottomWidth: 2 }, categoryText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' }, categoryTextActive: { color: colors.text, fontWeight: '800' }, notice: { paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: colors.borderStrong }, noticeTitle: { color: colors.text, fontSize: 13, fontWeight: '800' }, noticeText: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginTop: 4 }, error: { color: colors.no, fontSize: 12 }, pressed: { opacity: .72 }, previewTitle: { color: colors.text, fontSize: 21, fontWeight: '900', marginTop: 8 }, previewCard: { paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface }, previewRules: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface, padding: 14 }, previewRuleHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, previewDate: { color: colors.textMuted, fontSize: 11 }, previewQuestion: { color: colors.text, fontSize: 17, lineHeight: 24, fontWeight: '800', marginTop: 14 }, previewLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '800', marginTop: 16 }, previewText: { color: colors.textSecondary, fontSize: 12, lineHeight: 19, marginTop: 5 }, previewActions: { gap: 9 },
}); }
