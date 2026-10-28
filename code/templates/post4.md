---
title: A language model can propose invoice matches. Only a person should post them.
description: A receivables matcher in Python where rules clear most bank lines and a model proposes the rest, with evidence, for a person to approve.
date: 2026-10-28
tags: [Corporate finance, Automation]
readingTime: 11 min
---

Matching bank lines to invoices has right answers. A payment either settles INV-10049 or it does not, which is a job for rules. The model belongs on the tail where rules run out. There it only proposes.

This guide builds a receivables matcher in Python: four rule stages, a model that proposes with evidence, a review queue and an audit log that doubles as an eval set.

## The data is synthetic

All numbers here come from synthetic data I generated with a seeded script: 190 invoices for 16 customers (3 invoiced in EUR) and 172 GBP bank lines, plus the right answer for each line so the matcher can be scored. No real company's data is in it.

| Mess | Example |
|---|---|
| Swapped digits | `INV-10047` paid as `INV-10407` |
| No reference | `JUNIPER HEAL PYMT 84569145` |
| Odd formats | `INV10161`, `RECHNUNG 10022` |
| Bank fee deducted | 10, 15 or 25 short |
| FX rounding | EUR invoice paid up to 0.7% off the booking rate |
| Split payments | 30% or 50%, then the rest |
| One payment, several invoices | `REMITTANCE JUL` for 2 or 3 invoices |
| Payer name differs | `NORTHWIND GRP HOLDINGS` paying `Northwind Trading Ltd` |
| Not a receipt | interest, VAT repayment, supplier refund |

## The order of the stages

| Stage | Auto-matches when | Cleared in my run | Left |
|---|---|---|---|
| 1 Reference | an open invoice number is in the reference and the amount fits | 95 | 77 |
| 2 Amount and date | one open invoice has exactly that amount inside the date window | 27 | 50 |
| 3 Fuzzy name | payer scores 0.90 or more against one customer, one invoice fits | 12 | 38 |
| 4 Partial and group | reference and payer agree on a part payment, or one subset of up to 4 invoices fits | 27 | 11 |
| 5 Model | never: it proposes into the review queue | 0 posted | 11 queued |

Each stage sees only what earlier stages left and refuses to match when more than one answer fits. Ambiguity moves down the line and never reaches the ledger.

## The rules, in full

```python
@@match.py:1-118@@
```

`amount_fit` is accounting policy. A shortfall up to 30.00 counts as a bank charge and an overpayment never does. The 1% FX band applies only to foreign currency invoices. Whoever owns the ledger signs these numbers off.

A reference alone is never enough: a swapped digit can land on another customer's real invoice, so stage 1 also requires the amount to fit.

## A mistake the scoring caught

My first version let stage 2 use the fee band. It cleared 34 lines and 5 went to the wrong invoice: with no reference and no name, a 30.00 band lets another invoice fit. With exact amounts only it cleared 27 with none wrong. Stage 3 then matched the fee-deducted lines by name. Score every rule change against a labelled set before it touches real books.

## Stage 5: the model proposes, with evidence

Code builds the candidates and computes the evidence. The model picks a candidate key or NONE. Code checks the key exists. A made-up key becomes "no proposal".

```python
@@propose.py:1-57@@
```

What leaves your machine: one bank line (runs of six or more digits masked to the last four) plus up to eight candidates with customer name, open amount and scores. If customer names cannot go to an outside API, use a local open-weights model. `propose` only calls `messages.create`, so nothing else changes.

I ran this without an API key. A stub client returns the real tool_use shape, with picks from a fixed rule. Every proposal below is stub output, shown only as an example of the format.

## The review queue

The first item from the run. Candidates and evidence come from code, the proposal line from the stub.

```text
@@run_out.txt:7-16@@
```

- One action per item: `a` accepts, `r` rejects, a number picks another candidate.
- Evidence sits in columns. The model's reason is one line underneath, because it is the least checked thing on screen.
- Nothing posts from the queue. `decide` logs the decision and returns the ids to post. Recheck they are still open: two queued Northwind lines here point at one invoice.

```python
@@propose.py:72-84@@
```

## The audit log is also the eval set

Each line in `audit.jsonl` holds the bank line, candidates with evidence, proposal, confidence, model id, prompt version, reviewer action, final invoice ids, reviewer and timestamp. Why did B0010 go to INV-10049? One line answers that.

The same file is your eval set. Before switching prompt or model, replay the logged items and compare the new picks with the human decisions.

## What the run cleared

Rules cleared 161 of 172 lines (93.6%), none wrong against the synthetic answers. Stage 4 handled 13 multi-invoice payments and both halves of 7 split payments. The 11 left: 4 lines that belong to no invoice, 4 Northwind lines with a name score of 0.77, 2 group payments that included invoices past the 45-day late window and 1 where two subsets fit.

A test script played the reviewer from the synthetic answers and accepted all 11 stub proposals. That checks the queue and the log. It tells you nothing about real model accuracy. Measure that on your own logged decisions.

## Run it yourself

`run.py` is 17 lines of glue: load, `run_rules`, `propose` on each line left, write `review_queue.jsonl`. With `--fake` it uses a stub whose `messages.create` returns a tool_use block.

```bash
python3 -m venv venv && . venv/bin/activate
pip install anthropic
python run.py --fake          # rules plus the stub client, no key needed
export ANTHROPIC_API_KEY=your-key
python run.py                 # the real model proposes
```

Inputs are `invoices.csv` (invoice_id, customer, currency, amount_gbp, issue_date, due_date) and `bank.csv` (bank_id, date, amount, counterparty, reference).

If your finance team wants this built on its own ledger and bank data, write to me.
