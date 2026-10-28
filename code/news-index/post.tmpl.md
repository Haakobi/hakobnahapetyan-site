---
title: A fixed label list is what makes an LLM news tagger checkable
description: Build a daily news index per asset from public RSS feeds, with a cheap LLM tagger, SQLite and a 50-headline check of the labels.
date: 2026-10-28
tags: [News, Investing, LLM, SQLite]
readingTime: 10 min
---

Each morning I want a short count: which assets were in the news yesterday, how many separate stories and whether the wording leaned negative or positive. It is a reading tool, and this post makes no claim that it says anything about prices.

The build: six RSS feeds, a dedupe step, one LLM call per 25 headlines with structured output, SQLite and a daily query. Then a script to check the tagger against your own labels.

## Feeds and the fixed label list

I tested twelve public feeds on 2026-10-28 and kept six that returned items. One fetch of all six gave 150 headlines in about one second.

```python
@@include news_index.py 1-31@@
```

The model picks `event_type` from these 16 values and `tone` from three, never free text. You cannot count free text: "regulatory action" one day and "SEC enforcement" the next split one kind of event into two rows. And you cannot check it, because agreement with a person only means something when both pick from the same list. With a JSON schema `enum` the API enforces the list. `opinion` and `other` give the model an honest place for headlines that fit nothing else.

## Fetch

```python
@@include news_index.py 36-63@@
```

A feed that fails three times returns an empty list, so one dead feed does not stop the run.

## Dedupe across feeds

The same story from different outlets uses different words:

```text
[cointelegraph] Ripple wins final US approval for national trust bank
[decrypt]       Ripple Wins Final OCC Approval for Trust Bank Behind $2.6B RLUSD Stablecoin
```

Jaccard similarity on title words merged nothing at 0.6 on the real feeds: a short and a long title share few words relative to their union. Shared words divided by the shorter title works, with at least four shared words inside 48 hours.

```python
@@include news_index.py 68-101@@
```

On the 2026-10-28 run this turned 150 headlines into 142 stories. Six stories appeared in more than one feed. I read each group and all six were real matches. It also missed one: two Datavault AI headlines stayed apart because they share too few exact words. A missed merge costs one extra row. A wrong merge hides a story. So the threshold stays strict.

## The schema

Tags are stored per story, so copies share one tag and the model sees each story once. The `CHECK` constraints refuse a bad value even if one got past the code.

```python
@@include news_index.py 106-145@@
```

## The tagger

Headlines go out in batches of 25. The code still checks each item: id in range, labels on the list, confidence clamped to 0 to 1. A failed batch stays untagged and the next run retries it.

```python
@@include news_index.py 150-227@@
```

Tone means the wording of the headline toward the asset. "Ripple wins final US approval for national trust bank" is positive wording for XRP. The label describes the text. It is not a view on XRP.

## The daily index and Telegram

```python
@@include news_index.py 232-284@@
```

Per day and asset you get separate stories, items (copies included) and net tone, which is positive minus negative. Tags under 0.6 confidence and `NONE` are left out. `--telegram` posts the top lines with the same `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` as my market digest bot.

## Checking the tagger

1. `python check_tagger.py export` writes 50 tagged headlines to `labels.csv` with empty label columns.
2. Fill in asset, event type and tone yourself, without looking at the model tags.
3. `python check_tagger.py` prints agreement per field, a tone confusion table and each event type disagreement.

```python
@@include check_tagger.py 1-47@@
```

The confusion table shows where the misses went. If the model often says neutral where you said negative, it shows up in one cell. Add an example line to the prompt and check again on 50 fresh headlines. The disagreement list sometimes points at the label list instead: if many misses sit between `regulation` and `legal`, you may only need one of them.

I have not run the tagger on a real key for this post, so I show no agreement numbers. The check script ran end to end with a fake tagger and made-up labels. That tests the code only.

## Cost per 1,000 headlines

From the real titles: 77 characters on average, plus a 758 character system prompt. A batch of 25 is about 2,800 characters in and about 2,400 characters of JSON out. At roughly 4 characters per token, 1,000 headlines need about 28,000 input and 24,000 output tokens. At Claude Haiku 5.5 prices ($0.10 and $0.50 per million) that is about $0.015. This estimate leaves out the tokens the API adds for the schema, so log `resp.usage` on a real run.

## Run it yourself

```bash
mkdir news-index && cd news-index
python3 -m venv venv
./venv/bin/pip install anthropic requests feedparser
# save news_index.py and check_tagger.py from this post
export ANTHROPIC_API_KEY="..."
./venv/bin/python news_index.py              # fetch, tag, print today's index
./venv/bin/python check_tagger.py export     # 50 headlines to label by hand
```

Run it from cron a few times a day so headlines do not drop out of a feed before you fetch them.

If you want a news index like this built for your team, on your own sources and labels, write to me.
