// Both language versions submit to the same registration endpoint.
module.exports = async function register(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).end();
    }
    if (!req.headers['content-type']?.startsWith('application/json')) {
        return res.status(415).end();
    }
    const { name, email, phone, consent } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || name.length > 160 ||
        /[\r\n]/.test(name) || typeof email !== 'string' || email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof phone !== 'string' || !/^\+\d{7,15}$/.test(phone) || consent !== true) {
        return res.status(400).end();
    }
    const recipient = process.env.CALLMEBOT_PHONE;
    const key = process.env.CALLMEBOT_API_KEY;
    if (!recipient || !key) return res.status(503).end();

    const url = new URL('https://api.callmebot.com/whatsapp.php');
    url.search = new URLSearchParams({
        phone: recipient, apikey: key,
        text: ['تسجيل في ماستر كلاس رحلة اعتماد ICF – 5 ديسمبر 2026',
            'الاسم الكامل: ' + name.trim(), 'البريد: ' + email, 'الهاتف: ' + phone].join('\n')
    }).toString();
    try {
        const reply = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(8000) });
        const receipt = await reply.text();
        if (!reply.ok || !/\b(?:queued|sent)\b/i.test(receipt) || /\b(?:error|failed|not sent|not queued)\b/i.test(receipt)) {
            return res.status(502).end();
        }
        return res.status(200).json({ accepted: true });
    } catch {
        return res.status(502).end();
    }
};
