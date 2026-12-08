import type { MarketComment, MarketExperience, PredictionSide } from '@prediction/contracts';
import type { AppColors } from '@prediction/design-tokens';
import { relativeTime } from '@prediction/domain';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ChevronDown, Heart, MessageCircle, Send } from 'lucide-react-native';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { predictionApi } from '../lib/api';
import { useAppTheme, useThemedStyles } from '../theme';
import { Avatar, EmptyState } from './ui';

type CommunityTab = 'discussion' | 'holders' | 'activity';
type SortMode = 'top' | 'latest';

export function MarketCommunity({ marketId, experience, commentCount, mySide, myStake }: { marketId: string; experience?: MarketExperience; commentCount: number; mySide?: PredictionSide; myStake?: number }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<CommunityTab>('discussion');
  const [sort, setSort] = useState<SortMode>('top');
  const [draft, setDraft] = useState('');
  const [replyingTo, setReplyingTo] = useState<{ id: string; author: string } | null>(null);
  const [visibleCount, setVisibleCount] = useState(3);
  const [composerFocused, setComposerFocused] = useState(false);
  const composerRef = useRef<ComponentRef<typeof TextInput>>(null);
  const beginReply = (id: string, author: string) => {
    setReplyingTo({ id, author });
    setComposerFocused(true);
    requestAnimationFrame(() => composerRef.current?.focus());
  };

  const comments = experience?.comments ?? [];
  const sorted = useMemo(() => sort === 'top' ? [...comments].sort((a, b) => b.likes - a.likes) : [...comments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [comments, sort]);

  const publish = useMutation({
    mutationFn: () => predictionApi.createComment(marketId, draft.trim(), replyingTo?.id),
    onSuccess: async () => {
      setDraft(''); setReplyingTo(null); setComposerFocused(false); setVisibleCount((count) => Math.max(count, 4));
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['market-experience', marketId] }), queryClient.invalidateQueries({ queryKey: ['market', marketId] }), queryClient.invalidateQueries({ queryKey: ['markets'] })]);
    },
  });
  const like = useMutation({
    mutationFn: (commentId: string) => predictionApi.toggleCommentLike(marketId, commentId),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['market-experience', marketId] }); },
  });

  const openUser = (userId: string) => router.push(`/user/${userId}`);

  return <View style={styles.wrap}>
    <View style={styles.tabs}>
      <TabButton label={`讨论 ${commentCount.toLocaleString('zh-CN')}`} active={tab === 'discussion'} onPress={() => setTab('discussion')} />
      <TabButton label="持仓者" active={tab === 'holders'} onPress={() => setTab('holders')} />
      <TabButton label="动态" active={tab === 'activity'} onPress={() => setTab('activity')} />
    </View>

    {tab === 'discussion' ? <>
      <View style={styles.composer}>
        <Avatar label="N" />
        <View style={styles.composerBody}>
          {replyingTo ? <View style={styles.replying}><Text style={styles.replyingText}>回复 {replyingTo.author}</Text><Pressable onPress={() => setReplyingTo(null)}><Text style={styles.cancelReply}>取消</Text></Pressable></View> : null}
          <TextInput ref={composerRef} value={draft} onChangeText={setDraft} onFocus={() => setComposerFocused(true)} multiline placeholder="发表观点或分享依据…" placeholderTextColor={colors.textMuted} style={[styles.input, composerFocused && styles.inputFocused]} />
          {(composerFocused || Boolean(draft.trim()) || Boolean(replyingTo)) ? <View style={styles.composerFooter}>
            {mySide ? <PositionBadge side={mySide} stake={myStake} /> : <Text style={styles.noPosition}>你当前没有该市场仓位</Text>}
            <Pressable disabled={!draft.trim() || publish.isPending} onPress={() => publish.mutate()} style={({ pressed }) => [styles.send, (!draft.trim() || pressed || publish.isPending) && styles.sendDisabled]}><Send size={15} color={colors.text} strokeWidth={2.1} /><Text style={styles.sendText}>{publish.isPending ? '发布中' : '发布'}</Text></Pressable>
          </View> : null}
        </View>
      </View>

      <View style={styles.sortRow}><Text style={styles.sortLabel}>市场讨论</Text><Pressable hitSlop={{ top: 7, bottom: 7, left: 7, right: 7 }} onPress={() => setSort((value) => value === 'top' ? 'latest' : 'top')} style={styles.sortButton}><Text style={styles.sortValue}>{sort === 'top' ? '热门' : '最新'}</Text><ChevronDown size={14} color={colors.textMuted} /></Pressable></View>
      {sorted.length ? <View>{sorted.slice(0, visibleCount).map((comment, index) => <CommentRow key={comment.id} comment={comment} last={index === Math.min(visibleCount, sorted.length) - 1} />)}</View> : <EmptyState title="还没有讨论" body="分享你的判断依据，成为这个市场的第一条观点。" />}
      {visibleCount < sorted.length ? <Pressable onPress={() => setVisibleCount(sorted.length)} style={styles.moreButton}><Text style={styles.moreText}>展开更多讨论</Text></Pressable> : null}
    </> : null}

    {tab === 'holders' ? <View>
      <View style={styles.holderHeader}><Text style={styles.holderHeaderRank}>#</Text><Text style={[styles.holderHeaderText, { flex: 1 }]}>用户</Text><Text style={styles.holderHeaderText}>仓位</Text></View>
      {(experience?.holders ?? []).map((holder, index, list) => <Pressable onPress={() => openUser(holder.user.id)} key={holder.user.id} style={[styles.holderRow, index === list.length - 1 && styles.lastRow]}>
        <Text style={styles.rank}>{holder.rank}</Text><Avatar label={holder.user.displayName} size={34} /><View style={styles.holderIdentity}><Text style={styles.holderName}>{holder.user.handle}</Text><Text style={styles.holderMeta}>{holder.user.accuracy}% 准确率</Text></View><View style={styles.holderPosition}><Text style={[styles.holderSide, holder.side === 'YES' ? styles.yesText : styles.noText]}>{holder.side}</Text><Text style={styles.holderStake}>{holder.stake.toLocaleString('en-US')} P</Text></View>
      </Pressable>)}
    </View> : null}

    {tab === 'activity' ? <View>{(experience?.activity ?? []).map((item, index, list) => <Pressable onPress={() => openUser(item.user.id)} key={item.id} style={[styles.activityRow, index === list.length - 1 && styles.lastRow]}>
      <Avatar label={item.user.displayName} size={34} /><View style={{ flex: 1 }}><Text style={styles.activityText}><Text style={styles.activityName}>{item.user.handle}</Text> 预测 <Text style={item.side === 'YES' ? styles.yesText : styles.noText}>{item.side}</Text></Text><Text style={styles.activityTime}>{relativeTime(item.createdAt)}</Text></View><Text style={styles.activityStake}>{item.stake.toLocaleString('en-US')} P</Text>
    </Pressable>)}</View> : null}
  </View>;

  function TabButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
    return <Pressable hitSlop={{ top: 4, bottom: 4, left: 8, right: 8 }} onPress={onPress} style={styles.tabButton}><Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text><View style={[styles.tabLine, active && styles.tabLineActive]} /></Pressable>;
  }

  function PositionBadge({ side, stake }: { side: PredictionSide; stake?: number }) {
    return <Text style={[styles.positionBadgeText, side === 'YES' ? styles.yesText : styles.noText]}>{side}{stake ? ` · ${stake.toLocaleString('en-US')} P` : ''}</Text>;
  }

  function CommentRow({ comment, last }: { comment: MarketComment; last: boolean }) {
    return <View style={[styles.comment, last && styles.lastRow]}>
      <Pressable onPress={() => openUser(comment.author.id)}><Avatar label={comment.author.displayName} /></Pressable>
      <View style={styles.commentBody}>
        <Pressable onPress={() => openUser(comment.author.id)}><View style={styles.authorTop}><Text style={styles.author}>{comment.author.handle}</Text><Text style={styles.time}>{relativeTime(comment.createdAt)}</Text></View></Pressable>
        <View style={styles.authorMeta}>{comment.author.accuracy ? <Text style={styles.accuracy}>{comment.author.accuracy}% 准确率</Text> : null}{comment.side ? <PositionBadge side={comment.side} stake={comment.stake} /> : null}</View>
        <Text style={styles.body}>{comment.body}</Text>
        <View style={styles.actions}>
          <Pressable hitSlop={8} onPress={() => like.mutate(comment.id)} style={styles.action}><Heart size={15} color={comment.likedByViewer ? colors.no : colors.textMuted} fill={comment.likedByViewer ? colors.no : 'transparent'} /><Text style={[styles.actionText, comment.likedByViewer && { color: colors.no }]}>{comment.likes}</Text></Pressable>
          <Pressable hitSlop={8} onPress={() => beginReply(comment.id, comment.author.handle)} style={styles.action}><MessageCircle size={15} color={colors.textMuted} /><Text style={styles.actionText}>回复</Text></Pressable>
        </View>
        {comment.replies.map((reply) => <View key={reply.id} style={styles.reply}><Pressable onPress={() => openUser(reply.author.id)}><Avatar label={reply.author.displayName} size={28} /></Pressable><View style={{ flex: 1 }}><View style={styles.authorTop}><Text style={styles.replyAuthor}>{reply.author.handle}</Text><Text style={styles.time}>{relativeTime(reply.createdAt)}</Text></View><Text style={styles.replyBody}>{reply.body}</Text></View></View>)}
      </View>
    </View>;
  }
}

function createStyles(colors: AppColors) {
  return StyleSheet.create({
    wrap: { marginTop: 2 },
    tabs: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    tabButton: { marginRight: 24, paddingTop: 4 }, tabText: { color: colors.textMuted, fontSize: 14, fontWeight: '600', paddingBottom: 11 }, tabTextActive: { color: colors.text, fontWeight: '800' }, tabLine: { height: 2, backgroundColor: 'transparent' }, tabLineActive: { backgroundColor: colors.text },
    composer: { flexDirection: 'row', gap: 10, paddingVertical: 16 }, composerBody: { flex: 1 }, input: { minHeight: 42, color: colors.text, fontSize: 14, lineHeight: 21, paddingVertical: 8, textAlignVertical: 'top' }, inputFocused: { minHeight: 74 },
    composerFooter: { minHeight: 38, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, replying: { paddingTop: 4, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, replyingText: { color: colors.textSecondary, fontSize: 11 }, cancelReply: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' }, noPosition: { color: colors.textMuted, fontSize: 11 }, send: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 5 }, sendDisabled: { opacity: .38 }, sendText: { color: colors.text, fontSize: 12, fontWeight: '800' }, positionBadgeText: { fontSize: 11, fontWeight: '800' },
    sortRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 8 }, sortLabel: { color: colors.text, fontSize: 14, fontWeight: '800' }, sortButton: { minHeight: 30, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 3 }, sortValue: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
    comment: { flexDirection: 'row', gap: 10, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, commentBody: { flex: 1, minWidth: 0 }, authorTop: { flexDirection: 'row', alignItems: 'center', gap: 7 }, author: { color: colors.text, fontSize: 13, fontWeight: '800' }, time: { color: colors.textMuted, fontSize: 11 }, authorMeta: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 3 }, accuracy: { color: colors.textMuted, fontSize: 11 }, body: { color: colors.textSecondary, fontSize: 14, lineHeight: 21, marginTop: 9 }, actions: { flexDirection: 'row', gap: 18, marginTop: 10 }, action: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 28 }, actionText: { color: colors.textMuted, fontSize: 12, fontWeight: '600' }, reply: { marginTop: 12, paddingLeft: 10, borderLeftWidth: 1, borderLeftColor: colors.border, flexDirection: 'row', gap: 8 }, replyAuthor: { color: colors.text, fontSize: 12, fontWeight: '800' }, replyBody: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 4 }, moreButton: { minHeight: 42, alignItems: 'center', justifyContent: 'center' }, moreText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
    holderHeader: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, holderHeaderRank: { width: 18, color: colors.textMuted, fontSize: 11, fontWeight: '700', textAlign: 'center' }, holderHeaderText: { color: colors.textMuted, fontSize: 11, fontWeight: '700' }, holderRow: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, rank: { width: 18, color: colors.textMuted, fontSize: 11, fontWeight: '800', textAlign: 'center' }, holderIdentity: { flex: 1 }, holderName: { color: colors.text, fontSize: 13, fontWeight: '800' }, holderMeta: { color: colors.textMuted, fontSize: 11, marginTop: 3 }, holderPosition: { alignItems: 'flex-end' }, holderSide: { fontSize: 11, fontWeight: '900' }, holderStake: { color: colors.textSecondary, fontSize: 11, fontWeight: '700', marginTop: 3 },
    yesText: { color: colors.blueStrong }, noText: { color: colors.no }, activityRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, activityText: { color: colors.textSecondary, fontSize: 13 }, activityName: { color: colors.text, fontWeight: '800' }, activityTime: { color: colors.textMuted, fontSize: 11, marginTop: 4 }, activityStake: { color: colors.text, fontSize: 12, fontWeight: '800' }, lastRow: { borderBottomWidth: 0 },
  });
}
