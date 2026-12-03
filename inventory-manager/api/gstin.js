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
    const upstream = await fetch('https://www.gstinapi.in/v1/gstin/' + gstin, {
      headers: { 'x-api-key': apiKey }
    });
    const data = await upstream.json();
    res.status(upstream.status).json(data);
  } catch (e) {
    res.status(502).json({ success: false, message: 'GST lookup service unavailable' });
  }
}
