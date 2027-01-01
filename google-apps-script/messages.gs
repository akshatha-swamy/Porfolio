/**
 * Saves sticky notes from the portfolio into a Google Sheet, one row per note.
 * Paste this into https://script.new, run `setup` once, then deploy it as a web app
 * (Execute as: Me, Who has access: Anyone). Put the web app URL in src/components/StickyNotes.astro.
 */

const COLORS = {
	yellow: '#FFE27A',
	pink: '#FFB3C7',
	blue: '#A9D8F5',
	green: '#BFE8A8',
	orange: '#FFC58A',
	purple: '#D5C0F7'
};
const MAX_NOTES = 6;
const MAX_LENGTH = 500;
/** Stops a spammer from flooding the sheet. */
const MAX_PER_DAY = 200;

/** Creates the sheet. Run this once by hand; the log shows its link. */
function setup() {
	const properties = PropertiesService.getScriptProperties();
	let id = properties.getProperty('SHEET_ID');
	if (!id) {
		const spreadsheet = SpreadsheetApp.create('Portfolio messages');
		const sheet = spreadsheet.getSheets()[0];
		sheet.appendRow(['Date', 'Type', 'Note color', 'Message']);
		sheet.getRange('A1:D1').setFontWeight('bold');
		sheet.getRange('A2:A').setNumberFormat('d mmm yyyy, h:mm am/pm');
		sheet.setFrozenRows(1);
		sheet.setColumnWidth(1, 170);
		sheet.setColumnWidth(4, 500);
		sheet.getRange('D:D').setWrap(true);
		id = spreadsheet.getId();
		properties.setProperty('SHEET_ID', id);
	}
	Logger.log('Your messages: https://docs.google.com/spreadsheets/d/' + id + '/edit');
}

/** Receives { kind, notes: [{ color, text }] }. Nothing about the sender is stored. */
function doPost(event) {
	const lock = LockService.getScriptLock();
	try {
		const data = JSON.parse(event.postData.contents);
		const notes = (Array.isArray(data.notes) ? data.notes : [])
			.slice(0, MAX_NOTES)
			.map((note) => ({
				color: COLORS[note.color] ? note.color : 'yellow',
				text: String(note.text || '').trim().slice(0, MAX_LENGTH)
			}))
			.filter((note) => note.text);
		if (!notes.length) return reply(false);

		lock.waitLock(10000);
		const properties = PropertiesService.getScriptProperties();
		const now = new Date();
		const today = Utilities.formatDate(now, Session.getScriptTimeZone(), 'yyyy-MM-dd');
		const [day, count] = (properties.getProperty('COUNT') || '').split(' ');
		const sentToday = day === today ? Number(count) : 0;
		if (sentToday >= MAX_PER_DAY) return reply(false);

		const sheet = SpreadsheetApp.openById(properties.getProperty('SHEET_ID')).getSheets()[0];
		const type = data.kind === 'feedback' ? 'Feedback' : 'Message';
		notes.forEach((note) => {
			sheet.appendRow([now, type, note.color, asText(note.text)]);
			sheet.getRange(sheet.getLastRow(), 3).setBackground(COLORS[note.color]);
		});
		properties.setProperty('COUNT', today + ' ' + (sentToday + 1));
		return reply(true);
	} catch (error) {
		console.error(error);
		return reply(false);
	} finally {
		lock.releaseLock();
	}
}

/** A leading apostrophe makes Sheets store the text as is, so a message can never run as a formula. */
function asText(text) {
	return /^[=+\-@']/.test(text) ? "'" + text : text;
}

function reply(ok) {
	return ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(ContentService.MimeType.JSON);
}
