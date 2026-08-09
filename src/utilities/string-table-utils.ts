export interface TableOptions {
	align?: Array<"left" | "center" | "right">;
	footer?: string[];
	compact?: boolean;
	maxTableWidth?: number;
}

function padCell(value: string, width: number, align: "left" | "center" | "right"): string {
	const len = value.length;
	const gap = width - len;
	if (gap <= 0) return value;
	if (align === "right") return " ".repeat(gap) + value;
	if (align === "center") {
		const left = Math.floor(gap / 2);
		return " ".repeat(left) + value + " ".repeat(gap - left);
	}
	return value + " ".repeat(gap);
}

export function wrapText(text: string, width: number): string[] {
	if (width <= 0) return [text];
	if (text.length <= width) return [text];

	const lines: string[] = [];
	let remaining = text;

	while (remaining.length > width) {
		let breakAt = remaining.lastIndexOf(" ", width);
		if (breakAt <= 0) {
			breakAt = width;
			lines.push(remaining.slice(0, breakAt));
			remaining = remaining.slice(breakAt);
		} else {
			lines.push(remaining.slice(0, breakAt));
			remaining = remaining.slice(breakAt + 1);
		}
	}

	if (remaining.length > 0) lines.push(remaining);
	return lines;
}

export function computeColumnWidths(naturalWidths: number[], compact: boolean, maxTableWidth: number): number[] {
	const padding = compact ? 0 : 2;
	const overhead = naturalWidths.length + 1 + naturalWidths.length * padding;
	const available = maxTableWidth - overhead;
	const totalNatural = naturalWidths.reduce((a, b) => a + b, 0);

	if (totalNatural <= available) return [...naturalWidths];

	const finalWidths = new Array<number>(naturalWidths.length);
	const sortedIndices = naturalWidths.map((w, i) => ({ w, i })).sort((a, b) => a.w - b.w);
	let budget = available;

	for (let k = 0; k < sortedIndices.length; k++) {
		const remaining = sortedIndices.length - k;
		const fair = Math.floor(budget / remaining);
		const { w, i } = sortedIndices[k];
		const allotted = Math.max(Math.min(w, fair), 1);
		finalWidths[i] = allotted;
		budget -= allotted;
	}

	return finalWidths;
}

function buildSeparator(colWidths: number[], compact: boolean, type: "top" | "mid" | "bottom" | "header"): string {
	const fills = colWidths.map((w) => "─".repeat(w + (compact ? 0 : 2)));
	const chars = {
		top:    { l: "╭", m: "┬", r: "╮" },
		header: { l: "├", m: "┼", r: "┤" },
		mid:    { l: "├", m: "┼", r: "┤" },
		bottom: { l: "╰", m: "┴", r: "╯" },
	}[type];
	return chars.l + fills.join(chars.m) + chars.r;
}

export function buildRow(
	cells: string[],
	colWidths: number[],
	aligns: Array<"left" | "center" | "right">,
	compact: boolean
): string {
	const pad = compact ? "" : " ";
	const wrappedCells = cells.map((cell, i) => wrapText(cell, colWidths[i]));
	const lineCount = Math.max(...wrappedCells.map((w) => w.length), 1);
	const physicalLines: string[] = [];

	for (let line = 0; line < lineCount; line++) {
		const cols = wrappedCells.map((wrapped, i) => {
			const content = wrapped[line] ?? "";
			return pad + padCell(content, colWidths[i], aligns[i] ?? "left") + pad;
		});
		physicalLines.push("│" + cols.join("│") + "│");
	}

	return physicalLines.join("\n");
}

export function createTableString(
	headers: string[],
	rows: (string | number)[][],
	options: TableOptions = {}
): string {
	const { align = [], footer, compact = false, maxTableWidth = 150 } = options;

	const strHeaders = headers.map(String);
	const strRows = rows.map((r) => r.map(String));
	const strFooter = footer?.map(String);

	const colCount = strHeaders.length;
	const naturalWidths: number[] = strHeaders.map((h, i) => {
		const values = [h, ...strRows.map((r) => r[i] ?? "")];
		if (strFooter) values.push(strFooter[i] ?? "");
		return Math.max(...values.map((v) => v.length));
	});

	const colWidths = computeColumnWidths(naturalWidths, compact, maxTableWidth);
	const aligns: Array<"left" | "center" | "right"> = Array.from(
		{ length: colCount },
		(_, i) => align[i] ?? "left"
	);

	const lines: string[] = [];
	lines.push(buildSeparator(colWidths, compact, "top"));
	lines.push(buildRow(strHeaders, colWidths, aligns, compact));
	lines.push(buildSeparator(colWidths, compact, "header"));

	strRows.forEach((row, idx) => {
		const paddedRow = Array.from({ length: colCount }, (_, i) => row[i] ?? "");
		lines.push(buildRow(paddedRow, colWidths, aligns, compact));
		if (idx < strRows.length - 1 && maxTableWidth !== Infinity) {
			lines.push(buildSeparator(colWidths, compact, "mid"));
		}
	});

	if (strFooter) {
		lines.push(buildSeparator(colWidths, compact, "mid"));
		lines.push(buildRow(strFooter, colWidths, aligns, compact));
	}

	lines.push(buildSeparator(colWidths, compact, "bottom"));
	return lines.join("\n");
}

export function createInfoTableString(
	data: Record<string, string | number>,
	options: Omit<TableOptions, "align"> = {}
): string {
	const rows = Object.entries(data).map(([k, v]) => [k, String(v)]);
	return createTableString(["Key", "Value"], rows, { ...options, align: ["left", "right"] });
}

export function createLeaderboardString(
	headers: string[],
	rows: (string | number)[][],
	options: TableOptions = {}
): string {
	const medals: Record<number, string> = { 0: "🥇", 1: "🥈", 2: "🥉" };
	const rankedRows = rows.map((row, i) => [medals[i] ?? `#${i + 1}`, ...row]);
	return createTableString(["Rank", ...headers], rankedRows, {
		align: ["center", ...Array(headers.length).fill("left")],
		...options,
	});
}
