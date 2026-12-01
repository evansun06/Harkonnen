import json
import datetime
from datetime import date
from dateutil.relativedelta import relativedelta
from app.models.models import *
from app.api.endpoints import TimeFrame

KEY_CONTENT = "content" # content:str
KEY_AUTHOR = "author"   # author:str
KEY_DATE = "date"       # date:str (UTC standard)
KEY_LIKES = "likes"     # likes:int (optional, used for influence weighting)
KEY_REPOSTS = "reposts" # reposts:int (optional)
KEY_REPLIES = "replies" # replies:int (optional)

# loads the corresponding json file based on inputted user_handle
# if no corresponding json, return empty dictionary
def load_json(user_handle:str) -> dict[str, any]:
    try:
        with open(f"app/data/twitter_scraper/{user_handle}.json", "r") as f:
            return json.load(f)
    except FileNotFoundError:
        return {}

# returns a users posts in the last 'days' days
def get_tweets(user_handle:str, days:int) -> list[RawPost]:
    posts = load_json(user_handle.lower())
    out = []
    today = date.today()
    for post_id in posts.keys():
        post = posts[post_id]
        content = post[KEY_CONTENT]
        if content is None or post[KEY_DATE] is None: # media-only tweets have no text or date
            continue

        timestamp = datetime.fromisoformat(post[KEY_DATE].replace("Z", "+00:00"))
        oldest = today - relativedelta(days=days)
        if timestamp.date() < oldest: # stop adding to the array if past date limit (dict should be ordered based on date)
            break

        out.append(RawPost(
            post_id=post_id,
            timestamp=timestamp,
            username=post[KEY_AUTHOR],
            content=content,
            likes=post.get(KEY_LIKES),
            reposts=post.get(KEY_REPOSTS),
            replies=post.get(KEY_REPLIES),
        ))
    return out