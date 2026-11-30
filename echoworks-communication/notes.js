const articles = [...document.querySelectorAll('.notes-body article')];
const previousNote = document.querySelector('#notes-prev');
const nextNote = document.querySelector('#notes-next');
const noteStatus = document.querySelector('#notes-status');
const slidesLink = document.querySelector('#back-to-slides');
let noteIndex = 0;

function displayNote(index, sync = false) {
  noteIndex = Math.min(Math.max(index, 0), articles.length - 1);
  articles.forEach((article, index) => { article.hidden = index !== noteIndex; });
  const hash = `#${articles[noteIndex].id.slice(5)}`;
  if (location.hash !== hash) history.replaceState(null, '', hash);
  slidesLink.href = `index.html${hash}`;
  noteStatus.textContent = `${noteIndex + 1} / ${articles.length}`;
  previousNote.disabled = noteIndex === 0;
  nextNote.disabled = noteIndex === articles.length - 1;
  window.scrollTo(0, 0);
  if (sync && window.opener) window.opener.postMessage({ type: 'echoworks-notes-jump', index: noteIndex }, '*');
}

function readNoteHash() {
  displayNote(articles.findIndex((article) => `#${article.id.slice(5)}` === location.hash));
}

previousNote.addEventListener('click', () => displayNote(noteIndex - 1, true));
nextNote.addEventListener('click', () => displayNote(noteIndex + 1, true));
document.querySelector('#print-notes').addEventListener('click', () => window.print());
window.addEventListener('hashchange', readNoteHash);
window.addEventListener('message', (event) => {
  if (event.source === window.opener && event.data?.type === 'echoworks-current' && Number.isInteger(event.data.index)) displayNote(event.data.index);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
  event.preventDefault();
  displayNote(noteIndex + (event.key === 'ArrowRight' ? 1 : -1), true);
});

readNoteHash();
if (window.opener) window.opener.postMessage({ type: 'echoworks-notes-ready' }, '*');
