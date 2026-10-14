import { resolve } from "node:path";
import {
	map,
	negatableFlag,
	option,
	optional,
	string,
	withDefault,
} from "@optique/core";

export function stringOption(name: `--${string}`) {
	return optional(option(name, string()));
}

export function pathOption(name: `--${string}`) {
	return optional(
		map(option(name, string({ metavar: "PATH" })), (value) => resolve(value)),
	);
}

export function enabledFlag(name: `--${string}`) {
	return withDefault(
		negatableFlag({ positive: name, negative: `--no-${name.slice(2)}` }),
		false,
	);
}
