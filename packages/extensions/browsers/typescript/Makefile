BUILD = .build
V2 = dist/v2
V3 = dist/v3
ARTIFACTS = ../download
NAME = extension-browser-mars

.PHONY: build package zip xpi crx safari lint lint-check typecheck test test-coverage format format-check web-ext-lint clean

# Bundle the content script with esbuild and assemble dist/v2 (MV2) + dist/v3 (MV3).
build: typecheck
	pnpm exec rimraf $(BUILD) $(V2) $(V3)
	mkdir -p $(BUILD)
	pnpm exec esbuild src/content.ts --bundle --format=iife --target=es2022 --outfile=$(BUILD)/content.js
	# --- MV3 ---
	mkdir -p $(V3)
	cp $(BUILD)/content.js $(V3)/content.js
	cp public/manifest/v3/manifest.json $(V3)/manifest.json
	# --- MV2 ---
	mkdir -p $(V2)
	cp $(BUILD)/content.js $(V2)/content.js
	cp public/manifest/v2/manifest.json $(V2)/manifest.json

# Package both variants as .zip, .xpi and .crx into ../download/.
package: build zip xpi crx

zip:
	mkdir -p $(ARTIFACTS)
	rm -f $(ARTIFACTS)/$(NAME)-v2.zip $(ARTIFACTS)/$(NAME)-v3.zip
	cd $(V2) && zip -r $(CURDIR)/$(ARTIFACTS)/$(NAME)-v2.zip .
	cd $(V3) && zip -r $(CURDIR)/$(ARTIFACTS)/$(NAME)-v3.zip .

xpi:
	mkdir -p $(ARTIFACTS)
	pnpm exec web-ext build --source-dir $(V2) --artifacts-dir $(ARTIFACTS) --filename $(NAME)-v2.xpi --overwrite-dest
	pnpm exec web-ext build --source-dir $(V3) --artifacts-dir $(ARTIFACTS) --filename $(NAME)-v3.xpi --overwrite-dest

crx:
	mkdir -p $(ARTIFACTS)
	rm -f $(ARTIFACTS)/$(NAME)-v3.crx
	python3 scripts/make-crx.py $(V3) $(CURDIR)/$(ARTIFACTS)/$(NAME)-v3.crx $(CURDIR)/$(BUILD)/crx-key.pem

web-ext-lint:
	pnpm exec web-ext lint --source-dir $(V2)
	pnpm exec web-ext lint --source-dir $(V3)

lint:
	pnpm exec eslint . --fix

lint-check:
	pnpm exec eslint .

typecheck:
	pnpm exec tsc -p tsconfig.json --noEmit

test:
	pnpm exec vitest run

test-coverage:
	pnpm exec vitest run --coverage

format:
	pnpm exec prettier --cache --write .

format-check:
	pnpm exec prettier --cache --check .

clean:
	pnpm exec rimraf $(BUILD) dist coverage
