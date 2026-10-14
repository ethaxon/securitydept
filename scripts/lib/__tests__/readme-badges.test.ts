import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
	buildRootReadmeCratesBadgeShieldUrl,
	buildRootReadmeNpmBadgeShieldUrl,
	replaceRootReadmeBadgeShieldUrls,
} from "../readme-badges.ts";

const readmeSnippet = (npmBadgeUrl: string, cratesBadgeUrl: string) =>
	`<p class="badges" align="center">
  <a href="https://www.npmjs.com/package/@securitydept/client"><img src="${npmBadgeUrl}" alt="npm"></a>
  <a href="https://crates.io/crates/securitydept-core"><img src="${cratesBadgeUrl}" alt="crates.io"></a>
</p>`;

describe("readme-badges", () => {
	it("builds stable npm badge URLs without a dist-tag path segment", () => {
		assert.equal(
			buildRootReadmeNpmBadgeShieldUrl("latest"),
			"https://img.shields.io/npm/v/%40securitydept%2Fclient?logo=npm&label=npm",
		);
	});

	it("builds prerelease npm badge URLs with release dist-tags", () => {
		assert.equal(
			buildRootReadmeNpmBadgeShieldUrl("rc"),
			"https://img.shields.io/npm/v/%40securitydept%2Fclient/rc?logo=npm&label=npm",
		);
		assert.equal(
			buildRootReadmeNpmBadgeShieldUrl("nightly"),
			"https://img.shields.io/npm/v/%40securitydept%2Fclient/nightly?logo=npm&label=npm",
		);
	});

	it("builds stable crates badge URLs from the registry", () => {
		assert.equal(
			buildRootReadmeCratesBadgeShieldUrl("0.3.0", "latest"),
			"https://img.shields.io/crates/v/securitydept-core?logo=rust&label=crates.io",
		);
	});

	it("builds prerelease crates badge URLs pinned to the release version", () => {
		assert.equal(
			buildRootReadmeCratesBadgeShieldUrl("0.3.0-beta.6", "rc"),
			"https://img.shields.io/badge/crates.io-0.3.0--beta.6-orange?logo=rust&label=crates.io",
		);
		assert.equal(
			buildRootReadmeCratesBadgeShieldUrl("0.3.0-alpha.2", "nightly"),
			"https://img.shields.io/badge/crates.io-0.3.0--alpha.2-orange?logo=rust&label=crates.io",
		);
	});

	it("replaces npm and crates badge URLs in root README snippets", () => {
		const stableSnippet = readmeSnippet(
			buildRootReadmeNpmBadgeShieldUrl("latest"),
			buildRootReadmeCratesBadgeShieldUrl("0.3.0", "latest"),
		);
		const betaSnippet = readmeSnippet(
			buildRootReadmeNpmBadgeShieldUrl("rc"),
			buildRootReadmeCratesBadgeShieldUrl("0.3.0-beta.6", "rc"),
		);

		assert.equal(
			replaceRootReadmeBadgeShieldUrls(stableSnippet, "0.3.0-beta.6", "rc"),
			betaSnippet,
		);
		assert.equal(
			replaceRootReadmeBadgeShieldUrls(betaSnippet, "0.3.0", "latest"),
			stableSnippet,
		);
	});
});
