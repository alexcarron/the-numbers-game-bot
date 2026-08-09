import { TypedNamedValue } from "./types/generic-types";

export class CustomError extends Error {
	name: string;
	message: string;
	userFriendlyMessage?: string;
	errorCausedBy?: Error;
	relevantData?: Record<string, unknown>;

	constructor(message: string);
	constructor(options: {
		message: string,
		userFriendlyMessage?: string,
		errorCausedBy?: Error,
		relevantData?: Record<string, unknown>
	});

	constructor(
		messageOrOptions: string | {
			message: string,
			userFriendlyMessage?: string,
			errorCausedBy?: Error,
			relevantData?: Record<string, unknown>
		}
	) {
		const isParameterString = typeof messageOrOptions === "string";
		const message = isParameterString ? messageOrOptions : messageOrOptions.message;

		super(message);
		this.message = message;
		this.name = this.constructor.name;

		if (!isParameterString) {
			const options = messageOrOptions;
			this.userFriendlyMessage = options.userFriendlyMessage;
			this.errorCausedBy = options.errorCausedBy;
			this.relevantData = options.relevantData;
		}

		if (Error.captureStackTrace) {
			Error.captureStackTrace(this, this.constructor);
		}

		Object.setPrototypeOf(this, new.target.prototype);
	}

	toJSON() {
		return {
			name: this.name,
			message: this.message,
			userFriendlyMessage: this.userFriendlyMessage,
			relevantData: this.relevantData,
			errorCausedBy: this.errorCausedBy?.toString()
		};
	}
}

export class InvalidArgumentError extends CustomError {}

export class InvalidArgumentTypeError extends InvalidArgumentError {
	constructor({
		functionName,
		argumentName,
		expectedType,
		actualValue,
	}: {
		functionName: string,
		argumentName: string,
		expectedType: string,
		actualValue: any
	}) {
		super({
			message: `Invalid type passed to argument ${argumentName} in function ${functionName}. Expected ${expectedType}, received ${typeof actualValue} with value ${actualValue}.`,
			relevantData: { functionName, argumentName, expectedType, actualValue }
		});
	}
}

export const assertCorrectArgumentType = (
	functionName: string,
	argumentName: string,
	expectedType: string | (new (...args: any[]) => any),
	actualValue: any
) => {
	let isValid = true;

	if (typeof expectedType === "string") {
		if (expectedType.trim().toLowerCase() === "array") {
			if (!Array.isArray(actualValue)) isValid = false;
		} else if (typeof actualValue !== expectedType) {
			isValid = false;
		}
	} else {
		if (!(actualValue instanceof expectedType)) isValid = false;
		expectedType = expectedType.name;
	}

	if (!isValid) {
		throw new InvalidArgumentTypeError({ functionName, argumentName, expectedType, actualValue });
	}
};

export const validateArguments = (
	functionName: string,
	...typedArguments: TypedNamedValue[]
) => {
	for (const typedArgument of typedArguments) {
		const nonTypeKeys = Object.keys(typedArgument).filter(key => key !== "type");

		if (nonTypeKeys.length !== 1) {
			throw new InvalidArgumentError(
				`validateArguments: typedArguments must have a single key-value pair that is not "type", but has ${nonTypeKeys.length} key-value pairs: ${JSON.stringify(typedArgument)}.`
			);
		}

		const argumentName = nonTypeKeys[0];
		assertCorrectArgumentType(functionName, argumentName, typedArgument.type, typedArgument[argumentName]);
	}
};

export class InitializationError extends CustomError {}
export class HandledError extends CustomError {}

abstract class BaseAttempt<ReturnType> {
	private errorHandlers: {
		errorType: new (...args: any[]) => any;
		handleError: (error: any) => void | any | Promise<any>;
	}[] = [];
	private successHandler?: (returnValue: ReturnType) => any | Promise<any>;
	protected isExecuted = false;
	protected returnValue?: ReturnType;

	onError<ErrorType extends Error = Error>(
		handleError: (error: ErrorType) => any | Promise<any>
	): this;
	onError<ErrorType extends Error>(
		errorType: new (...args: any[]) => ErrorType,
		handleError: (error: ErrorType) => any | Promise<any>
	): this;

	onError<ErrorType extends Error>(
		errorTypeOrHandleError:
			| (new (...args: any[]) => ErrorType)
			| ((error: Error) => any | Promise<any>),
		maybeHandleError?: (error: ErrorType) => any | Promise<any>
	): this {
		if (this.isExecuted)
			throw new Error("Cannot attach onError after function has been executed.");

		let errorType: new (...args: any[]) => ErrorType;
		let handleError: (error: ErrorType) => any | Promise<any>;

		if (maybeHandleError !== undefined) {
			errorType = errorTypeOrHandleError as new (...args: any[]) => ErrorType;
			handleError = maybeHandleError;
		} else {
			errorType = Error as any;
			handleError = errorTypeOrHandleError as (error: Error) => any | Promise<any>;
		}

		this.errorHandlers.push({ errorType, handleError });
		return this;
	}

	ignoreError<ErrorType extends Error>(errorType?: new (...args: any[]) => ErrorType) {
		if (errorType === undefined) return this.onError(() => {});
		else return this.onError(errorType, () => {});
	}

	onSuccess(successHandler: (returnValue: ReturnType) => any | Promise<any>): this {
		this.successHandler = successHandler;
		return this;
	}

	protected dispatchError(error: unknown, awaitErrorHandlers: true): Promise<void>;
	protected dispatchError(error: unknown, awaitErrorHandlers?: false): void;

	protected dispatchError(error: unknown, awaitErrorHandlers = false): void | Promise<void> {
		let wasHandled = false;

		for (const { errorType, handleError } of this.errorHandlers) {
			if (error instanceof errorType || errorType === Error) {
				wasHandled = true;

				if (awaitErrorHandlers) {
					return Promise.resolve(handleError(error)).then(possibleError => {
						if (possibleError instanceof Error) throw possibleError;
						return undefined;
					});
				} else {
					const possibleError = handleError(error);
					if (possibleError instanceof Error) throw possibleError;
				}

				return;
			}
		}

		if (!wasHandled) throw error;
	}

	protected dispatchSuccess(returnedValue: ReturnType): void {
		if (this.successHandler) this.successHandler(returnedValue);
	}
}

class Attempt<ReturnType> extends BaseAttempt<ReturnType> {
	private func: (...args: any[]) => ReturnType;

	constructor(func: (...args: any[]) => ReturnType) {
		super();
		this.func = func;
	}

	execute(): void {
		this.isExecuted = true;
		try {
			this.returnValue = this.func();
			this.dispatchSuccess(this.returnValue);
		} catch (error: any) {
			this.dispatchError(error, false);
		}
	}

	getReturnValue(): ReturnType {
		if (!this.isExecuted) this.execute();
		return this.returnValue as ReturnType;
	}
}

class AsyncAttempt<ReturnType> extends BaseAttempt<ReturnType> {
	private func: (...args: any[]) => Promise<ReturnType>;

	constructor(func: (...args: any[]) => Promise<ReturnType>) {
		super();
		this.func = func;
	}

	async execute(): Promise<void> {
		this.isExecuted = true;
		try {
			this.returnValue = await this.func();
			this.dispatchSuccess(this.returnValue);
		} catch (error: any) {
			await this.dispatchError(error, true);
		}
	}

	async getReturnValue(): Promise<ReturnType> {
		if (!this.isExecuted) await this.execute();
		return this.returnValue as ReturnType;
	}
}

export function attempt<ReturnType>(promise: Promise<ReturnType>): AsyncAttempt<ReturnType>;
export function attempt<ReturnType>(func: (...args: any[]) => ReturnType, ...args: any[]): Attempt<ReturnType>;

export function attempt<ReturnType>(
	functionOrPromise: Promise<ReturnType> | ((...args: any[]) => ReturnType),
	...args: any[]
): Attempt<ReturnType> | AsyncAttempt<ReturnType> {
	const isPromise = functionOrPromise instanceof Promise;

	if (isPromise) {
		if (args.length !== 0)
			throw new InvalidArgumentError("attempt: asynchronous functions cannot have arguments.");
		return new AsyncAttempt(async () => await functionOrPromise);
	}

	const func = functionOrPromise as (...args: any[]) => ReturnType;
	return new Attempt(() => func(...args));
}

export function throwIfNotError(error: unknown): asserts error is Error {
	if (!(error instanceof Error)) throw error;
}

export function asErrorOrUndefined(error: unknown): Error | undefined {
	if (error instanceof Error) return error;
	return undefined;
}

export function throwIfError<GivenType>(
	valueOrError: GivenType
): asserts valueOrError is Exclude<GivenType, Error> {
	if (valueOrError instanceof Error) throw valueOrError;
}

export function returnIfNotError<GivenType>(
	valueOrError: GivenType
): Exclude<GivenType, Error> {
	if (valueOrError instanceof Error) throw valueOrError;
	return valueOrError as Exclude<GivenType, Error>;
}

export function returnNonNullOrThrow<GivenType, ErrorType extends Error>(
	value: GivenType,
	errorToThrow?: ErrorType
): Exclude<GivenType, null> {
	if (value === null) {
		if (errorToThrow === undefined)
			throw new Error("Expected value to not be null, but got null.");
		throw errorToThrow;
	}
	return value as Exclude<GivenType, null>;
}

export function hasFailed<ReturnType>(promise: Promise<ReturnType>): Promise<boolean>;
export function hasFailed<ReturnType>(func: (...args: any[]) => ReturnType, ...args: any[]): boolean;

export function hasFailed<ReturnType>(
	functionOrPromise: Promise<ReturnType> | ((...args: any[]) => ReturnType),
	...args: any[]
) {
	const isPromise = functionOrPromise instanceof Promise;

	if (isPromise) {
		if (args.length !== 0)
			throw new InvalidArgumentError("Asynchronous functions cannot have arguments.");
		return new Promise<boolean>((resolve) =>
			functionOrPromise.then(() => resolve(false)).catch(() => resolve(true))
		);
	}

	const func = functionOrPromise as (...args: any[]) => ReturnType;
	try {
		func(...args);
		return false;
	} catch {
		return true;
	}
}

export function toNullOnError<ReturnType>(promise: Promise<ReturnType>): Promise<ReturnType | null>;
export function toNullOnError<ReturnType>(func: (...args: any[]) => ReturnType, ...args: any[]): ReturnType | null;

export function toNullOnError<ReturnType>(
	functionOrPromise: Promise<ReturnType> | ((...args: any[]) => ReturnType),
	...args: any[]
) {
	const isPromise = functionOrPromise instanceof Promise;

	if (isPromise) {
		if (args.length !== 0)
			throw new InvalidArgumentError("Asynchronous functions cannot have arguments.");
		return new Promise<ReturnType | null>((resolve) =>
			functionOrPromise.then(result => resolve(result)).catch(() => resolve(null))
		);
	}

	const func = functionOrPromise as (...args: any[]) => ReturnType;
	try {
		return func(...args);
	} catch {
		return null;
	}
}

export function ignoreError(originalFunction: (...args: any[]) => any, ...args: any[]): void;
export function ignoreError(promise: Promise<any>): Promise<void>;

export function ignoreError(
	functionOrPromise: Promise<any> | ((...args: any[]) => any),
	...args: any[]
) {
	const isPromise = functionOrPromise instanceof Promise;

	if (isPromise) {
		if (args.length !== 0)
			throw new InvalidArgumentError("Asynchronous functions cannot have arguments.");
		return new Promise<void>((resolve) =>
			functionOrPromise.then(() => resolve()).catch(() => resolve())
		);
	}

	const func = functionOrPromise as (...args: any[]) => any;
	try {
		func(...args);
	} catch {
		// intentionally ignored
	}
}

export function doOnError<ReturnType, ErrorType extends Error>(
	originalFunction: (...args: any[]) => ReturnType,
	errorType: new (...args: any[]) => ErrorType,
	handleError: (error: ErrorType) => any | Promise<any>,
): ReturnType;
export function doOnError<ReturnType, ErrorType extends Error>(
	promise: Promise<ReturnType>,
	errorType: new (...args: any[]) => ErrorType,
	handleError: (error: ErrorType) => any | Promise<any>,
): Promise<ReturnType>;

export function doOnError<ReturnType, ErrorType extends Error>(
	functionOrPromise: Promise<ReturnType> | ((...args: any[]) => ReturnType),
	errorType: new (...args: any[]) => ErrorType,
	handleError: (error: ErrorType) => any | Promise<any>,
) {
	const isPromise = functionOrPromise instanceof Promise;

	if (isPromise) {
		return new Promise<ReturnType>((resolve, reject) =>
			functionOrPromise.then(result => resolve(result)).catch(async (error) => {
				if (error instanceof errorType) {
					const result = await handleError(error);
					resolve(result);
					return;
				}
				reject(error);
			})
		);
	}

	const func = functionOrPromise as (...args: any[]) => ReturnType;
	try {
		const result = func();
		if (result instanceof Promise) {
			return result.catch(async (error) => {
				if (error instanceof errorType) return await handleError(error);
				throw error;
			});
		}
		return result;
	} catch (error) {
		if (error instanceof errorType) handleError(error);
		throw error;
	}
}

export function throwInsteadOnError(
	functionOrPromise: Promise<any> | ((...args: any[]) => any),
	errorToThrowInstead: Error
) {
	if (functionOrPromise instanceof Promise)
		return doOnError(functionOrPromise, Error, () => { throw errorToThrowInstead; });
	else
		return doOnError(functionOrPromise, Error, () => { throw errorToThrowInstead; });
}

export function throwIfNull<UnknownType, ErrorType extends Error>(
	unknownValue: UnknownType,
	error?: ErrorType
): asserts unknownValue is Exclude<UnknownType, null> {
	if (unknownValue === null) {
		if (error === undefined)
			throw new Error("Expected value to not be null, but got null.");
		throw error;
	}
}
