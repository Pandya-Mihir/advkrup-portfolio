// Reads PDF pages with macOS Vision text recognition, for jantri PDFs whose
// fonts carry no usable text (GARVI's Ahmedabad AMC/AUDA book stores glyph
// numbers, not characters). Prints one JSON object per page:
//   {"page":1,"w":612,"h":792,"lines":[["TP/10/1",72.0,269.1,110.3,277.0,0.99],...]}
// with x0,y0,x1,y1 in PDF points from the top-left and Vision's confidence.
//
//   swiftc -O scripts/jantri/ocr.swift -o scripts/jantri/.ocr
//   scripts/jantri/.ocr file.pdf [firstPage lastPage] > file.ocr.jsonl
import AppKit
import Foundation
import PDFKit
import Vision

let args = CommandLine.arguments
guard let doc = PDFDocument(url: URL(fileURLWithPath: args[1])) else { exit(1) }
let first = args.count > 2 ? Int(args[2])! : 1
let last = args.count > 3 ? min(Int(args[3])!, doc.pageCount) : doc.pageCount
let scale: CGFloat = 4

func esc(_ s: String) -> String {
  s.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "\"", with: "\\\"")
}

for p in first...last {
  autoreleasepool {
    guard let page = doc.page(at: p - 1) else { return }
    let box = page.bounds(for: .mediaBox)
    let w = Int(box.width * scale), h = Int(box.height * scale)
    let cs = CGColorSpaceCreateDeviceGray()
    guard let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0,
                              space: cs, bitmapInfo: CGImageAlphaInfo.none.rawValue) else { return }
    ctx.setFillColor(gray: 1, alpha: 1)
    ctx.fill(CGRect(x: 0, y: 0, width: w, height: h))
    ctx.scaleBy(x: scale, y: scale)
    page.draw(with: .mediaBox, to: ctx)
    guard let image = ctx.makeImage() else { return }

    let req = VNRecognizeTextRequest()
    req.recognitionLevel = .accurate
    req.usesLanguageCorrection = false
    req.recognitionLanguages = ["en-US"]
    try? VNImageRequestHandler(cgImage: image, options: [:]).perform([req])

    var lines: [String] = []
    for obs in req.results ?? [] {
      guard let cand = obs.topCandidates(1).first else { continue }
      let b = obs.boundingBox // normalised, origin bottom-left
      let x0 = b.minX * box.width, x1 = b.maxX * box.width
      let y0 = (1 - b.maxY) * box.height, y1 = (1 - b.minY) * box.height
      lines.append(String(format: "[\"%@\",%.1f,%.1f,%.1f,%.1f,%.2f]", esc(cand.string), x0, y0, x1, y1, cand.confidence))
    }
    let out = String(format: "{\"page\":%d,\"w\":%.0f,\"h\":%.0f,\"lines\":[", p, box.width, box.height)
      + lines.joined(separator: ",") + "]}\n"
    FileHandle.standardOutput.write(out.data(using: .utf8)!)
  }
}
