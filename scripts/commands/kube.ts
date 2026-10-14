import { message, object, option, string, withDefault } from "@optique/core";
import { defineCommand } from "@optique/discover";
import {
	buildKubeTestHelperImage,
	buildKubeTestRuntimeImages,
	cleanKubeTestArtifacts,
	cleanKubeTestImages,
	ensureKubeTestHelperImage,
} from "../lib/kube-test-resources.ts";
import { runKubeRustE2e } from "../lib/kube-test-runner.ts";
import { enabledFlag } from "./options.ts";

export const kubeCommands = [
	defineCommand({
		path: ["kube", "build-runtime-images"],
		metadata: { brief: message`Build the Kubernetes test runtime images.` },
		parser: object({}),
		handler: buildKubeTestRuntimeImages,
	}),
	defineCommand({
		path: ["kube", "build-helper"],
		metadata: { brief: message`Build the Kubernetes test helper image.` },
		parser: object({}),
		handler: buildKubeTestHelperImage,
	}),
	defineCommand({
		path: ["kube", "ensure-helper"],
		metadata: { brief: message`Build any missing Kubernetes test images.` },
		parser: object({}),
		handler: ensureKubeTestHelperImage,
	}),
	defineCommand({
		path: ["kube", "run-e2e-rs"],
		metadata: { brief: message`Run the Rust Kubernetes end-to-end tests.` },
		parser: object({
			keepClustersRunning: enabledFlag("--keep-clusters-running"),
			reuseClusters: withDefault(option("--reuse-clusters", string()), "true"),
		}),
		handler: ({ keepClustersRunning, reuseClusters }) =>
			runKubeRustE2e({
				keepClustersRunning,
				reuseClusters: reuseClusters !== "false" && reuseClusters !== "0",
			}),
	}),
	defineCommand({
		path: ["kube", "clean-artifacts"],
		metadata: {
			brief: message`Remove local SecurityDept Kubernetes test resources.`,
		},
		parser: object({}),
		handler: cleanKubeTestArtifacts,
	}),
	defineCommand({
		path: ["kube", "clean-images"],
		metadata: {
			brief: message`Remove local SecurityDept Kubernetes test images.`,
		},
		parser: object({}),
		handler: cleanKubeTestImages,
	}),
];
