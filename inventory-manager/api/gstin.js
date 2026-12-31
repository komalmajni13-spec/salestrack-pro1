export default async function handler(req, res) {
  const gstin = (req.query.gstin || '').toString().trim().toUpperCase();
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) {
    return res.status(400).json({ success: false, message: 'Invalid GSTIN format' });
  }

  const apiKey = process.env.GSTIN_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ success: false, message: 'GSTIN_API_KEY not configured on server' });
  }

  try {
    const upstream = await fetch('https://gstinapi.com/api/get-taxpayer-info/' + gstin, {
      headers: { 'x-api-key': apiKey }
    });
    const text = await upstream.text();
    let raw;
    try { raw = JSON.parse(text); } catch(parseErr) {
      return res.status(502).json({ success: false, message: `GST lookup upstream returned non-JSON (status ${upstream.status}): ${text.slice(0,200)}` });
    }
    if (!upstream.ok || !raw || !raw.taxpayer_data) {
      return res.status(upstream.status || 502).json({ success: false, message: (raw && (raw.message || raw.error)) || 'GSTIN lookup failed' });
    }
    const t = raw.taxpayer_data;
    const p = t.pradr || {};
    const addrParts = [
      [p.flno, p.bno, p.bnm].filter(Boolean).join(', '),
      p.st,
      p.locality,
      p.loc || p.city,
      p.district
    ].filter(Boolean);
    const address = addrParts.join(', ') + (p.stcd ? `, ${p.stcd}` : '') + (p.pncd ? ` - ${p.pncd}` : '');
    return res.status(200).json({
      success: true,
      data: {
        trade_name: t.tradename || '',
        legal_name: t.name || '',
        address,
        pincode: p.pncd || '',
        status: t.status || ''
      }
    });
  } catch (e) {
    res.status(502).json({ success: false, message: 'GST lookup service unavailable: ' + (e && e.message ? e.message : String(e)) });
  }
}
