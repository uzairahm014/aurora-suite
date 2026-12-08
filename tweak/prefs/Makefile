BUNDLE_NAME = AuroraPrefs
AuroraPrefs_FILES = AuroraPrefsRootListController.m
AuroraPrefs_FRAMEWORKS = UIKit
AuroraPrefs_PRIVATE_FRAMEWORKS = Preferences
AuroraPrefs_INSTALL_PATH = /Library/PreferenceBundles
AuroraPrefs_CFLAGS = -fobjc-arc

include $(THEOS)/makefiles/common.mk
include $(THEOS_MAKE_PATH)/bundle.mk

internal-stage::
	$(ECHO_NOTHING)mkdir -p $(THEOS_STAGING_DIR)/Library/PreferenceLoader/Preferences$(ECHO_END)
	$(ECHO_NOTHING)cp entry.plist $(THEOS_STAGING_DIR)/Library/PreferenceLoader/Preferences/AuroraPrefs.plist$(ECHO_END)
