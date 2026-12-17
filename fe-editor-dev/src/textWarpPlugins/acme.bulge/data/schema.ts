/** How far the text swells at its centre: 0 is flat, 1 squeezes the ends to half height. */
export type AcmeBulgePayload = { amount: number };

declare module '@makeit-pod/core/artwork/plugin/kinds' {
  interface TextWarpPayloadMap {
    'acme.bulge': AcmeBulgePayload;
  }
}
