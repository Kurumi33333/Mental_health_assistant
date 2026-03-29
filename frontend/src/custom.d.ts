// src/custom.d.ts
declare namespace React {
  interface HTMLAttributes<T> extends AriaAttributes, DOMAttributes<T> {
    inert?: boolean;
  }
}

declare module 'react-syntax-highlighter/dist/esm/*';
