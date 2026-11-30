BUILD = .build
V2 = dist/v2
V3 = dist/v3
ARTIFACTS = download
NAME = mars-browser

.PHONY: build package zip xpi typecheck clean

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

# Type-check only.
typecheck:
	tsc -p tsconfig.json --noEmit

clean:
	rimraf $(BUILD) $(V2) $(V3) $(ARTIFACTS)
