import type { ContentRevalidator } from "./revalidation.js";

export interface ContentRouterOptions {
  revalidator?: ContentRevalidator;
}
