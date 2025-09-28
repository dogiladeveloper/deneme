import React, {useEffect, useState} from 'react'
import { loadTfhe, serializeCiphertext, deserializeCiphertext } from './tfhe-client'

export default function App() {
  const [tfhe, setTfhe] = useState(null)
  const [keys, setKeys] = useState(null)
  const [vote, setVote] = useState(0)
  const [status, setStatus] = useState('idle')
  const [result, setResult] = useState(null)

  useEffect(() => {
    (async () => {
      setStatus('loading-wasm')
      try {
        const api = await loadTfhe()
        setTfhe(api)
        setStatus('wasm-ready')
      } catch (e) {
        console.error(e)
        setStatus('wasm-error')
      }
    })()
  }, [])

  async function genKeys() {
    if (!tfhe) return
    setStatus('generating-keys')
    const k = await tfhe.generate_keys({scheme: 'shortint'})
    setKeys(k)
    setStatus('keys-ready')
  }

  async function submitVote() {
    if (!keys || !tfhe) return alert('Generate keys first')
    setStatus('encrypting')
    const numericVote = Number(vote) || 0
    const ct = await tfhe.encrypt_shortint(keys.pk, numericVote)
    let serialized
    try {
      serialized = serializeCiphertext(tfhe, ct)
    } catch (e) {
      console.error(e)
      return alert('Serialization helper not compatible with your tfhe-js version. Check code.')
    }

    setStatus('sending')
    const res = await fetch('/api/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ct: serialized })
    })
    const body = await res.json()
    if (!res.ok) return alert(body?.error || 'Server error')
    setStatus('received-aggregate')

    try {
      const agg = deserializeCiphertext(tfhe, body.ct)
      setStatus('decrypting')
      const plain = await tfhe.decrypt_shortint(keys.sk, agg)
      setResult(plain)
      setStatus('done')
    } catch (e) {
      console.error(e)
      alert('Deserialization / decryption failed — check tfhe-js serialize helpers')
      setStatus('error')
    }
  }

  return (
    <div style={{padding:20,fontFamily:'system-ui, -apple-system, Roboto'}}> 
      <h1>Confidential Voting dApp — Zama TFHE (Demo)</h1>
      <p>Status: {status}</p>

      <div style={{marginTop:12}}>
        <button onClick={genKeys} disabled={!tfhe || status === 'generating-keys'}>Generate keys</button>
      </div>

      <div style={{marginTop:16}}>
        <label>
          Vote (0 or 1):
          <input type="number" value={vote} min={0} max={1} onChange={e=>setVote(e.target.value)} style={{marginLeft:8,width:60}} />
        </label>
        <button onClick={submitVote} style={{marginLeft:12}} disabled={!keys}>Submit encrypted vote</button>
      </div>

      <div style={{marginTop:18}}>
        <strong>Aggregated result (decrypted by your keys):</strong>
        <div style={{marginTop:8}}>{result === null ? '—' : String(result)}</div>
      </div>

      <div style={{marginTop:24,fontSize:13,color:'#666'}}>
        <p>Notes: This demo keeps keys on the client. The server only stores ciphertexts and performs aggregation.</p>
      </div>
    </div>
  )
}
