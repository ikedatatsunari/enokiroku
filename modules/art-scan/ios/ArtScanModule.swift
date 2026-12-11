import ExpoModulesCore
import UIKit
import VisionKit

/// 紙の絵を「書類スキャン」と同じ仕組みで取り込む。
/// 紙の四隅を自動で見つけて台形補正し、続けて何枚でも撮れる（1ページ＝1作品）。
public class ArtScanModule: Module {
  private var pending: ScanDelegate?

  public func definition() -> ModuleDefinition {
    Name("ArtScan")

    Function("isAvailable") { () -> Bool in
      #if targetEnvironment(simulator)
        return false
      #else
        return VNDocumentCameraViewController.isSupported
      #endif
    }

    AsyncFunction("scan") { (promise: Promise) in
      guard VNDocumentCameraViewController.isSupported else {
        promise.reject("ERR_UNAVAILABLE", "この端末ではスキャンを使えません")
        return
      }
      guard let top = self.appContext?.utilities?.currentViewController() else {
        promise.reject("ERR_NO_VC", "画面を開けませんでした")
        return
      }
      let scanner = VNDocumentCameraViewController()
      let delegate = ScanDelegate { [weak self] uris, error in
        self?.pending = nil
        if let error = error {
          promise.reject("ERR_SCAN", error.localizedDescription)
        } else {
          promise.resolve(uris)
        }
      }
      self.pending = delegate
      scanner.delegate = delegate
      scanner.modalPresentationStyle = .fullScreen
      top.present(scanner, animated: true)
    }.runOnQueue(.main)
  }
}

final class ScanDelegate: NSObject, VNDocumentCameraViewControllerDelegate {
  private let done: ([String], Error?) -> Void

  init(done: @escaping ([String], Error?) -> Void) {
    self.done = done
  }

  func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFinishWith scan: VNDocumentCameraScan) {
    let dir = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("scan", isDirectory: true)
    try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    var uris: [String] = []
    for i in 0..<scan.pageCount {
      let image = scan.imageOfPage(at: i)
      guard let data = image.jpegData(compressionQuality: 0.9) else { continue }
      let file = dir.appendingPathComponent(UUID().uuidString + ".jpg")
      if (try? data.write(to: file)) != nil {
        uris.append(file.absoluteString)
      }
    }
    controller.dismiss(animated: true) { self.done(uris, nil) }
  }

  func documentCameraViewControllerDidCancel(_ controller: VNDocumentCameraViewController) {
    controller.dismiss(animated: true) { self.done([], nil) }
  }

  func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFailWithError error: Error) {
    controller.dismiss(animated: true) { self.done([], error) }
  }
}
