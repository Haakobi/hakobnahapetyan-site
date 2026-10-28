---
title: An alert bot is only as good as its signature check
description: Hedgicore alerts from my own saved rule, sent to Telegram with a short journal note and the news from the hours before, in one Python file.
date: 2027-01-12
tags: [Hedgicore, Telegram, Webhooks, Trading]
readingTime: 10 min
credits: [hedgicore]
---

<!-- Hakob: before publishing, run it live for a week and replace the "How I tested it" section with your real first-hour log (times, what broke). Remove draft: true only after that. -->

I already have a [morning digest in Telegram](/blog/telegram-market-digest-bot) for single coins and a [news index](/blog/llm-news-tagger-index) that tags headlines by coin. The missing piece was pairs. I watch a few spreads between related coins in [Hedgicore](https://hedgicore.com), with my own saved rules and alerts on them. I wanted those alerts in the same Telegram chat, each with a two-line journal note and any news on those coins from the hours before.

Hedgicore has an API for this. My script reads two things from it and receives one:

1. A morning line for each pair on my watchlist, read with an API key.
2. My alerts, sent to my server as signed webhooks.

Disclosure: Hedgicore is made by Robert Yenokyan. Robert is a friend and I have early access. Nobody paid for this post.

Two things this bot never does. It never places an order: Hedgicore has no endpoint that trades, and no key scope allows it. And the model never decides anything. It writes a journal note from facts it is given.

## What you need

- A Hedgicore account and an API key. Reading works on every plan. Webhooks need the Pro+ plan or higher.
- A Telegram bot token and a chat id. The [digest post](/blog/telegram-market-digest-bot) shows how to get both in two minutes.
- Optional: an Anthropic API key for the journal note, and the `news.db` file from the [news index post](/blog/llm-news-tagger-index). Without them you still get the alerts.
- Python 3.10 or newer, `requests` and `anthropic`.

## Step 1: a key with the fewest scopes

In the Hedgicore app, open Settings, then API keys, then Create key. Pick only `read:market` and `read:alerts`. This bot reads market data and alerts, so it should not hold a key that can save strategies or run backtests. The key starts with `hck_live_` and is shown once.

Keep it in an environment variable, never in the code:

```shell
export HEDGICORE_API_KEY=hck_live_...
export HEDGICORE_WEBHOOK_SECRET=whsec_...
export TELEGRAM_BOT_TOKEN=...
export TELEGRAM_CHAT_ID=...
export ANTHROPIC_API_KEY=...     # optional
```

The API takes the key in an `Authorization: Bearer` header. Requests are not signed, so the key over HTTPS is the whole credential. Treat it like a password and give each script its own key, so you can revoke one without breaking the rest.

## Step 2: the morning watchlist

The pair summary endpoint gives the last z-score, the screener score and a data quality flag for one pair. Three pairs, three calls, once a morning.

```python
{{watch}}
```

Two details matter here. First, the API answers `429` with a `Retry-After` header when you go over the per-minute limit, and `503` when it is busy. The loop waits as told and tries again. Second, the data changes only when a bar closes. Asking every few seconds gets you the same answer and spends your daily request budget, so ask once per bar at most.

I flag a pair when `dataQuality` is not `ok` or the answer is `stale`. A number from a feed with a gap should not look the same as a clean one in my chat.

A line looks like this (from the published response sample in the Hedgicore docs, not a live call):

```text
BTCUSDT|ETHUSDT      z -1.04  score  69
```

## Step 3: receiving alerts safely

This is the part that matters. A webhook receiver is a public address on the internet. Anyone who finds it can post to it. If the bot believes every POST, anyone can put fake alerts in my chat.

Hedgicore signs every delivery. The signed text is the timestamp, a dot, the alert's sequence number, a dot and the raw body. The key is the `whsec_` secret from Settings, Webhooks. The receiver recomputes the signature and refuses the delivery when it does not match or when the timestamp is more than five minutes from the server clock. The five-minute rule stops someone from replaying an old delivery they captured.

```python
{{verify}}
```

Three rules from the Hedgicore docs shape the rest:

- **Answer within 5 seconds.** The receiver answers `204` as soon as the signature checks, then does the slow work (the model call, Telegram) on a worker thread. A model call can take longer than five seconds, and a slow answer counts as a failed delivery.
- **Expect repeats.** A failed delivery is tried again after 1, 5, 30 and 120 seconds, so the same alert can arrive twice. I store the `X-Hedgicore-Event-Id` in SQLite with a primary key. The second insert fails and the repeat is skipped.
- **No redirects.** A `3xx` counts as a failure, so point the webhook at the final address.

```python
{{receive}}
```

Comparing signatures with `hmac.compare_digest` instead of `==` matters too. A plain comparison can stop at the first wrong character, and the time that takes leaks how much of a forged signature was right.

## Step 4: from alert to message

An alert is a decision of my own saved rule at a closed bar: enter long, enter short or exit, with the reason as one of a fixed set of phrases. Exits carry the modelled gross result of the trade. The message says "modelled gross" because that is what it is: before fees and funding, with no real fills.

```python
{{alert_text}}
```

### The news before the alert, and a bug my test caught

The journal note gets the alert and up to five headlines tagged with either coin in the six hours before the bar closed. The headlines come from the news index, which already stores a coin tag per story.

My first version of this query had a lower time bound and no upper bound. On a live system that means an alert from 09:00 could get a 09:30 headline in its journal, a story that came after the decision. In a journal you reread later, that is worse than no news at all: it makes the decision look informed by something it never saw. A test with one headline before the close and one after it caught it. The fix is the second time bound:

```python
{{headlines}}
```

The journal prompt is short and strict. Facts in, two or three plain sentences out, no predictions, no advice:

```python
{{journal}}
```

If the model call fails, `journal_line` returns `None` and the alert goes to Telegram without a note. The alert matters more than the note.

## Step 5: running it

```python
{{run}}
```

The receiver listens on `127.0.0.1:8787`. Hedgicore needs a public `https://` address, so put it behind something that terminates TLS: Caddy or nginx on a small server, or a tunnel such as Cloudflare Tunnel. Then add the address in Settings, Webhooks, press Send test and check that your chat gets "test delivery ... signature checked". Then turn the webhook on for a saved strategy in its alert settings.

The Hedgicore app shows every delivery and what your endpoint answered, which is the first place to look when nothing arrives.

## How I tested it

13 checks, all passing, with no real keys:

- The watchlist code against a local fake API that serves the published pair summary sample and answers `429` on the first call. It retries, sends the bearer key and builds the line.
- The Python signature against the `openssl` recipe in the Hedgicore docs, on the same bytes. They match.
- A good signature accepted, a changed body refused, a delivery six minutes old refused.
- The receiver over real HTTP: `204` for a signed delivery, `204` and no second job for the repeat, `401` for a bad signature.
- The headline window: the headline before the close is in, the one after it is out.
- With a fake model client: the model sees the alert and the headline, the Telegram text is built and the journal is stored. With a model client that raises, the alert still goes out.

## What the data can and cannot tell you

These are the limits Hedgicore states in its own docs, and they hold for this bot too:

- Alerts come after a bar closes, never inside a bar. A 1h alert for the 09:00 close arrives after 09:00.
- Results are modelled, with no real fills. Fees, slippage and funding can turn a modelled gain into a real loss.
- When Binance has no data for a bar, there is no decision for that bar. You get a note instead.
- An alert tells you what your own rule says. It is not advice. Trading involves risk.

## Run it yourself

```shell
python -m venv venv && . venv/bin/activate
pip install requests anthropic
# set the variables from step 1
python alert_desk.py watchlist     # once each morning, or from cron
python alert_desk.py serve         # keep running, behind your https address
```

Change `WATCHLIST` at the top of the file to your own pairs. The whole file is about 200 lines.

If you want something like this for your own trading desk or group, built on the tools you already use, write to me.
