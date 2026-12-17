export type SortKind = 'bogosort' | 'merge-sort';
export interface SortStep {
  values: number[];
  active: number[];
  comparisons: number;
  writes: number;
  shuffles: number;
  done: boolean;
  message: string;
}
export function* sortingSteps(kind: SortKind, initial: number[], random = Math.random): Generator<SortStep> {
  const values = [...initial];
  let comparisons = 0, writes = 0, shuffles = 0;
  const snapshot = (active: number[], message: string, done = false): SortStep => ({ values: [...values], active, comparisons, writes, shuffles, done, message });
  if (kind === 'bogosort') {
    while (true) {
      let sorted = true;
      for (let i = 1; i < values.length; i++) {
        comparisons++;
        if (values[i - 1] > values[i]) { sorted = false; break; }
      }
      if (sorted) break;
      for (let i = values.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [values[i], values[j]] = [values[j], values[i]];
        writes += 2;
      }
      shuffles++;
      yield snapshot(values.map((_, i) => i), `Shuffle ${shuffles}: check whether the hue values are in order.`);
    }
  } else {
    for (let width = 1; width < values.length; width *= 2) {
      for (let start = 0; start < values.length; start += 2 * width) {
        const middle = Math.min(start + width, values.length);
        const end = Math.min(start + 2 * width, values.length);
        if (middle === end) continue;
        const left = values.slice(start, middle), right = values.slice(middle, end);
        let l = 0, r = 0;
        for (let target = start; target < end; target++) {
          if (l < left.length && r < right.length) {
            comparisons++;
            yield snapshot([start + l, middle + r], `Merge runs of up to ${width} LEDs: compare ${left[l]}° and ${right[r]}° from the buffer.`);
          }
          if (r === right.length || (l < left.length && left[l] <= right[r])) values[target] = left[l++];
          else values[target] = right[r++];
          writes++;
          yield snapshot([target], `Write ${values[target]}° to LED ${target + 1} from the merge buffer.`);
        }
      }
    }
  }
  yield snapshot([], 'Sorted. The LEDs are arranged by hue.', true);
}
