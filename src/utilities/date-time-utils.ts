import { attempt } from "./error-utils";

export const OLDEST_DATE = new Date(0);
export const DAYS_IN_WEEK = 7;

export const toUnixTimestamp = (date: Date): number => Math.floor(date.getTime() / 1000);

export const createNowUnixTimestamp = (): number => toUnixTimestamp(new Date());

export const toCronExpression = (date: Date): string => {
	const s = date.getSeconds();
	const m = date.getMinutes();
	const h = date.getHours();
	const dom = date.getDate();
	const mo = date.getMonth();
	const dow = date.getDay();
	return `${s} ${m} ${h} ${dom} ${mo} ${dow}`;
};

export const addWeeks = (date: Date, weeks: number): Date =>
	new Date(date.getTime() + weeks * 7 * 24 * 60 * 60 * 1000);

export const addDays = (date: Date, days: number): Date =>
	new Date(date.getTime() + days * 24 * 60 * 60 * 1000);

export const addHours = (date: Date, hours: number): Date =>
	new Date(date.getTime() + hours * 60 * 60 * 1000);

export const addMinutes = (date: Date, minutes: number): Date =>
	new Date(date.getTime() + minutes * 60 * 1000);

export const addSeconds = (date: Date, seconds: number): Date =>
	new Date(date.getTime() + seconds * 1000);

export function getMondayOfThisWeek(date: Date): Date {
	const dayOfWeek = date.getDay();
	const daysToMonday = (dayOfWeek + 6) % 7;
	const monday = new Date(date);
	monday.setDate(date.getDate() - daysToMonday);
	monday.setHours(0, 0, 0, 0);
	return monday;
}

export function getSundayOfThisWeek(date: Date): Date {
	const monday = getMondayOfThisWeek(date);
	return addDays(monday, 6);
}

export function isSameDay(date1: Date, date2: Date): boolean {
	return (
		date1.getFullYear() === date2.getFullYear() &&
		date1.getMonth() === date2.getMonth() &&
		date1.getDate() === date2.getDate()
	);
}

export function isDateBefore(date: Date, compareDate: Date): boolean {
	return date.getTime() < compareDate.getTime();
}

export function isDateAfter(date: Date, compareDate: Date): boolean {
	return date.getTime() > compareDate.getTime();
}

export function getDifferenceInDays(date1: Date, date2: Date): number {
	const MS_PER_DAY = 24 * 60 * 60 * 1000;
	return Math.round(Math.abs(date1.getTime() - date2.getTime()) / MS_PER_DAY);
}

export function waitSeconds(seconds: number): Promise<void> {
	return new Promise(resolve => setTimeout(resolve, seconds * 1000));
}

export function waitMilliseconds(ms: number): Promise<void> {
	return new Promise(resolve => setTimeout(resolve, ms));
}

export function toDiscordTimestamp(date: Date, format: 'D' | 'd' | 'F' | 'f' | 'R' | 'T' | 't' = 'f'): string {
	return `<t:${toUnixTimestamp(date)}:${format}>`;
}
