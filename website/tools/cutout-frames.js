// ─────────────────────────────────────────────────────────────
// cutout-frames.js — finds Winnie in every frame of a video and
// saves a black-and-white "mask" for each frame (white = Winnie).
//
// It uses the same Apple engine as "Copy Subject" in Photos
// (the Vision framework, built into macOS 14+). Nothing leaves this Mac.
//
// Used by convert-clips.command; you don't need to run it yourself.
//   osascript -l JavaScript tools/cutout-frames.js <frames-folder> <masks-folder>
// ─────────────────────────────────────────────────────────────
ObjC.import('Vision');
ObjC.import('CoreImage');
ObjC.import('AppKit');

function run(argv) {
  const inDir = argv[0], outDir = argv[1];
  const fm = $.NSFileManager.defaultManager;
  const names = ObjC.deepUnwrap(fm.contentsOfDirectoryAtPathError(inDir, null))
    .filter(function (n) { return n.endsWith('.png'); }).sort();
  let missing = 0, maxInstances = 0;

  names.forEach(function (name) {
    const url = $.NSURL.fileURLWithPath(inDir + '/' + name);
    const handler = $.VNImageRequestHandler.alloc.initWithURLOptions(url, $({}));
    const request = $.VNGenerateForegroundInstanceMaskRequest.alloc.init;
    handler.performRequestsError($([request]), null);
    const results = request.results;
    const result = (results && !results.isNil() && results.count) ? results.firstObject : null;
    let ci;
    if (result && !result.isNil() && result.allInstances.count) {
      maxInstances = Math.max(maxInstances, result.allInstances.count);
      // A soft-edged mask the size of the frame, covering everything Vision found
      const buffer = result.generateScaledMaskForImageForInstancesFromRequestHandlerError(result.allInstances, handler, null);
      ci = $.CIImage.imageWithCVPixelBuffer(buffer);
    } else {
      missing++;                    // he wasn't found in this frame: save an empty (black) mask
      const img = $.NSImage.alloc.initWithContentsOfURL(url);
      ci = $.CIImage.imageWithColor($.CIColor.colorWithRedGreenBlue(0, 0, 0))
        .imageByCroppingToRect($.NSMakeRect(0, 0, img.size.width, img.size.height));
    }
    $.NSBitmapImageRep.alloc.initWithCIImage(ci)
      .representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $())
      .writeToFileAtomically(outDir + '/' + name, true);
  });
  return names.length + ' frames, ' + missing + ' without Winnie, up to ' + maxInstances + ' subject(s) per frame';
}
