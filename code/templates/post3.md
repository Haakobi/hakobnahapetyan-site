---
title: A model should only see the bank transactions your rules could not categorise
description: A rules-first Python pipeline that categorises a year of bank transactions and sends only the leftovers to a language model.
date: 2026-10-27
tags: [Personal finance, Automation]
readingTime: 10 min
---

Sending every bank transaction to a language model is slow, costs money every run and can change its answer between runs. Most of a bank statement repeats: the same supermarket, the same train fare, the same rent. A merchant map and a few regular expressions handle those for free and give the same answer every run.

This guide builds the whole pipeline in Python. Normalise a bank CSV export. Categorise with rules. Send only the misses to a model with a fixed category list and a confidence. Put low-confidence answers on a review list. Turn corrections into rules. Print a monthly summary with the recurring payments it found.

## The data is synthetic

Every number in this post comes from a synthetic export I generated with a seeded script. It has 818 rows for 2025 on one UK current account: salary, rent, bills, five subscriptions and daily card spending at 17 merchants. No real person's data is in it. It has the mess of a real export: day-first dates, thousands separators and mixed case. Descriptions carry store numbers and references. Rows are out of date order.

```text
Date,Description,Amount
19/05/2025,CARD PAYMENT TO TESCO STORES 8193 LONDON,-8.82
07/03/2025,Card Payment To Tesco Stores 9025 London,-38.29
10/05/2025,Zettle_*Harbour Fish,-15.42
```

## Step 1: normalise before anything else

The first two rows are the same shop. Rules match on a clean merchant name, so first strip everything that changes between rows: bank prefixes, card reader prefixes, store numbers and references.

```python
@@categorise.py:1-35@@
```

Check the date format and the sign convention on your own export. Some banks split amounts into debit and credit columns. Some show money out as positive. Get the sign wrong and every total below is wrong.

The digit rule also does privacy work. Any token containing a digit is dropped, so account numbers, sort codes and payment references are gone before the model step.

## Step 2: rules first

Rules live in `rules.json`, so they grow without code changes. The merchant map holds exact cleaned names and is checked before the patterns, so a correction you make always beats a broad pattern. These are the nine starting rules:

```json
@@rules.start.json:1-14@@
```

```python
@@categorise.py:37-44@@
```

## Step 3: the model sees only what rules missed, once per merchant

Three choices keep this step cheap and checkable.

1. Group misses by merchant. Thirty-six rows from one chemist are one question, so the model gets one line for them.
2. Force a fixed category list with tool use and an `enum`, then check the answer in code anyway. A model can still return an id that is outside the batch.
3. Ask for a confidence and use it only to sort. A model's own confidence is loosely calibrated. After a few months of corrections, set the threshold from how often the accepted answers were right.

```python
@@categorise.py:46-106@@
```

Each line in the prompt carries the merchant name, direction, median amount and row count. That is all that leaves your machine. Dates, balances and account numbers stay local. If that is still too much, run a local open-weights model instead. `classify_with_llm` only needs an object with a `messages.create` method that returns a tool_use block, so nothing else changes.

## Testing without an API key

I ran this with no API key. The model call goes to a stub that returns the same response shape as a real tool_use reply. `GUESSES` maps 13 merchant names to hard-coded pairs such as `"BOOTS": ("Health and fitness", 0.62)`. Treat those as an example of the format, never as model output.

```python
@@fake_client.py:22-36@@
```

Add `import re`, `from types import SimpleNamespace` and a `GUESSES` dict above it. Five pytest tests check the merchant cleaner, that the merchant map beats a regex, that low confidence and money in go to review and that each merchant is sent once. All pass.

## Step 4: corrections become rules

`review.csv` has one row per merchant and an empty `correct_category` column. You fill it in and run `learn`. A merchant you correct once never reaches the model again.

```python
@@categorise.py:108-117@@
```

## Step 5: monthly summary and recurring payments

```python
@@categorise.py:119-141@@
```

A recurring payment here means the same merchant, the same amount and a regular gap. The energy direct debit is monthly but its amount changes, so it does not appear. That is deliberate: a subscription you forgot about is usually a fixed amount. Loosen the amount match if you want variable bills too.

The command line wrapper prints the counts and writes the review file:

```python
@@categorise.py:143-180@@
```

## What the run produced

First run, with the nine starting rules:

| Where the category came from | Rows | Share |
|---|---|---|
| Merchant map | 0 | 0.0% |
| Regex rules | 661 | 80.8% |
| Model, accepted (stub answers) | 84 | 10.3% |
| Review list | 73 | 8.9% |

Rules caught 661 of 818 rows. The other 157 came from 12 merchants, so the model step was one API call with 12 lines in it. Those counts come from the real pipeline. The split between accepted and review depends on the stub's hard-coded confidences, so a real model will split them differently. In my run 5 merchants, covering 73 rows, went to review.

A small script then played the reviewer and filled in those 5 rows. After `learn`, the second run looked like this:

```text
@@run2.txt:1-6@@
```

Rules now covered 734 rows (89.7%) and only 7 merchants went to the model. Those 7 were accepted in the first run, so a sensible next step is saving spot-checked answers as rules.

The first run also found these recurring payments:

```text
@@run1.txt:22-27@@
```

Its category summary showed 1,870.76 in Other: the 72 money-out rows still on the review list. A large Other means the review list is not done yet.

## Where the model helps and where it must not decide

The model is useful on the long tail: small local shops, card reader names and one-off purchases, where no pattern exists to write down.

It should not decide transfers between your own accounts, money from other people or anything that feeds a tax return. The synthetic export has a 40.00 payment in from "M CHEN". A loan repayment, a split dinner bill and a gift all look the same in a bank line. Only you know which it was. So `categorise` sends every money-in merchant the rules miss to review, whatever the confidence.

## Run it yourself

```bash
python3 -m venv venv && . venv/bin/activate
pip install anthropic
python categorise.py run --fake  # full run with the stub client
export ANTHROPIC_API_KEY=your-key
python categorise.py run         # same run, real model on the misses
python categorise.py learn       # after you fill correct_category in review.csv
```

Save your export as `bank_export.csv` and adjust the column names and date format in `load()`. Any CSV with Date, Description and Amount columns works.

If your finance team wants this built on its own bank data, write to me.
