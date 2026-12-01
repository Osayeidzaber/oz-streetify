import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...a) => twMerge(clsx(a));
export const EASE = [0.2, 0.7, 0.2, 1];
