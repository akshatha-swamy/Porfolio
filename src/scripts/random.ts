export function shuffle<T>(items: T[]) {
	const result = [...items];
	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}

/** Hands out messages in random order, using all of them before any repeats. */
export function messageDeck(messages: string[]) {
	let deck: string[] = [];
	return () => {
		if (!deck.length) deck = shuffle(messages);
		return deck.pop()!;
	};
}
