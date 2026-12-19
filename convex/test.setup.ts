/// <reference types="vite/client" />

// Every module in the Convex functions directory, for convex-test. Modules
// are imported lazily, only when a test calls one of their functions.
export const modules = import.meta.glob("./**/*.*s");
