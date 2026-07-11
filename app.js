const fileInput = document.querySelector('#file-input');
const dropZone = document.querySelector('#drop-zone');
const browseButton = document.querySelector('#browse-button');
const toolbar = document.querySelector('#toolbar');
const analyzeButton = document.querySelector('#analyze-button');
const resetButton = document.querySelector('#reset-button');
const threshold = document.querySelector('#threshold');
const thresholdOutput = document.querySelector('#threshold-output');
const imageCount = document.querySelector('#image-count');
const statusText = document.querySelector('#status-text');
const progressPanel = document.querySelector('#progress-panel');
const progressText = document.querySelector('#progress-text');
const progressPercent = document.querySelector('#progress-percent');
const progressValue = document.querySelector('#progress-value');
const results = document.querySelector('#results');
const resultsTitle = document.querySelector('#results-title');
const resultsSummary = document.querySelector('#results-summary');
const matchList = document.querySelector('#match-list');
const emptyState = document.querySelector('#empty-state');
const template = document.querySelector('#match-template');

let images = [];

function updateProgress(percent, label) {
  progressPanel.classList.remove('hidden');
  progressValue.style.width = `${percent}%`;
  progressPercent.textContent = `${Math.round(percent)}%`;
  progressText.textContent = label;
}

function hammingDistance(a, b) {
  let distance = 0;
  for (let i = 0; i < a.length; i += 1) distance += a[i] !== b[i];
  return distance;
}

// An average hash is resilient to resizing and small compression changes.
function averageHash(image) {
  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, size, size);
  const pixels = ctx.getImageData(0, 0, size, size).data;
  const luminance = [];
  for (let i = 0; i < pixels.length; i += 4) luminance.push(pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114);
  const average = luminance.reduce((sum, value) => sum + value, 0) / luminance.length;
  return luminance.map(value => value >= average ? '1' : '0').join('');
}

// A difference hash adds sensitivity to image structure and edges.
function differenceHash(image) {
  const width = 17, height = 16;
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  let hash = '';
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width - 1; x += 1) {
      const offset = (y * width + x) * 4, next = offset + 4;
      const a = pixels[offset] * .299 + pixels[offset + 1] * .587 + pixels[offset + 2] * .114;
      const b = pixels[next] * .299 + pixels[next + 1] * .587 + pixels[next + 2] * .114;
      hash += a > b ? '1' : '0';
    }
  }
  return hash;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => resolve({ file, url, image, aHash: averageHash(image), dHash: differenceHash(image) });
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`Could not read ${file.name}`)); };
    image.src = url;
  });
}

async function addFiles(fileList) {
  const accepted = [...fileList].filter(file => file.type.startsWith('image/'));
  if (!accepted.length) return;
  results.classList.add('hidden');
  statusText.textContent = 'Preparing images…';
  toolbar.classList.remove('hidden');
  for (let i = 0; i < accepted.length; i += 1) {
    updateProgress((i / accepted.length) * 100, `Preparing image ${i + 1} of ${accepted.length}…`);
    try { images.push(await loadImage(accepted[i])); } catch (error) { console.warn(error.message); }
  }
  progressPanel.classList.add('hidden');
  imageCount.textContent = `${images.length} image${images.length === 1 ? '' : 's'}`;
  statusText.textContent = images.length < 2 ? 'Add at least one more image to compare' : 'Ready to compare';
}

function similarity(first, second) {
  const a = 1 - hammingDistance(first.aHash, second.aHash) / first.aHash.length;
  const d = 1 - hammingDistance(first.dHash, second.dHash) / first.dHash.length;
  return Math.round(((a * .45 + d * .55) * 100));
}

function renderMatches(matches) {
  results.classList.remove('hidden');
  matchList.innerHTML = '';
  emptyState.classList.toggle('hidden', matches.length !== 0);
  resultsTitle.textContent = matches.length ? `${matches.length} possible match${matches.length === 1 ? '' : 'es'}` : 'All clear';
  resultsSummary.textContent = matches.length ? `From ${images.length} uploaded images` : `${images.length} images analysed`;
  matches.forEach(({ first, second, score }) => {
    const card = template.content.cloneNode(true);
    const imageHolder = card.querySelector('.match-images');
    [first, second].forEach((item, index) => {
      const wrapper = document.createElement('div'); wrapper.className = 'match-image';
      const image = document.createElement('img'); image.src = item.url; image.alt = item.file.name;
      const label = document.createElement('span'); label.textContent = index === 0 ? item.file.name : second.file.name;
      wrapper.append(image, label); imageHolder.append(wrapper);
    });
    card.querySelector('h3').textContent = `${first.file.name} & ${second.file.name}`;
    card.querySelector('.match-detail').textContent = 'Perceptual hash comparison';
    card.querySelector('.score').style.setProperty('--score', score);
    card.querySelector('.score strong').textContent = `${score}%`;
    matchList.append(card);
  });
}

async function analyze() {
  if (images.length < 2) return;
  analyzeButton.disabled = true; analyzeButton.textContent = 'Analysing…';
  const matches = [], total = (images.length * (images.length - 1)) / 2;
  let completed = 0;
  for (let i = 0; i < images.length; i += 1) {
    for (let j = i + 1; j < images.length; j += 1) {
      const score = similarity(images[i], images[j]);
      if (score >= Number(threshold.value)) matches.push({ first: images[i], second: images[j], score });
      completed += 1;
      updateProgress(completed / total * 100, `Comparing image pairs (${completed}/${total})…`);
      if (completed % 15 === 0) await new Promise(resolve => setTimeout(resolve));
    }
  }
  matches.sort((a, b) => b.score - a.score);
  updateProgress(100, 'Comparison complete');
  setTimeout(() => progressPanel.classList.add('hidden'), 450);
  renderMatches(matches);
  statusText.textContent = `${matches.length} match${matches.length === 1 ? '' : 'es'} found`;
  analyzeButton.disabled = false; analyzeButton.innerHTML = 'Find matches <span>→</span>';
}

function reset() {
  images.forEach(item => URL.revokeObjectURL(item.url));
  images = []; fileInput.value = ''; toolbar.classList.add('hidden'); results.classList.add('hidden'); progressPanel.classList.add('hidden');
}

browseButton.addEventListener('click', event => { event.stopPropagation(); fileInput.click(); });
dropZone.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fileInput.click(); } });
fileInput.addEventListener('change', event => addFiles(event.target.files));
['dragenter', 'dragover'].forEach(type => dropZone.addEventListener(type, event => { event.preventDefault(); dropZone.classList.add('dragging'); }));
['dragleave', 'drop'].forEach(type => dropZone.addEventListener(type, event => { event.preventDefault(); dropZone.classList.remove('dragging'); }));
dropZone.addEventListener('drop', event => addFiles(event.dataTransfer.files));
threshold.addEventListener('input', () => { thresholdOutput.textContent = `${threshold.value}%`; });
analyzeButton.addEventListener('click', analyze);
resetButton.addEventListener('click', reset);
