export function bringToFront<T extends { id: string }>(queue: T[], id: string) {
 const selected = queue.find((song) => song.id === id);
 return selected ? [selected, ...queue.filter((song) => song.id !== id)] : queue;
}

export function canContinueOnboarding(genres: readonly string[]) {
 return genres.length >= 3;
}
