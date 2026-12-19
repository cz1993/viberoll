// The design-phase engine is plain JavaScript; the parity test imports it untyped.
declare module '*/viberoll-v13-engine.js' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const E: any;
  export = E;
}
