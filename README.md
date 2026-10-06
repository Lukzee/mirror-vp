# Mirror Video Player (Mirror VP) SDK

A standalone, reusable, and embeddable video player SDK designed for LMS platforms and modern web applications.

## Features
- **Class-based API**: Multiple instances on a single page.
- **Dynamic Injection**: No need for pre-existing HTML structure.
- **Namespaced Styles**: CSS is fully namespaced (`mvp-*`) to prevent collisions.
- **Responsive**: Container-scoped and mobile-friendly.
- **Event System**: Hook into player lifecycle events.

## Installation

Include the CSS and JS files in your project:

```html
<link rel="stylesheet" href="mirror-vp.css">
<script src="mirror-vp.js"></script>
```

*Note: Mirror VP uses FontAwesome for icons. Ensure it is available in your project.*

## Usage

```javascript
const player = new MirrorVP('#player-container', {
  src: 'path/to/video.mp4',
  autoplay: false,
  muted: false,
  poster: 'path/to/poster.jpg',
  playbackRates: [0.5, 1, 1.5, 2],
  defaultPlaybackRate: 1,
  preload: 'metadata', // 'auto' (default), 'metadata', or 'none'
  lazySource: false // set true to attach the source only when play() is called
});

// Listen to events
player.on('play', () => console.log('Video started!'));

// Control the player
player.play();
player.seek(30); // Seek to 30 seconds
```

## API Reference

### Constructor
`new MirrorVP(target, options)`
- `target`: CSS selector or DOM element.
- `options`: Configuration object.
- `preload`: `'auto'`, `'metadata'`, or `'none'`; defaults to `'auto'` for backwards compatibility.
- `lazySource`: When `true`, the source is not attached until `play()` is called. Useful with `preload: 'none'` to avoid any speculative media request.

### Methods
- `play()`: Start playback.
- `pause()`: Pause playback.
- `toggle()`: Toggle play/pause.
- `seek(seconds)`: Seek to specific time.
- `setSource(src)`: Change video source.
- `setVolume(value)`: Set volume (0 to 1).
- `mute()`: Mute the player.
- `unmute()`: Unmute the player.
- `destroy()`: Clean up the player and remove from DOM.

### Events
- `play`: Fired when video starts playing.
- `pause`: Fired when video is paused.
- `ended`: Fired when video reaches the end.
- `timeupdate`: Fired during playback (contains `currentTime` and `duration`).
