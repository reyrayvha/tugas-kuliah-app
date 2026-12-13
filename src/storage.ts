/**
 * Penyimpanan generik berbasis localStorage.
 * Class LocalStore<T> adalah contoh generics: bisa menyimpan tipe data apa pun
 * (array tugas, pengaturan, dll) dengan tetap type-safe.
 */
export class LocalStore<T> {
  private readonly key: string;
  private readonly fallback: () => T;

  constructor(key: string, fallback: () => T) {
    this.key = key;
    this.fallback = fallback;
  }

  load(): T {
    try {
      const raw: string | null = localStorage.getItem(this.key);
      return raw ? (JSON.parse(raw) as T) : this.fallback();
    } catch {
      return this.fallback();
    }
  }

  save(value: T): void {
    localStorage.setItem(this.key, JSON.stringify(value));
  }
}

/** Fungsi generik: mencari item berdasarkan id pada array apa pun yang punya field `id`. */
export function findById<T extends { id: string }>(items: T[], id: string): T | undefined {
  return items.find((item) => item.id === id);
}

/** Fungsi generik: mengelompokkan jumlah item berdasarkan sebuah key. */
export function countBy<T, K extends string>(items: T[], getKey: (item: T) => K): Record<K, number> {
  return items.reduce(
    (acc, item) => {
      const key = getKey(item);
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    },
    {} as Record<K, number>,
  );
}
