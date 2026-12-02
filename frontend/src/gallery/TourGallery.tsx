// Tour gallery: what the traveller sees after clicking a tour on the home page. Photos of every place the tour
// visits, the published tour text (never a price: prices only come from a quote in the chat), and a closing
// choice to book it with Mira or go back to the other tours.
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DestinationArt } from "../destinations";
import { galleryPhotos, type Photo } from "../photos";
import { TOURS } from "../tours";

interface TourPage {
  tour_id: string;
  title: string;
  category: string | null;
  duration: string | null;
  start: string | null;
  body: string;
  destinations: { slug: string; title: string; body: string | null }[];
}

// ---------------------------------------------------------------- tiny Markdown (headings, lists, bold)
function inline(text: string): ReactNode {
  return text.split(/(\*\*.+?\*\*|\*[^*\s][^*]*\*)/g).map((part, i) => (
    part.startsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong>
      : part.length > 2 && part.startsWith("*") ? <em key={i}>{part.slice(1, -1)}</em>
      : <Fragment key={i}>{part}</Fragment>));
}

type Block = { kind: "p" | "h"; text: string } | { kind: "ul"; items: string[] };

function blocks(md: string): Block[] {
  const out: Block[] = [];
  let para: string[] = [];
  const flush = () => { if (para.length) { out.push({ kind: "p", text: para.join(" ") }); para = []; } };
  for (const raw of md.split("\n")) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    if (/^# /.test(line)) { flush(); continue; } // the page title is already the hero
    const h = line.match(/^#{2,4}\s+(.*)/);
    const li = line.match(/^[-*]\s+(.*)/);
    if (h) { flush(); out.push({ kind: "h", text: h[1] }); }
    else if (li) {
      flush();
      const last = out[out.length - 1];
      if (last?.kind === "ul") last.items.push(li[1]); else out.push({ kind: "ul", items: [li[1]] });
    } else para.push(line);
  }
  flush();
  return out;
}

function Markdown({ blocks: bs }: { blocks: Block[] }) {
  return (
    <>
      {bs.map((b, i) =>
        b.kind === "h" ? <h3 key={i}>{inline(b.text)}</h3>
          : b.kind === "ul" ? <ul key={i}>{b.items.map((it, j) => <li key={j}>{inline(it)}</li>)}</ul>
          : <p key={i}>{inline(b.text)}</p>,
      )}
    </>
  );
}

// "Tours that visit: …" lines on destination pages are cross-links we don't need here.
const destBlurb = (body: string | null) => blocks((body ?? "").split("\n").filter((l) => !/^\*\*Tours that visit/i.test(l.trim())).join("\n"));

// ---------------------------------------------------------------- photo with illustration fallback
function Shot({ photo, slug, eager }: { photo?: Photo; slug: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!photo || failed) return <DestinationArt name={slug} />;
  return <img src={photo.src} alt={photo.alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} />;
}

const Credit = ({ p }: { p: Photo }) => (
  <>
    <a href={p.page} target="_blank" rel="noreferrer">{p.alt}</a> by {p.author},{" "}
    {p.licenseUrl ? <a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a> : p.license}, via Wikimedia Commons
  </>
);

// ---------------------------------------------------------------- lightbox
function Lightbox({ photos, index, onIndex, onClose }: { photos: Photo[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const p = photos[index];
  const go = useCallback((d: number) => onIndex((index + d + photos.length) % photos.length), [index, onIndex, photos.length]);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; prev?.focus?.(); };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <button ref={closeRef} className="lightbox__close" onClick={onClose} aria-label="Close photo viewer">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      {photos.length > 1 && (
        <button className="lightbox__nav lightbox__nav--prev" onClick={() => go(-1)} aria-label="Previous photo">
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
      )}
      <figure className="lightbox__figure">
        <img src={p.src} alt={p.alt} />
        <figcaption>
          <span className="lightbox__count">{index + 1} / {photos.length}</span>
          <span><Credit p={p} /></span>
        </figcaption>
      </figure>
      {photos.length > 1 && (
        <button className="lightbox__nav lightbox__nav--next" onClick={() => go(1)} aria-label="Next photo">
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- page
export function TourGallery({ tourId, onBook, onBack }: { tourId: string; onBook: (title: string) => void; onBack: () => void }) {
  const teaser = TOURS.find((t) => t.id === tourId);
  const [page, setPage] = useState<TourPage | null>(null);
  const [error, setError] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);

  useEffect(() => { window.scrollTo(0, 0); }, [tourId]);
  useEffect(() => {
    let live = true;
    setPage(null); setError(false);
    fetch(`/api/tours/${encodeURIComponent(tourId)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: TourPage) => { if (live) setPage(d); })
      .catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [tourId]);

  const title = page?.title ?? teaser?.title ?? "Tour";
  // Places in tour order; fall back to the home-page teaser while the page loads.
  const places = useMemo(() => page?.destinations
    ?? (teaser?.places.split(" · ").map((n) => ({ slug: n.toLowerCase().replace(/\s+/g, "-"), title: n, body: null })) ?? []), [page, teaser]);
  const heroSlug = teaser?.art ?? places[0]?.slug ?? "";
  // One flat list for the lightbox, so arrows move through every photo on the page.
  const sections = useMemo(() => {
    let n = 0;
    return places.map((d) => ({ ...d, photos: galleryPhotos(d.slug).map((p) => ({ p, i: n++ })) }));
  }, [places]);
  const flat = useMemo(() => sections.flatMap((s) => s.photos.map((x) => x.p)), [sections]);
  const heroPhoto = galleryPhotos(heroSlug)[0];

  const bodyBlocks = useMemo(() => blocks(page?.body ?? ""), [page]);
  const firstHeading = bodyBlocks.findIndex((b) => b.kind === "h");
  const intro = firstHeading === -1 ? bodyBlocks : bodyBlocks.slice(0, firstHeading);
  const details = firstHeading === -1 ? [] : bodyBlocks.slice(firstHeading);

  if (error && !teaser) {
    return (
      <main className="gallery" id="main">
        <div className="gallery__missing">
          <h1>We couldn't find that tour</h1>
          <button className="btn btn--primary" onClick={onBack}>See all tours</button>
        </div>
      </main>
    );
  }

  return (
    <main className="gallery" id="main">
      <header className="gallery-hero">
        <div className="gallery-hero__media"><Shot photo={heroPhoto} slug={heroSlug} eager /></div>
        <div className="gallery-hero__shade" aria-hidden="true" />
        <button className="gallery-hero__back" onClick={onBack}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
          All tours
        </button>
        <div className="gallery-hero__text">
          <p className="gallery-hero__eyebrow">
            {[page?.category ?? teaser?.category, page?.duration ?? teaser?.duration].filter(Boolean).join(" · ")}
          </p>
          <h1>{title}</h1>
          <p className="gallery-hero__places">{places.map((d) => d.title).join(" · ")}</p>
        </div>
      </header>

      <div className="gallery__wrap">
        {(intro.length > 0 || page?.start) && (
          <section className="gallery__intro">
            <Markdown blocks={intro} />
            {page?.start && <p className="gallery__start"><strong>Starts from:</strong> {page.start}</p>}
          </section>
        )}
        {!page && !error && <p className="gallery__loading" role="status">Loading the tour…</p>}

        {sections.map((d, si) => (
          <section key={d.slug} className="place" aria-labelledby={`place-${d.slug}`}>
            <div className="place__text">
              <span className="place__index">{String(si + 1).padStart(2, "0")}</span>
              <h2 id={`place-${d.slug}`}>{d.title}</h2>
              <Markdown blocks={destBlurb(d.body)} />
            </div>
            {d.photos.length > 0 ? (
              <ul className={`mosaic mosaic--${Math.min(d.photos.length, 5)}${si % 2 ? " mosaic--flip" : ""}`}>
                {d.photos.map(({ p, i }) => (
                  <li key={p.src}>
                    <button className="mosaic__tile" onClick={() => setViewer(i)} aria-label={`View larger: ${p.alt}`}>
                      <Shot photo={p} slug={d.slug} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mosaic mosaic--art"><DestinationArt name={d.slug} /></div>
            )}
          </section>
        ))}

        {details.length > 0 && (
          <section className="gallery__details" aria-labelledby="details-title">
            <h2 id="details-title">About this tour</h2>
            <Markdown blocks={details} />
          </section>
        )}

        <section className="book-cta" aria-labelledby="book-title">
          <div className="book-cta__media" aria-hidden="true">
            {sections.slice(0, 3).map((d) => <span key={d.slug}><Shot photo={d.photos[0]?.p} slug={d.slug} /></span>)}
          </div>
          <div className="book-cta__body">
            <h2 id="book-title">Would you like to book this tour?</h2>
            <p>Mira will ask who's travelling and when, then show the exact price from our rate sheet. Nothing is booked until you confirm.</p>
            <div className="book-cta__actions">
              <button className="btn btn--primary" onClick={() => onBook(title)}>
                Yes, book this tour
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </button>
              <button className="btn btn--ghost" onClick={onBack}>Not now, show other tours</button>
            </div>
          </div>
        </section>

        {flat.length > 0 && (
          <details className="credits gallery__credits">
            <summary>Photo credits</summary>
            <ul>{flat.map((p) => <li key={p.src}><Credit p={p} /></li>)}</ul>
          </details>
        )}
      </div>

      {viewer !== null && flat[viewer] && <Lightbox photos={flat} index={viewer} onIndex={setViewer} onClose={() => setViewer(null)} />}
    </main>
  );
}
