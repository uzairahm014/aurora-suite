# Aurora launch kit

Live site: <https://aurora-suite.vercel.app>

Aurora is in a free launch. Every feature is unlocked while the live counter
grows to **100,000 people**. There is no paywall, no card and no Premium page.
At 100,000, the paid plan switches on automatically, but only when a payment
route is configured. Until then, the site stays free and says why.

The counter adds one anonymous browser per 30 days. It is a reach number, not
an audited user count. Do not buy traffic or use bots: the switch is meant to
follow real people.

## What to say

Short version:

> Aurora is an iOS signing and media suite. Sign and install with your own
> certificate, move photos and videos, and flash Apple-signed iOS. Every feature
> is free while it grows. No Apple ID is ever needed.
>
> Web signing needs a connected signer. The portable Windows EXE signs and
> installs locally with your own `.p12` and `.mobileprovision`.

Long version:

> Aurora signs and installs iOS apps with a certificate you own. It also moves
> photos and videos at the quality you pick, and restores Apple-signed iOS over
> USB through its Windows agent. The whole suite is free until 100,000 people
> join. No card, no Premium page. Web signing needs a connected signer; the
> portable Windows EXE signs locally. Try it: <https://aurora-suite.vercel.app>

## What not to say

- Do not say Aurora can jailbreak iOS 17–27. No public jailbreak exists.
- Do not say it installs unsigned firmware. Only Apple-signed builds install.
- Do not say it makes iOS installs faster than Apple allows. Premium only adds
  queue priority and more parallel jobs.
- Do not say it unlocks iCloud, bypasses activation, or saves blobs.
- Do not ask for an Apple ID, password or 2FA code. A `.p12` is a certificate
  file, not an account. There is deliberately no route that sends user
  credentials to the owner.
- Do not promise that every device or every certificate will work. The user's
  certificate must include the device UDID.

## Channels

Post where self-promotion is allowed. Read the rules of each community first.
One clear post is better than repeated drops.

- **X / Twitter**: a 20-second screen recording plus the link.
- **Reddit**: r/sideloaded, r/jailbreak (read the rules; no jailbreak claim),
  r/ios, r/applehelp. Use a plain title and answer questions in the thread.
- **Discord / Telegram**: iOS and sideloading servers. Ask a moderator first.
- **Product Hunt**: launch with the OG image, a short demo and a maker comment.
- **Hacker News**: “Show HN: Aurora – open-source iOS signing and media suite.”
  Be ready for hard questions about certificates and iOS limits.
- **TikTok / Reels / Shorts**: 30-second demo. Show the certificate upload,
  signing, install and media transfer. Put the link in the profile.
- **GitHub**: the repository is public. Add topics and a clear README; the
  release page holds the binaries.
- **Email / WhatsApp**: send it to people who ask for sideloading help. Do not
  mass-message strangers.

## 30-second demo script

1. **0–3s** — “This is Aurora. It signs iOS apps with a certificate you own.”
2. **3–8s** — Certificates → add `.p12` + `.mobileprovision`. Show the expiry
   and device count.
3. **8–14s** — Drop an IPA → Sign. Show the real zsign result.
4. **14–20s** — Install over USB from the Windows agent, or open the OTA link
   on the phone.
5. **20–26s** — Media transfer: pick photos and videos, choose Original, export.
   Show the Files → Share → Save route on iPhone.
6. **26–30s** — “Every feature is free while Aurora grows. No Apple ID. Link in
   the bio.”

## Launch sequence

**Day 0**

- Deploy the site and confirm the counter is visible.
- Confirm the downloads, `robots.txt`, `sitemap.xml` and OG image are live.
- Confirm the five guide pages return 200 and contain visible text.
- Submit the pages with `npm run indexnow`. Then add the sitemap in Google
  Search Console and Bing Webmaster Tools. These accounts belong to the owner.
- Update the GitHub repository description, homepage and topics.
- Post the launch note on the project's own channels.

**Day 1**

- Post one demo to X and one to the most relevant subreddit. Reply to every
  question with a real answer.
- Ask five people who sideload apps to try the certificate flow and report what
  broke.

**Week 1**

- Publish a short troubleshooting post: certificate errors, device UDID,
  provisioning expiry, blocked Apple hosts.
- Add the most-asked question to the Documentation page.
- Do not repeat the same post in the same community. Share a new demo instead.

## Assets

- OG / social image: <https://aurora-suite.vercel.app/assets/img/aurora-social.png>
- Live app: <https://aurora-suite.vercel.app>
- Signing guide: <https://aurora-suite.vercel.app/ios-signing.html>
- Media guide: <https://aurora-suite.vercel.app/transfer-media.html>
- Flash guide: <https://aurora-suite.vercel.app/flash-ios.html>
- iPhone 300: <https://aurora-suite.vercel.app/iphone-tools.html>
- Guide hub: <https://aurora-suite.vercel.app/guides.html>
- Source: <https://github.com/uzairahm014/aurora-suite>
- Release: <https://github.com/uzairahm014/aurora-suite/releases/tag/v2.0.0>

The app search now finds pages, guides and apps. Search terms such as “sign”,
“certificate”, “transfer”, “video”, “flash”, “download”, “battery” or
“jailbreak” show a result before the app catalog.

The app has a **Share** button in the launch strip and a share row on Overview.
It opens WhatsApp, X, Reddit or email with the live link. It never posts by
itself.

## The switch

- Before 100,000: free access, no ads, 500 items, all qualities, Smart Flash,
  fast lane.
- At 100,000 with `STRIPE_SECRET_KEY` or `PREMIUM_LICENCE_KEYS`: Premium turns
  on automatically. Free users get labelled ads and the 100-item Standard limit.
- At 100,000 without a payment route: the site shows the milestone but stays
  free. Set the payment route before the counter gets close.

The counter lives in Vercel Blob (`aurora-launch`) and is read by
`/api/premium/config`. No new serverless function was added.
