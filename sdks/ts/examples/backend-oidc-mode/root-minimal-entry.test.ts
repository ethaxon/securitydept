import {
	createFoundationEnvironment,
	parseCompatFragment,
} from "@securitydept/client";
import { createTransportForTest } from "@securitydept/client/test";
import {
	BackendOidcModeClient,
	BackendOidcModeCompatFragmentKind,
} from "@securitydept/token-set-context-client/backend-oidc-mode";
import { describe, expect, it } from "vitest";

describe("backend-oidc-mode host-neutral minimal entry", () => {
	it("constructs and starts a standalone client from an explicit environment", async () => {
		const environment = createFoundationEnvironment({});
		using client = BackendOidcModeClient.fromEnvironmentConfig({
			config: { baseUrl: "https://auth.example.com" },
			environment,
			callbackInputResolver: null,
		});

		expect(client.authSnapshot.get()).toEqual({ status: "idle" });
		await expect(client.start()).resolves.toBeNull();
		expect(client.authResource.value.get()).toBeNull();
		expect(
			client.authorizeUrl({
				postAuthRedirectUri: "https://app.example.com/dashboard",
			}),
		).toContain(
			"post_auth_redirect_uri=https%3A%2F%2Fapp.example.com%2Fdashboard",
		);
	});

	it("lets the host select a client before handing off a callback", async () => {
		const transport = createTransportForTest().onRequest(
			"POST",
			"https://work.example.com/auth/oidc/metadata/redeem",
			{ status: 200, headers: {}, body: { metadata: {} } },
		);
		const environment = createFoundationEnvironment({ transport });
		using personal = BackendOidcModeClient.fromEnvironmentConfig({
			config: { baseUrl: "https://personal.example.com" },
			environment,
			callbackRoutingKey: "personal",
			callbackInputResolver: null,
		});
		using work = BackendOidcModeClient.fromEnvironmentConfig({
			config: { baseUrl: "https://work.example.com" },
			environment,
			callbackRoutingKey: "work",
			callbackInputResolver: null,
		});
		const clients = new Map([
			["personal", personal],
			["work", work],
		]);
		const callback = new URL(
			"https://app.example.com/return#app-route#securitydept=v1&kind=token_set_backend_oidc_callback&callback_routing_key=work&access_token=at&id_token=idt&metadata_redemption_id=meta",
		);
		const fragment = parseCompatFragment(callback);
		if (
			fragment?.parameters.kind !== BackendOidcModeCompatFragmentKind.Callback
		) {
			throw new Error("Expected a backend OIDC callback");
		}
		const { kind: _kind, callback_routing_key, ...input } = fragment.parameters;
		const client = callback_routing_key && clients.get(callback_routing_key);
		if (!client) {
			throw new Error("Unknown callback source");
		}
		expect(transport.history).toHaveLength(0);
		await client.handleCallback(input);
		expect(work.authResource.value.get()?.tokens.accessToken).toBe("at");
		expect(personal.authSnapshot.get()).toEqual({ status: "idle" });
	});
});
