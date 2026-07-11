# Clarity — Duplicate Image Finder

A professional, privacy-first front-end challenge solution. It detects duplicate and visually similar images without uploading anything to a server.

## Run it

Open `index.html` in a modern browser, or serve this folder with any local static-file server.

## Project structure

```
duplicate-image-finder/
├── index.html      # App structure and accessible UI
├── styles.css      # Responsive professional visual design
├── app.js          # Upload, perceptual hashing, comparisons, and results
└── README.md       # Setup and technical explanation
```

## How the matching works

Each uploaded image is resized on an in-browser canvas. The app then creates two **perceptual hashes**:

- **Average hash (aHash):** encodes whether each pixel is lighter or darker than the image average. It handles resizes and small compression changes well.
- **Difference hash (dHash):** encodes brightness changes between neighbouring pixels, capturing the image’s structure.

The app calculates the Hamming distance (the number of different bits) between each pair of hashes, combines both scores, and shows pairs that meet the selected match threshold. This is a valid image-hashing technique and is much more useful than comparing file names or file sizes.

## Challenge walkthrough

The brief asks for a tool that finds **duplicate or visually similar images** and displays a **similarity percentage**, specifically using image hashing. A strong submission should demonstrate:

1. Multi-file upload with drag-and-drop.
2. Perceptual image hashing, not only byte-for-byte file comparison.
3. Pairwise comparison of the uploaded images.
4. A clear percentage and side-by-side visual result.
5. A good empty state and a configurable threshold so users control how strict a match is.
6. Privacy messaging: this implementation performs all processing locally in the browser.

## Useful demo plan

1. Upload the same photo twice (rename one copy if desired) — it should score near 100%.
2. Upload a resized or lightly edited version — it should still score highly.
3. Upload an unrelated image — it should not appear at the default 80% threshold.
4. Move the threshold slider to show the tradeoff between strict duplicates and looser visual similarity.

## Limits and next improvements

This implementation is ideal for a hackathon/front-end challenge and modest batches. For production-scale libraries, move hash generation into a Web Worker so the interface remains fluid, use image orientation correction, and index hashes in a database or nearest-neighbour structure instead of comparing every possible pair.
