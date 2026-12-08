// AuroraTint — a small, honest example tweak.
//
// What it does: adds a tinted glow to the Home Screen dock using a colour and
// toggle from the Aurora preference bundle. It does not patch system files, it
// does not bypass signing, and it makes no claim about iOS versions it was not
// built for.
//
// Build:  make package
// Install: dpkg -i com.aurora.tint_*.deb && killall SpringBoard

#import <UIKit/UIKit.h>
#import <SpringBoard/SpringBoard.h>

#define AURORA_PREFS @"com.aurora.tint.prefs"

static BOOL AuroraEnabled(void) {
    NSDictionary *prefs = [NSDictionary dictionaryWithContentsOfFile:
        @"/var/mobile/Library/Preferences/com.aurora.tint.prefs.plist"];
    id enabled = prefs[@"enabled"];
    return enabled ? [enabled boolValue] : YES;
}

static UIColor *AuroraColor(void) {
    NSDictionary *prefs = [NSDictionary dictionaryWithContentsOfFile:
        @"/var/mobile/Library/Preferences/com.aurora.tint.prefs.plist"];
    NSString *hex = prefs[@"tintHex"] ?: @"#6EE7FF";
    unsigned int value = 0;
    NSScanner *scanner = [NSScanner scannerWithString:[hex stringByReplacingOccurrencesOfString:@"#" withString:@""]];
    [scanner scanHexInt:&value];
    return [UIColor colorWithRed:((value >> 16) & 0xFF) / 255.0
                           green:((value >> 8) & 0xFF) / 255.0
                            blue:(value & 0xFF) / 255.0
                           alpha:1.0];
}

%hook SBDockView

- (void)layoutSubviews {
    %orig;
    if (!AuroraEnabled()) return;

    static UIImageView *glow;
    if (!glow) {
        glow = [[UIImageView alloc] initWithFrame:self.bounds];
        glow.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
        glow.userInteractionEnabled = NO;
        [self insertSubview:glow atIndex:0];
    }
    glow.frame = self.bounds;
    glow.backgroundColor = [AuroraColor() colorWithAlphaComponent:0.18];
    glow.layer.cornerRadius = 24;
    glow.layer.masksToBounds = YES;
}

%end

%ctor {
    if (AuroraEnabled()) {
        NSLog(@"[AuroraTint] loaded — tint applied to the dock");
    }
}
