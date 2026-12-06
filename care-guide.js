(() => {
  const section = document.querySelector('#care');
  if (!section || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const photos = [...section.querySelectorAll('.care-photo')];

  function wantsStills() {
    return reduced.matches || navigator.connection?.saveData;
  }

  function play(photo) {
    const video = photo.querySelector('video');
    const button = photo.querySelector('button');
    if (!video.hasAttribute('src')) video.src = photo.dataset.motion;
    video.play().catch(error => {
      if (wantsStills() || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') {
        button.dataset.mode = 'play';
        button.setAttribute('aria-label', button.dataset.playLabel);
        button.hidden = false;
      } else {
        video.removeAttribute('data-playing');
        button.hidden = true;
      }
    });
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const photo = entry.target;
      const video = photo.querySelector('video');
      if (entry.intersectionRatio < .4 || wantsStills()) {
        video.pause();
      } else if (video.paused && !video.ended && !video.error && !photo.querySelector('[data-mode="play"]')) {
        play(photo);
      }
    }
  }, {threshold: .4});

  function syncMotion() {
    observer.disconnect();
    for (const photo of photos) {
      const video = photo.querySelector('video');
      if (wantsStills()) {
        video.pause();
        video.removeAttribute('data-playing');
        if (video.hasAttribute('src')) {
          video.removeAttribute('src');
          video.load();
        }
        const button = photo.querySelector('button');
        delete button.dataset.mode;
        button.hidden = true;
      } else {
        observer.observe(photo);
      }
    }
  }

  for (const photo of photos) {
    const video = photo.querySelector('video');
    const button = photo.querySelector('button');
    const replayLabel = button.getAttribute('aria-label');
    button.dataset.playLabel = replayLabel.replace('Повторить ', 'Показать ');
    video.addEventListener('playing', () => {
      video.toggleAttribute('data-playing', true);
      if (button.dataset.mode === 'play') {
        delete button.dataset.mode;
        button.setAttribute('aria-label', replayLabel);
      }
    });
    video.addEventListener('ended', () => {
      button.setAttribute('aria-label', replayLabel);
      button.hidden = false;
    });
    video.addEventListener('error', () => {
      video.removeAttribute('data-playing');
      button.hidden = true;
    });
    button.addEventListener('click', () => {
      if (video.ended || !video.paused) video.currentTime = 0;
      play(photo);
    });
  }
  reduced.addEventListener('change', syncMotion);
  syncMotion();
})();
