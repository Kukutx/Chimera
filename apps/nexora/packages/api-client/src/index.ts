import type {
  AppNotification,
  CreateMarketInput,
  CreatePredictionInput,
  ExploreSnapshot,
  Market,
  MarketComment,
  MarketDraftSuggestion,
  MarketExperience,
  Position,
  PredictionReceipt,
  PublicUserProfile,
  UserProfile,
} from '@prediction/contracts';

export interface PredictionApi {
  listMarkets(): Promise<Market[]>;
  getMarket(idOrSlug: string): Promise<Market | null>;
  search(query: string): Promise<ExploreSnapshot>;
  getCurrentProfile(): Promise<UserProfile>;
  getPublicProfile(userId: string): Promise<PublicUserProfile | null>;
  listPositions(): Promise<Position[]>;
  createPrediction(input: CreatePredictionInput): Promise<PredictionReceipt>;
  createMarket(input: CreateMarketInput): Promise<Market>;
  suggestMarketDraft(rawQuestion: string): Promise<MarketDraftSuggestion>;
  getMarketExperience(marketId: string): Promise<MarketExperience>;
  setMarketWatched(marketId: string, watched: boolean): Promise<{ marketId: string; watched: boolean }>;
  listWatchedMarketIds(): Promise<string[]>;
  createComment(marketId: string, body: string, replyToCommentId?: string): Promise<MarketComment>;
  toggleCommentLike(marketId: string, commentId: string): Promise<MarketComment>;
  setUserFollowed(userId: string, followed: boolean): Promise<{ userId: string; followed: boolean }>;
  listNotifications(): Promise<AppNotification[]>;
  markNotificationRead(id: string): Promise<void>;
}

export interface HttpPredictionApiOptions {
  baseUrl: string;
  getAccessToken?: () => string | null | Promise<string | null>;
  fetchImpl?: typeof fetch;
}

export function createHttpPredictionApi(options: HttpPredictionApiOptions): PredictionApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/$/, '');

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const token = await options.getAccessToken?.();
    const headers = new Headers(init?.headers);
    headers.set('accept', 'application/json');
    if (init?.body) headers.set('content-type', 'application/json');
    if (token) headers.set('authorization', `Bearer ${token}`);

    const response = await fetchImpl(`${baseUrl}${path}`, { ...init, headers });
    if (!response.ok) {
      throw new Error(`Prediction API ${response.status}: ${await response.text()}`);
    }
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  }

  return {
    listMarkets: () => request<Market[]>('/v1/markets'),
    getMarket: (idOrSlug) => request<Market | null>(`/v1/markets/${encodeURIComponent(idOrSlug)}`),
    search: (query) => request<ExploreSnapshot>(`/v1/explore?q=${encodeURIComponent(query)}`),
    getCurrentProfile: () => request<UserProfile>('/v1/me'),
    getPublicProfile: (userId) => request<PublicUserProfile | null>(`/v1/users/${encodeURIComponent(userId)}`),
    listPositions: () => request<Position[]>('/v1/me/positions'),
    createPrediction: (input) => request<PredictionReceipt>('/v1/predictions', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
    createMarket: (input) => request<Market>('/v1/markets', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
    suggestMarketDraft: (rawQuestion) => request<MarketDraftSuggestion>('/v1/markets/draft', {
      method: 'POST',
      body: JSON.stringify({ rawQuestion }),
    }),
    getMarketExperience: (marketId) => request<MarketExperience>(`/v1/markets/${encodeURIComponent(marketId)}/experience`),
    setMarketWatched: (marketId, watched) => request(`/v1/markets/${encodeURIComponent(marketId)}/watch`, {
      method: watched ? 'PUT' : 'DELETE',
    }),
    listWatchedMarketIds: () => request<string[]>('/v1/me/watchlist'),
    createComment: (marketId, body, replyToCommentId) => request<MarketComment>(`/v1/markets/${encodeURIComponent(marketId)}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body, replyToCommentId }),
    }),
    toggleCommentLike: (marketId, commentId) => request<MarketComment>(`/v1/markets/${encodeURIComponent(marketId)}/comments/${encodeURIComponent(commentId)}/like`, { method: 'POST' }),
    setUserFollowed: (userId, followed) => request(`/v1/users/${encodeURIComponent(userId)}/follow`, { method: followed ? 'PUT' : 'DELETE' }),
    listNotifications: () => request<AppNotification[]>('/v1/me/notifications'),
    markNotificationRead: (id) => request<void>(`/v1/me/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }),
  };
}
