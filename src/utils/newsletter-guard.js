import { Boom } from '../foundation/boom.js'

const OWNER_ONLY = [
	'newsletterChangeOwner',
	'newsletterDelete',
	'newsletterDemote',
	'newsletterAdminPromote'
]

const OWNER_OR_ADMIN = [
	'newsletterUpdate',
	'newsletterUpdateName',
	'newsletterUpdateDescription',
	'newsletterUpdatePicture',
	'newsletterRemovePicture',
	'newsletterUpdateReactions',
	'newsletterPinMessages',
	'newsletterUnpinMessages',
	'newsletterCreateAdminInvite',
	'newsletterRevokeAdminInvite',
	'newsletterInsights',
	'newsletterAdminInfo',
	'newsletterAdminCount',
	'newsletterPendingAdminInvites'
]

const ROLE_CACHE_TTL = 60 * 1000

const normalizeRole = role => (typeof role === 'string' ? role.toUpperCase() : undefined)

export const extractNewsletterRole = metadata =>
	normalizeRole(metadata?.viewer_metadata?.role ?? metadata?.viewerMetadata?.role ?? metadata?.role)

/**
 * Wraps newsletter admin/owner methods so they fail fast with a 403 when the
 * logged-in account is not allowed to run them. If the role cannot be
 * determined, the call is passed through and WhatsApp decides.
 * Disable with `newsletterRoleGuard: false` in the socket config.
 */
export const applyNewsletterGuard = (sock, config = {}) => {
	if (config.newsletterRoleGuard === false) return sock
	if (typeof sock?.newsletterMetadata !== 'function') return sock

	const cache = new Map()

	const getRole = async jid => {
		const hit = cache.get(jid)
		if (hit && hit.exp > Date.now()) return hit.role
		try {
			const role = extractNewsletterRole(await sock.newsletterMetadata('jid', jid))
			if (role) cache.set(jid, { role, exp: Date.now() + ROLE_CACHE_TTL })
			return role
		} catch {
			return undefined
		}
	}

	const assertRole = async (jid, allowed, method) => {
		if (typeof jid !== 'string' || !jid.endsWith('@newsletter')) return
		const role = await getRole(jid)
		if (role && !allowed.includes(role)) {
			throw new Boom(`${method} requires channel role ${allowed.join(' or ')} (current role: ${role})`, {
				statusCode: 403,
				data: { jid, role, required: allowed }
			})
		}
	}

	const wrap = (names, allowed) => {
		for (const name of names) {
			const original = sock[name]
			if (typeof original !== 'function') continue
			sock[name] = async (jid, ...args) => {
				await assertRole(jid, allowed, name)
				const result = await original(jid, ...args)
				cache.delete(jid)
				return result
			}
		}
	}

	wrap(OWNER_ONLY, ['OWNER'])
	wrap(OWNER_OR_ADMIN, ['OWNER', 'ADMIN'])

	sock.getNewsletterRole = jid => getRole(jid)
	sock.isNewsletterAdmin = async jid => ['OWNER', 'ADMIN'].includes(await getRole(jid))
	sock.isNewsletterOwner = async jid => (await getRole(jid)) === 'OWNER'

	return sock
}
