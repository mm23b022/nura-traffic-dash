/**
 * Lightweight zero-allocation Object Pool for 60 FPS mobile performance.
 * Pre-allocates objects and reuses inactive slots without triggering GC pauses.
 */

export interface Poolable {
  active: boolean;
}

export class ObjectPool<T extends Poolable> {
  readonly items: T[];

  constructor(capacity: number, factory: () => T) {
    this.items = new Array<T>(capacity);
    for (let i = 0; i < capacity; i++) {
      const item = factory();
      item.active = false;
      this.items[i] = item;
    }
  }

  acquire(): T | null {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (!item.active) {
        item.active = true;
        return item;
      }
    }
    return null;
  }

  releaseAll(): void {
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].active = false;
    }
  }
}
