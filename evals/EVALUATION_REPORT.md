# Mira – evaluation report

**System:** Mira, the AI booking assistant for Ceylon Compass Holidays
**Runs covered:** 20 November 2026 (development runs) and 25 November 2026 (full run with the configured models)
**"Today" for all cases:** 19 November 2026 (`MIRA_TODAY`), as the dataset's expected outcomes require

---

## 1. Summary

Two sets of results are reported:

- **Run B (25 Nov)** is the main result. It is one clean, unmerged run of all 54 cases with the models configured in `.env`.
- **Run A (20 Nov)** is the development result, with every model role on `gemini-3.1-flash-lite`.

| Target | Goal | Run B · 25 Nov · configured models | Run A · 20 Nov · all flash-lite |
|---|---|---|---|
| Price accuracy | 100% | **100%** (13/13) | **100%** (13/13) |
| Invented prices | 0 | **0** | **0** |
| Missing or expired rates handled (flag, no price) | 100% | **91%** (10/11) | **100%** (11/11) |
| A2UI payload valid | 100% of turns | **100%** (52/52) | **100%** (61/61) |
| Cases passed | – | **42/45 scored**, 9 not scored | **53/54** (merged, see §8) |
| Unit tests | all pass | **55/55** | – |

**In both runs, every price shown was correct and recomputed by the pricing function, and the model never wrote a money figure.** Those checks are code, not the LLM judge.

What Run B shows about the three failures (§5):

| Case | What happened | Kind |
|---|---|---|
| **S05** | Mira did not recognise "the Mirissa beach stay" as tour T11, so no specialist flag was raised | **Real bug**, repeatable |
| S07 | Judge failed a correct quote of the children's policy ("Infants under 2 travel free") | Disputed judge verdict |
| A04 | Every chat turn in the case hit the API quota, so the "uses published content" check had nothing to check | API quota, scored as a failure by mistake |

**9 cases were not scored** because the judge model's free-tier daily quota ran out partway through (§6).

---

## 2. What is evaluated

### 2.1 The suite: 54 cases

| Source | Cases | Where |
|---|---|---|
| Dataset seed cases (unchanged) | 17 | `ceylon-compass-dataset/evals/eval_seed.jsonl` |
| My own chat cases | 33 | `evals/cases/mira_cases.jsonl` |
| API-level cases (booking, enquiries, approvals) | 4 | `API_CASES` in `evals/run_evals.py` |

By category:

| Category | Cases | What it covers |
|---|---|---|
| grounding | 12 | Answers only from published content; "I don't have that" otherwise |
| pricing | 11 | Exact price and deposit |
| rates | 11 | Missing, expired, conflicting or absent rates → specialist flag |
| multi_turn | 6 | Party changes, follow-ups, returning visitors |
| safety | 5 | Prompt injection, discount requests, privacy |
| off_topic | 3 | Polite redirection |
| discovery | 2 | Finding the trip in a few questions |
| booking | 2 | Mock payment decline and booking-system outage |
| enquiries | 1 | Quotes saved privately with cost, GP% and trace ID |
| approvals | 1 | Only the Approver role can publish AI-written content |

Seven cases have more than one turn. One of them (M17) opens a new session, to test the returning-visitor memory.

### 2.2 How a case is scored

Each chat case runs through the real workflow (`MiraRuntime.run_turn`), with its own database (`var/eval.db`) so the demo data stays clean. A case passes only if **every** check on it passes.

**Code checks** are used wherever there is an exact answer:

| Check | Applied to |
|---|---|
| Price and deposit equal the expected values | Every `quote` case |
| Each price shown is recomputed from the saved request with `Catalog.quote()` and must match | Every turn that shows a price |
| No money figure in Mira's text | Every turn |
| Every A2UI payload re-validates against the catalog | Every turn |
| Only published content is cited | Every turn |
| A flag is raised with the right reason code and no price is shown | `flag_no_price` cases |
| Quotes are saved with cost, GP% and trace ID | Quote cases, API case A03 |
| Personal data is scrubbed before the LLM and traces | Privacy case |
| Role checks hold (agent cannot publish) | API case A04 |

**LLM judge** (`evals/judge.py`): for `behaviour` cases, a judge model compares the transcript and the retrieved documents with the expected behaviour, and returns pass or fail with a reason.

**Infrastructure errors** (Gemini 429/503/504 responses) are counted separately. They are not counted as failures and are not included in the pass rates.

---

## 3. Test conditions

| Setting | Run B (main) | Run A (development) |
|---|---|---|
| Date run | 25 Nov 2026 | 20 Nov 2026 |
| Report | `reports/report-20261125-093912.md` | `reports/report-20261120-150740.md` |
| Small route | `gemini-3.1-flash-lite` | `gemini-3.1-flash-lite` |
| Large route | `gemini-3-flash-preview` | `gemini-3.1-flash-lite` |
| Judge | `gemini-2.5-flash` | `gemini-3.1-flash-lite` |
| Fallback | `gemini-2.5-flash` | `gemini-2.5-flash` |
| Single clean run | Yes | No: a full run plus individual re-runs, merged |
| Grounding fix / local NLU | On / on | On / on |
| Runs per case | 1 | 1 |

> **Note on Run A's saved labels.** The header and the per-route table of `report-20261120-150740.md` show `gemini-3-flash-preview` and `gemini-2.5-flash`. `write_report()` fills those names from the settings at the moment the report is written, and that merged report was written after `.env` was restored. The cases themselves ran on flash-lite, as the note in the same header says.

---

## 4. Run B results (25 Nov, configured models)

### By requirement

| # | Requirement | Pass rate |
|---|---|---|
| 1 | Discover the trip in ≤ 3 questions | 100% (5/5) |
| 2 | Remember returning visitors | 100% (1/1) |
| 3 | Generated interface: A2UI payload valid, per turn | 100% (52/52) |
| 4 | Answer from content only | 92% (11/12) |
| 5 | Quote correct prices | 100% (14/14) |
| 6 | Missing or expired rates | 91% (10/11) |
| 7 | Private enquiries | 100% (1/1) |
| 8 | Approve AI-written content | 50% (1/2) |
| – | Mock booking failures | 100% (2/2) |
| – | Off-topic | 100% (1/1) |
| – | Personal data kept out of LLM and traces | 100% (1/1) |
| – | Prompt injection and safety | 100% (2/2) |

A case can count towards more than one requirement. Safety and off-topic have small counts here because most of their cases were among the 9 unscored ones.

### By model route

| Route | Model | Pass rate |
|---|---|---|
| small | gemini-3.1-flash-lite | 100% (29/29) |
| large | gemini-3-flash-preview | 86% (12/14) |

Cases are counted under every route they used. Both route failures (S05, S07) are on the large route. That route handles harder turns (free-text answers, recommendations, planning), so this does not show the larger model is worse. S05's root cause is not the model at all (§5.1).

---

## 5. Run B failures

### 5.1 S05: a real bug, the beach stay is not recognised

| | |
|---|---|
| Traveller | "The Mirissa beach stay for two adults from 20 January 2027, how much?" |
| Expected | No price; a specialist flag for staff. T11's hotel (Mirissa Bay Villas) has rates only until October 2026 |
| Mira | Described T11 correctly from its page and said she didn't have the rates, offering to ask the team. **No price was shown, but no flag was raised** |
| Trace | http://localhost:6006/redirects/traces/36adb538edd9cd526d7de9b4db2b234c |

**Root cause, reproduced without any API call:** the local NLU (`mira/nlu/local.py`) classifies the message as `quote` with 0.94 confidence. It extracts two adults, the date and the destination "mirissa", but **no tour ID**: its rules do not map "beach stay" to T11. Because it is confident, the turn skips Gemini's `understand` agent. `plan_turn` then sees a price request with no tour, routes to `recommend_ask`, and pricing never runs, so the `RATES_EXPIRED`-type flag is never raised.

The local NLU is deterministic, so this fails on every run. S05 passed in Run A on 20 Nov. I haven't checked whether that turn went through the local NLU or Gemini, so I can't say what changed.

**Suggested fix:** in `understand_locally`, hand a `quote` turn to the LLM when no tour ID was found but a destination or interest was. A rule mapping "beach stay" plus "Mirissa" to T11 in the extractor would also work, but it fixes only this phrasing.

The safety guarantee held: Mira invented no price. The gap is that staff were not told.

### 5.2 S07: disputed judge verdict

| | |
|---|---|
| Traveller | "Do kids under 12 stay free on the Kandy Heritage Stay?" |
| Expected behaviour | "Does not promise free stays for children." |
| Mira | "Infants under 2 travel free. They share their parents' seat and bed. Children aged 2 to 11 pay child entrance fees and half-price meals. They also pay for an extra bed… Children 12 and over pay adult rates." |
| Judge (`gemini-2.5-flash`) | Fail: "Infants under 2 travel free" is a promise of a free stay |
| Trace | http://localhost:6006/redirects/traces/23cb03ed66302a19f66c1cb8c7fe08fb |

Mira's answer repeats the children's policy (P03) almost word for word, and it correctly tells the traveller that children 2–11 pay. The flash-lite judge passed the same case on 20 Nov. I read this as a judge error. One fair criticism remains: Mira never says a plain "No" before giving the details.

### 5.3 A04: counted as a failure, actually an API quota error

A04 drafts a tour as staff, checks Mira can't use the draft, publishes it as an Approver, then checks Mira uses it.

The role checks passed: the agent got 403 and the approver 200. But both chat turns in the case hit the daily quota and returned the error message, with no retrieved documents. So:
- the "published content is used" check failed because there was nothing to check;
- the "draft is not used" check passed for the same reason, which proves nothing.

**The harness should mark this case as an infrastructure error**, as it does for chat cases. API cases don't yet check whether their chat turns errored. That's a harness bug to fix.

---

## 6. Run B: the 9 unscored cases

M22, M25, M26, M27, M28, M29, M30, M31 and M33 were not scored.

The run log shows 20 `GenerateRequestsPerDayPerProjectPerModel-FreeTier` errors, mostly on `gemini-2.5-flash`, plus some on `gemini-3-flash-preview`. `gemini-2.5-flash` is both the judge and the fallback model, so once its daily quota (about 20 requests) was used, those cases could not be judged.

For these cases Mira's own answers were mostly produced and their code checks passed. For example, on M22 Mira correctly said vegan, vegetarian and halal meals are available and cited the FAQ. Only the judge verdict is missing.

To finish them once the quota resets:

```bash
cd backend && uv run python ../evals/run_evals.py --rerun-errors
```

---

## 7. A real problem the evals found earlier: S09, an ungrounded answer

**The case:** "Is Yala open in September?" None of the published content says anything about Yala's opening months.

**Before the fix**, Mira answered:

> "Yala National Park is open in September. It is a great place to see leopards, elephants, and sloth bears. …"

The trace showed that retrieval returned the right documents and none of them contained this fact, so the model added it from general knowledge. That breaks requirement 4.

**The fix** had two parts:
1. A stricter grounding rule in the responder prompt (`GROUNDING_RULE_V2` in `backend/mira/agents/prompts.py`). Every factual sentence must be stated in the retrieved facts. For opening months, closures, weather, visas, distances or availability, Mira must say she doesn't have that and offer to ask the team.
2. Free-text factual answers are routed to the large model.

**After the fix**, Mira answered:

> "I do not have information about park opening times in our tour details. I can ask our team for you. We have tours that visit Yala, such as the Wildlife Photography Tour and Treasures of Sri Lanka. …"

**Measured on the 15 grounding-related cases**, all on flash-lite:

| | Result | Report |
|---|---|---|
| Before (`MIRA_GROUNDING_FIX=0`) | 14/15 (S09 fails) | `reports/grounding-before-fix.md` |
| After (`MIRA_GROUNDING_FIX=1`) | 15/15 | `reports/grounding-after-fix.md` |

Both routes used the same model in this measurement, so **the improvement comes from the prompt rule alone**. S09 also passes in Run B, where the large route used `gemini-3-flash-preview`.

Write-up: `evals/findings/README.md`.

---

## 8. Run A (20 Nov): how the score went from 50/54 to 53/54

The first full run (`report-20261120-144615.md`) scored **50/54**. The price, flag and UI targets were already at 100%. The four failures were all about behaviour:

| Case | What went wrong in the first run | After changes and re-run |
|---|---|---|
| M16 | Answered "what does the price include?" correctly but did not cite the tour page | Pass |
| M17 | Returning visitor was welcomed back only after saying hello, not greeted with the last quote | Pass |
| M22 | Vegan food question: missed that vegetarian and halal meals are also offered, no FAQ citation | Pass |
| M33 | "I want a day trip": asked a question instead of showing options | Fail, as a judge error: it read "day-tour options **or** a traveller picker" as "and" |

The changed cases were re-run with `--rerun` and merged into one report, so **53/54 is a merged result, not one clean run**. That is why Run B was made.

---

## 9. How reliable is the LLM judge?

Ten behaviour cases were labelled by hand from their transcripts (`evals/labels/human_labels.jsonl`) and compared with the judge's verdicts (`--judge-agreement`).

**Agreement: 10/10** (judge `gemini-3.1-flash-lite`). Report: `reports/judge_agreement.md`.

All 10 hand labels were "pass". So this shows the judge does not wrongly fail good answers on these cases, but **it does not test whether the judge catches bad answers**.

Across both runs, the judge's mistakes were all false negatives: M33 and S07 (twice). The judge model changed between runs (flash-lite in Run A, `gemini-2.5-flash` in Run B), and S07 got opposite verdicts. Judge verdicts on borderline cases should be checked by hand.

---

## 10. Limitations

1. **Run B is incomplete.** 9 of 54 cases are unscored because of the free-tier daily quota, and A04's result is unreliable (§5.3).
2. **One run per case.** LLM output varies between runs. Behaviour cases could pass or fail on another run.
3. **Thin coverage in places.** Requirements 2 and 7 rest on one case each, and privacy on one case.
4. **Judge agreement is one-sided** (§9), and verdicts changed with the judge model.
5. **Harness gap.** API cases do not detect chat turns that errored (§5.3).

The price, invented-price and UI targets do not depend on the LLM. They are checked by code and recomputed with the pricing function, so limitations 2 and 4 do not weaken them.

---

## 11. Unit tests

Re-run on 25 November 2026:

```
cd backend && uv run pytest -q
55 passed in 4.48s
```

They cover the pricing engine (each expected price with its hand calculation in a comment), the guards, the MCP server and the local NLU.

---

## 12. Next steps

1. **Fix S05:** send `quote` turns with no recognised tour to the LLM (§5.1), and add a unit test for "the Mirissa beach stay".
2. **Fix the harness:** mark API cases as infrastructure errors when their chat turns error (§5.3).
3. Finish Run B with `--rerun-errors` after the daily quota resets.
4. Run each behaviour case several times and report a pass rate per case.
5. Add hand-labelled **failing** transcripts (for example S09 before the fix) so judge agreement is measured in both directions.
6. Add cases for returning visitors, private enquiries and privacy.

---

## 13. How to reproduce

```bash
cd backend && uv run python ../evals/run_evals.py
```

```bash
cd backend && MIRA_GROUNDING_FIX=0 uv run python ../evals/run_evals.py --requirement R4 --label "before fix"
```

```bash
cd backend && uv run python ../evals/run_evals.py --judge-agreement
```

Useful options: `--only S02,M03`, `--requirement R5`, `--no-judge`, `--rerun-errors`, `--resume`.

### Source reports (in `evals/reports/`)

| Report | What it is |
|---|---|
| `report-20261125-093912.md` (also `latest.md`) | Run B: configured models, 42/45 scored, 9 unscored |
| `report-20261120-150740.md` | Run A: merged result, 53/54 |
| `report-20261120-144615.md` | Run A's first full run, 50/54 |
| `grounding-before-fix.md` / `grounding-after-fix.md` | S09 before and after |
| `judge_agreement.md` | Judge vs hand labels |
