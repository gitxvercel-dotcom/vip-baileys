import { AIRichBuilder } from './ai-rich.js'

const isString = v => typeof v === 'string'
const isPlainObject = v => !!v && typeof v === 'object' && !Array.isArray(v) && !Buffer.isBuffer(v)

// A literal "</script" or "</style" inside your code would close the tag early, so it is neutralised.
const protectEndTag = (code, tag) => code.replace(new RegExp(`</(${tag})`, 'gi'), '<\\/$1')
const escapeText = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const insertBeforeLast = (source, closeTag, text) => {
	const i = source.toLowerCase().lastIndexOf(closeTag)
	return i === -1 ? `${source}\n${text}` : `${source.slice(0, i)}${text}\n${source.slice(i)}`
}

/**
 * Combines html + css + js into ONE self-contained HTML page (returned as a string).
 * `html` may be a fragment (`<h1>Hi</h1>`) or a complete page; css/js are added in the right places.
 */
export function buildHtmlApp({ html = '', css = '', js = '', title = '', lang = 'en', head = '' } = {}) {
	for (const [name, value] of Object.entries({ html, css, js, title, lang, head })) {
		if (!isString(value)) throw new TypeError(`htmlApp: "${name}" must be a string`)
	}
	if (!html.trim() && !css.trim() && !js.trim()) throw new TypeError('htmlApp needs at least one of: html, css, js')
	if (!/^[A-Za-z0-9-]{1,35}$/.test(lang)) throw new TypeError('htmlApp: "lang" must look like "en" or "si"')

	const style = css.trim() ? `<style>\n${protectEndTag(css, 'style')}\n</style>` : ''
	const script = js.trim() ? `<script>\n${protectEndTag(js, 'script')}\n</script>` : ''

	// The input is already a full page: keep it, only add the css/js.
	if (/<\s*html[\s>]/i.test(html) || /<!doctype/i.test(html)) {
		let out = html
		if (style) out = out.toLowerCase().includes('</head>') ? insertBeforeLast(out, '</head>', style) : insertBeforeLast(out, '</body>', style)
		if (script) out = insertBeforeLast(out, '</body>', script)
		return out
	}

	return [
		'<!DOCTYPE html>',
		`<html lang="${lang}">`,
		'<head>',
		'<meta charset="utf-8">',
		'<meta name="viewport" content="width=device-width, initial-scale=1">',
		title ? `<title>${escapeText(title)}</title>` : '',
		head,
		style,
		'</head>',
		'<body>',
		html,
		script,
		'</body>',
		'</html>'
	].filter(line => line !== '').join('\n')
}

const createBuilder = (client, options) => {
	const { title, text, footer, tabs, url, trustedSources, html, css, js, lang, head } = options
	const hasParts = [html, css, js].some(v => v !== undefined)
	if (tabs !== undefined && hasParts) throw new TypeError('htmlApp: use either "tabs" or html/css/js, not both')
	if (trustedSources !== undefined && !(Array.isArray(trustedSources) && trustedSources.every(isString))) {
		throw new TypeError('htmlApp: "trustedSources" must be an array of strings')
	}

	const builder = new AIRichBuilder(client)
	if (title) builder.setTitle(title)
	if (text) builder.addText(text)

	const htmlOptions = { url, trustedSources }
	if (tabs !== undefined) {
		if (!Array.isArray(tabs) || !tabs.length || !tabs.every(isPlainObject)) {
			throw new TypeError('htmlApp: "tabs" must be a non-empty array of { title, html, css, js }')
		}
		builder.addHtml(...tabs.map((tab, i) => [buildHtmlApp({ title: tab.title ?? title ?? '', ...tab }), tab.title ?? `Tab ${i + 1}`]), htmlOptions)
	} else {
		builder.addHtml(buildHtmlApp({ html, css, js, title, lang, head }), htmlOptions)
	}

	if (footer) builder.setFooter(footer)
	return builder
}

/**
 * Sends an HTML / CSS / JS "web app" as a WhatsApp AI-rich message.
 * Normally used as: await sock.htmlApp(jid, { title, html, css, js })
 */
export async function htmlApp(client, jid, options = {}) {
	if (!client || typeof client.sendMessage !== 'function') throw new TypeError('htmlApp needs a socket: use sock.htmlApp(jid, options)')
	if (!jid) throw new Error('htmlApp needs a jid')
	if (!isPlainObject(options)) throw new TypeError('htmlApp options must be an object')

	const {
		title, text, footer, tabs, url, trustedSources, html, css, js, lang, head,
		forwarded, quoted, quotedParticipant, botJid, bypassDownload, ...sendOptions
	} = options

	const builder = createBuilder(client, { title, text, footer, tabs, url, trustedSources, html, css, js, lang, head })
	return builder.send(jid, { forwarded, quoted, quotedParticipant, botJid, bypassDownload, ...sendOptions })
}
