export type PredictionSide = 'YES' | 'NO';

export type MarketCategory =
  | 'AI_TECH'
  | 'GAMING'
  | 'SPORTS'
  | 'BUSINESS'
  | 'WORLD'
  | 'ENTERTAINMENT';

export type MarketStatus = 'OPEN' | 'RESOLVING' | 'RESOLVED' | 'CANCELLED';

export interface MarketSource {
  label: string;
  url?: string;
}

export interface Market {
  id: string;
  slug: string;
  title: string;
  category: MarketCategory;
  probabilityYes: number;
  status: MarketStatus;
  closesAt: string;
  participantCount: number;
  commentCount: number;
  weeklyDelta: number;
  resolutionRule: string;
  sources: MarketSource[];
  createdBy: UserSummary;
  createdAt: string;
  resolvedOutcome?: PredictionSide;
  resolvedAt?: string;
}

export interface Position {
  id: string;
  marketId: string;
  marketTitle: string;
  side: PredictionSide;
  stake: number;
  entryProbability: number;
  currentProbability: number;
  pnl: number;
  createdAt: string;
}

export interface UserSummary {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl?: string;
  accuracy?: number;
  specialty?: string;
}

export interface UserProfile extends UserSummary {
  location?: string;
  bio?: string;
  points: number;
  accuracy: number;
  predictionCount: number;
  globalRank: number;
  streak: number;
  followerCount?: number;
  followingCount?: number;
  specialties: Array<{ label: string; accuracy: number }>;
}

export interface PublicUserProfile extends UserProfile {
  recentPositions: Position[];
  createdMarkets: Market[];
  followedByViewer: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  handle: string;
  displayName: string;
  accuracy: number;
  specialty: string;
}

export interface ExploreSnapshot {
  markets: Market[];
  users: UserSummary[];
  leaderboard: LeaderboardEntry[];
  categories: Array<{ key: MarketCategory; label: string }>;
}

export interface MarketHistoryPoint {
  at: string;
  probabilityYes: number;
}

export interface MarketReply {
  id: string;
  author: UserSummary;
  createdAt: string;
  body: string;
}

export interface MarketComment {
  id: string;
  author: UserSummary;
  side?: PredictionSide;
  stake?: number;
  createdAt: string;
  body: string;
  likes: number;
  likedByViewer?: boolean;
  replies: MarketReply[];
}

export interface MarketHolder {
  rank: number;
  user: UserSummary;
  side: PredictionSide;
  stake: number;
}

export interface MarketActivity {
  id: string;
  user: UserSummary;
  side: PredictionSide;
  stake: number;
  createdAt: string;
}

export interface MarketExperience {
  history: MarketHistoryPoint[];
  comments: MarketComment[];
  holders: MarketHolder[];
  activity: MarketActivity[];
  watchedByViewer: boolean;
}

export interface AppNotification {
  id: string;
  kind: 'MARKET_MOVE' | 'RESOLUTION' | 'SOCIAL' | 'CREATOR';
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  marketId?: string;
  userId?: string;
}

export interface CreateMarketInput {
  title: string;
  category: MarketCategory;
  closesAt: string;
  resolutionRule: string;
  sources: MarketSource[];
}

export interface CreatePredictionInput {
  marketId: string;
  side: PredictionSide;
  stake: number;
}

export interface PredictionReceipt {
  id: string;
  marketId: string;
  side: PredictionSide;
  stake: number;
  estimatedPayout: number;
  remainingPoints: number;
  probabilityBefore: number;
  probabilityAfter: number;
}

export interface MarketDraftSuggestion {
  normalizedTitle: string;
  category: MarketCategory;
  closesAt: string;
  resolutionRule: string;
  sources: MarketSource[];
  checks: Array<{ label: string; passed: boolean }>;
}
