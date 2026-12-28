TYPESCRIPT_DIR = ../typescript
V3 = $(TYPESCRIPT_DIR)/dist/v3
ARTIFACTS = ../download
NAME = extension-browser-mars
SAFARI_APP = Mars Notebook Preview
SAFARI_IDENTITY ?= -

.PHONY: safari clean

# Package the MV3 TypeScript build as a Safari web extension. The TypeScript
# build is always refreshed first so Safari never packages stale dist output.
safari:
	$(MAKE) -C $(TYPESCRIPT_DIR) build
	rsync -a --delete --exclude .gitkeep $(V3)/ Resources/
	xcodebuild -project MarsPreview.xcodeproj \
		-scheme MarsPreview -configuration Release \
		-derivedDataPath build/dd \
		CODE_SIGN_IDENTITY="$(SAFARI_IDENTITY)" build
	mkdir -p $(ARTIFACTS)
	rm -f $(ARTIFACTS)/$(NAME)-safari.zip
	cd "build/dd/Build/Products/Release" && \
		zip -r -y $(CURDIR)/$(ARTIFACTS)/$(NAME)-safari.zip "$(SAFARI_APP).app"

clean:
	rm -rf build
