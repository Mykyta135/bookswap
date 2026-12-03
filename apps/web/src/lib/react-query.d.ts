import '@tanstack/react-query';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** The form shows this mutation's errors itself, so the global toast stays quiet. */
      hasInlineErrors?: boolean;
    };
  }
}
