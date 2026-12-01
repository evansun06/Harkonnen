"""
    Sub router dedicated to Harkonnen's frontend dashboard
"""

from fastapi import APIRouter, Query
from pydantic import BaseModel
from app.models.models import *
from app.api.endpoints import TimeFrame, HarkonnenException

from app.nlp.nlp import truth_social_pipeline, x_pipeline
from app.nlp.influence import aggregate_company_sentiment

sub_router = APIRouter(tags = ["Master"])


class MultiAuthorReport(BaseModel):
    """Company sentiment across several authors, weighted by each author's influence."""
    company_sentiment: list[CompanySentiment]
    posts: list[PostProcessed]


@sub_router.get("/process/multi", response_model=MultiAuthorReport)
def process_batch_multi(
    x: list[str] = Query([], description="X handles to include"),
    ts: list[str] = Query([], description="Truth Social handles to include"),
    limit: int = Query(20, ge=1, le=200),
):
    """Combine several influencers' posts so bigger accounts count more toward each company's score"""
    if not x and not ts:
        raise HarkonnenException(400, "NO_AUTHORS", "Provide at least one ?x= or ?ts= handle", {})

    posts: list[PostProcessed] = []
    for handle in x:
        posts.extend(x_pipeline(handle, limit).posts)
    for handle in ts:
        posts.extend(truth_social_pipeline(handle, limit).posts)

    return MultiAuthorReport(
        company_sentiment=aggregate_company_sentiment(posts),
        posts=posts,
    )

@sub_router.get("/process/ts/{influencer}", response_model= FrontEndReady)
def process_batch_ts(influencer:str, limit: int = Query(20, ge=1, le=500)):
    """process a batch of influencer, with a given limit and timeframe for TS"""
    return truth_social_pipeline(influencer, limit)



@sub_router.get("/process/x/{influencer}", response_model= FrontEndReady)
def process_batch_x(influencer:str, limit: int = Query(20, ge=1, le=200)):
    """process a batch of influencer, with a given limit and timeframe for X"""
    # TODO: X PIPELINE IMPLEMENTATION
    return x_pipeline(influencer, limit)
    