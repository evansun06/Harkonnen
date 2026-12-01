from pydantic import BaseModel, Field, confloat
from datetime import datetime
from typing import List, Optional


# ----------------------
# 1. Raw scraped post
# ----------------------
class RawPost(BaseModel):
    post_id: str
    timestamp: datetime
    username: str
    content: str
    # Author-influence metrics (None = unknown; see app/nlp/influence.py)
    author_followers: Optional[int] = None
    likes: Optional[int] = None
    reposts: Optional[int] = None
    replies: Optional[int] = None


# ----------------------
# 2. Sentiment
# ----------------------
class Sentiment(BaseModel):
    positive: float
    negative: float
    neutral: float


class PostSentiment(RawPost):         
    sentiment: Sentiment


# ----------------------
# 3. Entity extraction
# ----------------------
class PostEntity(PostSentiment):        
    tickers: List[str]


# ----------------------
# 4. Financial analysis
# ----------------------
class PriceChanges(BaseModel):
    ticker: str
    one_day: float
    seven_day: float
    one_day_percent: float
    seven_day_percent: float    


class PostProcessed(PostEntity):
    price_changes: List[PriceChanges]
    influence_weight: float = 1.0


class CompanySentiment(BaseModel):
    """Sentiment toward one ticker, with posts weighted by author influence."""
    ticker: str
    weighted_sentiment: float      # influence-weighted mean of (positive - negative), in [-1, 1]
    unweighted_sentiment: float    # plain mean, for comparison
    post_count: int
    author_count: int
    total_influence: float         # sum of post weights behind this score


class FrontEndReady(BaseModel):
    one_day_influence_score: float = 0.0
    seven_day_influence_score: float = 0.0
    posts: List[PostProcessed]
    company_sentiment: List[CompanySentiment] = []