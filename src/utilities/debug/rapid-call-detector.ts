import { logWarning } from "../logging-utils";

export function withRapidCallDetector<
	Parameters extends unknown[],
	ReturnType,
>(
	originalFunction: (...args: Parameters) => ReturnType,
	options: {
		rapidCallsThreshold?: number,
		onRapidCall?: (parameters: {
			timeSinceLastCall: number,
			numConsecutiveCalls: number,
			currentArgs: Parameters,
			lastArgs: Parameters
		}) => any,
		isSameCall?: (lastArgs: Parameters, currentArgs: Parameters) => boolean,
	}
): (...args: Parameters) => ReturnType {
	const {
		rapidCallsThreshold = 500,
		onRapidCall = ({timeSinceLastCall, numConsecutiveCalls, currentArgs, lastArgs}) =>
			logWarning(`Rapid call detected. The last call was ${timeSinceLastCall}ms ago, and ${numConsecutiveCalls} calls have been made in rapid succession. Last args: ${JSON.stringify(lastArgs)}, current args: ${JSON.stringify(currentArgs)}`),
		isSameCall = () => true,
	} = options;

	let lastCallTime: number | null = null;
	let lastCallArgs: Parameters | null = null;
	let numConsecutiveCalls = 0;

	return (...currentArgs: Parameters) => {
		const now = Date.now();
		const timeSinceLastCall = lastCallTime !== null ? now - lastCallTime : Infinity;

		if (
			lastCallTime !== null &&
			timeSinceLastCall < rapidCallsThreshold &&
			lastCallArgs !== null &&
			isSameCall(lastCallArgs, currentArgs)
		) {
			numConsecutiveCalls++;
			onRapidCall({ timeSinceLastCall, numConsecutiveCalls, currentArgs, lastArgs: lastCallArgs });
		} else {
			numConsecutiveCalls = 1;
		}

		lastCallTime = now;
		lastCallArgs = currentArgs;

		return originalFunction(...currentArgs);
	};
}
