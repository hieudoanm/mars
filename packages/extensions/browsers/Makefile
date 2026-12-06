BUILD = .build
V2 = dist/v2
V3 = dist/v3
ARTIFACTS = download
NAME = mars-browser

.PHONY: build package zip xpi safari typecheck clean

# Bundle the content script with esbuild and assemble dist/v2 (MV2) + dist/v3 (MV3).
build: typecheck
	rimraf $(BUILD) $(V2) $(V3)
	mkdir -p $(BUILD)
	esbuild src/content.ts --bundle --format=iife --target=es2022 --outfile=$(BUILD)/content.js
	# --- MV3 ---
	mkdir -p $(V3)
	cp $(BUILD)/content.js $(V3)/content.js
	cp public/manifest/v3/manifest.json $(V3)/manifest.json
	# --- MV2 ---
	mkdir -p $(V2)
	cp $(BUILD)/content.js $(V2)/content.js
	cp public/manifest/v2/manifest.json $(V2)/manifest.json

package: build
	mkdir -p $(ARTIFACTS)
	rm -f $(ARTIFACTS)/extension-browser-mars-v2.zip $(ARTIFACTS)/extension-browser-mars-v3.zip $(ARTIFACTS)/extension-browser-mars-v3.crx
	cd $(V2) && zip -r $(CURDIR)/$(ARTIFACTS)/extension-browser-mars-v2.zip .
	cd $(V3) && zip -r $(CURDIR)/$(ARTIFACTS)/extension-browser-mars-v3.zip .
	python3 scripts/make-crx.py $(V3) $(CURDIR)/$(ARTIFACTS)/extension-browser-mars-v3.crx $(CURDIR)/$(BUILD)/crx-key.pem
	web-ext build --source-dir $(V2) --artifacts-dir $(ARTIFACTS) --filename extension-browser-mars-v2.xpi --overwrite-dest
	web-ext build --source-dir $(V3) --artifacts-dir $(ARTIFACTS) --filename extension-browser-mars-v3.xpi --overwrite-dest

# Package the MV3 build as a Safari web extension: syncs dist/v3 into the
# Xcode project's resources, builds <App>.app with the .appex in PlugIns and
# zips it to download/. Requires macOS + Xcode (xcodegen only needed to
# regenerate safari/*.xcodeproj). Set SAFARI_IDENTITY to a signing identity
# for a signed build; default is ad-hoc.
SAFARI_DIR = safari
SAFARI_APP = Mars Notebook Preview
SAFARI_IDENTITY ?= -

safari:
	@test -d $(V3) || $(MAKE) build
	rsync -a --delete --exclude .gitkeep $(V3)/ $(SAFARI_DIR)/Resources/
	xcodebuild -project $(SAFARI_DIR)/MarsPreview.xcodeproj \
		-scheme MarsPreview -configuration Release \
		-derivedDataPath $(SAFARI_DIR)/build/dd \
		CODE_SIGN_IDENTITY="$(SAFARI_IDENTITY)" build
	mkdir -p $(ARTIFACTS)
	rm -f $(ARTIFACTS)/extension-browser-mars-safari.zip
	cd "$(SAFARI_DIR)/build/dd/Build/Products/Release" && \
		zip -r -y $(CURDIR)/$(ARTIFACTS)/extension-browser-mars-safari.zip "$(SAFARI_APP).app"

# Type-check only.
typecheck:
	tsc -p tsconfig.json --noEmit

clean:
	rimraf $(BUILD) $(V2) $(V3) $(ARTIFACTS)
