export type Class<ClassType = any> = new (...args: any[]) => ClassType;

export type ErrorClass<ErrorType extends Error = Error> = Class<ErrorType>;

export type BooleanIfKnown = boolean | null;

export type TypedNamedValue<
	Name extends string = string,
	ValueType = any,
	TypeType extends string | Class = string | Class
> =
	{ [PossibleProperty in Name]: ValueType; } &
	{ type: TypeType; };

export type WithOnly<
	ObjectType extends object,
	RequiredKeys extends keyof ObjectType
> = Pick<ObjectType, RequiredKeys>;

export type WithAtLeastOneProperty<ObjectType extends object> =
	& Partial<ObjectType>
	& {
		[Key in keyof ObjectType]:
			& Required<WithOnly<ObjectType, Key>>
			& Partial<Without<ObjectType, Key>>
		}[keyof ObjectType];

export type WithAtLeast<
	ObjectType extends object,
	RequiredKeys extends keyof ObjectType
> =
	{ [Key in RequiredKeys]-?: ObjectType[Key] } &
	{ [Key in Exclude<keyof ObjectType, RequiredKeys>]?: ObjectType[Key] };

type WithOnlySharedProperties<
	PossibleProperties extends object,
	AllowedProperties extends object
> = {
	[Property in keyof PossibleProperties]:
		Property extends keyof AllowedProperties
			? PossibleProperties[Property]
			: never
};

export type Override<
	ObjectType extends object,
	Overrides extends { [K in keyof ObjectType]?: any } & WithOnlySharedProperties<Overrides, ObjectType>
> = Omit<ObjectType, keyof Overrides> & Overrides;

export type Without<
	ObjectType extends object,
	PropertyNames extends keyof ObjectType
> = Omit<ObjectType, PropertyNames>;

export type WithOptional<
	ObjectType extends object,
	PropertyName extends keyof ObjectType
> =
	Omit<ObjectType, PropertyName> &
	Partial<Pick<ObjectType, PropertyName>>;

export type AnyFunction = (...args: any[]) => any;

export type WithAllOptional<ObjectType extends object> =
	{ [Key in keyof ObjectType]?: ObjectType[Key] };

export type WithRequired<
	ObjectType extends object,
	RequiredPropertyNames extends keyof ObjectType
> =
	Required<Pick<ObjectType, RequiredPropertyNames>> &
	Without<ObjectType, RequiredPropertyNames>;

export type WithID<ObjectType extends { id?: unknown }> =
	WithRequired<ObjectType, "id">;

export type WithRequiredAndOneOther<
	ObjectType extends object,
	Identifier extends keyof ObjectType
> =
	Exclude<keyof ObjectType, Identifier> extends never
		? Required<Pick<ObjectType, Identifier>>
		: Required<Pick<ObjectType, Identifier>> &
			WithAtLeastOneProperty<Pick<ObjectType, Exclude<keyof ObjectType, Identifier>>>;

export type Expand<Type> =
	Type extends infer Object
		? { [Key in keyof Object]: Object[Key] }
		: never;

export type DeepReadonly<GivenType> =
	GivenType extends (...args: any[]) => any
		? GivenType
	: GivenType extends object
		? { readonly [Key in keyof GivenType]: DeepReadonly<GivenType[Key]> }
		: GivenType;

export type ElementOfArray<T> = T extends (infer U)[] ? U : never;

export type KeysOf<
	SpecificArray extends Record<string, unknown>[]
> = {
	[Index in keyof SpecificArray]: keyof SpecificArray[Index]
}[number];

export type PropertyToIsTypeOf<Type, ObjectType> = {
	[Key in keyof ObjectType]:
		undefined extends Type
			? undefined extends [ObjectType[Key]]
				? true
				: false
			: [ObjectType[Key]] extends [Type]
				? true
				: false;
};

export type PropertyToIsUndefinedOf<ObjectType> = {
	[Key in keyof ObjectType]:
		[undefined] extends [ObjectType[Key]]
			? true
			: false;
};

export type IsAnyPropertyUndefined<ObjectType> =
	PropertyToIsUndefinedOf<ObjectType>[keyof ObjectType] extends false
		? false
		: true;

export type IsAnyPropertyOfType<Type, ObjectType> =
	PropertyToIsTypeOf<Type, ObjectType>[keyof ObjectType] extends false
		? false
		: true;

export type IsAnyPropertyNever<ObjectType> =
	PropertyToIsTypeOf<never, ObjectType>[keyof ObjectType] extends false
		? false
		: true;

export type UndefinedAsOptional<ObjectType> =
	& {
		[Key in keyof ObjectType as undefined extends ObjectType[Key]
			? never
			: Key
		]: ObjectType[Key]
	}
	& {
		[Key in keyof ObjectType as undefined extends ObjectType[Key]
			? Key
			: never
		]?: ObjectType[Key]
	};

export type IncludesNull<Type> =
	Extract<Type, null> extends never ? false : true;

export type ToTypeName<Type> =
	Type extends string ? "string" :
	Type extends number ? "number" :
	Type extends boolean ? "boolean" :
	Type extends bigint ? "bigint" :
	Type extends symbol ? "symbol" :
	Type extends null ? "null" :
	Type extends undefined ? "undefined" :
	Type extends AnyFunction ? "function" :
	Type extends Date ? "date" :
	Type extends RegExp ? "regexp" :
	Type extends Map<any, any> ? "map" :
	Type extends Set<any> ? "set" :
	Type extends WeakMap<any, any> ? "weakmap" :
	Type extends WeakSet<any> ? "weakset" :
	Type extends Promise<any> ? "promise" :
	Type extends readonly any[] ? "array" :
	Type extends object ? "object" :
	"unknown";

export type RestOrArray<ElementType> = ElementType[] | [ElementType[]];
