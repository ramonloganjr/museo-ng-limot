declare module 'subset-font' {
  type Axis = number | { min: number; max: number };
  export default function subsetFont(font: Buffer, text: string, options: { targetFormat: 'woff2' | 'sfnt'; noHinting?: boolean; variationAxes?: Record<string, Axis> }): Promise<Uint8Array>;
}
