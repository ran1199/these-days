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

  // How the screenshots fill the browser window.
  // They're scaled to cover it completely (like a wallpaper). If the browser's
  // shape differs from your screen's, a little is cut off top/bottom or left/right.
  // anchorY decides where: 0 = keep the top (menu bar), 0.5 = cut evenly, 1 = keep the bottom (Dock).
  anchorY: 0.5,

  // ---------- Your screenshots (measure these with D after adding them) ----------
  mine: {
    menuBarHeight: 28,             // height of the menu bar

    // The These Days paw icon in the menu bar: its center, and size
    paw: { x: 1641, y: 14, size: 17, color: 'dark' },   // color: 'dark' or 'light' (match the other icons)

    // Invisible click areas  [left, top, width, height]
    close:          [110, 74, 20, 20],     // red window button       (on desktop-app.png)
    minimize:       [130, 74, 20, 20],     // yellow window button    (on desktop-app.png)
    fullscreen:     [150, 74, 20, 20],     // green window button     (on desktop-app.png)
    exitFullscreen: [54, 15, 20, 20],      // green button at the top (on desktop-fullscreen.png)
    appInDock:      [1084, 1005, 58, 58],  // the app's Dock icon: brings the window back
    share:          [956, 1005, 58, 58],   // a Dock icon that starts "screen sharing" (scene 7). Use null for none.

    // The app window's outline on desktop-app.png (Winnie never roams over it)
    appWindow: [96, 58, 1240, 780],

    // Winnie's home spot: the point on the desktop where his paws touch the ground
    winnieHome: { x: 1738, y: 976 },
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
    share:          [956, 1005, 58, 58],
    appWindow: [96, 58, 1240, 780],
    winnieHome: { x: 1738, y: 976 },
  },
};
