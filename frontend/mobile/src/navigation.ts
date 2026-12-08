import type { Screen } from './model';
export function navigate(history: Screen[], screen: Screen): Screen[] { return history[history.length - 1] === screen ? history : [...history, screen]; }
export function previous(history: Screen[]): Screen[] { return history.length > 1 ? history.slice(0, -1) : history; }
