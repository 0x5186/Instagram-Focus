# Instagram Focus

Based on SCInsta v1.1.1 and upstream CI fix 7bb7180. GPL-3.0; upstream attribution and license retained.

Only selected Focus hooks are compiled; settings entry and unrelated tweak hooks are excluded. Restrictions are hard-coded. Stories, feed, search, creation and DMs are intended to remain available. The scrolling hook does not remove the reel player. Compatibility, including DM reels and alternate entry points, must be tested on-device.

## Builds
Use a **private standalone repository** (not a public fork) or local build for personal IPA files obtained lawfully. GitHub public forks cannot generally be made private. Copy the source including submodules and workflow into a private repo. Set Actions secrets INSTAGRAM_STABLE_IPA_URL and INSTAGRAM_EXPERIMENTAL_IPA_URL to your own temporary HTTPS source URLs. The workflow skips public repos to avoid exposing IPA artifacts. Stable accepts 418.2.0 only; experimental accepts newer versions. The upstream packaging script is retained. Download the private artifact and sign with Sideloadly.

## Test checklist
Launch/login; feed and stories; account search; publish photo; DM send/receive; open a shared reel; verify swiping and automatic advancing are blocked; verify Reels tab absent; verify suggested feed and Explore grid hidden; verify feed videos do not autoplay; verify no tweak menu. If experimental fails, use stable. Neither mode has been built or tested by this patch.
