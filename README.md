# DocuTools

A privacy-first online PDF, image, and document utility platform built with Next.js (App Router), TypeScript, Tailwind CSS, `pdf-lib`, `PDF.js`, and `Tesseract.js`.

## Key Features

- **Browser-first processing**: Core PDF and image operations run locally in your browser without server uploads or watermarks.
- **30 dedicated tool routes**:
  - **Organize**: `/merge-pdf`, `/split-pdf`, `/rotate-pdf`, `/delete-pdf-pages`, `/reorder-pdf-pages`
  - **Optimize & Extract**: `/compress-pdf`, `/extract-images`, `/extract-text`
  - **Convert**: `/pdf-to-jpg`, `/jpg-to-pdf`, `/pdf-to-word`, `/word-to-pdf`, `/excel-to-pdf`, `/powerpoint-to-pdf`, `/pdf-to-text`, `/html-to-pdf`
  - **Edit**: `/add-watermark`, `/add-page-numbers`, `/headers-footers`, `/sign-pdf`, `/edit-metadata`, `/compare-pdfs`
  - **Secure & OCR**: `/unlock-pdf`, `/protect-pdf` (transparent disclosure), `/ocr-pdf`
  - **Image Tools**: `/images-to-pdf`, `/pdf-to-images`, `/jpg-to-png`, `/png-to-jpg`, `/webp-converter`
- **Security & SEO**: Binary signature validation (`%PDF-`, JPEG, PNG, WebP, PKZIP OOXML), Web Worker PDF merging, `public/_headers` security policies, `sitemap.xml`, `robots.txt`, and JSON-LD structured data.

## Local Development (Windows PowerShell)

```powershell
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification Commands

```powershell
npm test
npm run lint
npx tsc --noEmit
npm run build
```

`npm run build` exports the production static bundle to `out/` (including `_headers`, `sitemap.xml`, `robots.txt`, and `pdf.worker.min.mjs`).

## Deploying to Cloudflare Pages (via GitHub)

1. Push this repository to GitHub.
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select your `docutools` repository.
3. Configure the build settings:
   - **Framework preset**: `Next.js (Static HTML Export)` (or `None`)
   - **Build command**: `npm run build`
   - **Build output directory**: `out`
   - **Environment variable** (optional, once live): `NEXT_PUBLIC_SITE_URL=https://<your-subdomain>.pages.dev`
4. Deploy. Cloudflare Pages automatically applies `out/_headers` for security headers.
