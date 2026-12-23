import type { ReactNode } from "react";

/** The block of stone the words stand on. */
export const Stone = ({ children }: { children: ReactNode }) => <div className="slab arteniq-words">{children}<i className="foot" aria-hidden="true" /></div>;
