/* Aurora — 300 practical iPhone tools and fixes.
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
    {
      id: 'battery-percentage', cat: 'battery', title: 'Show the battery percentage',
      why: 'The number in the status bar shows the exact charge instead of a rough icon.',
      steps: ['Open Settings → Battery.', 'Turn on Battery Percentage. On Face ID models the number sits inside the battery icon.'],
      tags: 'battery percentage status bar number show'
    },
    {
      id: 'charge-now', cat: 'battery', title: 'Charge to full before a trip',
      why: 'Optimised Battery Charging can hold at 80%. You can override it for one charge without turning it off.',
      steps: ['Leave the phone on the charger until the Lock Screen shows the charging notice.', 'Touch and hold that notice, then tap Charge Now. Settings → Battery also shows Resume Charging while charging is on hold.'],
      tags: 'charge now full trip optimised battery charging override 80',
      note: 'The option appears only while charging is on hold.'
    },
    {
      id: 'clean-energy', cat: 'battery', title: 'Use Clean Energy Charging',
      why: 'In the U.S., the phone waits for cleaner electricity before it charges, which can lower its carbon use.',
      steps: ['On iPhone 15 or later: Settings → Battery → Charging. On iPhone 14 or earlier: Settings → Battery → Battery Health & Charging.', 'Check that Clean Energy Charging is on. If charging is on hold, tap Resume Charging in Settings → Battery.'],
      tags: 'clean energy charging carbon us environment battery',
      note: 'Clean Energy Charging is available only in the United States and is on by default. It needs Location Services and System Customization.'
    },
    {
      id: 'low-power-automation', cat: 'battery', title: 'Turn on Low Power Mode at 20%',
      why: 'An automation switches it on before the battery gets low, without you noticing the phone.',
      steps: ['Open Shortcuts → Automation → + (or New Automation).', 'Choose Battery Level → Is Below 20% → Run Immediately, then add the Set Low Power Mode action and turn it on.'],
      tags: 'low power automation shortcuts 20 percent battery save',
      note: 'Shortcuts asks for permission the first time the automation runs.'
    },
    {
      id: 'batteries-widget', cat: 'battery', title: 'See the battery level of your accessories',
      why: 'One widget shows the charge left on the iPhone, Apple Watch and AirPods, so nothing dies without warning.',
      steps: ['Touch and hold an empty part of the Home Screen until the icons move.', 'Tap Edit → Add Widget, choose Batteries, then tap Add Widget.'],
      tags: 'batteries widget airpods watch battery level home screen',
      note: 'Accessories appear only when they are paired and nearby.'
    },
    {
      id: 'auto-lock', cat: 'battery', title: 'Lock the screen sooner',
      why: 'A shorter Auto-Lock turns the screen off before it wastes power in your hand or pocket.',
      steps: ['Open Settings → Display & Brightness → Auto-Lock.', 'Choose 30 Seconds or 1 Minute.'],
      tags: 'auto lock screen timeout battery 30 seconds'
    },
    {
      id: 'auto-brightness', cat: 'battery', title: 'Keep Auto-Brightness on',
      why: 'The phone dims the screen in dark rooms and brightens it in sun, which saves power.',
      steps: ['Open Settings → Accessibility → Display & Text Size.', 'Turn on Auto-Brightness.'],
      tags: 'auto brightness screen battery display sensor'
    },
    {
      id: 'photos-autoplay', cat: 'battery', title: 'Stop videos auto-playing in Photos',
      why: 'Videos that start by themselves use power and data while you scroll.',
      steps: ['Open Settings → Apps → Photos.', 'Turn off Auto-Play Videos and Live Photos. On iOS 17 and earlier, use Settings → Photos.'],
      tags: 'photos autoplay videos battery data scroll'
    },
    {
      id: 'limit-frame-rate', cat: 'battery', title: 'Limit the screen to 60 Hz',
      why: 'ProMotion can run at 120 Hz. Limiting it to 60 Hz makes the battery last longer on Pro models.',
      steps: ['Open Settings → Accessibility → Motion.', 'Turn on Limit Frame Rate.'],
      tags: 'promotion 120hz 60hz frame rate battery pro',
      note: 'This setting appears only on iPhone models with a 120 Hz display.'
    },
    {
      id: 'always-on-off', cat: 'battery', title: 'Turn off Always On Display',
      why: 'A dimmed Lock Screen still lights the display all day. Turning it off saves battery on supported models.',
      steps: ['Open Settings → Display & Brightness.', 'Tap Always On Display, then turn off Always On Display.'],
      tags: 'always on display battery lock screen dim',
      note: 'Always On Display is on iPhone 14 Pro and later Pro models, iPhone 17, iPhone Air and iPhone Duo. iPhone Air starts with it off.'
    },

    {
      id: 'adaptive-power', cat: 'battery', title: 'Let iOS adapt the power use',
      why: 'Adaptive Power makes small changes to background work when the phone expects a long day.',
      steps: ['Open Settings → Battery.', 'Tap Power Mode, then turn on Adaptive Power. Turn on Low Power Mode instead for a fixed saving.'],
      tags: 'adaptive power mode battery automatic save',
      note: 'Adaptive Power needs iOS 26 or later and an iPhone 15 Pro or later. It does not replace Low Power Mode.'
    },
    {
      id: 'siri-listening', cat: 'battery', title: 'Stop the phone listening for Siri',
      why: 'A phone that waits for “Hey Siri” keeps a microphone process awake all day.',
      steps: ['Open Settings → Apple Intelligence & Siri.', 'Turn off Listen for “Hey Siri” and Press Side Button for Siri.'],
      tags: 'hey siri listening microphone battery off',
      note: 'On iOS 26 and earlier, the screen is Settings → Siri & Search.'
    },
    {
      id: 'handoff-off', cat: 'battery', title: 'Turn off Handoff',
      why: 'Handoff keeps Bluetooth and Wi-Fi awake to pass work between devices you may not own.',
      steps: ['Open Settings → General → AirPlay & Continuity.', 'Turn off Handoff.'],
      tags: 'handoff continuity battery bluetooth transfer between devices',
      note: 'Turn it back on to copy on one Apple device and paste on another.'
    },
    {
      id: 'keyboard-haptics', cat: 'battery', title: 'Turn off keyboard vibration',
      why: 'A small motor fires for every key. Heavy typing uses more power than you expect.',
      steps: ['Open Settings → Sounds & Haptics.', 'Tap Keyboard Feedback, then turn off Haptic.'],
      tags: 'keyboard haptic vibration typing battery off'
    },
    {
      id: 'tap-to-wake', cat: 'battery', title: 'Turn off Tap to Wake',
      why: 'The screen lights every time something touches it in a pocket or bag.',
      steps: ['Open Settings → Accessibility → Touch.', 'Turn off Tap to Wake.'],
      tags: 'tap to wake screen pocket battery accidental'
    },

    /* ── Storage & speed ──────────────────────────────────────── */
    {
      id: 'battery-cycle-count', cat: 'battery', title: 'Read the battery cycle count',
      why: 'The cycle count shows how much the battery has aged, which matters on a used phone.',
      steps: ['Open Settings → Battery → Battery Health.', 'Read Cycle Count. A count under 500 is normal for a phone a few years old.'],
      tags: 'cycle count battery health used phone age',
      note: 'Cycle Count appears on iPhone 15 and later with iOS 17.4 or later. Older models show only Maximum Capacity.'
    },
    {
      id: 'haptics-silent', cat: 'battery', title: 'Turn off vibration in silent mode',
      why: 'The haptic engine uses power on every alert while the phone is silent.',
      steps: ['Open Settings → Sounds & Haptics → Haptics.', 'Tap Play in Silent Mode, then choose Don’t Play in Silent Mode.'],
      tags: 'haptics vibration silent mode sounds battery',
      note: 'The Haptics menu needs iOS 17 or later. On iOS 16 and earlier the switch sits on the Sounds & Haptics screen.'
    },
    {
      id: 'app-store-autoplay', cat: 'battery', title: 'Stop App Store videos auto-playing',
      why: 'A preview that starts by itself uses data and power while you browse.',
      steps: ['Open Settings → Apps → App Store.', 'Under Video Autoplay, choose Off.'],
      tags: 'app store autoplay video data battery previews',
      note: 'On iOS 17 and earlier the path is Settings → App Store.'
    },
    {
      id: 'standby-display-off', cat: 'battery', title: 'Stop StandBy from lighting the screen',
      why: 'StandBy keeps a dim screen on all night while the phone charges.',
      steps: ['Open Settings → StandBy → Display.', 'Tap Automatically or After 20 Seconds instead of Never.'],
      tags: 'standby screen display charging night battery',
      note: 'StandBy needs iOS 17 or later and a charger.'
    },
    {
      id: 'parts-history', cat: 'battery', title: 'Check replaced parts before you buy',
      why: 'A used iPhone shows which parts were replaced, so you know what you are buying.',
      steps: ['Open Settings → General → About.', 'Read the Parts and Service History section and the status beside each part.'],
      tags: 'parts service history genuine battery display camera used phone',
      note: 'Parts and Service History appears on iPhone XR, iPhone XS and later. A part shows as Genuine, Used, Unknown Part or Unverified.'
    },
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
    {
      id: 'delete-screenshots', cat: 'storage', title: 'Clear old screenshots',
      why: 'Screenshots pile up in their own album and often take a gigabyte or more.',
      steps: ['Open Photos → Collections, swipe up to Media Types, then tap Screenshots.', 'Tap Select, choose the old ones, then tap Delete. Empty Recently Deleted to free the space.'],
      tags: 'screenshots storage delete photos clear space'
    },
    {
      id: 'delete-update-file', cat: 'storage', title: 'Remove a downloaded iOS update',
      why: 'An update you did not install still sits on the phone and can take several gigabytes.',
      steps: ['Open Settings → General → iPhone Storage.', 'Find the iOS update, tap it, then tap Delete Update. Install it later from Software Update.'],
      tags: 'ios update storage delete file space software update'
    },
    {
      id: 'reset-keyboard-dict', cat: 'storage', title: 'Reset the keyboard dictionary',
      why: 'The phone learns wrong words. A reset clears them when autocorrect keeps making the same mistake.',
      steps: ['Open Settings → General → Transfer or Reset iPhone → Reset.', 'Tap Reset Keyboard Dictionary. Learned words are removed; text replacements and the keyboard layout stay.'],
      tags: 'keyboard autocorrect dictionary reset typing wrong words'
    },
    {
      id: 'clear-files-downloads', cat: 'storage', title: 'Empty Downloads in Files',
      why: 'Files keeps every download until you delete it, including installers and big PDFs.',
      steps: ['Open Files → Browse → On My iPhone (or iCloud Drive) → Downloads.', 'Tap Select, choose the files, then tap Delete. Check Recently Deleted in Files too.'],
      tags: 'files downloads storage delete pdf zip installer'
    },
    {
      id: 'reduce-transparency', cat: 'storage', title: 'Reduce transparency for speed',
      why: 'Blur effects cost graphics power. Turning them off makes menus and Control Centre feel quicker on older phones.',
      steps: ['Open Settings → Accessibility → Display & Text Size.', 'Turn on Reduce Transparency.'],
      tags: 'reduce transparency speed blur older iphone performance'
    },
    {
      id: 'offload-auto', cat: 'storage', title: 'Offload unused apps automatically',
      why: 'The phone removes apps you have not opened for a while, but keeps their data.',
      steps: ['Open Settings → Apps → App Store.', 'Turn on Offload Unused Apps. Reinstall an app from the App Library when you need it.'],
      tags: 'offload unused apps automatic storage app store'
    },
    {
      id: 'force-quit-app', cat: 'storage', title: 'Force-quit a frozen app',
      why: 'Closing a stuck app and opening it again fixes many freezes without a restart.',
      steps: ['Swipe up from the bottom of the screen and pause in the middle.', 'Swipe the app card up and away, then open the app again.'],
      tags: 'force quit close frozen app restart swipe'
    },
    {
      id: 'update-apps', cat: 'storage', title: 'Update all apps at once',
      why: 'Updates carry security fixes and often fix crashes and old caches.',
      steps: ['Open the App Store, then tap your profile picture.', 'Tap Update All, or turn on App Updates for automatic installs.'],
      tags: 'update apps app store security update all automatic'
    },
    {
      id: 'delete-voice-memos', cat: 'storage', title: 'Delete old voice recordings',
      why: 'Voice Memos keeps every recording and a second copy in Recently Deleted.',
      steps: ['Open Voice Memos and tap a recording, then tap Delete.', 'Open Recently Deleted, tap Edit, select the recordings, then tap Delete All.'],
      tags: 'voice memos recordings storage delete recently deleted'
    },
    {
      id: 'record-1080p', cat: 'storage', title: 'Record video at 1080p',
      why: '4K files are much larger. 1080p is sharp enough for messages and most screens, and saves storage.',
      steps: ['Open Settings → Camera → Record Video.', 'Choose 1080p HD at 30 fps.'],
      tags: '1080p video storage 4k camera record size'
    },

    {
      id: 'music-downloads', cat: 'storage', title: 'Remove downloaded music',
      why: 'Offline albums stay on the phone even after you stop listening to them.',
      steps: ['In Music, touch and hold an album or song, then tap Remove Download.', 'To clear every download at once, open Settings → Apps → Music → Downloaded Music, tap Edit, then tap Delete next to All Songs.'],
      tags: 'music downloads storage offline albums delete apple music',
      note: 'Remove Download keeps the music in your library. You can download it again.'
    },
    {
      id: 'podcast-downloads', cat: 'storage', title: 'Clear old podcast episodes',
      why: 'The Podcasts app keeps every downloaded episode until you remove it.',
      steps: ['Open Podcasts → Library → Downloaded, then tap a show.', 'Touch and hold an old episode, then tap Remove Download. To clear all downloads, tap More (…), then tap Remove All Downloads.'],
      tags: 'podcasts downloads storage episodes clear',
      note: 'In Settings → Apps → Podcasts you can turn off automatic downloads or turn on Remove Played Downloads.'
    },
    {
      id: 'notes-attachments', cat: 'storage', title: 'Find large attachments in Notes',
      why: 'Scanned pages and photos inside notes can take more space than the notes themselves.',
      steps: ['Open Settings → General → iPhone Storage → Notes.', 'Tap Review Large Attachments, then delete the files you no longer need.'],
      tags: 'notes attachments storage scans photos large delete'
    },
    {
      id: 'system-data', cat: 'storage', title: 'Check the System Data size',
      why: 'System Data holds caches and logs. A large figure can explain a full phone with few apps.',
      steps: ['Open Settings → General → iPhone Storage and scroll to System Data.', 'Read the size. Restart the phone to clear temporary files, then check again.'],
      tags: 'system data storage cache logs space full',
      note: 'System Data shrinks on its own over time. Do not erase the phone only to clear it.'
    },
    {
      id: 'files-biggest', cat: 'storage', title: 'Sort Files by size',
      why: 'The biggest installer or video is easy to find when the folder is sorted by size.',
      steps: ['Open Files and open a folder, such as Downloads.', 'Tap More (…), then choose Size. Tap Size again to switch between largest and smallest first.'],
      tags: 'files sort size biggest folder storage delete'
    },

    /* ── Photos & video ───────────────────────────────────────── */
    {
      id: 'app-size-detail', cat: 'storage', title: 'Split app size from app data',
      why: 'The list shows the app and its data apart, so you know what a delete will remove.',
      steps: ['Open Settings → General → iPhone Storage.', 'Tap an app and compare App Size with Documents & Data.'],
      tags: 'app size documents data storage detail delete'
    },
    {
      id: 'recently-deleted-photos', cat: 'storage', title: 'Empty Recently Deleted',
      why: 'Deleted photos stay on the phone for 30 days and still take space.',
      steps: ['Open Photos → Collections, swipe up to Utilities, then tap Recently Deleted → View Album.', 'Tap Select, tap More (…), then tap Delete All and confirm.'],
      tags: 'recently deleted photos space empty 30 days',
      note: 'This removes the photos for good. Restore anything you want to keep first.'
    },
    {
      id: 'messages-keep-30', cat: 'storage', title: 'Keep messages for 30 days only',
      why: 'Old attachments are often the largest part of Messages storage.',
      steps: ['Open Settings → Apps → Messages.', 'Tap Keep Messages, choose 30 Days, then confirm.'],
      tags: 'messages keep 30 days attachments storage',
      note: 'On iOS 17 and earlier the path is Settings → Messages.'
    },
    {
      id: 'delete-offline-maps', cat: 'storage', title: 'Remove offline maps you no longer need',
      why: 'One downloaded map can take a gigabyte or more.',
      steps: ['Open Maps and tap your picture or initials.', 'Tap Offline Maps, swipe a map left, then tap Delete.'],
      tags: 'maps offline delete storage space download',
      note: 'Offline Maps needs iOS 17 or later and is not available in every country.'
    },
    {
      id: 'clear-website-data', cat: 'storage', title: 'Clear the data for one website',
      why: 'One heavy website can hold hundreds of megabytes inside Safari.',
      steps: ['Open Safari, tap the History button, then tap More (…).', 'Tap Select Websites, tick the site, then tap Trash. To clear every site instead, use Settings → Apps → Safari → Advanced → Website Data → Remove All Website Data.'],
      tags: 'safari website data cache storage delete one site',
      note: 'This signs you out of that site and removes its offline copy.'
    },
    {
      id: 'export-photos', cat: 'photos', title: 'Export photos to a PC',
      why: 'A second copy protects the camera roll from a lost or broken phone. Original quality keeps the exact photo file.',
      steps: ['Open Aurora → Media transfer → Export.', 'Add the photos and videos, then pick Original to keep full quality.', 'Export the ZIP. A large batch is split into 400 MB parts, or use Save to folder.', 'For a cable or Wi-Fi copy, use the Wired and Wi-Fi card.'],
      tags: 'export photos pc windows backup transfer camera roll original quality wired wifi usb batch', route: 'transfer'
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
    {
      id: 'shared-album', cat: 'photos', title: 'Make a shared album',
      why: 'Everyone adds photos to one album, so you stop sending the same pictures in group chats.',
      steps: ['Open Settings → [your name] → iCloud → Photos, turn on Sync this iPhone, then turn on Shared Albums.', 'Open Photos → Collections → Shared Albums, tap Add, name the album, add photos, then tap Done.'],
      tags: 'shared album family trip invite photos icloud',
      note: 'Shared albums need iCloud. On iOS 27, people can join from the web too. On iOS 26, open Photos → Collections → Shared Albums. On iOS 17 and earlier, use Photos → Albums → New Shared Album.'
    },
    {
      id: 'live-key-photo', cat: 'photos', title: 'Pick a better frame for a Live Photo',
      why: 'The still frame is not always the best one. You can choose another frame without losing the motion.',
      steps: ['Open the Live Photo → Edit → the Live Photo button.', 'Move the white frame, tap Make Key Photo, then tap Done.'],
      tags: 'live photo key frame edit best shot',
      note: 'On iPhone 15 and later, changing the key photo removes a portrait effect from the photo.'
    },
    {
      id: 'live-photo-off', cat: 'photos', title: 'Turn off Live Photos to save space',
      why: 'Each Live Photo stores a short video with the picture, which uses about twice the space.',
      steps: ['Open Settings → Camera → Preserve Settings, then turn on Live Photo.', 'Open Camera, tap the Live Photos button so it is off, and the choice stays off next time.'],
      tags: 'live photos off storage space camera preserve settings'
    },
    {
      id: 'burst-photo', cat: 'photos', title: 'Take a burst and keep the best shot',
      why: 'A burst catches a moving child or pet, and you choose the sharpest frame later.',
      steps: ['In Camera Photo mode, drag the shutter button left to take the burst, then lift your finger.', 'Tap the burst thumbnail, tap Burst (number), tap the circle on each photo you want, then tap Done.'],
      tags: 'burst photo action moving child pet best shot'
    },
    {
      id: 'remove-photo-location', cat: 'photos', title: 'Remove a photo location before sharing',
      why: 'A photo can carry the exact place it was taken. You can send it without that data.',
      steps: ['Open the photo → Share, then tap Options at the top.', 'Turn off Location, then share the photo.'],
      tags: 'photo location share privacy gps metadata',
      note: 'This changes the copy you share, not the photo in your library.'
    },
    {
      id: 'photo-caption', cat: 'photos', title: 'Add a caption to a photo',
      why: 'A caption is searchable, so a receipt, pet or place is easy to find later.',
      steps: ['Open the photo and swipe up.', 'Tap Add a Caption, type a few words, then tap Done.'],
      tags: 'caption photo search find note'
    },
    {
      id: 'new-album', cat: 'photos', title: 'Make an album',
      why: 'An album keeps a trip or project together without copying the photos.',
      steps: ['Open Photos → Collections → Albums, then tap Add.', 'Tap New Album, name it, choose the photos, then tap Create.'],
      tags: 'album create organise photos trip project'
    },
    {
      id: 'crop-straighten', cat: 'photos', title: 'Crop and straighten a photo',
      why: 'A straight horizon and a tighter crop make a phone photo look deliberate.',
      steps: ['Open the photo → Edit → Crop.', 'Drag the corners, then drag the dial to straighten. Tap Done.'],
      tags: 'crop straighten horizon edit photo rotate'
    },
    {
      id: 'live-photo-effect', cat: 'photos', title: 'Add a Live Photo effect',
      why: 'Loop, Bounce and Long Exposure turn a short clip into a different picture without another app.',
      steps: ['Open a Live Photo → Edit → the Live Photo button.', 'Choose Loop, Bounce or Long Exposure, then tap Done.'],
      tags: 'live photo loop bounce long exposure effect',
      note: 'Long Exposure works best on moving water or traffic. It needs a steady phone.'
    },
    {
      id: 'revert-edits', cat: 'photos', title: 'Undo every edit on a photo',
      why: 'You can return to the original file after a bad crop, filter or adjustment.',
      steps: ['Open the edited photo → Edit.', 'Tap Revert, then tap Revert to Original.'],
      tags: 'revert undo edits original photo reset'
    },

    {
      id: 'lift-subject', cat: 'photos', title: 'Lift a subject out of a photo',
      why: 'You can copy a person or object with a clean cut-out and paste it into a message.',
      steps: ['Open the photo and touch and hold the subject until a glow appears.', 'Tap Copy, then paste it into Messages, Notes or another app.'],
      tags: 'lift subject cut out sticker copy photo remove background',
      note: 'The cut-out works best on a clear subject against a simple background.'
    },
    {
      id: 'visual-lookup', cat: 'photos', title: 'Identify a plant, pet or place',
      why: 'Visual Look Up reads the photo and suggests what the object is, with links to learn more.',
      steps: ['Open the photo and tap the info button (i).', 'Tap Look Up on the subject, then read the result.'],
      tags: 'visual look up identify plant dog landmark photo info',
      note: 'Look Up needs iOS 15 or later and works best on a clear subject.'
    },
    {
      id: 'photos-to-pdf', cat: 'photos', title: 'Turn photos into a PDF',
      why: 'A PDF keeps several pages in one file that any office or printer can open.',
      steps: ['Select the photos in Photos, tap Share, then tap Print.', 'On the print preview, pinch outward on a page to make a PDF, then tap Share or Save to Files.'],
      tags: 'pdf photos print scan documents share files'
    },
    {
      id: 'photo-details', cat: 'photos', title: 'See where and when a photo was taken',
      why: 'The photo info shows the date, place, camera and lens, which helps sort an old library.',
      steps: ['Open the photo and swipe up.', 'Read the date, time and place. Tap the map to see the spot.'],
      tags: 'photo info date location camera lens exif details'
    },
    {
      id: 'set-wallpaper', cat: 'photos', title: 'Set a photo as wallpaper',
      why: 'A wallpaper set from Photos keeps the full frame and lets you blur the clock area.',
      steps: ['Open Settings → Wallpaper → Add New Wallpaper.', 'Choose Photos, pick the picture, adjust the crop, then tap Add.'],
      tags: 'wallpaper photo lock screen home screen set'
    },

    /* ── Privacy & security ───────────────────────────────────── */
    {
      id: 'photo-search', cat: 'photos', title: 'Find photos with words',
      why: 'Photos reads what is in each picture, so a word can find it in seconds.',
      steps: ['Open Photos → Search.', 'Type a place, an object or a month, for example beach or June.'],
      tags: 'photos search words find object place month',
      note: 'Search runs on the phone. Some results need iCloud Photos turned on.'
    },
    {
      id: 'favourite-photo', cat: 'photos', title: 'Mark the best photos as favourites',
      why: 'A favourites album keeps the good shots in one place.',
      steps: ['Open a photo and tap the heart.', 'Open Photos → Collections, then tap Favourites in the Pinned collection. If it is not pinned, use Albums → Favourites.'],
      tags: 'favourite heart album best photos'
    },
    {
      id: 'people-pets', cat: 'photos', title: 'Name people and pets',
      why: 'Photos groups faces on the phone, and a name makes the albums searchable.',
      steps: ['Open Photos → Collections, then tap People & Pets.', 'Tap a face, tap Name This Person (or Name This Pet), then type the name.'],
      tags: 'people pets faces name albums recognise',
      note: 'Face groups stay on the phone and are not uploaded.'
    },
    {
      id: 'photo-places', cat: 'photos', title: 'See where your photos were taken',
      why: 'The Places album puts every photo on a map, which is useful after a trip.',
      steps: ['Open Photos → Library, then tap the Sort and Filter button.', 'Turn on Show Map, then tap a spot on the map to see the photos from there. On iOS 18 and earlier, use Albums → Places.'],
      tags: 'places map location album trip photos',
      note: 'The map needs Location Services for the Camera app and photos with location data.'
    },
    {
      id: 'photo-slideshow', cat: 'photos', title: 'Play a slideshow of one album',
      why: 'A slideshow shows a whole album without making a video first.',
      steps: ['Open an album in Photos → Collections.', 'Tap the More button, then tap Start Slideshow. On iOS 18 and earlier, tap Slideshow.'],
      tags: 'slideshow album play tv airplay photos'
    },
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
    {
      id: 'lock-app', cat: 'privacy', title: 'Lock one app with Face ID',
      why: 'A locked app asks for Face ID every time it opens, so a handed-over phone stays private.',
      steps: ['On the Home Screen, touch and hold the app until the menu opens.', 'Tap Require Face ID, then tap Require Face ID again and authenticate.'],
      tags: 'lock app face id passcode private hand phone',
      note: 'You cannot lock some built-in apps, such as Settings and Camera.'
    },
    {
      id: 'hide-app', cat: 'privacy', title: 'Hide an app completely',
      why: 'A hidden app leaves the Home Screen, App Library and search, and sits in a locked folder.',
      steps: ['Touch and hold the app → Require Face ID → Hide and Require Face ID, then authenticate.', 'Tap Hide App. To open it later, go to App Library → Hidden and authenticate.'],
      tags: 'hide app private folder app library',
      note: 'Only apps you downloaded can be hidden. Built-in apps such as Settings cannot be hidden.'
    },
    {
      id: 'two-factor', cat: 'privacy', title: 'Turn on two-factor authentication',
      why: 'A stolen password alone cannot open the account when a second code is required.',
      steps: ['Open Settings → [your name] → Sign-In & Security → Two-Factor Authentication.', 'Tap Turn On, then confirm with a trusted phone number and a code.'],
      tags: 'two factor 2fa apple account security login'
    },
    {
      id: 'review-devices', cat: 'privacy', title: 'Remove old devices from the account',
      why: 'An old phone or PC still signed in can receive codes and read your data.',
      steps: ['Open Settings → [your name] and scroll to the device list.', 'Tap a device you no longer use, then tap Remove from Account.'],
      tags: 'devices account remove sign out security old phone'
    },
    {
      id: 'erase-before-sell', cat: 'privacy', title: 'Erase the phone before you sell it',
      why: 'A full erase removes your data and turns off Activation Lock, so the buyer can set it up.',
      steps: ['Back up first, then open Settings → General → Transfer or Reset iPhone.', 'Tap Erase All Content and Settings and confirm with your passcode.'],
      tags: 'erase sell reset activation lock wipe trade in',
      note: 'Do not erase a phone you cannot unlock, and keep the Apple Account password until the erase finishes.'
    },
    {
      id: 'notification-previews', cat: 'privacy', title: 'Hide message text on the Lock Screen',
      why: 'A preview can show a code or private message to anyone near the phone.',
      steps: ['Open Settings → Notifications → Show Previews.', 'Choose When Unlocked. Choose Never to hide all previews.'],
      tags: 'notification previews lock screen privacy messages hide'
    },
    {
      id: 'alphanumeric-passcode', cat: 'privacy', title: 'Use a longer passcode',
      why: 'A custom alphanumeric code is much harder to guess than six digits.',
      steps: ['Open Settings → Face ID & Passcode → Change Passcode.', 'Tap Passcode Options, choose Custom Alphanumeric Code, then set it.'],
      tags: 'passcode alphanumeric custom security unlock',
      note: 'Remember the new code. A forgotten passcode can only be fixed with an erase.'
    },
    {
      id: 'fraud-warning', cat: 'privacy', title: 'Keep the Safari fraud warning on',
      why: 'Safari warns you before it opens a known phishing or malware site.',
      steps: ['Open Settings → Apps → Safari.', 'Turn on Fraudulent Website Warning.'],
      tags: 'safari phishing fraud warning scam website',
      note: 'The warning is not available in all countries or regions.'
    },
    {
      id: 'mail-privacy', cat: 'privacy', title: 'Stop senders tracking email opens',
      why: 'Mail Privacy Protection hides your IP address and stops senders seeing when you open mail.',
      steps: ['Open Settings → Apps → Mail → Privacy Protection.', 'Turn on Protect Mail Activity.'],
      tags: 'mail privacy tracking email pixels ip address'
    },
    {
      id: 'screen-time-lock', cat: 'privacy', title: 'Lock Screen Time settings',
      why: 'A child cannot change limits or turn off Screen Time without the passcode.',
      steps: ['Open Settings → Screen Time.', 'Tap Lock Screen Time Settings, then set a four-digit passcode.'],
      tags: 'screen time lock passcode parental controls limits',
      note: 'This passcode is separate from the phone passcode. Keep it private.'
    },

    {
      id: 'limited-photos', cat: 'privacy', title: 'Give an app only some photos',
      why: 'A photo editor does not need the whole camera roll. Limited access shares only what you pick.',
      steps: ['Open Settings → Privacy & Security → Photos.', 'Tap the app, choose Limited Access, then select the photos it may read.'],
      tags: 'photos permission limited access privacy app camera roll'
    },
    {
      id: 'mic-access', cat: 'privacy', title: 'Block an app from the microphone',
      why: 'A shopping or game app has no reason to record sound. The switch turns it off.',
      steps: ['Open Settings → Privacy & Security → Microphone.', 'Turn off the switch for each app that does not need it.'],
      tags: 'microphone permission privacy app block recording'
    },
    {
      id: 'personalised-ads', cat: 'privacy', title: 'Turn off personalised Apple ads',
      why: 'It stops Apple using your account and store activity to target ads in its own apps.',
      steps: ['Open Settings → Privacy & Security → Apple Advertising.', 'Turn off Personalised Ads.'],
      tags: 'apple advertising personalised ads privacy tracking app store'
    },
    {
      id: 'recovery-contact', cat: 'privacy', title: 'Add an account recovery contact',
      why: 'A trusted person can send you a code if you forget the Apple Account password.',
      steps: ['Open Settings → [your name] → Sign-In & Security → Recovery Contacts.', 'Tap Add Recovery Contact and choose someone you trust.'],
      tags: 'account recovery contact forgot password apple account security',
      note: 'The contact sees a request, not your data. You still need your own device to finish.'
    },
    {
      id: 'lock-control-centre', cat: 'privacy', title: 'Block Control Centre on the Lock Screen',
      why: 'Someone holding a locked phone can turn on Airplane Mode and cut off Find My.',
      steps: ['Open Settings → Face ID & Passcode.', 'Under Allow Access When Locked, turn off Control Centre.'],
      tags: 'lock screen control centre airplane mode lost find my security'
    },

    /* ── Network & signal ─────────────────────────────────────── */
    {
      id: 'lockdown-mode', cat: 'privacy', title: 'Turn on Lockdown Mode for a risky time',
      why: 'Lockdown Mode closes the attack routes Apple rates as the most dangerous.',
      steps: ['Open Settings → Privacy & Security → Lockdown Mode.', 'Tap Turn On Lockdown Mode and read what stops working.'],
      tags: 'lockdown mode security attack jailbreak spyware',
      note: 'Lockdown Mode needs iOS 16 or later and turns off some features, such as most message previews and unknown FaceTime calls.'
    },
    {
      id: 'change-passcode', cat: 'privacy', title: 'Change your passcode',
      why: 'A new passcode locks out anyone who saw the old one.',
      steps: ['Open Settings → Face ID & Passcode.', 'Tap Change Passcode, enter the old code, then the new one twice.'],
      tags: 'passcode change lock screen code security',
      note: 'On a Touch ID iPhone the menu is Touch ID & Passcode.'
    },
    {
      id: 'caller-id', cat: 'privacy', title: 'Hide your number on calls you make',
      why: 'Your number is not sent when you call someone you do not know.',
      steps: ['Open Settings → Apps → Phone.', 'Tap Show My Caller ID and turn it off.'],
      tags: 'caller id hide number phone calls privacy',
      note: 'Some carriers ignore this setting. Some call back services stop working too.'
    },
    {
      id: 'journal-lock', cat: 'privacy', title: 'Lock the Journal app',
      why: 'Journal entries are private, so a lock keeps them closed on an unlocked phone.',
      steps: ['Open the Journal app and tap the More button.', 'Tap Lock Journal, then set Face ID or a passcode.'],
      tags: 'journal lock app entries private face id',
      note: 'Journal needs iOS 17.2 or later.'
    },
    {
      id: 'remote-erase', cat: 'privacy', title: 'Erase a lost phone from another device',
      why: 'You can wipe a stolen phone without having it in your hand.',
      steps: ['Open Find My on another Apple device, or at icloud.com/find.', 'Pick the iPhone, tap More (…), then tap Erase This Device. Keep it in Lost Mode.'],
      tags: 'erase lost stolen find my remote wipe lost mode',
      note: 'Keep Activation Lock on. The phone cannot be set up again without your Apple ID.'
    },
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
    {
      id: 'wifi-calling', cat: 'network', title: 'Turn on Wi-Fi Calling',
      why: 'Calls work through Wi-Fi where the mobile signal is weak or missing.',
      steps: ['Open Settings → Cellular. With two SIMs, pick the line first.', 'Tap Wi-Fi Calling, turn on Wi-Fi Calling on This iPhone, then tap Enable.'],
      tags: 'wifi calling weak signal calls basement',
      note: 'Your carrier must support Wi-Fi Calling. You may need to confirm an address for emergency calls.'
    },
    {
      id: 'data-roaming', cat: 'network', title: 'Turn off data roaming abroad',
      why: 'Roaming can add large charges when the phone connects to a foreign network.',
      steps: ['Open Settings → Cellular → Cellular Data Options.', 'Turn off Data Roaming. With two SIMs, do this for each line you do not need.'],
      tags: 'data roaming travel abroad charges sim esim'
    },
    {
      id: 'forget-network', cat: 'network', title: 'Forget a Wi-Fi network that fails',
      why: 'A saved network with old settings can stop the phone joining. Forgetting it forces a clean login.',
      steps: ['Open Settings → Wi-Fi, then tap the info button next to the network.', 'Tap Forget This Network, then join it again with the password.'],
      tags: 'wifi forget network join again password problem'
    },
    {
      id: 'carrier-settings', cat: 'network', title: 'Update carrier settings',
      why: 'A carrier update can fix calls and mobile data, and add features such as 5G or Wi-Fi Calling.',
      steps: ['Connect to Wi-Fi, then open Settings → General → About.', 'Wait a few seconds. If an update is offered, tap Update.'],
      tags: 'carrier settings update network 5g signal operator',
      note: 'If no prompt appears, the carrier has no update for this phone.'
    },
    {
      id: 'private-relay', cat: 'network', title: 'Turn on iCloud Private Relay',
      why: 'It hides your IP address from websites and stops the network provider seeing which sites you visit in Safari.',
      steps: ['Open Settings → [your name] → iCloud → Private Relay.', 'Turn on Private Relay. Tap IP Address Location to choose a broader or exact region.'],
      tags: 'private relay icloud privacy ip address safari network',
      note: 'Private Relay needs iCloud+ and is not available in every country.'
    },
    {
      id: 'hidden-network', cat: 'network', title: 'Join a hidden Wi-Fi network',
      why: 'Some networks do not show their name. You can add one by hand.',
      steps: ['Open Settings → Wi-Fi, then tap Other.', 'Type the network name, choose the security type, enter the password, then tap Join.'],
      tags: 'hidden wifi network join other ssid'
    },
    {
      id: 'wifi-low-data', cat: 'network', title: 'Use Low Data Mode on one Wi-Fi network',
      why: 'A hotel or boat Wi-Fi can be metered. Low Data Mode pauses big background downloads on that network only.',
      steps: ['Open Settings → Wi-Fi, then tap the info button next to the network.', 'Turn on Low Data Mode.'],
      tags: 'wifi low data mode metered hotel boat data'
    },
    {
      id: 'hotspot-usb', cat: 'network', title: 'Share the hotspot over USB',
      why: 'A cable gives a steadier connection than Wi-Fi and charges the phone at the same time.',
      steps: ['Turn on Settings → Personal Hotspot, then connect the phone to the computer with a cable.', 'On the computer, choose the iPhone network. Approve Trust on the phone if asked.'],
      tags: 'hotspot usb cable tethering laptop internet',
      note: 'The computer may need the Apple USB driver. Windows can install it with Apple Devices.'
    },
    {
      id: 'airplane-refresh', cat: 'network', title: 'Refresh the signal with Airplane Mode',
      why: 'The phone can stay on a weak tower. A quick radio reset makes it search again.',
      steps: ['Open Control Centre and tap Airplane Mode.', 'Wait 10 seconds, then tap it again and let the phone find the network.'],
      tags: 'airplane mode signal refresh network no service'
    },
    {
      id: 'esim-transfer', cat: 'network', title: 'Move an eSIM to a new iPhone',
      why: 'A new phone can take your number without a shop visit or a plastic SIM.',
      steps: ['Put both phones close together. During setup, choose the option to transfer the eSIM.', 'On an existing phone, use Settings → Cellular → Add eSIM → Transfer from Nearby iPhone.'],
      tags: 'esim transfer new iphone number cellular carrier',
      note: 'Your carrier must support eSIM transfer. Some carriers need a call or an app.'
    },

    {
      id: 'saved-networks', cat: 'network', title: 'See and remove saved Wi-Fi networks',
      why: 'The phone keeps every network it ever joined. The list shows them and lets you forget old ones.',
      steps: ['Open Settings → Wi-Fi.', 'Tap Edit, then tap the info button next to a network. Tap Forget This Network, then tap Forget.'],
      tags: 'wifi saved networks edit forget list manage',
      note: 'With iCloud Keychain on, the other devices on your Apple Account forget the network too.'
    },
    {
      id: 'carrier-lock', cat: 'network', title: 'Check the carrier lock before you buy',
      why: 'A locked used iPhone may not accept your SIM. The setting tells you before you pay.',
      steps: ['Open Settings → General → About.', 'Read Carrier Lock. No SIM restrictions means the phone is unlocked.'],
      tags: 'carrier lock unlocked used iphone sim buy check'
    },
    {
      id: 'find-imei', cat: 'network', title: 'Find the IMEI',
      why: 'A carrier or repair shop asks for the IMEI, and you need it to report a stolen phone.',
      steps: ['Open Settings → General → About.', 'Scroll to IMEI and touch and hold the number to copy it.'],
      tags: 'imei meid number about carrier stolen report'
    },
    {
      id: 'sim-labels', cat: 'network', title: 'Name your two SIM lines',
      why: 'Clear labels such as Work and Personal stop you sending a message from the wrong number.',
      steps: ['Open Settings → Cellular.', 'Tap a line, tap Cellular Plan Label, then choose or type a name.'],
      tags: 'dual sim labels work personal esim number line'
    },
    {
      id: 'travel-esim', cat: 'network', title: 'Add a travel eSIM before a trip',
      why: 'A local data plan is often cheaper than roaming, and you keep your own number for calls.',
      steps: ['Buy a travel eSIM from a carrier or travel app, then open Settings → Cellular → Add eSIM.', 'Scan the QR code or enter the details, then set the new line as the data line.'],
      tags: 'travel esim abroad data roaming trip qr',
      note: 'Keep your usual line on for calls and messages, and turn off Data Roaming on it.'
    },

    /* ── Camera & audio ───────────────────────────────────────── */
    {
      id: 'hotspot-password', cat: 'network', title: 'Change the hotspot password',
      why: 'A short or shared password lets strangers use your mobile data.',
      steps: ['Open Settings → Personal Hotspot.', 'Tap Wi-Fi Password, type a new one, then tap Done.'],
      tags: 'hotspot password change wi-fi share data'
    },
    {
      id: 'vpn-profile', cat: 'network', title: 'Remove a VPN or profile you no longer use',
      why: 'An old profile can send traffic through a server you forgot about.',
      steps: ['Open Settings → General → VPN & Device Management.', 'Tap the profile, then tap Remove Profile and confirm.'],
      tags: 'vpn profile remove device management traffic',
      note: 'Read the profile name first. Removing a work profile can sign you out of work apps.'
    },
    {
      id: 'network-selection', cat: 'network', title: 'Choose the mobile network by hand',
      why: 'A manual network stops the phone hunting for a signal in a weak area.',
      steps: ['Open Settings → Cellular.', 'Tap Network Selection, turn off Automatic, then pick a carrier.'],
      tags: 'network selection manual carrier signal automatic',
      note: 'The menu appears only when your carrier supports it. The path can differ by carrier, region and iOS version.'
    },
    {
      id: 'hotspot-compat', cat: 'network', title: 'Make the hotspot work with older devices',
      why: 'Older laptops and tablets cannot see a 5 GHz hotspot.',
      steps: ['Open Settings → Personal Hotspot.', 'Turn on Maximize Compatibility.'],
      tags: 'hotspot compatibility older devices 5ghz 2.4ghz',
      note: 'Maximize Compatibility is on iPhone 12 and later, and can make the hotspot slower.'
    },
    {
      id: 'data-line', cat: 'network', title: 'Choose which SIM uses mobile data',
      why: 'With two lines you can keep data on the cheaper plan.',
      steps: ['Open Settings → Cellular.', 'Tap Cellular Data and choose the line to use.'],
      tags: 'dual sim cellular data line plan esim',
      note: 'The Cellular Data menu appears only when two lines are active.'
    },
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
    {
      id: 'night-mode', cat: 'camera', title: 'Take a Night mode photo',
      why: 'Night mode brightens a dark scene by taking several exposures and joining them.',
      steps: ['Open Camera in Photo mode where the light is low. The moon button shows Night mode is on.', 'Hold still, or rest the phone on a surface. Tap the moon button to adjust the seconds.'],
      tags: 'night mode low light dark photo moon tripod',
      note: 'On a tripod, Night mode can take a longer exposure. A moving subject still blurs.'
    },
    {
      id: 'portrait-fstop', cat: 'camera', title: 'Change the blur after a Portrait photo',
      why: 'You can set the background blur later instead of choosing it at the shot.',
      steps: ['Open a Portrait photo → Edit.', 'Tap the f button, move the slider, then tap Done.'],
      tags: 'portrait mode blur f stop depth of field edit'
    },
    {
      id: 'aeaf-lock', cat: 'camera', title: 'Lock focus and exposure',
      why: 'Locking stops the camera changing focus and brightness when something moves through the frame.',
      steps: ['In Camera, touch and hold the subject until AE/AF LOCK appears.', 'Tap anywhere else to unlock when you are done.'],
      tags: 'focus lock exposure ae af camera sharp'
    },
    {
      id: 'qr-scan', cat: 'camera', title: 'Scan a QR code with the camera',
      why: 'You do not need an app. The camera reads a QR code and shows the link.',
      steps: ['Open Camera and point it at the QR code.', 'Tap the yellow link banner that appears at the top.'],
      tags: 'qr code scan camera link menu restaurant'
    },
    {
      id: 'preserve-camera', cat: 'camera', title: 'Keep your camera settings',
      why: 'The camera can remember the last mode, filter and Live Photo choice instead of resetting each time.',
      steps: ['Open Settings → Camera → Preserve Settings.', 'Turn on the settings you want to keep, such as Camera Mode or Creative Controls.'],
      tags: 'camera preserve settings mode filter live photo'
    },
    {
      id: 'camera-timer', cat: 'camera', title: 'Use the camera self-timer',
      why: 'A timer stops the shake from your finger and gives you time to join the photo.',
      steps: ['Open Camera, then tap the arrow at the top (or swipe up) to show the controls.', 'Tap the timer button, choose 3 or 10 seconds, then tap the shutter.'],
      tags: 'camera timer self timer group photo 10 seconds'
    },
    {
      id: 'camera-exposure', cat: 'camera', title: 'Fix a photo that is too dark or bright',
      why: 'The exposure slider changes the brightness without moving the phone or using a flash.',
      steps: ['In Camera, tap the subject to focus.', 'Drag the sun slider up or down, then take the photo.'],
      tags: 'exposure brightness dark bright camera sun slider'
    },
    {
      id: 'slo-mo', cat: 'camera', title: 'Record a slow-motion video',
      why: 'Slo-mo shows fast movement, such as a jump or a splash, in detail.',
      steps: ['Open Camera and swipe to Slo-mo.', 'Record the action, then open the clip in Photos and drag the sliders to set the slow part.'],
      tags: 'slow motion slomo video camera 120fps 240fps'
    },
    {
      id: 'timelapse', cat: 'camera', title: 'Record a timelapse',
      why: 'A timelapse compresses a sunset or a build into a short video.',
      steps: ['Open Camera and swipe to Time-Lapse.', 'Keep the phone still and record. The phone speeds up the clip for you.'],
      tags: 'timelapse video sunset build camera still',
      note: 'Use a stand or a wall. A moving phone makes a shaky timelapse.'
    },
    {
      id: 'hdr-video-off', cat: 'camera', title: 'Turn off HDR video for easier editing',
      why: 'HDR video looks bright on the phone but can look washed out in older editors and on some PCs.',
      steps: ['Open Settings → Camera → Record Video.', 'Turn off HDR Video.'],
      tags: 'hdr video compatibility editing camera record'
    },

    {
      id: 'action-mode', cat: 'camera', title: 'Steady a shaky video with Action mode',
      why: 'Action mode crops the frame and smooths out walking, running or a moving car.',
      steps: ['Open Camera and swipe to Video.', 'Tap the running-person button so it turns yellow, then record.'],
      tags: 'action mode stabilization shaky video running smooth',
      note: 'Action mode needs a wide or ultra wide camera and good light. It records in a crop.'
    },
    {
      id: 'voice-isolation', cat: 'camera', title: 'Cut background noise on a call',
      why: 'Voice Isolation keeps your voice and lowers traffic, wind and other voices.',
      steps: ['Start a call, then open Control Centre.', 'Tap Mic Mode, then choose Voice Isolation.'],
      tags: 'voice isolation call noise microphone facetime phone',
      note: 'The mode applies to the current call. Choose Wide Spectrum to keep room sound.'
    },
    {
      id: 'volume-shutter', cat: 'camera', title: 'Use a volume button as the shutter',
      why: 'A physical button is easier than the screen when you hold the phone with one hand.',
      steps: ['Open Camera in Photo mode and frame the shot.', 'Press either volume button to take the photo.'],
      tags: 'volume button shutter camera one hand photo',
      note: 'If Settings → Camera has Use Volume Up for Burst on, the up button starts a burst instead.'
    },
    {
      id: 'macro-photo', cat: 'camera', title: 'Take a close-up with macro',
      why: 'The ultra wide camera focuses on tiny subjects such as coins, insects or text.',
      steps: ['Open Camera in Photo mode and move the phone close to the subject.', 'Wait for the flower button, then tap it to keep macro on, and take the photo.'],
      tags: 'macro close up flower ultra wide insect coin detail',
      note: 'Macro is on Pro models from iPhone 13 Pro and later. Other models blur when they get close.'
    },
    {
      id: 'stereo-sound', cat: 'camera', title: 'Record stereo sound',
      why: 'Stereo sound keeps the direction of a voice or a band, which mono flattens.',
      steps: ['Open Settings → Camera → Record Sound.', 'Choose Stereo. On iPhone 16 or later, choose Spatial Audio for a wider recording.'],
      tags: 'stereo sound video audio camera record left right',
      note: 'Spatial Audio needs iPhone 16 or later. Choose Mono to send the same sound to both ears.'
    },

    /* ── Accessibility & comfort ──────────────────────────────── */
    {
      id: 'photo-24mp', cat: 'camera', title: 'Shoot 24 megapixel photos',
      why: 'A 24 MP photo keeps more detail than 12 MP without the size of ProRAW.',
      steps: ['Open Settings → Camera → Formats.', 'Under Photo Mode, choose 24 MP.'],
      tags: '24mp megapixel resolution photo mode formats main camera',
      note: 'The 24 MP option is on iPhone 15 and later and applies to the main camera.'
    },
    {
      id: 'video-30fps', cat: 'camera', title: 'Record video at 30 frames a second',
      why: 'A 30 fps file is about half the size of a 60 fps file.',
      steps: ['Open Settings → Camera → Record Video.', 'Pick the 30 fps option for your format. The list depends on the model.'],
      tags: 'video 30fps 60fps frames record size storage'
    },
    {
      id: 'portrait-lighting', cat: 'camera', title: 'Change the light on a Portrait photo',
      why: 'The lighting effect changes the mood without a second shot.',
      steps: ['Open Camera, choose Portrait, then take the photo.', 'In Photos, tap Edit, then Portrait. Tap the Lighting Intensity button, choose the lighting control, then try Studio Light or Contour Light.'],
      tags: 'portrait lighting studio contour photo edit blur'
    },
    {
      id: 'audio-mix', cat: 'camera', title: 'Clean up the sound in a video',
      why: 'Audio Mix lowers wind and background noise after you record.',
      steps: ['Open the video in Photos and tap Edit.', 'Tap Audio Mix, then choose Studio, In-Frame or Cinematic.'],
      tags: 'audio mix video sound wind noise studio cinematic',
      note: 'Audio Mix needs iOS 18 or later and a video recorded with Spatial Audio, which needs iPhone 16 or later (except iPhone 16e).'
    },
    {
      id: 'live-text-translate', cat: 'camera', title: 'Translate text the camera sees',
      why: 'A menu or a sign in another language becomes readable without an app.',
      steps: ['Open Camera and point it at the text.', 'Tap the Detect Text button, select the text, then tap Translate.'],
      tags: 'live text translate camera sign menu language',
      note: 'Live Text needs iPhone XS, iPhone XR or later with iOS 15 or later. Turn on Live Text in Settings → General → Language & Region.'
    },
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
    {
      id: 'magnifier', cat: 'access', title: 'Use the iPhone as a magnifier',
      why: 'The camera enlarges small print and can light it, which helps in a shop or restaurant.',
      steps: ['Open Settings → Accessibility → Magnifier and turn it on.', 'Triple-click the side button, point the camera at the text, then adjust the zoom.'],
      tags: 'magnifier camera small text read zoom accessibility'
    },
    {
      id: 'back-tap', cat: 'access', title: 'Double-tap the back for a shortcut',
      why: 'Back Tap runs a screenshot, the flashlight or a Shortcut without reaching for a button.',
      steps: ['Open Settings → Accessibility → Touch → Back Tap.', 'Choose Double Tap or Triple Tap, then pick an action.'],
      tags: 'back tap shortcut screenshot double tap accessibility'
    },
    {
      id: 'flash-alerts', cat: 'access', title: 'Flash the light for alerts',
      why: 'The LED can blink when a call or notification arrives, which helps in a noisy or quiet place.',
      steps: ['Open Settings → Accessibility → Audio & Visual.', 'Turn on Flash for Alerts, then choose Flash on Silent or Flash on Both.'],
      tags: 'flash alerts led notification deaf hearing light'
    },
    {
      id: 'mono-audio', cat: 'access', title: 'Send both audio channels to one ear',
      why: 'Mono audio plays the left and right channels in each earbud, so you hear the whole track with one earbud.',
      steps: ['Open Settings → Accessibility → Audio & Visual.', 'Turn on Mono Audio.'],
      tags: 'mono audio one earbud hearing single ear'
    },
    {
      id: 'headphone-safety', cat: 'access', title: 'Limit loud headphone audio',
      why: 'A volume limit protects your hearing and stops a sudden loud track from hurting.',
      steps: ['Open Settings → Sounds & Haptics → Headphone Safety.', 'Turn on Reduce Loud Audio and set a decibel limit.'],
      tags: 'headphone safety loud audio hearing limit volume'
    },
    {
      id: 'speak-selection', cat: 'access', title: 'Hear any text read aloud',
      why: 'Speak Selection reads an article, message or web page without an audiobook app.',
      steps: ['Open Settings → Accessibility → Spoken Content.', 'Turn on Speak Selection, then select text and tap Speak.'],
      tags: 'speak selection read aloud text accessibility'
    },
    {
      id: 'bold-text', cat: 'access', title: 'Make all text bold',
      why: 'Bold text is easier to read on a small screen or in bright light.',
      steps: ['Open Settings → Appearance.', 'Turn on Bold Text. On iOS 26 and earlier, use Accessibility → Display & Text Size.'],
      tags: 'bold text read accessibility display appearance'
    },
    {
      id: 'color-filters', cat: 'access', title: 'Use colour filters',
      why: 'Filters help people with colour blindness tell colours apart, or reduce colour intensity.',
      steps: ['Open Settings → Accessibility → Display & Text Size → Color Filters.', 'Turn on Color Filters, choose a filter, then adjust the intensity.'],
      tags: 'color filters colour blindness accessibility display'
    },
    {
      id: 'auto-answer', cat: 'access', title: 'Answer calls hands-free',
      why: 'The phone can answer after a set time when you cannot reach the screen.',
      steps: ['Open Settings → Accessibility → Touch → Call Audio Routing.', 'Tap Auto-Answer Calls, turn it on, then choose a delay.'],
      tags: 'auto answer calls hands free accessibility driving'
    },
    {
      id: 'display-zoom', cat: 'access', title: 'Magnify the whole screen',
      why: 'Zoom enlarges everything, not only text, and works in every app.',
      steps: ['Open Settings → Accessibility → Zoom and turn it on.', 'Double-tap with three fingers to zoom, drag three fingers to move, then double-tap and drag to change the level.'],
      tags: 'zoom magnify screen accessibility three fingers'
    },

    {
      id: 'assistive-access', cat: 'access', title: 'Set up Assistive Access',
      why: 'It replaces the Home Screen with large buttons and a few apps for someone who finds the phone busy.',
      steps: ['Open Settings → Accessibility → Assistive Access.', 'Tap Set Up Assistive Access, choose the apps, then set a passcode and confirm.'],
      tags: 'assistive access simple mode elderly large buttons focus',
      note: 'Assistive Access needs iOS 17 or later. Triple-click the side button to leave it.'
    },
    {
      id: 'access-shortcut', cat: 'access', title: 'Choose the triple-click shortcut',
      why: 'A triple-click of the side button can open the magnifier or another aid in one step.',
      steps: ['Open Settings → Accessibility → Accessibility Shortcut.', 'Choose one feature, or several to show a menu.'],
      tags: 'accessibility shortcut triple click side button magnifier voiceover'
    },
    {
      id: 'motion-cues', cat: 'access', title: 'Reduce car sickness with Motion Cues',
      why: 'Small dots at the edge of the screen match the movement of the car and ease nausea for some people.',
      steps: ['Open Settings → Accessibility → Motion.', 'Tap Vehicle Motion Cues, then choose On or Automatically in Vehicle.'],
      tags: 'vehicle motion cues car sickness nausea travel dots',
      note: 'Vehicle Motion Cues needs iOS 18 or later.'
    },
    {
      id: 'eye-tracking', cat: 'access', title: 'Control the phone with your eyes',
      why: 'Eye Tracking moves a pointer and selects items for people who cannot use their hands.',
      steps: ['Open Settings → Accessibility → Eye Tracking.', 'Turn it on, follow the calibration dots, then use the on-screen dwell control.'],
      tags: 'eye tracking pointer hands free accessibility dwell',
      note: 'Eye Tracking needs iOS 18 or later and an iPhone with Face ID.'
    },
    {
      id: 'dim-flashing', cat: 'access', title: 'Dim flashing lights in video',
      why: 'It lowers bright, fast flashes in video that can trigger headaches or seizures.',
      steps: ['Open Settings → Accessibility → Motion.', 'Turn on Dim Flashing Lights.'],
      tags: 'dim flashing lights seizure photosensitive video accessibility'
    },

    /* ── Data & backup ────────────────────────────────────────── */
    {
      id: 'text-size-cc', cat: 'access', title: 'Change text size from Control Centre',
      why: 'You can make text bigger for one app without a trip to Settings.',
      steps: ['Open Control Centre and tap the Add button.', 'Tap Add a Control, choose Text Size, then move the slider.'],
      tags: 'text size control centre bigger font read',
      note: 'The slider changes text in apps that follow the system text size.'
    },
    {
      id: 'switch-control', cat: 'access', title: 'Control the phone with a switch',
      why: 'A switch or a head movement can replace taps when the screen is hard to use.',
      steps: ['Open Settings → Accessibility → Switch Control → Switches, then tap Add New Switch and choose a source.', 'Turn on Switch Control so the new switch works.'],
      tags: 'switch control accessibility head movement bluetooth',
      note: 'Switch Control works with Bluetooth switches, the screen and the camera.'
    },
    {
      id: 'increase-contrast', cat: 'access', title: 'Make the screen easier to read',
      why: 'More contrast separates text from the background in bright light.',
      steps: ['Open Settings → Accessibility → Display & Text Size.', 'Turn on Increase Contrast.'],
      tags: 'contrast display text size read bright light accessibility'
    },
    {
      id: 'background-sounds', cat: 'access', title: 'Play background sounds to mask noise',
      why: 'Rain or ocean sounds cover office noise without headphones.',
      steps: ['Open Settings → Accessibility → Audio & Visual → Background Sounds.', 'Turn it on, then choose a sound and a volume.'],
      tags: 'background sounds rain noise focus accessibility audio',
      note: 'Background Sounds needs iOS 15 or later.'
    },
    {
      id: 'hover-text', cat: 'access', title: 'Read small text with Hover Text',
      why: 'Hover Text shows a small label in a large window when you point at it.',
      steps: ['Open Settings → Accessibility → Hover Text.', 'Turn on Hover Text, then pick a text size and a font.'],
      tags: 'hover text small text magnify accessibility font',
      note: 'Hover Text needs a connected mouse or trackpad.'
    },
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
    {
      id: 'android-to-iphone', cat: 'backup', title: 'Move from Android to iPhone',
      why: 'The Move to iOS app copies contacts, messages, photos, calendars and accounts.',
      steps: ['On the iPhone, start setup and choose Move Data from Android.', 'On the Android phone, install Move to iOS, enter the code, then choose what to copy.'],
      tags: 'android move to ios switch transfer contacts photos',
      note: 'Both phones need power and Wi-Fi. Some app data, such as chats in third-party apps, may not move.'
    },
    {
      id: 'recover-messages', cat: 'backup', title: 'Recover deleted messages',
      why: 'Deleted conversations stay in Recently Deleted for about 30 days.',
      steps: ['Open Messages, tap the Filter button (or Edit on iOS 18), then tap Recently Deleted.', 'Select the conversations, tap Recover, then tap Recover Messages.'],
      tags: 'messages recover deleted recently deleted restore'
    },
    {
      id: 'save-attachment', cat: 'backup', title: 'Save a mail attachment to Files',
      why: 'An attachment saved to Files stays on the phone and opens in other apps, even without the email.',
      steps: ['Open the message in Mail and touch and hold the attachment.', 'Tap Save to Files, choose a folder, then tap Save.'],
      tags: 'mail attachment save files pdf document download',
      note: 'You can also tap the Share button on the attachment to send it to another app.'
    },
    {
      id: 'scan-to-files', cat: 'backup', title: 'Scan a document straight into Files',
      why: 'The scan becomes a PDF in the folder you choose, ready to email or sign.',
      steps: ['Open Files, open the folder, tap More (…), then tap Scan Document.', 'Capture the pages, tap Save, then name the PDF.'],
      tags: 'scan document files pdf folder save'
    },
    {
      id: 'print-airprint', cat: 'backup', title: 'Print from the iPhone',
      why: 'AirPrint finds a printer on the same Wi-Fi network without drivers.',
      steps: ['Open the document or photo, tap Share, then tap Print.', 'Pick the printer, set copies and pages, then tap Print.'],
      tags: 'print airprint printer wifi document photo',
      note: 'The printer must support AirPrint and be on the same network. Some apps hide the Print button.'
    },
    {
      id: 'restore-icloud', cat: 'backup', title: 'Restore from an iCloud backup',
      why: 'A new or erased phone can bring back apps, settings and messages from your last backup.',
      steps: ['Erase the phone or start a new one, then choose Restore from iCloud Backup on the Apps & Data screen.', 'Sign in, choose the latest backup, and keep the phone on Wi-Fi and power.'],
      tags: 'restore icloud backup new phone erase apps data',
      note: 'Check that a backup exists first: Settings → [your name] → iCloud → iCloud Backup.'
    },
    {
      id: 'download-icloud-file', cat: 'backup', title: 'Keep an iCloud Drive file offline',
      why: 'A file in iCloud Drive can be a placeholder that needs the network. Download it before a trip.',
      steps: ['Open Files → iCloud Drive and find the file or folder.', 'Tap the cloud icon, or touch and hold and tap Download Now.'],
      tags: 'icloud drive offline download files trip no signal'
    },
    {
      id: 'save-voicemail', cat: 'backup', title: 'Save a voicemail',
      why: 'You can keep a message as a file, or send it to someone, before the carrier deletes it.',
      steps: ['Open Phone. In the Classic layout tap Voicemail; in the Unified layout tap Calls → Filter → Voicemails.', 'Tap the message, tap the share button, then choose Save to Files, Mail or Messages.'],
      tags: 'voicemail save share file phone message'
    },
    {
      id: 'old-backups', cat: 'backup', title: 'Remove old device backups',
      why: 'A backup from an old phone can fill iCloud storage that your current phone needs.',
      steps: ['Open Settings → [your name] → iCloud → Manage Account Storage → Backups.', 'Tap an old device, then tap Delete Backup.'],
      tags: 'icloud backups storage delete old device manage'
    },
    {
      id: 'sync-contacts', cat: 'backup', title: 'Turn on iCloud Contacts',
      why: 'Contacts then follow you to a new phone and survive a lost device.',
      steps: ['Open Settings → [your name] → iCloud.', 'Tap See All, then turn on Contacts. Merge duplicates if the phone asks.'],
      tags: 'contacts icloud sync backup new phone'
    },

    {
      id: 'last-backup', cat: 'backup', title: 'Check when the last backup ran',
      why: 'A backup that stopped weeks ago gives a false sense of safety.',
      steps: ['Open Settings → [your name] → iCloud → iCloud Backup.', 'Read the date under Last Successful Backup, then tap Back Up Now if it is old.'],
      tags: 'last backup date icloud check successful'
    },
    {
      id: 'photos-usb-drive', cat: 'backup', title: 'Copy photos to a USB drive',
      why: 'A drive gives you a copy that does not need iCloud or a computer.',
      steps: ['Connect a USB-C drive to the phone, or use an adapter on a Lightning model.', 'Select the photos in Photos, tap Share → Save to Files, then choose the drive.'],
      tags: 'usb drive photos backup copy files external storage',
      note: 'Format the drive as exFAT so both the iPhone and a Windows PC can read it.'
    },
    {
      id: 'messages-icloud', cat: 'backup', title: 'Sync Messages in iCloud',
      why: 'Messages then restore on a new phone, and deleting a thread frees space on every device.',
      steps: ['Open Settings → [your name] → iCloud → See All.', 'Tap Messages, then turn on Sync this iPhone.'],
      tags: 'messages icloud sync backup new phone space',
      note: 'Messages in iCloud uses iCloud storage equal to the size of your conversations.'
    },
    {
      id: 'export-contacts', cat: 'backup', title: 'Export contacts as a vCard',
      why: 'A vCard file opens on any phone or mail app, so your contacts are not trapped in one account.',
      steps: ['On a computer, open iCloud.com, sign in, then open Contacts.', 'Choose Select All Contacts, open the Actions menu, then choose Export vCard. Keep the .vcf file safe.'],
      tags: 'contacts export vcard vcf backup move icloud',
      note: 'On the iPhone you can share one contact at a time from the Contacts app.'
    },
    {
      id: 'files-recover', cat: 'backup', title: 'Recover a deleted file',
      why: 'Files keeps deleted items for about 30 days, so a wrong tap is not final.',
      steps: ['Open Files → Browse → Recently Deleted.', 'Tap Select, choose the file, then tap Recover.'],
      tags: 'files recover deleted recently deleted restore'
    },

    /* ── Everyday shortcuts ───────────────────────────────────── */
    {
      id: 'keychain-sync', cat: 'backup', title: 'Sync passwords with iCloud Keychain',
      why: 'A saved password is on every device, so a new phone is not locked out.',
      steps: ['Open Settings → your name → iCloud → See All, then tap Passwords. On iOS 17 and earlier, tap Passwords and Keychain.', 'Turn on Sync this iPhone.'],
      tags: 'keychain passwords icloud sync safe new phone',
      note: 'Turn on two-factor authentication first. Without it, iCloud Keychain stays off.'
    },
    {
      id: 'sync-calendar', cat: 'backup', title: 'Keep calendars in iCloud',
      why: 'Events come back after a restore only when the calendar syncs.',
      steps: ['Open Settings → Apps → Calendar → Calendar Accounts.', 'Tap iCloud and turn on Calendars. On iOS 18 and earlier, tap Accounts instead.'],
      tags: 'calendar icloud sync accounts events restore'
    },
    {
      id: 'finder-file-sharing', cat: 'backup', title: 'Copy files to an app with a cable',
      why: 'A cable copies large files with no iCloud and no network.',
      steps: ['Connect the iPhone to a Mac or PC, then open Finder or iTunes.', 'Select the iPhone, open Files, then drag files into the app that should open them.'],
      tags: 'finder file sharing cable mac pc copy files app',
      note: 'Only apps that support file sharing appear in the list.'
    },
    {
      id: 'voice-memos-sync', cat: 'backup', title: 'Store voice memos in iCloud',
      why: 'Recordings survive a lost phone and appear on every device.',
      steps: ['Open Settings → your name → iCloud → See All, then scroll down to Voice Memos.', 'Turn on Voice Memos.'],
      tags: 'voice memos icloud sync recordings backup'
    },
    {
      id: 'export-passwords', cat: 'backup', title: 'Export your passwords as a file',
      why: 'A file keeps your logins if you leave Apple or lose the account.',
      steps: ['Open Settings → Apps → Safari, then scroll down past History and Website Data.', 'Tap Export, choose Passwords, then tap Save to Downloads.'],
      tags: 'export passwords file logins move leave apple',
      note: 'The export is not encrypted, so anyone with the file can read it. Delete the file after you import it.'
    },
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
    {
      id: 'screen-record', cat: 'everyday', title: 'Record the screen',
      why: 'A screen recording shows a bug or a how-to without filming the phone with another camera.',
      steps: ['Open Control Centre. Touch and hold the Screen Recording button and turn on Microphone if you need sound, then tap Start Recording.', 'Work through the steps, then tap the red recording button and tap Stop.'],
      tags: 'screen record video control centre bug demo',
      note: 'The recording is saved in Photos. Some apps block recording.'
    },
    {
      id: 'check-in', cat: 'everyday', title: 'Send a Check In',
      why: 'Messages tells a trusted person that you arrived, and shares your location if you do not.',
      steps: ['Open a conversation in Messages, tap +, tap More, then tap Check In.', 'Choose When I Arrive or After a Timer, set the details, then send.'],
      tags: 'check in safety travel arrived messages location',
      note: 'Check In needs iOS 17 or later on both phones.'
    },
    {
      id: 'silence-unknown', cat: 'everyday', title: 'Silence unknown callers',
      why: 'Calls from numbers not in Contacts go to voicemail instead of ringing.',
      steps: ['Open Settings → Apps → Phone.', 'Under Screen Unknown Callers, choose Silence. Choose Never to turn it off.'],
      tags: 'silence unknown callers spam scam phone',
      note: 'On iOS 17 and earlier, the setting is Settings → Phone → Silence Unknown Callers.'
    },
    {
      id: 'translate', cat: 'everyday', title: 'Translate a conversation',
      why: 'The Translate app shows both sides of a conversation in two languages, with no typing.',
      steps: ['Open Translate, pick the two languages, then tap Conversation.', 'Tap the microphone and speak. Turn the phone around to show the other person.'],
      tags: 'translate language conversation travel speak',
      note: 'Some languages need a download. Tap the language name to download it for offline use.'
    },
    {
      id: 'flashlight-brightness', cat: 'everyday', title: 'Change the flashlight brightness',
      why: 'The flashlight has four levels, from a dim reading light to full brightness.',
      steps: ['Open Control Centre and touch and hold the flashlight button.', 'Slide the level up or down. The phone remembers the level next time.'],
      tags: 'flashlight brightness control centre torch level'
    },
    {
      id: 'emergency-sos', cat: 'everyday', title: 'Set up Emergency SOS',
      why: 'A quick press can call emergency services and alert your emergency contacts.',
      steps: ['Open Settings → Emergency SOS, then check the call and alert options.', 'Open Health → Medical ID → Edit and add your details and contacts.'],
      tags: 'emergency sos medical id safety contacts'
    },
    {
      id: 'sleep-schedule', cat: 'everyday', title: 'Set a sleep schedule',
      why: 'A schedule gives a bedtime reminder, a silent Sleep Focus and a wake alarm.',
      steps: ['Open Health, tap Browse, then Sleep.', 'Under Your Schedule, tap Edit or Set Up, choose the days and times, then save.'],
      tags: 'sleep schedule alarm bedtime health focus'
    },
    {
      id: 'measure-level', cat: 'everyday', title: 'Use the iPhone as a level',
      why: 'The Measure app shows when a shelf or picture frame is straight.',
      steps: ['Open Measure, then tap Level at the bottom.', 'Put the phone on its edge on the surface and turn it until the screen reads 0°.'],
      tags: 'level measure straight shelf picture frame diy'
    },
    {
      id: 'apple-tv-remote', cat: 'everyday', title: 'Use the iPhone as an Apple TV remote',
      why: 'The Remote control works when the small remote is lost or out of charge.',
      steps: ['Open Control Centre and tap the Remote control. Add it from the control list if it is missing.', 'Choose your Apple TV, then use the on-screen buttons.'],
      tags: 'apple tv remote control centre lost remote',
      note: 'The iPhone and Apple TV must be on the same Wi-Fi network.'
    },
    {
      id: 'share-live-location', cat: 'everyday', title: 'Share your live location for an hour',
      why: 'A friend can follow your trip without a stream of messages.',
      steps: ['Open a conversation in Messages and tap the name at the top.', 'Tap Share My Location, then choose One Hour.'],
      tags: 'share location live messages one hour find my'
    },

    {
      id: 'camera-lock-screen', cat: 'everyday', title: 'Open the camera from the Lock Screen',
      why: 'The camera opens without unlocking, so a quick shot does not wait for Face ID.',
      steps: ['On the Lock Screen, touch and hold the camera button at the bottom right.', 'Or swipe left from the Lock Screen. Put the phone down to lock it again.'],
      tags: 'camera lock screen quick open swipe'
    },
    {
      id: 'code-scanner', cat: 'everyday', title: 'Scan a code from Control Centre',
      why: 'A scanner in Control Centre reads a QR code without opening the camera app.',
      steps: ['Open Control Centre, then tap Code Scanner. Add it from the controls list if it is missing.', 'Point the phone at the code, then tap the link.'],
      tags: 'qr code scanner control centre link'
    },
    {
      id: 'music-recognition', cat: 'everyday', title: 'Identify a song playing nearby',
      why: 'Music Recognition listens for a few seconds and names the track, even with headphones on.',
      steps: ['Open Control Centre and tap Music Recognition.', 'Hold the phone near the music until the result appears, then tap it to open Apple Music.'],
      tags: 'music recognition shazam song identify control centre'
    },
    {
      id: 'universal-clipboard', cat: 'everyday', title: 'Copy on one device, paste on another',
      why: 'The clipboard crosses from iPhone to Mac or iPad with no message or cable.',
      steps: ['Copy text or a photo on one device.', 'On the other device, touch and hold the text field, then tap Paste.'],
      tags: 'universal clipboard copy paste mac ipad handoff',
      note: 'Both devices need the same Apple Account, Bluetooth and Wi-Fi on, and Handoff on.'
    },
    {
      id: 'screenshot-markup', cat: 'everyday', title: 'Mark up a screenshot at once',
      why: 'The small preview after a screenshot opens the editor before the picture is saved.',
      steps: ['Take a screenshot.', 'Tap the preview, draw or add text, then tap Done and choose Save to Photos or Save to Files.'],
      tags: 'screenshot markup annotate draw save preview'
    },

    /* ── Apps & signing ───────────────────────────────────────── */
    {
      id: 'control-centre-edit', cat: 'everyday', title: 'Put the controls you use in Control Centre',
      why: 'The right four controls save a trip through Settings every day.',
      steps: ['Open Control Centre and tap the Add button at the top left.', 'Tap Add a Control and pick one. Drag a control to move it, or tap its Remove button to delete it.'],
      tags: 'control centre controls add remove shortcuts',
      note: 'This way of editing Control Centre needs iOS 18 or later.'
    },
    {
      id: 'hide-pages', cat: 'everyday', title: 'Hide Home Screen pages you do not use',
      why: 'Fewer pages make the phone calmer and easier to search.',
      steps: ['Touch and hold an empty part of the Home Screen until the icons move.', 'Tap the page dots, untick the pages to hide, then tap Done.'],
      tags: 'home screen pages hide dots app library'
    },
    {
      id: 'share-actions', cat: 'everyday', title: 'Put your favourite app first in the share sheet',
      why: 'The app you share to most sits at the top instead of two rows down.',
      steps: ['Open the share sheet and swipe left over the row of app buttons.', 'Tap More, then Edit. Tap Add to put an app in Favourites, drag it to the top, then tap Done.'],
      tags: 'share sheet actions favourites order apps'
    },
    {
      id: 'full-page-screenshot', cat: 'everyday', title: 'Save a whole web page as one image',
      why: 'A full page screenshot keeps the whole story or receipt in one long picture.',
      steps: ['Take a screenshot in Safari.', 'Tap the thumbnail and choose Full Page. Tap Done and save it. On iOS 26 and later, swipe up (or tap Selected) and choose where to save.'],
      tags: 'full page screenshot safari long image save'
    },
    {
      id: 'quick-note', cat: 'everyday', title: 'Open a Quick Note from any app',
      why: 'A note opens over the app, so a number or a link is saved in one tap.',
      steps: ['Open Control Centre and tap the Add button, then Add a Control.', 'Choose Quick Note, then tap the new button in any app.'],
      tags: 'quick note notes control centre write save link',
      note: 'Quick Note works on iPhone with iOS 16 or later.'
    },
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
    },
    {
      id: 'add-cert', cat: 'apps', title: 'Add a signing certificate',
      why: 'Aurora needs your .p12 and its matching profile to sign an IPA with your own certificate.',
      steps: ['Open Certificates, then tap Add.', 'Choose the .p12 and the .mobileprovision. Read the team, App ID and expiry that Aurora shows, then tap Add to vault.'],
      tags: 'add certificate p12 mobileprovision vault signing', route: 'certs',
      note: 'Aurora never asks for an Apple ID password. A .p12 is a file, not an account login.'
    },
    {
      id: 'backup-cert', cat: 'apps', title: 'Keep a backup of the certificate',
      why: 'A lost .p12 cannot be downloaded again from Apple. Keep a copy and its password somewhere safe.',
      steps: ['Copy the .p12 file and the .mobileprovision to a password-protected folder or drive.', 'Record the .p12 password in a password manager, not in a text file next to the certificate.'],
      tags: 'backup certificate p12 password profile safe',
      note: 'Anyone with the .p12 and its password can sign apps as you. Treat the pair like a password.'
    },
    {
      id: 'find-udid', cat: 'apps', title: 'Find the iPhone UDID',
      why: 'An ad hoc or development profile must list the UDID of each iPhone that installs the app.',
      steps: ['Connect the iPhone to a Mac or Windows PC and open Finder or Apple Devices.', 'Select the phone, then click the line that shows the model and capacity until the UDID appears. Copy it.'],
      tags: 'udid find iphone profile device register',
      note: 'The UDID is not shown on the iPhone itself. You need a computer or a provisioning tool.'
    },
    {
      id: 'remove-profile', cat: 'apps', title: 'Remove an old configuration profile',
      why: 'A leftover profile can block installs or keep a certificate you no longer trust.',
      steps: ['Open Settings → General → VPN & Device Management.', 'Tap the profile, tap Remove Profile, then confirm with your passcode.'],
      tags: 'remove profile vpn device management certificate install',
      note: 'Only remove a profile that you or your organisation added. A work profile may be required.'
    },
    {
      id: 'verify-download', cat: 'apps', title: 'Check a download before you run it',
      why: 'A hash check proves the EXE you downloaded matches the file Aurora published.',
      steps: ['Open a terminal in the download folder and run certutil -hashfile <file> SHA256.', 'Compare the result with the matching line in SHA256SUMS.txt. If the hashes differ, delete the file and download it again.'],
      tags: 'sha256 hash verify download exe checksum security',
      note: 'certutil is the Windows command. On a Mac, run shasum -a 256 on the file.'
    },
    {
      id: 'connect-signer', cat: 'apps', title: 'Connect a signer',
      why: 'The live site can sign only when it can reach a signer. The portable EXE includes its own signer.',
      steps: ['Open Settings → Signing server, paste the signer URL in Signer base URL, then tap Save changes.', 'Open Signing studio and check that the signer status is connected before you add a job.'],
      tags: 'signer url connect settings signing server', route: 'settings',
      note: 'Without a signer, /api/sign returns 503. Aurora never fakes a signature.'
    },
    {
      id: 'trust-developer', cat: 'apps', title: 'Trust a developer app',
      why: 'A build with a development certificate will not open until you trust its developer on the phone.',
      steps: ['Try to open the app, then tap Cancel.', 'Open Settings → General → VPN & Device Management, tap the developer, then tap Trust.'],
      tags: 'trust developer certificate app install vpn management'
    },
    {
      id: 'refresh-profile', cat: 'apps', title: 'Re-sign before 7 days runs out',
      why: 'An app signed with a free Apple Account stops opening after 7 days. Sign it again to keep it.',
      steps: ['Note the day you signed the app and set a reminder for day 6.', 'Open Signing studio, add the same IPA and certificate, then sign and install again.'],
      tags: '7 days expire resign free account profile refresh', route: 'sign',
      note: 'A paid developer certificate lasts about a year. The 7-day limit is for free Apple Accounts.'
    },
    {
      id: 'check-bundle-id', cat: 'apps', title: 'Check the bundle ID before signing',
      why: 'A provisioning profile only works with a matching App ID. Check both before a failed install.',
      steps: ['Add the IPA to Signing studio and read the bundle ID on the job.', 'Compare it with the App ID shown for the certificate in Certificates.'],
      tags: 'bundle id app id match profile signing check', route: 'sign'
    },
    {
      id: 'remove-sideloaded-app', cat: 'apps', title: 'Remove a sideloaded app',
      why: 'Deleting an app you no longer use frees storage and removes its data from the phone.',
      steps: ['Touch and hold the app icon on the Home Screen.', 'Tap Remove App → Delete App, then confirm.'],
      tags: 'remove app delete sideloaded uninstall storage'
    },
    {
      id: 'export-signed-ipa', cat: 'apps', title: 'Keep the signed IPA',
      why: 'The signed file saves you a second signing job when you install on another phone.',
      steps: ['Finish a job in Signing studio.', 'Press the download button on the job, then store the .ipa file with the certificate notes.'],
      tags: 'export signed ipa download keep file reinstall', route: 'sign'
    },
    {
      id: 'remove-cert', cat: 'apps', title: 'Remove an old certificate',
      why: 'A revoked or expired certificate in the vault only causes failed installs.',
      steps: ['Open Certificates and find the identity you no longer use.', 'Tap Remove and confirm. Re-sign any app that used it.'],
      tags: 'remove certificate vault expired revoked delete', route: 'certs',
      note: 'Removing a certificate from Aurora does not revoke it at Apple. Revoke it in the developer account as well.'
    },
    {
      id: 'profile-devices', cat: 'apps', title: 'Check the devices in a profile',
      why: 'An ad hoc build installs only on the iPhones listed in its provisioning profile.',
      steps: ['Open Certificates and read the device count on the profile card.', 'A count of 0 means an App Store or enterprise profile. To check each UDID, open the .mobileprovision file on a computer.'],
      tags: 'profile devices udid ad hoc install list check', route: 'certs'
    },
    {
      id: 'update-signed-app', cat: 'apps', title: 'Update a signed app and keep its data',
      why: 'An install over the old app keeps its messages and files when the bundle ID is the same.',
      steps: ['Sign the new version with the same bundle ID and certificate.', 'Install it over the old app. Do not delete the old app first.'],
      tags: 'update signed app keep data bundle id install over', route: 'sign',
      note: 'Deleting the old app removes its data. A different bundle ID installs as a second app.'
    },
    {
      id: 'free-app-limit', cat: 'apps', title: 'Stay under the free-account app limit',
      why: 'A free Apple Account can keep only a few sideloaded apps signed at one time.',
      steps: ['Count the sideloaded apps on the Home Screen.', 'Remove one you no longer use before you install another.'],
      tags: 'free account limit apps sideload install replace',
      note: 'A free account allows three active sideloaded apps and ten new App IDs each week. A paid developer account does not have this limit.'
    },
    {
      id: 'developer-mode', cat: 'apps', title: 'Turn on Developer Mode to install',
      why: 'A build installed over USB needs Developer Mode on iOS 16 and later.',
      steps: ['Open Settings → Privacy & Security → Developer Mode.', 'Turn it on, restart the phone, then confirm when it asks.'],
      tags: 'developer mode install usb xcode ios 16',
      note: 'The menu appears only after you start an install or connect Xcode.',
      route: 'sign'
    },
    {
      id: 'trust-enterprise', cat: 'apps', title: 'Trust an enterprise app before it opens',
      why: 'An app from an enterprise certificate will not open until you trust its developer.',
      steps: ['Try to open the app, then tap Cancel.', 'Open Settings → General → VPN & Device Management, tap the developer, then tap Trust.'],
      tags: 'trust enterprise developer certificate vpn device management',
      note: 'On iOS 18 and later the button reads Allow & Restart instead of Trust.',
      route: 'sign'
    },
    {
      id: 'minimum-ios', cat: 'apps', title: 'Check the iOS version an IPA needs',
      why: 'An older iPhone cannot install a build that asks for a newer iOS.',
      steps: ['Unzip the IPA and open Payload/App.app/Info.plist in a plist editor.', 'Read the MinimumOSVersion value.'],
      tags: 'minimum ios version ipa plist minimumosversion install',
      route: 'sign'
    },
    {
      id: 'revoke-certs', cat: 'apps', title: 'Revoke a certificate you lost',
      why: 'A lost .p12 can sign apps in other hands until you revoke it.',
      steps: ['Sign in at developer.apple.com/account and open Certificates, Identifiers & Profiles.', 'Select the certificate, then click Revoke.'],
      tags: 'revoke certificate lost p12 developer account security',
      note: 'Enterprise apps signed with that certificate stop opening. App Store apps are not affected while your membership is valid.',
      route: 'certs'
    },
    {
      id: 'device-limit', cat: 'apps', title: 'Know the device limit before you add a phone',
      why: 'A paid team can register only 100 devices of each type in a year.',
      steps: ['Sign in at developer.apple.com/account and open Devices.', 'Check how many iPhone slots are used before you add another.'],
      tags: 'device limit 100 register udid team developer',
      note: 'A device removed from the list frees its slot only at the next membership renewal.',
      route: 'certs'
    }
  ];

  window.AURORA_IPHONE = { categories: CATEGORIES, tools: TOOLS, count: TOOLS.length };
})();
