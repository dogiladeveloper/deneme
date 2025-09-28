// Vercel Serverless function: accepts POST /api/vote with { ct }
// Stores ciphertexts in-memory (global.votes) and returns aggregated ciphertext.

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  let tfhe
  try {
    tfhe = await import('@zama-fhe/tfhe-js')
    if (tfhe && tfhe.init) await tfhe.init()
  } catch (e) {
    console.error('Failed to load tfhe on server:', e)
    return res.status(500).json({ error: 'Server TFHE initialization failed' })
  }

  if (!global.votes) global.votes = []

  const { ct } = req.body || {}
  if (!ct) return res.status(400).json({ error: 'Missing ciphertext in body' })

  let deserialized
  try {
    if (tfhe.deserialize_ciphertext) deserialized = tfhe.deserialize_ciphertext(ct)
    else if (tfhe.Ciphertext && typeof tfhe.Ciphertext.fromBytes === 'function') {
      deserialized = tfhe.Ciphertext.fromBytes(Uint8Array.from(ct))
    } else throw new Error('No deserialize method available')
  } catch (e) {
    console.error('Deserialize error:', e)
    return res.status(500).json({ error: 'Ciphertext deserialization failed on server' })
  }

  global.votes.push(deserialized)

  try {
    let agg = null
    for (const v of global.votes) {
      if (!agg) agg = v
      else {
        agg = await tfhe.add_shortint(agg, v)
      }
    }

    let serializedAgg
    if (tfhe.serialize_ciphertext) serializedAgg = tfhe.serialize_ciphertext(agg)
    else if (agg && agg.toBytes) serializedAgg = Array.from(agg.toBytes())
    else throw new Error('No serialize method')

    return res.status(200).json({ ct: serializedAgg })
  } catch (e) {
    console.error('Aggregation error:', e)
    return res.status(500).json({ error: 'Aggregation failed' })
  }
}
