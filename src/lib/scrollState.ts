import type Lenis from "lenis";

export interface ScrollSnapshot {
  scrollY: number;
  progress: number;
  velocity: number;
  limit: number;
}

type ScrollListener = (snapshot: ScrollSnapshot) => void;

class ScrollStateStore {
  private snapshot: ScrollSnapshot = {
    scrollY: 0,
    progress: 0,
    velocity: 0,
    limit: 1,
  };

  private listeners = new Set<ScrollListener>();
  private lenisInstance: Lenis | null = null;

  public setLenis(instance: Lenis | null): void {
    this.lenisInstance = instance;
  }

  public getLenis(): Lenis | null {
    return this.lenisInstance;
  }

  public getSnapshot(): ScrollSnapshot {
    return this.snapshot;
  }

  public update(next: ScrollSnapshot): void {
    this.snapshot = next;
    this.listeners.forEach((listener) => listener(next));
  }

  public subscribe(listener: ScrollListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public scrollTo(target: string | number | HTMLElement, offset = 0): void {
    if (this.lenisInstance) {
      this.lenisInstance.scrollTo(target, {
        offset,
        duration: 1.35,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
      return;
    }

    if (typeof window === "undefined") return;
    if (typeof target === "number") {
      window.scrollTo({ top: target + offset, behavior: "smooth" });
      return;
    }

    const element =
      typeof target === "string"
        ? document.querySelector<HTMLElement>(target)
        : target;
    if (element) {
      const top = element.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({ top, behavior: "smooth" });
    }
  }

  public setLocked(locked: boolean): void {
    if (!this.lenisInstance) return;
    if (locked) {
      this.lenisInstance.stop();
    } else {
      this.lenisInstance.start();
    }
  }
}

export const scrollStore = new ScrollStateStore();
