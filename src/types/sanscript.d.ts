declare module '@indic-transliteration/sanscript' {
  const Sanscript: {
    t(data: string, from: string, to: string, options?: Record<string, unknown>): string;
    schemes: Record<string, unknown>;
  };
  export default Sanscript;
}
