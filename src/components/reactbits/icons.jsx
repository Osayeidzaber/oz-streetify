"use client";
// Stand-in for @hugeicons: the React Bits components ask for <HugeiconsIcon icon={X} />;
// we render the site's existing Lucide icons instead of adding two packages.
import { ArrowLeft, ArrowRight, Check, Fingerprint, GitBranch, Key, Sparkles, Box, LayoutGrid, MessageSquare, Github } from "lucide-react";

export const ArrowLeft01Icon = ArrowLeft;
export const ArrowRight01Icon = ArrowRight;
export const Tick02Icon = Check;
export const FingerPrintIcon = Fingerprint;
export const GitBranchIcon = GitBranch;
export const Key01Icon = Key;
export const SparklesIcon = Sparkles;
export const FigmaIcon = Box;
export const NotionIcon = LayoutGrid;
export const SlackIcon = MessageSquare;
export const GithubIcon = Github;

export function HugeiconsIcon({ icon: Icon, size = 16, strokeWidth = 2, ...rest }) {
  return Icon ? <Icon width={size} height={size} strokeWidth={strokeWidth} aria-hidden {...rest} /> : null;
}
