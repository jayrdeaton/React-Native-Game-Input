import ExpoModulesCore
import UIKit

// The hardware keyboard, for src/keys/useKeyEvents.ts: every key going down and coming up while JS is
// listening, on a Mac running the iOS app and on an iPad or iPhone with a keyboard attached. React Native
// has no key events on iOS. It sends what UIKit reports (the HID usage and the characters it types), and
// hidKeys.ts names them the way the web's KeyboardEvent does. `isMac` is what
// src/keys/tellMac.ts hands @rific/core, for useIsTouchPrimaryDevice.
public final class TasticInputModule: Module {
  // Main thread only.
  private var catcher: KeyCatcherView?

  public func definition() -> ModuleDefinition {
    Name("TasticInput")

    Constant("isMac") { () -> Bool in
      ProcessInfo.processInfo.isiOSAppOnMac
    }

    Events("onKey")

    // Expo calls these for the first listener added and the last one removed. The main queue runs them in order.
    OnStartObserving { [weak self] in
      DispatchQueue.main.async { self?.startCatching() }
    }

    OnStopObserving { [weak self] in
      DispatchQueue.main.async { self?.stopCatching() }
    }

    OnAppBecomesActive { [weak self] in
      DispatchQueue.main.async { _ = self?.catcher?.becomeFirstResponder() }
    }

    OnDestroy {
      DispatchQueue.main.async { self.stopCatching() }
    }
  }

  private func startCatching() {
    guard catcher == nil, let window = Self.keyWindow() else { return }
    let view = KeyCatcherView { [weak self] type, usage, characters in
      self?.sendEvent("onKey", ["type": type, "usage": usage, "characters": characters])
    }
    window.addSubview(view)
    view.becomeFirstResponder()
    catcher = view
  }

  private func stopCatching() {
    _ = catcher?.resignFirstResponder()
    catcher?.removeFromSuperview()
    catcher = nil
  }

  private static func keyWindow() -> UIWindow? {
    let windows = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap { $0.windows }
    return windows.first { $0.isKeyWindow } ?? windows.first
  }
}

// An empty view that holds the keyboard's focus. Key presses go to the first responder, and one it handles
// stops there, which also keeps a Mac from beeping at it.
final class KeyCatcherView: UIView {
  private let onKey: (String, Int, String) -> Void
  // The keys down now, so each goes down once and always comes up.
  private var held: [Int: String] = [:]

  init(onKey: @escaping (String, Int, String) -> Void) {
    self.onKey = onKey
    super.init(frame: .zero)
    accessibilityElementsHidden = true
    NotificationCenter.default.addObserver(self, selector: #selector(windowBecameKey), name: UIWindow.didBecomeKeyNotification, object: nil)
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  override var canBecomeFirstResponder: Bool { true }

  @objc private func windowBecameKey(_ notification: Notification) {
    if let window, notification.object as? UIWindow === window { becomeFirstResponder() }
  }

  // Whatever takes the focus also takes the key ups, so the keys held now come up here.
  override func resignFirstResponder() -> Bool {
    let resigned = super.resignFirstResponder()
    if resigned { releaseAll() }
    return resigned
  }

  override func pressesBegan(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
    var unhandled = Set<UIPress>()
    for press in presses {
      // Command shortcuts (Quit, Close, Full Screen) stay the system's.
      guard let key = press.key, !key.modifierFlags.contains(.command) else {
        unhandled.insert(press)
        continue
      }
      let usage = key.keyCode.rawValue
      if held[usage] == nil {
        held[usage] = key.characters
        onKey("down", usage, key.characters)
      }
    }
    if !unhandled.isEmpty { super.pressesBegan(unhandled, with: event) }
  }

  override func pressesEnded(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
    let unhandled = release(presses)
    if !unhandled.isEmpty { super.pressesEnded(unhandled, with: event) }
  }

  override func pressesCancelled(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
    let unhandled = release(presses)
    if !unhandled.isEmpty { super.pressesCancelled(unhandled, with: event) }
  }

  // The presses that weren't ours.
  private func release(_ presses: Set<UIPress>) -> Set<UIPress> {
    presses.filter { press in
      guard let usage = press.key?.keyCode.rawValue, let characters = held.removeValue(forKey: usage) else { return true }
      onKey("up", usage, characters)
      return false
    }
  }

  private func releaseAll() {
    let keys = held
    held = [:]
    for (usage, characters) in keys { onKey("up", usage, characters) }
  }
}
