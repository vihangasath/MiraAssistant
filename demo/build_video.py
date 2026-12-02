"""Build a complete ~4.5-minute narrated demo video (`demo/mira_5min_demo.mp4`).

Synthesizes neural voiceover narration with `edge-tts`, records live Chrome
interactions against the running Mira stack via Playwright, trims long LLM
loading waits, syncs each visual segment to its exact narration duration, and
assembles one clean 1440x900 MP4 video with `ffmpeg`.

Usage from repo root:
  uv --project backend run --with playwright --with edge-tts python demo/build_video.py
"""
from __future__ import annotations

import asyncio
import json
import shutil
import subprocess
import sys
import time
import urllib.request
from dataclasses import dataclass
from pathlib import Path

import edge_tts
from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BUILD_DIR = ROOT / "demo" / "build"
AUDIO_DIR = BUILD_DIR / "audio"
RAW_DIR = BUILD_DIR / "raw"
SEG_DIR = BUILD_DIR / "segments"
OUT_VIDEO = ROOT / "demo" / "mira_5min_demo.mp4"

OVERVIEW_URL = (ROOT / "demo" / "overview.html").as_uri()
BASE_URL = "http://localhost:8080"
API_HEALTH_URL = "http://localhost:8000/api/health"
PHOENIX_URL = "http://localhost:6006"

VOICE = "en-US-AndrewNeural"


@dataclass
class SegmentSpec:
    id: str
    text: str


SEGMENTS: list[SegmentSpec] = [
    SegmentSpec(
        "01_arch",
        "Hi, I'm presenting Mira, the AI travel booking assistant for Ceylon Compass Holidays. "
        "The system is built around two non-negotiable business rules: Mira never shows a wrong or invented price, "
        "and nothing AI writes goes live without human approval. "
        "Under the hood, Mira runs on a Google ADK Workflow with three LLM nodes and seven deterministic Python nodes over a typed state. "
        "The language model handles natural conversation and grounded answers, while plain Python owns slot validation, "
        "exact Fraction pricing from the unmodified Excel rate workbook, A2UI schema validation, and staff role permissions.",
    ),
    SegmentSpec(
        "02_quick",
        "On the traveller home screen, notice the tour cards say Ask Mira for a price. "
        "We never display static teaser prices because they disagree with the rate workbook, so prices only appear as live quotes. "
        "Let's start with a quick booker who knows what they want: the Sigiriya and Minneriya day tour from Kandy for two adults on 10 January 2027. "
        "Mira extracts the tour, party, and date, calls Catalog dot quote, and renders an A2UI PriceBreakdown card: "
        "315 US dollars, paid in full, with a unique quote reference. "
        "The model never writes money figures. Every amount is bound from the stored quote and verified by our server-side price guard.",
    ),
    SegmentSpec(
        "03_staff",
        "Switching to the private Staff desk as Ayesha, that exact quote is saved as an enquiry for our sales team: "
        "315 dollars sell price, 220 dollars cost, and 30.16 percent gross profit, "
        "along with the full Sri Lankan Rupee cost breakdown for guide, vehicle, entrance fees, and lunch. "
        "Travellers never see costs or margins.",
    ),
    SegmentSpec(
        "04_planner_discover",
        "Now let's try a planner who hasn't picked a tour yet: I'm looking for a multi-day tour of the ancient cities, about a week. "
        "Mira recommends the Cultural Triangle 7-Day Discovery TourCard and renders an interactive TravellerPicker "
        "so we can discover the trip in under three questions.",
    ),
    SegmentSpec(
        "05_planner_picker",
        "Instead of extra back-and-forth messages, we select Couple and 3 May 2027 right in the picker and click Continue. "
        "That sends a structured action, and Mira immediately returns 2,125 US dollars total, "
        "with a 25 percent deposit of 532 dollars and the balance due on 3 April.",
    ),
    SegmentSpec(
        "06_planner_update",
        "When the traveller updates their group size in natural language, Actually there will be 4 adults, can you update the price, "
        "the pricing engine automatically upgrades the vehicle from a car to a van and two double rooms: "
        "3,640 dollars total and a 910 dollar deposit, updating both the card and the Your Trip summary panel.",
    ),
    SegmentSpec(
        "07_guardrail",
        "What happens when a rate is missing? Here a solo traveller asks for Treasures of Sri Lanka on 10 April 2027. "
        "Because Heritance Tea Factory has no single-room rate in the workbook, Mira never guesses: "
        "she displays a SpecialistHandoff notice and logs a staff flag with the exact reason code.",
    ),
    SegmentSpec(
        "08_phoenix",
        "Every traveller turn produces one OpenTelemetry trace in Arize Phoenix. "
        "Opening View trace under our quote shows the complete span tree: scrubbed user input, understanding, "
        "plan_turn routing, pricing dot price_tour with exact cost lines and gross profit, "
        "BM25 retrieval over published pages only, and A2UI validation.",
    ),
    SegmentSpec(
        "09_eval",
        "Finally, we prove these guarantees with 55 unit tests and a 54-case automated evaluation suite. "
        "In our main Run B with configured models, Mira achieved 100 percent price accuracy across all 13 priced cases, "
        "zero invented prices, and 100 percent valid A2UI payloads across 52 turns. "
        "Our evals also caught a real grounding bug on case S09, Is Yala open in September: "
        "adding a stricter grounding rule and routing free-text answers to the larger model lifted grounding from 14 out of 15 to 15 out of 15. "
        "And we report our gaps honestly: 9 cases went unscored when the free-tier judge quota ran out, "
        "and Run B surfaced one repeatable bug in S05 where local NLU missed Mirissa beach stay, still inventing no price. "
        "That's Mira. Thank you for watching!",
    ),
]


def run_cmd(cmd: list[str]) -> str:
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Command failed: {' '.join(cmd)}\n{res.stderr}")
    return res.stdout


def ffprobe_duration(path: Path) -> float:
    out = run_cmd([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "json", str(path),
    ])
    return float(json.loads(out)["format"]["duration"])


def check_prereqs() -> None:
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            sys.exit(f"Missing required tool: {tool}")
    for name, url in [("Web UI", BASE_URL), ("API", API_HEALTH_URL), ("Phoenix", PHOENIX_URL)]:
        try:
            with urllib.request.urlopen(url, timeout=4) as r:
                if r.status >= 400:
                    raise RuntimeError(f"HTTP {r.status}")
        except Exception as exc:
            sys.exit(f"{name} not reachable at {url}: {exc}")


async def synthesize_all() -> dict[str, tuple[Path, float]]:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    results: dict[str, tuple[Path, float]] = {}
    for seg in SEGMENTS:
        out_mp3 = AUDIO_DIR / f"{seg.id}.mp3"
        if not out_mp3.exists():
            try:
                comm = edge_tts.Communicate(seg.text, VOICE, rate="+2%")
                await comm.save(str(out_mp3))
            except Exception as exc:
                print(f"edge-tts failed for {seg.id} ({exc}), falling back to macOS say...")
                aiff = AUDIO_DIR / f"{seg.id}.aiff"
                run_cmd(["say", "-v", "Daniel", "-o", str(aiff), seg.text])
                run_cmd(["ffmpeg", "-y", "-loglevel", "error", "-i", str(aiff), str(out_mp3)])
        dur = ffprobe_duration(out_mp3)
        results[seg.id] = (out_mp3, dur)
        print(f"  Audio {seg.id}: {dur:.2f}s")
    return results


def send_chat_timed(page: Page, text: str) -> tuple[float, float, float]:
    """Send chat message and return (t_before_type, t_after_submit, t_settled)."""
    before = page.locator(".msg:not(.msg--user)").count()
    box = page.locator("#chat-input, #landing-input").first
    box.wait_for(state="visible", timeout=15000)
    t_before = time.monotonic()
    box.click()
    box.type(text, delay=24)
    page.locator('button[type="submit"]').click()
    t_submit = time.monotonic()

    page.wait_for_function(
        "(prev) => document.querySelectorAll('.msg:not(.msg--user)').length > prev",
        arg=before,
        timeout=120000,
    )
    page.locator(".typing").wait_for(state="detached", timeout=120000)
    page.wait_for_timeout(600)
    t_done = time.monotonic()
    return t_before, t_submit, t_done


def record_clips() -> dict[str, dict]:
    """Record live Chrome clips and return metadata for slicing."""
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    clips: dict[str, dict] = {}

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, channel="chrome")

        def new_ctx(sub: str):
            d = RAW_DIR / sub
            d.mkdir(parents=True, exist_ok=True)
            return browser.new_context(
                viewport={"width": 1440, "height": 900},
                record_video_dir=str(d),
                record_video_size={"width": 1440, "height": 900},
            )

        # --- Scene 1: Architecture Overview ---
        print("Recording 01_arch...")
        c1 = new_ctx("01_arch")
        p1 = c1.new_page()
        p1.goto(OVERVIEW_URL, wait_until="networkidle")
        p1.wait_for_timeout(1500)
        p1.evaluate("window.scrollTo({top: 220, behavior: 'smooth'})")
        p1.wait_for_timeout(1800)
        p1.evaluate("window.scrollTo({top: 0, behavior: 'smooth'})")
        p1.wait_for_timeout(1200)
        v1 = p1.video.path()
        c1.close()
        clips["01_arch"] = {"video": Path(v1)}

        # --- Scene 2: Quick Booker Quote ---
        print("Recording 02_quick...")
        c2 = new_ctx("02_quick")
        p2 = c2.new_page()
        p2.goto(BASE_URL, wait_until="networkidle")
        p2.wait_for_timeout(800)
        p2.get_by_role("button", name="Continue as traveller").click()
        p2.locator("#landing-input").wait_for(state="visible", timeout=15000)
        p2.wait_for_timeout(1200)
        t_b, t_s, t_d = send_chat_timed(
            p2,
            "How much is the Sigiriya and Minneriya day tour from Kandy for 2 adults on 10 January 2027?",
        )
        p2.locator('section[aria-label^="Price for "]').last.scroll_into_view_if_needed()
        p2.wait_for_timeout(1500)
        t_end = time.monotonic()
        v2 = p2.video.path()
        c2.close()
        dur2 = ffprobe_duration(Path(v2))
        vstart2 = t_end - dur2
        clips["02_quick"] = {
            "video": Path(v2),
            "ranges": [
                (max(0.0, t_b - vstart2 - 2.0), max(0.2, t_s - vstart2 + 1.2)),
                (max(0.2, t_d - vstart2 - 0.8), dur2),
            ],
        }

        # --- Scene 3: Staff Desk ---
        print("Recording 03_staff...")
        c3 = new_ctx("03_staff")
        p3 = c3.new_page()
        p3.goto(f"{BASE_URL}/api/health", wait_until="domcontentloaded")
        p3.evaluate(
            """() => {
                localStorage.setItem("mira.session", "staff");
                localStorage.setItem("mira.staff_token", "demo-approver-token");
            }"""
        )
        p3.goto(f"{BASE_URL}/staff", wait_until="networkidle")
        t_staff_start = time.monotonic()
        p3.locator("table tbody tr").first.wait_for(state="visible", timeout=15000)
        p3.wait_for_timeout(1200)
        p3.locator("table tbody tr").first.get_by_role("button", name="Details").click()
        p3.wait_for_timeout(2000)
        t_staff_end = time.monotonic()
        v3 = p3.video.path()
        c3.close()
        dur3 = ffprobe_duration(Path(v3))
        vstart3 = t_staff_end - dur3
        clips["03_staff"] = {
            "video": Path(v3),
            "ranges": [(max(0.0, t_staff_start - vstart3 - 0.3), dur3)],
        }

        # --- Scene 4: Multi-Turn Planner + Picker + Party Change + Guardrail ---
        print("Recording 04-07 planner & guardrail...")
        c4 = new_ctx("04_planner")
        p4 = c4.new_page()
        p4.goto(BASE_URL, wait_until="networkidle")
        p4.get_by_role("button", name="Continue as traveller").click()
        p4.locator("#landing-input").wait_for(state="visible", timeout=15000)
        p4.wait_for_timeout(800)

        # Turn 1 (04_planner_discover)
        t4_b, t4_s, t4_d = send_chat_timed(p4, "I'm looking for a multi-day tour of the ancient cities, about a week.")
        picker = p4.locator('section[aria-label="Who is travelling"]').last
        if picker.count() == 0:
            # Fallback: click "Get a price" on the recommended TourCard to bring up TravellerPicker
            get_price_btn = p4.locator("article.card button", has_text="Get a price").first
            if get_price_btn.count() > 0:
                before_p = p4.locator(".msg:not(.msg--user)").count()
                get_price_btn.click()
                p4.wait_for_function(
                    "(prev) => document.querySelectorAll('.msg:not(.msg--user)').length > prev",
                    arg=before_p,
                    timeout=120000,
                )
                p4.locator(".typing").wait_for(state="detached", timeout=120000)
                t4_d = time.monotonic()
        picker = p4.locator('section[aria-label="Who is travelling"]').last
        picker.wait_for(state="visible", timeout=15000)
        picker.scroll_into_view_if_needed()
        p4.wait_for_timeout(1000)
        t4_e = time.monotonic()

        # Turn 2 (05_planner_picker)
        t5_b = time.monotonic()
        before5 = p4.locator(".msg:not(.msg--user)").count()
        picker.locator("button.tile", has_text="Couple").click()
        p4.wait_for_timeout(300)
        picker.locator('input[type="date"]').fill("2027-05-03")
        p4.wait_for_timeout(300)
        picker.get_by_role("button", name="Continue").click()
        t5_s = time.monotonic()
        p4.wait_for_function(
            "(prev) => document.querySelectorAll('.msg:not(.msg--user)').length > prev",
            arg=before5,
            timeout=120000,
        )
        p4.locator(".typing").wait_for(state="detached", timeout=120000)
        p4.locator('section[aria-label^="Price for "]').last.scroll_into_view_if_needed()
        p4.wait_for_timeout(1200)
        t5_e = time.monotonic()

        # Turn 3 (06_planner_update)
        t6_b, t6_s, t6_d = send_chat_timed(p4, "Actually there will be 4 adults, can you update the price?")
        p4.locator('section[aria-label^="Price for "]').last.scroll_into_view_if_needed()
        p4.wait_for_timeout(1200)
        t6_e = time.monotonic()

        # Capture trace URL from the 4-adult quote before guardrail turn
        trace_links = p4.locator("a.trace-link")
        trace_href = trace_links.last.get_attribute("href") if trace_links.count() > 0 else PHOENIX_URL

        # Turn 4 (07_guardrail)
        t7_b, t7_s, t7_d = send_chat_timed(p4, "I'm travelling solo. Price for Treasures of Sri Lanka starting 10 April 2027?")
        p4.locator("section.notice--warning").last.scroll_into_view_if_needed()
        p4.wait_for_timeout(1400)
        t7_e = time.monotonic()

        v4 = p4.video.path()
        c4.close()
        dur4 = ffprobe_duration(Path(v4))
        vstart4 = t7_e - dur4

        def seg_ranges(tb: float, ts: float, td: float, te: float) -> list[tuple[float, float]]:
            # Keep typing + 1.2s of thinking indicator + full settled answer
            if td - ts > 2.2:
                return [
                    (max(0.0, tb - vstart4), max(0.1, ts - vstart4 + 1.2)),
                    (max(0.1, td - vstart4 - 0.8), min(dur4, te - vstart4)),
                ]
            return [(max(0.0, tb - vstart4), min(dur4, te - vstart4))]

        clips["04_planner_discover"] = {"video": Path(v4), "ranges": seg_ranges(t4_b, t4_s, t4_d, t4_e)}
        clips["05_planner_picker"] = {"video": Path(v4), "ranges": seg_ranges(t5_b, t5_s, t5_e - 1.2, t5_e)}
        clips["06_planner_update"] = {"video": Path(v4), "ranges": seg_ranges(t6_b, t6_s, t6_d, t6_e)}
        clips["07_guardrail"] = {"video": Path(v4), "ranges": seg_ranges(t7_b, t7_s, t7_d, t7_e)}

        # --- Scene 5: Arize Phoenix Trace ---
        print("Recording 08_phoenix...")
        c5 = new_ctx("08_phoenix")
        p5 = c5.new_page()
        p5.goto(trace_href or PHOENIX_URL, wait_until="domcontentloaded")
        p5.wait_for_timeout(4500)
        t5_loaded = time.monotonic()
        p5.wait_for_timeout(2500)
        t5_fin = time.monotonic()
        v5 = p5.video.path()
        c5.close()
        dur5 = ffprobe_duration(Path(v5))
        vstart5 = t5_fin - dur5
        clips["08_phoenix"] = {
            "video": Path(v5),
            "ranges": [(max(0.0, t5_loaded - vstart5 - 1.5), dur5)],
        }

        # --- Scene 6: Evaluation Report Overview ---
        print("Recording 09_eval...")
        c6 = new_ctx("09_eval")
        p6 = c6.new_page()
        p6.goto(f"{OVERVIEW_URL}#eval", wait_until="networkidle")
        p6.wait_for_timeout(1600)
        p6.evaluate("window.scrollTo({top: 260, behavior: 'smooth'})")
        p6.wait_for_timeout(2200)
        v6 = p6.video.path()
        c6.close()
        clips["09_eval"] = {"video": Path(v6)}

        browser.close()
    return clips


def build_segment_mp4(
    seg_id: str,
    audio_path: Path,
    audio_dur: float,
    clip_info: dict,
) -> Path:
    """Slice/pad a recorded clip to match `audio_dur + 0.6s` and mux voiceover."""
    SEG_DIR.mkdir(parents=True, exist_ok=True)
    src_video: Path = clip_info["video"]
    ranges: list[tuple[float, float]] | None = clip_info.get("ranges")

    sub_mp4 = SEG_DIR / f"{seg_id}_vid.mp4"
    if not ranges:
        run_cmd([
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(src_video),
            "-an", "-vf", "fps=30,scale=1440:900:flags=lanczos,format=yuv420p",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
            str(sub_mp4),
        ])
    elif len(ranges) == 1:
        s, e = ranges[0]
        run_cmd([
            "ffmpeg", "-y", "-loglevel", "error",
            "-ss", f"{s:.3f}", "-to", f"{e:.3f}", "-i", str(src_video),
            "-an", "-vf", "fps=30,scale=1440:900:flags=lanczos,format=yuv420p",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
            str(sub_mp4),
        ])
    else:
        # Concat multiple sub-ranges from one raw video (e.g. typing + settled response)
        filter_parts = []
        concat_inputs = []
        for idx, (s, e) in enumerate(ranges):
            filter_parts.append(
                f"[0:v]trim=start={s:.3f}:end={e:.3f},setpts=PTS-STARTPTS,"
                f"fps=30,scale=1440:900:flags=lanczos,format=yuv420p[v{idx}]"
            )
            concat_inputs.append(f"[v{idx}]")
        fc = ";".join(filter_parts) + ";" + "".join(concat_inputs) + f"concat=n={len(ranges)}:v=1:a=0[outv]"
        run_cmd([
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(src_video),
            "-filter_complex", fc, "-map", "[outv]",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
            str(sub_mp4),
        ])

    vid_dur = ffprobe_duration(sub_mp4)
    target_dur = audio_dur + 0.65
    out_seg = SEG_DIR / f"{seg_id}.mp4"

    if vid_dur < target_dur:
        pad = target_dur - vid_dur
        vf = f"tpad=stop_mode=clone:stop_duration={pad:.3f},fps=30,format=yuv420p"
    else:
        # Mildly speed up the video slightly so it finishes right with the narration
        pts_factor = target_dur / max(vid_dur, 0.1)
        vf = f"setpts={pts_factor:.5f}*PTS,fps=30,format=yuv420p"

    run_cmd([
        "ffmpeg", "-y", "-loglevel", "error",
        "-i", str(sub_mp4), "-i", str(audio_path),
        "-filter_complex", f"[0:v]{vf}[v];[1:a]adelay=250|250,apad=whole_dur={target_dur:.3f}[a]",
        "-map", "[v]", "-map", "[a]",
        "-t", f"{target_dur:.3f}",
        "-c:v", "libx264", "-preset", "medium", "-crf", "19",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        str(out_seg),
    ])
    return out_seg


def main() -> None:
    check_prereqs()
    for d in (RAW_DIR, SEG_DIR):
        if d.exists():
            shutil.rmtree(d)

    print("1/3 Synthesizing neural voiceover...")
    audio_map = asyncio.run(synthesize_all())
    total_audio = sum(d + 0.65 for _, d in audio_map.values())
    print(f"Estimated total video duration: {int(total_audio // 60)}:{int(total_audio % 60):02d}")

    print("2/3 Recording live browser scenes...")
    clips = record_clips()

    print("3/3 Assembling synced segments & final MP4...")
    concat_list = SEG_DIR / "concat.txt"
    seg_files: list[Path] = []
    for seg in SEGMENTS:
        apath, adur = audio_map[seg.id]
        sf = build_segment_mp4(seg.id, apath, adur, clips[seg.id])
        seg_files.append(sf)
        print(f"  Segment {seg.id} -> {ffprobe_duration(sf):.2f}s")

    concat_list.write_text("\n".join(f"file '{p.resolve()}'" for p in seg_files) + "\n")
    run_cmd([
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "concat", "-safe", "0", "-i", str(concat_list),
        "-c", "copy", "-movflags", "+faststart",
        str(OUT_VIDEO),
    ])
    final_dur = ffprobe_duration(OUT_VIDEO)
    size_mb = OUT_VIDEO.stat().st_size / (1024 * 1024)
    print(f"\nDone! Video saved to {OUT_VIDEO}")
    print(f"Duration: {int(final_dur // 60)}:{final_dur % 60:05.2f} ({final_dur:.2f}s), Size: {size_mb:.2f} MB")


if __name__ == "__main__":
    main()
