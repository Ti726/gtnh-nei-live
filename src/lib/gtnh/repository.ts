/*
 * NESQL binary reader adapted from ShadowTheAge/gtnh (MIT License).
 * See LICENSE in this directory. The browser UI and worker protocol are new.
 */

const DATA_VERSION = 7;
const charCodeItem = "i".charCodeAt(0);
const charCodeFluid = "f".charCodeAt(0);
const charCodeRecipe = "r".charCodeAt(0);

type ObjectCache = Record<number, MemMappedObject | Int32Array | string>;
type Prototype<T> = new (repository: Repository, offset: number) => T;

export class Repository {
  static current: Repository;
  readonly elements: Int32Array;
  readonly bytes: Uint8Array;
  readonly view: DataView;
  readonly textReader = new TextDecoder();
  readonly objects: ObjectCache = {};
  readonly items: Int32Array;
  readonly fluids: Int32Array;
  readonly recipeTypes: Int32Array;
  readonly recipes: Int32Array;
  readonly oreDicts: Int32Array;
  private readonly objectPositionMap: Record<string, number> = {};

  constructor(data: ArrayBuffer) {
    this.bytes = new Uint8Array(data);
    this.elements = new Int32Array(data);
    this.view = new DataView(data);
    if (this.elements[0] !== DATA_VERSION) {
      throw new Error(`数据格式 v${this.elements[0]} 不受支持，需要 v${DATA_VERSION}`);
    }
    this.items = this.getSlice(this.elements[1]);
    this.fluids = this.getSlice(this.elements[2]);
    this.oreDicts = this.getSlice(this.elements[3]);
    this.recipeTypes = this.getSlice(this.elements[4]);
    this.recipes = this.getSlice(this.elements[5]);
    this.fillMap(this.items);
    this.fillMap(this.fluids);
    this.fillMap(this.oreDicts);
    this.fillMap(this.recipes);
    const remap = this.readSlice(this.elements[7]);
    this.fillRecipeRemap(remap);
  }

  static load(data: ArrayBuffer) {
    Repository.current = new Repository(data);
    return Repository.current;
  }

  private fillRecipeRemap(remap: Int32Array) {
    for (let i = 0; i < remap.length; i++) {
      const position = remap[i];
      this.objectPositionMap[this.getString(this.elements[position])] = this.elements[position + 1];
    }
  }

  private fillMap(elements: Int32Array) {
    for (const pointer of elements) {
      this.objectPositionMap[this.getString(this.elements[pointer + 4])] = pointer;
    }
  }

  getById<T extends RecipeObject>(id: string): T | null {
    const position = this.objectPositionMap[id];
    if (!position) return null;
    const code = id.charCodeAt(0);
    const prototype = code === charCodeItem ? Item : code === charCodeFluid ? Fluid : code === charCodeRecipe ? Recipe : OreDict;
    return this.getObject(position, prototype as Prototype<RecipeObject>) as T;
  }

  getString(pointer: number): string {
    if (pointer === -1) return "";
    const cached = this.objects[pointer];
    if (typeof cached === "string") return cached;
    const value = this.readString(pointer);
    this.objects[pointer] = value;
    return value;
  }

  private readString(pointer: number) {
    const length = this.elements[pointer];
    const begin = pointer * 4 + 4;
    return this.textReader.decode(this.bytes.subarray(begin, begin + length));
  }

  getSlice(pointer: number): Int32Array {
    const cached = this.objects[pointer];
    if (cached instanceof Int32Array) return cached;
    const value = this.readSlice(pointer);
    this.objects[pointer] = value;
    return value;
  }

  private readSlice(pointer: number) {
    return this.elements.subarray(pointer + 1, pointer + 1 + this.elements[pointer]);
  }

  getObject<T extends MemMappedObject>(pointer: number, prototype: Prototype<T>): T {
    if (pointer === -1) return null as unknown as T;
    const cached = this.objects[pointer];
    if (cached instanceof MemMappedObject) return cached as T;
    const value = new prototype(this, pointer);
    this.objects[pointer] = value;
    return value;
  }
}

export abstract class MemMappedObject {
  readonly repository: Repository;
  readonly objectOffset: number;
  constructor(repository: Repository, objectOffset: number) {
    this.repository = repository;
    this.objectOffset = objectOffset;
  }
  protected getInt(offset: number) { return this.repository.elements[offset + this.objectOffset]; }
  protected getDouble(offset: number) { return this.repository.view.getFloat64(4 * (offset + this.objectOffset), true); }
  protected getString(offset: number) { return this.repository.getString(this.repository.elements[offset + this.objectOffset]); }
  protected getSlice(offset: number) { return this.repository.getSlice(this.repository.elements[offset + this.objectOffset]); }
  protected getArray<T extends MemMappedObject>(offset: number, prototype: Prototype<T>) {
    return Array.from(this.getSlice(offset), (pointer) => this.repository.getObject(pointer, prototype));
  }
  protected getObject<T extends MemMappedObject>(offset: number, prototype: Prototype<T>) {
    return this.repository.getObject(this.repository.elements[offset + this.objectOffset], prototype);
  }
  protected getStringArray(offset: number) {
    return Array.from(this.getSlice(offset), (pointer) => this.repository.getString(pointer));
  }
}

export abstract class RecipeObject extends MemMappedObject {
  readonly id: string = this.getString(4);
}

export abstract class Goods extends RecipeObject {
  get name() { return this.getString(5); }
  get mod() { return this.getString(6); }
  get internalName() { return this.getString(7); }
  get iconId() { return this.getInt(9); }
  get tooltip() { return this.getStringArray(10); }
  get unlocalizedName() { return this.getString(11); }
  get nbt(): string | null { return this.getString(12) || null; }
  get production() { return this.getSlice(13); }
  get consumption() { return this.getSlice(14); }
}

export class Item extends Goods {
  get stackSize() { return this.getInt(15); }
  get damage() { return this.getInt(16); }
  get container(): FluidContainer | null { return this.getObject(17, FluidContainer); }
}

export class FluidContainer extends MemMappedObject {
  get fluid(): Fluid { return this.getObject(0, Fluid); }
  get amount() { return this.getInt(1); }
  get empty(): Item { return this.getObject(2, Item); }
}

export class Fluid extends Goods {
  get isGas() { return this.getInt(15) === 1; }
}

export class OreDict extends RecipeObject {
  readonly items: Item[];
  constructor(repository: Repository, offset: number) {
    super(repository, offset);
    this.items = this.getArray(5, Item);
  }
  get name() { return this.id.replace(/^o~/, "").replaceAll("~", " "); }
  get iconId() { return this.items[0]?.iconId ?? -1; }
}

export class RecipeType extends MemMappedObject {
  get name() { return this.getString(0); }
  get category() { return this.getString(1); }
  get multiblocks(): Item[] { return this.getArray(3, Item); }
  get singleblocks(): Item[] { return this.getArray(5, Item); }
  get defaultCrafter(): Item { return this.getObject(6, Item); }
}

export class GtRecipeMetadata extends MemMappedObject {
  get key() { return this.getString(0); }
  get value() { return this.getDouble(1); }
}

export class GtRecipe extends MemMappedObject {
  get voltage() { return this.getInt(0); }
  get durationTicks() { return this.getInt(1); }
  get amperage() { return this.getInt(2); }
  get voltageTier() { return this.getInt(3); }
  get metadata(): GtRecipeMetadata[] { return this.getArray(4, GtRecipeMetadata); }
}

export const RecipeIoType = { ItemInput: 0, OreDictInput: 1, FluidInput: 2, ItemOutput: 3, FluidOutput: 4 } as const;
export type RecipeIoType = (typeof RecipeIoType)[keyof typeof RecipeIoType];
const ioPrototypes = [Item, OreDict, Fluid, Item, Fluid] as const;

export type RecipeInOut = {
  type: RecipeIoType;
  goods: RecipeObject;
  slot: number;
  amount: number;
  probability: number;
};

export class Recipe extends RecipeObject {
  get recipeType(): RecipeType { return this.getObject(6, RecipeType); }
  get gtRecipe(): GtRecipe | null { return this.getObject(7, GtRecipe); }
  private computedIo?: RecipeInOut[];
  get items() { return this.computedIo ?? (this.computedIo = this.computeItems()); }
  private computeItems() {
    const slice = this.getSlice(5);
    const result: RecipeInOut[] = [];
    for (let index = 0; index < slice.length;) {
      const type = slice[index++] as RecipeIoType;
      const pointer = slice[index++];
      const goods = this.repository.getObject(pointer, ioPrototypes[type] as Prototype<RecipeObject>);
      const slot = slice[index++];
      const amount = slice[index++];
      const probability = slice[index++] / 100;
      result.push({ type, goods, slot, amount, probability });
    }
    return result;
  }
}
