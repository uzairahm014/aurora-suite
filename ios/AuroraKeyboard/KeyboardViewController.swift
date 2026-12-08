import UIKit

/// Themed keyboard extension. Enable it in
/// Settings → General → Keyboard → Keyboards → Add New Keyboard → Aurora Keys.
/// It reads the palette from the shared App Group, so the keyboard follows the
/// Studio theme. No network access, no key logging.
final class KeyboardViewController: UIInputViewController, UIInputViewAudioFeedback {

    var enableInputClicksWhenVisible: Bool { true }

    private let rows: [[String]] = [
        ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
        ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
        ["z", "x", "c", "v", "b", "n", "m"]
    ]
    private var shifted = false
    private var accent = UIColor(red: 0.43, green: 0.36, blue: 1, alpha: 1)
    private var background = UIColor(white: 0.04, alpha: 1)

    override func viewDidLoad() {
        super.viewDidLoad()
        loadTheme()
        buildKeyboard()
    }

    private func loadTheme() {
        let defaults = UserDefaults(suiteName: "group.com.aurora.client")
        if let hex = defaults?.string(forKey: "accentHex") {
            accent = UIColor(hex: hex) ?? accent
        }
        view.backgroundColor = background
    }

    private func buildKeyboard() {
        let stack = UIStackView()
        stack.axis = .vertical
        stack.spacing = 8
        stack.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(stack)

        for row in rows {
            stack.addArrangedSubview(makeRow(row))
        }

        let bottom = UIStackView()
        bottom.axis = .horizontal
        bottom.spacing = 6
        bottom.distribution = .fillEqually
        bottom.addArrangedSubview(makeKey(shifted ? "⇧" : "⇧", action: #selector(toggleShift)))
        bottom.addArrangedSubview(makeKey("space", action: #selector(insertSpace), wide: true))
        bottom.addArrangedSubview(makeKey("⌫", action: #selector(deleteBackward)))
        bottom.addArrangedSubview(makeKey("⏎", action: #selector(insertReturn)))
        stack.addArrangedSubview(bottom)

        NSLayoutConstraint.activate([
            stack.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 6),
            stack.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -6),
            stack.topAnchor.constraint(equalTo: view.topAnchor, constant: 8),
            stack.bottomAnchor.constraint(equalTo: view.bottomAnchor, constant: -8),
            view.heightAnchor.constraint(greaterThanOrEqualToConstant: 260)
        ])
    }

    private func makeRow(_ keys: [String]) -> UIStackView {
        let row = UIStackView()
        row.axis = .horizontal
        row.spacing = 5
        row.distribution = .fillEqually
        for key in keys {
            row.addArrangedSubview(makeKey(shifted ? key.uppercased() : key, action: #selector(tapKey(_:))))
        }
        return row
    }

    private func makeKey(_ title: String, action: Selector, wide: Bool = false) -> UIButton {
        let button = UIButton(type: .system)
        button.setTitle(title, for: .normal)
        button.titleLabel?.font = .systemFont(ofSize: wide ? 14 : 19, weight: .medium)
        button.setTitleColor(.white, for: .normal)
        button.backgroundColor = UIColor(white: 1, alpha: 0.12)
        button.layer.cornerRadius = 7
        button.layer.borderWidth = 0.5
        button.layer.borderColor = accent.withAlphaComponent(0.35).cgColor
        button.heightAnchor.constraint(equalToConstant: 44).isActive = true
        button.addTarget(self, action: action, for: .touchUpInside)
        return button
    }

    @objc private func tapKey(_ sender: UIButton) {
        guard let title = sender.currentTitle else { return }
        textDocumentProxy.insertText(shifted ? title.uppercased() : title)
        UIDevice.current.playInputClick()
        if shifted { toggleShift() }
    }

    @objc private func toggleShift() {
        shifted.toggle()
        for case let row as UIStackView in view.subviews.first?.subviews ?? [] {
            for case let key as UIButton in row.arrangedSubviews where key.currentTitle?.count == 1 {
                key.setTitle(shifted ? key.currentTitle?.uppercased() : key.currentTitle?.lowercased(), for: .normal)
            }
        }
    }

    @objc private func insertSpace() { textDocumentProxy.insertText(" ") }
    @objc private func insertReturn() { textDocumentProxy.insertText("\n") }
    @objc private func deleteBackward() { textDocumentProxy.deleteBackward() }

    override func traitCollectionDidChange(_ previousTraitCollection: UITraitCollection?) {
        super.traitCollectionDidChange(previousTraitCollection)
        refreshAppearance()
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        refreshAppearance()
    }

    private func refreshAppearance() {
        let dark = traitCollection.userInterfaceStyle == .dark
        background = dark ? UIColor(white: 0.04, alpha: 1) : UIColor(white: 0.96, alpha: 1)
        view.backgroundColor = background
    }
}

extension UIColor {
    convenience init?(hex: String) {
        let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        guard cleaned.count == 6, let value = UInt32(cleaned, radix: 16) else { return nil }
        self.init(red: CGFloat((value >> 16) & 0xFF) / 255,
                  green: CGFloat((value >> 8) & 0xFF) / 255,
                  blue: CGFloat(value & 0xFF) / 255,
                  alpha: 1)
    }
}
