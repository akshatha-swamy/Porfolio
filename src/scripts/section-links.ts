/** Links to page sections (`/#works`) scroll there without adding the `#` part to the address. */

function goTo(hash: string, behavior: ScrollBehavior) {
	const section = document.getElementById(decodeURIComponent(hash.slice(1)));
	if (!section) return false;
	section.scrollIntoView({ behavior });
	// Like a normal section link, the next Tab press continues from the section.
	section.tabIndex = -1;
	section.style.outline = 'none';
	section.focus({ preventScroll: true });
	section.addEventListener('blur', () => section.removeAttribute('tabindex'), { once: true });
	return true;
}

document.addEventListener('click', (event) => {
	if (event.defaultPrevented || event.button !== 0) return;
	// Leave "open in a new tab" clicks alone.
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	const link = (event.target as Element).closest<HTMLAnchorElement>('a[href*="#"]');
	if (!link || link.target === '_blank') return;
	if (link.origin !== location.origin || link.pathname !== location.pathname) return;
	// `auto` follows the smooth scrolling (or reduced motion) set in global.css.
	if (link.hash && goTo(link.hash, 'auto')) event.preventDefault();
});

// Arriving from another page with `/#works`: go there, then tidy the address.
if (location.hash && goTo(location.hash, 'instant')) {
	history.replaceState(history.state, '', location.pathname + location.search);
}
