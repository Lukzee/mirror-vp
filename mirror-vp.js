/**
 * Mirror Video Player (Mirror VP) SDK
 * A standalone, reusable, embeddable video player SDK.
 */
class MirrorVP {
  constructor(target, options = {}) {
    this.target = typeof target === 'string' ? document.querySelector(target) : target;
    if (!this.target) {
      throw new Error('MirrorVP: Target element not found.');
    }

    this.options = Object.assign({
      src: '',
      autoplay: false,
      muted: false,
      poster: '',
      playbackRates: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2],
      defaultPlaybackRate: 1,
      seekStep: 5,
      preload: 'auto',
      lazySource: false
    }, options);

    this.options.preload = ['none', 'metadata', 'auto'].includes(this.options.preload)
      ? this.options.preload
      : 'auto';
    this.options.lazySource = Boolean(this.options.lazySource);
    this._sourceActivated = false;
    this.events = {};
    this.state = {
      isPlaying: false,
      isMuted: this.options.muted,
      volume: 1,
      isMouseDownProgress: false,
      isMouseDownVol: false,
      isCursorOnControls: false,
      isMouseOverDuration: false,
      timeout: null,
      touch: {
        clientX: 0,
        pastDurationWidth: 0,
        startTime: 0
      }
    };

    this._init();
  }

  // --- Private Methods ---

  _init() {
    this._createPlayerHTML();
    this._queryElements();
    this._setupInitialState();
    this._bindEvents();
  }

  _createPlayerHTML() {
    const { poster, playbackRates, defaultPlaybackRate } = this.options;
    
    const html = `
      <div class="mvp-container">
        <video class="mvp-video-element" disableRemotePlayback preload="${this.options.preload}">
          <source class="mvp-source" type="video/mp4">
        </video>
        <span class="mvp-loader"></span>

        <div class="mvp-player-state">
          <span class="mvp-state-btn mvp-state-backward">
            <i class="fa fa-backward"></i>
            <span class="mvp-backward-duration">${this.options.seekStep}</span>
          </span>
          <span class="mvp-main-state mvp-state-btn">
            <i class="fa fa-play"></i>
          </span>
          <span class="mvp-state-btn mvp-state-forward">
            <span class="mvp-forward-duration">${this.options.seekStep}</span>
            <i class="fa fa-forward"></i>
          </span>
        </div>

        <div class="mvp-controls">
          <div class="mvp-duration">
            <div class="mvp-current-time"></div>
            <div class="mvp-hover-time">
              <span class="mvp-hover-duration"></span>
            </div>
            <div class="mvp-buffer"></div>
          </div>
          
          <div class="mvp-btn-controls">
            <div class="mvp-btn-con">
              <span class="mvp-play-pause mvp-control-btn">
                <i class="fa fa-play"></i>
              </span>
              <span class="mvp-volume">
                <span class="mvp-mute-unmute mvp-control-btn">
                  <i class="fa fa-volume-up"></i>
                </span>
                <div class="mvp-max-vol">
                  <div class="mvp-current-vol"></div>
                </div>
              </span>
              <span class="mvp-time-container">
                <span class="mvp-current-duration">0:00</span>
                <span>/</span>
                <span class="mvp-total-duration">0:00</span>
              </span>
            </div>
            <div class="mvp-right-controls">
              <span class="mvp-backward mvp-control-btn" title="${this.options.seekStep} backward">
                <i class="fa fa-backward"></i>
              </span>
              <span class="mvp-forward mvp-control-btn" title="${this.options.seekStep} forward">
                <i class="fa fa-forward"></i>
              </span>
              <span class="mvp-mini-player mvp-control-btn">
                <i class="fa fa-exchange"></i>
              </span>
              <span class="mvp-settings mvp-control-btn">
                <span class="mvp-setting-btn">
                  <i class="fa fa-sliders"></i>
                </span>
                <ul class="mvp-setting-menu">
                  ${playbackRates.map(rate => `
                    <li data-value="${rate}" class="${rate === defaultPlaybackRate ? 'mvp-speed-active' : ''}">${rate}x</li>
                  `).join('')}
                </ul>
              </span>
              <span class="mvp-theater-btn mvp-control-btn">
                <span class="mvp-theater-default">
                  <i class="fa fa-desktop"></i>
                </span>
                <span class="mvp-theater-active">
                  <span class="fa fa-square-o"></span>
                </span>
              </span>
              <span class="mvp-fullscreen-btn mvp-control-btn" title="fullscreen">
                <span class="mvp-full">
                  <i class="fa fa-expand"></i>
                </span>
                <span class="mvp-contract">
                  <i class="fa fa-compress"></i>
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    `;
    this.target.innerHTML = html;

    const video = this.target.querySelector('.mvp-video-element');
    if (poster) video.poster = poster;

    if (!this.options.lazySource && this.options.src) {
      this.target.querySelector('.mvp-source').src = this.options.src;
      this._sourceActivated = true;
    }
  }

  _queryElements() {
    const container = this.target.querySelector('.mvp-container');
    this.dom = {
      container: container,
      video: container.querySelector('.mvp-video-element'),
      source: container.querySelector('.mvp-source'),
      loader: container.querySelector('.mvp-loader'),
      mainState: container.querySelector('.mvp-main-state'),
      backwardState: container.querySelector('.mvp-state-backward'),
      forwardState: container.querySelector('.mvp-state-forward'),
      controls: container.querySelector('.mvp-controls'),
      duration: container.querySelector('.mvp-duration'),
      currentTimeBar: container.querySelector('.mvp-current-time'),
      hoverTimeBar: container.querySelector('.mvp-hover-time'),
      hoverDuration: container.querySelector('.mvp-hover-duration'),
      bufferBar: container.querySelector('.mvp-buffer'),
      playPauseBtn: container.querySelector('.mvp-play-pause'),
      muteUnmuteBtn: container.querySelector('.mvp-mute-unmute'),
      volumeContainer: container.querySelector('.mvp-volume'),
      maxVol: container.querySelector('.mvp-max-vol'),
      currentVol: container.querySelector('.mvp-current-vol'),
      currentDuration: container.querySelector('.mvp-current-duration'),
      totalDuration: container.querySelector('.mvp-total-duration'),
      backwardBtn: container.querySelector('.mvp-backward'),
      forwardBtn: container.querySelector('.mvp-forward'),
      miniPlayerBtn: container.querySelector('.mvp-mini-player'),
      settingsBtn: container.querySelector('.mvp-settings'),
      settingMenu: container.querySelector('.mvp-setting-menu'),
      speedButtons: container.querySelectorAll('.mvp-setting-menu li'),
      theaterBtn: container.querySelector('.mvp-theater-btn'),
      fullscreenBtn: container.querySelector('.mvp-fullscreen-btn')
    };
  }

  _setupInitialState() {
    this.dom.video.preload = this.options.preload;
    this.dom.video.muted = this.options.muted;
    this.dom.video.playbackRate = this.options.defaultPlaybackRate;
    this.dom.currentVol.style.width = (this.state.volume * 100) + "%";
    
    if (this.options.autoplay) {
      this.dom.video.autoplay = true;
      if (this.options.lazySource) this._ensureSource();
    }
  }

  _bindEvents() {
    const { video, container, duration, maxVol, playPauseBtn, muteUnmuteBtn, backwardBtn, forwardBtn, miniPlayerBtn, settingsBtn, speedButtons, theaterBtn, fullscreenBtn, mainState, backwardState, forwardState, controls } = this.dom;

    // Video Events
    this._addEvent(video, 'loadedmetadata', () => this._onLoadedMetadata());
    this._addEvent(video, 'play', () => this._onPlay());
    this._addEvent(video, 'pause', () => this._onPause());
    this._addEvent(video, 'timeupdate', () => this._onTimeUpdate());
    this._addEvent(video, 'progress', () => this._onProgress());
    this._addEvent(video, 'waiting', () => this.dom.loader.style.display = 'unset');
    this._addEvent(video, 'playing', () => this.dom.loader.style.display = 'none');
    this._addEvent(video, 'ended', () => this._emit('ended'));

    // Controls Events
    this._addEvent(playPauseBtn, 'click', () => this.toggle());
    this._addEvent(muteUnmuteBtn, 'click', () => this.toggleMute());
    this._addEvent(backwardBtn, 'click', () => this._seekRelative(-this.options.seekStep, 'backward'));
    this._addEvent(forwardBtn, 'click', () => this._seekRelative(this.options.seekStep, 'forward'));
    this._addEvent(miniPlayerBtn, 'click', () => this._toggleMiniPlayer());
    this._addEvent(theaterBtn, 'click', () => this._toggleTheater());
    this._addEvent(fullscreenBtn, 'click', () => this._toggleFullscreen());
    this._addEvent(settingsBtn, 'click', () => this.dom.settingMenu.classList.toggle('show-setting-menu'));

    speedButtons.forEach(btn => {
      this._addEvent(btn, 'click', (e) => {
        const rate = parseFloat(e.target.dataset.value);
        this.setPlaybackRate(rate);
        this.dom.settingMenu.classList.remove('show-setting-menu');
      });
    });

    // Progress & Volume Interaction
    this._addEvent(duration, 'mousedown', (e) => {
      this.state.isMouseDownProgress = true;
      this._navigate(e);
    });
    this._addEvent(maxVol, 'mousedown', (e) => {
      this.state.isMouseDownVol = true;
      this._handleVolumeInteraction(e);
    });
    this._addEvent(document, 'mouseup', () => {
      this.state.isMouseDownProgress = false;
      this.state.isMouseDownVol = false;
    });
    this._addEvent(document, 'mousemove', (e) => this._onMouseMove(e));

    // Hover effects
    this._addEvent(duration, 'mouseenter', () => this.state.isMouseOverDuration = true);
    this._addEvent(duration, 'mouseleave', () => {
      this.state.isMouseOverDuration = false;
      this.dom.hoverTimeBar.style.width = '0';
      this.dom.hoverDuration.innerHTML = '';
    });

    // Container Interaction
    this._addEvent(container, 'click', (e) => this._onContainerClick(e));
    this._addEvent(container, 'mouseleave', () => this._hideControls());
    this._addEvent(container, 'mousemove', () => {
      this.dom.controls.classList.add('show-controls');
      this._hideControls();
    });
    this._addEvent(container, 'fullscreenchange', () => {
      container.classList.toggle('fullscreen', !!document.fullscreenElement);
    });

    // Touch Events
    this._addEvent(container, 'touchstart', (e) => {
      this.dom.controls.classList.add('show-controls');
      this.state.touch.clientX = e.changedTouches[0].clientX;
      this.state.touch.pastDurationWidth = this.dom.currentTimeBar.getBoundingClientRect().width;
      this.state.touch.startTime = e.timeStamp;
    });
    this._addEvent(container, 'touchend', () => {
      this._hideControls();
    });
    this._addEvent(container, 'touchmove', (e) => this._handleTouchNavigate(e));

    // Controls Hover
    this._addEvent(controls, 'mouseenter', () => {
      this.dom.controls.classList.add('show-controls');
      this.state.isCursorOnControls = true;
    });
    this._addEvent(controls, 'mouseleave', () => {
      this.state.isCursorOnControls = false;
    });

    // Mute Hover
    this._addEvent(muteUnmuteBtn, 'mouseenter', () => {
      if (!this.state.isMuted) this.dom.maxVol.classList.add('show');
    });
    this._addEvent(muteUnmuteBtn, 'mouseleave', (e) => {
      if (e.relatedTarget !== this.dom.volumeContainer) this.dom.maxVol.classList.remove('show');
    });

    // Main State Animations
    this._addEvent(mainState, 'click', (e) => this._onContainerClick(e));
    this._addEvent(mainState, 'animationend', () => {
      mainState.classList.remove('animate-state');
      if (!this.state.isPlaying) {
        mainState.innerHTML = '<i class="fa fa-play"></i>';
      }
    });
    this._addEvent(forwardState, 'animationend', () => {
      forwardState.classList.remove('show-state', 'animate-state');
    });
    this._addEvent(backwardState, 'animationend', () => {
      backwardState.classList.remove('show-state', 'animate-state');
    });

    // Global Shortcuts (Scoped to this instance if focused or just global as per original)
    this._addEvent(document, 'keydown', (e) => this._handleShortcuts(e));
  }

  _addEvent(target, type, handler) {
    target.addEventListener(type, handler);
    this._registeredEvents = this._registeredEvents || [];
    this._registeredEvents.push({ target, type, handler });
  }

  _onLoadedMetadata() {
    this.dom.totalDuration.innerHTML = this._formatTime(this.dom.video.duration);
    this.dom.video.volume = this.state.volume;
    if (this.dom.video.paused) {
      this.dom.controls.classList.add('show-controls');
      this.dom.mainState.classList.add('show-state');
    }
  }

  _onPlay() {
    this.state.isPlaying = true;
    this.dom.playPauseBtn.innerHTML = '<i class="fa fa-pause"></i>';
    this.dom.mainState.classList.remove('show-state');
    this._showMainStateIcon('<i class="fa fa-pause"></i>');
    this._emit('play');
  }

  _onPause() {
    this.state.isPlaying = false;
    this.dom.playPauseBtn.innerHTML = '<i class="fa fa-play"></i>';
    this.dom.controls.classList.add('show-controls');
    this.dom.mainState.classList.add('show-state');
    this._showMainStateIcon('<i class="fa fa-play"></i>');
    this._emit('pause');
  }

  _onTimeUpdate() {
    const video = this.dom.video;
    const percent = (video.currentTime / video.duration) * 100;
    this.dom.currentTimeBar.style.width = percent + "%";
    this.dom.currentDuration.innerHTML = this._formatTime(video.currentTime);
    this._emit('timeupdate', { currentTime: video.currentTime, duration: video.duration });
  }

  _onProgress() {
    const video = this.dom.video;
    if (video.buffered && video.buffered.length) {
      const width = (video.buffered.end(video.buffered.length - 1) / video.duration) * 100 + "%";
      this.dom.bufferBar.style.width = width;
    }
  }

  _onMouseMove(e) {
    if (this.state.isMouseDownProgress) {
      e.preventDefault();
      this._navigate(e);
    }
    if (this.state.isMouseDownVol) {
      this._handleVolumeInteraction(e);
    }
    if (this.state.isMouseOverDuration) {
      const rect = this.dom.duration.getBoundingClientRect();
      const width = Math.min(Math.max(0, e.clientX - rect.x), rect.width);
      const percent = (width / rect.width);
      this.dom.hoverTimeBar.style.width = width + "px";
      this.dom.hoverDuration.innerHTML = this._formatTime(this.dom.video.duration * percent);
    }
  }

  _onContainerClick(e) {
    e.stopPropagation();
    const path = e.composedPath ? e.composedPath() : [];
    if (!path.includes(this.dom.controls)) {
      this.toggle();
    }
  }

  _navigate(e) {
    const rect = this.dom.duration.getBoundingClientRect();
    const width = Math.min(Math.max(0, e.clientX - rect.x), rect.width);
    const percent = width / rect.width;
    this.dom.video.currentTime = percent * this.dom.video.duration;
  }

  _handleVolumeInteraction(e) {
    const rect = this.dom.maxVol.getBoundingClientRect();
    const width = Math.min(Math.max(0, e.clientX - rect.x), rect.width);
    this.state.volume = width / rect.width;
    this.setVolume(this.state.volume);
  }

  _handleTouchNavigate(e) {
    this._hideControls();
    if (e.timeStamp - this.state.touch.startTime > 500) {
      const rect = this.dom.duration.getBoundingClientRect();
      const clientX = e.changedTouches[0].clientX;
      const delta = (clientX - this.state.touch.clientX) * 0.2;
      const width = Math.min(Math.max(0, this.state.touch.pastDurationWidth + delta), rect.width);
      this.dom.currentTimeBar.style.width = width + "px";
      this.dom.video.currentTime = (width / rect.width) * this.dom.video.duration;
    }
  }

  _hideControls() {
    if (this.state.timeout) clearTimeout(this.state.timeout);
    this.state.timeout = setTimeout(() => {
      if (this.state.isPlaying && !this.state.isCursorOnControls) {
        this.dom.controls.classList.remove('show-controls');
        this.dom.settingMenu.classList.remove('show-setting-menu');
      }
    }, 2000);
  }

  _showMainStateIcon(icon) {
    this.dom.mainState.classList.add('animate-state');
    this.dom.mainState.innerHTML = icon;
  }

  _seekRelative(seconds, type) {
    const stateEl = type === 'forward' ? this.dom.forwardState : this.dom.backwardState;
    stateEl.classList.add('show-state', 'animate-state');
    this.seek(this.dom.video.currentTime + seconds);
  }

  _toggleFullscreen() {
    if (!document.fullscreenElement) {
      this.dom.container.requestFullscreen().catch(err => console.error(err));
      this._showMainStateIcon('<i class="fa fa-expand"></i>');
    } else {
      document.exitFullscreen();
      this._showMainStateIcon('<i class="fa fa-compress"></i>');
    }
  }

  _toggleTheater() {
    this.dom.container.classList.toggle('theater');
    const isTheater = this.dom.container.classList.contains('theater');
    this._showMainStateIcon(isTheater ? '<i class="fa fa-square-o"></i>' : '<span class="fa fa-square-o"></span>');
  }

  _toggleMiniPlayer() {
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture();
      this._showMainStateIcon('<i class="fa fa-magnet"></i>');
    } else if (this.dom.video.requestPictureInPicture) {
      this.dom.video.requestPictureInPicture();
      this._showMainStateIcon('<i class="fa fa-exchange"></i>');
    }
  }

  _handleShortcuts(e) {
    // Only handle if the player is in view or was the last interacted with
    // For simplicity, we'll check if the click was within the container recently
    const tagName = document.activeElement.tagName.toLowerCase();
    if (tagName === 'input' || tagName === 'textarea') return;

    // Optional: Check if this instance is the one being targeted
    // For now, keeping it global as per original but we could scope it.

    if (e.key.match(/[0-9]/)) {
      const slot = parseInt(e.key);
      this.seek((this.dom.video.duration / 10) * slot);
    }

    switch (e.key.toLowerCase()) {
      case ' ': e.preventDefault(); this.toggle(); break;
      case 'f': this._toggleFullscreen(); break;
      case 'arrowright': this._seekRelative(this.options.seekStep, 'forward'); break;
      case 'arrowleft': this._seekRelative(-this.options.seekStep, 'backward'); break;
      case 't': this._toggleTheater(); break;
      case 'i': this._toggleMiniPlayer(); break;
      case 'm': this.toggleMute(); break;
    }
  }

  _formatTime(time) {
    const hours = Math.floor(time / 3600);
    const min = Math.floor((time / 60) % 60);
    const sec = Math.floor(time % 60);
    const f = (n) => n.toString().padStart(2, '0');
    return hours > 0 ? `${f(hours)}:${f(min)}:${f(sec)}` : `${f(min)}:${f(sec)}`;
  }

  _emit(event, data) {
    if (this.events[event]) {
      this.events[event].forEach(callback => callback(data));
    }
  }

  // --- Public API ---

  _ensureSource() {
    if (this._sourceActivated || !this.options.src) return;

    this.dom.source.src = this.options.src;
    this._sourceActivated = true;
    this.dom.video.load();
  }

  play() {
    this._ensureSource();
    const playPromise = this.dom.video.play();
    if (!playPromise || typeof playPromise.catch !== 'function') return playPromise;

    return playPromise.catch(error => {
      if (error?.name === 'AbortError') return;
      throw error;
    });
  }

  pause() {
    this.dom.video.pause();
  }

  toggle() {
    if (this.dom.video.paused) this.play();
    else this.pause();
  }

  seek(seconds) {
    this.dom.video.currentTime = Math.min(Math.max(0, seconds), this.dom.video.duration);
  }

  setSource(src) {
    this.options.src = src || '';
    this._sourceActivated = false;
    this.dom.source.removeAttribute('src');
    this.dom.video.removeAttribute('src');

    if (!this.options.lazySource && this.options.src) {
      this.dom.source.src = this.options.src;
      this._sourceActivated = true;
    }

    this.dom.video.load();
  }

  setVolume(value) {
    const vol = Math.min(Math.max(0, value), 1);
    this.dom.video.volume = vol;
    this.dom.currentVol.style.width = (vol * 100) + "%";
    this.state.isMuted = vol === 0;
    this._updateMuteIcon();
  }

  mute() {
    this.state.preMuteVolume = this.dom.video.volume || 1;
    this.setVolume(0);
  }

  unmute() {
    this.setVolume(this.state.preMuteVolume || 1);
  }

  toggleMute() {
    if (this.dom.video.volume > 0) this.mute();
    else this.unmute();
  }

  _updateMuteIcon() {
    const icon = this.dom.video.volume === 0 ? 'fa-volume-off' : 'fa-volume-up';
    this.dom.muteUnmuteBtn.innerHTML = `<i class="fa ${icon}"></i>`;
  }

  setPlaybackRate(rate) {
    this.dom.video.playbackRate = rate;
    this.dom.speedButtons.forEach(btn => {
      btn.classList.toggle('mvp-speed-active', parseFloat(btn.dataset.value) === rate);
    });
    this._showMainStateIcon(`<span style="font-size: 1.4rem">${rate}x</span>`);
  }

  on(event, callback) {
    if (!this.events[event]) this.events[event] = [];
    this.events[event].push(callback);
  }

  destroy() {
    // Remove all event listeners
    if (this._registeredEvents) {
      this._registeredEvents.forEach(({ target, type, handler }) => {
        target.removeEventListener(type, handler);
      });
    }
    // Clear HTML
    this.target.innerHTML = '';
    // Clear state
    if (this.state.timeout) clearTimeout(this.state.timeout);
  }
}

// Export for different environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MirrorVP;
} else {
  window.MirrorVP = MirrorVP;
}
