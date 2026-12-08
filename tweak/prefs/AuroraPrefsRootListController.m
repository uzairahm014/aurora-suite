#import <Preferences/PSListController.h>
#import <spawn.h>

@interface AuroraPrefsRootListController : PSListController
@end

@implementation AuroraPrefsRootListController

- (NSArray *)specifiers {
    if (!_specifiers) {
        _specifiers = [self loadSpecifiersFromPlistName:@"Root" target:self];
    }
    return _specifiers;
}

- (void)viewDidLoad {
    [super viewDidLoad];
    self.navigationItem.title = @"AuroraTint";
}

- (void)respring {
    pid_t pid;
    const char *args[] = {"killall", "SpringBoard", NULL};
    posix_spawn(&pid, "/usr/bin/killall", NULL, NULL, (char *const *)args, NULL);
}

@end
