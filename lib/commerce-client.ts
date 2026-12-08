export async function commerce(body:unknown){
  const response=await fetch('/api/commerce',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  const result=await response.json()
  if(!response.ok)throw new Error(result.error)
  return result
}

export async function orderId(order:unknown){
  const fingerprint=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(order)))
  const key='mips-attempt-'+Array.from(new Uint8Array(fingerprint),byte=>byte.toString(16).padStart(2,'0')).join('')
  const previous=sessionStorage.getItem(key)
  if(previous)return {key,id:previous}
  const id=crypto.randomUUID()
  sessionStorage.setItem(key,id)
  return {key,id}
}
