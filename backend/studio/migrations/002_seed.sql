-- 002_seed — bundled demo themes (labelled demo in the API).
INSERT INTO themes (id, name, author_id, author_name, category, description, palette, wallpaper, font, icon, tags, price_cents, published, downloads, created_at)
VALUES
  ('aurora-neon', 'Aurora Neon', NULL, 'Aurora Studio', 'Futuristic', 'Liquid cyan-to-magenta light with glass icons.', '["#6ee7ff","#7c5cff","#ff4ecd"]', 'aurora', 'SF Pro Rounded', 'glass', '{"neon","fluid"}', 0, TRUE, 18420, 1735689600000),
  ('cyber-grid', 'Cyber Grid', NULL, 'Aurora Studio', 'Gaming', 'Perspective grid and scanlines.', '["#00ffc6","#00a3ff","#ff00a8"]', 'neonGrid', 'Menlo', 'neon', '{"cyberpunk","grid"}', 0, TRUE, 15210, 1735689600000),
  ('true-oled', 'True OLED', NULL, 'Aurora Studio', 'Minimal', 'Pure-black canvas for OLED panels.', '["#0b0b0f","#1b1b26","#6ee7ff"]', 'starfield', 'SF Pro Display', 'mono', '{"oled","black"}', 0, TRUE, 22890, 1735689600000)
ON CONFLICT (id) DO NOTHING;

INSERT INTO compatibility (tweak_id, ios_major, requirement, verdict, reason) VALUES
  ('cc-glass', 27, 'rootless', 'blocked', 'No rootless jailbreak exists for iOS 27.'),
  ('status-battery', 27, 'rootless', 'blocked', 'No rootless jailbreak exists for iOS 27.'),
  ('springs', 27, 'rootless', 'blocked', 'No rootless jailbreak exists for iOS 27.'),
  ('theme-engine', 27, 'stock', 'works', 'Works with a normal install and Shortcuts.'),
  ('back-tap-pro', 27, 'shortcuts', 'works', 'Uses Settings → Accessibility → Touch → Back Tap.')
ON CONFLICT (tweak_id, ios_major) DO NOTHING;
