export async function contact(request, save) {
  const fail = (error,status=400) => Response.json({error},{status})
  if (request.method !== 'POST') return fail('Use POST.',405)
  if (request.headers.get('Origin') !== new URL(request.url).origin)
    return fail('Open the form on this website.',403)
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json')
    return fail('Expected JSON.',415)
  const size = Number(request.headers.get('content-length'))
  if (!size || size > 16384) return fail('Check the length of your message.',413)
  const data = await request.json().catch(()=>null)
  if (!data || data.website) return fail('Please check the form.')
  const [name,email,message] = ['name','email','message'].map(key =>
    typeof data[key] === 'string' ? data[key].trim() : '')
  if (!name || name.length>80 || email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || !message || message.length>3000)
    return fail('Enter a name, valid email and message.')
  try {
    const accepted = await save({name,email,message})
    return accepted ? Response.json({ok:true},{status:201}) :
      fail('Too many messages. Please wait a few minutes.',429)
  } catch {
    return fail('Delivery failed. Your message is still here. Try again later.',503)
  }
}
