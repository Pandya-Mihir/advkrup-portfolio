// Renders page 1 of a PDF to PNG on a white background.
// Usage: swift render-pdf.swift <in.pdf> <out.png> <scale>
// The DSIRDA plans have a transparent background; without the white fill
// they render black and the legend and title text disappear.
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments
guard args.count == 4, let scale = Double(args[3]),
      let doc = CGPDFDocument(URL(fileURLWithPath: args[1]) as CFURL),
      let page = doc.page(at: 1) else {
  FileHandle.standardError.write("usage: render-pdf.swift <in.pdf> <out.png> <scale>\n".data(using: .utf8)!)
  exit(1)
}

let box = page.getBoxRect(.mediaBox)
let width = Int(box.width * CGFloat(scale))
let height = Int(box.height * CGFloat(scale))
let ctx = CGContext(
  data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
  space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
ctx.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
ctx.fill(CGRect(x: 0, y: 0, width: width, height: height))
ctx.interpolationQuality = .high
ctx.scaleBy(x: CGFloat(scale), y: CGFloat(scale))
ctx.translateBy(x: -box.origin.x, y: -box.origin.y)
ctx.drawPDFPage(page)

let dest = CGImageDestinationCreateWithURL(
  URL(fileURLWithPath: args[2]) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, ctx.makeImage()!, nil)
CGImageDestinationFinalize(dest)
print(width, height)
