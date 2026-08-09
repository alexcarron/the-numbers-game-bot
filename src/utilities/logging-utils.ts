export const LogColor = Object.freeze({
	RED: 31,
	GREEN: 32,
	YELLOW: 33,
	BLUE: 34,
	MAGENTA: 35,
	CYAN: 36,
	WHITE: 37,
});

export function stringifyNonString(value: unknown): string {
	if (value === null) return "null";
	if (typeof value === "object") return JSON.stringify(value, null, 2);
	if (typeof value === "function") return `[Function: ${(value as Function).name}]`;
	if (typeof value === "symbol") return `[Symbol: ${(value as symbol).toString()}]`;
	if (typeof value === "undefined") return "undefined";
	if (typeof value === "number") return (value as number).toString();
	if (typeof value === "boolean") return value ? "true" : "false";
	return (value as any).toString();
}

export function logWithColor(message: string | unknown, color: number): void {
	if (typeof message !== "string") message = stringifyNonString(message);
	if (typeof color !== "number") throw new TypeError("Color must be a number.");

	const resetColor = "\x1b[0m";
	const startColor = `\x1b[${color}m`;
	console.log(`${startColor}${message}${resetColor}`);
}

export function logWithColors(
	strings: TemplateStringsArray | (string | number)[],
	...expressions: Array<| [(string | number), (number | undefined)] | string>
): void {
	if (!Array.isArray(strings)) throw new TypeError("Strings must be an array.");

	const newStrings: string[] = [];
	for (const index in strings) {
		let string = strings[index];
		if (typeof string !== "string") string = stringifyNonString(string);
		newStrings[index] = string as string;
	}

	if (!Array.isArray(expressions)) throw new TypeError("Expressions must be an array.");

	const valueWithColors: [(string | number), number | undefined][] = expressions.map(expression => {
		if (!Array.isArray(expression)) return [expression, undefined];
		if (expression.length < 2) return [expression[0], undefined];
		return expression as [(string | number), number | undefined];
	});

	const stringColors: [string, number | undefined][] = valueWithColors.map(expression => {
		let value = expression[0];
		if (typeof value !== "string") value = stringifyNonString(value);
		return [value as string, expression[1]];
	});

	const formattedStrings: string[] = [];
	for (const index in newStrings) {
		const string = newStrings[index];
		const expression = stringColors[index];

		if (expression === undefined) formattedStrings.push(string);
		else if (expression[1] === undefined) formattedStrings.push(string, expression[0]);
		else formattedStrings.push(string, `\x1b[${expression[1]}m${expression[0]}\x1b[0m`);
	}

	console.log(formattedStrings.join(''));
}

export function logError(message: string, error: Error | undefined = undefined): void {
	const timestamp = new Date().toISOString();
	logWithColor(`[ERROR] ${timestamp}: ${message}`, LogColor.RED);
	if (error && error instanceof Error) {
		logWithColor(`Stack Trace:`, LogColor.RED);
		console.error(error.stack);
	}
	console.trace('Error location:');
}

export function logCategory(category: string, color: number, message: string | unknown): void {
	if (typeof category !== "string") throw new TypeError("Category must be a string.");
	if (typeof message !== "string") message = stringifyNonString(message);
	if ((message as string).trim() === "") return;

	const categoryPrefix = `[${category.toUpperCase()}]`;
	logWithColors`${[categoryPrefix, color]} ${message as string}`;
}

export function logWarning(message: string): void {
	logCategory("WARNING", LogColor.YELLOW, message);
}

export function logInfo(message: string): void {
	logCategory("INFO", LogColor.BLUE, message);
}

export function logSuccess(message: string): void {
	logCategory("SUCCESS", LogColor.GREEN, message);
}

export function logDebug(message: string, includeTrace: boolean = false): void {
	logCategory("DEBUG", LogColor.MAGENTA, message);
	if (includeTrace) console.trace('Debug location:');
}

const setupLines: string[] = [];

const renderSetupLines = (): void => {
	if (setupLines.length === 0) return;
	process.stdout.write(`\x1b[${setupLines.length}A`);
	for (const line of setupLines) {
		process.stdout.write(`\r\x1b[2K${line}\n`);
	}
};

export function buildSetupLogLine(label: string, status: string, statusColor: number, suffix: string = "", suffixColor: number | undefined = undefined): string {
	const reset = "\x1b[0m";
	const cyan = `\x1b[${LogColor.CYAN}m`;
	const statusColorCode = `\x1b[${statusColor}m`;
	const suffixPart = (suffix && suffixColor)
		? ` \x1b[${suffixColor}m${suffix}${reset}`
		: suffix ? ` ${suffix}` : "";

	return `${cyan}[SETUP]${reset} ${label} — ${statusColorCode}${status}${reset}${suffixPart}`;
}

export async function logSetup(label: string, setup: (() => unknown) | (() => Promise<unknown>) | Promise<unknown>): Promise<unknown> {
	if (typeof label !== "string") throw new TypeError("Label must be a string.");
	if (typeof setup !== "function" && !(setup instanceof Promise))
		throw new TypeError("Setup must be a function or a promise.");

	const startTime = Date.now();
	const getElapsed = () => `(${((Date.now() - startTime) / 1000).toFixed(2)}s)`;

	const slotIndex = setupLines.length;
	const isFirstSetup = slotIndex === 0;

	setupLines.push(buildSetupLogLine(label, "Started", LogColor.CYAN));

	if (isFirstSetup) {
		process.stdout.write("\n");
	} else {
		process.stdout.write(`\x1b[${setupLines.length - 1}A`);
		process.stdout.write(`\r\x1b[2K`);
		process.stdout.write(`\x1b[${setupLines.length - 1}B`);
		process.stdout.write("\n");
	}

	const updateLine = (status: string, statusColor: number, suffix: string = "", suffixColor: number | undefined = undefined): void => {
		setupLines[slotIndex] = buildSetupLogLine(label, status, statusColor, suffix, suffixColor);
		renderSetupLines();
	};

	const promise = typeof setup === "function" ? setup() : setup;

	if (!(promise instanceof Promise)) {
		updateLine("Finished", LogColor.GREEN, getElapsed(), LogColor.GREEN);
		return promise;
	}

	updateLine("In Progress...", LogColor.YELLOW);

	try {
		const result = await promise;
		updateLine("Finished", LogColor.GREEN, getElapsed(), LogColor.GREEN);
		return result;
	} catch (error) {
		updateLine("Failed", LogColor.RED, getElapsed(), LogColor.RED);
		throw error;
	}
}

export function resetSetupRows(): void {
	setupLines.length = 0;
}
