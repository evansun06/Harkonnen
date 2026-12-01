"""
    Author-influence weighting for company sentiment.

    Posts from more influential accounts (more followers, more likes/reposts/replies)
    count more toward a company's sentiment score than posts from small accounts.

    weight = reach_factor * engagement_factor
        reach_factor      = 1 + log10(1 + followers)
        engagement_factor = 1 + ENGAGEMENT_SCALE * log10(1 + likes + REPOST_WEIGHT*reposts + replies)

    Both factors are log-scaled so a 100M-follower account outweighs a 100-follower
    account (~9x vs ~3x) without completely drowning it out, and so rough follower
    estimates (off by 2x) barely move the result. A post with no metrics at all
    gets weight 1.0, i.e. the old unweighted behaviour.
"""

from __future__ import annotations

import json
import math
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
from typing import Iterable, Optional

from app.models.models import CompanySentiment, PostSentiment, PostProcessed

AUTHOR_METRICS_FILE = Path(__file__).resolve().parent.parent / "data" / "author_metrics.json"

ENGAGEMENT_SCALE = 0.5   # how much engagement matters relative to reach
REPOST_WEIGHT = 2.0      # a repost spreads a post further than a like


@lru_cache(maxsize=1)
def _load_registry() -> dict[str, dict]:
    """Load follower counts keyed by lowercase username. Missing file -> empty registry."""
    try:
        with open(AUTHOR_METRICS_FILE, "r", encoding="utf-8") as f:
            raw = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return {}
    accounts = raw.get("accounts", {})
    return {name.lower(): data for name, data in accounts.items()}


def get_author_followers(post: PostSentiment) -> Optional[int]:
    """Follower count scraped with the post wins; otherwise fall back to the registry."""
    if post.author_followers is not None:
        return post.author_followers
    entry = _load_registry().get(post.username.lower())
    if entry is None:
        return None
    return entry.get("followers")


def influence_weight(post: PostSentiment) -> float:
    """Return the influence weight (>= 1.0) of a single post."""
    followers = get_author_followers(post)
    reach_factor = 1.0 + math.log10(1 + max(followers, 0)) if followers is not None else 1.0

    engagement = (
        (post.likes or 0)
        + REPOST_WEIGHT * (post.reposts or 0)
        + (post.replies or 0)
    )
    engagement_factor = 1.0 + ENGAGEMENT_SCALE * math.log10(1 + max(engagement, 0))

    return reach_factor * engagement_factor


def polarity(post: PostSentiment) -> float:
    """Signed sentiment in [-1, 1]: positive minus negative probability."""
    return post.sentiment.positive - post.sentiment.negative


def aggregate_company_sentiment(posts: Iterable[PostProcessed]) -> list[CompanySentiment]:
    """
    Per-ticker sentiment where each post's polarity is weighted by its author influence.
    The unweighted mean is returned alongside for comparison.
    """
    weighted_sum: dict[str, float] = defaultdict(float)
    weight_total: dict[str, float] = defaultdict(float)
    plain_sum: dict[str, float] = defaultdict(float)
    count: dict[str, int] = defaultdict(int)
    authors: dict[str, set[str]] = defaultdict(set)

    for post in posts:
        w = post.influence_weight
        p = polarity(post)
        for ticker in set(post.tickers):
            weighted_sum[ticker] += w * p
            weight_total[ticker] += w
            plain_sum[ticker] += p
            count[ticker] += 1
            authors[ticker].add(post.username.lower())

    results = [
        CompanySentiment(
            ticker=ticker,
            weighted_sentiment=weighted_sum[ticker] / weight_total[ticker],
            unweighted_sentiment=plain_sum[ticker] / count[ticker],
            post_count=count[ticker],
            author_count=len(authors[ticker]),
            total_influence=weight_total[ticker],
        )
        for ticker in weight_total
    ]
    results.sort(key=lambda c: c.total_influence, reverse=True)
    return results
