import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default", sessionRole: session.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = FocusController()
        window.makeKeyAndVisible()
        self.window = window
    }
}

final class FocusController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private var web: WKWebView!
    private let origin = "https://www.instagram.com"
    private var following: String { origin + "/?variant=following" }
    private var lastReelRedirect: URL?
    private var redirectTime = Date.distantPast

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.defaultWebpagePreferences.preferredContentMode = .mobile
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        if let file = Bundle.main.url(forResource: "focus", withExtension: "js"),
           let script = try? String(contentsOf: file, encoding: .utf8) {
            config.userContentController.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        } else {
            let label = UILabel()
            label.text = "Filtre Focus introuvable. Réinstalle l’application."
            label.numberOfLines = 0
            label.textAlignment = .center
            label.frame = view.bounds
            label.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            view.addSubview(label)
            return
        }
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = false
        web.translatesAutoresizingMaskIntoConstraints = false

        let bar = UIToolbar()
        bar.translatesAutoresizingMaskIntoConstraints = false
        func item(_ title: String, _ action: Selector) -> UIBarButtonItem {
            UIBarButtonItem(title: title, style: .plain, target: self, action: action)
        }
        func space() -> UIBarButtonItem { UIBarButtonItem(barButtonSystemItem: .flexibleSpace, target: nil, action: nil) }
        bar.items = [UIBarButtonItem(image: UIImage(systemName: "chevron.left"), style: .plain, target: self, action: #selector(back)), space(), item("Abonn.", #selector(feed)), space(), item("Stories", #selector(stories)), space(), item("Recherche", #selector(search)), space(), item("DM", #selector(messages))]
        view.addSubview(bar)
        view.addSubview(web)
        NSLayoutConstraint.activate([
            bar.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            bar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            bar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            web.topAnchor.constraint(equalTo: bar.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            web.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor)
        ])
        load(following)
    }

    private func load(_ string: String) {
        guard let url = URL(string: string) else { return }
        web.load(URLRequest(url: url))
    }
    @objc private func back() { if web.canGoBack { web.goBack() } else { feed() } }
    @objc private func feed() { load(following) }
    @objc private func stories() { load(origin + "/") }
    @objc private func search() { load(origin + "/explore/") }
    @objc private func messages() { load(origin + "/direct/inbox/") }

    private func allowed(_ url: URL) -> Bool {
        guard url.scheme == "https", let host = url.host?.lowercased() else { return false }
        return host == "instagram.com" || host.hasSuffix(".instagram.com")
    }

    private func reelID(_ url: URL?) -> String? {
        guard let url else { return nil }
        let parts = url.path.split(separator: "/")
        guard parts.count >= 2, parts[0] == "reel" || parts[0] == "reels" else { return nil }
        return String(parts[1])
    }

    private func normalized(_ url: URL) -> URL {
        let parts = url.path.split(separator: "/")
        if parts.first == "reels" {
            if let id = reelID(url) { return URL(string: origin + "/reel/" + id + "/") ?? url }
            return URL(string: following) ?? url
        }
        return url
    }

    private func route(_ url: URL, in webView: WKWebView) {
        guard allowed(url) else { return }
        if let current = reelID(webView.url), let next = reelID(url), current != next { return }
        let target = normalized(url)
        // If Instagram insists on redirecting back to its scrolling viewer, stop rather than loop.
        if target != url {
            if lastReelRedirect == target && Date().timeIntervalSince(redirectTime) < 3 { return }
            lastReelRedirect = target
            redirectTime = Date()
        }
        webView.load(URLRequest(url: target))
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if action.targetFrame?.isMainFrame == false { decisionHandler(.allow); return }
        if !allowed(url) { decisionHandler(.cancel); return }
        if let current = reelID(webView.url), let next = reelID(url), current != next {
            decisionHandler(.cancel); return
        }
        if normalized(url) != url {
            decisionHandler(.cancel)
            route(url, in: webView)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if action.targetFrame == nil, let url = action.request.url { route(url, in: webView) }
        return nil
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let ns = error as NSError
        guard ns.code != NSURLErrorCancelled, ns.code != 102, presentedViewController == nil else { return }
        let alert = UIAlertController(title: "Connexion impossible", message: "Vérifie ta connexion puis réessaie.", preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Réessayer", style: .default) { [weak self] _ in
            if webView.url == nil { self?.feed() } else { webView.reload() }
        })
        alert.addAction(UIAlertAction(title: "Fermer", style: .cancel))
        present(alert, animated: true)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
}
