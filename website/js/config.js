/* ==========================================================
   These Days — where things are on the screenshots
   ----------------------------------------------------------
   All positions are in SCREENSHOT PIXELS: open the screenshot
   in Preview, or press D on the page and point at something —
   the overlay shows the position under the cursor.

   x = pixels from the left edge, y = pixels from the top.
   A box is [left, top, width, height].

   "mine"    → used once all three of your screenshots are in
               assets/desktop/  (edit these numbers after adding them)
   "standIn" → used until then (matches the stand-in screenshots)
   ========================================================== */

window.SCREEN_SETTINGS = {

  // How the screenshots sit in the browser window.
  // The whole Mac screen always fits (nothing cut off: menu bar and Dock stay visible),
  // centered on a white page with this much white space around it, in browser pixels.
  // (It's a share of the window's smaller side, so it looks the same on any screen: 0.04 = 4%.)
  screenMargin: 0.04,
  screenCorner: 12,       // rounded corners of the "screen", in browser pixels

  // Winnie, his toy, the polaroid and the captions grow and shrink with the screen.
  // Their sizes in the code are right when the screen is shown at this scale
  // (46% of the screenshot's size: your MacBook, Chrome in full screen).
  sizeReference: 0.46,

  // Winnie's size on the desktop (his toy and the polaroid follow): 1 = original, 0.8 = 20% smaller.
  winnieSize: 0.8,

  // ---------- Your screenshots (3024 × 1890, measured with D) ----------
  // Made from your MacBook screen: Keynote ("Spring Campaign") on your sunset wallpaper.
  // Your desktop files were left out; the strip of sky under the menu bar was trimmed
  // so the shape matches Chrome in full screen on your Mac.
  mine: {
    menuBarHeight: 74,

    // The paw sits between the battery and Wi-Fi icons, evenly spaced like a real menu bar
    // (the battery and Wi-Fi icons were moved closer together in the screenshots); white like them
    paw: { x: 2509, y: 37, size: 42, color: 'light' },

    close:           [79, 100, 28, 28],      // Keynote's red button
    minimize:        [119, 100, 28, 28],     // yellow button
    fullscreen:      [159, 100, 28, 28],     // green button
    exitFullscreen:  [0, 0, 240, 60],        // top-left corner in full screen (Esc works too)
    appInDock:       [1524, 1778, 80, 80],   // Keynote's Dock icon
    minimizedInDock: [2497, 1773, 83, 90],   // the minimized window's thumbnail in the Dock
    share:           null,                   // no "call" app in your Dock: use key 7 for screen sharing

    appWindow: [66, 86, 1400, 1610],         // the Keynote window
    winnieHome: { x: 2700, y: 1700 },        // bottom-right, just above the Dock (room for him standing side-on)
  },

  // ---------- Stand-in screenshots (assets/desktop/stand-in/) ----------
  standIn: {
    menuBarHeight: 28,
    paw: { x: 1641, y: 14, size: 17, color: 'dark' },
    close:          [110, 74, 20, 20],
    minimize:       [130, 74, 20, 20],
    fullscreen:     [150, 74, 20, 20],
    exitFullscreen: [54, 15, 20, 20],
    appInDock:      [1084, 1005, 58, 58],
    minimizedInDock: null,
    share:          [956, 1005, 58, 58],
    appWindow: [96, 58, 1240, 780],
    winnieHome: { x: 1738, y: 976 },
  },
};
