// ─────────────────────────────────────────────────────────────
// web-photo.js — makes a small, private copy of a photo for the web page.
//
//   • turned the right way up (iPhone photos store their rotation separately)
//   • scaled down so the longest side is at most <max> pixels
//   • saved as JPEG with NO hidden information inside: no GPS location,
//     no camera or phone details (the copy is a fresh picture)
//   • reads JPEG, HEIC and PNG
//
// Used by update-assets.command; you don't need to run it yourself.
//   osascript -l JavaScript tools/web-photo.js <in> <out.jpg> <max>
// ─────────────────────────────────────────────────────────────
ObjC.import('CoreImage');
ObjC.import('AppKit');

function run(argv) {
  const inPath = argv[0], outPath = argv[1], max = Number(argv[2] || 1200);
  const options = $.NSDictionary.dictionaryWithObjectForKey(true, $.kCIImageApplyOrientationProperty);
  let image = $.CIImage.imageWithContentsOfURLOptions($.NSURL.fileURLWithPath(inPath), options);
  if (!image || image.isNil()) throw new Error('could not read ' + inPath);

  // Scale down (never up) with a high-quality filter
  const size = image.extent.size;
  const scale = Math.min(1, max / Math.max(size.width, size.height));
  if (scale < 1) {
    const f = $.CIFilter.filterWithName('CILanczosScaleTransform');
    f.setValueForKey(image, 'inputImage');
    f.setValueForKey($.NSNumber.numberWithDouble(scale), 'inputScale');
    f.setValueForKey($.NSNumber.numberWithDouble(1), 'inputAspectRatio');
    image = f.valueForKey('outputImage');
  }

  // Render into a brand-new picture (so nothing from the original's metadata comes along)
  const rep = $.NSBitmapImageRep.alloc.initWithCIImage(image);
  const props = $.NSDictionary.dictionaryWithObjectForKey($.NSNumber.numberWithDouble(0.84), $.NSImageCompressionFactor);
  const data = rep.representationUsingTypeProperties($.NSBitmapImageFileTypeJPEG, props);
  if (!data.writeToFileAtomically(outPath, true)) throw new Error('could not save ' + outPath);
  return rep.pixelsWide + '×' + rep.pixelsHigh;
}
