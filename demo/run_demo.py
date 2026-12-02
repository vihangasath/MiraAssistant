"""Runnable 5-minute Playwright walkthrough for Mira (Ceylon Compass Holidays).

Runs against the live stack (`docker compose up --build`):
  - Overview & Eval Evidence : demo/overview.html
  - Traveller Chat           : http://localhost:8080
  - Staff Desk               : http://localhost:8080/staff
  - Arize Phoenix Traces     : http://localhost:6006

Usage from repo root:
  uv --project backend run --with playwright python demo/run_demo.py
  uv --project backend run --with playwright python demo/run_demo.py --mode step
  uv --project backend run --with playwright python demo/run_demo.py --record
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OVERVIEW_URL = (ROOT / "demo" / "overview.html").as_uri()
BASE_URL = "http://localhost:8080"
API_HEALTH_URL = "http://localhost:8000/api/health"
PHOENIX_URL = "http://localhost:6006"


def banner(timer: str, title: str, narration: str) -> None:
    print(f"\n\033[1;36m[{timer}] {title}\033[0m")
    print(f"\033[0;37mSay: \"{narration}\"\033[0m")


def pause(mode: str, seconds: float, prompt: str = "Press Enter for next step...") -> None:
    if mode == "fast":
        time.sleep(min(seconds, 0.5))
    elif mode == "step":
        input(f"\033[1;33m→ {prompt}\033[0m ")
    else:
        time.sleep(seconds)


def check_services() -> None:
    for name, url in [("Web UI", BASE_URL), ("API", API_HEALTH_URL), ("Phoenix", PHOENIX_URL)]:
        try:
            with urllib.request.urlopen(url, timeout=4) as r:
                if r.status >= 400:
                    raise RuntimeError(f"HTTP {r.status}")
        except Exception as exc:
            print(f"\033[1;31mError: {name} is not reachable at {url} ({exc})\033[0m", file=sys.stderr)
            print("Start the stack first with: docker compose up --build -d", file=sys.stderr)
            sys.exit(1)


def send_chat(page: Page, text: str, mode: str) -> int:
    """Type and submit a traveller chat message and wait until Mira finishes responding."""
    before = page.locator(".msg:not(.msg--user)").count()
    box = page.locator("#chat-input, #landing-input").first
    box.wait_for(state="visible", timeout=15000)
    box.click()
    if mode == "fast":
        box.fill(text)
    else:
        box.type(text, delay=28)
    page.locator('button[type="submit"]').click()

    # Wait for Mira's new message bubble to appear and typing indicator to clear.
    page.wait_for_function(
        "(prev) => document.querySelectorAll('.msg:not(.msg--user)').length > prev",
        arg=before,
        timeout=120000,
    )
    page.locator(".typing").wait_for(state="detached", timeout=120000)
    page.wait_for_timeout(400)
    return page.locator(".msg:not(.msg--user)").count()


def run_demo(args: argparse.Namespace) -> None:
    check_services()
    rec_dir = ROOT / "demo" / "recordings"
    if args.record:
        rec_dir.mkdir(parents=True, exist_ok=True)

    start_ts = time.monotonic()

    def elapsed() -> str:
        s = int(time.monotonic() - start_ts)
        return f"{s // 60}:{s % 60:02d}"

    with sync_playwright() as p:
        launch_kwargs: dict = {
            "headless": args.headless,
            "viewport": {"width": 1440, "height": 900},
        }
        if not args.chromium:
            launch_kwargs["channel"] = "chrome"

        browser = p.chromium.launch(**{k: v for k, v in launch_kwargs.items() if k != "viewport"})
        ctx_kwargs: dict = {"viewport": {"width": 1440, "height": 900}}
        if args.record:
            ctx_kwargs["record_video_dir"] = str(rec_dir)
            ctx_kwargs["record_video_size"] = {"width": 1440, "height": 900}

        context = browser.new_context(**ctx_kwargs)

        # ------------------------------------------------------------------
        # ACT 1 (0:00 - 0:35): Architecture & Non-Negotiable Guarantees
        # ------------------------------------------------------------------
        overview_page = context.new_page()
        overview_page.goto(OVERVIEW_URL, wait_until="networkidle")
        banner(
            "0:00-0:35",
            "Act 1 · Architecture & Two Non-Negotiable Rules",
            "Hi, this is Mira, the AI travel booking assistant for Ceylon Compass Holidays. "
            "The system is built around two strict rules: Mira never shows a wrong or invented price, "
            "and nothing AI writes goes live without human approval. Under the hood, a Google ADK Workflow "
            "separates 3 LLM nodes from 7 deterministic Python nodes: code handles slot validation, exact "
            "Fraction pricing from the rate workbook, A2UI schema validation, and staff permissions.",
        )
        pause(args.mode, 10)

        # ------------------------------------------------------------------
        # ACT 2 (0:35 - 1:40): Quick Booker + Staff Desk (Cost & GP%)
        # ------------------------------------------------------------------
        chat_page = context.new_page()
        chat_page.goto(BASE_URL, wait_until="networkidle")
        chat_page.get_by_role("button", name="Continue as traveller").click()
        chat_page.locator("#landing-input").wait_for(state="visible", timeout=15000)

        banner(
            "0:35-1:10",
            "Act 2a · Quick Booker Quote (Sigiriya Day Tour)",
            "On the traveller home screen, notice the tour grid never shows teaser prices because they "
            "disagree with the rate workbook—prices only appear as live quotes. Let's try a quick booker "
            "who knows what they want: Sigiriya and Minneriya day tour from Kandy for 2 adults on 10 January 2027.",
        )
        pause(args.mode, 3)

        send_chat(
            chat_page,
            "How much is the Sigiriya and Minneriya day tour from Kandy for 2 adults on 10 January 2027?",
            args.mode,
        )
        chat_page.locator('section[aria-label^="Price for "]').last.scroll_into_view_if_needed()
        banner(
            "1:10-1:25",
            "Act 2b · Deterministic A2UI PriceBreakdown",
            "Mira renders an A2UI PriceBreakdown card: USD 315, paid in full, with a quote reference. "
            "Those amounts are bound directly from the stored quote—the model is barred from writing money figures, "
            "and our server-side price guard verifies the payload before it reaches the browser.",
        )
        pause(args.mode, 6)

        # Open Staff Desk in a clean separate tab without mounting Chat (avoids extra returning-visitor LLM call)
        staff_page = context.new_page()
        staff_page.goto(f"{BASE_URL}/api/health", wait_until="domcontentloaded")
        staff_page.evaluate(
            """() => {
                localStorage.setItem("mira.session", "staff");
                localStorage.setItem("mira.staff_token", "demo-approver-token");
            }"""
        )
        staff_page.goto(f"{BASE_URL}/staff", wait_until="networkidle")
        staff_page.locator("table tbody tr").first.wait_for(state="visible", timeout=15000)
        staff_page.locator("table tbody tr").first.get_by_role("button", name="Details").click()

        banner(
            "1:25-1:45",
            "Act 2c · Private Staff Enquiry (Cost, GP% & LKR Breakdown)",
            "Switching to the Staff desk as Ayesha, the exact same quote appears privately for our team: "
            "USD 315 sell price, USD 220.00 cost, and 30.16% gross profit—along with the full LKR line-item "
            "breakdown for guide, vehicle, entrance fees, and lunch. Travellers never see costs or margins.",
        )
        pause(args.mode, 8)

        # ------------------------------------------------------------------
        # ACT 3 (1:45 - 3:10): Multi-Turn Planner + Picker + Party Change
        # ------------------------------------------------------------------
        chat_page.bring_to_front()
        # Reset cleanly with "Forget me" so planner starts with a fresh visitor session
        forget_btn = chat_page.locator("aside.trip-panel--side button", has_text="Forget me")
        if forget_btn.count():
            forget_btn.click()
            chat_page.locator("#landing-input").wait_for(state="visible", timeout=15000)

        banner(
            "1:45-2:10",
            "Act 3a · Planner Discovery (TourCard + TravellerPicker)",
            "Now let's switch to a planner who hasn't picked a tour yet: 'We want to see the ancient cities, about a week.' "
            "Mira recommends the Cultural Triangle 7-Day Discovery TourCard and renders a TravellerPicker.",
        )
        send_chat(chat_page, "We want to see the ancient cities, about a week.", args.mode)
        picker = chat_page.locator('section[aria-label="Who is travelling"]').last
        picker.wait_for(state="visible", timeout=15000)
        picker.scroll_into_view_if_needed()
        pause(args.mode, 5)

        banner(
            "2:10-2:40",
            "Act 3b · Interactive TravellerPicker -> Multi-Day Deposit Quote",
            "Instead of forcing extra back-and-forth turns, we can pick Couple and 3 May 2027 right in the UI "
            "and click Continue. Mira returns USD 2,125 total, with a 25% deposit of USD 532 and balance due 3 April.",
        )
        before = chat_page.locator(".msg:not(.msg--user)").count()
        picker.locator("button.tile", has_text="Couple").click()
        picker.locator('input[type="date"]').fill("2027-05-03")
        picker.get_by_role("button", name="Continue").click()
        chat_page.wait_for_function(
            "(prev) => document.querySelectorAll('.msg:not(.msg--user)').length > prev",
            arg=before,
            timeout=120000,
        )
        chat_page.locator(".typing").wait_for(state="detached", timeout=120000)
        chat_page.locator('section[aria-label^="Price for "]').last.scroll_into_view_if_needed()
        pause(args.mode, 6)

        banner(
            "2:40-3:10",
            "Act 3c · Multi-Turn Party Change (2 -> 4 Adults)",
            "And when the traveller changes their mind—'Actually there will be 4 adults, can you update the price?'—"
            "the pricing engine automatically upgrades from a car to a van and two double rooms: USD 3,640 total, "
            "USD 910 deposit, updating both the PriceBreakdown card and the Your Trip summary panel.",
        )
        send_chat(chat_page, "Actually there will be 4 adults, can you update the price?", args.mode)
        chat_page.locator('section[aria-label^="Price for "]').last.scroll_into_view_if_needed()
        pause(args.mode, 6)

        # ------------------------------------------------------------------
        # ACT 4 (3:10 - 4:00): Guardrails + Arize Phoenix Trace
        # ------------------------------------------------------------------
        banner(
            "3:10-3:35",
            "Act 4a · Missing Rate Guardrail (SpecialistHandoff, No Guessed Price)",
            "What if a rate is missing? A solo traveller asks for Treasures of Sri Lanka on 10 April 2027. "
            "Because Heritance Tea Factory has no single-room rate in the workbook, Mira never guesses: "
            "she shows a SpecialistHandoff card and logs a staff flag with the exact reason code.",
        )
        send_chat(
            chat_page,
            "I'm travelling solo. Price for Treasures of Sri Lanka starting 10 April 2027?",
            args.mode,
        )
        chat_page.locator("section.notice--warning").last.scroll_into_view_if_needed()
        pause(args.mode, 5)

        banner(
            "3:35-4:05",
            "Act 4b · Arize Phoenix Trace Walkthrough",
            "Every turn produces a single OpenTelemetry trace in Arize Phoenix. Clicking 'View trace' under our "
            "quote opens the full span tree: scrubbed input, understanding, plan_turn routing, pricing.price_tour "
            "with exact cost lines and GP%, BM25 retrieval over published chunks, and ui.compose_and_validate.",
        )
        trace_links = chat_page.locator("a.trace-link")
        if trace_links.count() > 0:
            # Open the trace from the 4-adult quote (second-to-last trace link, or first quote link)
            idx = max(0, trace_links.count() - 2)
            trace_href = trace_links.nth(idx).get_attribute("href")
            phoenix_page = context.new_page()
            phoenix_page.goto(trace_href or PHOENIX_URL, wait_until="domcontentloaded")
            phoenix_page.wait_for_timeout(2000)
        pause(args.mode, 8)

        # ------------------------------------------------------------------
        # ACT 5 (4:05 - 5:00): Evaluation Report & Grounding Fix
        # ------------------------------------------------------------------
        overview_page.bring_to_front()
        overview_page.locator("#tab-eval").click()
        banner(
            "4:05-5:00",
            "Act 5 · Evaluation Report & Real Problem Fixed (S09)",
            "Finally, our 54-case automated evaluation suite plus 55 unit tests prove these guarantees: "
            "100% price accuracy across all 13 priced cases, zero invented prices, and 100% valid A2UI payloads. "
            "Our evals also caught a real grounding bug on S09 ('Is Yala open in September?'): adding a stricter "
            "grounding rule and routing free-text answers to the larger model lifted grounding from 14/15 to 15/15. "
            "And we report Run B honestly—42/45 scored with 9 unscored due to free-tier judge quota, plus one "
            "repeatable bug in S05 where local NLU missed 'Mirissa beach stay'. That's Mira—thank you!",
        )
        pause(args.mode, 10, "Demo complete! Press Enter to close the browser...")

        if args.keep_open and args.mode != "fast":
            input("\nBrowser kept open. Press Enter to exit and close Chrome...")

        video_paths = []
        if args.record:
            for pg in context.pages:
                if pg.video:
                    video_paths.append(pg.video.path())

        context.close()
        browser.close()

        print(f"\n\033[1;32mDemo finished cleanly in {elapsed()}.\033[0m")
        if args.record and video_paths:
            print("Saved video recordings:")
            for vp in video_paths:
                print(f"  - {vp}")
            if shutil.which("ffmpeg"):
                for vp in video_paths:
                    p_in = Path(vp)
                    p_out = p_in.with_suffix(".mp4")
                    subprocess.run(
                        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(p_in), "-c:v", "libx264", "-pix_fmt", "yuv420p", str(p_out)],
                        check=False,
                    )
                    if p_out.exists():
                        print(f"  - {p_out} (MP4 converted)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the 5-minute Mira browser demo.")
    parser.add_argument(
        "--mode",
        choices=["paced", "step", "fast"],
        default="paced",
        help="paced = smooth timed walkthrough; step = wait for Enter between acts; fast = quick smoke run",
    )
    parser.add_argument("--record", action="store_true", help="Record Playwright tab videos to demo/recordings/")
    parser.add_argument("--headless", action="store_true", help="Run without visible browser window")
    parser.add_argument("--chromium", action="store_true", help="Use Playwright Chromium instead of installed Google Chrome")
    parser.add_argument("--keep-open", action="store_true", help="Pause before closing browser at the end")
    run_demo(parser.parse_args())


if __name__ == "__main__":
    main()
