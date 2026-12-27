/** The words painted on the signs, the phone and the milestone. */
export interface RoadWords {
  stop: string;
  fear: string;
  hurry: string;
  money: string;
  caller: string;
  lost: string;
  call: string;
}

export interface Road {
  /** 0 opening, 1 fear, 2 hurry, 3 money, 4 gate, 5 the milestone that says 1930. */
  go(stop: number, atOnce?: boolean): void;
  words(words: RoadWords): Promise<void>;
  point(x: number, y: number): void;
  resize(width: number, height: number): void;
  run(on: boolean): void;
  stop(): void;
}

/** Throws when the browser cannot draw 3D. */
export function createRoad(canvas: HTMLCanvasElement, options?: { still?: boolean }): Road;
