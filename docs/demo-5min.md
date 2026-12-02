# 5-Minute Demo Script & Recording Guide

This guide pairs with the automated browser walkthrough in [`demo/run_demo.py`](../demo/run_demo.py) and the visual overview in [`demo/overview.html`](../demo/overview.html) so you can record a clean, single-take 5-minute demo video.

---

## 1. Before You Record

1. **Ensure the stack is running and healthy:**
   ```bash
   docker compose up --build -d
   curl -s http://localhost:8000/api/health
   ```
2. **Choose how to run the browser walkthrough:**
   - **Step-by-step presenter mode (recommended for recording voiceover):** Chrome drives every click and prompt automatically, while the terminal prints your exact narration line and waits for `Enter` before each step:
     ```bash
     uv --project backend run --with playwright python demo/run_demo.py --mode step
     ```
   - **Auto-paced mode:** runs straight through with built-in pauses:
     ```bash
     uv --project backend run --with playwright python demo/run_demo.py --mode paced
     ```
   - **Optional video capture flag:** add `--record` to save Playwright `.webm`/`.mp4` captures to `demo/recordings/`. (For a single unified video across all 4 tabs, screen-recording the Chrome window with QuickTime or OBS while running `--mode step` gives the cleanest result.)

---

## 2. Timed 5-Minute Narration Script (~680 words)

### 0:00 – 0:35 · Intro & Architecture (`demo/overview.html` · Tab 1)
> "Hi, I'm presenting **Mira**, the AI travel booking assistant for Ceylon Compass Holidays.
> The system is built around two non-negotiable business rules: **Mira never shows a wrong or invented price**, and **nothing AI writes goes live without human approval**.
> Under the hood, Mira runs on a **Google ADK Workflow** with 3 LLM nodes and 7 deterministic Python nodes over a typed state. The LLM handles natural language understanding and grounded responses, while plain Python owns slot validation, exact `Fraction` pricing from the unmodified Excel rate sheet, A2UI schema validation, and staff role permissions."

### 0:35 – 1:40 · Quick Booker Quote + Private Staff Enquiry (`http://localhost:8080` → `/staff`)
- **Action:** Click **Continue as traveller** → submit `"How much is the Sigiriya and Minneriya day tour from Kandy for 2 adults on 10 January 2027?"`
> "On the traveller home screen, notice the tour grid says *'Ask Mira for a price'*—we never show static teaser prices because they disagree with the rate workbook.
> Let's start with a quick booker who already knows what they want. Mira extracts the tour, 2 adults, and 10 January 2027, runs `Catalog.quote()`, and returns an **A2UI PriceBreakdown card**: **USD 315**, paid in full, with a quote reference.
> Crucially, the LLM never writes money figures—every price is bound from the stored quote via `/quotes/<ref>/...` and verified by our server-side price guard."

- **Action:** Switch to the **Staff** tab (`http://localhost:8080/staff`, signed in as **Ayesha**) → click **Details** on the top row.
> "Switching to the private Staff desk, that exact quote is saved as an enquiry for our sales team: **USD 315** sell price, **USD 220.00** cost, and **30.16% gross profit**, along with the full LKR breakdown for guide, vehicle, entrance fees, and lunch. Travellers never see costs or margins."

### 1:40 – 3:05 · Multi-Turn Planner, TravellerPicker & Party Update
- **Action:** Back on Traveller Chat, click **Forget me** → send `"We want to see the ancient cities, about a week."`
> "Now let's test a planner who hasn't picked a tour yet. Mira recommends the **Cultural Triangle 7-Day Discovery** `TourCard` and renders an interactive **`TravellerPicker`** so we discover the trip in under three questions."

- **Action:** On `TravellerPicker`, select **Couple**, enter start date `2027-05-03`, click **Continue**.
> "Instead of extra back-and-forth messages, clicking **Couple** and **3 May 2027** sends a structured `set_travellers` action. Mira immediately returns **USD 2,125** total, with a 25% deposit of **USD 532** and the balance due **3 April 2027**."

- **Action:** Send `"Actually there will be 4 adults, can you update the price?"`
> "When the traveller updates the group size in natural language, the pricing engine automatically upgrades the vehicle from a car to a van and two double rooms: **USD 3,640** total, **USD 910** deposit—updating both the card and the *Your trip* panel."

### 3:05 – 4:00 · Guardrail (Missing Rate) & Arize Phoenix Trace
- **Action:** Send `"I'm travelling solo. Price for Treasures of Sri Lanka starting 10 April 2027?"`
> "What happens when a rate is missing? A solo traveller asks for *Treasures of Sri Lanka*. Heritance Tea Factory has no single-room rate in the workbook, so Mira never guesses: she renders a **`SpecialistHandoff`** card and logs a staff flag with the exact reason code."

- **Action:** Click **View trace** under the quote → opens **Arize Phoenix** (`http://localhost:6006`).
> "Every traveller turn produces one OpenTelemetry trace in **Arize Phoenix**. Opening *View trace* shows the full span tree: PII-scrubbed input, understanding, `plan_turn` routing, `pricing.price_tour` with exact cost lines and GP%, BM25 retrieval over published chunks only, and `ui.compose_and_validate`."

### 4:00 – 5:00 · Evaluation Report, Grounding Fix & Wrap-Up (`demo/overview.html#eval`)
- **Action:** Switch back to Tab 1 and click **2. Evaluation & Grounding Fix**.
> "Finally, we verify all of this with **55 unit tests** and a **54-case automated evaluation suite**. Across our main Run B with configured models, we achieved **100% price accuracy (13/13)**, **zero invented prices**, and **100% valid A2UI payloads (52/52 turns)**.
> Evals also caught a real grounding bug on **S09** (*'Is Yala open in September?'*): Mira initially answered from general knowledge. Adding a stricter grounding prompt rule and routing free-text answers to the larger model lifted grounding from **14/15 to 15/15**.
> And we report our gaps honestly: 9 cases were unscored when the free-tier judge quota ran out, and Run B surfaced one repeatable bug in **S05** where local NLU didn't map *'Mirissa beach stay'* to T11—still inventing no price, and easy to fix by handing unmatched quote turns to Gemini. Thanks for watching!"

---

## 3. Quick Tips if Live Latency Spikes
- Local NLU handles the quick-booker quote (`S02`) and party update (`S13` turn 3) deterministically in milliseconds before calling the responder model; most turns take **4–12 seconds**.
- If Gemini returns a transient `503` or hits a per-model cap, Mira automatically switches to `MIRA_MODEL_FALLBACK` (`gemini-3.5-flash-lite`).
- Before recording, run a quick dry check in fast mode:
  ```bash
  uv --project backend run --with playwright python demo/run_demo.py --mode fast --headless
  ```
