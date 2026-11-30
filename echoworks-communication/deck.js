const slides = [...document.querySelectorAll('.slide')];
const menu = document.querySelector('#slide-menu');
const contents = document.querySelector('#contents-dialog');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const status = document.querySelector('#slide-status');
const deck = document.querySelector('#deck');
const fullscreen = document.querySelector('#fullscreen');
let slideIndex = -1;
let notesWindow;

const clips = [document.querySelector('#pass-one'), document.querySelector('#pass-two')];
const revealButton = document.querySelector('#reveal-play');
const revealStatus = document.querySelector('#reveal-status');
let revealState = 0;

function resetReveal() {
  revealState = 0;
  clips.forEach((clip, index) => {
    clip.pause();
    if (clip.readyState > 0) clip.currentTime = 0;
    clip.hidden = index === 1;
  });
  revealButton.disabled = false;
  revealButton.textContent = '▶ Play first pass';
  revealStatus.textContent = 'Watch the selected band.';
}

clips[0].addEventListener('ended', () => {
  revealState = 1;
  revealButton.disabled = false;
  revealButton.textContent = '▶ Play second pass';
  revealStatus.textContent = 'What did you hear?';
});

clips[1].addEventListener('ended', () => {
  revealState = 2;
  revealButton.disabled = false;
  revealButton.textContent = '↻ Replay first pass';
  revealStatus.textContent = 'The same excerpt, shifted back down.';
});

revealButton.addEventListener('click', async () => {
  if (revealState === 2) resetReveal();
  const clip = clips[revealState];
  clips.forEach((video) => { video.hidden = video !== clip; });
  revealButton.disabled = true;
  revealStatus.textContent = revealState === 0 ? 'Listen to the high-band pass.' : 'Listen to the second pass.';
  try {
    await clip.play();
  } catch {
    revealButton.disabled = false;
    revealStatus.textContent = 'Playback didn’t start. Click to try again.';
  }
});

for (const video of document.querySelectorAll('video')) {
  video.addEventListener('keydown', (event) => {
    if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) event.stopPropagation();
  });
}

const menuButtons = slides.map((slide, index) => {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = slide.querySelector('h1, h2').textContent;
  button.addEventListener('click', () => {
    contents.close();
    showSlide(index);
  });
  menu.append(item);
  item.append(button);
  return button;
});

function sendSlideToNotes() {
  if (notesWindow && !notesWindow.closed) {
    notesWindow.postMessage({ type: 'echoworks-current', index: slideIndex }, '*');
  }
}

function showSlide(index, { scroll = true, updateUrl = true } = {}) {
  index = Math.min(Math.max(index, 0), slides.length - 1);
  if (index !== slideIndex) {
    if (slideIndex < 0) {
      slides.forEach((slide, position) => { slide.hidden = position !== index; });
    } else {
      const oldSlide = slides[slideIndex];
      oldSlide.querySelectorAll('video').forEach((video) => video.pause());
      oldSlide.hidden = true;
      menuButtons[slideIndex].removeAttribute('aria-current');
    }
    slideIndex = index;
    slides[index].hidden = false;
    if (slides[index].id === 'reveal') resetReveal();
    menuButtons[index].setAttribute('aria-current', 'step');
    status.textContent = `${index + 1} / ${slides.length}`;
    previous.disabled = index === 0;
    next.disabled = index === slides.length - 1;
    if (scroll) window.scrollTo(0, 0);
  }
  if (updateUrl && location.hash !== `#${slides[index].id}`) {
    history.replaceState(null, '', `#${slides[index].id}`);
  }
  sendSlideToNotes();
}

function showHash() {
  const index = slides.findIndex((slide) => `#${slide.id}` === location.hash);
  showSlide(Math.max(index, 0), { updateUrl: false });
}

function openNotes() {
  const notesUrl = `notes.html?v=4#${slides[slideIndex].id}`;
  notesWindow = window.open(notesUrl, 'echoworks-speaker-notes', 'popup,width=640,height=720');
  if (notesWindow) {
    notesWindow.focus();
    sendSlideToNotes();
  } else {
    location.href = notesUrl;
  }
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await deck.requestFullscreen();
  } catch {
    fullscreen.textContent = 'Use browser full screen';
  }
}

previous.addEventListener('click', () => showSlide(slideIndex - 1));
next.addEventListener('click', () => showSlide(slideIndex + 1));
document.querySelector('#contents').addEventListener('click', () => contents.showModal());
document.querySelector('#close-contents').addEventListener('click', () => contents.close());
document.querySelector('#notes').addEventListener('click', openNotes);
fullscreen.addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', () => {
  fullscreen.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
});
window.addEventListener('hashchange', showHash);
window.addEventListener('message', (event) => {
  if (event.source !== notesWindow || !event.data) return;
  if (event.data.type === 'echoworks-notes-ready') sendSlideToNotes();
  if (event.data.type === 'echoworks-notes-jump' && Number.isInteger(event.data.index)) showSlide(event.data.index);
});

document.addEventListener('keydown', (event) => {
  if (contents.open || event.ctrlKey || event.altKey || event.metaKey) return;
  switch (event.key) {
    case 'ArrowLeft': case 'PageUp': showSlide(slideIndex - 1); break;
    case 'ArrowRight': case 'PageDown': showSlide(slideIndex + 1); break;
    case 'Home': showSlide(0); break;
    case 'End': showSlide(slides.length - 1); break;
    case 'f': case 'F': toggleFullscreen(); break;
    case 'n': case 'N': openNotes(); break;
    default: return;
  }
  event.preventDefault();
});

showHash();
