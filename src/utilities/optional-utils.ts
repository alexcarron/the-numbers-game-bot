import { RestOrArray } from "./types/generic-types";
import { isArray } from "./types/type-guards";

export function resolveOptional<ResolvableType, DefiniteType>(
	resolver: (resolvable: ResolvableType) => DefiniteType,
	value: null,
): null;
export function resolveOptional<ResolvableType, DefiniteType>(
	resolver: (resolvable: ResolvableType) => DefiniteType,
	value: undefined,
): undefined;
export function resolveOptional<ResolvableType, DefiniteType>(
	resolver: (resolvable: ResolvableType) => DefiniteType,
	value: ResolvableType,
): DefiniteType;
export function resolveOptional<ResolvableType, DefiniteType>(
	resolver: (resolvable: ResolvableType) => DefiniteType,
	value: null | undefined,
): null | undefined;
export function resolveOptional<ResolvableType, DefiniteType>(
	resolver: (resolvable: ResolvableType) => DefiniteType,
	value: ResolvableType | undefined,
): DefiniteType | undefined;
export function resolveOptional<ResolvableType, DefiniteType>(
	resolver: (resolvable: ResolvableType) => DefiniteType,
	value: ResolvableType | null,
): DefiniteType | null;
export function resolveOptional<ResolvableType, DefiniteType>(
	resolver: (resolvable: ResolvableType) => DefiniteType,
	value: ResolvableType | null | undefined,
): DefiniteType | null | undefined;

export function resolveOptional<ResolvableType, DefiniteType>(
	resolver: (resolvable: ResolvableType) => DefiniteType,
	value: ResolvableType | null | undefined,
): DefiniteType | null | undefined {
	if (value === null) return null;
	if (value === undefined) return undefined;
	return resolver(value);
}

export function resolveOptionals<ResolvableType, DefiniteType>(
	resolver: (resolvable: ResolvableType) => DefiniteType,
	...values: RestOrArray<ResolvableType | null | undefined>
): (DefiniteType | null | undefined)[] {
	if (values.length === 0) return [];

	let resolved: (ResolvableType | null | undefined)[];
	if (isArray(values[0])) {
		resolved = values[0] as (ResolvableType | null | undefined)[];
	} else {
		resolved = values as (ResolvableType | null | undefined)[];
	}

	return resolved.map((value) => resolveOptional(resolver, value));
}
