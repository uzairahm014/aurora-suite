/* Aurora — 100 practical iPhone tools and fixes.
   One source for the in-app toolkit and the static iphone-tools.html page.
   Menu names vary by model and iOS version. Model-specific items say so. */
(function () {
  'use strict';

  const CATEGORIES = [
    { id: 'battery', label: 'Battery & charging', icon: 'battery', blurb: 'Make the battery last longer and charge it with less heat.' },
    { id: 'storage', label: 'Storage & speed', icon: 'box', blurb: 'Find the space, remove the clutter, and make an older phone feel quicker.' },
    { id: 'photos', label: 'Photos & video', icon: 'image', blurb: 'Move, tidy, lock and share the camera roll.' },
    { id: 'privacy', label: 'Privacy & security', icon: 'shield', blurb: 'Cut tracking, lock private data and protect the account.' },
    { id: 'network', label: 'Network & signal', icon: 'wifi', blurb: 'Fix Wi-Fi, hotspot and data problems without a factory reset.' },
    { id: 'camera', label: 'Camera & audio', icon: 'sparkles', blurb: 'Take better photos, scan paper and record cleaner sound.' },
    { id: 'access', label: 'Accessibility & comfort', icon: 'users', blurb: 'Make the screen easier to read and the phone easier to use.' },
    { id: 'backup', label: 'Data & backup', icon: 'download', blurb: 'Keep a copy you can restore, and move to a new phone safely.' },
    { id: 'everyday', label: 'Everyday shortcuts', icon: 'bolt', blurb: 'Small habits that save taps every day.' },
    { id: 'apps', label: 'Apps & signing', icon: 'sign', blurb: 'Sign, install and customise apps with Aurora — with the real limits.' }
  ];

  const TOOLS = [
    /* ── Battery & charging ───────────────────────────────────── */
    {
      id: 'battery-health', cat: 'battery', title: 'Check battery health',
      why: 'See the real maximum capacity before you blame an app or buy a used iPhone.',
      steps: ['On iPhone 15 or later: Settings → Battery → Battery Health. Read Maximum Capacity and Cycle Count.', 'On iPhone 14 or earlier: Settings → Battery → Battery Health & Charging. Read Maximum Capacity and Peak Performance Capability.'],
      tags: 'battery health capacity cycles used phone drain mah', note: 'Cycle Count appears on iPhone 15 and later.'
    },
    {
      id: 'charge-limit', cat: 'battery', title: 'Set a charge limit',
      why: 'A lower top charge slows chemical ageing if the phone sits on a charger all day.',
      steps: ['On iPhone 15 or later, open Settings → Battery → Charging.', 'Choose a limit such as 90%. At 100%, Optimised Battery Charging can work.'],
      tags: 'charge limit 80 90 95 battery health charging slider', note: 'iPhone 14 and earlier have no charge limit. The phone may still charge to 100% now and then to keep the percentage accurate.'
    },
    {
      id: 'optimised-charging', cat: 'battery', title: 'Turn on Optimised Battery Charging',
      why: 'The phone learns your routine and waits to finish the last 20% until you need it.',
      steps: ['On iPhone 15 or later: Settings → Battery → Charging. Turn on Optimised Battery Charging.', 'On iPhone 14 or earlier: Settings → Battery → Battery Health & Charging. Turn it on there.'],
      tags: 'optimised optimized charging overnight battery health'
    },
    {
      id: 'battery-usage', cat: 'battery', title: 'Find the app that drains the battery',
      why: 'Battery settings show which app used power in the last 24 hours and the last 10 days.',
      steps: ['Open Settings → Battery.', 'Scroll to App and System Activity, or tap View All Battery Usage and pick a day. Tap an app to see screen and background time.'],
      tags: 'battery drain usage apps background'
    },
    {
      id: 'low-power', cat: 'battery', title: 'Use Low Power Mode',
      why: 'It pauses background work and lowers the screen refresh rate to stretch the last few hours.',
      steps: ['Open Settings → Battery. On iPhone 15 or later, tap Power Mode first.', 'Turn on Low Power Mode, or add it to Control Centre for one tap.'],
      tags: 'low power mode battery save emergency'
    },
    {
      id: 'background-refresh', cat: 'battery', title: 'Stop background app refresh',
      why: 'Apps that wake in the background use power even when you do not open them.',
      steps: ['Open Settings → General → Background App Refresh.', 'Choose Wi-Fi only, or turn it off for apps you do not need live.'],
      tags: 'background refresh battery data apps'
    },
    {
      id: 'raise-to-wake', cat: 'battery', title: 'Turn off Raise to Wake',
      why: 'The screen lights every time you lift the phone. Turning it off saves power in a pocket or bag.',
      steps: ['Open Settings → Display & Brightness.', 'Turn off Raise to Wake.'],
      tags: 'raise to wake screen battery pocket'
    },
    {
      id: 'dark-mode', cat: 'battery', title: 'Use Dark Mode on an OLED iPhone',
      why: 'Black pixels are off on OLED. Dark Mode can use less power at the same brightness.',
      steps: ['Open Settings → Appearance.', 'Choose Dark, or Automatic → Options for a schedule. On iOS 26 and earlier, use Display & Brightness.'],
      tags: 'dark mode oled battery display black'
    },
    {
      id: 'faster-charge', cat: 'battery', title: 'Fast-charge with USB-C PD',
      why: 'A USB-C Power Delivery charger fast-charges the iPhone. Newer models can draw more than 20 W.',
      steps: ['Use a USB-C PD charger. Most models need 20 W; iPhone 17 needs 40 W; iPhone 18 Pro needs a 60 W-capable adapter and cable for its fastest charge.', 'Use a certified cable and a wall socket, not a laptop USB port.'],
      tags: 'fast charge usb c pd charger watts 40w cable'
    },
    {
      id: 'charge-heat', cat: 'battery', title: 'Keep the phone cool while charging',
      why: 'Heat ages the battery faster than fast charging does.',
      steps: ['Take off a thick case and keep the phone out of direct sun.', 'Stop charging if the phone feels hot, and never charge it under a pillow.'],
      tags: 'heat charging battery case sun temperature'
    },

    /* ── Storage & speed ──────────────────────────────────────── */
    {
      id: 'check-storage', cat: 'storage', title: 'See what fills the storage',
      why: 'iPhone Storage sorts every app and file by size, so you fix the biggest item first.',
      steps: ['Open Settings → General → iPhone Storage.', 'Wait for the list, then tap the largest app or category.'],
      tags: 'storage full space gb iphone storage manage'
    },
    {
      id: 'offload-apps', cat: 'storage', title: 'Offload an app but keep its data',
      why: 'Offload removes the app binary and keeps documents and settings for a clean reinstall.',
      steps: ['Open Settings → General → iPhone Storage.', 'Tap an app → Offload App → Offload App.'],
      tags: 'offload app storage reinstall keep data'
    },
    {
      id: 'delete-large-videos', cat: 'storage', title: 'Find every video in Photos',
      why: 'One long 4K video can take more space than dozens of apps. The Videos album gathers them all.',
      steps: ['Open Photos → Collections, scroll down, then tap Media Types → Videos.', 'Open a clip and tap Delete. Empty Recently Deleted to free the space.'],
      tags: 'large videos storage photos 4k delete space'
    },
    {
      id: 'clear-safari', cat: 'storage', title: 'Clear Safari data',
      why: 'Cached pages and site data build up over months and are safe to remove.',
      steps: ['Open Settings → Apps → Safari → Clear History and Website Data.', 'Choose the time range, then tap Clear History.'],
      tags: 'safari cache clear history storage website data', note: 'This signs you out of websites and clears history. Save any open tabs you need first.'
    },
    {
      id: 'restart-iphone', cat: 'storage', title: 'Restart the phone properly',
      why: 'A restart clears stuck background processes and fixes many small glitches.',
      steps: ['Press and hold the side button and either volume button.', 'Slide to power off, wait 30 seconds, then hold the side button to start.'],
      tags: 'restart reboot power off frozen slow'
    },
    {
      id: 'update-ios', cat: 'storage', title: 'Install the latest iOS update',
      why: 'Updates carry security fixes and often improve speed and battery life.',
      steps: ['Open Settings → General → Software Update.', 'Tap Update Now, or turn on Automatic Updates.'],
      tags: 'update ios software security version'
    },
    {
      id: 'remove-keyboards', cat: 'storage', title: 'Remove extra keyboards',
      why: 'Every keyboard adds memory use and can slow the keyboard picker.',
      steps: ['Open Settings → General → Keyboard → Keyboards.', 'Tap Edit, remove the languages you do not type, then Done.'],
      tags: 'keyboard languages remove storage speed'
    },
    {
      id: 'reduce-motion', cat: 'storage', title: 'Reduce visual motion',
      why: 'Turning off parallax and zoom effects makes an older phone feel snappier.',
      steps: ['Open Settings → Accessibility → Motion.', 'Turn on Reduce Motion.'],
      tags: 'reduce motion speed animation accessibility slow'
    },
    {
      id: 'clear-messages', cat: 'storage', title: 'Clear large message attachments',
      why: 'Photos and videos in group chats can hide several gigabytes.',
      steps: ['Open Messages, open a conversation, then tap the contact or group icon.', 'Tap Photos, then Edit → Select. Choose the attachments and tap Delete. To remove old messages automatically, use Settings → Apps → Messages → Keep Messages.'],
      tags: 'messages attachments storage photos videos clear'
    },
    {
      id: 'delete-voicemail', cat: 'storage', title: 'Delete old voicemails',
      why: 'Saved voicemails stay on the phone until you remove them.',
      steps: ['Open Phone. In the Classic layout tap Voicemail; in the Unified layout tap Calls → Filter → Voicemails.', 'Open a message, then tap Delete. Use Deleted Messages to recover one.'],
      tags: 'voicemail delete storage phone'
    },

    /* ── Photos & video ───────────────────────────────────────── */
    {
      id: 'export-photos', cat: 'photos', title: 'Export photos to a PC',
      why: 'A second copy protects the camera roll from a lost or broken phone.',
      steps: ['Open Aurora → Media transfer → Export.', 'Choose the photos, pick a quality, then export the ZIP.'],
      tags: 'export photos pc windows backup transfer camera roll', route: 'transfer'
    },
    {
      id: 'import-videos', cat: 'photos', title: 'Put videos back on the iPhone',
      why: 'Aurora prepares an import folder that the iPhone Files app can read.',
      steps: ['Open Aurora → Media transfer → Import.', 'Add the videos, prepare the set, then save it to Files on the phone.'],
      tags: 'import videos iphone files transfer movies', route: 'transfer'
    },
    {
      id: 'optimise-photos', cat: 'photos', title: 'Keep full photos in iCloud only',
      why: 'Optimise iPhone Storage keeps small previews on the phone and downloads the original when needed.',
      steps: ['Open Settings → [your name] → iCloud → Photos, then turn on Sync this iPhone.', 'On iOS 27 or later, tap iPhone Storage, then turn on Optimize iPhone Storage. On iOS 26 and earlier, choose Optimize Storage on the same screen.'],
      tags: 'icloud photos optimise storage originals space'
    },
    {
      id: 'find-duplicates', cat: 'photos', title: 'Merge duplicate photos',
      why: 'The Photos app finds identical shots and lets you keep one copy.',
      steps: ['Open Photos → Collections, then swipe up to Utilities.', 'Tap Duplicates, then Merge. Select several sets to merge them together.'],
      tags: 'duplicates photos merge clean library', note: 'Duplicates needs iOS 16 or later.'
    },
    {
      id: 'hide-photo', cat: 'photos', title: 'Hide a photo from the main library',
      why: 'Hidden photos leave the timeline and normal albums without deleting the file.',
      steps: ['Open Photos and touch and hold the photo.', 'Tap Hide, then confirm. Find it later under Collections → Utilities → Hidden.'],
      tags: 'hide photo private album library'
    },
    {
      id: 'lock-hidden', cat: 'photos', title: 'Lock the Hidden album',
      why: 'Without this, anyone holding the unlocked phone can open the Hidden album.',
      steps: ['Open Settings → Apps → Photos.', 'Turn on Use Face ID. This locks the Hidden and Recently Deleted albums.'],
      tags: 'hidden album lock face id private photos'
    },
    {
      id: 'copy-edits', cat: 'photos', title: 'Copy an edit to other photos',
      why: 'Match the look of a whole set without editing each photo by hand.',
      steps: ['Open an edited photo, tap More (…) → Copy Edits, then tap Copy.', 'Select photos in the library, tap More (…) → Paste Edits.'],
      tags: 'copy edits photo filter batch look'
    },
    {
      id: 'trim-video', cat: 'photos', title: 'Trim a video without an app',
      why: 'The Photos editor cuts the start and end and saves a new clip.',
      steps: ['Open the video → Edit, then drag the ends of the timeline.', 'Tap Done → Save Video as New Clip. Save Video replaces the original instead.'],
      tags: 'trim video cut clip editor photos'
    },
    {
      id: 'memory-movie', cat: 'photos', title: 'Make a Memory movie',
      why: 'Photos builds a short film with music from a place, person or event.',
      steps: ['Open Photos → Collections, then tap Memories.', 'Open a memory and tap Play. Tap More to edit or share it.'],
      tags: 'memory movie slideshow photos music video'
    },
    {
      id: 'heic-jpeg', cat: 'photos', title: 'Send JPEG instead of HEIC',
      why: 'Windows PCs and some websites cannot open HEIC. Automatic transfer converts it for you.',
      steps: ['Open Settings → Apps → Photos.', 'Scroll to Transfer to Mac or PC and choose Automatic. Keep Originals stops the conversion.'],
      tags: 'heic jpeg convert windows compatibility photos transfer'
    },

    /* ── Privacy & security ───────────────────────────────────── */
    {
      id: 'privacy-report', cat: 'privacy', title: 'Read the App Privacy Report',
      why: 'It shows which apps used the camera, microphone, location, photos and network.',
      steps: ['Open Settings → Privacy & Security → App Privacy Report.', 'Turn it on, use the phone for a day, then read the report.'],
      tags: 'privacy report apps camera microphone tracking'
    },
    {
      id: 'location-review', cat: 'privacy', title: 'Review location access',
      why: 'Many apps ask for location once and keep it forever. Change them to While Using or Never.',
      steps: ['Open Settings → Privacy & Security → Location Services.', 'Tap each app and pick the least access it needs.'],
      tags: 'location gps privacy apps while using never'
    },
    {
      id: 'stop-tracking', cat: 'privacy', title: 'Stop apps asking to track you',
      why: 'This blocks cross-app tracking requests before they appear.',
      steps: ['Open Settings → Privacy & Security → Tracking.', 'Turn off Allow Apps to Request to Track.'],
      tags: 'tracking ads privacy cross app'
    },
    {
      id: 'safety-check', cat: 'privacy', title: 'Run Safety Check',
      why: 'It reviews who can see your location and what you shared, and lets you reset access fast.',
      steps: ['Open Settings → Privacy & Security → Safety Check.', 'Choose Emergency Reset or Manage Sharing.'],
      tags: 'safety check sharing location emergency privacy'
    },
    {
      id: 'lock-note', cat: 'privacy', title: 'Lock a private note',
      why: 'A locked note needs Face ID, Touch ID or its password to open.',
      steps: ['Open the note → More (…) → Lock.', 'Set a note password or use Face ID.'],
      tags: 'notes lock password private face id'
    },
    {
      id: 'stolen-device', cat: 'privacy', title: 'Turn on Stolen Device Protection',
      why: 'It adds a biometric check and a delay before someone can change the passcode or Apple Account.',
      steps: ['Open Settings → Face ID & Passcode.', 'Turn on Stolen Device Protection.'],
      tags: 'stolen device protection passcode thief security', note: 'Stolen Device Protection needs iOS 17.3 or later.'
    },
    {
      id: 'advanced-data', cat: 'privacy', title: 'Turn on Advanced Data Protection',
      why: 'It extends end-to-end encryption to more iCloud data, including backups.',
      steps: ['Open Settings → [your name] → iCloud → Advanced Data Protection.', 'Turn it on and save the recovery method.'],
      tags: 'advanced data protection icloud encryption backup security', note: 'You must set a recovery contact or recovery key. Without one, locked-out data cannot be recovered.'
    },
    {
      id: 'passkeys', cat: 'privacy', title: 'Sign in with a passkey',
      why: 'A passkey replaces the password with Face ID and cannot be phished.',
      steps: ['On a site that offers passkeys, tap Sign in with a passkey.', 'Confirm with Face ID. Find and manage it in the Passwords app under Passkeys.'],
      tags: 'passkey password face id sign in security'
    },
    {
      id: 'hide-my-email', cat: 'privacy', title: 'Use Hide My Email',
      why: 'It creates a random address that forwards to your real inbox, so a leak cannot be traced to you.',
      steps: ['Open Settings → [your name] → iCloud → Hide My Email.', 'Tap Create New Address and use it on the site.'],
      tags: 'hide my email icloud plus spam privacy', note: 'Hide My Email needs iCloud+.'
    },
    {
      id: 'password-checkup', cat: 'privacy', title: 'Fix leaked passwords',
      why: 'iPhone checks saved logins against known data leaks and flags reused passwords.',
      steps: ['Open the Passwords app, then tap Security.', 'Open each flagged account and change the password on the site or in the app.'],
      tags: 'passwords leaked security recommendations change'
    },

    /* ── Network & signal ─────────────────────────────────────── */
    {
      id: 'reset-network', cat: 'network', title: 'Reset network settings',
      why: 'It fixes stuck Wi-Fi, hotspot and cellular settings without erasing your data.',
      steps: ['Open Settings → General → Transfer or Reset iPhone → Reset.', 'Tap Reset Network Settings and confirm.'],
      tags: 'network reset wifi cellular hotspot problem', note: 'Saved Wi-Fi passwords and Bluetooth pairings are removed. Have the Wi-Fi password ready.'
    },
    {
      id: 'wifi-password', cat: 'network', title: 'See a saved Wi-Fi password',
      why: 'You can read and copy the password for a network the phone already joined.',
      steps: ['Open the Passwords app, then tap Wi-Fi.', 'Tap the network, tap the Password field, then use Face ID. Tap Copy Password to copy it.'],
      tags: 'wifi password show saved network reveal'
    },
    {
      id: 'hotspot', cat: 'network', title: 'Share the connection as a hotspot',
      why: 'The phone can give a laptop or tablet internet over Wi-Fi, USB or Bluetooth.',
      steps: ['Open Settings → Personal Hotspot.', 'Turn on Allow Others to Join and set a strong password.'],
      tags: 'hotspot wifi tethering internet laptop share data'
    },
    {
      id: 'low-data', cat: 'network', title: 'Use Low Data Mode',
      why: 'It pauses background downloads and automatic updates on a metered connection.',
      steps: ['Open Settings → Cellular → Cellular Data Options.', 'On 5G, tap Data Mode → Low Data Mode. On LTE, turn on Low Data Mode on the same screen. For Wi-Fi, use the network info.'],
      tags: 'low data mode cellular roaming save data'
    },
    {
      id: 'data-per-app', cat: 'network', title: 'See which app uses mobile data',
      why: 'The Cellular list shows data per app and lets you block heavy apps from the mobile network.',
      steps: ['Open Settings → Cellular.', 'Scroll to the app list and turn off mobile data for apps that should use Wi-Fi only.'],
      tags: 'cellular data apps usage limit mobile'
    },
    {
      id: 'wifi-assist', cat: 'network', title: 'Stop Wi-Fi using mobile data',
      why: 'Connectivity Assist switches to mobile data when Wi-Fi is weak, which can use data without warning.',
      steps: ['Open Settings → Wi-Fi and scroll down.', 'Turn off Connectivity Assist. On iOS 26 and earlier, turn off Wi-Fi Assist at the bottom of Settings → Cellular.'],
      tags: 'wifi assist connectivity assist mobile data weak signal'
    },
    {
      id: 'private-wifi', cat: 'network', title: 'Use a private Wi-Fi address',
      why: 'It gives each network a different address so shops and cafés cannot track the phone across visits.',
      steps: ['Open Settings → Wi-Fi.', 'Tap the network info, then turn on Private Wi-Fi Address.'],
      tags: 'private wifi address mac tracking network'
    },
    {
      id: '5g-auto', cat: 'network', title: 'Set 5G to Auto',
      why: '5G Auto drops to LTE when 5G adds no speed, which saves battery.',
      steps: ['Open Settings → Cellular → Cellular Data Options.', 'Tap Voice & Data, then choose 5G Auto.'],
      tags: '5g auto lte battery cellular data'
    },
    {
      id: 'airdrop', cat: 'network', title: 'Send a file with AirDrop',
      why: 'AirDrop moves photos and files between nearby Apple devices without a cable.',
      steps: ['Open Control Centre, press the network card, then AirDrop.', 'Pick Contacts Only or Everyone for 10 Minutes, then share the file.'],
      tags: 'airdrop share file photos nearby apple'
    },
    {
      id: 'find-my-network', cat: 'network', title: 'Find a phone that is offline',
      why: 'The Find My network uses nearby Apple devices to report a lost phone with no signal.',
      steps: ['Open Settings → [your name] → Find My → Find My iPhone.', 'Turn on Find My network and Send Last Location.'],
      tags: 'find my offline lost iphone network location'
    },

    /* ── Camera & audio ───────────────────────────────────────── */
    {
      id: 'camera-grid', cat: 'camera', title: 'Turn on the camera grid',
      why: 'The rule-of-thirds grid helps you level horizons and place subjects.',
      steps: ['Open Settings → Camera.', 'Turn on Grid.'],
      tags: 'camera grid rule thirds photo level'
    },
    {
      id: 'camera-level', cat: 'camera', title: 'Show the camera level',
      why: 'A small crosshair turns yellow when the phone is level, so floors and horizons stay straight.',
      steps: ['Open Settings → Camera.', 'Turn on Level.'],
      tags: 'camera level horizon straight photo'
    },
    {
      id: 'photographic-styles', cat: 'camera', title: 'Pick a Photographic Style',
      why: 'Styles change tone and warmth without losing the original look, and you can adjust them later.',
      steps: ['Open Camera, then tap the Camera Controls button or swipe up from the modes.', 'Tap Styles, swipe to preview, then set Tone and Warmth.'],
      tags: 'photographic styles camera colour tone warmth'
    },
    {
      id: 'proraw', cat: 'camera', title: 'Shoot Apple ProRAW',
      why: 'ProRAW keeps more data for editing in apps such as Photos or Lightroom.',
      steps: ['Open Settings → Camera → Formats, then turn on ProRAW & Resolution Control (or Resolution Control on some models).', 'Open Camera, tap the Camera Controls button, then Format and choose RAW.'],
      tags: 'proraw raw camera editing pro iphone', note: 'ProRAW is only on Pro models and each photo is much larger.'
    },
    {
      id: '4k-video', cat: 'camera', title: 'Record in 4K',
      why: '4K gives sharper video on a TV or monitor, if the phone and storage can take it.',
      steps: ['Open Settings → Camera → Record Video.', 'Choose 4K at 30 fps, or 4K at 60 fps on a supported model.'],
      tags: '4k video camera record quality fps storage'
    },
    {
      id: 'cinematic', cat: 'camera', title: 'Use Cinematic mode',
      why: 'It records video with a shallow depth of field and lets you change focus after the shot.',
      steps: ['Open Camera and swipe to Cinematic.', 'Tap a subject to focus, record, then tap the clip in Photos to change focus.'],
      tags: 'cinematic mode video focus blur camera'
    },
    {
      id: 'scan-documents', cat: 'camera', title: 'Scan a document',
      why: 'Notes scans paper, corrects the edges and makes a searchable PDF.',
      steps: ['Open Notes, make a note, then tap the camera button.', 'Choose Scan Documents, capture the pages, then Save.'],
      tags: 'scan document pdf notes paper camera'
    },
    {
      id: 'live-text', cat: 'camera', title: 'Copy text from the camera',
      why: 'Live Text reads text in the viewfinder and lets you copy it without taking a photo.',
      steps: ['Open Camera and point it at the text.', 'Tap the Live Text button, select the words, then Copy.'],
      tags: 'live text ocr copy camera translate'
    },
    {
      id: 'quicktake', cat: 'camera', title: 'Record video from Photo mode',
      why: 'QuickTake starts a video without switching modes, so you do not miss the moment.',
      steps: ['Open Camera in Photo mode.', 'Press and hold the shutter button to record, then release to stop.'],
      tags: 'quicktake video shutter photo mode'
    },
    {
      id: 'mirror-front', cat: 'camera', title: 'Mirror the front camera',
      why: 'The saved selfie matches the preview instead of flipping your face.',
      steps: ['Open Settings → Camera.', 'Turn on Mirror Front Camera.'],
      tags: 'front camera mirror selfie flip'
    },

    /* ── Accessibility & comfort ──────────────────────────────── */
    {
      id: 'larger-text', cat: 'access', title: 'Make text larger',
      why: 'You can enlarge text without changing the display zoom or breaking layouts.',
      steps: ['Open Settings → Appearance → Text Size.', 'Drag the slider. For more sizes, open Accessibility → Display & Text Size → Larger Text.'],
      tags: 'text size larger font read accessibility'
    },
    {
      id: 'per-app-text', cat: 'access', title: 'Change text size for one app',
      why: 'A reading app may need bigger text while the rest of the phone stays the same.',
      steps: ['Open the app, then open Control Centre.', 'Press and hold the Text Size control and move the slider.'],
      tags: 'text size per app control centre accessibility'
    },
    {
      id: 'reduce-white-point', cat: 'access', title: 'Reduce the white point',
      why: 'It dims bright white areas for reading in the dark without lowering overall brightness.',
      steps: ['Open Settings → Accessibility → Display & Text Size.', 'Turn on Reduce White Point and set the level.'],
      tags: 'reduce white point eye strain bright dark reading'
    },
    {
      id: 'night-shift', cat: 'access', title: 'Schedule Night Shift',
      why: 'Night Shift warms the screen colour after sunset to reduce blue light.',
      steps: ['Open Settings → Display & Brightness → Night Shift.', 'Turn on Scheduled and set the hours.'],
      tags: 'night shift blue light sleep display warm'
    },
    {
      id: 'sound-recognition', cat: 'access', title: 'Get alerts for sounds',
      why: 'The phone can vibrate and show an alert for a doorbell, alarm, baby or smoke alarm.',
      steps: ['Open Settings → Accessibility → Sound & Name Recognition.', 'Tap Sound Recognition, turn it on, then choose Sounds.'],
      tags: 'sound recognition deaf alert doorbell alarm accessibility'
    },
    {
      id: 'live-captions', cat: 'access', title: 'Turn on Live Captions',
      why: 'Live Captions shows text for speech in videos, calls and other apps.',
      steps: ['Open Settings → Accessibility → Live Captions.', 'Turn on Live Captions and choose the text size.'],
      tags: 'live captions subtitles deaf hearing accessibility'
    },
    {
      id: 'assistive-touch', cat: 'access', title: 'Add an on-screen button',
      why: 'AssistiveTouch gives a floating button for gestures and hardware buttons that are hard to press.',
      steps: ['Open Settings → Accessibility → Touch → AssistiveTouch.', 'Turn it on, then customise the menu.'],
      tags: 'assistive touch button home side gesture accessibility'
    },
    {
      id: 'headphone-audio', cat: 'access', title: 'Tune headphone audio',
      why: 'Headphone Accommodations can lift quiet speech and soften harsh sounds.',
      steps: ['Open Settings → Accessibility → Audio & Visual → Headphone Accommodations.', 'Turn it on, then tap Customize Audio and follow the samples, or set Tone and Amplification by hand.'],
      tags: 'headphone audio accommodations hearing custom transparency'
    },
    {
      id: 'guided-access', cat: 'access', title: 'Lock the phone to one app',
      why: 'Guided Access keeps a child or guest inside one app and blocks the buttons.',
      steps: ['Open Settings → Accessibility → Guided Access.', 'Turn it on, open the app, then triple-click the side button to start.'],
      tags: 'guided access child kiosk lock app guest'
    },
    {
      id: 'voice-control', cat: 'access', title: 'Control the phone by voice',
      why: 'Voice Control opens apps, taps items and types by number or name.',
      steps: ['Open Settings → Accessibility → Voice Control.', 'Turn it on and learn the overlay commands.'],
      tags: 'voice control hands free accessibility dictate commands'
    },

    /* ── Data & backup ────────────────────────────────────────── */
    {
      id: 'icloud-backup', cat: 'backup', title: 'Back up to iCloud now',
      why: 'A current iCloud backup restores apps, settings and messages on a new phone.',
      steps: ['Open Settings → [your name] → iCloud → iCloud Backup.', 'Turn it on, then tap Back Up Now and stay on Wi-Fi.'],
      tags: 'icloud backup restore new phone messages'
    },
    {
      id: 'computer-backup', cat: 'backup', title: 'Make an encrypted computer backup',
      why: 'An encrypted backup saves passwords, Health data and Wi-Fi settings that an unencrypted one skips.',
      steps: ['Connect the phone, open Finder (Mac) or Apple Devices (Windows).', 'Choose Back Up All Data, turn on Encrypt Local Backup, then Back Up Now.'],
      tags: 'computer backup itunes finder encrypted windows local'
    },
    {
      id: 'export-health', cat: 'backup', title: 'Export Health data',
      why: 'You can keep or share a full archive of workouts, heart data and records.',
      steps: ['Open Health → tap your profile picture.', 'Scroll down and tap Export All Health Data.'],
      tags: 'health export data archive records'
    },
    {
      id: 'quick-start', cat: 'backup', title: 'Move to a new iPhone with Quick Start',
      why: 'Quick Start copies settings, apps and data directly from the old phone.',
      steps: ['Turn on Bluetooth and put both phones close together.', 'Follow the prompt on the new phone and scan the pattern with the old camera.'],
      tags: 'quick start new iphone transfer setup migrate'
    },
    {
      id: 'icloud-drive', cat: 'backup', title: 'Use iCloud Drive for files',
      why: 'Files in iCloud Drive appear on every device signed into the same account.',
      steps: ['Open Files → Browse → iCloud Drive.', 'Drag files in, or save from an app with Save to Files.'],
      tags: 'icloud drive files sync documents'
    },
    {
      id: 'share-folder', cat: 'backup', title: 'Share a folder from Files',
      why: 'You can send a whole folder without a third-party app.',
      steps: ['Open Files and touch and hold the folder.', 'Tap Share → Send a Copy, then choose AirDrop, Messages or Mail.'],
      tags: 'files folder share airdrop send'
    },
    {
      id: 'sign-document', cat: 'backup', title: 'Sign a PDF on the phone',
      why: 'Markup adds a handwritten signature and returns a signed PDF.',
      steps: ['Open the PDF in Files → Markup.', 'Tap the signature button, add your signature, place it, then Done.'],
      tags: 'sign pdf document markup signature files'
    },
    {
      id: 'recover-photos', cat: 'backup', title: 'Recover deleted photos',
      why: 'Deleted photos stay in Recently Deleted for about 30 days.',
      steps: ['Open Photos → Collections, then swipe up to Utilities.', 'Tap Recently Deleted → View Album, then unlock with Face ID. Select the photos, tap More, then Recover.'],
      tags: 'recover deleted photos recently deleted restore'
    },
    {
      id: 'icloud-storage', cat: 'backup', title: 'Check what uses iCloud storage',
      why: 'Backups, photos and mail can each fill the free 5 GB.',
      steps: ['Open Settings → [your name] → iCloud → Storage (or Manage Account Storage).', 'Open the largest category and remove what you do not need.'],
      tags: 'icloud storage full 5gb manage backup photos'
    },
    {
      id: 'offline-maps', cat: 'backup', title: 'Download an offline map',
      why: 'Maps still gives directions when there is no signal or mobile data.',
      steps: ['Open Maps and search for the area.', 'Tap Download, then find it under your profile → Offline Maps.'],
      tags: 'offline maps navigation travel no signal', note: 'Offline Maps needs iOS 17 or later.'
    },

    /* ── Everyday shortcuts ───────────────────────────────────── */
    {
      id: 'focus-mode', cat: 'everyday', title: 'Set up a Focus mode',
      why: 'A Focus hides chosen notifications and can change the Home Screen while you work or sleep.',
      steps: ['Open Settings → Focus, then tap +.', 'Choose a mode, pick allowed people and apps, then set a schedule.'],
      tags: 'focus mode notifications work sleep do not disturb'
    },
    {
      id: 'scheduled-summary', cat: 'everyday', title: 'Group notifications into a summary',
      why: 'A scheduled summary delivers low-priority alerts together instead of all day.',
      steps: ['Open Settings → Notifications → Scheduled Summary.', 'Turn it on, pick the apps and set the delivery times.'],
      tags: 'scheduled summary notifications group quiet'
    },
    {
      id: 'standby', cat: 'everyday', title: 'Use StandBy on a charger',
      why: 'A charging iPhone on its side becomes a bedside clock, calendar or photo frame.',
      steps: ['Open Settings → StandBy and turn it on.', 'Put the phone on a charger on its side and swipe between widgets.'],
      tags: 'standby charger clock nightstand widget', note: 'StandBy needs iOS 17 or later.'
    },
    {
      id: 'spotlight-convert', cat: 'everyday', title: 'Convert units in Calculator',
      why: 'Calculator converts length, weight, temperature, currency and more without a web search.',
      steps: ['Open Calculator, tap the Change Mode button, then choose Convert.', 'Pick the units, then enter a value. Tap the Swap Units button to reverse it.'],
      tags: 'calculator convert units currency temperature weight'
    },
    {
      id: 'keyboard-trackpad', cat: 'everyday', title: 'Move the cursor with the keyboard',
      why: 'The space bar becomes a trackpad for precise text edits.',
      steps: ['Touch and hold the space bar.', 'Slide your finger to move the cursor, then let go.'],
      tags: 'keyboard cursor trackpad space bar edit text'
    },
    {
      id: 'text-replacement', cat: 'everyday', title: 'Add a text replacement',
      why: 'A short trigger can type a long email address, address or phrase.',
      steps: ['Open Settings → General → Keyboard → Text Replacement.', 'Tap +, enter the phrase and a short shortcut, then Save.'],
      tags: 'text replacement shortcut keyboard type phrase'
    },
    {
      id: 'dictate', cat: 'everyday', title: 'Dictate instead of typing',
      why: 'Dictation adds punctuation and keeps listening until you stop.',
      steps: ['Tap the microphone key on the keyboard.', 'Speak, then tap the microphone again or tap Done.'],
      tags: 'dictate voice typing microphone keyboard'
    },
    {
      id: 'copy-video-text', cat: 'everyday', title: 'Copy text from a paused video',
      why: 'Live Text works on video frames, so a recipe or code can be copied.',
      steps: ['Pause the video on the text.', 'Tap the Detect Text button, select the words, then tap Copy.'],
      tags: 'copy text video live text pause frame'
    },
    {
      id: 'math-notes', cat: 'everyday', title: 'Solve maths in Notes',
      why: 'Math Notes evaluates typed equations and graphs them.',
      steps: ['Open Calculator, tap the Change Mode button, then choose Math Notes.', 'Type an equation with = and edit a value to update the answer.'],
      tags: 'math notes calculator graph equation', note: 'Math Notes needs iOS 18 or later.'
    },
    {
      id: 'share-wifi', cat: 'everyday', title: 'Share a Wi-Fi password',
      why: 'A nearby iPhone can send the password without showing it on screen.',
      steps: ['Keep both phones unlocked and close together with Wi-Fi on.', 'On the device that needs the network, tap the network and then Share Password on your phone.'],
      tags: 'share wifi password nearby guests apple'
    },

    /* ── Apps & signing ───────────────────────────────────────── */
    {
      id: 'sign-ipa', cat: 'apps', title: 'Sign an IPA with your own certificate',
      why: 'Aurora replaces the signature so the app can install on your iPhone.',
      steps: ['Add your .p12 and .mobileprovision in Certificates.', 'Open Signing studio, choose the IPA, then press Sign.'],
      tags: 'sign ipa certificate sideload install resign', route: 'sign', note: 'The live site signs only when a signer is connected. The portable Windows EXE signs on the PC.'
    },
    {
      id: 'install-ipa', cat: 'apps', title: 'Install a signed IPA',
      why: 'A signed build installs over the air or through the Windows agent.',
      steps: ['Finish a signing job in Signing studio.', 'Press Install and approve the install on the iPhone.'],
      tags: 'install ipa signed ota usb iphone', route: 'sign'
    },
    {
      id: 'batch-sign', cat: 'apps', title: 'Sign several IPAs at once',
      why: 'A batch saves repeated certificate and icon work.',
      steps: ['Drop several .ipa files on the Signing studio.', 'Check the queue, then press Sign all.'],
      tags: 'batch sign multiple ipa queue', route: 'sign'
    },
    {
      id: 'cert-expiry', cat: 'apps', title: 'Check a certificate before it expires',
      why: 'An expired profile breaks every app signed with it.',
      steps: ['Open Certificates and read the days left on each identity.', 'Replace a certificate that is close to expiry, then re-sign the apps.'],
      tags: 'certificate expiry profile revoke renew p12', route: 'certs'
    },
    {
      id: 'custom-icon', cat: 'apps', title: 'Change an app icon before signing',
      why: 'A custom icon makes a build look finished on the Home Screen.',
      steps: ['Open Signing studio and add the IPA.', 'Press the app icon on the job, drop a square PNG, press Save icon, then sign.'],
      tags: 'app icon customise logo png sign', route: 'sign'
    },
    {
      id: 'custom-wallpaper', cat: 'apps', title: 'Make a matching wallpaper',
      why: 'A wallpaper in the same style ties the Home Screen together.',
      steps: ['Open Studio → Wallpapers and pick an effect or theme.', 'Press Export to download the PNG, then set it in Photos.'],
      tags: 'wallpaper studio background home screen design', route: 'studio'
    },
    {
      id: 'open-library', cat: 'apps', title: 'Find an open-source app to sign',
      why: 'The Aurora library lists apps you can download and sign yourself.',
      steps: ['Open Library.', 'Search or filter by category, then download the IPA and sign it.'],
      tags: 'library open source apps catalog download ipa', route: 'store'
    },
    {
      id: 'check-ipsw', cat: 'apps', title: 'Check which iOS build Apple still signs',
      why: 'A restore only works while Apple signs that firmware version.',
      steps: ['Open IPSW library and choose your iPhone model.', 'Read the signing status before you download a build.'],
      tags: 'ipsw firmware signed apple restore version', route: 'ipsw', note: 'The built-in IPSW library covers iPhone 2G to iPhone X.'
    },
    {
      id: 'flash-ios', cat: 'apps', title: 'Restore iOS over USB',
      why: 'A clean restore fixes a phone that will not update or boot correctly.',
      steps: ['Connect the iPhone, open Flash iOS and pick a signed IPSW.', 'Read the data warning, then start the restore and keep the cable connected.'],
      tags: 'flash restore ipsw usb dfu recovery', route: 'flash', note: 'A restore erases the phone. Make a backup first. The built-in library covers iPhone 2G to X.'
    },
    {
      id: 'install-troubleshoot', cat: 'apps', title: 'Fix an app that will not install',
      why: 'Most install failures come from an expired certificate or an untrusted enterprise profile.',
      steps: ['Check the certificate expiry in Certificates, then re-sign the app.', 'For an enterprise build, open Settings → General → VPN & Device Management, tap the developer, then tap Allow & Restart.'],
      tags: 'install failed untrusted enterprise profile certificate fix', route: 'docs'
    }
  ];

  window.AURORA_IPHONE = { categories: CATEGORIES, tools: TOOLS, count: TOOLS.length };
})();
