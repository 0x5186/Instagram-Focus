# Instagram Focus Web v1.0.1
Standalone unofficial iPhone app using WKWebView and instagram.com. No Instagram binary, private API, server, or credentials in GitHub. Login is handled by Instagram; cookies remain on the device. External top-level navigation is blocked, so Facebook sign-in and some external links may not work.

Build from Actions > Build Instagram Focus Web. Download and unzip the artifact, then sign the .ipa with Sideloadly. Keep the official Instagram app until tested. No secrets or input IPA are needed.

Default feed requests Instagram's Following variant. Stories button opens normal home (recommendation filtering there is heuristic). Search opens Explore with post tiles hidden; DM links to swipeable reel routes are normalized to a single reel permalink. Feed autoplay is blocked until a user clicks the relevant video/card. No Focus settings toggle.

Limitations: DOM rules and routes may change with Instagram's A/B tests. Following route, search, login, story tray, photo uploads, DMs and individual reel playback must be tested with a real device/account. No native push notifications implemented. This is not a guaranteed complete distraction filter. JS tests cover pure route/label functions, not the live site. Unsigned binary has to be signed and installed by the user.

Login troubleshooting: start on the official sign-in page if no Instagram session cookie is present. Focus is enabled only on authenticated non-authentication pages. CAPTCHA/verification are untouched. If Instagram still loops, test the official website in Safari; embedded WebKit compatibility is not guaranteed.
