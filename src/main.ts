import './styles/main.css';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface FrameManifest {
  process: { count: number; width: number; height: number; pattern: string };
  jar: { count: number; width: number; height: number; pattern: string };
}

interface PackVariant {
  id: string;
  weight: string;
  price: string;
}

const CREAM_HEX = '#FFF3DF';
const RED_HEX = '#A8161A';

const PACKS: PackVariant[] = [
  { id: '100g', weight: '100 g', price: '₹149' },
  { id: '250g', weight: '250 g', price: '₹299' },
  { id: '500g', weight: '500 g', price: '₹549' },
];

const clamp = (v: number, min = 0, max = 1): number => Math.min(max, Math.max(min, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp(t), 3);
const assetUrl = (p: string): string => `${import.meta.env.BASE_URL}${p.replace(/^\/+/, '')}`;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function renderMangoTree(): string {
  // Reuses the exact realistic hero-banner mango sprites positioned over the tree's branches.
  // Each mango detaches on scroll and settles near the base of the trunk (groundPct ~ 85..89%).
  const treeMangoes = [
    {
      src: 'assets/mango-sprite-3.png',
      leftPct: 24,
      topPct: 43,
      groundPct: 81.5,
      driftX: -0.025,
      initRot: -4,
      fallRot: -26,
      delay: 0.0,
      duration: 0.84,
    },
    {
      src: 'assets/mango-sprite-2.png',
      leftPct: 34,
      topPct: 33,
      groundPct: 82.5,
      driftX: 0.02,
      initRot: -28,
      fallRot: 24,
      delay: 0.06,
      duration: 0.88,
    },
    {
      src: 'assets/mango-sprite-1.png',
      leftPct: 46,
      topPct: 27,
      groundPct: 80.5,
      driftX: -0.015,
      initRot: 112,
      fallRot: -22,
      delay: 0.03,
      duration: 0.92,
    },
    {
      src: 'assets/mango-sprite-3.png',
      leftPct: 58,
      topPct: 31,
      groundPct: 83.0,
      driftX: 0.025,
      initRot: 5,
      fallRot: 30,
      delay: 0.1,
      duration: 0.82,
    },
    {
      src: 'assets/mango-sprite-2.png',
      leftPct: 70,
      topPct: 42,
      groundPct: 81.5,
      driftX: -0.03,
      initRot: -24,
      fallRot: -28,
      delay: 0.14,
      duration: 0.78,
    },
    {
      src: 'assets/mango-sprite-3.png',
      leftPct: 29,
      topPct: 54,
      groundPct: 83.5,
      driftX: 0.03,
      initRot: 2,
      fallRot: 20,
      delay: 0.08,
      duration: 0.74,
    },
    {
      src: 'assets/mango-sprite-1.png',
      leftPct: 62,
      topPct: 50,
      groundPct: 82.0,
      driftX: -0.02,
      initRot: 118,
      fallRot: 26,
      delay: 0.17,
      duration: 0.72,
    },
  ];

  return `
    <div class="tree-visual-box" id="tree-visual-box">
      <div class="tree-ground-shadow" aria-hidden="true"></div>
      <img
        class="mango-tree-img"
        src="${assetUrl('assets/mango-tree.webp')}"
        alt="South Indian mango tree"
        loading="lazy"
      />
      ${treeMangoes
        .map(
          (m) => `
          <img
            class="tree-mango-sprite"
            src="${assetUrl(m.src)}"
            alt=""
            aria-hidden="true"
            loading="lazy"
            style="left: ${m.leftPct}%; top: ${m.topPct}%;"
            data-top-pct="${m.topPct}"
            data-ground-pct="${m.groundPct}"
            data-drift-x="${m.driftX}"
            data-init-rot="${m.initRot}"
            data-fall-rot="${m.fallRot}"
            data-delay="${m.delay}"
            data-duration="${m.duration}"
          />
        `
        )
        .join('')}
    </div>
  `;
}

function renderTemplate(): string {
  return `
    <nav class="site-nav theme-cream" id="site-nav" aria-label="Primary navigation">
      <a class="nav-logo" href="#intro" aria-label="Avakaya — Back to top">
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M19.2 6.8C19.5 4.4 20.8 2.8 22.8 2.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <path d="M20.3 6.2C23.5 3.8 27.9 4.4 29.6 7.4C26.4 9.5 22.4 8.9 20.3 6.2Z" fill="currentColor"/>
          <path d="M18.2 7.5C24.4 7.5 28.4 12.2 27.6 18.8C26.9 24.8 22.1 30.8 16.2 32.3C12.3 33.3 9.4 31.1 10.6 27.5C11.5 24.8 10.1 22.6 8.6 19.8C6.6 16.0 8.5 9.8 13.8 8.1C15.3 7.6 16.8 7.5 18.2 7.5Z" fill="currentColor"/>
        </svg>
      </a>

      <ul class="nav-links">
        <li><a href="#process">Our process</a></li>
        <li><a href="#shop">Shop</a></li>
        <li><a href="#contact">Contact</a></li>
      </ul>

      <div class="nav-cta-wrap">
        <a class="nav-order-btn" href="#shop">Order now</a>
      </div>
    </nav>

    <main>
      <!-- SECTION 1: INTRO & REEL HOOK (CREAM) -->
      <section class="intro-section" id="intro" aria-label="Intro">
        <div class="intro-stage">
          <canvas class="intro-canvas-bg" id="intro-canvas-bg" aria-hidden="true"></canvas>
          <div class="intro-title-layer">
            <h1 class="intro-title" id="intro-title">Mango Pickle</h1>
          </div>
          <canvas class="intro-canvas-fg" id="intro-canvas-fg" aria-hidden="true"></canvas>
        </div>

        <div class="intro-meta" id="intro-meta">
          <p class="intro-desc">
            Hand-cut raw mangoes,<br />
            pickled the South Indian way.
          </p>
          <p class="intro-location">
            <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M10 18.2C10 18.2 15.8 12.6 15.8 7.8C15.8 4.6 13.2 2 10 2C6.8 2 4.2 4.6 4.2 7.8C4.2 12.6 10 18.2 10 18.2Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
              <circle cx="10" cy="7.8" r="2.1" fill="currentColor"/>
            </svg>
            <span>Guntur, Andhra Pradesh.</span>
          </p>
        </div>

        <div class="scroll-cue" id="scroll-cue" aria-hidden="true">
          <span class="scroll-cue-label">Scroll</span>
          <span class="scroll-cue-line"></span>
        </div>
      </section>

      <!-- SECTION 2: HOW IT'S MADE (CHILLI RED, PINNED SCROLL) -->
      <section class="process-section" id="process" aria-label="How it's made">
        <div class="process-sticky">
          <header class="process-header">
            <span class="eyebrow">How it’s made</span>
            <h2 class="process-heading">Three steps from tree to oil</h2>
          </header>

          <div class="process-canvas-stage">
            <canvas class="process-canvas" id="process-canvas" aria-label="Raw mangoes leaping, sliced mid-air into cubes, and coated in Guntur chilli, salt, mustard seeds and sesame oil"></canvas>
          </div>

          <div class="step-indicator" id="step-indicator" aria-label="Craft steps">
            <div class="step-track-wrap">
              <div class="step-rail" aria-hidden="true">
                <div class="step-rail-fill" id="step-rail-fill"></div>
              </div>

              <div class="step-node is-active" data-step="0">
                <div class="step-icon-circle" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M13 5C13.3 3.3 14.3 2.2 15.8 1.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                    <path d="M13.8 4.6C16.2 3.1 19 3.6 20 5.6C17.8 7 15.2 6.5 13.8 4.6Z" fill="currentColor"/>
                    <path d="M12.5 5.6C16.8 5.6 19.6 8.9 19 13.5C18.5 17.6 15.2 21.7 11.1 22.6C8.4 23.2 6.5 21.7 7.3 19.3C7.9 17.4 7 15.9 5.9 14C4.5 11.4 5.9 7.1 9.5 6C10.5 5.7 11.5 5.6 12.5 5.6Z" stroke="currentColor" stroke-width="1.7" fill="none"/>
                  </svg>
                </div>
                <span class="step-caption">Picked green</span>
              </div>

              <div class="step-node" data-step="1">
                <div class="step-icon-circle" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M4 18.5L14.8 4.2C16.2 5.4 17.3 7.2 17.5 9.2C17.7 11.2 16.5 13.1 14.7 14.3L11.2 16.5L7.6 20.5C6.8 21.3 5.5 21.3 4.7 20.5L3.8 19.6C3.5 19.3 3.6 18.8 4 18.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
                    <path d="M11 16.4L14.5 19.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
                  </svg>
                </div>
                <span class="step-caption">Cut fresh</span>
              </div>

              <div class="step-node" data-step="2">
                <div class="step-icon-circle" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M15.6 5.2C16.3 3.4 17.8 2.4 19.6 2.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                    <path d="M14.2 5.8C16.6 5.4 18.5 7.4 17.9 9.8C16.8 14.3 12.6 19.2 6.8 21.2C4.7 21.9 3.4 20.4 4.8 18.8C7.8 15.3 9.7 12.2 10.6 8.6C11.1 6.7 12.4 6.1 14.2 5.8Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
                  </svg>
                </div>
                <span class="step-caption">Spiced and oiled</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 3: PRODUCT & ORDER (CHILLI RED, PINNED) -->
      <section class="shop-section" id="shop" aria-label="Product and order">
        <div class="shop-sticky">
          <div class="shop-visual">
            <div class="hanging-mango-wrap" id="hanging-mango" aria-hidden="true">
              <img class="hanging-mango-img" src="${assetUrl('assets/hanging-mango.png')}" alt="" loading="lazy" />
            </div>
            <canvas class="jar-canvas" id="jar-canvas" aria-label="Glass jar filling with oily red raw mango pickle and sealing with a gold lid"></canvas>
          </div>

          <div class="order-block">
            <span class="eyebrow">Small-batch Avakaya</span>
            <h2 class="order-title">Guntur Raw Mango Pickle</h2>
            <p class="order-desc">
              Crisp skin-on green mangoes cured in sun-dried Guntur chilli, crushed mustard, sea salt, and cold-pressed sesame oil.
            </p>

            <div class="size-cards" role="group" aria-label="Select jar weight">
              ${PACKS.map(
                (pack, i) => `
                  <button
                    type="button"
                    class="size-card${i === 1 ? ' is-selected' : ''}"
                    data-pack="${pack.id}"
                    data-weight="${pack.weight}"
                    aria-pressed="${i === 1 ? 'true' : 'false'}"
                  >
                    <span class="size-badge" aria-hidden="true"></span>
                    <span class="size-weight">${pack.weight}</span>
                    <span class="size-price">${pack.price}</span>
                  </button>
                `
              ).join('')}
            </div>

            <div class="order-controls">
              <div class="qty-stepper" aria-label="Quantity">
                <button type="button" class="qty-btn" id="qty-minus" aria-label="Decrease quantity">−</button>
                <span class="qty-value" id="qty-value" aria-live="polite">01</span>
                <button type="button" class="qty-btn" id="qty-plus" aria-label="Increase quantity">+</button>
              </div>

              <button type="button" class="order-submit-btn" id="order-submit-btn">Order now</button>
            </div>

            <p class="order-toast" id="order-toast" role="status" aria-live="polite"></p>
          </div>
        </div>
      </section>

      <!-- SECTION 4: MANGO TREE & INQUIRY FORM (CHILLI RED) -->
      <section class="inquiry-section" id="inquiry" aria-label="Mango Tree and Inquiry Form">
        <div class="inquiry-inner">
          <div class="tree-stage">
            ${renderMangoTree()}
          </div>

          <div class="inquiry-form-card" id="inquiry-form-card">
            <span class="eyebrow">Orchard to Kitchen</span>
            <h2 class="inquiry-heading">Bulk &amp; Batch Inquiries</h2>
            <p class="inquiry-sub">
              Planning festive gifting, wholesale crates, or custom spice batches? Write to our Guntur kitchen.
            </p>

            <form class="inquiry-form" id="inquiry-form" novalidate>
              <div class="inquiry-row">
                <div class="inquiry-field" data-field="name">
                  <label for="inq-name">Name</label>
                  <input id="inq-name" name="name" type="text" placeholder="Your full name" autocomplete="name" required />
                </div>
                <div class="inquiry-field" data-field="phone">
                  <label for="inq-phone">Phone</label>
                  <input id="inq-phone" name="phone" type="tel" placeholder="+91 98765 43210" autocomplete="tel" required />
                </div>
              </div>

              <div class="inquiry-field" data-field="email">
                <label for="inq-email">Email</label>
                <input id="inq-email" name="email" type="email" placeholder="you@example.com" autocomplete="email" required />
              </div>

              <div class="inquiry-field" data-field="message">
                <label for="inq-message">Message</label>
                <textarea id="inq-message" name="message" rows="3" placeholder="Tell us your pack size, quantity, or delivery city..." required></textarea>
              </div>

              <button type="submit" class="order-submit-btn inquiry-submit-btn">Send inquiry</button>
              <p class="inquiry-status" id="inquiry-status" role="status" aria-live="polite"></p>
            </form>
          </div>
        </div>
      </section>
    </main>

    <!-- FOOTER / CONTACT (WARM CREAM) -->
    <footer class="site-footer" id="contact">
      <div class="footer-inner">
        <div>
          <h2 class="footer-brand-title">Guntur Avakaya</h2>
          <p class="footer-copy">
            Seasonal small-batch raw mango pickle crafted once a year when the first summer mangoes turn firm and tart.
          </p>
        </div>

        <div>
          <p class="footer-col-label">Kitchen &amp; Dispatch</p>
          <ul class="footer-list">
            <li>Brodipet, Guntur 522002</li>
            <li>Andhra Pradesh, India</li>
            <li><a href="mailto:hello@gunturavakaya.in">hello@gunturavakaya.in</a></li>
            <li><a href="tel:+918632004411">+91 863 200 4411</a></li>
          </ul>
        </div>

        <div>
          <p class="footer-col-label">Explore</p>
          <ul class="footer-list">
            <li><a href="#process">Our process</a></li>
            <li><a href="#shop">Shop jars</a></li>
            <li><a href="#intro">Back to top</a></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <span>Guntur, Andhra Pradesh</span>
        <span>Small-batch raw mango pickle</span>
      </div>
    </footer>

    <img
      class="scroll-fall-mango"
      id="scroll-fall-mango"
      src="${assetUrl('assets/mango-sprite-2.png')}"
      alt=""
      aria-hidden="true"
    />
  `;
}

/**
 * Resize canvas cleanly for devicePixelRatio while keeping logical CSS dimensions.
 */
function syncCanvasSize(canvas: HTMLCanvasElement): { w: number; h: number; dpr: number } {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(rect.width * dpr));
  const h = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return { w, h, dpr };
}

/**
 * Draw image centered & contained inside canvas (no cropping, seamless backdrop fills edges),
 * returning the drawn destination rectangle for aligned overlays.
 */
function drawSeamlessContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cw: number,
  ch: number,
  bgColor: string,
  extraScale = 1,
  offsetYRatio = 0
): { dx: number; dy: number; dw: number; dh: number } {
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, cw, ch);

  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasAspect = cw / Math.max(1, ch);

  let dw: number;
  let dh: number;
  if (canvasAspect > imgAspect) {
    dh = ch * extraScale;
    dw = dh * imgAspect;
  } else {
    dw = cw * extraScale;
    dh = dw / imgAspect;
  }

  const dx = (cw - dw) * 0.5;
  const dy = (ch - dh) * 0.5 + ch * offsetYRatio;
  ctx.drawImage(img, dx, dy, dw, dh);
  return { dx, dy, dw, dh };
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cw: number,
  ch: number,
  extraScale = 1
): void {
  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasAspect = cw / Math.max(1, ch);

  let dw: number;
  let dh: number;
  if (canvasAspect > imgAspect) {
    dw = cw * extraScale;
    dh = dw / imgAspect;
  } else {
    dh = ch * extraScale;
    dw = dh * imgAspect;
  }
  const dx = (cw - dw) * 0.5;
  const dy = (ch - dh) * 0.5;
  ctx.drawImage(img, dx, dy, dw, dh);
}

/**
 * Compute normalized scroll progress [0, 1] inside a tall sticky section.
 */
function getStickyProgress(section: HTMLElement): number {
  const rect = section.getBoundingClientRect();
  const totalTravel = Math.max(1, section.offsetHeight - window.innerHeight);
  return clamp(-rect.top / totalTravel, 0, 1);
}

async function init(): Promise<void> {
  const app = document.getElementById('app');
  if (!app) return;
  app.innerHTML = renderTemplate();

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const nav = document.getElementById('site-nav') as HTMLElement;
  const introSection = document.getElementById('intro') as HTMLElement;
  const introBgCanvas = document.getElementById('intro-canvas-bg') as HTMLCanvasElement;
  const introFgCanvas = document.getElementById('intro-canvas-fg') as HTMLCanvasElement;
  const introTitle = document.getElementById('intro-title') as HTMLElement;
  const introMeta = document.getElementById('intro-meta') as HTMLElement;
  const scrollCue = document.getElementById('scroll-cue') as HTMLElement;

  const processSection = document.getElementById('process') as HTMLElement;
  const processCanvas = document.getElementById('process-canvas') as HTMLCanvasElement;
  const stepRailFill = document.getElementById('step-rail-fill') as HTMLElement;
  const stepNodes = Array.from(document.querySelectorAll<HTMLElement>('.step-node'));

  const shopSection = document.getElementById('shop') as HTMLElement;
  const jarCanvas = document.getElementById('jar-canvas') as HTMLCanvasElement;
  const hangingMango = document.getElementById('hanging-mango') as HTMLElement;
  const contactFooter = document.getElementById('contact') as HTMLElement;

  const bgCtx = introBgCanvas.getContext('2d')!;
  const fgCtx = introFgCanvas.getContext('2d')!;
  const processCtx = processCanvas.getContext('2d')!;
  const jarCtx = jarCanvas.getContext('2d')!;

  // Lock scroll during intro unless reduced motion is enabled
  if (!reducedMotion) {
    document.documentElement.classList.add('intro-locked');
    document.body.classList.add('intro-locked');
    window.scrollTo(0, 0);
  }

  // Load ONLY intro assets first so initial screen is fast
  const [
    crateCloseup,
    crateEmpty,
    crateFilled,
    crateFrontRim,
    crateFilledFg,
    mango1,
    mango2,
    mango3,
  ] = await Promise.all([
    loadImage(assetUrl('assets/crate-closeup.webp')),
    loadImage(assetUrl('assets/crate-empty.webp')),
    loadImage(assetUrl('assets/crate-filled.webp')),
    loadImage(assetUrl('assets/crate-front-rim.png')),
    loadImage(assetUrl('assets/crate-filled-fg.png')),
    loadImage(assetUrl('assets/mango-sprite-1.png')),
    loadImage(assetUrl('assets/mango-sprite-2.png')),
    loadImage(assetUrl('assets/mango-sprite-3.png')),
  ]);

  const mangoSprites = [mango1, mango2, mango3];

  // Dropping mango choreography into the crate (normalized 0..1 coordinates inside crate rect)
  interface DroppingMango {
    spriteIdx: number;
    targetX: number; // fraction of 1280
    targetY: number; // fraction of 720
    startDelay: number; // seconds
    scale: number;
    rot: number;
  }

  const droppingMangoes: DroppingMango[] = [
    { spriteIdx: 0, targetX: 0.37, targetY: 0.34, startDelay: 0.92, scale: 0.16, rot: -0.25 },
    { spriteIdx: 1, targetX: 0.50, targetY: 0.31, startDelay: 1.02, scale: 0.17, rot: 0.18 },
    { spriteIdx: 2, targetX: 0.63, targetY: 0.34, startDelay: 1.12, scale: 0.16, rot: 0.34 },
    { spriteIdx: 2, targetX: 0.43, targetY: 0.28, startDelay: 1.24, scale: 0.165, rot: -0.4 },
    { spriteIdx: 0, targetX: 0.57, targetY: 0.28, startDelay: 1.34, scale: 0.165, rot: 0.22 },
    { spriteIdx: 1, targetX: 0.49, targetY: 0.24, startDelay: 1.44, scale: 0.17, rot: -0.12 },
  ];

  // Bounce curve: falls from above into targetY with gravity + single crisp physical rebound
  function computeDropY(elapsed: number, dropDuration: number): number {
    const t = clamp(elapsed / dropDuration);
    if (t < 0.72) {
      const f = t / 0.72;
      return f * f; // accelerating gravity drop (0 -> 1)
    }
    // Physical rebound & settle (1 -> 0.88 -> 1)
    const b = (t - 0.72) / 0.28;
    return 1 - Math.sin(b * Math.PI) * 0.11 * (1 - b * 0.4);
  }

  /**
   * Keep the crate positioned slightly lower in the banner across all viewports
   * so the "Mango Pickle" title sits clearly above it with a comfortable gap.
   */
  function getIntroCrateLayout(cw: number, ch: number): { scale: number; offsetYRatio: number } {
    const cssW = cw / Math.max(1, window.devicePixelRatio || 1);
    const cssH = ch / Math.max(1, window.devicePixelRatio || 1);
    if (cssH <= 540) {
      return { scale: 0.72, offsetYRatio: 0.14 };
    }
    if (cssW <= 640) {
      return { scale: 0.98, offsetYRatio: 0.08 };
    }
    if (cssW <= 1024) {
      return { scale: 0.86, offsetYRatio: 0.12 };
    }
    return { scale: 0.78, offsetYRatio: 0.14 };
  }

  // Draw final settled state of intro
  function drawIntroFinal(): void {
    const { w, h } = syncCanvasSize(introBgCanvas);
    syncCanvasSize(introFgCanvas);
    const { scale, offsetYRatio } = getIntroCrateLayout(w, h);
    const rect = drawSeamlessContain(bgCtx, crateFilled, w, h, CREAM_HEX, scale, offsetYRatio);
    fgCtx.clearRect(0, 0, w, h);
    fgCtx.drawImage(crateFilledFg, rect.dx, rect.dy, rect.dw, rect.dh);
  }

  // Later scenes state (lazy loaded AFTER intro completes)
  let processFrames: HTMLImageElement[] = [];
  let jarFrames: HTMLImageElement[] = [];
  let lenis: Lenis | null = null;
  let lastRenderedProcessIdx = -1;
  let lastRenderedJarIdx = -1;

  function renderFrameToCanvas(
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    frames: HTMLImageElement[],
    progress: number,
    bgColor: string,
    lastIdx: number,
    force = false
  ): number {
    if (frames.length === 0) return lastIdx;
    const idx = clamp(Math.round(progress * (frames.length - 1)), 0, frames.length - 1);
    if (!force && idx === lastIdx) return idx;
    const img = frames[idx];
    if (!img || !img.complete || img.naturalWidth === 0) return lastIdx;
    const { w, h } = syncCanvasSize(canvas);
    drawSeamlessContain(ctx, img, w, h, bgColor);
    return idx;
  }

  function updateStepIndicator(p: number): void {
    // 3 nodes positioned at 0%, 50%, 100% along the rail
    stepRailFill.style.width = `${(clamp(p) * 100).toFixed(2)}%`;

    let activeStep = 0;
    if (p >= 0.60) activeStep = 2;
    else if (p >= 0.31) activeStep = 1;

    stepNodes.forEach((node, index) => {
      node.classList.toggle('is-active', index === activeStep);
      node.classList.toggle('is-passed', index < activeStep);
    });
  }

  // Navigation hide/show on scroll + cream/red flip
  let lastScrollY = window.scrollY;
  function updateNavAndScroll(forceRender = false): void {
    const scrollY = window.scrollY;
    const delta = scrollY - lastScrollY;
    if (scrollY < 40) {
      nav.classList.remove('is-hidden');
    } else if (delta > 6) {
      nav.classList.add('is-hidden');
    } else if (delta < -6) {
      nav.classList.remove('is-hidden');
    }
    lastScrollY = scrollY;

    // Flip nav palette based on section under the navbar midpoint
    const probeY = 44;
    const introRect = introSection.getBoundingClientRect();
    const footerRect = contactFooter.getBoundingClientRect();
    const overCream = introRect.bottom > probeY || footerRect.top <= probeY;
    nav.classList.toggle('theme-cream', overCream);
    nav.classList.toggle('theme-red', !overCream);

    // Scrub Section 2 & Section 3 purely as a function of scroll position
    if (reducedMotion) {
      lastRenderedProcessIdx = renderFrameToCanvas(
        processCtx,
        processCanvas,
        processFrames,
        1,
        RED_HEX,
        lastRenderedProcessIdx,
        forceRender
      );
      updateStepIndicator(1);
      lastRenderedJarIdx = renderFrameToCanvas(
        jarCtx,
        jarCanvas,
        jarFrames,
        1,
        RED_HEX,
        lastRenderedJarIdx,
        forceRender
      );
      return;
    }

    const pProcess = getStickyProgress(processSection);
    lastRenderedProcessIdx = renderFrameToCanvas(
      processCtx,
      processCanvas,
      processFrames,
      pProcess,
      RED_HEX,
      lastRenderedProcessIdx,
      forceRender
    );
    updateStepIndicator(pProcess);

    const pShop = getStickyProgress(shopSection);
    lastRenderedJarIdx = renderFrameToCanvas(
      jarCtx,
      jarCanvas,
      jarFrames,
      pShop,
      RED_HEX,
      lastRenderedJarIdx,
      forceRender
    );
  }

  async function loadLaterScenes(): Promise<void> {
    try {
      const res = await fetch(assetUrl('frames/manifest.json'));
      const manifest = (await res.json()) as FrameManifest;

      const buildUrls = (pattern: string, count: number): string[] =>
        Array.from({ length: count }, (_, i) =>
          assetUrl(pattern.replace('{index}', String(i).padStart(4, '0')))
        );

      const processUrls = buildUrls(manifest.process.pattern, manifest.process.count);
      const jarUrls = buildUrls(manifest.jar.pattern, manifest.jar.count);

      // Load key anchor frames first so scrubbing responds immediately, then fill all intermediate frames
      processFrames = new Array(processUrls.length);
      jarFrames = new Array(jarUrls.length);

      const loadBatch = async (
        urls: string[],
        target: HTMLImageElement[],
        onAnyLoaded: () => void
      ): Promise<void> => {
        // Load every 4th frame first for instant scrubbing readiness
        const priorityIndices: number[] = [];
        const restIndices: number[] = [];
        for (let i = 0; i < urls.length; i++) {
          if (i === 0 || i === urls.length - 1 || i % 4 === 0) priorityIndices.push(i);
          else restIndices.push(i);
        }

        const runQueue = async (indices: number[], concurrency: number) => {
          let cursor = 0;
          const worker = async () => {
            while (cursor < indices.length) {
              const idx = indices[cursor++];
              try {
                target[idx] = await loadImage(urls[idx]);
                if (idx === 0 || idx === urls.length - 1) onAnyLoaded();
              } catch {
                // Keep resilient if a frame fails
              }
            }
          };
          await Promise.all(Array.from({ length: concurrency }, worker));
        };

        await runQueue(priorityIndices, 6);
        onAnyLoaded();
        await runQueue(restIndices, 6);
        onAnyLoaded();
      };

      await Promise.all([
        loadBatch(processUrls, processFrames, () => updateNavAndScroll(true)),
        loadBatch(jarUrls, jarFrames, () => updateNavAndScroll(true)),
      ]);
    } catch (err) {
      console.error('Failed to load scene frame manifest:', err);
    }
  }

  function setupInquiryScrollAnimations(): void {
    const inquirySection = document.getElementById('inquiry');
    const treeBox = document.getElementById('tree-visual-box');
    const formCard = document.getElementById('inquiry-form-card');
    const mangoes = Array.from(document.querySelectorAll<HTMLImageElement>('.tree-mango-sprite'));
    if (!inquirySection || !treeBox || !formCard || mangoes.length === 0) return;

    // Place each realistic mango at its starting branch orientation
    mangoes.forEach((m) => {
      const initRot = Number(m.dataset.initRot || 0);
      gsap.set(m, { x: 0, y: 0, rotation: initRot, force3D: true });
    });

    if (reducedMotion) {
      // Respect reduced motion: settle mangoes on the ground near the tree base and show form immediately
      mangoes.forEach((m) => {
        const topPct = Number(m.dataset.topPct || 40);
        const groundPct = Number(m.dataset.groundPct || 87);
        const driftX = Number(m.dataset.driftX || 0);
        const initRot = Number(m.dataset.initRot || 0);
        const fallRot = Number(m.dataset.fallRot || 0);
        gsap.set(m, {
          x: driftX * treeBox.clientWidth,
          y: ((groundPct - topPct) / 100) * treeBox.clientHeight,
          rotation: initRot + fallRot,
          force3D: true,
        });
      });
      gsap.set(formCard, { y: 0, opacity: 1 });
      return;
    }

    // Scrubbed mango drop: detaches from tree branches and settles near the base of the tree
    const treeTl = gsap.timeline({
      scrollTrigger: {
        trigger: inquirySection,
        start: 'top 65%',
        end: 'bottom 92%',
        scrub: 0.65,
        invalidateOnRefresh: true,
      },
    });

    mangoes.forEach((m) => {
      const topPct = Number(m.dataset.topPct || 40);
      const groundPct = Number(m.dataset.groundPct || 87);
      const driftX = Number(m.dataset.driftX || 0);
      const initRot = Number(m.dataset.initRot || 0);
      const fallRot = Number(m.dataset.fallRot || 0);
      const delay = Number(m.dataset.delay || 0);
      const duration = Number(m.dataset.duration || 0.84);

      treeTl.to(
        m,
        {
          x: () => driftX * treeBox.clientWidth,
          y: () => ((groundPct - topPct) / 100) * treeBox.clientHeight,
          rotation: initRot + fallRot,
          ease: 'power1.in',
          duration,
          force3D: true,
        },
        delay
      );
    });

    // Inquiry form slides up smoothly from bottom to top with fade-in
    gsap.fromTo(
      formCard,
      { y: 48, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.85,
        ease: 'power3.out',
        force3D: true,
        scrollTrigger: {
          trigger: inquirySection,
          start: 'top 76%',
          toggleActions: 'play none none reverse',
        },
      }
    );
  }

  /**
   * Single realistic mango that emerges from the hero crate as scrolling begins,
   * sways and rotates naturally through the page (GSAP ScrollTrigger scrub: 1),
   * and settles on the right side of the footer with a soft landing bounce.
   */
  function setupPageFallingMango(): void {
    const fallMango = document.getElementById('scroll-fall-mango') as HTMLImageElement | null;
    if (!fallMango) return;

    if (reducedMotion) {
      // Static placement inside footer under prefers-reduced-motion
      contactFooter.appendChild(fallMango);
      return;
    }

    const getMetrics = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mangoW = fallMango.getBoundingClientRect().width || (vw <= 768 ? 50 : 68);
      const mangoH = mangoW * 1.29;
      const { offsetYRatio } = getIntroCrateLayout(vw, vh);

      const startX = (vw - mangoW) * 0.5;
      const startY = vh * (0.5 + offsetYRatio) - mangoH * 0.35;

      const footerInnerRight =
        vw > 1280 ? (vw + 1280) * 0.5 - 56 : vw - Math.min(56, Math.max(20, vw * 0.04));
      const endX = Math.max(16, footerInnerRight - mangoW - (vw > 900 ? 18 : 4));
      const footerH = contactFooter.offsetHeight || vh * 0.52;
      const endY = vh - Math.min(footerH * 0.34, 148) - mangoH * 0.55;
      const swayAmp = vw <= 640 ? 18 : 34;

      return { startX, startY, endX, endY, swayAmp };
    };

    const initial = getMetrics();
    gsap.set(fallMango, {
      x: initial.startX,
      y: initial.startY,
      rotation: -24,
      scale: 0.72,
      opacity: 0,
      force3D: true,
    });

    const pageFallTl = gsap.timeline({
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight),
        scrub: 1,
        invalidateOnRefresh: true,
      },
    });

    pageFallTl
      .to(fallMango, {
        x: () => getMetrics().startX,
        y: () => getMetrics().startY - 26,
        opacity: 1,
        scale: 1,
        rotation: -14,
        duration: 0.05,
        ease: 'power2.out',
        force3D: true,
      })
      .to(fallMango, {
        x: () => {
          const m = getMetrics();
          return lerp(m.startX, m.endX, 0.22) + m.swayAmp;
        },
        y: () => {
          const m = getMetrics();
          return lerp(m.startY, m.endY, 0.24);
        },
        rotation: 12,
        duration: 0.20,
        ease: 'sine.inOut',
        force3D: true,
      })
      .to(fallMango, {
        x: () => {
          const m = getMetrics();
          return lerp(m.startX, m.endX, 0.46) - m.swayAmp * 0.85;
        },
        y: () => {
          const m = getMetrics();
          return lerp(m.startY, m.endY, 0.48);
        },
        rotation: -16,
        duration: 0.23,
        ease: 'sine.inOut',
        force3D: true,
      })
      .to(fallMango, {
        x: () => {
          const m = getMetrics();
          return lerp(m.startX, m.endX, 0.72) + m.swayAmp * 0.75;
        },
        y: () => {
          const m = getMetrics();
          return lerp(m.startY, m.endY, 0.72);
        },
        rotation: 14,
        duration: 0.22,
        ease: 'sine.inOut',
        force3D: true,
      })
      .to(fallMango, {
        x: () => getMetrics().endX,
        y: () => getMetrics().endY,
        rotation: -6,
        duration: 0.21,
        ease: 'power2.in',
        force3D: true,
      })
      .to(fallMango, {
        x: () => getMetrics().endX,
        y: () => getMetrics().endY - 12,
        rotation: 2,
        duration: 0.05,
        ease: 'power1.out',
        force3D: true,
      })
      .to(fallMango, {
        x: () => getMetrics().endX,
        y: () => getMetrics().endY,
        rotation: 8,
        duration: 0.04,
        ease: 'power2.in',
        force3D: true,
      });
  }

  function unlockScrollAndStartLenis(): void {
    document.documentElement.classList.remove('intro-locked');
    document.body.classList.remove('intro-locked');
    introMeta.classList.add('is-visible');
    scrollCue.classList.add('is-visible');

    if (!reducedMotion && !lenis) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });

      lenis.on('scroll', () => {
        ScrollTrigger.update();
        updateNavAndScroll();
      });

      // Keep Lenis and GSAP ScrollTrigger locked to the same 60fps ticker
      gsap.ticker.add((time) => {
        lenis?.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    }

    setupInquiryScrollAnimations();
    setupPageFallingMango();
    ScrollTrigger.refresh();

    // Load Section 2 & Section 3 frames only AFTER intro completes
    void loadLaterScenes();
  }

  // Run Intro Choreography (plays once on load)
  if (reducedMotion) {
    drawIntroFinal();
    introTitle.style.opacity = '1';
    introTitle.style.transform = 'translate3d(0, 0, 0)';
    unlockScrollAndStartLenis();
  } else {
    const INTRO_DURATION_MS = 2850;
    const startTime = performance.now();
    let introDone = false;

    const tickIntro = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      const { w, h } = syncCanvasSize(introBgCanvas);
      syncCanvasSize(introFgCanvas);
      const { scale: targetScale, offsetYRatio } = getIntroCrateLayout(w, h);

      // 1. Close-up slotted crate pulls back to empty crate on cream (0.0s -> 1.05s)
      if (elapsedSec < 1.12) {
        const pullT = easeOutCubic(elapsedSec / 1.05);
        const closeupAlpha = 1 - smoothstep(0.32, 0.92, elapsedSec);

        // Draw empty crate scaling down smoothly into its slightly lower resting spot
        const crateScale = lerp(1.32, targetScale, pullT);
        const crateOffset = lerp(0.04, offsetYRatio, pullT);
        drawSeamlessContain(bgCtx, crateEmpty, w, h, CREAM_HEX, crateScale, crateOffset);

        if (closeupAlpha > 0.01) {
          bgCtx.save();
          bgCtx.globalAlpha = closeupAlpha;
          drawCover(bgCtx, crateCloseup, w, h, lerp(1.18, 0.96, pullT));
          bgCtx.restore();
        }
      } else {
        // After pull-back: base crate transitions smoothly from empty -> filled
        const settleMix = smoothstep(1.95, 2.30, elapsedSec);
        const rect = drawSeamlessContain(bgCtx, crateEmpty, w, h, CREAM_HEX, targetScale, offsetYRatio);
        if (settleMix > 0.01) {
          bgCtx.save();
          bgCtx.globalAlpha = settleMix;
          bgCtx.drawImage(crateFilled, rect.dx, rect.dy, rect.dw, rect.dh);
          bgCtx.restore();
        }

        // Foreground layer: dropping mangoes behind the front crate rim!
        fgCtx.clearRect(0, 0, w, h);

        if (settleMix < 0.99) {
          for (const m of droppingMangoes) {
            const dropElapsed = elapsedSec - m.startDelay;
            if (dropElapsed <= 0) continue;
            const dropT = computeDropY(dropElapsed, 0.62);
            const sp = mangoSprites[m.spriteIdx];
            const px = rect.dx + m.targetX * rect.dw;
            const startY = -rect.dh * 0.22;
            const endY = rect.dy + m.targetY * rect.dh;
            const py = lerp(startY, endY, dropT);
            const size = rect.dw * m.scale;
            const aspect = sp.naturalHeight / Math.max(1, sp.naturalWidth);

            fgCtx.save();
            fgCtx.globalAlpha = 1 - settleMix;
            fgCtx.translate(px, py);
            fgCtx.rotate(m.rot + (1 - clamp(dropElapsed / 0.62)) * 0.25);
            fgCtx.drawImage(sp, -size * 0.5, -size * aspect * 0.5, size, size * aspect);
            fgCtx.restore();
          }

          // Front crate slotted wall occludes lower half of falling mangoes
          fgCtx.save();
          fgCtx.globalAlpha = 1 - settleMix;
          fgCtx.drawImage(crateFrontRim, rect.dx, rect.dy, rect.dw, rect.dh);
          fgCtx.restore();
        }

        if (settleMix > 0.01) {
          fgCtx.save();
          fgCtx.globalAlpha = settleMix;
          fgCtx.drawImage(crateFilledFg, rect.dx, rect.dy, rect.dw, rect.dh);
          fgCtx.restore();
        }
      }

      // 3. Smooth fade + slide-up for "Mango Pickle" title right above the crate after mangoes land (1.98s -> 2.80s)
      const titleT = easeOutCubic(clamp((elapsedSec - 1.98) / 0.82));
      introTitle.style.opacity = `${clamp(titleT * 1.25).toFixed(3)}`;
      introTitle.style.transform = `translate3d(0, ${lerp(32, 0, titleT).toFixed(2)}px, 0)`;

      if (now - startTime < INTRO_DURATION_MS) {
        requestAnimationFrame(tickIntro);
      } else if (!introDone) {
        introDone = true;
        drawIntroFinal();
        introTitle.style.opacity = '1';
        introTitle.style.transform = 'translate3d(0, 0, 0)';
        unlockScrollAndStartLenis();
      }
    };

    requestAnimationFrame(tickIntro);
  }

  // Hanging mango gentle pendulum sway (Section 3)
  if (!reducedMotion) {
    const tickSway = (now: number) => {
      const t = now * 0.001;
      const angle = Math.sin(t * 1.25) * 2.4 + Math.sin(t * 0.53) * 0.9;
      hangingMango.style.transform = `rotate(${angle.toFixed(2)}deg)`;
      requestAnimationFrame(tickSway);
    };
    requestAnimationFrame(tickSway);
  }

  // Smooth anchor scrolling via Lenis (or native fallback)
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const id = anchor.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id) as HTMLElement | null;
      if (!target) return;
      e.preventDefault();

      if (document.body.classList.contains('intro-locked')) return;

      // For pinned sections (#process, #shop), scroll slightly inside so first/interactive state shows cleanly
      const extraOffset = id === '#shop' ? window.innerHeight * 1.35 : 0;
      const targetTop = target.getBoundingClientRect().top + window.scrollY + extraOffset;

      if (lenis) {
        lenis.scrollTo(targetTop, { duration: 1.25 });
      } else {
        window.scrollTo({ top: targetTop, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    });
  });

  // Order block interactivity (Size cards + Quantity stepper + Order confirmation)
  let selectedPack = PACKS[1];
  let quantity = 1;

  const sizeButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.size-card'));
  const qtyMinus = document.getElementById('qty-minus') as HTMLButtonElement;
  const qtyPlus = document.getElementById('qty-plus') as HTMLButtonElement;
  const qtyValueEl = document.getElementById('qty-value') as HTMLElement;
  const orderSubmitBtn = document.getElementById('order-submit-btn') as HTMLButtonElement;
  const orderToast = document.getElementById('order-toast') as HTMLElement;
  let toastTimer: number | undefined;

  const updateQtyDisplay = () => {
    qtyValueEl.textContent = String(quantity).padStart(2, '0');
  };

  sizeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const packId = btn.dataset.pack;
      const found = PACKS.find((p) => p.id === packId);
      if (!found) return;
      selectedPack = found;
      sizeButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-selected', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    });
  });

  qtyMinus.addEventListener('click', () => {
    quantity = Math.max(1, quantity - 1);
    updateQtyDisplay();
  });

  qtyPlus.addEventListener('click', () => {
    quantity = Math.min(24, quantity + 1);
    updateQtyDisplay();
  });

  orderSubmitBtn.addEventListener('click', () => {
    const qtyLabel = String(quantity).padStart(2, '0');
    orderToast.textContent = `Reserved ${qtyLabel} × ${selectedPack.weight} Guntur Avakaya jar${quantity > 1 ? 's' : ''} (${selectedPack.price} each).`;
    orderToast.classList.add('is-shown');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      orderToast.classList.remove('is-shown');
    }, 4500);
  });

  // Inquiry form validation & submission
  const inquiryForm = document.getElementById('inquiry-form') as HTMLFormElement | null;
  const inquiryStatus = document.getElementById('inquiry-status') as HTMLElement | null;
  if (inquiryForm && inquiryStatus) {
    const nameInput = document.getElementById('inq-name') as HTMLInputElement;
    const emailInput = document.getElementById('inq-email') as HTMLInputElement;
    const phoneInput = document.getElementById('inq-phone') as HTMLInputElement;
    const msgInput = document.getElementById('inq-message') as HTMLTextAreaElement;

    inquiryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      inquiryForm.querySelectorAll('.has-error').forEach((el) => el.classList.remove('has-error'));

      const nameVal = nameInput.value.trim();
      const emailVal = emailInput.value.trim();
      const phoneDigits = phoneInput.value.replace(/\D/g, '');
      const msgVal = msgInput.value.trim();

      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal);
      const invalidField =
        nameVal.length < 2
          ? { key: 'name', msg: 'Please enter your name (at least 2 characters).' }
          : phoneDigits.length < 7
            ? { key: 'phone', msg: 'Please enter a valid phone number.' }
            : !emailOk
              ? { key: 'email', msg: 'Please enter a valid email address.' }
              : msgVal.length < 5
                ? { key: 'message', msg: 'Please enter a short message (at least 5 characters).' }
                : null;

      if (invalidField) {
        inquiryForm.querySelector(`[data-field="${invalidField.key}"]`)?.classList.add('has-error');
        inquiryStatus.textContent = invalidField.msg;
        inquiryStatus.classList.add('is-visible');
        return;
      }

      inquiryStatus.textContent = `Thank you, ${nameVal}! Your inquiry has been received by our Guntur kitchen.`;
      inquiryStatus.classList.add('is-visible');
      inquiryForm.reset();
    });
  }

  // Resize + native scroll listeners (native fallback ensures scroll works even before Lenis or with reduced motion)
  window.addEventListener('scroll', () => updateNavAndScroll(), { passive: true });
  window.addEventListener('resize', () => {
    if (document.body.classList.contains('intro-locked') === false) {
      drawIntroFinal();
    }
    ScrollTrigger.refresh();
    updateNavAndScroll(true);
  });

  updateNavAndScroll(true);
}

void init();
