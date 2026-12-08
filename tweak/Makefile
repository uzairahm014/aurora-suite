# Aurora — rootless jailbreak tweak template.
# Build with Theos:  make clean && make package
# Install: copy the .deb to the device with `dpkg -i`, then respring.
#
# This is a TEMPLATE. It has not been built or installed on iOS 27, because no
# jailbreak exists for iOS 27. It targets rootless jailbreaks on iOS 15-16 only.

TARGET := iphone:clang:latest:15.0
ARCHS = arm64 arm64e
INSTALL_TARGET_PROCESSES = SpringBoard

THEOS_PACKAGE_SCHEME = rootless

include $(THEOS)/makefiles/common.mk

TWEAK_NAME = AuroraTint
AuroraTint_FILES = Tweak.xm
AuroraTint_CFLAGS = -fobjc-arc
AuroraTint_FRAMEWORKS = UIKit
AuroraTint_PRIVATE_FRAMEWORKS = SpringBoardUI

include $(THEOS_MAKE_PATH)/tweak.mk

SUBPROJECTS += prefs
include $(THEOS_MAKE_PATH)/aggregate.mk
